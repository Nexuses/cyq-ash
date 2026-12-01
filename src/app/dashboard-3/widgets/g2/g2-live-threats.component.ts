import { ChangeDetectionStrategy, Component, ElementRef, HostListener, Input, computed, inject, signal } from '@angular/core';
import { CyqIconComponent } from '../../../ui/cyq-icon.component';
import { CountUpDirective } from '../../../ui/interaction.directives';
import { InsightComponent, TechGlyphComponent } from '../../../ui/viz/viz';
import { endpoint } from '../../../dashboard-2/dash2.model';
import { G2Scope, G2ScopeComponent, G2Tip, G2_TIP_CSS, fmtInt, g2TechLabel, g2TipAbove } from './g2-shared';

/*
 * Live threats — matched to our gaps. Visual-first re-presentation of the client's Threat Radar board.
 * Data + logic identical to the Dashboard 2 port (dashboard-2/widgets/b/threat-radar.component.ts):
 * same payload (threat-radar), same verdict sort, same funnel maths, same scope filter, same blip geometry.
 */

type Verdict = 'ACT' | 'ATTEND' | 'WATCH' | 'MONITOR' | 'TRACK';
interface Threat {
  id: string; tech: string; tech_label?: string; domain?: string; cve_id: string; r: number; ang: number; color: string; pulse: boolean;
  sev: string; verdict: Verdict; title: string; source: string; desc?: string; happening?: string;
  cvss?: number | string; epss?: number | string; in_kev?: boolean; cisa_kev?: boolean;
  match_level?: string; exposure_level?: string; open_gaps_count?: number; devices_count?: number;
  matched?: Array<{ n: string; src: string }>;
  remediation?: { patch: [string, string, string]; virtual: [string, string, string]; block: [string, string, number | string] };
}
interface Stage { tag: string; title: string; count: number; kept: string; tone: string }

const VERDICTS: Array<Exclude<Verdict, 'TRACK'>> = ['ACT', 'ATTEND', 'WATCH', 'MONITOR'];
const V_COLOR: Record<string, string> = { ACT: 'var(--cq-critical)', ATTEND: 'var(--cq-high)', WATCH: 'var(--cq-accent-2)', MONITOR: 'var(--cq-text-3)', TRACK: 'var(--cq-text-3)' };
const V_DESC: Record<string, string> = {
  ACT: 'Immediate action; active zero-day/KEV weaponization', ATTEND: 'High exposure & active PoC; prioritize in patch cycle',
  WATCH: 'Emerging threat vector; monitor weaponization & gaps', MONITOR: 'Background intelligence; low exploitability / tracked',
};
/** Legacy per-threat blip colours (data) → closest semantic token (same map as Dashboard 2). */
const BLIP_COLOR: Record<string, string> = { '#C0392B': 'var(--cq-critical)', '#E67E22': 'var(--cq-high)', '#2E6CA4': 'var(--cq-low)', '#B5731E': 'var(--cq-medium)', '#8a94a3': 'var(--cq-text-3)' };
const LEVEL_PCT: Record<string, number> = { Confirmed: 100, Probable: 66, Possible: 33, Exposed: 100, Partial: 55, Contained: 22 };

@Component({
  selector: 'cq-g2-live-threats',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CyqIconComponent, CountUpDirective, TechGlyphComponent, InsightComponent, G2ScopeComponent],
  template: `
    <div class="lt" [class.part-radar]="part === 'radar'">
      <div class="ctl">
        <cq-g2-scope [domain]="domain()" [tech]="tech()" (scopeChanged)="onScope($event)" />
        <span class="sp"></span>
        @if (intelDate) { <span class="live" title="Threat-intel dataset date"><span class="ping"><i></i></span>Intel {{ intelDate }}</span> }
      </div>

      @if (part === 'all' || part === 'radar') {
      <div class="top">
        <!-- Radar: top 10 of the current selection; centre = most immediate -->
        <div class="radar-wrap" (pointerleave)="hover.set(null)">
          <svg viewBox="0 0 220 220" class="radar" role="group" [attr.aria-label]="'Radar of the top ' + blips().length + ' threats; centre is most immediate'">
            <circle cx="110" cy="110" r="100" class="scope" />
            @for (ring of rings; track ring.v) {
              <circle cx="110" cy="110" [attr.r]="ring.r" class="ring" [style.--z]="vColor(ring.v)" />
              <text x="113" [attr.y]="110 - ring.r + 9" class="rl" [style.fill]="vColor(ring.v)">{{ ring.v }}</text>
            }
            <line x1="10" y1="110" x2="210" y2="110" class="cross" /><line x1="110" y1="10" x2="110" y2="210" class="cross" />
            <g class="sweep"><path d="M110,110 L210,110 A100,100 0 0,0 180.7,39.3 Z" class="beam-fill" /><line x1="110" y1="110" x2="210" y2="110" class="beam" /></g>
            @for (t of blips(); track t.id; let i = $index) {
              <g class="blip" [class.hot]="hover()?.id === t.id || open() === t.id" [style.--b]="blipColor(t)" [style.--i]="i"
                 tabindex="0" role="button" [attr.aria-label]="t.cve_id + ', ' + t.verdict + ', ' + techLabel(t.tech) + '. Show detail.'"
                 (pointerenter)="hover.set(t)" (focus)="hover.set(t)" (blur)="hover.set(null)"
                 (click)="openThreat(t)" (keydown.enter)="openThreat(t)" (keydown.space)="$event.preventDefault(); openThreat(t)">
                @if (t.pulse || t.sev === 'CRITICAL') { <circle [attr.cx]="bx(t)" [attr.cy]="by(t)" r="5" class="pulse" /> }
                <circle [attr.cx]="bx(t)" [attr.cy]="by(t)" r="9" class="hit" />
                <circle [attr.cx]="bx(t)" [attr.cy]="by(t)" r="4.5" class="dot" />
              </g>
            }
            <circle cx="110" cy="110" r="3" class="core" />
          </svg>
          @if (hover(); as h) {
            <span class="btip" [style.left.%]="bx(h) / 2.2" [style.top.%]="by(h) / 2.2">
              <strong>{{ h.cve_id }}</strong>{{ h.verdict }} · {{ techLabel(h.tech) }}
            </span>
          }
          <span class="cap">centre = most immediate</span>
        </div>

        @if (part === 'radar') {
          @if (openThreat_(); as t) {
            <div class="pick" [style.--v]="vColor(t.verdict)">
              <span class="pk-top"><span class="pk-v">{{ t.verdict }}</span><span class="id">{{ t.cve_id || t.id }}@if (isKev(t)) { <em class="kev">KEV</em> }</span>
                <button type="button" class="pk-x" (click)="open.set(null)" aria-label="Close threat detail"><cq-icon name="close" [size]="12" /></button></span>
              <span class="pk-t" [attr.title]="shortTitle(t)">{{ shortTitle(t) }}</span>
              <span class="pk-m">{{ techLabel(t.tech) }} · CVSS <b>{{ t.cvss || '—' }}</b> · EPSS <b>{{ epssLabel(t) }}</b> · <b>{{ openGaps(t) }}</b> open gaps</span>
            </div>
          } @else {
            <p class="pk-hint">{{ blips().length }} targets tracked · pick a blip for its detail</p>
          }
        }

        @if (part === 'all') {
        <!-- Funnel: tapered flow band, width on a log scale so all four stages stay visible -->
        <div class="funnel" role="list" aria-label="Threat filtration funnel">
          @for (s of stages; track s.tag; let i = $index; let last = $last) {
            <div class="stage" role="listitem" [style.--tone]="s.tone" [style.--i]="i" tabindex="0"
                 [attr.aria-label]="s.title + ': ' + fmt(s.count) + ', ' + s.kept"
                 (pointerenter)="showTip($event.currentTarget, 'Stage 0' + (i + 1) + ' · ' + s.tag, s.title + ' · ' + s.kept)" (pointerleave)="tip.set(null)"
                 (focus)="showTip($event.currentTarget, 'Stage 0' + (i + 1) + ' · ' + s.tag, s.title + ' · ' + s.kept)" (blur)="tip.set(null)">
              <span class="band" [style.clip-path]="poly(i)"></span>
              <span class="cnt" [class.final]="last"><b [cqCountUp]="s.count"></b><small>{{ short[i] }}</small></span>
              <span class="kept">{{ i === 0 ? 'pool' : s.kept.replace(' kept', '') }}</span>
            </div>
          }
          <span class="fcap">log scale · % kept vs previous stage</span>
        </div>
        }
      </div>
      }

      @if (part === 'all') {
      <!-- Verdicts: one dot per threat in scope + filter chips -->
      <div class="verdicts">
        <div class="matrix" role="img" [attr.aria-label]="matrixAria()" (pointerleave)="tip.set(null)">
          @for (t of scoped(); track t.id; let i = $index) {
            <span class="vd" [class.dim]="filter() !== 'ALL' && filter() !== t.verdict" [class.on]="open() === t.id || hover()?.id === t.id"
                  [style.--v]="vColor(t.verdict)" [style.--d]="i"
                  (pointerenter)="showTip($event.currentTarget, t.cve_id || t.id, t.verdict + ' · ' + techLabel(t.tech) + ' · CVSS ' + (t.cvss || '—'))"
                  (click)="pickDot(t)"></span>
          }
        </div>
        <div class="chips" role="group" aria-label="Filter threats by verdict">
          @for (v of verdicts; track v) {
            <button type="button" class="vchip" [class.on]="filter() === v" [style.--v]="vColor(v)" [attr.aria-pressed]="filter() === v"
                    [title]="vDesc(v)" (click)="toggleFilter(v)">
              <i></i><span>{{ v }}</span><b>{{ counts()[v] }}</b>
            </button>
          }
        </div>
      </div>
      }

      @if (part === 'all') {
      <!-- Top CVE rows -->
      <div class="rows-head">
        <span class="cq-label">{{ filter() === 'ALL' ? 'Highest-priority CVEs' : filter() + ' CVEs' }}</span>
        <span class="legend"><span>CVSS</span><span>EPSS</span></span>
      </div>
      <div class="rows" [class.scroll]="showAll()">
        @for (t of rows(); track t.id; let i = $index) {
          <div class="row-wrap" [class.open]="open() === t.id">
            <button type="button" class="row cq-anim-host" [style.--v]="vColor(t.verdict)" [style.--i]="i" [attr.aria-expanded]="open() === t.id"
                    (click)="toggleOpen(t.id)" (pointerenter)="hover.set(t)" (pointerleave)="hover.set(null)">
              <span class="vbar"></span>
              <span class="glyph"><cq-tech-glyph [tech]="t.tech" [size]="17" /></span>
              <span class="main">
                <span class="id">{{ t.cve_id || t.id }}@if (isKev(t)) { <em class="kev" title="CISA Known Exploited Vulnerability">KEV</em> }</span>
                <span class="ttl">{{ shortTitle(t) }}</span>
              </span>
              <span class="mm m1" [attr.title]="'CVSS ' + (t.cvss || 'not scored')">
                <i class="ml">CVSS</i><span class="mt"><span class="mf" [style.width.%]="cvssPct(t)" [style.background]="cvssTone(t)"></span></span><b>{{ t.cvss || '—' }}</b>
              </span>
              <span class="mm m2" [attr.title]="'EPSS ' + (t.epss ?? '—')">
                <i class="ml">EPSS</i><span class="mt"><span class="mf" [style.width.%]="epssPct(t)" [style.background]="epssTone(t)"></span></span><b>{{ epssLabel(t) }}</b>
              </span>
              <cq-icon name="chevron-down" [size]="13" class="chev" />
            </button>
            @if (open() === t.id) {
              <div class="detail">
                <p class="desc">{{ t.desc || t.happening }}</p>
                <div class="facts">
                  <div class="lvl"><span class="cq-label">Match</span><span class="lt2"><span [style.width.%]="levelPct(matchLevel(t))" [style.background]="levelTone(matchLevel(t))"></span></span><b>{{ matchLevel(t) }}</b></div>
                  <div class="lvl"><span class="cq-label">Exposure</span><span class="lt2"><span [style.width.%]="levelPct(exposureLevel(t))" [style.background]="levelTone(exposureLevel(t))"></span></span><b>{{ exposureLevel(t) }}</b></div>
                  <div class="nums">
                    <span class="num" title="Open audit gaps on this technology"><cq-icon name="alert" [size]="13" /><b>{{ openGaps(t) }}</b> open gaps</span>
                    @if (t.devices_count) { <span class="num" title="Monitored hosts affected"><cq-icon name="server" [size]="13" /><b>{{ t.devices_count }}</b> hosts</span> }
                  </div>
                </div>
                @if (t.remediation; as rem) {
                  <ol class="ladder" aria-label="Remediation priority ladder">
                    <li [title]="rem.patch[0]" style="--r: var(--cq-good)"><cq-icon name="wrench" [size]="13" />Patch</li>
                    <li [title]="rem.virtual[0]" style="--r: var(--cq-high)"><cq-icon name="shield" [size]="13" />Virtual patch</li>
                    <li [title]="rem.block[0]" style="--r: var(--cq-accent-2)"><cq-icon name="lock" [size]="13" />Block{{ isNum(rem.block[2]) ? ' · ' + rem.block[2] + ' IOCs' : '' }}</li>
                  </ol>
                }
                <span class="src">{{ t.source }}</span>
              </div>
            }
          </div>
        } @empty {
          <p class="empty">No {{ filter() === 'ALL' ? '' : filter() + ' ' }}threats in {{ scopeLabel() }}. Try all domains or another verdict.</p>
        }
      </div>
      @if (filtered().length > 5) {
        <button type="button" class="more cq-anim-host" (click)="showAll.set(!showAll())" [attr.aria-expanded]="showAll()">
          {{ showAll() ? 'Show top 5' : 'Show all ' + filtered().length + ' CVEs' }} <cq-icon name="chevron-down" [size]="12" [class.flip]="showAll()" />
        </button>
      }

      }

      @if (part === 'all') {
      <cq-insight [tone]="insight().tone"><span [innerHTML]="insight().html"></span></cq-insight>
      }

      @if (tip(); as t) { <div class="g2-tip" [style.left.px]="t.x" [style.top.px]="t.y"><strong>{{ t.title }}</strong>{{ t.text }}</div> }
    </div>
  `,
  styles: [G2_TIP_CSS, `
    :host { display: block; position: relative; min-width: 0; }
    .lt { display: flex; flex-direction: column; gap: 14px; min-width: 0; }
    .ctl { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }
    .sp { flex: 1; }
    .live { display: inline-flex; align-items: center; gap: 7px; font: var(--cq-text-data); color: var(--cq-text-2); }
    .ping { position: relative; width: 7px; height: 7px; }
    .ping i, .ping::after { position: absolute; inset: 0; border-radius: 50%; background: var(--cq-critical); content: ""; }
    .ping::after { animation: cq-ping 1.8s var(--cq-ease) infinite; }

    .top { display: grid; grid-template-columns: minmax(0, 1fr); gap: 14px; }
    @container w2 (min-width: 420px) { .top { grid-template-columns: minmax(150px, 0.9fr) minmax(0, 1.1fr); align-items: center; } }

    .radar-wrap { position: relative; max-width: 240px; width: 100%; justify-self: center; }
    .part-radar .top { grid-template-columns: minmax(0, 1fr); justify-items: center; }
    .lt.part-radar, .part-radar .top { gap: 8px; }
    .part-radar .radar-wrap { max-width: 260px; }
    @container w2 (min-width: 520px) { .part-radar .radar-wrap { max-width: 320px; } }
    .pick { width: 100%; min-width: 0; display: flex; flex-direction: column; gap: 3px; padding: 7px 10px; border: 1px solid var(--cq-border); border-left: 3px solid var(--v);
            border-radius: var(--cq-r-inner); background: var(--cq-surface-2); animation: cq-fade var(--cq-d-base) var(--cq-ease); }
    .pk-top { display: flex; align-items: center; gap: 8px; }
    .pk-v { font: var(--cq-text-label); letter-spacing: .08em; color: var(--v); }
    .pk-x { margin-left: auto; display: inline-grid; place-items: center; width: 22px; height: 22px; border: 0; border-radius: var(--cq-r-chip); background: transparent; color: var(--cq-text-3); cursor: pointer; }
    .pk-x:hover { background: var(--cq-surface-3); color: var(--cq-text); }
    .pk-x:focus-visible { outline: 2px solid var(--cq-accent); }
    .pk-t { font: var(--cq-text-small); color: var(--cq-text); display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; }
    .pk-m { font: var(--cq-text-data); color: var(--cq-text-3); }
    .pk-m b { color: var(--cq-text); font-variant-numeric: tabular-nums; }
    .pk-hint { margin: 0; font: var(--cq-text-data); color: var(--cq-text-3); text-align: center; }
    .radar { display: block; width: 100%; height: auto; overflow: visible; }
    .scope { fill: color-mix(in srgb, var(--cq-accent-2) 5%, transparent); stroke: var(--cq-border-strong); stroke-width: 1; }
    .ring { fill: none; stroke: color-mix(in srgb, var(--z) 35%, transparent); stroke-width: 1; stroke-dasharray: 2 3; }
    .rl { font: 600 6.5px/1 var(--cq-font-mono); letter-spacing: .06em; opacity: .85; }
    .cross { stroke: var(--cq-border); stroke-width: .75; }
    .sweep { transform-origin: 110px 110px; animation: sweep 6s linear infinite; }
    .beam-fill { fill: color-mix(in srgb, var(--cq-accent-2) 16%, transparent); }
    .beam { stroke: color-mix(in srgb, var(--cq-accent-2) 70%, transparent); stroke-width: 1; }
    @keyframes sweep { to { transform: rotate(-360deg); } }
    .core { fill: var(--cq-accent-2); }
    .blip { cursor: pointer; outline: none; animation: cq-fade 500ms var(--cq-ease) both; animation-delay: calc(300ms + var(--i) * 60ms); }
    .blip .hit { fill: transparent; }
    .blip .dot { fill: var(--b); stroke: var(--cq-surface-solid); stroke-width: 1.2; transition: r var(--cq-d-fast) var(--cq-ease); }
    .blip .pulse { fill: none; stroke: var(--b); stroke-width: 1; transform-box: fill-box; transform-origin: center; animation: blip-ping 2.2s var(--cq-ease) infinite; }
    @keyframes blip-ping { from { transform: scale(1); opacity: .8; } to { transform: scale(3); opacity: 0; } }
    .blip.hot .dot, .blip:focus-visible .dot { r: 6.5; stroke: var(--cq-text); }
    .btip { position: absolute; z-index: 6; transform: translate(-50%, calc(-100% - 10px)); pointer-events: none; white-space: nowrap;
            padding: 5px 8px; border-radius: var(--cq-r-chip); background: var(--cq-surface-solid); border: 1px solid var(--cq-border-strong); font: var(--cq-text-data); color: var(--cq-text-2);
            box-shadow: 0 10px 24px -12px rgba(0,0,0,.5); }
    .btip strong { display: block; font: 600 11px/1.3 var(--cq-font-mono); color: var(--cq-text); }
    .cap { display: block; text-align: center; font: var(--cq-text-data); color: var(--cq-text-3); margin-top: 2px; }

    .funnel { display: flex; flex-direction: column; gap: 3px; min-width: 0; }
    .stage { position: relative; display: grid; grid-template-columns: minmax(0, 1fr) auto; align-items: center; height: 40px; border-radius: var(--cq-r-chip); outline: none; cursor: default;
             animation: cq-rise 500ms var(--cq-ease) both; animation-delay: calc(var(--i) * 90ms); }
    .stage:focus-visible { outline: 2px solid var(--cq-accent); outline-offset: 1px; }
    .band { position: absolute; inset: 0 52px 0 0; background: linear-gradient(90deg, color-mix(in srgb, var(--tone) 34%, transparent), color-mix(in srgb, var(--tone) 18%, transparent)); transition: filter var(--cq-d-fast) var(--cq-ease); }
    .stage:hover .band { filter: brightness(1.15) saturate(1.2); }
    .cnt { position: relative; display: flex; flex-direction: column; align-items: center; justify-self: center; padding-right: 52px; width: 100%; text-align: center; }
    .cnt b { font: 700 14px/1.1 var(--cq-font-mono); font-variant-numeric: tabular-nums; color: var(--cq-text); }
    .cnt.final b { font: var(--cq-text-metric-sm); color: var(--cq-text); }
    .cnt small { font: 500 10px/1.2 var(--cq-font-sans); color: var(--cq-text-2); white-space: nowrap; }
    .kept { position: absolute; right: 0; width: 48px; text-align: right; font: 600 11px/1 var(--cq-font-mono); color: var(--tone); }
    .fcap { font: var(--cq-text-data); color: var(--cq-text-3); margin-top: 3px; }

    .verdicts { display: flex; flex-direction: column; gap: 10px; }
    .matrix { display: grid; grid-template-columns: repeat(25, minmax(0, 1fr)); gap: 2px; }
    @container w2 (min-width: 380px) { .matrix { grid-template-columns: repeat(40, minmax(0, 1fr)); } }
    .vd { aspect-ratio: 1; border-radius: 30%; background: var(--v); cursor: pointer; animation: pop 400ms var(--cq-ease) both; animation-delay: calc(min(var(--d), 200) * 3ms);
          transition: opacity var(--cq-d-base) var(--cq-ease), transform var(--cq-d-fast) var(--cq-ease); }
    .vd:hover, .vd.on { transform: scale(1.35); box-shadow: 0 0 0 1.5px var(--cq-surface-solid), 0 0 0 3px var(--v); }
    .vd.dim { opacity: .16; }
    @keyframes pop { from { opacity: 0; transform: scale(.3); } }
    .chips { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 6px; }
    .vchip { display: flex; align-items: center; gap: 5px; height: 32px; padding: 0 8px; border-radius: var(--cq-r-chip); border: 1px solid var(--cq-border); background: var(--cq-surface-2);
             color: var(--cq-text-2); font: 600 10.5px/1 var(--cq-font-mono); letter-spacing: .01em; cursor: pointer; min-width: 0;
             transition: background-color var(--cq-d-fast) var(--cq-ease), border-color var(--cq-d-fast) var(--cq-ease); }
    .vchip i { width: 8px; height: 8px; border-radius: 3px; background: var(--v); flex: none; }
    .vchip span { overflow: hidden; text-overflow: ellipsis; }
    .vchip b { margin-left: auto; font: 700 13px/1 var(--cq-font-mono); color: var(--cq-text); }
    .vchip:hover { background: var(--cq-surface-3); }
    .vchip.on { border-color: color-mix(in srgb, var(--v) 60%, transparent); background: color-mix(in srgb, var(--v) 14%, transparent); color: var(--cq-text); }
    .vchip:focus-visible { outline: 2px solid var(--cq-accent); outline-offset: 2px; }
    @container w2 (max-width: 359px) { .chips { grid-template-columns: repeat(2, minmax(0, 1fr)); } }

    .rows-head { display: flex; align-items: center; justify-content: space-between; margin-bottom: -6px; }
    .legend { display: none; gap: 8px; font: var(--cq-text-data); color: var(--cq-text-3); }
    .legend span { width: 64px; text-align: center; }
    .rows { display: flex; flex-direction: column; gap: 2px; }
    .rows.scroll { max-height: 420px; overflow: auto; padding-right: 4px; }
    .row-wrap { border-radius: var(--cq-r-inner); transition: background-color var(--cq-d-fast) var(--cq-ease); }
    .row-wrap.open { background: var(--cq-surface-2); }
    .row { width: 100%; display: grid; grid-template-columns: 3px 28px minmax(0, 1fr) minmax(0, 1fr) 18px; grid-template-areas: "bar g main main chev" "bar g m1 m2 chev";
           align-items: center; column-gap: 10px; row-gap: 5px; padding: 8px 8px 8px 0; border: 0; border-radius: var(--cq-r-inner); background: transparent; text-align: left; cursor: pointer;
           animation: cq-rise 400ms var(--cq-ease) both; animation-delay: calc(min(var(--i), 10) * 40ms); }
    @container w2 (min-width: 460px) {
      .legend { display: flex; padding-right: 28px; }
      .row { grid-template-columns: 3px 28px minmax(0, 1fr) 64px 64px 18px; grid-template-areas: "bar g main m1 m2 chev"; }
    }
    .vbar { grid-area: bar; align-self: stretch; border-radius: 3px; background: var(--v); }
    .glyph { grid-area: g; display: grid; place-items: center; width: 28px; height: 28px; border-radius: var(--cq-r-chip); color: var(--v); background: color-mix(in srgb, var(--v) 12%, transparent); }
    .main { grid-area: main; display: flex; flex-direction: column; min-width: 0; }
    .id { display: flex; align-items: center; gap: 6px; font: 600 12px/1.3 var(--cq-font-mono); color: var(--cq-text); }
    .kev { font: 700 9px/1 var(--cq-font-mono); font-style: normal; letter-spacing: .06em; padding: 3px 5px; border-radius: var(--cq-r-chip); color: var(--cq-critical); background: var(--cq-critical-soft); }
    .ttl { font: var(--cq-text-small); color: var(--cq-text-2); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    .mm { display: inline-flex; align-items: center; gap: 6px; width: 100%; min-width: 0; }
    .ml { font: 600 9px/1 var(--cq-font-mono); font-style: normal; letter-spacing: .06em; color: var(--cq-text-3); }
    @container w2 (min-width: 460px) { .ml { display: none; } }
    .m1 { grid-area: m1; } .m2 { grid-area: m2; }
    .mt { flex: 1; height: 5px; border-radius: var(--cq-r-chip); background: var(--cq-surface-3); overflow: hidden; }
    .mf { display: block; height: 100%; border-radius: var(--cq-r-chip); transform-origin: left; animation: grow 800ms var(--cq-ease) both; }
    @keyframes grow { from { transform: scaleX(0); } }
    .mm b { font: 600 11px/1 var(--cq-font-mono); color: var(--cq-text); min-width: 26px; text-align: right; }
    .chev { grid-area: chev; color: var(--cq-text-3); transition: transform var(--cq-d-base) var(--cq-ease); }
    .row[aria-expanded="true"] .chev { transform: rotate(180deg); }

    .detail { display: flex; flex-direction: column; gap: 10px; padding: 2px 12px 12px 41px; animation: cq-fade var(--cq-d-base) var(--cq-ease); }
    .desc { margin: 0; font: var(--cq-text-small); color: var(--cq-text-2); display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; }
    .facts { display: grid; grid-template-columns: minmax(0, 1fr); gap: 7px; }
    @container w2 (min-width: 460px) { .facts { grid-template-columns: 1fr 1fr; } .nums { grid-column: 1 / -1; } }
    .lvl { display: grid; grid-template-columns: 66px minmax(0, 1fr) 72px; align-items: center; gap: 8px; }
    .lvl b { font: 600 11px/1 var(--cq-font-sans); color: var(--cq-text); }
    .lt2 { height: 6px; border-radius: var(--cq-r-chip); background: var(--cq-surface-3); overflow: hidden; }
    .lt2 span { display: block; height: 100%; border-radius: var(--cq-r-chip); animation: grow 700ms var(--cq-ease) both; transform-origin: left; }
    .nums { display: flex; gap: 14px; flex-wrap: wrap; }
    .num { display: inline-flex; align-items: center; gap: 5px; font: var(--cq-text-small); color: var(--cq-text-2); }
    .num cq-icon { color: var(--cq-text-3); }
    .num b { font: 700 13px/1 var(--cq-font-mono); color: var(--cq-text); }
    .ladder { list-style: none; margin: 0; padding: 0; display: flex; gap: 6px; flex-wrap: wrap; counter-reset: rung; }
    .ladder li { counter-increment: rung; display: inline-flex; align-items: center; gap: 5px; height: 26px; padding: 0 9px; border-radius: var(--cq-r-pill); font: 600 11px/1 var(--cq-font-sans);
                 color: var(--cq-text); background: color-mix(in srgb, var(--r) 13%, transparent); border: 1px solid color-mix(in srgb, var(--r) 35%, transparent); cursor: help; }
    .ladder li::before { content: counter(rung); font: 700 10px/1 var(--cq-font-mono); color: var(--r); }
    .ladder li cq-icon { color: var(--r); }
    .src { font: var(--cq-text-data); color: var(--cq-text-3); }
    .empty { margin: 0; padding: 14px; text-align: center; font: var(--cq-text-small); color: var(--cq-text-3); border: 1px dashed var(--cq-border); border-radius: var(--cq-r-inner); }
    .more { align-self: flex-start; display: inline-flex; align-items: center; gap: 6px; height: 28px; padding: 0 12px; border-radius: var(--cq-r-pill); border: 1px solid var(--cq-border);
            background: var(--cq-surface-2); color: var(--cq-text-2); font: var(--cq-text-small); font-weight: 600; cursor: pointer; margin-top: -6px; }
    .more:hover { background: var(--cq-surface-3); color: var(--cq-text); }
    .more:focus-visible { outline: 2px solid var(--cq-accent); outline-offset: 2px; }
    .flip { transform: rotate(180deg); }
  `],
})
export class G2LiveThreatsComponent {
  private readonly host = inject(ElementRef).nativeElement as HTMLElement;
  protected readonly verdicts = VERDICTS;
  protected readonly rings = [{ v: 'ACT', r: 25 }, { v: 'ATTEND', r: 50 }, { v: 'WATCH', r: 75 }, { v: 'MONITOR', r: 100 }];
  protected readonly short = ['known CVEs', 'in our estate', 'exploitable', 'exposed · verdicts'];
  protected readonly fmt = fmtInt;

  protected readonly domain = signal('');
  protected readonly tech = signal('');
  protected readonly scopeLabel = signal('all domains');
  /** 'all' = whole widget; 'radar' = the sweep radar (+ the picked threat's detail). */
  @Input() part: 'all' | 'radar' = 'all';
  protected readonly filter = signal<'ALL' | Verdict>('ALL');
  private setFilter(v: 'ALL' | Verdict): void { this.filter.set(v); }
  protected readonly open = signal<string | null>(null);
  protected readonly hover = signal<Threat | null>(null);
  protected readonly showAll = signal(false);
  protected readonly tip = signal<G2Tip | null>(null);

  protected intelDate = '';
  protected stages: Stage[] = [
    { tag: 'GLOBAL POOL', title: 'All known vulnerabilities', count: 385524, kept: 'baseline', tone: 'var(--cq-text-3)' },
    { tag: 'VA SCAN & VERSION MATCH', title: 'Found in my environment (VA scan & version-confirmed)', count: 821, kept: '0.21% kept', tone: 'var(--cq-low)' },
    { tag: 'CISA KEV / EPSS', title: '…that are exploitable', count: 318, kept: '38.7% kept', tone: 'var(--cq-medium)' },
    { tag: 'EXPOSED ESTATE', title: '…exposed → your verdict list', count: 200, kept: '62.9% kept', tone: 'var(--cq-critical)' },
  ];
  private readonly all: Threat[] = [];
  private readonly widths: number[] = [];

  constructor() {
    const res = endpoint<any>('threat-radar');
    const raw: Threat[] = res?.threats ?? [];
    // Funnel maths identical to the Dashboard 2 port.
    const fs = res?.metadata?.funnel_summary;
    if (fs) {
      const g = fs.global_cve_pool || 385524; this.stages[0].count = g;
      const s2 = fs.va_scan_hits_count || 821; this.stages[1].count = s2; this.stages[1].kept = `${((s2 / g) * 100).toFixed(2)}% kept`;
      const s3 = fs.exploitable_pool || 318; this.stages[2].count = s3; this.stages[2].kept = `${((s3 / s2) * 100).toFixed(1)}% kept`;
      const s4 = fs.exposed_verdict_count || raw.length || 200; this.stages[3].count = s4; this.stages[3].kept = `${((s4 / s3) * 100).toFixed(1)}% kept`;
    }
    const created = res?.metadata?.created_utc;
    if (created) this.intelDate = new Date(created).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' });
    const w: Record<string, number> = { ACT: 0, ATTEND: 1, WATCH: 2, MONITOR: 3, TRACK: 4 };
    this.all = [...raw].sort((a, b) => { const va = w[a.verdict] ?? 99, vb = w[b.verdict] ?? 99; return va !== vb ? va - vb : (a.r || 999) - (b.r || 999); });
    const top = Math.log10(this.stages[0].count);
    for (const s of this.stages) this.widths.push(Math.max(16, (Math.log10(Math.max(1, s.count)) / top) * 100));
  }

  /** Scope filter (legacy scopedCandidateThreats): by technology, else by domain. */
  protected readonly scoped = computed(() => {
    const tech = this.tech(), dom = this.domain();
    if (tech) return this.all.filter(t => t.tech === tech);
    if (dom) return this.all.filter(t => this.domainFor(t) === dom);
    return this.all;
  });
  protected readonly counts = computed(() => {
    const c: Record<string, number> = { ACT: 0, ATTEND: 0, WATCH: 0, MONITOR: 0 };
    for (const t of this.scoped()) c[t.verdict] = (c[t.verdict] ?? 0) + 1;
    return c;
  });
  protected readonly filtered = computed(() => { const f = this.filter(); return f === 'ALL' ? this.scoped() : this.scoped().filter(t => t.verdict === f); });
  protected readonly rows = computed(() => (this.showAll() ? this.filtered() : this.filtered().slice(0, 5)));
  protected readonly blips = computed(() => this.filtered().slice(0, 10));
  protected readonly openThreat_ = computed(() => { const id = this.open(); return id ? this.all.find(t => t.id === id) ?? null : null; });

  protected readonly insight = computed<{ html: string; tone: string }>(() => {
    const s = this.scoped();
    const act = s.filter(t => t.verdict === 'ACT');
    if (!act.length) {
      const attend = s.filter(t => t.verdict === 'ATTEND').length;
      return { html: `No ACT threats in ${this.scopeLabel()}; <b>${attend} ATTEND</b> threats belong in the next patch cycle.`, tone: 'var(--cq-high)' };
    }
    const kev = act.filter(t => this.isKev(t)).length;
    const byTech = new Map<string, number>();
    act.forEach(t => byTech.set(t.tech, (byTech.get(t.tech) ?? 0) + 1));
    const [topTech, topN] = [...byTech.entries()].sort((a, b) => b[1] - a[1])[0];
    const techPart = byTech.size > 1 ? ` <b>${this.techLabel(topTech)}</b> carries the most (${topN}).` : '';
    return { html: `<b>${kev} of ${act.length}</b> ACT threats are on CISA KEV, already exploited in the wild.${techPart}`, tone: 'var(--cq-critical)' };
  });

  @HostListener('document:keydown.escape') protected onEsc(): void { this.open.set(null); }

  protected onScope(s: G2Scope): void {
    this.domain.set(s.domain); this.tech.set(s.tech); this.scopeLabel.set(s.domain ? s.label : 'all domains');
    this.open.set(null); this.showAll.set(false);
  }
  protected toggleFilter(v: Verdict): void { this.setFilter(this.filter() === v ? 'ALL' : v); this.open.set(null); this.showAll.set(false); }
  protected toggleOpen(id: string): void { this.open.set(this.open() === id ? null : id); }
  protected openThreat(t: Threat): void {
    const idx = this.filtered().findIndex(x => x.id === t.id);
    if (idx >= 5) this.showAll.set(true);
    this.open.set(t.id);
    setTimeout(() => this.host.querySelector('.row-wrap.open')?.scrollIntoView({ block: 'nearest', behavior: 'smooth' }), 40);
  }
  protected pickDot(t: Threat): void {
    if (this.filter() !== 'ALL' && this.filter() !== t.verdict) this.setFilter(t.verdict);
    this.openThreat(t);
  }
  protected showTip(el: EventTarget | null, title: string, text: string): void { if (el) this.tip.set(g2TipAbove(this.host, el as Element, title, text)); }

  protected poly(i: number): string {
    const a = this.widths[i], b = this.widths[i + 1] ?? this.widths[i] * 0.82;
    const l1 = (100 - a) / 2, l2 = (100 - b) / 2;
    return `polygon(${l1}% 0%, ${100 - l1}% 0%, ${100 - l2}% 100%, ${l2}% 100%)`;
  }
  protected bx(t: Threat): number { return 110 + (t.r / 60) * 84 * Math.cos((t.ang * Math.PI) / 180); }
  protected by(t: Threat): number { return 110 + (t.r / 60) * 84 * Math.sin((t.ang * Math.PI) / 180); }
  protected blipColor(t: Threat): string { return BLIP_COLOR[t.color] ?? V_COLOR[t.verdict] ?? 'var(--cq-text-3)'; }
  protected vColor(v: string): string { return V_COLOR[v] ?? 'var(--cq-text-3)'; }
  protected vDesc(v: string): string { return V_DESC[v] ?? ''; }
  protected isKev(t: Threat): boolean {
    if (t.in_kev === true || t.cisa_kev === true) return true;
    const src = (t.source || '').toUpperCase();
    return src.includes('KEV') || src.includes('CISA');
  }
  protected techLabel(k: string): string { return g2TechLabel(k); }
  protected shortTitle(t: Threat): string { return (t.title || '').replace(/^CVE-\d{4}-\d+\s*[—:\-·]\s*/i, '').trim(); }
  protected cvssPct(t: Threat): number { const v = Number(t.cvss); return t.cvss === '' || isNaN(v) ? 0 : v * 10; }
  protected cvssTone(t: Threat): string { const v = Number(t.cvss); return v >= 9 ? 'var(--cq-critical)' : v >= 7 ? 'var(--cq-high)' : v >= 4 ? 'var(--cq-medium)' : 'var(--cq-low)'; }
  protected epssPct(t: Threat): number { const v = Number(t.epss); return isNaN(v) ? 0 : v * 100; }
  protected epssTone(t: Threat): string { const v = Number(t.epss); return v >= 0.36 ? 'var(--cq-critical)' : v >= 0.1 ? 'var(--cq-medium)' : 'var(--cq-low)'; }
  /** EPSS truncated (not rounded) to 2 decimals so 0.9999 never reads as 1.00. */
  protected epssLabel(t: Threat): string { const v = Number(t.epss); return t.epss === undefined || t.epss === '' || isNaN(v) ? '—' : (Math.floor(v * 100) / 100).toFixed(2); }
  /** Legacy fallbacks (same as the client widget's enrichThreat) when the payload has no explicit level. */
  protected matchLevel(t: Threat): string {
    if (t.match_level) return t.match_level;
    return t.verdict === 'ACT' || t.sev === 'CRITICAL' ? 'Confirmed' : t.verdict === 'ATTEND' ? 'Probable' : 'Possible';
  }
  protected exposureLevel(t: Threat): string {
    if (t.exposure_level) return t.exposure_level;
    return t.verdict === 'ACT' ? 'Exposed' : t.verdict === 'WATCH' ? 'Contained' : 'Partial';
  }
  protected levelPct(l?: string): number { return LEVEL_PCT[l ?? ''] ?? 35; }
  protected levelTone(l?: string): string { return l === 'Confirmed' || l === 'Exposed' ? 'var(--cq-critical)' : l === 'Probable' || l === 'Partial' ? 'var(--cq-high)' : 'var(--cq-accent-2)'; }
  protected openGaps(t: Threat): string { return t.open_gaps_count !== undefined ? String(t.open_gaps_count) : t.matched?.find(c => c.src === 'audit')?.n ?? '0'; }
  protected isNum(v: unknown): boolean { return typeof v === 'number'; }
  protected matrixAria(): string { const c = this.counts(); return `${this.scoped().length} threats: ` + VERDICTS.map(v => `${c[v]} ${v}`).join(', '); }

  private domainFor(t: Threat): string {
    if (t.domain) return t.domain;
    switch (t.tech) {
      case 'ActiveDirectory': case 'IAM': return 'Identity & Access';
      case 'WAF': case 'AppSec': return 'Application Security';
      case 'EndpointSecurity': return 'Endpoint Security';
      case 'DataSec': return 'Data Security';
      case 'EmailSec': return 'Email Security';
      case 'SecMon': case 'VM': return 'Security Operations';
      default: return 'Network Security';
    }
  }
}
