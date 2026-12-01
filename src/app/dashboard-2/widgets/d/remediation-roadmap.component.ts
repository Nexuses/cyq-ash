import { ChangeDetectionStrategy, Component, ElementRef, Input, computed, inject, signal, viewChild } from '@angular/core';
import { NgTemplateOutlet } from '@angular/common';
import { RoadmapLinks } from '../../../widgets/links/remediation-roadmap.links';
import * as XLSX from 'xlsx';
import { CyqIconComponent } from '../../../ui/cyq-icon.component';
import { D_CSS, DGlyphComponent, DTreeComponent, DomainNode, EFFORT, OPEN_GAPS_PAYLOAD, clip, fitSpace, sevColor } from './d-shared';

interface VendorFix { vendor: string; recommends?: string; gui?: string; guiRef?: string; cli?: string; cliRef?: string; summary?: string; video?: string; videoTitle?: string; videoUrl?: string; videoLabel?: string }
type EffortKey = 'light' | 'moderate' | 'project';
interface RoadmapCardItem {
  id: string; sub: string; configCategory?: string; tech: string; techLabel: string; domain: string; severity: string;
  effort: 'Light' | 'Moderate' | 'Project'; effortKey: EffortKey; manDays: number; skill: string;
  shareOpen: number; gainPct: number; riskCut?: number; scoreGain?: number; scoreLost?: number; scoreGained?: number;
  quadrant: string; workPackage: string; action: string; gap: string; compliance?: string; compliances?: string[];
  vidURL?: string; vidLabel?: string; archRef?: string; gui?: string; guiRef?: string; cli?: string; cliRef?: string; vendors: VendorFix[];
}

const PAGE_SIZE = 10;

/* ---------- legacy helpers, ported verbatim ---------- */
function generateFallbackCli(tech: string, workPkg: string, action: string): string {
  const t = tech.toLowerCase();
  const a = action.toLowerCase();
  if (t.includes('firewall') || t.includes('ngfw')) {
    if (a.includes('antivirus') || a.includes('av')) return `set security-profile antivirus "Strict-AV" virus action reset-both\nset security-profile antivirus "Strict-AV" mlav-action reset-both\ncommit`;
    if (a.includes('vulnerability') || a.includes('ips')) return `set security-profile vulnerability "Strict-IPS" rules "Block-High-Critical" severity [ high critical ] action reset-both\ncommit`;
    if (a.includes('url') || a.includes('web')) return `set security-profile url-filtering "Strict-URL" block [ malware phishing dynamic-dns command-and-control ]\ncommit`;
    if (a.includes('decryption') || a.includes('tls') || a.includes('ssl')) return `set rulebase decryption rules "Inspect-Outbound" action decrypt type ssl-forward-proxy certificate "Corporate-Root-CA"\ncommit`;
    return `set rulebase security rules "Enforce-${workPkg.replace(/\\s+/g, '-')}" action allow profile-setting group "Default-Security"\ncommit`;
  }
  if (t.includes('ips')) return `config ips sensor\n  edit "IPS-High-Priority"\n    set scan-botnet-connections block\n    config entries\n      edit 1\n        set severity high critical\n        set action block\n      next\n    end\n  next\nend`;
  if (t.includes('waf') || t.includes('appsec')) return `waf rule-set enforce --protection-level strict --block-sql-injection true --block-xss true --enforce-tls 1.3`;
  if (t.includes('vpn')) return `set vpn ike-policy "Policy-IKEv2" encryption aes-256-gcm dh-group group20\nset vpn ipsec-policy "Suite-B" pfs group20 encryption aes-256-gcm\ncommit`;
  return `configure --policy "Security-Hardening-${workPkg.replace(/\\s+/g, '-')}" --action enforce --mode block\ncommit`;
}
function generateFallbackGui(tech: string, workPkg: string): string {
  const t = tech.toLowerCase();
  if (t.includes('firewall') || t.includes('ngfw')) return `Objects > Security Profiles > ${workPkg || 'Security Rules'} → Set action to Reset-Both / Block; attach profile to policy rule.`;
  if (t.includes('ips')) return `Security Profiles > Intrusion Prevention > Signatures → Enable blocking filter on High and Critical CVE signatures.`;
  if (t.includes('waf')) return `Security > Web Application Firewall > Policy → Set Enforce Mode and import OpenAPI v3 validation schema.`;
  if (t.includes('vpn')) return `Network > IPSec / GlobalProtect > Gateway → Enforce IKEv2, FIDO2 MFA, and AES-256-GCM cipher suite.`;
  return `Device > Setup > Security Posture → Enforce baseline hardening configuration profile.`;
}
function riskBandRank(sev?: string): number {
  switch (sev?.toLowerCase()) { case 'critical': return 1; case 'high': return 2; case 'medium': return 3; case 'low': return 4; default: return 5; }
}
function safeVideoUrl(url?: string): string {
  if (!url || typeof url !== 'string') return '';
  const t = url.trim();
  if (!t || t === 'NA' || t === '#' || t.toLowerCase() === 'none') return '';
  if (t.startsWith('//')) return 'https:' + t;
  if (t.startsWith('http://') || t.startsWith('https://')) return t;
  return 'https://' + t;
}

/** Legacy fetchDynamicGaps() mapping of /open-gaps rows (it replaces the bundled baseline once loaded). */
function mapGaps(gaps: any[]): RoadmapCardItem[] {
  return gaps.map((g: any, idx: number) => {
    const md = Number(g.manDays) || 2;
    const effKey: EffortKey = md <= 2.5 ? 'light' : (md <= 8 ? 'moderate' : 'project');
    const effLabel = effKey === 'light' ? 'Light' : (effKey === 'moderate' ? 'Moderate' : 'Project');
    const skill = g.skill || (md <= 2.5 ? 'L1' : (md <= 8 ? 'L2' : 'L3'));
    const vendorsList: VendorFix[] = (g.vendors && Array.isArray(g.vendors) && g.vendors.length > 0)
      ? g.vendors
      : [{ vendor: g.techLabel || 'Primary Vendor', recommends: 'Yes', gui: g.gui || '', cli: g.cli || '', summary: g.actionGuidance || g.opVoice || '' }];
    const cfgCat = g.configCategory || g.config_cat || g.sub || 'General';
    return {
      id: g.id || idx + 1, sub: cfgCat, configCategory: cfgCat, tech: g.tech || 'General', techLabel: g.techLabel || g.tech || 'General',
      domain: g.domain || 'Network Security', severity: g.severity || 'High', effort: effLabel, effortKey: effKey, manDays: md, skill,
      shareOpen: g.shareOpen !== undefined ? g.shareOpen : 0.5, gainPct: g.gainPct !== undefined ? g.gainPct : 0.2,
      riskCut: g.riskCut, scoreGain: g.scoreGain, scoreLost: g.scoreLost, scoreGained: g.scoreGained,
      quadrant: g.quadrant || 'qw', workPackage: g.workSubCategory || 'Configuration',
      action: g.actionGuidance || g.opVoice || 'Implement control configuration', gap: g.opVoice || g.actionGuidance || '',
      compliance: g.compliance || '', compliances: g.compliances || (g.compliance ? [g.compliance] : []),
      vidURL: g.vidURL || (vendorsList[0]?.videoUrl || ''), vidLabel: g.vidLabel || (vendorsList[0]?.videoLabel || `${g.techLabel} - Training video`),
      archRef: g.archRef || '', gui: g.gui || (vendorsList[0]?.gui || ''), guiRef: g.guiRef || (vendorsList[0]?.guiRef || ''),
      cli: g.cli || (vendorsList[0]?.cli || ''), cliRef: g.cliRef || (vendorsList[0]?.cliRef || ''), vendors: vendorsList,
    } as RoadmapCardItem;
  });
}
function sortByRiskBand(list: RoadmapCardItem[]): RoadmapCardItem[] {
  return list.slice().sort((a, b) => {
    const rA = riskBandRank(a.severity), rB = riskBandRank(b.severity);
    if (rA !== rB) return rA - rB;
    const cutA = a.riskCut != null ? a.riskCut : (a.shareOpen || 0);
    const cutB = b.riskCut != null ? b.riskCut : (b.shareOpen || 0);
    if (cutB !== cutA) return cutB - cutA;
    const gainA = a.scoreGain != null ? a.scoreGain : (a.gainPct || 0);
    const gainB = b.scoreGain != null ? b.scoreGain : (b.gainPct || 0);
    if (gainB !== gainA) return gainB - gainA;
    return String(a.id).localeCompare(String(b.id));
  });
}

/** "Remediation roadmap" (legacy remediation-roadmap-widget, Remediation v35). */
@Component({
  selector: 'cq-d-remediation-roadmap',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [NgTemplateOutlet, CyqIconComponent, DGlyphComponent, DTreeComponent],
  template: `
    <div class="rm">
      @if (part === 'all') {
      <div class="top">
        <span class="eyebrow">Remediation desk · prioritized work plan</span>
        @if (selDomain() || selTech()) {
          <span class="scope-badge"><span class="cq-muted">Scope:</span> <strong>{{ scopeText() }}</strong>
            <button type="button" (click)="clearScope()" title="Reset scope filter" aria-label="Reset scope filter"><cq-icon name="close" [size]="11" /></button>
          </span>
        }
      </div>
      }

      <div class="ws" [class.solo]="part !== 'all'">
        @if (part === 'all' || part === 'dt') {
        <aside class="tree well" [class.solo]="part === 'dt'">
          <cq-d-tree [showTitle]="part === 'all'" [compact]="part === 'dt'" [nodes]="nodes" [expanded]="expanded()" [selDomain]="selDomain()" [selTech]="selTech()"
                     [domainCounts]="domainCounts" [techCounts]="techCounts" [techMatch]="techMatch"
                     [allLabel]="selDomain() || selTech() ? 'Reset' : ''"
                     (domain)="selectDomain($event)" (tech)="selectTech($event.d, $event.t)" (toggle)="toggleExpanded($event)" (all)="clearScope()" />
        </aside>
        }

        @if (part === 'all' || part === 'gr') {
        <section class="card well">
          <div class="toolbar">
            <span class="count"><cq-icon name="wrench" [size]="15" /><b class="num">{{ filtered().length }}</b> gaps
              @if (selDomain() || (selTech() && selTech() !== 'All')) { <span class="scope-tag">{{ scopeText() }}</span> }
            </span>
            <div class="seg-scroll">
              <div class="cq-seg" role="tablist" aria-label="Effort">
                <button role="tab" type="button" [class.is-active]="effort() === 'all'" [attr.aria-selected]="effort() === 'all'" (click)="setEffort('all')"><span class="num">All ({{ counts().all }})</span></button>
                @for (e of effortKeys; track e.key) {
                  <button role="tab" type="button" [class.is-active]="effort() === e.key" [attr.aria-selected]="effort() === e.key" (click)="setEffort(e.key)">
                    <span class="q-dot" [style.background]="EFFORT[e.key].color"></span><span class="num">{{ e.label }} ({{ counts()[e.key] }})</span>
                  </button>
                }
              </div>
            </div>
            <div class="tools">
              <label class="search">
                <cq-icon name="search" [size]="14" />
                <input type="text" placeholder="Search" aria-label="Search remediation gaps" [value]="search()" (input)="setSearch($any($event.target).value)" />
                @if (search()) { <button type="button" class="x" (click)="setSearch('')" aria-label="Clear search"><cq-icon name="close" [size]="12" /></button> }
              </label>
              <button type="button" class="cq-btn ico-btn cq-anim-host" [class.ok]="isCopied()" (click)="copyTable()" [title]="isCopied() ? 'Copied list!' : 'Copy roadmap list'" aria-label="Copy roadmap list">
                @if (isCopied()) { <cq-icon name="check" [size]="15" /> } @else { <cq-d-glyph name="copy" /> }
              </button>
              <button type="button" class="cq-btn ico-btn cq-anim-host" (click)="downloadExcel()" title="Download Excel roadmap" aria-label="Download Excel roadmap"><cq-d-glyph name="download" /></button>
            </div>
          </div>

          @if (part === 'all') {
          <div class="glist">
            @for (item of paged(); track item.id; let i = $index) {
              <article class="g2 rise" [style.--i]="i" [style.--sc]="sev(item.severity)" [class.open]="isOpen(item.id)">
                <ng-container *ngTemplateOutlet="cardTpl; context: { $implicit: item, dlg: false }" />
              </article>
            } @empty {
              <div class="empty"><cq-icon name="search" [size]="28" /><span>No remediation gaps matching current filters.</span></div>
            }
          </div>
          } @else {
          <!-- Compact rows sized to the card; the full card and how-to-fix guidance open in a dialog. -->
          <div class="clist" role="list">
            @for (item of paged(); track item.id) {
              <button type="button" class="crow" role="listitem" [style.--sc]="sev(item.severity)" (click)="openDetail(item)" [title]="item.action || item.gap">
                <span class="sv" [attr.aria-label]="item.severity"></span>
                <span class="cg">{{ item.action || item.gap }}</span>
                <span class="pb m" [style.--ec]="EFFORT[item.effortKey].color">{{ item.effort }}</span>
                <span class="rc m num">{{ item.riskCut != null ? item.riskCut : item.shareOpen }}%</span>
                <cq-icon name="chevron-right" [size]="14" class="ca" />
              </button>
            } @empty {
              <div class="empty sm"><span>No remediation gaps matching current filters.</span></div>
            }
          </div>
          }

          @if (filtered().length > 0) {
            <div class="pager">
              <span class="cq-muted">Showing <b class="num">{{ pageStart() + 1 }}</b>–<b class="num">{{ pageEnd() }}</b> of <b class="num">{{ filtered().length }}</b> remediation gaps</span>
              @if (totalPages() > 1) {
                <div class="pg">
                  <button type="button" class="cq-btn ico-btn" [disabled]="page() === 1" (click)="goTo(page() - 1)" aria-label="Previous page"><cq-icon name="chevron-right" [size]="13" class="flip" /></button>
                  @for (p of pageNums(); track p) {
                    <button type="button" class="pnum num" [class.on]="p === page()" (click)="goTo(p)" [attr.aria-current]="p === page() ? 'page' : null">{{ p }}</button>
                  }
                  <button type="button" class="cq-btn ico-btn" [disabled]="page() === totalPages()" (click)="goTo(page() + 1)" aria-label="Next page"><cq-icon name="chevron-right" [size]="13" /></button>
                </div>
              }
            </div>
          }
        </section>
        }
      </div>
    </div>

    @if (part !== 'all') {
      <dialog #dlg class="dlg" aria-label="Remediation detail" (close)="activeId.set(null)" (click)="$event.target === dlg && dlg.close()">
        @if (activeItem(); as item) {
          <div class="dlg-head"><span class="cq-spacer"></span>
            <button type="button" class="cq-btn ico-btn" (click)="dlg.close()" aria-label="Close detail"><cq-icon name="close" [size]="13" /></button>
          </div>
          <div class="g2 in-dlg" [style.--sc]="sev(item.severity)">
            <ng-container *ngTemplateOutlet="cardTpl; context: { $implicit: item, dlg: true }" />
          </div>
        }
      </dialog>
    }

    <ng-template #cardTpl let-item let-dlg="dlg">
      @let open = dlg || isOpen(item.id);
      @let sc = sev(item.severity);
  <div class="g-top">
    <div class="tags">
      @if (item.techLabel) { <span class="eng"><cq-icon [name]="techIcon(item.tech)" [size]="13" />{{ item.techLabel }}</span> }
      @if (item.configCategory || item.sub) { <span class="eng sub">{{ item.configCategory || item.sub }}</span> }
    </div>
    <span class="sev"><span class="q-dot" [style.background]="sc"></span>{{ item.severity }}</span>
  </div>
  <h4 class="g-head">{{ item.action || item.gap }}</h4>
  <div class="chips">
    <span class="pbadge" [style.--ec]="EFFORT[item.effortKey].color"><cq-icon [name]="EFFORT[item.effortKey].icon" [size]="12" /> {{ item.effort }}</span>
    <span class="pill sevp num" title="Risk cut %">Risk Cut: {{ item.riskCut != null ? item.riskCut : item.shareOpen }}%</span>
    <span class="pill gain num" title="Score gained %">Score Gain: +{{ item.scoreGain != null ? item.scoreGain : item.gainPct }}%</span>
    @if (item.scoreLost != null && item.scoreLost > 0) { <span class="pill lost num" title="Score lost">Lost: {{ item.scoreLost }}</span> }
    <span class="pill sevp skill">{{ item.skill }}</span>
    <span class="pill work">{{ item.workPackage }}</span>
  </div>
  @if (!dlg) {
  <button type="button" class="fixbtn cq-anim-host" [class.open]="open" (click)="toggleOpen(item.id)" [attr.aria-expanded]="open">
    <cq-icon name="wrench" [size]="14" /> How to fix <cq-icon name="chevron-down" [size]="13" class="arr" />
  </button>
  }

  @if (open) {
    <div class="fix fade-in">
      @if (item.vendors.length > 0) {
        <div class="vnav">
          <span class="eyebrow">Select vendor guidance</span>
          <div class="vtabs seg-scroll" role="tablist">
            @for (v of item.vendors; track $index; let vi = $index) {
              <button type="button" role="tab" class="vtab" [class.on]="vIdx(item) === vi" [attr.aria-selected]="vIdx(item) === vi" (click)="setVendor(item, vi)">{{ v.vendor }}</button>
            }
          </div>
        </div>
      }

      <div class="fx"><span class="eyebrow">What to do</span><p class="main-txt">{{ curSummary(item) }}</p></div>

      <div class="code-block">
        <div class="cb-head"><span class="cb-title"><cq-icon name="monitor" [size]="13" /> GUI path</span>
          <button type="button" class="cb-copy" (click)="copySection(curGui(item), 'gui-' + item.id)" [title]="copiedId() === 'gui-' + item.id ? 'Copied GUI path!' : 'Copy GUI path'" aria-label="Copy GUI path">
            @if (copiedId() === 'gui-' + item.id) { <cq-icon name="check" [size]="13" /> } @else { <cq-d-glyph name="copy" [size]="13" /> }
          </button>
        </div>
        <div class="gui"><cq-icon name="route" [size]="14" class="gl" />{{ curGui(item) }}</div>
        @if (curGuiRef(item); as ref) { <div class="src"><span class="cq-muted">Source:</span> {{ ref }}</div> }
      </div>

      <div class="code-block">
        <div class="cb-head"><span class="cb-title"><cq-d-glyph name="terminal" [size]="13" /> CLI command</span>
          <button type="button" class="cb-copy wide" (click)="copySection(curCli(item), 'cli-' + item.id)" [title]="copiedId() === 'cli-' + item.id ? 'Copied command!' : 'Copy command'" aria-label="Copy CLI command">
            @if (copiedId() === 'cli-' + item.id) { <cq-icon name="check" [size]="13" /> Copied } @else { <cq-d-glyph name="copy" [size]="13" /> }
          </button>
        </div>
        <pre class="cli"><code>{{ curCli(item) }}</code></pre>
        @if (curCliRef(item); as ref) { <div class="src"><span class="cq-muted">Source:</span> {{ ref }}</div> }
      </div>

      <div class="fx"><span class="eyebrow">Why it matters</span>
        <p>Closing this clears <strong class="num">{{ item.shareOpen }}%</strong> of your open risk and adds
          <strong class="g num">+{{ item.gainPct }}%</strong> to your audit score ·
          <strong [style.color]="sc">{{ item.severity }}</strong> on {{ item.techLabel }}.</p>
      </div>

      @if (item.compliances && item.compliances.length > 0) {
        <div class="comp"><span class="eyebrow">Maps to</span>
          <div class="comp-chips">
            @for (c of (compOpen(item.id) ? item.compliances : item.compliances.slice(0, 3)); track c) { <span class="cq-chip" [title]="c">{{ c }}</span> }
            @if (item.compliances.length > 3) {
              <button type="button" class="cq-btn more" (click)="toggleComp(item.id)" [title]="compOpen(item.id) ? 'Show fewer compliances' : 'Show all ' + item.compliances.length + ' compliance mappings'">
                {{ compOpen(item.id) ? '‹ Show less' : '...' }}
              </button>
            }
          </div>
        </div>
      }

      @if (curVideos(item).length > 0 || (item.archRef && item.archRef !== '—')) {
        <div class="fx"><span class="eyebrow">Further references</span>
          <div class="refs">
            @for (vid of curVideos(item); track vid.url) {
              <a class="cq-chip ref" [href]="vid.url" target="_blank" rel="noopener noreferrer" title="Open video tutorial">{{ vid.label }} <cq-icon name="arrow-up-right" [size]="11" /></a>
            }
            @if (item.archRef && item.archRef !== '—') { <span class="cq-chip ref"><cq-icon name="book" [size]="11" /> {{ item.archRef }}</span> }
          </div>
        </div>
      }

      <div class="fx"><span class="eyebrow">Raise a ticket</span>
        <div class="acts">
          <button type="button" class="cq-btn act cq-anim-host" (click)="trigger('TAC', item)"><cq-icon name="wrench" [size]="13" /> Vendor TAC <cq-icon name="arrow-up-right" [size]="11" /></button>
          <button type="button" class="cq-btn act cq-anim-host" (click)="trigger('CYQ_TAC', item)"><cq-d-glyph name="ticket" [size]="13" /> CyQ TAC · content issue</button>
          <button type="button" class="cq-btn act cq-anim-host" (click)="trigger('ITSM', item)"><cq-icon name="check" [size]="13" /> Change request · your ITSM</button>
        </div>
        @if (feedbackId() === item.id) { <div class="toast fade-in" role="status">{{ feedbackMsg() }}</div> }
      </div>
    </div>
  }
    </ng-template>
  `,
  styles: [D_CSS + `
    .rm { display: flex; flex-direction: column; gap: var(--cq-s4); }
    .top { display: flex; align-items: center; justify-content: space-between; gap: var(--cq-s2); flex-wrap: wrap; min-height: 28px; }
    .scope-badge { display: inline-flex; align-items: center; gap: 6px; height: 28px; padding: 0 4px 0 12px; border-radius: var(--cq-r-pill); background: var(--cq-accent-soft); font: var(--cq-text-small); }
    .scope-badge strong { color: var(--cq-accent); }
    .scope-badge button { width: 22px; height: 22px; border: 0; border-radius: 50%; background: transparent; color: var(--cq-accent); cursor: pointer; display: grid; place-items: center; }
    .scope-badge button:hover { background: var(--cq-surface-3); }
    .ws { display: grid; grid-template-columns: 1fr; gap: var(--cq-s4); align-items: start; }
    .tree { padding: var(--cq-s3); max-height: 280px; display: flex; flex-direction: column; }
    @container w2 (min-width: 860px) { .ws { grid-template-columns: 250px minmax(0, 1fr); } .tree { max-height: 760px; position: sticky; top: 0; } }
    /* single sheet row (part mode) */
    .ws.solo { grid-template-columns: minmax(0, 1fr); }
    .tree.solo { max-height: none; position: static; padding: 0; background: none; border: 0; }

    .card { padding: var(--cq-s3); display: flex; flex-direction: column; gap: var(--cq-s3); min-width: 0; }
    .toolbar { display: flex; align-items: center; gap: var(--cq-s2) var(--cq-s3); flex-wrap: wrap; }
    .count { display: inline-flex; align-items: center; gap: 6px; font: var(--cq-text-body); color: var(--cq-text-2); }
    .count b { font: var(--cq-text-title); color: var(--cq-text); }
    .scope-tag { padding: 2px 8px; border-radius: var(--cq-r-pill); background: var(--cq-accent-soft); color: var(--cq-accent); font: var(--cq-text-data); font-weight: 600; }
    .tools { display: flex; align-items: center; gap: 6px; flex: 1; justify-content: flex-end; min-width: 220px; }
    .tools .search { flex: 1; max-width: 260px; }

    .glist { display: flex; flex-direction: column; gap: var(--cq-s2); }
    .g2 {
      position: relative; padding: var(--cq-s3) var(--cq-s3) var(--cq-s3) var(--cq-s4); border-radius: var(--cq-r-inner); border: 1px solid var(--cq-border); background: var(--cq-surface);
      display: flex; flex-direction: column; gap: 10px; overflow: hidden;
      transition: border-color var(--cq-d-base) var(--cq-ease), background-color var(--cq-d-base) var(--cq-ease);
    }
    .g2::before { content: ""; position: absolute; left: 0; top: 0; bottom: 0; width: 3px; background: var(--sc); opacity: .75; }
    .g2:hover { border-color: var(--cq-border-strong); }
    .g2.open { border-color: color-mix(in srgb, var(--cq-accent) 45%, transparent); background: var(--cq-surface-solid); }
    .g-top { display: flex; align-items: flex-start; justify-content: space-between; gap: 10px; }
    .tags { display: flex; flex-wrap: wrap; gap: 6px; min-width: 0; }
    .eng { display: inline-flex; align-items: center; gap: 5px; padding: 2px 8px; border-radius: var(--cq-r-chip); background: var(--cq-surface-3); color: var(--cq-text); font: var(--cq-text-data); font-weight: 600; }
    .eng.sub { background: var(--cq-accent-soft); color: var(--cq-accent); }
    .sev { display: inline-flex; align-items: center; gap: 6px; flex: none; font: var(--cq-text-label); letter-spacing: .06em; text-transform: uppercase; color: var(--sc); }
    .g-head { margin: 0; font: var(--cq-text-title); font-size: 14px; line-height: 1.45; color: var(--cq-text); }
    .chips { display: flex; flex-wrap: wrap; gap: 6px; }
    .pbadge, .pill { display: inline-flex; align-items: center; gap: 5px; height: 22px; padding: 0 8px; border-radius: var(--cq-r-pill); font: var(--cq-text-data); font-weight: 600; white-space: nowrap; }
    .pbadge { color: var(--ec); background: color-mix(in srgb, var(--ec) 14%, transparent); border: 1px solid color-mix(in srgb, var(--ec) 30%, transparent); }
    .sevp { color: var(--sc); background: color-mix(in srgb, var(--sc) 12%, transparent); }
    .skill { border: 1px solid color-mix(in srgb, var(--sc) 25%, transparent); }
    .gain { color: var(--cq-good); background: var(--cq-good-soft); }
    .lost { color: var(--cq-critical); background: var(--cq-critical-soft); }
    .work { color: var(--cq-text-2); background: var(--cq-surface-2); border: 1px solid var(--cq-border); max-width: 100%; overflow: hidden; text-overflow: ellipsis; }
    .fixbtn {
      align-self: flex-start; display: inline-flex; align-items: center; gap: 6px; height: 32px; padding: 0 14px; border-radius: var(--cq-r-pill);
      border: 1px solid var(--cq-border); background: var(--cq-surface-2); color: var(--cq-text); font: var(--cq-text-small); font-weight: 700; cursor: pointer;
      transition: background-color var(--cq-d-fast) var(--cq-ease), border-color var(--cq-d-fast) var(--cq-ease), color var(--cq-d-fast) var(--cq-ease);
    }
    .fixbtn:hover { background: var(--cq-surface-3); border-color: var(--cq-border-strong); }
    .fixbtn.open { background: var(--cq-accent-soft); color: var(--cq-accent); border-color: color-mix(in srgb, var(--cq-accent) 40%, transparent); }
    .fixbtn .arr { transition: transform var(--cq-d-base) var(--cq-ease); }
    .fixbtn.open .arr { transform: rotate(180deg); }

    .fix { display: flex; flex-direction: column; gap: var(--cq-s4); padding: var(--cq-s3); border-radius: var(--cq-r-inner); background: var(--cq-surface-2); border: 1px solid var(--cq-border); }
    .vnav { display: flex; flex-direction: column; gap: 8px; }
    .vtabs { display: flex; gap: 6px; padding-bottom: 2px; }
    .vtab { flex: none; height: 30px; padding: 0 12px; border-radius: var(--cq-r-pill); border: 1px solid var(--cq-border); background: var(--cq-surface); color: var(--cq-text-2); font: var(--cq-text-small); font-weight: 600; cursor: pointer; transition: all var(--cq-d-fast) var(--cq-ease); }
    .vtab:hover { color: var(--cq-text); border-color: var(--cq-border-strong); }
    .vtab.on { background: var(--cq-accent-soft); color: var(--cq-accent); border-color: color-mix(in srgb, var(--cq-accent) 40%, transparent); }
    .fx { display: flex; flex-direction: column; gap: 6px; }
    .fx p { margin: 0; color: var(--cq-text-2); line-height: 1.6; }
    .fx p strong { color: var(--cq-text); } .fx p .g { color: var(--cq-good); }
    .main-txt { color: var(--cq-text) !important; }
    .code-block { border-radius: var(--cq-r-inner); border: 1px solid var(--cq-border); overflow: hidden; background: var(--cq-surface); }
    .cb-head { display: flex; align-items: center; justify-content: space-between; gap: 8px; padding: 6px 8px 6px 12px; background: var(--cq-surface-2); border-bottom: 1px solid var(--cq-border); }
    .cb-title { display: inline-flex; align-items: center; gap: 6px; font: var(--cq-text-label); letter-spacing: .06em; text-transform: uppercase; color: var(--cq-text-2); }
    .cb-copy { min-width: 26px; height: 26px; padding: 0 6px; border-radius: var(--cq-r-chip); border: 0; background: transparent; color: var(--cq-text-3); cursor: pointer; display: inline-flex; align-items: center; justify-content: center; gap: 4px; font: var(--cq-text-data); }
    .cb-copy:hover { background: var(--cq-surface-3); color: var(--cq-text); }
    .gui { display: flex; gap: 8px; align-items: flex-start; padding: 10px 12px; font: var(--cq-text-small); color: var(--cq-text); line-height: 1.55; }
    .gl { color: var(--cq-accent-2); flex: none; margin-top: 1px; }
    .cli { margin: 0; padding: 10px 12px; font: var(--cq-text-data); font-size: 12px; line-height: 1.6; color: var(--cq-text); white-space: pre-wrap; word-break: break-word; }
    .src { padding: 6px 12px 8px; font: var(--cq-text-data); color: var(--cq-text-2); border-top: 1px dashed var(--cq-border); }
    .comp { display: flex; flex-direction: column; gap: 6px; }
    .comp-chips, .refs, .acts { display: flex; flex-wrap: wrap; gap: 6px; }
    .ref { text-decoration: none; color: var(--cq-text); }
    .act { height: 32px; }
    .toast { margin-top: 6px; padding: 8px 12px; border-radius: var(--cq-r-inner); background: var(--cq-accent-soft); color: var(--cq-accent); font: var(--cq-text-small); font-weight: 600; }

    .empty { display: flex; flex-direction: column; align-items: center; gap: 10px; padding: var(--cq-s8) var(--cq-s4); color: var(--cq-text-3); text-align: center; }
    .pager { display: flex; align-items: center; justify-content: space-between; gap: var(--cq-s2); flex-wrap: wrap; padding-top: var(--cq-s3); border-top: 1px solid var(--cq-border); font: var(--cq-text-small); }
    .pager b { color: var(--cq-text); }
    .pg { display: flex; align-items: center; gap: 4px; }
    .pg .cq-btn[disabled] { opacity: .4; cursor: default; }
    .flip { transform: rotate(180deg); }
    .pnum { min-width: 32px; height: 32px; padding: 0 6px; border-radius: var(--cq-r-inner); border: 0; background: transparent; color: var(--cq-text-2); font: var(--cq-text-small); font-weight: 600; cursor: pointer; }
    .pnum:hover { background: var(--cq-surface-3); color: var(--cq-text); }
    .pnum.on { background: var(--cq-accent); color: var(--cq-text-inverse); }

    /* ---- part mode (single sheet row on the builder): compact rows + dialog ---- */
    .clist { display: flex; flex-direction: column; gap: 2px; }
    .crow {
      display: grid; grid-template-columns: 8px minmax(0, 1fr) 18px; gap: 10px; align-items: center;
      height: 34px; padding: 0 10px; border: 1px solid transparent; border-radius: var(--cq-r-chip); background: transparent;
      color: var(--cq-text); text-align: left; cursor: pointer; font: var(--cq-text-small);
      transition: background-color var(--cq-d-fast) var(--cq-ease), border-color var(--cq-d-fast) var(--cq-ease);
    }
    .crow .m { display: none; }
    @container w2 (min-width: 520px) { .crow { grid-template-columns: 8px minmax(0, 1fr) 84px 52px 18px; } .crow .m { display: inline-flex; } }
    .crow:hover { background: var(--cq-surface-2); border-color: var(--cq-border); }
    .crow .sv { width: 8px; height: 8px; border-radius: 50%; background: var(--sc); }
    .crow .cg { min-width: 0; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    .crow .pb { justify-content: center; height: 20px; align-items: center; border-radius: var(--cq-r-pill); font: var(--cq-text-data); font-weight: 600; color: var(--ec); background: color-mix(in srgb, var(--ec) 14%, transparent); }
    .crow .rc { justify-content: flex-end; font: var(--cq-text-data); color: var(--cq-text-2); }
    .crow .ca { color: var(--cq-text-3); }
    .empty.sm { padding: var(--cq-s4); }
    .dlg {
      width: min(760px, calc(100vw - 24px)); max-height: 86vh; padding: var(--cq-s4); overflow: auto;
      border: 1px solid var(--cq-border-strong); border-radius: var(--cq-r-card); background: var(--cq-surface-solid); color: var(--cq-text);
      box-shadow: var(--cq-shadow);
    }
    .dlg::backdrop { background: color-mix(in srgb, var(--cq-bg) 70%, transparent); backdrop-filter: blur(4px); }
    .dlg-head { display: flex; margin-bottom: 8px; }
    .dlg-head .cq-spacer { flex: 1; }
    .g2.in-dlg { overflow: visible; }
  `],
})
export class DRemediationRoadmapComponent {
  protected readonly EFFORT = EFFORT;
  protected readonly sev = sevColor;
  protected readonly effortKeys: Array<{ key: EffortKey; label: string }> = [
    { key: 'light', label: 'Light' }, { key: 'moderate', label: 'Moderate' }, { key: 'project', label: 'Project' },
  ];

  /* The legacy widget seeds from remediation-roadmap-data.ts, then replaces it with /open-gaps as soon as that
     loads; the payload is always present here, so the settled (open-gaps) state is rendered directly. */
  private readonly items = sortByRiskBand(mapGaps(OPEN_GAPS_PAYLOAD?.gaps ?? []));
  protected readonly nodes: DomainNode[] = OPEN_GAPS_PAYLOAD?.domain_nodes ?? [];
  protected readonly domainCounts: Record<string, number> = {};
  protected readonly techCounts: Record<string, number> = {};

  /** 'all' = whole widget; 'dt' = scope tree; 'gr' = gaps and remediation list (CyQ-RR-1/2). */
  @Input() part: 'all' | 'dt' | 'gr' = 'all';
  /* Scope lives in RoadmapLinks so the tree (CyQ-RR-1-DT) drives the list (CyQ-RR-2-GR). */
  private readonly links = inject(RoadmapLinks);
  protected readonly selDomain = this.links.domain;
  protected readonly selTech = this.links.tech;
  protected readonly effort = signal<'all' | EffortKey>('all');
  protected readonly search = signal('');
  protected readonly page = signal(1);
  protected readonly expanded = signal<ReadonlySet<string>>(new Set(this.nodes.filter(n => n.expanded).map(n => n.name)));
  private readonly openIds = signal<ReadonlySet<string>>(new Set());
  private readonly compIds = signal<ReadonlySet<string>>(new Set());
  private readonly vendorSel = signal<Record<string, number>>({});
  protected readonly isCopied = signal(false);
  protected readonly copiedId = signal('');
  protected readonly feedbackId = signal<string | null>(null);
  protected readonly feedbackMsg = signal('');

  constructor() {
    for (const d of this.nodes) {
      const dn = d.name.toLowerCase();
      const inDomain = this.items.filter(g => g.domain.toLowerCase() === dn);
      this.domainCounts[d.name] = inDomain.length;
      for (const t of d.technologies) {
        const tc = t.code.toLowerCase(), tl = (t.label || '').toLowerCase();
        this.techCounts[d.name + '|' + t.code] = inDomain.filter(g => g.tech.toLowerCase() === tc || g.techLabel.toLowerCase() === tc || (!!tl && g.techLabel.toLowerCase() === tl)).length;
      }
    }
  }

  protected techMatch = (_d: DomainNode, t: { code: string; label: string }) => this.selTech() === t.code || this.selTech() === t.label;
  protected readonly scopeText = computed(() => this.selTech() && this.selTech() !== 'All' ? this.selTech() : this.selDomain());

  private inScope(item: RoadmapCardItem): boolean {
    const d = this.selDomain(), t = this.selTech();
    if (d && d !== 'All' && item.domain.toLowerCase() !== d.toLowerCase()) return false;
    if (t && t !== 'All' && item.tech.toLowerCase() !== t.toLowerCase() && item.techLabel.toLowerCase() !== t.toLowerCase()) return false;
    return true;
  }
  private readonly scoped = computed(() => this.items.filter(i => this.inScope(i)));
  protected readonly counts = computed(() => {
    const s = this.scoped();
    return { all: s.length, light: s.filter(i => i.effortKey === 'light').length, moderate: s.filter(i => i.effortKey === 'moderate').length, project: s.filter(i => i.effortKey === 'project').length };
  });

  protected readonly filtered = computed(() => {
    this.vendorSel(); // search matches the currently selected vendor's GUI/CLI (legacy)
    const eff = this.effort();
    const q = this.search().toLowerCase().trim();
    const matched = this.scoped().filter(item => {
      if (eff !== 'all' && item.effortKey !== eff) return false;
      if (q) {
        const matchesComp = (item.compliance && item.compliance.toLowerCase().includes(q)) || (item.compliances && item.compliances.some(c => c.toLowerCase().includes(q)));
        return item.action.toLowerCase().includes(q) || item.gap.toLowerCase().includes(q) || item.techLabel.toLowerCase().includes(q) ||
          (!!item.configCategory && item.configCategory.toLowerCase().includes(q)) || item.sub.toLowerCase().includes(q) ||
          item.workPackage.toLowerCase().includes(q) || !!matchesComp || this.curGui(item).toLowerCase().includes(q) || this.curCli(item).toLowerCase().includes(q);
      }
      return true;
    });
    return sortByRiskBand(matched);
  });

  protected readonly totalPages = computed(() => Math.max(1, Math.ceil(this.filtered().length / this.pageSize())));
  protected readonly pageStart = computed(() => (Math.min(this.page(), this.totalPages()) - 1) * this.pageSize());
  protected readonly pageEnd = computed(() => Math.min(this.pageStart() + this.pageSize(), this.filtered().length));
  protected readonly paged = computed(() => this.filtered().slice(this.pageStart(), this.pageEnd()));
  protected readonly pageNums = computed(() => {
    const total = this.totalPages(), cur = Math.min(this.page(), total), max = 5;
    let start = Math.max(1, cur - Math.floor(max / 2));
    const end = Math.min(total, start + max - 1);
    if (end - start + 1 < max) start = Math.max(1, end - max + 1);
    return Array.from({ length: end - start + 1 }, (_, i) => start + i);
  });

  /* ---------- scope / filters (legacy semantics) ---------- */
  protected selectDomain(d: DomainNode): void {
    if (this.selDomain() === d.name && (!this.selTech() || this.selTech() === 'All')) {
      this.selDomain.set(''); this.selTech.set('');
    } else {
      this.selDomain.set(d.name); this.selTech.set('');
      this.setExpanded(d.name, true);
    }
    this.page.set(1);
  }
  protected selectTech(d: DomainNode, t: { code: string }): void { this.selDomain.set(d.name); this.selTech.set(t.code); this.page.set(1); }
  protected clearScope(): void { this.selDomain.set(''); this.selTech.set(''); this.page.set(1); }
  protected toggleExpanded(name: string): void { this.setExpanded(name, !this.expanded().has(name)); }
  private setExpanded(name: string, on: boolean): void { const s = new Set(this.expanded()); on ? s.add(name) : s.delete(name); this.expanded.set(s); }
  protected setEffort(e: 'all' | EffortKey): void { this.effort.set(e); this.page.set(1); }
  protected setSearch(v: string): void { this.search.set(v); this.page.set(1); }
  protected goTo(p: number): void { if (p >= 1 && p <= this.totalPages()) this.page.set(p); }

  /* ---------- part mode: rows that fit the card, detail dialog ---------- */
  private readonly space = fitSpace(inject(ElementRef), '.clist');
  protected readonly pageSize = computed(() => {
    if (this.part === 'all') return PAGE_SIZE;
    const sp = this.space();
    return sp === null ? 10 : Math.max(1, Math.floor((sp + 2) / 36));
  });
  private readonly dlg = viewChild<ElementRef<HTMLDialogElement>>('dlg');
  protected readonly activeId = signal<string | null>(null);
  protected readonly activeItem = computed(() => this.items.find(i => i.id === this.activeId()) ?? null);
  protected openDetail(item: RoadmapCardItem): void { this.activeId.set(item.id); this.dlg()?.nativeElement.showModal(); }

  /* ---------- per-card state ---------- */
  protected isOpen(id: string): boolean { return this.openIds().has(id); }
  protected toggleOpen(id: string): void { const s = new Set(this.openIds()); s.has(id) ? s.delete(id) : s.add(id); this.openIds.set(s); }
  protected compOpen(id: string): boolean { return this.compIds().has(id); }
  protected toggleComp(id: string): void { const s = new Set(this.compIds()); s.has(id) ? s.delete(id) : s.add(id); this.compIds.set(s); }
  protected vIdx(item: RoadmapCardItem): number { return this.vendorSel()[item.id] ?? 0; }
  protected setVendor(item: RoadmapCardItem, i: number): void { this.vendorSel.set({ ...this.vendorSel(), [item.id]: i }); }
  private curVendor(item: RoadmapCardItem): VendorFix | null {
    return item.vendors && item.vendors.length > 0 ? (item.vendors[this.vIdx(item)] || item.vendors[0]) : null;
  }

  /* ---------- legacy GUI / CLI / summary resolution ---------- */
  protected curGui(item: RoadmapCardItem): string {
    const v = this.curVendor(item);
    if (v && v.gui && v.gui !== 'NA' && v.gui.trim().length > 0) return v.gui;
    if (item.gui && item.gui !== 'NA' && item.gui.trim().length > 0) return item.gui;
    return generateFallbackGui(item.techLabel, item.workPackage);
  }
  protected curGuiRef(item: RoadmapCardItem): string {
    const v = this.curVendor(item);
    if (v && v.guiRef && v.guiRef !== 'NA' && v.guiRef.trim().length > 0) return v.guiRef;
    return (item.guiRef && item.guiRef !== 'NA') ? item.guiRef : '';
  }
  protected curCli(item: RoadmapCardItem): string {
    const v = this.curVendor(item);
    if (v && v.cli && v.cli !== 'NA' && v.cli.trim().length > 0) return v.cli;
    if (item.cli && item.cli !== 'NA' && item.cli.trim().length > 0) return item.cli;
    return generateFallbackCli(item.techLabel, item.workPackage, item.action);
  }
  protected curCliRef(item: RoadmapCardItem): string {
    const v = this.curVendor(item);
    if (v && v.cliRef && v.cliRef !== 'NA' && v.cliRef.trim().length > 0) return v.cliRef;
    return (item.cliRef && item.cliRef !== 'NA') ? item.cliRef : '';
  }
  protected curSummary(item: RoadmapCardItem): string {
    const v = this.curVendor(item);
    if (v && v.summary && v.summary.trim().length > 0) return v.summary;
    return item.action || item.gap;
  }
  protected curVideos(item: RoadmapCardItem): { label: string; url: string }[] {
    const v = this.curVendor(item);
    let rawUrl = (v?.videoUrl || v?.video || item.vidURL || '').trim();
    const m = rawUrl.match(/(https?:\/\/[^\s|]+)/i);
    if (m) rawUrl = m[1].trim();
    const safe = safeVideoUrl(rawUrl);
    return safe ? [{ label: v?.videoTitle || item.vidLabel || 'Training video', url: safe }] : [];
  }

  /** Legacy getTechIcon mapping → cq-icon names. */
  protected techIcon(tech: string): string {
    const t = tech?.toLowerCase() || '';
    if (t.includes('firewall') || t.includes('ngfw')) return 'shield';
    if (t.includes('ips') || t.includes('ids')) return 'alert';
    if (t.includes('malware') || t.includes('antimalware')) return 'bug';
    if (t.includes('web') || t.includes('swg') || t.includes('waf')) return 'network';
    if (t.includes('dlp') || t.includes('data')) return 'lock';
    if (t.includes('vpn')) return 'route';
    return 'clock';
  }

  /* ---------- actions & copy ---------- */
  protected copySection(text: string, id: string): void {
    if (!text) return;
    clip(text).then(() => { this.copiedId.set(id); setTimeout(() => { if (this.copiedId() === id) this.copiedId.set(''); }, 1500); });
  }

  protected trigger(type: 'TAC' | 'ITSM' | 'CYQ_TAC', item: RoadmapCardItem): void {
    this.feedbackId.set(item.id);
    switch (type) {
      case 'TAC':
        this.feedbackMsg.set(`Opening ${item.techLabel} vendor TAC portal...`);
        window.open('https://support.paloaltonetworks.com', '_blank', 'noopener');
        break;
      case 'ITSM':
        this.feedbackMsg.set(`ServiceNow / Jira CR template copied for "${item.action.slice(0, 32)}..."`);
        clip(`[CR-${item.id}] ${item.action}\nDomain: ${item.domain}\nTechnology: ${item.techLabel}\nEffort: ${item.effort} (${item.manDays}d)\nSeverity: ${item.severity}\nGUI: ${this.curGui(item)}\nCLI:\n${this.curCli(item)}`);
        break;
      case 'CYQ_TAC':
        this.feedbackMsg.set(`CyQ content refinement feedback logged for gap #${item.id}.`);
        break;
    }
    setTimeout(() => { if (this.feedbackId() === item.id) this.feedbackId.set(null); }, 2800);
  }

  protected copyTable(): void {
    const rows = this.filtered().map((item, idx) => ({
      '#': idx + 1, 'Technology': item.techLabel, 'Config Category': item.configCategory || item.sub, 'Action': item.action,
      'Severity': item.severity, 'Effort': item.effort, 'Man-Days': item.manDays, 'Risk Cleared': `${item.shareOpen}%`,
      'Score Gain': `+${item.gainPct}%`, 'GUI Path': this.curGui(item), 'CLI Command': this.curCli(item),
    }));
    const tsv = [
      Object.keys(rows[0] || {}).join('\t'),
      ...rows.map(r => Object.values(r).map(v => `"${String(v).replace(/"/g, '""')}"`).join('\t')),
    ].join('\n');
    clip(tsv).then(() => { this.isCopied.set(true); setTimeout(() => this.isCopied.set(false), 2000); });
  }

  protected downloadExcel(): void {
    const data = this.filtered().map((item, idx) => ({
      'S.No': idx + 1, 'ID': item.id, 'Domain': item.domain, 'Technology': item.techLabel, 'Config Category': item.configCategory || item.sub,
      'Severity': item.severity, 'Effort': item.effort, 'Man-Days': item.manDays, 'Skill Tier': item.skill, 'Risk % Cleared': item.shareOpen,
      'Score Uplift %': item.gainPct, 'Work Subcategory': item.workPackage, 'Action / Gap': item.action, 'GUI Path': this.curGui(item),
      'CLI Configuration': this.curCli(item),
      'Compliance': (item.compliances && item.compliances.length > 0) ? item.compliances.join('; ') : (item.compliance || ''),
    }));
    const ws = XLSX.utils.json_to_sheet(data);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Remediation Roadmap');
    XLSX.writeFile(wb, `CyQ_Remediation_Roadmap_${new Date().toISOString().slice(0, 10)}.xlsx`);
  }
}
