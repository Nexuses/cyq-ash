import { ChangeDetectionStrategy, Component, ElementRef, HostListener, Input, computed, inject, signal } from '@angular/core';
import * as XLSX from 'xlsx';
import { CyqIconComponent } from '../../../ui/cyq-icon.component';
import { CountUpDirective } from '../../../ui/interaction.directives';
import { endpoint } from '../../dash2.model';
import { DEFAULT_HITLIST_DATA } from '../../../../components/widgets/hitlist-data';
import { BScope, BScopeSelectComponent } from './b-scope-select.component';
import { B_TIP_CSS, BTip, panelTop, tipAt } from './b-util';
import { ThreatHitlistComponent } from './threat-hitlist.component';
import { LiveThreatLinks } from '../../../widgets/links/live-threats.links';

/* Ported 1:1 from legacy src/components/widgets/threat-radar-widget.component.ts (Threat Board,
   dossier, all-vulnerabilities catalog and Excel exports). Hit List lives in threat-hitlist.component.ts. */

type Verdict = 'ACT' | 'ATTEND' | 'WATCH' | 'MONITOR' | 'TRACK';
interface ThreatChip { n: string; label: string; src: 'audit' | 'cmdb' | 'kev' | 'closure' }
interface RemediationPlan { patch: [string, string, string]; virtual: [string, string, string]; block: [string, string, number | string] }
interface ThreatItem {
  id: string; tech: string; tech_label?: string; domain?: string; cve_id: string; r: number; ang: number; color: string; pulse: boolean;
  sev: string; verdict: Verdict; category: string; match: string; title: string; source: string; happening: string; exposure: string; cta: string;
  cvss?: number | string; epss?: number | string; desc?: string; how_exploited?: string; how_its_happening?: string; campaign?: string; campaigns?: string[];
  actors?: string[]; threat_actors?: string[]; malware?: string[]; malware_families?: string[]; exploit_type?: string; exploit_class?: string;
  vulncheck_exploit_type?: string; in_kev?: boolean; cisa_kev?: boolean; attack?: [string, string, string][];
  match_level?: 'Confirmed' | 'Probable' | 'Possible'; match_evidence?: [string, string][];
  exposure_level?: 'Exposed' | 'Partial' | 'Contained'; exposure_evidence?: [string, string][];
  remediation?: RemediationPlan; related?: { t: string; m: string }[]; matched?: ThreatChip[]; recommendation?: string[];
  open_gaps_count?: number; critical_gaps_count?: number; devices_count?: number; device_label?: string;
}
interface IntelFeed { name: string; url: string; type?: string }
interface FunnelStep { title: string; count: number; percentKept: string; color: string; poly: string; tag: string }
interface DomainItem { name: string; techKeys: string[] }

/** Board verdict colours (legacy #ef4444 / #f59e0b / #00e5ff / slate) → tokens. */
const V_COLOR: Record<string, string> = { ACT: 'var(--cq-critical)', ATTEND: 'var(--cq-high)', WATCH: 'var(--cq-accent-2)', MONITOR: 'var(--cq-text-3)', TRACK: 'var(--cq-text-3)' };
const SEV_COLOR: Record<string, string> = { CRITICAL: 'var(--cq-critical)', ACTIVE: 'var(--cq-critical)', HIGH: 'var(--cq-high)', MEDIUM: 'var(--cq-medium)', LOW: 'var(--cq-low)' };
/** Legacy per-threat blip colours (data) → closest semantic token. */
const BLIP_COLOR: Record<string, string> = { '#C0392B': 'var(--cq-critical)', '#E67E22': 'var(--cq-high)', '#2E6CA4': 'var(--cq-low)', '#B5731E': 'var(--cq-medium)', '#8a94a3': 'var(--cq-text-3)' };
const LEGEND: Array<{ v: Verdict; desc: string }> = [
  { v: 'ACT', desc: 'Immediate action; active zero-day/KEV weaponization' },
  { v: 'ATTEND', desc: 'High exposure & active PoC; prioritize in patch cycle' },
  { v: 'WATCH', desc: 'Emerging threat vector; monitor weaponization & gaps' },
  { v: 'MONITOR', desc: 'Background intelligence; low exploitability / tracked' },
];
const DL = `<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 4v11m0 0-4.2-4.2M12 15l4.2-4.2"/><path d="M4.5 15.5v2.5a2 2 0 0 0 2 2h11a2 2 0 0 0 2-2v-2.5"/></svg>`;

@Component({
  selector: 'cq-b-threat-radar',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CyqIconComponent, CountUpDirective, BScopeSelectComponent, ThreatHitlistComponent],
  template: `
    <div class="tr" [class.solo]="part !== 'all'">
      <!-- Top bar -->
      @if (part === 'all' || part === 'header') {
      <div class="top" [class.solo]="part === 'header'">
        @if (part === 'all') {
        <div class="top-l">
          <span class="cq-chip live-chip"><span class="ping"><i></i></span>LIVE THREAT RADAR</span>
          <h4 class="h">Threat exposure &amp; live gap match</h4>
        </div>
        }
        <div class="top-r">
          <cq-b-scope [domain]="selectedDomain() === 'ALL' ? '' : selectedDomain()" [tech]="selectedTech() === 'ALL' ? '' : selectedTech()" (scopeChanged)="onScopeChanged($event)" />
          <div class="metrics">
            <div class="m"><b class="crit" [cqCountUp]="top10.length"></b><span>Active targets</span></div>
            <div class="m"><b class="cyan" [cqCountUp]="domainList.length"></b><span>Defense domains</span></div>
            <div class="m"><b class="amber" [cqCountUp]="totalCriticalGaps"></b><span>Critical audit gaps</span></div>
          </div>
        </div>
      </div>
      }

      @if (part === 'all') {
      <div class="cq-seg main-tabs" role="tablist" aria-label="View">
        <button type="button" role="tab" [class.is-active]="mainView() === 'board'" [attr.aria-selected]="mainView() === 'board'" (click)="mainView.set('board')">
          <cq-icon name="radar" [size]="14" />Threat board
        </button>
        <button type="button" role="tab" [class.is-active]="mainView() === 'hitlist'" [attr.aria-selected]="mainView() === 'hitlist'" (click)="mainView.set('hitlist')">
          <cq-icon name="target" [size]="14" />Hit list<span class="badge">{{ hitlistCount }}</span>
        </button>
      </div>
      }

      @if (part === 'all' ? mainView() === 'board' : part !== 'header') {
        <div class="board" [class.solo]="part !== 'all'">
          <!-- Row 1: funnel + matrix -->
          @if (part === 'all' || part === 'matrix') {
          <div class="duo">
            @if (part === 'all') {
            <section class="panel">
              <header class="ph"><span class="step">1</span><div><h5>Filtration funnel</h5><p>Counts only — how the global threat universe narrows to your actionable estate list</p></div></header>
              <div class="funnel">
                @for (s of funnelSteps; track s.tag; let i = $index) {
                  <div class="fs-row" [style.--c]="s.color" [style.--i]="i"
                       (pointermove)="tip.set(tipAtEv($event, 'Stage 0' + (i + 1) + ' · ' + s.tag, s.count.toLocaleString('en-US') + ' · ' + s.percentKept))" (pointerleave)="tip.set(null)">
                    <div class="fs-info"><span class="cq-label">Stage 0{{ i + 1 }} · {{ s.tag }}</span><span class="fs-title">{{ s.title }}</span></div>
                    <div class="fs-shape"><div class="poly" [style.clip-path]="s.poly"></div><b class="fs-count" [cqCountUp]="s.count"></b></div>
                    <span class="fs-pct" [class.base]="i === 0">{{ s.percentKept }}</span>
                  </div>
                }
              </div>
            </section>
            }

            <section class="panel">
              @if (part === 'all') {
              <header class="ph"><span class="step">2</span><div><h5>Categorization — Match × Exposure</h5><p>Verdict &amp; count per cell · Estate breakdown</p></div></header>
              }
              <svg viewBox="0 0 540 285" class="mx" role="img" aria-label="Match by exposure verdict grid" (pointerleave)="tip.set(null); hoverZone.set(null)">
                <g class="zone" [class.dim]="hoverZone() && hoverZone() !== 'WATCH'" style="--z: var(--cq-accent-2)" (pointermove)="zoneTip($event, 'WATCH')">
                  <path d="M 100 20 L 233 20 L 233 185 L 100 185 Z" class="zf" style="--a: 20%" />
                  <text x="166" y="94" text-anchor="middle" class="zl">WATCH</text>
                  <text x="166" y="124" text-anchor="middle" class="zc">{{ zoneCount('WATCH') }}</text>
                </g>
                <g class="zone" [class.dim]="hoverZone() && hoverZone() !== 'ATTEND'" style="--z: var(--cq-high)" (pointermove)="zoneTip($event, 'ATTEND')">
                  <path d="M 233 20 L 366 20 L 366 75 L 500 75 L 500 130 L 233 130 Z" class="zf" style="--a: 24%" />
                  <text x="325" y="65" text-anchor="middle" class="zl">ATTEND</text>
                  <text x="325" y="95" text-anchor="middle" class="zc">{{ zoneCount('ATTEND') }}</text>
                </g>
                <g class="zone" [class.dim]="hoverZone() && hoverZone() !== 'ACT'" style="--z: var(--cq-critical)" (pointermove)="zoneTip($event, 'ACT')">
                  <path d="M 366 20 L 500 20 L 500 75 L 366 75 Z" class="zf" style="--a: 30%" />
                  <text x="433" y="44" text-anchor="middle" class="zl">ACT</text>
                  <text x="433" y="70" text-anchor="middle" class="zc">{{ zoneCount('ACT') }}</text>
                </g>
                <g class="zone" [class.dim]="hoverZone() && hoverZone() !== 'MONITOR'" style="--z: var(--cq-text-3)" (pointermove)="zoneTip($event, 'MONITOR')">
                  <path d="M 233 130 L 500 130 L 500 185 L 233 185 Z" class="zf" style="--a: 20%" />
                  <text x="366" y="152" text-anchor="middle" class="zl">MONITOR</text>
                  <text x="366" y="178" text-anchor="middle" class="zc">{{ zoneCount('MONITOR') }}</text>
                </g>
                <line x1="233" y1="20" x2="233" y2="185" class="mgl" /><line x1="366" y1="20" x2="366" y2="185" class="mgl" />
                <line x1="100" y1="75" x2="500" y2="75" class="mgl" /><line x1="100" y1="130" x2="500" y2="130" class="mgl" />
                <g class="zone" [class.dim]="hoverZone() && hoverZone() !== 'TRACK'" (pointermove)="zoneTip($event, 'TRACK')">
                  <rect x="100" y="196" width="400" height="42" rx="6" class="track" />
                  <text x="200" y="222" text-anchor="middle" class="zl" style="fill: var(--cq-text-2)">TRACK</text>
                  <text x="268" y="223" text-anchor="middle" class="zc sm">{{ zoneCount('TRACK').toLocaleString('en-US') }}</text>
                  <text x="404" y="222" text-anchor="middle" class="zn">not matched · exp N/A</text>
                </g>
                <text x="166" y="256" text-anchor="middle" class="axl">Contained</text>
                <text x="300" y="256" text-anchor="middle" class="axl">Partial</text>
                <text x="433" y="256" text-anchor="middle" class="axl">Exposed</text>
                <text x="300" y="276" text-anchor="middle" class="axt">EXPOSURE →</text>
                <text x="90" y="51" text-anchor="end" class="axl">Confirmed</text>
                <text x="90" y="106" text-anchor="end" class="axl">Probable</text>
                <text x="90" y="161" text-anchor="end" class="axl">Possible</text>
                <text x="90" y="222" text-anchor="end" class="axl mute">Not matched</text>
                <text x="16" y="110" text-anchor="middle" class="axt" transform="rotate(-90 16 110)">MATCH ↑</text>
              </svg>
            </section>
          </div>
          }

          <!-- Row 2: radar + priority queue -->
          @if (part === 'all' || part === 'top10') {
          <div class="split">
            @if (part === 'all') {
            <section class="panel radar-panel">
              <div class="hud"><span class="hud-s"><span class="cq-dot sweep-dot"></span>SWEEP: ACTIVE · 360° DEFENSE SCOPE</span><span class="hud-t">{{ top10.length }} TARGETS TRACKED</span></div>
              <svg viewBox="0 0 280 280" class="radar" role="group" aria-label="Radar of the top 10 threats; centre is most immediate">
                <defs>
                  <radialGradient id="b-radar-bg" cx="50%" cy="50%" r="50%">
                    <stop offset="0%" style="stop-color: var(--cq-accent-2); stop-opacity: .14" />
                    <stop offset="70%" style="stop-color: var(--cq-accent); stop-opacity: .05" />
                    <stop offset="100%" style="stop-color: var(--cq-accent); stop-opacity: 0" />
                  </radialGradient>
                  <linearGradient id="b-sweep" x1="0%" y1="0%" x2="100%" y2="100%">
                    <stop offset="0%" style="stop-color: var(--cq-accent-2); stop-opacity: .38" />
                    <stop offset="100%" style="stop-color: var(--cq-accent-2); stop-opacity: 0" />
                  </linearGradient>
                </defs>
                <circle cx="140" cy="140" r="132" class="bezel" />
                <circle cx="140" cy="140" r="124" fill="url(#b-radar-bg)" class="scope" />
                <circle cx="140" cy="140" r="31" class="ring" style="--z: var(--cq-critical)" stroke-dasharray="2 3" />
                <circle cx="140" cy="140" r="62" class="ring" style="--z: var(--cq-high)" />
                <circle cx="140" cy="140" r="93" class="ring" style="--z: var(--cq-accent-2)" stroke-dasharray="3 3" />
                <circle cx="140" cy="140" r="124" class="ring" style="--z: var(--cq-text-3)" />
                <text x="143" y="118" class="rl" style="fill: var(--cq-critical)">ACT</text>
                <text x="143" y="87" class="rl" style="fill: var(--cq-high)">ATTEND</text>
                <text x="143" y="56" class="rl" style="fill: var(--cq-accent-2)">WATCH</text>
                <text x="143" y="26" class="rl" style="fill: var(--cq-text-3)">MONITOR</text>
                <line x1="16" y1="140" x2="264" y2="140" class="cross" /><line x1="140" y1="16" x2="140" y2="264" class="cross" />
                <line x1="52" y1="52" x2="228" y2="228" class="cross d" /><line x1="52" y1="228" x2="228" y2="52" class="cross d" />
                <g class="sweep">
                  <path d="M140,140 L264,140 A124,124 0 0,0 227.7,52.3 Z" fill="url(#b-sweep)" />
                  <line x1="140" y1="140" x2="264" y2="140" class="beam" />
                </g>
                <circle cx="140" cy="140" r="3.5" class="core" /><circle cx="140" cy="140" r="7" class="core-ring" />

                @for (t of top10; track t.id; let i = $index) {
                  <g class="blip" [class.hot]="isHot(t)" [style.--b]="blipColor(t)" [style.--i]="i" tabindex="0" role="button"
                     [attr.aria-label]="formatThreatTitle(t) + ', ' + t.verdict + '. Open dossier.'"
                     (click)="openModal(t)" (keydown.enter)="openModal(t)" (keydown.space)="$event.preventDefault(); openModal(t)"
                     (pointerenter)="hovered.set(t)" (pointerleave)="hovered.set(null)" (focus)="hovered.set(t)" (blur)="hovered.set(null)">
                    @if (t.pulse || t.sev === 'CRITICAL') {
                      <circle [attr.cx]="blipX(t)" [attr.cy]="blipY(t)" r="7" class="pulse" />
                    }
                    <circle [attr.cx]="blipX(t)" [attr.cy]="blipY(t)" r="9" class="glow" />
                    <circle [attr.cx]="blipX(t)" [attr.cy]="blipY(t)" r="6" class="dot" />
                    <g class="tag">
                      <rect [attr.x]="blipX(t) + 7" [attr.y]="blipY(t) - 8" [attr.width]="(t.cve_id || t.tech).length * 5.6 + 12" height="15" rx="4" />
                      <text [attr.x]="blipX(t) + 12" [attr.y]="blipY(t) + 2.8">{{ t.cve_id || t.tech }}</text>
                    </g>
                  </g>
                }
              </svg>
              <div class="cap"><cq-icon name="target" [size]="13" /><strong>Centre = most immediate threat</strong></div>
            </section>
            }

            <section class="panel queue">
              <div class="q-head">
                @if (part === 'all') { <span class="cq-label">Top 10 highest vulnerabilities (priority queue)</span> } @else { <span class="cq-label">Priority queue</span> }
                <div class="rel">
                  <button type="button" class="cq-btn is-icon" (click)="exportOpen.set(!exportOpen()); $event.stopPropagation()" [attr.aria-expanded]="exportOpen()" title="Export vulnerabilities to Excel (.xlsx)" aria-label="Export vulnerabilities to Excel">${DL}</button>
                  @if (exportOpen()) {
                    <div class="pop" role="menu" (click)="$event.stopPropagation()">
                      <button type="button" role="menuitem" (click)="exportThreats('visible')"><cq-icon name="layers" [size]="15" /><span><strong>Top 10 (priority threats)</strong><small>Download current Top 10 executive vulnerabilities</small></span></button>
                      <button type="button" role="menuitem" (click)="exportThreats('all')"><cq-icon name="database" [size]="15" /><span><strong>All threats catalog ({{ allThreats.length }})</strong><small>Download complete multi-domain threat catalog</small></span></button>
                    </div>
                  }
                </div>
              </div>
              <div class="q-list">
                @for (t of queue(); track t.id; let i = $index) {
                  <button type="button" class="q-item" [class.on]="selected()?.id === t.id || hovered()?.id === t.id" [style.--i]="i"
                          (click)="openModal(t)" (pointerenter)="hovered.set(t)" (pointerleave)="hovered.set(null)" (focus)="hovered.set(t)" (blur)="hovered.set(null)">
                    <span class="q-rank">{{ qStart() + i + 1 }}</span>
                    <span class="q-main" [attr.title]="formatThreatTitle(t)">
                      <span class="q-tags"><span class="sev" [style.--s]="sevColor(t.sev)">{{ t.sev }}</span><span class="ver" [style.--v]="vColor(t.verdict)">{{ t.verdict }}</span></span>
                      <span class="q-title">{{ formatThreatTitle(t) }}</span>
                    </span>
                    <span class="q-stat"><b>{{ openGapCount(t) }}</b><small>Open gaps</small></span>
                    <cq-icon name="chevron-right" [size]="14" class="q-chev" />
                  </button>
                } @empty {
                  <p class="empty">No vulnerabilities available in the catalog.</p>
                }
              </div>
              <div class="q-foot">
                @if (qPages() > 1) {
                  <span class="pgr" role="group" aria-label="Priority queue pages">
                    <button type="button" class="cq-btn is-icon" [disabled]="qPage() === 0" (click)="qPage.set(qPage() - 1)" aria-label="Previous page"><cq-icon name="chevron-right" [size]="13" class="flip" /></button>
                    <span class="pg-t">{{ qStart() + 1 }}–{{ qStart() + queue().length }} of {{ top10.length }}</span>
                    <button type="button" class="cq-btn is-icon" [disabled]="qPage() >= qPages() - 1" (click)="qPage.set(qPage() + 1)" aria-label="Next page"><cq-icon name="chevron-right" [size]="13" /></button>
                  </span>
                }
                <button type="button" class="see-all cq-anim-host" (click)="openAll()" [title]="'View and filter all ' + scoped().length + ' vulnerabilities'">
                  See all {{ scoped().length }} vulnerabilities <cq-icon name="chevron-right" [size]="13" />
                </button>
              </div>
            </section>
          </div>
          }

          <!-- Legend + feeds -->
          @if (part === 'all') {
          <div class="legend">
            <span class="cq-label">Legend</span>
            <div class="lg-items">
              @for (l of legend; track l.v) {
                <div class="lg" [style.--v]="vColor(l.v)"><span class="lg-n"><i></i>{{ l.v }}</span><span class="lg-d">{{ l.desc }}</span></div>
              }
            </div>
          </div>
          @if (intelligenceFeeds.length) {
            <div class="feeds">
              <span class="cq-label">Active intelligence feeds</span>
              <div class="feed-links">
                @for (f of intelligenceFeeds; track f.name) {
                  <a [href]="f.url" target="_blank" rel="noopener" [title]="f.type || f.name">{{ f.name }}<cq-icon name="arrow-up-right" [size]="10" /></a>
                }
              </div>
            </div>
          }
          }
        </div>
      } @else if (part === 'all') {
        <cq-b-hitlist />
      }

      <!-- All vulnerabilities (in-place panel) -->
      @if (allOpen()) {
        <div class="scrim" (click)="closeAll()"></div>
        <section class="ovl all" [style.top.px]="allTop()" role="dialog" aria-label="All monitored vulnerabilities">
          <header class="o-head">
            <div class="o-title"><cq-icon name="shield" [size]="18" /><h4>All monitored vulnerabilities</h4><span class="cq-chip">{{ filteredModal().length }} of {{ allThreats.length }}</span></div>
            <div class="o-acts">
              <label class="search"><cq-icon name="search" [size]="14" />
                <input type="text" placeholder="Search CVE, title, technology, exploit…" [value]="modalQuery()" (input)="modalQuery.set($any($event.target).value); allPage.set(0)" aria-label="Search vulnerabilities" />
                @if (modalQuery()) { <button type="button" class="clr" (click)="modalQuery.set('')" aria-label="Clear search"><cq-icon name="close" [size]="12" /></button> }
              </label>
              <button type="button" class="cq-btn is-icon" (click)="exportThreats('all')" title="Download full catalog as Excel (.xlsx)" aria-label="Download full catalog as Excel">${DL}</button>
              <button type="button" class="cq-btn is-icon cq-anim-host" (click)="closeAll()" aria-label="Close catalog"><cq-icon name="close" [size]="14" /></button>
            </div>
          </header>
          <div class="vf" role="tablist" aria-label="Verdict filter">
            <button type="button" role="tab" class="pill" [class.on]="modalFilter() === 'ALL'" style="--v: var(--cq-accent)" (click)="modalFilter.set('ALL'); allPage.set(0)"><i></i>ALL<span>{{ allThreats.length }}</span></button>
            @for (v of modalVerdicts; track v) {
              <button type="button" role="tab" class="pill" [class.on]="modalFilter() === v" [style.--v]="vColor(v)" (click)="modalFilter.set(v); allPage.set(0)"><i></i>{{ v }}<span>{{ verdictCountInAll(v) }}</span></button>
            }
          </div>
          <div class="o-body">
            <div class="trow th"><span>Vulnerabilities</span><span>Verdict and risk band</span><span>Scores</span><span class="r">Gaps</span></div>
            @for (t of modalRows(); track t.id) {
              <button type="button" class="trow" (click)="openModal(t)">
                <span class="tv">
                  <span class="tv-top"><span class="cve">{{ t.cve_id || t.tech }}</span>
                    @if (isActivelyExploited(t)) { <span class="kev">CISA KEV</span> }
                    @if (t.pulse) { <span class="zd">ZERO-DAY</span> }
                  </span>
                  <span class="tv-title">{{ t.title }}</span>
                  @if (exploitType(t)) { <span class="tv-x"><cq-icon name="bolt" [size]="11" />{{ exploitType(t) }}</span> }
                </span>
                <span class="tags"><span class="ver" [style.--v]="vColor(t.verdict)">{{ t.verdict }}</span><span class="sev" [style.--s]="sevColor(t.sev)">{{ t.sev }}</span></span>
                <span class="scores">
                  @if (t.cvss) { <span>CVSS <b class="crit">{{ t.cvss }}</b></span> }
                  @if (t.epss) { <span>EPSS <b class="cyan">{{ t.epss }}</b></span> }
                </span>
                <span class="gaps r"><b>{{ openGapCount(t) }}</b><small>Open gaps</small></span>
              </button>
            } @empty {
              <div class="o-empty">
                <cq-icon name="search" [size]="28" />
                <span>No vulnerabilities match the selected filters or search criteria.</span>
                <button type="button" class="cq-btn is-primary" (click)="modalFilter.set('ALL'); modalQuery.set('')">Reset filters</button>
              </div>
            }
          </div>
          @if (mPages() > 1) {
            <footer class="o-foot">
              <button type="button" class="cq-btn is-icon" [disabled]="mPage() === 0" (click)="allPage.set(mPage() - 1)" aria-label="Previous page"><cq-icon name="chevron-right" [size]="13" class="flip" /></button>
              <span class="pg-t">{{ mPage() * M_PAGE + 1 }}–{{ mPage() * M_PAGE + modalRows().length }} of {{ filteredModal().length }}</span>
              <button type="button" class="cq-btn is-icon" [disabled]="mPage() >= mPages() - 1" (click)="allPage.set(mPage() + 1)" aria-label="Next page"><cq-icon name="chevron-right" [size]="13" /></button>
            </footer>
          }
        </section>
      }

      <!-- Dossier (in-place panel) -->
      @if (selected(); as s) {
        <div class="scrim top" (click)="closeModal()"></div>
        <section class="ovl dossier" [style.top.px]="dossierTop()" role="dialog" [attr.aria-label]="'Threat dossier ' + (s.cve_id || s.tech)">
          <header class="o-head">
            <h4 class="d-title">{{ formatThreatTitle(s) }}</h4>
            <div class="o-acts">
              <button type="button" class="cq-btn is-icon" (click)="downloadDossier(s)" title="Download dossier as Excel (.xlsx)" aria-label="Download dossier as Excel">${DL}</button>
              <button type="button" class="cq-btn is-icon cq-anim-host" (click)="closeModal()" aria-label="Close dossier"><cq-icon name="close" [size]="14" /></button>
            </div>
          </header>
          <div class="o-body d-body">
            <div class="d-tags">
              @if (isActivelyExploited(s)) { <span class="chip-ae"><span class="cq-dot"></span>ACTIVELY EXPLOITED</span> }
              <span class="sev" [style.--s]="sevColor(s.sev)">● {{ s.sev }}</span>
              <span class="ver" [style.--v]="vColor(s.verdict)">VERDICT: {{ s.verdict }}</span>
              @if (s.cvss) { <span class="cq-chip">CVSS {{ s.cvss }}</span> }
              @if (s.epss) { <span class="cq-chip">EPSS {{ s.epss }}</span> }
              @if (isActivelyExploited(s)) { <span class="cq-chip">CISA KEV</span> }
            </div>

            <div class="d-tabs" role="tablist" aria-label="Dossier sections">
              @for (tb of dossierTabs; track tb.k) {
                <button type="button" role="tab" [class.on]="modalTab() === tb.k" [attr.aria-selected]="modalTab() === tb.k" (click)="modalTab.set(tb.k)"><span class="tk">{{ tb.k }}</span>{{ tb.label }}</button>
              }
            </div>

            @switch (modalTab()) {
              @case ('A') {
                <div class="pane">
                  <div class="row">
                    <span class="cq-label">Description</span>
                    <p class="desc" [class.clamp]="!descExpanded() && isDescLong(s)">{{ threatDesc(s) }}</p>
                    @if (isDescLong(s)) { <button type="button" class="more" (click)="descExpanded.set(!descExpanded())">{{ descExpanded() ? 'Show less' : 'Show full description' }}</button> }
                  </div>
                  <div class="row">
                    <span class="cq-label">How it's exploited</span>
                    <p class="ai"><cq-icon name="sparkle" [size]="14" />{{ howExploited(s) }}</p>
                  </div>
                  <div class="meta">
                    @for (g of metaGroups; track g.key) {
                      <div class="meta-row">
                        <span class="meta-l">{{ g.label }}</span>
                        @if (listFor(s, g.key).length > 0) {
                          <span class="pills-c">
                            @for (x of visibleFor(s, g.key); track $index) { <span class="mp" [class]="'mp ' + g.key">{{ x }}</span> }
                            @if (listFor(s, g.key).length > 3) {
                              <button type="button" class="more" (click)="toggleExpanded(g.key)">{{ expanded()[g.key] ? 'Show less' : '+' + (listFor(s, g.key).length - 3) + ' more' }}</button>
                            }
                          </span>
                        } @else { <span class="none">None recorded</span> }
                      </div>
                    }
                  </div>
                  <div class="mitre">
                    <span class="cq-label">MITRE ATT&amp;CK tactics &amp; techniques</span>
                    <div class="mitre-row">
                      @for (a of threatAttack(s); track $index) {
                        <div class="mc"><span class="mc-t">{{ a[0] }}</span><b class="mc-id">{{ a[1] }}</b><span class="mc-n">{{ a[2] }}</span></div>
                      }
                    </div>
                  </div>
                </div>
              }
              @case ('B') {
                <div class="pane axes">
                  <div class="axis">
                    <div class="ax-h"><span>Exposure — is it really mine &amp; exploitable</span><b [style.color]="levelColor(matchLevel(s))">{{ matchLevel(s) }}</b></div>
                    <div class="meter"><div class="fill fm" [style.width]="meterWidth(matchLevel(s))"></div></div>
                    <div class="evs">@for (ev of matchEvidence(s); track $index) { <span class="ev" [class]="'ev st-' + ev[1]">{{ ev[0] }}</span> }</div>
                  </div>
                  <div class="axis">
                    <div class="ax-h"><span>Reachability — am I actually open</span><b [style.color]="levelColor(exposureLevel(s))">{{ exposureLevel(s) }}</b></div>
                    <div class="meter"><div class="fill fe" [style.width]="meterWidth(exposureLevel(s))"></div></div>
                    <div class="evs">@for (ev of exposureEvidence(s); track $index) { <span class="ev" [class]="'ev st-' + ev[1]">{{ ev[0] }}</span> }</div>
                  </div>
                </div>
              }
              @case ('C') {
                <div class="pane rungs">
                  @for (rg of rungs(s); track rg.n) {
                    <div class="rung" [style.--r]="rg.color" [style.--i]="rg.n">
                      <span class="rn">{{ rg.n }}</span>
                      <div class="rd"><h6>{{ rg.title }}</h6><p>{{ rg.desc }}</p></div>
                      <span class="rb">{{ rg.cta }}</span>
                    </div>
                  }
                </div>
              }
            }
          </div>
          <footer class="d-foot">* Sources: CISA KEV · MITRE ATT&amp;CK · AlienVault OTX · VulnCheck · Vendor CERT · MISP Galaxy · OSV · ThreatFox</footer>
        </section>
      }
    </div>

    @if (tip(); as t) {
      <div class="cq-tooltip b-tip" [style.left.px]="t.x" [style.top.px]="t.y"><strong>{{ t.title }}</strong>{{ t.text }}</div>
    }
  `,
  styles: [B_TIP_CSS, `
    :host { display: block; min-width: 0; }
    .tr { position: relative; display: flex; flex-direction: column; gap: var(--cq-s4); min-width: 0; padding-bottom: var(--cq-s5); box-sizing: border-box; }
    .radar-panel { padding-bottom: var(--cq-s4); }
    .ic { width: 15px; height: 15px; fill: none; stroke: currentColor; stroke-width: 1.75; stroke-linecap: round; stroke-linejoin: round; }
    .crit { color: var(--cq-critical); } .cyan { color: var(--cq-accent-2); } .amber { color: var(--cq-medium); }

    .top { display: flex; flex-wrap: wrap; justify-content: space-between; gap: var(--cq-s3); align-items: center; }
    .top-l { display: flex; flex-direction: column; gap: 6px; }
    .live-chip { align-self: flex-start; color: var(--cq-critical); background: var(--cq-critical-soft); border-color: transparent; letter-spacing: .08em; }
    .ping { position: relative; width: 7px; height: 7px; }
    .ping::before, .ping i { content: ""; position: absolute; inset: 0; border-radius: 50%; background: var(--cq-critical); }
    .ping i { animation: cq-ping 1.8s var(--cq-ease) infinite; }
    .h { margin: 0; font: 600 16px/1.3 var(--cq-font-sans); color: var(--cq-text); }
    .top-r { display: flex; flex-wrap: wrap; gap: var(--cq-s2); align-items: center; }
    .metrics { display: flex; gap: 6px; flex-wrap: wrap; }
    .m { display: flex; flex-direction: column; padding: 6px 12px; border-radius: var(--cq-r-inner); background: var(--cq-surface-2); border: 1px solid var(--cq-border); min-width: 88px; }
    .m b { font: var(--cq-text-metric-sm); font-variant-numeric: tabular-nums; }
    .m span { font: var(--cq-text-label); font-size: 10px; letter-spacing: .06em; text-transform: uppercase; color: var(--cq-text-3); margin-top: 4px; }

    @container w2 (max-width: 520px) {
      .top-r, .metrics { width: 100%; }
      .metrics { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); }
      .m { min-width: 0; padding: 6px 8px; }
      .m span { font-size: 9px; letter-spacing: .03em; }
      .q-item { grid-template-columns: minmax(0, 1fr) auto; }
      .q-rank, .q-chev { display: none; }
      .axl { font-size: 12px; } .axt { font-size: 12px; } .zl { font-size: 16px; } .zc { font-size: 28px; } .zn { display: none; }
      .rl { font-size: 10px; }
    }
    .main-tabs { align-self: flex-start; }
    .main-tabs button { display: inline-flex; align-items: center; gap: 6px; height: 30px; padding: 0 14px; font-weight: 600; }
    .main-tabs button:focus-visible { outline: 2px solid var(--cq-accent); outline-offset: 1px; }
    .badge { font: var(--cq-text-data); font-weight: 700; padding: 1px 6px; border-radius: var(--cq-r-pill); background: var(--cq-critical-soft); color: var(--cq-critical); }

    .board { display: flex; flex-direction: column; gap: var(--cq-s4); }
    .top.solo, .top.solo .top-r { width: 100%; }
    .top.solo .metrics { flex: 1 1 260px; display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); }
    .top.solo .m { min-width: 0; }
    .board.solo .duo, .board.solo .split { grid-template-columns: minmax(0, 1fr); }
    .board.solo .panel { background: transparent; border: 0; padding: 0; }
    .board.solo .q-list { max-height: none; overflow: visible; }
    .board.solo .mx { max-width: 620px; margin: 0 auto; }
    /* single-part cards: compact queue rows, paging instead of inner scroll, overlays cover the card and grow with it */
    .tr.solo .q-item { padding: 6px 10px; gap: 8px; }
    .tr.solo .q-title { -webkit-line-clamp: 1; }
    .tr.solo .q-list { gap: 4px; }
    .tr.solo .ovl { top: 0 !important; left: 0; transform: none; width: 100%; height: auto; max-height: none; min-height: 100%; animation: cq-fade var(--cq-d-base) var(--cq-ease) both; }
    .tr.solo .o-body { overflow: visible; }
    .tr.solo .vf { flex-wrap: wrap; overflow: visible; }
    .q-foot { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; }
    .q-foot .see-all { flex: 1 1 200px; }
    .pgr, .o-foot { display: inline-flex; align-items: center; gap: 6px; }
    .o-foot { justify-content: center; padding: 10px var(--cq-s4); border-top: 1px solid var(--cq-border); }
    .pg-t { font: var(--cq-text-data); color: var(--cq-text-2); font-variant-numeric: tabular-nums; min-width: 92px; text-align: center; }
    .cq-btn:disabled { opacity: .4; cursor: default; }
    .flip { transform: rotate(180deg); }
    .duo, .split { display: grid; grid-template-columns: minmax(0, 1fr); gap: var(--cq-s4); }
    @container w2 (min-width: 900px) { .duo { grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); } .split { grid-template-columns: minmax(0, .9fr) minmax(0, 1.1fr); } }
    .panel { background: var(--cq-surface-2); border: 1px solid var(--cq-border); border-radius: var(--cq-r-inner); padding: var(--cq-s4); min-width: 0; display: flex; flex-direction: column; gap: var(--cq-s3); }
    .ph { display: flex; gap: 10px; align-items: flex-start; }
    .ph h5 { margin: 0; font: var(--cq-text-title); color: var(--cq-text); }
    .ph p { margin: 2px 0 0; font: var(--cq-text-small); color: var(--cq-text-3); }
    .step { flex: none; display: inline-grid; place-items: center; width: 24px; height: 24px; border-radius: 50%; background: var(--cq-accent-soft); color: var(--cq-accent); font: 700 12px var(--cq-font-mono); }

    .funnel { display: flex; flex-direction: column; gap: 6px; }
    .fs-row { display: grid; grid-template-columns: minmax(0, 1fr); gap: 4px 12px; align-items: center; padding: 6px 8px; border-radius: var(--cq-r-chip); transition: background-color var(--cq-d-fast) var(--cq-ease); }
    .fs-row:hover { background: var(--cq-surface-2); }
    @container w2 (min-width: 520px) { .fs-row { grid-template-columns: minmax(0, 1.1fr) minmax(0, 1.2fr) 86px; } }
    .fs-info { display: flex; flex-direction: column; gap: 3px; min-width: 0; }
    .fs-info .cq-label { font-size: 10px; color: var(--c); }
    .fs-title { font: var(--cq-text-small); color: var(--cq-text); }
    .fs-shape { position: relative; height: 40px; display: grid; place-items: center; }
    .poly { position: absolute; inset: 0; background: linear-gradient(180deg, color-mix(in srgb, var(--c) 46%, transparent), color-mix(in srgb, var(--c) 26%, transparent)); transform-origin: center; animation: f-in 700ms var(--cq-ease) both; animation-delay: calc(var(--i) * 120ms); }
    @keyframes f-in { from { transform: scaleX(.15); opacity: 0; } }
    .fs-count { position: relative; font: 700 15px var(--cq-font-sans); color: var(--cq-text); font-variant-numeric: tabular-nums; text-shadow: 0 1px 2px color-mix(in srgb, var(--cq-bg) 60%, transparent); }
    .fs-pct { justify-self: start; font: var(--cq-text-data); font-weight: 700; padding: 3px 8px; border-radius: var(--cq-r-pill); color: var(--c); background: color-mix(in srgb, var(--c) 14%, transparent); white-space: nowrap; }
    @container w2 (min-width: 520px) { .fs-pct { justify-self: end; } }
    .fs-pct.base { color: var(--cq-text-3); background: var(--cq-surface-3); }

    .mx { width: 100%; height: auto; display: block; }
    .zone { cursor: default; transition: opacity var(--cq-d-base) var(--cq-ease); }
    .zone.dim { opacity: .45; }
    .zf { fill: color-mix(in srgb, var(--z) var(--a), transparent); stroke: var(--cq-surface-solid); stroke-width: 2.5; stroke-linejoin: round; }
    .zone:hover .zf { fill: color-mix(in srgb, var(--z) calc(var(--a) + 12%), transparent); }
    .zl { font: 700 13px var(--cq-font-mono); letter-spacing: .06em; fill: var(--z); }
    .zc { font: 700 24px var(--cq-font-sans); fill: var(--cq-text); font-variant-numeric: tabular-nums; }
    .zc.sm { font-size: 14px; fill: var(--cq-accent-2); }
    .zn { font: var(--cq-text-data); fill: var(--cq-text-3); }
    .mgl { stroke: var(--cq-border-strong); }
    .track { fill: var(--cq-surface-2); stroke: var(--cq-border-strong); stroke-width: 1.2; stroke-dasharray: 5 4; }
    .axl { font: 600 10px var(--cq-font-mono); fill: var(--cq-text-2); }
    .axl.mute { fill: var(--cq-text-3); }
    .axt { font: 700 10.5px var(--cq-font-mono); letter-spacing: .12em; fill: var(--cq-accent-2); }

    .radar-panel { align-items: stretch; }
    .hud { display: flex; flex-wrap: wrap; justify-content: space-between; gap: 6px; font: var(--cq-text-label); font-size: 10px; letter-spacing: .08em; color: var(--cq-text-3); }
    .hud-s { display: inline-flex; align-items: center; gap: 6px; color: var(--cq-accent-2); }
    .sweep-dot { background: var(--cq-accent-2); animation: cq-pulse 1.6s var(--cq-ease) infinite; }
    .hud-t { color: var(--cq-text-2); }
    .radar { width: 100%; max-width: 440px; align-self: center; height: auto; display: block; overflow: visible; }
    .bezel { fill: var(--cq-surface-3); stroke: var(--cq-border); stroke-width: 1.5; }
    .scope { stroke: color-mix(in srgb, var(--cq-accent-2) 30%, transparent); stroke-width: 1.2; }
    .ring { fill: none; stroke: color-mix(in srgb, var(--z) 55%, transparent); stroke-width: 1.2; }
    .rl { font: 700 7.5px var(--cq-font-mono); letter-spacing: .06em; }
    .cross { stroke: color-mix(in srgb, var(--cq-accent-2) 18%, transparent); stroke-width: 1; }
    .cross.d { stroke-dasharray: 2 4; stroke-width: .8; }
    .sweep { transform-box: view-box; transform-origin: 140px 140px; animation: tr-sweep 5s linear infinite; pointer-events: none; }
    @keyframes tr-sweep { to { transform: rotate(360deg); } }
    .beam { stroke: var(--cq-accent-2); stroke-opacity: .8; stroke-width: 1.5; }
    .core { fill: var(--cq-accent-2); } .core-ring { fill: none; stroke: var(--cq-accent-2); stroke-opacity: .4; }
    .blip { cursor: pointer; outline: none; animation: cq-fade 500ms var(--cq-ease) both; animation-delay: calc(var(--i) * 70ms + 300ms); }
    .blip .pulse { fill: none; stroke: var(--b); stroke-width: 1.5; transform-box: fill-box; transform-origin: center; animation: cq-ping 2s var(--cq-ease) infinite; }
    .blip .glow { fill: var(--b); fill-opacity: .28; transition: fill-opacity var(--cq-d-fast) var(--cq-ease); }
    .blip .dot { fill: var(--b); stroke: var(--cq-text); stroke-width: 1.4; transform-box: fill-box; transform-origin: center; transition: transform var(--cq-d-base) var(--cq-ease-spring); }
    .blip .tag { opacity: 0; transition: opacity var(--cq-d-fast) var(--cq-ease); pointer-events: none; }
    .blip .tag rect { fill: var(--cq-surface-solid); stroke: var(--b); stroke-width: .8; }
    .blip .tag text { font: 600 8.5px var(--cq-font-mono); fill: var(--cq-text); }
    .blip.hot .tag, .blip:hover .tag, .blip:focus-visible .tag { opacity: 1; }
    .blip.hot .dot, .blip:hover .dot, .blip:focus-visible .dot { transform: scale(1.3); }
    .blip.hot .glow { fill-opacity: .5; }
    .cap { display: flex; align-items: center; justify-content: center; gap: 6px; font: var(--cq-text-small); color: var(--cq-text-2); }

    .q-head { display: flex; justify-content: space-between; align-items: center; gap: 8px; }
    .rel { position: relative; }
    .pop { position: absolute; right: 0; top: calc(100% + 6px); z-index: 12; width: 300px; max-width: 80vw; padding: 6px; border-radius: var(--cq-r-inner); background: var(--cq-surface-solid); border: 1px solid var(--cq-border-strong); box-shadow: 0 18px 40px -16px rgba(0,0,0,.5); display: flex; flex-direction: column; gap: 2px; animation: cq-rise 200ms var(--cq-ease) both; }
    .pop button { display: flex; gap: 10px; align-items: flex-start; text-align: left; border: 0; background: transparent; padding: 10px; border-radius: var(--cq-r-chip); color: var(--cq-text); cursor: pointer; }
    .pop button:hover, .pop button:focus-visible { background: var(--cq-surface-3); outline: none; }
    .pop cq-icon { color: var(--cq-accent); margin-top: 1px; }
    .pop strong { display: block; font: var(--cq-text-small); font-weight: 700; }
    .pop small { display: block; font: var(--cq-text-small); color: var(--cq-text-3); margin-top: 2px; }
    .q-list { display: flex; flex-direction: column; gap: 6px; flex: 1; overflow: auto; max-height: 520px; }
    .q-item {
      display: grid; grid-template-columns: 22px minmax(0, 1fr) auto 14px; gap: 10px; align-items: center; text-align: left;
      padding: 10px 12px; border-radius: var(--cq-r-chip); border: 1px solid var(--cq-border); background: var(--cq-surface-2); color: var(--cq-text); cursor: pointer; font: inherit;
      animation: cq-rise 420ms var(--cq-ease) both; animation-delay: calc(var(--i) * 40ms);
      transition: border-color var(--cq-d-fast) var(--cq-ease), background-color var(--cq-d-fast) var(--cq-ease), transform var(--cq-d-base) var(--cq-ease);
    }
    .q-item:hover, .q-item.on { border-color: var(--cq-border-strong); background: var(--cq-surface-3); }
    .q-item.on { box-shadow: inset 3px 0 0 var(--cq-accent); }
    .q-item:focus-visible { outline: 2px solid var(--cq-accent); outline-offset: 1px; }
    .q-rank { font: 700 11px var(--cq-font-mono); color: var(--cq-text-3); text-align: center; }
    .q-main { display: flex; flex-direction: column; gap: 4px; min-width: 0; }
    .q-tags, .tags { display: flex; flex-wrap: wrap; gap: 4px; }
    .q-title { font: var(--cq-text-small); font-weight: 600; color: var(--cq-text); overflow: hidden; text-overflow: ellipsis; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; }
    .q-stat { display: flex; flex-direction: column; align-items: flex-end; }
    .q-stat b { font: 700 16px var(--cq-font-sans); color: var(--cq-critical); font-variant-numeric: tabular-nums; }
    .q-stat small { font: var(--cq-text-data); font-size: 9.5px; color: var(--cq-text-3); text-transform: uppercase; letter-spacing: .04em; }
    .q-chev { color: var(--cq-text-3); transition: transform var(--cq-d-fast) var(--cq-ease); }
    .q-item:hover .q-chev { transform: translateX(2px); color: var(--cq-text); }
    .sev, .ver { font: var(--cq-text-data); font-size: 10px; font-weight: 700; letter-spacing: .04em; padding: 2px 7px; border-radius: var(--cq-r-chip); }
    .sev { color: var(--s); background: color-mix(in srgb, var(--s) 14%, transparent); }
    .ver { color: var(--v); border: 1px solid color-mix(in srgb, var(--v) 50%, transparent); }
    .see-all { align-self: stretch; display: inline-flex; justify-content: center; align-items: center; gap: 6px; height: 36px; border-radius: var(--cq-r-chip); border: 1px dashed var(--cq-border-strong); background: transparent; color: var(--cq-accent); font: var(--cq-text-small); font-weight: 700; cursor: pointer; transition: background-color var(--cq-d-fast) var(--cq-ease); }
    .see-all:hover { background: var(--cq-accent-soft); }
    .see-all:focus-visible { outline: 2px solid var(--cq-accent); outline-offset: 2px; }
    .empty { font: var(--cq-text-small); color: var(--cq-text-3); text-align: center; padding: var(--cq-s4); }

    .legend { display: flex; flex-direction: column; gap: 8px; padding: var(--cq-s3) var(--cq-s4); border-radius: var(--cq-r-inner); border: 1px solid var(--cq-border); background: var(--cq-surface-2); }
    .lg-items { display: grid; grid-template-columns: repeat(auto-fit, minmax(180px, 1fr)); gap: 10px 16px; }
    .lg { display: flex; flex-direction: column; gap: 3px; padding-left: 10px; border-left: 2px solid var(--v); }
    .lg-n { display: inline-flex; align-items: center; gap: 6px; font: 700 12px var(--cq-font-mono); color: var(--v); letter-spacing: .06em; }
    .lg-n i { width: 7px; height: 7px; border-radius: 50%; background: var(--v); }
    .lg-d { font: var(--cq-text-small); color: var(--cq-text-2); }
    .feeds { display: flex; flex-wrap: wrap; align-items: center; gap: 8px 12px; }
    .feed-links { display: flex; flex-wrap: wrap; gap: 6px; }
    .feed-links a { display: inline-flex; align-items: center; gap: 3px; font: var(--cq-text-data); color: var(--cq-text-2); text-decoration: none; padding: 3px 8px; border-radius: var(--cq-r-pill); border: 1px solid var(--cq-border); background: var(--cq-surface-2); transition: color var(--cq-d-fast) var(--cq-ease), border-color var(--cq-d-fast) var(--cq-ease); }
    .feed-links a:hover { color: var(--cq-accent); border-color: var(--cq-accent); }
    .feed-links a:focus-visible { outline: 2px solid var(--cq-accent); outline-offset: 2px; }

    /* Overlay panels (in place, inside the widget) */
    .scrim { position: absolute; inset: 0; z-index: 8; border-radius: var(--cq-r-inner); background: color-mix(in srgb, var(--cq-bg) 55%, transparent); backdrop-filter: blur(3px); animation: cq-fade var(--cq-d-base) var(--cq-ease); }
    .scrim.top { z-index: 10; }
    .ovl {
      position: absolute; z-index: 9; left: 50%; transform: translateX(-50%); width: min(980px, 100%); max-height: calc(100vh - 150px);
      display: flex; flex-direction: column; border-radius: var(--cq-r-inner); overflow: hidden;
      background: var(--cq-surface-solid); border: 1px solid var(--cq-border-strong); box-shadow: 0 30px 80px -24px rgba(0,0,0,.55);
      animation: ovl-in var(--cq-d-slow) var(--cq-ease) both;
    }
    .ovl.all { height: 760px; }
    .ovl.dossier { z-index: 11; width: min(860px, 100%); height: 720px; }
    @keyframes ovl-in { from { opacity: 0; transform: translate(-50%, 16px) scale(.985); } }
    .o-head { display: flex; flex-wrap: wrap; justify-content: space-between; align-items: center; gap: 10px; padding: var(--cq-s4); border-bottom: 1px solid var(--cq-border); }
    .o-title { display: flex; align-items: center; gap: 8px; color: var(--cq-accent); }
    .o-title h4, .d-title { margin: 0; font: var(--cq-text-title); font-size: 15px; color: var(--cq-text); }
    .d-title { flex: 1; min-width: 200px; }
    .o-acts { display: flex; align-items: center; gap: 6px; }
    .search { display: inline-flex; align-items: center; gap: 6px; height: 32px; padding: 0 10px; border-radius: var(--cq-r-pill); border: 1px solid var(--cq-border); background: var(--cq-surface-2); color: var(--cq-text-3); }
    .search:focus-within { outline: 2px solid var(--cq-accent); outline-offset: 2px; }
    .search input { border: 0; background: transparent; outline: none; color: var(--cq-text); font: var(--cq-text-small); width: min(260px, 46vw); }
    .clr { border: 0; background: transparent; color: var(--cq-text-3); cursor: pointer; display: inline-grid; place-items: center; }
    .vf { display: flex; gap: 6px; padding: 10px var(--cq-s4); border-bottom: 1px solid var(--cq-border); overflow-x: auto; }
    .pill { flex: none; display: inline-flex; align-items: center; gap: 6px; height: 28px; padding: 0 12px; border-radius: var(--cq-r-pill); border: 1px solid var(--cq-border); background: var(--cq-surface-2); color: var(--cq-text-2); font: var(--cq-text-label); letter-spacing: .05em; cursor: pointer; }
    .pill i { width: 7px; height: 7px; border-radius: 50%; background: var(--v); }
    .pill span { font-variant-numeric: tabular-nums; padding: 1px 6px; border-radius: var(--cq-r-pill); background: var(--cq-surface-3); color: var(--cq-text); }
    .pill.on { border-color: var(--v); color: var(--cq-text); background: color-mix(in srgb, var(--v) 12%, transparent); }
    .pill:focus-visible { outline: 2px solid var(--cq-accent); outline-offset: 2px; }
    .o-body { flex: 1; overflow: auto; padding: var(--cq-s2) var(--cq-s4) var(--cq-s4); }
    .trow { width: 100%; display: grid; grid-template-columns: minmax(0, 1fr); gap: 8px; padding: 12px; border-radius: var(--cq-r-chip); border: 1px solid var(--cq-border); background: var(--cq-surface-2); margin-top: 6px; text-align: left; color: var(--cq-text); font: inherit; cursor: pointer; content-visibility: auto; contain-intrinsic-size: auto 92px; transition: border-color var(--cq-d-fast) var(--cq-ease), background-color var(--cq-d-fast) var(--cq-ease); }
    .trow:hover { border-color: var(--cq-border-strong); background: var(--cq-surface-3); }
    .trow:focus-visible { outline: 2px solid var(--cq-accent); outline-offset: 1px; }
    .trow.th { display: none; }
    @container w2 (min-width: 720px) {
      .trow { grid-template-columns: minmax(0, 1fr) 170px 150px 80px; align-items: center; }
      .trow.th { display: grid; position: sticky; top: 0; z-index: 1; cursor: default; background: var(--cq-surface-solid); font: var(--cq-text-label); letter-spacing: .06em; text-transform: uppercase; color: var(--cq-text-3); border-color: transparent; }
      .r { text-align: right; align-items: flex-end; }
    }
    .tv { display: flex; flex-direction: column; gap: 4px; min-width: 0; }
    .tv-top { display: flex; flex-wrap: wrap; align-items: center; gap: 6px; }
    .cve { font: 700 12px var(--cq-font-mono); color: var(--cq-accent); }
    .kev, .zd { font: var(--cq-text-data); font-size: 9.5px; font-weight: 700; padding: 1px 6px; border-radius: var(--cq-r-chip); }
    .kev { color: var(--cq-critical); background: var(--cq-critical-soft); }
    .zd { color: var(--cq-text-inverse); background: var(--cq-critical); }
    .tv-title { font: var(--cq-text-small); font-weight: 600; }
    .tv-x { display: inline-flex; align-items: center; gap: 4px; font: var(--cq-text-data); color: var(--cq-text-3); }
    .tv-x cq-icon { color: var(--cq-medium); }
    .scores { display: flex; flex-wrap: wrap; gap: 4px 10px; font: var(--cq-text-data); color: var(--cq-text-3); }
    .scores b { font-variant-numeric: tabular-nums; }
    .gaps { display: flex; flex-direction: column; }
    .gaps b { font: 700 16px var(--cq-font-sans); color: var(--cq-critical); font-variant-numeric: tabular-nums; }
    .gaps small { font: var(--cq-text-data); font-size: 9.5px; color: var(--cq-text-3); text-transform: uppercase; }
    .o-empty { display: flex; flex-direction: column; align-items: center; gap: 10px; padding: var(--cq-s10) var(--cq-s4); color: var(--cq-text-3); font: var(--cq-text-small); text-align: center; }

    .d-body { display: flex; flex-direction: column; gap: var(--cq-s3); padding-top: var(--cq-s3); }
    .d-tags { display: flex; flex-wrap: wrap; gap: 6px; align-items: center; }
    .chip-ae { display: inline-flex; align-items: center; gap: 6px; padding: 3px 9px; border-radius: var(--cq-r-pill); font: var(--cq-text-data); font-weight: 700; letter-spacing: .04em; color: var(--cq-critical); background: var(--cq-critical-soft); }
    .chip-ae .cq-dot { background: var(--cq-critical); animation: cq-pulse 1.4s var(--cq-ease) infinite; }
    .d-tabs { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 4px; padding: 4px; border-radius: var(--cq-r-inner); background: var(--cq-surface-2); border: 1px solid var(--cq-border); }
    .d-tabs button { display: flex; align-items: center; gap: 8px; justify-content: center; text-align: left; min-height: 36px; padding: 6px 8px; border: 0; border-radius: var(--cq-r-chip); background: transparent; color: var(--cq-text-3); font: var(--cq-text-label); font-size: 10.5px; letter-spacing: .05em; cursor: pointer; transition: all var(--cq-d-fast) var(--cq-ease); }
    .d-tabs button:hover { color: var(--cq-text); }
    .d-tabs button.on { background: var(--cq-surface-solid); color: var(--cq-text); box-shadow: 0 1px 3px rgba(0,0,0,.18); }
    .d-tabs button:focus-visible { outline: 2px solid var(--cq-accent); outline-offset: 1px; }
    .tk { flex: none; display: inline-grid; place-items: center; width: 20px; height: 20px; border-radius: var(--cq-r-chip); background: var(--cq-accent-soft); color: var(--cq-accent); font-weight: 700; }
    .pane { display: flex; flex-direction: column; gap: var(--cq-s3); animation: cq-fade 300ms var(--cq-ease); }
    .row { display: flex; flex-direction: column; gap: 6px; }
    .desc { margin: 0; font: var(--cq-text-body); color: var(--cq-text); white-space: pre-line; }
    .desc.clamp { display: -webkit-box; -webkit-line-clamp: 3; -webkit-box-orient: vertical; overflow: hidden; }
    .more { align-self: flex-start; border: 0; background: transparent; padding: 0; color: var(--cq-accent); font: var(--cq-text-small); font-weight: 700; cursor: pointer; }
    .more:focus-visible { outline: 2px solid var(--cq-accent); outline-offset: 2px; border-radius: 4px; }
    .ai { margin: 0; display: flex; gap: 8px; padding: 10px 12px; border-radius: var(--cq-r-chip); background: var(--cq-accent-soft); font: var(--cq-text-body); color: var(--cq-text); }
    .ai cq-icon { color: var(--cq-accent); margin-top: 2px; }
    .meta { display: flex; flex-direction: column; gap: 8px; }
    .meta-row { display: grid; grid-template-columns: 110px minmax(0, 1fr); gap: 8px; align-items: baseline; }
    .meta-l { font: var(--cq-text-label); font-size: 10px; letter-spacing: .06em; text-transform: uppercase; color: var(--cq-text-3); }
    .pills-c { display: flex; flex-wrap: wrap; gap: 5px; align-items: center; }
    .mp { font: var(--cq-text-data); padding: 3px 8px; border-radius: var(--cq-r-pill); border: 1px solid var(--cq-border); background: var(--cq-surface-2); color: var(--cq-text); }
    .mp.campaigns { border-color: color-mix(in srgb, var(--cq-accent) 40%, transparent); }
    .mp.actors { border-color: color-mix(in srgb, var(--cq-high) 45%, transparent); }
    .mp.malware { border-color: color-mix(in srgb, var(--cq-critical) 45%, transparent); }
    .none { font: var(--cq-text-small); color: var(--cq-text-3); }
    .mitre { display: flex; flex-direction: column; gap: 8px; }
    .mitre-row { display: grid; grid-template-columns: repeat(auto-fill, minmax(170px, 1fr)); gap: 8px; }
    .mc { display: flex; flex-direction: column; gap: 3px; padding: 10px; border-radius: var(--cq-r-chip); border: 1px solid var(--cq-border); background: var(--cq-surface-2); }
    .mc-t { font: var(--cq-text-data); font-size: 10px; color: var(--cq-text-3); }
    .mc-id { font: 700 13px var(--cq-font-mono); color: var(--cq-accent); }
    .mc-n { font: var(--cq-text-small); color: var(--cq-text); }
    .axes { display: grid; grid-template-columns: minmax(0, 1fr); gap: var(--cq-s3); }
    @container w2 (min-width: 720px) { .axes { grid-template-columns: repeat(2, minmax(0, 1fr)); } }
    .axis { padding: var(--cq-s3); border-radius: var(--cq-r-inner); border: 1px solid var(--cq-border); background: var(--cq-surface-2); display: flex; flex-direction: column; gap: 10px; }
    .ax-h { display: flex; justify-content: space-between; gap: 8px; font: var(--cq-text-small); font-weight: 600; color: var(--cq-text); }
    .ax-h b { font: 700 12px var(--cq-font-mono); text-transform: uppercase; letter-spacing: .05em; }
    .meter { height: 8px; border-radius: var(--cq-r-pill); background: var(--cq-surface-3); overflow: hidden; }
    .fill { height: 100%; border-radius: inherit; animation: m-in var(--cq-d-draw) var(--cq-ease) both; transition: width var(--cq-d-slow) var(--cq-ease); }
    .fm { background: linear-gradient(90deg, var(--cq-good), var(--cq-critical)); }
    .fe { background: linear-gradient(90deg, var(--cq-good), var(--cq-high)); }
    @keyframes m-in { from { width: 0; } }
    .evs { display: flex; flex-wrap: wrap; gap: 6px; }
    .ev { font: var(--cq-text-data); font-size: 10.5px; padding: 3px 8px; border-radius: var(--cq-r-chip); border: 1px dashed var(--cq-border-strong); color: var(--cq-text-3); }
    .ev.st-r { color: var(--cq-critical); background: var(--cq-critical-soft); border: 1px solid color-mix(in srgb, var(--cq-critical) 40%, transparent); }
    .ev.st-w { color: var(--cq-high); background: color-mix(in srgb, var(--cq-high) 12%, transparent); border: 1px solid color-mix(in srgb, var(--cq-high) 40%, transparent); }
    .ev.st-g { color: var(--cq-good); background: var(--cq-good-soft); border: 1px solid color-mix(in srgb, var(--cq-good) 40%, transparent); }
    .ev.st-on { color: var(--cq-accent-2); background: color-mix(in srgb, var(--cq-accent-2) 10%, transparent); border: 1px solid color-mix(in srgb, var(--cq-accent-2) 35%, transparent); }
    .rungs { gap: 8px; }
    .rung { display: grid; grid-template-columns: 32px minmax(0, 1fr); gap: 10px 12px; align-items: center; padding: 12px; border-radius: var(--cq-r-inner); border: 1px solid var(--cq-border); background: var(--cq-surface-2); animation: cq-rise 400ms var(--cq-ease) both; animation-delay: calc(var(--i) * 70ms); }
    @container w2 (min-width: 600px) { .rung { grid-template-columns: 32px minmax(0, 1fr) auto; } }
    .rn { display: inline-grid; place-items: center; width: 32px; height: 32px; border-radius: 50%; border: 1px solid color-mix(in srgb, var(--r) 45%, transparent); color: var(--r); font: 700 14px var(--cq-font-mono); }
    .rd h6 { margin: 0; font: var(--cq-text-title); color: var(--cq-text); }
    .rd p { margin: 3px 0 0; font: var(--cq-text-small); color: var(--cq-text-2); }
    .rb { justify-self: start; grid-column: 2; font: var(--cq-text-data); font-weight: 700; padding: 5px 10px; border-radius: var(--cq-r-chip); color: var(--r); background: color-mix(in srgb, var(--r) 12%, transparent); border: 1px solid color-mix(in srgb, var(--r) 40%, transparent); white-space: nowrap; }
    @container w2 (min-width: 600px) { .rb { grid-column: auto; justify-self: end; } }
    .d-foot { padding: 10px var(--cq-s4); border-top: 1px solid var(--cq-border); font: var(--cq-text-data); color: var(--cq-text-3); }
  `],
})
export class ThreatRadarComponent {
  private readonly host = inject(ElementRef).nativeElement as HTMLElement;

  protected readonly legend = LEGEND;
  protected readonly modalVerdicts: Array<'ACT' | 'ATTEND' | 'WATCH' | 'MONITOR'> = ['ACT', 'ATTEND', 'WATCH', 'MONITOR'];
  protected readonly dossierTabs: Array<{ k: 'A' | 'B' | 'C'; label: string }> = [
    { k: 'A', label: "WHAT'S HAPPENING IN THE WILD" }, { k: 'B', label: 'WHY IT MATTERS TO ME' }, { k: 'C', label: 'REMEDIATION PRIORITY LADDER' },
  ];
  protected readonly metaGroups: Array<{ key: 'campaigns' | 'actors' | 'malware'; label: string }> = [
    { key: 'campaigns', label: 'Campaigns' }, { key: 'actors', label: 'Threat actors' }, { key: 'malware', label: 'Malware' },
  ];
  protected readonly hitlistCount = DEFAULT_HITLIST_DATA.items.length || 7;

  /**
   * 'all' = whole widget; 'header' = scope + active targets / defence domains / critical audit gaps;
   * 'matrix' = Categorisation · Match × Exposure; 'top10' = the top 10 priority queue (with dossier and catalogue).
   */
  @Input() part: 'all' | 'header' | 'matrix' | 'top10' = 'all';
  /* Scope lives in LiveThreatLinks so the header's picker drives the matrix and catalogue widgets. */
  private readonly links = inject(LiveThreatLinks);

  protected readonly mainView = signal<'board' | 'hitlist'>('board');
  /* Paging (single-part cards only; part 'all' keeps the full lists). */
  protected readonly Q_PAGE = 5;
  protected readonly M_PAGE = 8;
  protected readonly qPage = signal(0);
  protected readonly allPage = signal(0);
  protected readonly selectedDomain = computed(() => this.links.domain() || 'ALL');
  protected readonly selectedTech = computed(() => this.links.tech() || 'ALL');
  protected readonly hovered = signal<ThreatItem | null>(null);
  protected readonly selected = signal<ThreatItem | null>(null);
  protected readonly modalTab = signal<'A' | 'B' | 'C'>('A');
  protected readonly descExpanded = signal(false);
  protected readonly expanded = signal<Record<string, boolean>>({});
  protected readonly allOpen = signal(false);
  protected readonly modalFilter = signal<'ALL' | 'ACT' | 'ATTEND' | 'WATCH' | 'MONITOR'>('ALL');
  protected readonly modalQuery = signal('');
  protected readonly exportOpen = signal(false);
  protected readonly hoverZone = signal<Verdict | null>(null);
  protected readonly tip = signal<BTip | null>(null);
  protected readonly allTop = signal(0);
  protected readonly dossierTop = signal(0);

  /* ---- data (legacy loadThreatRadarData) ---- */
  protected totalOpenGaps = 0;
  protected totalCriticalGaps = 0;
  protected totalDevices = 0;
  protected globalCvePool = 0;
  protected funnelSteps: FunnelStep[] = [
    { title: 'All known vulnerabilities', count: 385524, percentKept: 'baseline', color: 'var(--cq-text-3)', poly: 'polygon(0% 0%, 100% 0%, 88% 100%, 12% 100%)', tag: 'GLOBAL POOL' },
    { title: 'Found in my environment (VA scan & Version-confirmed)', count: 821, percentKept: '0.21% kept', color: 'var(--cq-low)', poly: 'polygon(12% 0%, 88% 0%, 76% 100%, 24% 100%)', tag: 'VA SCAN & VERSION MATCH' },
    { title: '…that are exploitable', count: 318, percentKept: '38.7% kept', color: 'var(--cq-medium)', poly: 'polygon(24% 0%, 76% 0%, 64% 100%, 36% 100%)', tag: 'CISA KEV / EPSS' },
    { title: '…exposed → your verdict list', count: 200, percentKept: '62.9% kept', color: 'var(--cq-critical)', poly: 'polygon(36% 0%, 64% 0%, 52% 100%, 48% 100%)', tag: 'EXPOSED ESTATE' },
  ];
  protected intelligenceFeeds: IntelFeed[] = [
    { name: 'CISA KEV', url: 'https://www.cisa.gov/known-exploited-vulnerabilities-catalog' },
    { name: 'MITRE ATT&CK', url: 'https://attack.mitre.org' },
    { name: 'AlienVault OTX', url: 'https://otx.alienvault.com' },
    { name: 'VulnCheck', url: 'https://vulncheck.com' },
    { name: 'Vendor CERT', url: 'https://security.paloaltonetworks.com' },
    { name: 'MISP Galaxy', url: 'https://galaxy.misp-project.org' },
    { name: 'OSV', url: 'https://osv.dev' },
    { name: 'ThreatFox', url: 'https://threatfox.abuse.ch' },
  ];
  protected domainList: DomainItem[] = [];
  private readonly techLabelMap = new Map<string, string>();
  private readonly techDomainMap = new Map<string, string>();
  protected allThreats: ThreatItem[] = [];
  protected top10: ThreatItem[] = [];

  constructor() {
    const res = endpoint<any>('threat-radar');
    if (!res) return;
    this.totalOpenGaps = res.total_open_gaps ?? 0;
    this.totalCriticalGaps = res.total_critical_gaps ?? 0;
    this.totalDevices = res.total_devices ?? 0;
    // Clone so enrichment never mutates the shared mock payload.
    let all: ThreatItem[] = (typeof structuredClone === 'function' ? structuredClone(res.threats || []) : JSON.parse(JSON.stringify(res.threats || [])));
    if (all.length) all = all.map(t => this.enrichThreat(t));

    const fs = res.metadata?.funnel_summary;
    if (fs) {
      const globalCount = fs.global_cve_pool || 385524;
      this.globalCvePool = globalCount;
      this.funnelSteps[0].count = globalCount;
      const s2 = fs.va_scan_hits_count || 821;
      this.funnelSteps[1].count = s2;
      this.funnelSteps[1].percentKept = `${((s2 / globalCount) * 100).toFixed(2)}% kept`;
      const s3 = fs.exploitable_pool || 318;
      this.funnelSteps[2].count = s3;
      this.funnelSteps[2].percentKept = `${((s3 / s2) * 100).toFixed(1)}% kept`;
      const s4 = fs.exposed_verdict_count || all.length || 200;
      this.funnelSteps[3].count = s4;
      this.funnelSteps[3].percentKept = `${((s4 / s3) * 100).toFixed(1)}% kept`;
    }
    if (res.intelligence_feeds && res.intelligence_feeds.length > 0) this.intelligenceFeeds = res.intelligence_feeds;
    this.buildDomains(res.domains_summary, all, res.available_techs || []);

    const w: Record<string, number> = { ACT: 0, ATTEND: 1, WATCH: 2, MONITOR: 3, TRACK: 4 };
    const sorted = [...all].sort((a, b) => {
      const va = w[a.verdict] ?? 99, vb = w[b.verdict] ?? 99;
      return va !== vb ? va - vb : (a.r || 999) - (b.r || 999);
    });
    this.allThreats = sorted;
    this.top10 = sorted.slice(0, 10);
  }

  private buildDomains(summary: Record<string, string[]> | undefined, threats: ThreatItem[], available: string[]): void {
    const map = new Map<string, Set<string>>();
    threats.forEach(t => {
      const domain = t.domain || this.domainFor(t.tech);
      this.techLabelMap.set(t.tech, t.tech_label || this.formatTechLabel(t.tech));
      this.techDomainMap.set(t.tech, domain);
      if (!map.has(domain)) map.set(domain, new Set());
      map.get(domain)!.add(t.tech);
    });
    if (summary) {
      Object.entries(summary).forEach(([d, keys]) => {
        if (!map.has(d)) map.set(d, new Set());
        keys.forEach(k => {
          map.get(d)!.add(k);
          if (!this.techDomainMap.has(k)) this.techDomainMap.set(k, d);
          if (!this.techLabelMap.has(k)) this.techLabelMap.set(k, this.formatTechLabel(k));
        });
      });
    }
    available.forEach(k => {
      if (!this.techLabelMap.has(k)) this.techLabelMap.set(k, this.formatTechLabel(k));
      if (!this.techDomainMap.has(k)) this.techDomainMap.set(k, 'Network Security');
    });
    this.domainList = Array.from(map.entries()).map(([name, keys]) => ({ name, techKeys: Array.from(keys) }));
  }

  /* ---- scope ---- */
  protected onScopeChanged(scope: BScope): void {
    this.links.domain.set(scope.domain || '');
    this.links.tech.set(scope.tech || '');
  }
  /** Legacy scopedCandidateThreats: client-side filter by tech, else by domain. */
  protected readonly scoped = computed(() => {
    const tech = this.selectedTech(), dom = this.selectedDomain();
    if (tech !== 'ALL') return this.allThreats.filter(t => t.tech === tech);
    if (dom !== 'ALL') return this.allThreats.filter(t => this.domainFor(t.tech) === dom);
    return this.allThreats;
  });

  protected zoneCount(zone: Verdict): number {
    const scoped = this.scoped();
    if (zone === 'TRACK') {
      const explicit = scoped.filter(t => t.verdict === 'TRACK').length;
      if (explicit > 0) return explicit;
      if (this.globalCvePool > 0) return Math.max(0, this.globalCvePool - (this.funnelSteps[1]?.count || scoped.length));
      return 385524;
    }
    return scoped.filter(t => t.verdict === zone).length;
  }

  protected zoneTip(ev: PointerEvent, z: Verdict): void {
    this.hoverZone.set(z);
    const desc = z === 'TRACK' ? 'Not matched · exposure N/A' : LEGEND.find(l => l.v === z)?.desc ?? '';
    this.tip.set(tipAt(this.host, ev.clientX, ev.clientY, `${z} · ${this.zoneCount(z).toLocaleString('en-US')}`, desc));
  }
  protected tipAtEv(ev: PointerEvent, title: string, text: string): BTip { return tipAt(this.host, ev.clientX, ev.clientY, title, text); }

  /* ---- radar ---- */
  protected blipX(t: ThreatItem): number { return Number((140 + (t.r / 60) * 104 * Math.cos((t.ang * Math.PI) / 180)).toFixed(1)); }
  protected blipY(t: ThreatItem): number { return Number((140 + (t.r / 60) * 104 * Math.sin((t.ang * Math.PI) / 180)).toFixed(1)); }
  protected blipColor(t: ThreatItem): string { return BLIP_COLOR[t.color] ?? V_COLOR[t.verdict] ?? 'var(--cq-text-3)'; }
  protected isHot(t: ThreatItem): boolean { return this.hovered()?.id === t.id || this.selected()?.id === t.id; }
  protected vColor(v: string): string { return V_COLOR[v] ?? 'var(--cq-text-3)'; }
  protected sevColor(s: string): string { return SEV_COLOR[s] ?? 'var(--cq-text-3)'; }

  /* ---- panels ---- */
  protected openModal(t: ThreatItem): void {
    this.tip.set(null);
    this.dossierTop.set(panelTop(this.host, 720));
    this.selected.set(this.enrichThreat(t));
    this.modalTab.set('A');
    this.descExpanded.set(false);
    this.expanded.set({});
  }
  protected closeModal(): void { this.selected.set(null); this.modalTab.set('A'); this.descExpanded.set(false); this.expanded.set({}); }
  protected openAll(): void { this.allTop.set(panelTop(this.host, 760)); this.allOpen.set(true); this.modalFilter.set('ALL'); this.modalQuery.set(''); this.allPage.set(0); }
  protected closeAll(): void { this.allOpen.set(false); this.modalQuery.set(''); }

  @HostListener('document:keydown.escape')
  protected onEsc(): void {
    if (this.selected()) this.closeModal();
    else if (this.allOpen()) this.closeAll();
    this.exportOpen.set(false);
  }
  @HostListener('document:click')
  protected onDocClick(): void { this.exportOpen.set(false); }

  protected verdictCountInAll(v: string): number { return this.allThreats.filter(t => t.verdict === v).length; }
  /** Legacy filteredModalThreats (note: legacy searches the full catalog, not the scoped one). */
  protected readonly filteredModal = computed(() => {
    let list = this.allThreats;
    const f = this.modalFilter();
    if (f !== 'ALL') list = list.filter(t => t.verdict === f);
    const q = this.modalQuery().trim().toLowerCase();
    if (q) {
      list = list.filter(t =>
        (t.cve_id && t.cve_id.toLowerCase().includes(q)) || (t.title && t.title.toLowerCase().includes(q)) ||
        (t.tech && t.tech.toLowerCase().includes(q)) || (t.tech_label && t.tech_label.toLowerCase().includes(q)) ||
        (t.verdict && t.verdict.toLowerCase().includes(q)) || (t.sev && t.sev.toLowerCase().includes(q)) ||
        (t.category && t.category.toLowerCase().includes(q)) || (t.vulncheck_exploit_type && t.vulncheck_exploit_type.toLowerCase().includes(q)));
    }
    return list;
  });

  /* ---- paging (part !== 'all') ---- */
  protected readonly qPages = computed(() => (this.part === 'all' ? 1 : Math.max(1, Math.ceil(this.top10.length / this.Q_PAGE))));
  protected readonly qStart = computed(() => (this.part === 'all' ? 0 : Math.min(this.qPage(), this.qPages() - 1) * this.Q_PAGE));
  protected readonly queue = computed(() => (this.part === 'all' ? this.top10 : this.top10.slice(this.qStart(), this.qStart() + this.Q_PAGE)));
  protected readonly mPages = computed(() => (this.part === 'all' ? 1 : Math.max(1, Math.ceil(this.filteredModal().length / this.M_PAGE))));
  protected readonly mPage = computed(() => Math.min(this.allPage(), this.mPages() - 1));
  protected readonly modalRows = computed(() => (this.part === 'all' ? this.filteredModal() : this.filteredModal().slice(this.mPage() * this.M_PAGE, (this.mPage() + 1) * this.M_PAGE)));

  /* ---- legacy getters ---- */
  protected formatThreatTitle(t: ThreatItem | null): string {
    if (!t) return '';
    const cve = (t.cve_id || '').trim();
    let title = (t.title || '').trim();
    if (!cve) return title;
    title = title.replace(/^CVE-\d{4}-\d+\s*[—:\-·]\s*/i, '').trim();
    return `${cve} — ${title}`;
  }
  protected openGapCount(t: ThreatItem): string {
    if (t.open_gaps_count !== undefined) return String(t.open_gaps_count);
    return t.matched?.find(c => c.src === 'audit')?.n ?? '0';
  }
  protected isActivelyExploited(t: ThreatItem | null): boolean {
    if (!t) return false;
    if (t.in_kev === true || t.cisa_kev === true) return true;
    const src = (t.source || '').toUpperCase();
    if (src.includes('KEV') || src.includes('CISA')) return true;
    return t.pulse === true;
  }
  protected exploitType(t: ThreatItem | null): string { return t ? (t.vulncheck_exploit_type || t.exploit_type || t.exploit_class || this.categoryTag(t.category)) : ''; }
  private categoryTag(category?: string): string {
    if (!category) return 'Actively Exploited';
    const l = category.toLowerCase();
    if (l.includes('high likelihood')) return 'High Likelihood';
    if (l.includes('impactful')) return 'Impactful';
    return 'Actively Exploited';
  }
  private domainFor(tech: string): string {
    if (this.techDomainMap.has(tech)) return this.techDomainMap.get(tech)!;
    switch (tech) {
      case 'ActiveDirectory': case 'IAM': return 'Identity & Access';
      case 'WAF': case 'AppSec': return 'Application Security';
      case 'EndpointSecurity': return 'Endpoint Security';
      case 'DataSec': return 'Data Security';
      case 'EmailSec': return 'Email Security';
      case 'SecMon': case 'VM': return 'Security Operations';
      default: return 'Network Security';
    }
  }
  private formatTechLabel(key: string): string {
    const d: Record<string, string> = {
      ActiveDirectory: 'Active Directory', IAM: 'Identity & Access (IAM)', WAF: 'Web App Firewall (WAF)', AppSec: 'Application Security (SAST/DAST)',
      EndpointSecurity: 'Endpoint Protection / EDR', EmailSec: 'Secure Email Gateway', DataSec: 'Data Security & DLP', SecMon: 'Security Monitoring (SIEM)',
      VM: 'Vulnerability Management', NGFW: 'NGFW / Firewall', VPN: 'VPN / Remote Access', RoutersSwitches: 'Routers & Switches', AntiMalware: 'Anti-Malware & EDR',
      Microsegmentation: 'Microsegmentation', SWG: 'SWG / ADC Gateway', NAC: 'NAC / 802.1X Admission', IPS: 'IPS / Threat Prevention', Wireless: 'Wireless & Wi-Fi', SDWAN: 'SD-WAN & Edge',
    };
    return d[key] || key.replace(/([A-Z])/g, ' $1').trim();
  }
  private techLabel(t: string): string { return this.techLabelMap.get(t) ?? this.formatTechLabel(t); }
  private sourceLabel(src: string): string { return ({ audit: 'live audit', cmdb: 'inventory', kev: 'CISA KEV', closure: 'remediation' } as Record<string, string>)[src] ?? src; }

  protected threatDesc(t: ThreatItem): string { return t.desc || t.happening || 'A remote vulnerability allows unauthenticated attackers to execute unauthorized commands or exfiltrate data.'; }
  protected isDescLong(t: ThreatItem): boolean {
    const d = this.threatDesc(t);
    return d.split('\n').filter(s => s.trim().length > 0).length >= 4 || d.length >= 290;
  }
  protected howExploited(t: ThreatItem): string {
    if (t.how_its_happening && t.how_its_happening !== 'LLM lang') return t.how_its_happening;
    if (t.how_exploited && t.how_exploited !== 'LLM lang') return t.how_exploited;
    if (t.happening) return t.happening;
    return 'An unauthenticated remote attacker can exploit this vulnerability over the network to bypass security controls and execute unauthorized actions on affected systems.';
  }
  private campaigns(t: ThreatItem): string[] {
    if (t.campaigns && Array.isArray(t.campaigns) && t.campaigns.length) return t.campaigns;
    if (t.campaign && typeof t.campaign === 'string' && t.campaign.trim()) return t.campaign.split(/[;,]/).map(s => s.trim()).filter(Boolean);
    return [];
  }
  private actors(t: ThreatItem): string[] {
    if (t.actors && Array.isArray(t.actors) && t.actors.length) return t.actors;
    if (t.threat_actors && Array.isArray(t.threat_actors) && t.threat_actors.length) return t.threat_actors;
    return [];
  }
  private malware(t: ThreatItem): string[] {
    if (t.malware && Array.isArray(t.malware) && t.malware.length) return t.malware;
    if (t.malware_families && Array.isArray(t.malware_families) && t.malware_families.length) return t.malware_families;
    return [];
  }
  protected listFor(t: ThreatItem, k: 'campaigns' | 'actors' | 'malware'): string[] { return k === 'campaigns' ? this.campaigns(t) : k === 'actors' ? this.actors(t) : this.malware(t); }
  protected visibleFor(t: ThreatItem, k: 'campaigns' | 'actors' | 'malware'): string[] { const l = this.listFor(t, k); return this.expanded()[k] ? l : l.slice(0, 3); }
  protected toggleExpanded(k: string): void { this.expanded.set({ ...this.expanded(), [k]: !this.expanded()[k] }); }
  protected threatAttack(t: ThreatItem): [string, string, string][] { return t.attack && t.attack.length ? t.attack : [['TA0001 · Initial Access', 'T1190', 'Exploit Public-Facing Application']]; }
  protected matchLevel(t: ThreatItem): 'Confirmed' | 'Probable' | 'Possible' {
    if (t.match_level) return t.match_level;
    if (t.verdict === 'ACT' || t.sev === 'CRITICAL') return 'Confirmed';
    if (t.verdict === 'ATTEND') return 'Probable';
    return 'Possible';
  }
  protected exposureLevel(t: ThreatItem): 'Exposed' | 'Partial' | 'Contained' {
    if (t.exposure_level) return t.exposure_level;
    if (t.verdict === 'ACT') return 'Exposed';
    if (t.verdict === 'ATTEND') return 'Partial';
    if (t.verdict === 'WATCH') return 'Contained';
    return 'Partial';
  }
  protected levelColor(l: string): string {
    return l === 'Confirmed' || l === 'Exposed' ? 'var(--cq-critical)' : l === 'Probable' || l === 'Partial' ? 'var(--cq-high)' : 'var(--cq-accent-2)';
  }
  protected meterWidth(level: string): string {
    const m: Record<string, number> = { Confirmed: 100, Probable: 66, Possible: 33, Exposed: 100, Partial: 55, Contained: 22 };
    return `${m[level] || 35}%`;
  }
  protected matchEvidence(t: ThreatItem): [string, string][] {
    if (t.match_evidence && t.match_evidence.length) return t.match_evidence;
    const l = this.matchLevel(t);
    if (l === 'Confirmed') return [['BAS/PT not fed', 'off'], ['✓ VA scan hit', 'r'], ['✓ version match in CMDB', 'r'], ['✓ product match in estate', 'on']];
    if (l === 'Probable') return [['✓ VA scan hit', 'r'], ['version unconfirmed', 'off'], ['✓ product match', 'on']];
    return [['product match in estate', 'on'], ['version NOT confirmed', 'off'], ['no VA hit', 'off']];
  }
  protected exposureEvidence(t: ThreatItem): [string, string][] {
    if (t.exposure_evidence && t.exposure_evidence.length) return t.exposure_evidence;
    const l = this.exposureLevel(t);
    if (l === 'Exposed') return [['✓ open perimeter / WAF rule → :443', 'w'], ['✓ audit gap (control monitor-only)', 'w'], ['covered', 'off']];
    if (l === 'Partial') return [['✓ reachable on perimeter', 'w'], ['✓ IPS in monitor mode', 'w'], ['ACL partial cover', 'off']];
    return [['vendor-managed / contained', 'g'], ['✓ blocking signature active', 'g']];
  }
  private remediation(t: ThreatItem): RemediationPlan {
    if (t.remediation) return t.remediation;
    const cve = t.cve_id || 'CVE-2023-34362';
    const tech = this.techLabel(t.tech);
    return {
      patch: [`Upgrade ${tech} to the latest vendor security build`, 'Apply patch', 'do'],
      virtual: [`Enable IPS/WAF signature for ${cve} in inline-blocking mode`, 'Switch to Block', 'flip'],
      block: ['Block known active campaign indicators → Perimeter Firewalls & Proxies', 'Export blocklist', 8],
    };
  }
  protected rungs(t: ThreatItem): Array<{ n: number; title: string; desc: string; cta: string; color: string }> {
    const r = this.remediation(t);
    return [
      { n: 1, title: 'Apply the vendor patch / hotfix', desc: r.patch[0], cta: r.patch[1], color: 'var(--cq-good)' },
      { n: 2, title: 'Virtual patch — existing control', desc: r.virtual[0], cta: r.virtual[1], color: 'var(--cq-high)' },
      { n: 3, title: "Contain — block the campaign's indicators", desc: r.block[0], cta: String(r.block[1]), color: 'var(--cq-accent-2)' },
    ];
  }
  private enrichThreat(t: ThreatItem): ThreatItem {
    if (!t.desc) t.desc = t.happening || 'A critical security flaw allows pre-authentication remote compromise.';
    if (!t.how_its_happening || t.how_its_happening === 'LLM lang') {
      t.how_its_happening = (t.how_exploited && t.how_exploited !== 'LLM lang') ? t.how_exploited : (t.happening || this.howExploited(t));
    }
    t.how_exploited = t.how_its_happening;
    if (!t.campaigns && t.campaign) t.campaigns = typeof t.campaign === 'string' ? t.campaign.split(/[;,]/).map(s => s.trim()).filter(Boolean) : [];
    if (!t.actors && t.threat_actors) t.actors = t.threat_actors;
    if (!t.malware && t.malware_families) t.malware = t.malware_families;
    if (!t.attack) t.attack = [['TA0001 · Initial Access', 'T1190', 'Exploit Public-Facing Application']];
    if (!t.match_level) t.match_level = this.matchLevel(t);
    if (!t.exposure_level) t.exposure_level = this.exposureLevel(t);
    if (!t.match_evidence) t.match_evidence = this.matchEvidence(t);
    if (!t.exposure_evidence) t.exposure_evidence = this.exposureEvidence(t);
    if (!t.remediation) t.remediation = this.remediation(t);
    return t;
  }

  /* ---- Excel exports (legacy, xlsx) ---- */
  protected downloadDossier(threat: ThreatItem): void {
    if (!threat) return;
    const wb = XLSX.utils.book_new();
    const rem = this.remediation(threat);
    const overview = [
      { Parameter: 'CVE Identifier', Details: threat.cve_id || 'N/A' },
      { Parameter: 'Threat Title', Details: threat.title },
      { Parameter: 'Technology Engine', Details: this.techLabel(threat.tech) },
      { Parameter: 'Defense Domain', Details: this.domainFor(threat.tech) },
      { Parameter: 'Verdict Zone', Details: threat.verdict },
      { Parameter: 'Severity Rating', Details: threat.sev },
      { Parameter: 'Radar Distance (Radius %)', Details: `${threat.r}%` },
      { Parameter: 'Category', Details: threat.category },
      { Parameter: 'Category Tag', Details: this.categoryTag(threat.category) },
      { Parameter: 'Intel Source', Details: threat.source },
      { Parameter: 'Description (NVD Verbatim)', Details: this.threatDesc(threat) },
      { Parameter: "How It's Exploited (AI Grounded)", Details: this.howExploited(threat) },
      { Parameter: 'Active Campaign(s)', Details: this.campaigns(threat).join(', ') || 'N/A' },
      { Parameter: 'Threat Actors', Details: this.actors(threat).join(', ') || 'None recorded' },
      { Parameter: 'Malware Families', Details: this.malware(threat).join(', ') || 'None recorded' },
      { Parameter: 'Exposure Level (Axis)', Details: this.matchLevel(threat) },
      { Parameter: 'Reachability Level (Axis)', Details: this.exposureLevel(threat) },
      { Parameter: 'Rung 1 (Patch)', Details: rem.patch[0] },
      { Parameter: 'Rung 2 (Virtual Patch)', Details: rem.virtual[0] },
      { Parameter: 'Rung 3 (Contain IOCs)', Details: rem.block[0] },
    ];
    XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(overview), 'Dossier Overview');
    if (threat.attack && threat.attack.length) {
      XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(threat.attack.map(([tactic, tid, name]) => ({ Tactic: tactic, 'Technique ID': tid, 'Technique Name': name }))), 'MITRE ATT&CK');
    }
    if (threat.recommendation && threat.recommendation.length) {
      XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(threat.recommendation.map((rec, i) => ({ Step: i + 1, 'Actionable Recommendation': rec }))), 'Recommendations');
    }
    if (threat.matched && threat.matched.length) {
      XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(threat.matched.map(m => ({ Count: m.n, Label: m.label, Source: this.sourceLabel(m.src) }))), 'Matched Data Points');
    }
    XLSX.writeFile(wb, `${(threat.cve_id || threat.tech).replace(/[^a-zA-Z0-9-_]/g, '_')}_Threat_Dossier.xlsx`);
  }

  protected exportThreats(type: 'visible' | 'all'): void {
    this.exportOpen.set(false);
    // Legacy: 'visible' = first 10 of the scoped list (filteredThreats); 'all' = the scoped list.
    const target = type === 'visible' ? this.scoped().slice(0, 10) : this.scoped();
    if (!target.length) return;
    const rows = target.map((t, idx) => ({
      Rank: idx + 1,
      'CVE ID': t.cve_id || 'N/A',
      Title: t.title,
      Domain: this.domainFor(t.tech),
      Technology: this.techLabel(t.tech),
      Severity: t.sev,
      Verdict: t.verdict,
      'Radar Radius (%)': `${t.r}%`,
      'Open Gaps': this.openGapCount(t),
      'Exposure Level': this.matchLevel(t),
      'Reachability Level': this.exposureLevel(t),
      'Intel Source': t.source,
      "What's Happening": t.happening,
      'How Exploited': this.howExploited(t),
      Recommendations: (t.recommendation || []).join('; '),
    }));
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(rows), type === 'visible' ? 'Top 10 Visible Threats' : 'Filtered Threats Catalog');
    XLSX.writeFile(wb, `CyQ_Threat_Vulnerabilities_${type === 'visible' ? 'Top10' : 'Full'}.xlsx`);
  }
}
