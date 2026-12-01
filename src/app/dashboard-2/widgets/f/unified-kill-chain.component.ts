import { ChangeDetectionStrategy, Component, computed, signal } from '@angular/core';
import { CyqIconComponent } from '../../../ui/cyq-icon.component';
import { endpoint } from '../../dash2.model';

export interface UKCPhase {
  id: string; name: string; order: number; cycle_id: string; cycle_name: string; color: string;
  is_track: boolean; description: string; total: number; yes: number; no: number;
  coverage_pct: number; risk_pct: number;
  controls?: Array<{ operational_voice: string; status: 'GAP'; domain: string; tech: string; skill: string; mandays: number }>;
}
export interface UKCCycle {
  id: string; name: string; subtitle: string; cycle_code: string; color: string; bg_gradient: string; border_color: string;
  total: number; yes: number; no: number; coverage_pct: number; risk_pct: number; phase_ids: string[];
}
export interface UKCOverall { total: number; yes: number; no: number; coverage_pct: number; risk_pct: number }

type CycleKey = 'initial_foothold' | 'network_propagation' | 'action_on_objectives';

/** Diagram geometry copied verbatim from the legacy SVG; `shade` encodes the legacy per-phase colour step. */
interface Shape {
  id: string; cycle: CycleKey; d: string; kind: 'arc' | 'poly'; label: string; shade: number;
  guide?: string; guideD?: string; tx?: number; ty?: number;
}
const SHAPES: Shape[] = [
  // Cycle 1 — Initial Foothold (arcs first, then the track, as in legacy z-order)
  { id: 'delivery', cycle: 'initial_foothold', kind: 'arc', label: 'Delivery', shade: 1, guide: 'g-deliv', guideD: 'M 385.5 160.5 A 121.0 121.0 0 0 1 342.8 242.7',
    d: 'M 333.5 228.3 L 356.0 229.7 L 355.9 253.8 A 138 138 0 0 0 402.2 164.9 L 386.0 147.1 L 368.4 161.2 A 104 104 0 0 1 333.5 228.3 Z' },
  { id: 'social_engineering', cycle: 'initial_foothold', kind: 'arc', label: 'Social Eng.', shade: 2, guide: 'g-soceng', guideD: 'M 357.7 72.2 A 121.0 121.0 0 0 1 385.5 160.5',
    d: 'M 368.8 156.9 L 385.7 142.0 L 402.7 159.1 A 138 138 0 0 0 372.5 63.5 L 348.5 62.4 L 346.1 84.8 A 104 104 0 0 1 368.8 156.9 Z' },
  { id: 'exploitation', cycle: 'initial_foothold', kind: 'arc', label: 'Exploitation', shade: 3, guide: 'g-exploit', guideD: 'M 275.5 29.5 A 121.0 121.0 0 0 1 357.7 72.2',
    d: 'M 343.3 81.5 L 344.7 59.0 L 368.8 59.1 A 138 138 0 0 0 279.9 12.8 L 262.1 29.0 L 276.2 46.6 A 104 104 0 0 1 343.3 81.5 Z' },
  { id: 'persistence', cycle: 'initial_foothold', kind: 'arc', label: 'Persistence', shade: 2, guide: 'g-persist', guideD: 'M 179.4 64.4 A 121.0 121.0 0 0 1 275.5 29.5',
    d: 'M 271.9 46.2 L 257.0 29.3 L 274.1 12.3 A 138 138 0 0 0 169.5 50.4 L 170.5 74.5 L 193.0 74.9 A 104 104 0 0 1 271.9 46.2 Z' },
  { id: 'defense_evasion', cycle: 'initial_foothold', kind: 'arc', label: 'Def. Evasion', shade: 1, guide: 'g-defevas', guideD: 'M 144.0 150.0 A 121.0 121.0 0 0 1 179.4 64.4',
    d: 'M 189.9 78.0 L 167.4 78.5 L 165.4 54.5 A 138 138 0 0 0 127.3 159.1 L 146.4 173.9 L 161.2 156.9 A 104 104 0 0 1 189.9 78.0 Z' },
  { id: 'c2', cycle: 'initial_foothold', kind: 'arc', label: 'C2', shade: 3, guide: 'g-c2', guideD: 'M 144.0 150.0 A 121.0 121.0 0 0 0 195.6 249.1',
    d: 'M 161.4 159.1 L 146.9 176.3 L 127.5 162.0 A 138 138 0 0 0 191.9 267.0 L 200.05 260 L 198.2 229.7 A 104 104 0 0 1 161.4 159.1 Z' },
  { id: 'reconnaissance', cycle: 'initial_foothold', kind: 'poly', label: 'Reconnaissance', shade: 2, tx: 88, ty: 266,
    d: 'M 30 254 L 140 254 L 155 271.0 L 140 288 L 30 288 L 45 271.0 Z' },
  { id: 'weaponization', cycle: 'initial_foothold', kind: 'poly', label: 'Weaponization', shade: 2, tx: 210, ty: 266,
    d: 'M 145 254 L 265 254 A 104 104 0 0 0 331.8 229.7 L 354.3 231.6 L 353.7 255.7 A 138 138 0 0 1 265 288 L 145 288 L 160 271.0 Z' },
  // Cycle 2 — Network Propagation
  { id: 'privilege_escalation', cycle: 'network_propagation', kind: 'arc', label: 'Priv. Escalation', shade: 1, guide: 'g-privesc', guideD: 'M 714.2 129.0 A 121.0 121.0 0 0 1 672.8 242.7',
    d: 'M 663.5 228.3 L 686.0 229.7 L 685.9 253.8 A 138 138 0 0 0 731.4 128.9 L 711.1 115.9 L 697.8 134.1 A 104 104 0 0 1 663.5 228.3 Z' },
  { id: 'execution', cycle: 'network_propagation', kind: 'arc', label: 'Execution', shade: 2, guide: 'g-exec', guideD: 'M 626.3 33.1 A 121.0 121.0 0 0 1 714.2 129.0',
    d: 'M 697.0 129.8 L 709.6 111.1 L 730.4 123.2 A 138 138 0 0 0 633.5 17.5 L 613.1 30.4 L 624.0 50.1 A 104 104 0 0 1 697.0 129.8 Z' },
  { id: 'credential_access', cycle: 'network_propagation', kind: 'arc', label: 'Credential Access', shade: 3, guide: 'g-cred', guideD: 'M 495.9 80.6 A 121.0 121.0 0 0 1 626.3 33.1',
    d: 'M 619.8 49.0 L 608.1 29.7 L 627.9 16.0 A 138 138 0 0 0 483.6 68.5 L 488.8 92.0 L 511.1 88.6 A 104 104 0 0 1 619.8 49.0 Z' },
  { id: 'lateral_movement', cycle: 'network_propagation', kind: 'arc', label: 'Lateral Move', shade: 2, guide: 'g-latmove', guideD: 'M 495.9 80.6 A 121.0 121.0 0 0 0 525.6 249.1',
    d: 'M 509.8 90.3 L 487.6 94.3 L 482.0 70.8 A 138 138 0 0 0 521.9 267.0 L 530.05 260 L 528.2 229.7 A 104 104 0 0 1 509.8 90.3 Z' },
  { id: 'pivoting', cycle: 'network_propagation', kind: 'poly', label: 'Pivoting', shade: 1, tx: 405, ty: 266,
    d: 'M 330 254 L 475 254 L 490 271.0 L 475 288 L 320 288 L 330 254 Z' },
  { id: 'discovery', cycle: 'network_propagation', kind: 'poly', label: 'Discovery', shade: 2, tx: 540, ty: 266,
    d: 'M 480 254 L 595 254 A 104 104 0 0 0 661.8 229.7 L 684.3 231.6 L 683.7 255.7 A 138 138 0 0 1 595 288 L 480 288 L 495 271.0 Z' },
  // Cycle 3 — Action on Objectives
  { id: 'exfiltration', cycle: 'action_on_objectives', kind: 'arc', label: 'Exfiltration', shade: 1, guide: 'g-exfil', guideD: 'M 825.9 80.6 A 121.0 121.0 0 1 1 1002.8 242.7',
    d: 'M 993.5 228.3 L 1016.0 229.7 L 1015.9 253.8 A 138 138 0 1 0 813.6 68.5 L 818.8 92.0 L 841.1 88.6 A 104 104 0 1 1 993.5 228.3 Z' },
  { id: 'impact', cycle: 'action_on_objectives', kind: 'arc', label: 'Impact', shade: 3, guide: 'g-impact', guideD: 'M 825.9 80.6 A 121.0 121.0 0 0 0 855.6 249.1',
    d: 'M 839.8 90.3 L 817.6 94.3 L 812.0 70.8 A 138 138 0 0 0 851.9 267.0 L 860.05 260 L 858.2 229.7 A 104 104 0 0 1 839.8 90.3 Z' },
  { id: 'access', cycle: 'action_on_objectives', kind: 'poly', label: 'Access', shade: 1, tx: 735, ty: 266,
    d: 'M 660 254 L 805 254 L 820 271.0 L 805 288 L 650 288 L 660 254 Z' },
  { id: 'collection', cycle: 'action_on_objectives', kind: 'poly', label: 'Collection', shade: 2, tx: 870, ty: 266,
    d: 'M 810 254 L 925 254 A 104 104 0 0 0 991.8 229.7 L 1014.3 231.6 L 1013.7 255.7 A 138 138 0 0 1 925 288 L 810 288 L 825 271.0 Z' },
  { id: 'objectives', cycle: 'action_on_objectives', kind: 'poly', label: 'Objectives', shade: 4, tx: 1100, ty: 266,
    d: 'M 990 254 L 1215 254 L 1240 271.0 L 1215 288 L 980 288 L 990 254 Z' },
];

const CYCLE_TOKEN: Record<CycleKey, string> = {
  initial_foothold: 'var(--cq-good)',
  network_propagation: 'var(--cq-medium)',
  action_on_objectives: 'var(--cq-critical)',
};
const CENTERS: Array<{ id: CycleKey; cx: number; code: string; name: string; range: string }> = [
  { id: 'initial_foothold', cx: 265, code: 'In', name: 'Initial Foothold', range: 'Phases 1-8' },
  { id: 'network_propagation', cx: 595, code: 'Through', name: 'Network Propagation', range: 'Phases 9-14' },
  { id: 'action_on_objectives', cx: 925, code: 'Out', name: 'Action on Objectives', range: 'Phases 15-18' },
];
/** Tint strength per legacy shade step (lighter legacy hue → stronger tint). */
const SHADE_MIX = [0, 62, 52, 42, 34];

let uid = 0;
interface Tip { x: number; y: number; title: string; text: string }

/**
 * UKC (Unified Kill Chain) — legacy: unified-kill-chain-widget.component.ts, endpoint 'unified-kill-chain'.
 * Same 18-phase, 3-cycle diagram geometry; phase click opens the gap drill-down in place,
 * cycle click focuses its phases; same Domain Scope selector.
 */
@Component({
  selector: 'cq-w2-unified-kill-chain',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CyqIconComponent],
  template: `
    <div class="ukc">
      <div class="toolbar">
        <span class="badge"><span class="live"></span>Unified Framework · 18-Phase Attack Progression</span>
        <span class="spacer"></span>
        <label class="scope">
          <span class="cq-label">Domain scope</span>
          <span class="sel-wrap">
            <select [value]="selectedDomain()" (change)="onDomainChange($any($event.target).value)" aria-label="Domain scope">
              <option value="All Domains">All Domains (Enterprise)</option>
              @for (dom of availableDomains; track dom) { <option [value]="dom">{{ dom }}</option> }
            </select>
            <cq-icon name="chevron-down" [size]="14" />
          </span>
        </label>
      </div>

      <div class="body" [class.has-detail]="!!selectedPhase()">
        <div class="diagram">
          <div class="canvas">
            <svg viewBox="0 0 1280 300" class="svg" role="group" aria-label="Unified Kill Chain diagram" (pointerleave)="tip.set(null)">
              <defs>
                @for (s of arcs; track s.id) { <path [attr.id]="uidp + s.guide" [attr.d]="s.guideD" fill="none" /> }
              </defs>
              @for (c of centers; track c.id) {
                <circle [attr.cx]="c.cx" cy="150" r="150" class="ambient" [style.fill]="cycleColor(c.id)" />
              }

              @for (s of shapes; track s.id; let i = $index) {
                <path class="seg" [class.arc]="s.kind === 'arc'" [attr.d]="s.d"
                      [style.fill]="fill(s)" [class.dim]="dimmed(s)" [class.sel]="selectedPhaseId() === s.id"
                      [style.--i]="i"
                      tabindex="0" role="button" [attr.aria-label]="s.label + ' ' + score(s.id)" [attr.aria-pressed]="selectedPhaseId() === s.id"
                      (click)="selectPhase(s.id, $event)" (keydown.enter)="selectPhase(s.id, $event)" (keydown.space)="selectPhase(s.id, $event)"
                      (pointermove)="hover($event, s)" />
                @if (s.kind === 'arc') {
                  <text class="curved" [class.dim]="dimmed(s)"><textPath [attr.href]="'#' + uidp + s.guide" startOffset="50%">{{ s.label }} {{ score(s.id) }}</textPath></text>
                } @else {
                  <text class="ptxt" [class.dim]="dimmed(s)" [attr.x]="s.tx" [attr.y]="s.ty">{{ s.label }}</text>
                  <text class="pscore" [class.dim]="dimmed(s)" [attr.x]="s.tx" [attr.y]="(s.ty ?? 0) + 12">{{ score(s.id) }}</text>
                }
              }

              @for (c of centers; track c.id) {
                <g class="center" [class.sel]="selectedCycleId() === c.id && !selectedPhaseId()" [style.--c]="cycleColor(c.id)"
                   tabindex="0" role="button" [attr.aria-label]="(cycle(c.id)?.name || c.name) + ' ' + (cycle(c.id)?.coverage_pct ?? '') + '%'"
                   (click)="selectCycle(c.id)" (keydown.enter)="selectCycle(c.id)" (keydown.space)="$event.preventDefault(); selectCycle(c.id)">
                  <circle [attr.cx]="c.cx" cy="150" r="54" class="c-disc" />
                  <circle [attr.cx]="c.cx" cy="150" r="54" class="c-ring" pathLength="1" />
                  <text [attr.x]="c.cx" y="132" class="c-code" text-anchor="middle">{{ cycle(c.id)?.cycle_code || c.code }}</text>
                  <text [attr.x]="c.cx" y="148" class="c-title" text-anchor="middle">{{ cycle(c.id)?.name || c.name }}</text>
                  <text [attr.x]="c.cx" y="172" class="c-pct" text-anchor="middle">{{ cycle(c.id)?.coverage_pct }}%</text>
                </g>
              }
            </svg>
          </div>

          <div class="legend">
            @for (c of centers; track c.id) {
              <button type="button" class="lg" [class.on]="selectedCycleId() === c.id" (click)="selectCycle(c.id)">
                <i class="cq-dot" [style.background]="cycleColor(c.id)"></i>{{ c.code }}: {{ c.name }} <span class="cq-muted">({{ c.range }})</span>
              </button>
            }
            <span class="hint">Click any phase or cycle to view details</span>
          </div>
        </div>

        @if (selectedPhase(); as p) {
          <aside class="detail" [style.--c]="cycleColor($any(p.cycle_id))" aria-live="polite">
            <header class="d-head">
              <div>
                <span class="d-tag">{{ p.cycle_name }} · Phase {{ p.order }}</span>
                <h4 class="d-title">{{ p.name }}</h4>
                <p class="d-desc">{{ p.description }}</p>
              </div>
              <button type="button" class="cq-btn is-icon cq-anim-host" (click)="clearSelection()" aria-label="Close phase details"><cq-icon name="close" [size]="14" /></button>
            </header>

            <div class="stats">
              <div class="stat"><span class="cq-label">Score</span><span class="v" [style.color]="'var(--c)'">{{ p.coverage_pct }}%</span></div>
              <div class="stat"><span class="cq-label">Passed</span><span class="v good">{{ p.yes }}</span></div>
              <div class="stat"><span class="cq-label">Open gaps</span><span class="v bad">{{ p.no }}</span></div>
              <div class="stat"><span class="cq-label">Total</span><span class="v">{{ p.total }}</span></div>
            </div>
            <div class="split" aria-hidden="true">
              <i class="pass" [style.width.%]="p.total ? (p.yes / p.total) * 100 : 0"></i><i class="cq-hatch rest"></i>
            </div>

            @if (p.controls?.length) {
              <div class="g-head">
                <span class="g-title">Actionable open gaps ({{ p.controls?.length || 0 }})</span>
                <span class="cq-muted g-sub">Remediation actions in operational voice</span>
              </div>
              <div class="gaps">
                @for (ctrl of p.controls; track $index) {
                  <div class="gap" [style.--i]="$index">
                    <span class="g-meta">{{ ctrl.domain }} · {{ ctrl.tech }}</span>
                    <p class="g-voice">{{ ctrl.operational_voice }}</p>
                    <div class="g-pills">
                      <span class="cq-chip">{{ ctrl.skill }} Resource</span>
                      <span class="cq-chip">{{ ctrl.mandays }} man-days effort</span>
                    </div>
                  </div>
                }
              </div>
            } @else {
              <div class="empty">
                <span class="e-badge"><cq-icon name="check" [size]="14" /> 0 GAPS</span>
                <p class="e-title">All Controls Passed</p>
                <p class="cq-muted">No open security gaps detected for this phase in the selected scope.</p>
              </div>
            }
          </aside>
        }
      </div>
    </div>

    @if (tip(); as t) {
      <div class="cq-tooltip" [style.left.px]="t.x" [style.top.px]="t.y"><strong>{{ t.title }}</strong>{{ t.text }}</div>
    }
  `,
  styles: [`
    :host { display: block; }
    .ukc { display: flex; flex-direction: column; gap: var(--cq-s3); }
    .toolbar { display: flex; align-items: center; gap: var(--cq-s3); flex-wrap: wrap; }
    .spacer { flex: 1; }
    .badge { display: inline-flex; align-items: center; gap: 8px; font: var(--cq-text-label); letter-spacing: .06em; text-transform: uppercase; color: var(--cq-text-3); }
    .live { position: relative; width: 7px; height: 7px; border-radius: 50%; background: var(--cq-good); }
    .live::after { content: ""; position: absolute; inset: 0; border-radius: 50%; background: var(--cq-good); animation: cq-ping 1.8s var(--cq-ease) infinite; }
    .scope { display: inline-flex; align-items: center; gap: 8px; }
    .sel-wrap { position: relative; display: inline-flex; align-items: center; }
    .sel-wrap cq-icon { position: absolute; right: 10px; pointer-events: none; color: var(--cq-text-3); }
    select {
      appearance: none; -webkit-appearance: none; height: 32px; padding: 0 32px 0 12px; border-radius: var(--cq-r-pill);
      background: var(--cq-surface-2); border: 1px solid var(--cq-border); color: var(--cq-text); font: var(--cq-text-small); cursor: pointer;
      transition: border-color var(--cq-d-fast) var(--cq-ease);
    }
    select:hover { border-color: var(--cq-border-strong); }
    select:focus-visible { outline: 2px solid var(--cq-accent); outline-offset: 2px; }
    select option { background: var(--cq-surface-solid); color: var(--cq-text); }

    .body { display: grid; grid-template-columns: minmax(0, 1fr); gap: var(--cq-s4); }
    @container w2 (min-width: 1180px) { .body.has-detail { grid-template-columns: minmax(0, 1.7fr) minmax(340px, 1fr); align-items: start; } }

    .diagram { min-width: 0; padding: var(--cq-s3); border-radius: var(--cq-r-inner); background: var(--cq-surface-2); border: 1px solid var(--cq-border); }
    .canvas { overflow-x: auto; overscroll-behavior-x: contain; }
    .svg { display: block; width: 100%; min-width: 760px; height: auto; }
    @container w2 (min-width: 800px) { .svg { min-width: 0; } }

    .ambient { opacity: .05; }
    .seg {
      stroke: var(--cq-surface-solid); stroke-width: 2.5; cursor: pointer; outline: none;
      transition: fill var(--cq-d-base) var(--cq-ease), stroke var(--cq-d-fast) var(--cq-ease), filter var(--cq-d-fast) var(--cq-ease);
      animation: cq-fade 500ms var(--cq-ease) both; animation-delay: calc(var(--i) * 35ms);
    }
    .seg:not(.arc) { stroke-width: 2; }
    .seg:hover, .seg:focus-visible { stroke: var(--cq-text); stroke-width: 3; filter: brightness(1.12); }
    .seg.sel { stroke: var(--cq-text); stroke-width: 3; }
    .curved, .ptxt, .pscore { fill: var(--cq-text); pointer-events: none; user-select: none; transition: fill var(--cq-d-base) var(--cq-ease); }
    .curved { font: 700 10px var(--cq-font-sans); dominant-baseline: central; text-anchor: middle; }
    .ptxt { font: 700 10.5px var(--cq-font-sans); text-anchor: middle; dominant-baseline: middle; }
    .pscore { font: 600 9.5px var(--cq-font-mono); text-anchor: middle; dominant-baseline: middle; opacity: .85; font-variant-numeric: tabular-nums; }
    .dim { fill: var(--cq-text-3) !important; }
    path.seg.dim { fill: var(--cq-surface-3) !important; }

    .center { cursor: pointer; outline: none; transform-box: fill-box; transform-origin: center; transition: transform var(--cq-d-base) var(--cq-ease-spring); }
    .center:hover, .center:focus-visible { transform: scale(1.05); }
    .c-disc { fill: color-mix(in srgb, var(--c) 14%, var(--cq-surface-solid)); stroke: var(--c); stroke-width: 2; filter: drop-shadow(0 0 10px color-mix(in srgb, var(--c) 45%, transparent)); }
    .c-ring { fill: none; stroke: var(--c); stroke-width: 4; stroke-dasharray: 1; stroke-dashoffset: 1; opacity: 0; transition: opacity var(--cq-d-base) var(--cq-ease); }
    .center.sel .c-ring, .center:focus-visible .c-ring { opacity: 1; stroke-dashoffset: 0; transition: stroke-dashoffset var(--cq-d-draw) var(--cq-ease), opacity var(--cq-d-fast) var(--cq-ease); }
    .c-code { font: 700 11px var(--cq-font-mono); letter-spacing: .08em; text-transform: uppercase; fill: var(--c); pointer-events: none; }
    .c-title { font: 700 11px var(--cq-font-sans); fill: var(--cq-text); pointer-events: none; }
    .c-pct { font: 700 17px var(--cq-font-sans); fill: var(--cq-text); pointer-events: none; font-variant-numeric: tabular-nums; }

    .legend { display: flex; flex-wrap: wrap; align-items: center; gap: 6px 14px; margin-top: var(--cq-s3); padding-top: var(--cq-s3); border-top: 1px solid var(--cq-border); }
    .lg { display: inline-flex; align-items: center; gap: 7px; padding: 4px 8px; border-radius: var(--cq-r-pill); border: 1px solid transparent; background: none; cursor: pointer; font: var(--cq-text-small); color: var(--cq-text-2); }
    .lg:hover { color: var(--cq-text); background: var(--cq-surface-2); }
    .lg.on { border-color: var(--cq-border-strong); color: var(--cq-text); background: var(--cq-surface-3); }
    .lg:focus-visible { outline: 2px solid var(--cq-accent); outline-offset: 2px; }
    .hint { margin-left: auto; font: var(--cq-text-data); color: var(--cq-text-3); font-style: italic; }

    .detail {
      display: flex; flex-direction: column; gap: var(--cq-s3); min-width: 0;
      padding: var(--cq-s4); border-radius: var(--cq-r-inner);
      background: var(--cq-surface-2); border: 1px solid var(--cq-border-strong);
      box-shadow: inset 3px 0 0 var(--c);
      animation: cq-rise 350ms var(--cq-ease) both;
    }
    .d-head { display: flex; justify-content: space-between; align-items: flex-start; gap: var(--cq-s3); }
    .d-tag { font: var(--cq-text-label); letter-spacing: .06em; text-transform: uppercase; color: var(--c); }
    .d-title { margin: 4px 0 2px; font: var(--cq-text-h1); font-size: 18px; color: var(--cq-text); }
    .d-desc { margin: 0; font: var(--cq-text-small); color: var(--cq-text-2); }
    .stats { display: grid; grid-template-columns: repeat(2, 1fr); gap: 8px; }
    @container w2 (min-width: 480px) { .stats { grid-template-columns: repeat(4, 1fr); } }
    .stat { display: flex; flex-direction: column; gap: 4px; padding: 10px 12px; border-radius: var(--cq-r-chip); background: var(--cq-surface-2); border: 1px solid var(--cq-border); }
    .stat .v { font: var(--cq-text-metric-sm); font-variant-numeric: tabular-nums; color: var(--cq-text); }
    .stat .v.good { color: var(--cq-good); }
    .stat .v.bad { color: var(--cq-critical); }
    .split { display: flex; height: 6px; border-radius: var(--cq-r-pill); overflow: hidden; background: var(--cq-surface-3); }
    .split .pass { background: var(--cq-good); transform-origin: left; animation: grow var(--cq-d-draw) var(--cq-ease) both; }
    .split .rest { flex: 1; }
    @keyframes grow { from { transform: scaleX(0); } }
    .g-head { display: flex; flex-wrap: wrap; justify-content: space-between; align-items: baseline; gap: 4px 10px; padding-bottom: 6px; border-bottom: 1px solid var(--cq-border); }
    .g-title { font: var(--cq-text-title); color: var(--cq-text); }
    .g-sub { font: var(--cq-text-small); }
    .gaps { display: flex; flex-direction: column; gap: 8px; max-height: 420px; overflow-y: auto; padding-right: 4px; }
    .gap {
      padding: 10px 12px; border-radius: var(--cq-r-chip); background: var(--cq-surface-2); border: 1px solid var(--cq-border);
      box-shadow: inset 2px 0 0 var(--cq-critical);
      animation: cq-rise 400ms var(--cq-ease) both; animation-delay: calc(min(var(--i), 10) * 30ms);
      transition: border-color var(--cq-d-fast) var(--cq-ease);
    }
    .gap:hover { border-color: var(--cq-border-strong); }
    .g-meta { font: var(--cq-text-label); letter-spacing: .04em; color: var(--cq-text-3); }
    .g-voice { margin: 6px 0 8px; font: var(--cq-text-body); color: var(--cq-text); }
    .g-pills { display: flex; flex-wrap: wrap; gap: 6px; }
    .empty { display: flex; flex-direction: column; align-items: center; gap: 6px; padding: var(--cq-s5) var(--cq-s3); text-align: center; font: var(--cq-text-small); }
    .e-badge { display: inline-flex; align-items: center; gap: 6px; padding: 4px 10px; border-radius: var(--cq-r-pill); background: var(--cq-good-soft); color: var(--cq-good); font: var(--cq-text-label); letter-spacing: .06em; }
    .e-title { margin: 0; font: var(--cq-text-title); color: var(--cq-text); }
    .empty p { margin: 0; }
    @media (prefers-reduced-motion: reduce) { .live::after, .seg, .detail, .gap, .split .pass { animation: none; } }
  `],
})
export class W2UnifiedKillChainComponent {
  protected readonly uidp = `ukc${++uid}-`;
  protected readonly shapes = SHAPES;
  protected readonly arcs = SHAPES.filter(s => s.kind === 'arc');
  protected readonly centers = CENTERS;

  protected readonly selectedDomain = signal('All Domains');
  protected availableDomains: string[] = [];
  protected overall: UKCOverall = { total: 2794, yes: 1625, no: 1169, coverage_pct: 58.2, risk_pct: 41.8 };
  protected cycles: UKCCycle[] = [];
  protected phases: UKCPhase[] = [];

  protected readonly selectedCycleId = signal<string | null>(null);
  protected readonly selectedPhaseId = signal<string | null>(null);
  protected readonly selectedPhase = computed(() => {
    const id = this.selectedPhaseId();
    return id ? this.phases.find(p => p.id === id) ?? null : null;
  });
  protected readonly tip = signal<Tip | null>(null);

  constructor() { this.fetchData(); }

  /** Legacy re-requested the endpoint with ?domain=…; the bundled mock returns the same payload. */
  protected fetchData(): void {
    const res = endpoint<any>('unified-kill-chain');
    if (res && res.overall) {
      this.overall = res.overall;
      this.cycles = res.cycles || [];
      this.phases = res.phases || [];
      if (res.filters && res.filters.available_domains) this.availableDomains = res.filters.available_domains;
    }
  }

  protected onDomainChange(value: string): void {
    this.selectedDomain.set(value);
    this.clearSelection();
    this.fetchData();
  }

  protected cycle(id: string): UKCCycle | undefined { return this.cycles.find(c => c.id === id); }
  protected phase(id: string): UKCPhase | undefined { return this.phases.find(p => p.id === id); }
  protected cycleColor(id: CycleKey): string { return CYCLE_TOKEN[id] ?? 'var(--cq-accent)'; }

  protected score(phaseId: string): string {
    const p = this.phase(phaseId);
    if (!p || p.total === 0) return '0%';
    return `${p.coverage_pct}%`;
  }

  protected dimmed(s: Shape): boolean {
    const sel = this.selectedPhaseId();
    if (sel) return sel !== s.id;
    const cyc = this.selectedCycleId();
    if (cyc) return this.phase(s.id)?.cycle_id !== cyc;
    return false;
  }

  protected fill(s: Shape): string {
    if (this.dimmed(s)) return 'var(--cq-surface-3)';
    const mix = this.selectedPhaseId() === s.id ? 78 : SHADE_MIX[s.shade];
    return `color-mix(in srgb, ${CYCLE_TOKEN[s.cycle]} ${mix}%, var(--cq-surface-solid))`;
  }

  protected hover(e: PointerEvent, s: Shape): void {
    const p = this.phase(s.id);
    this.tip.set({
      x: e.clientX, y: e.clientY,
      title: p ? `${p.order}. ${p.name}` : s.label,
      text: p ? `${this.score(s.id)} · ${p.yes}/${p.total} passed · ${p.no} gaps` : this.score(s.id),
    });
  }

  protected selectPhase(phaseId: string, event?: Event): void {
    if (event) { event.stopPropagation(); event.preventDefault(); }
    this.tip.set(null);
    if (this.selectedPhaseId() === phaseId) {
      this.selectedPhaseId.set(null);
    } else {
      this.selectedPhaseId.set(phaseId);
      const p = this.phase(phaseId);
      if (p) this.selectedCycleId.set(p.cycle_id);
    }
  }

  protected selectCycle(cycleId: string): void {
    if (this.selectedCycleId() === cycleId && !this.selectedPhaseId()) {
      this.selectedCycleId.set(null);
    } else {
      this.selectedCycleId.set(cycleId);
      this.selectedPhaseId.set(null);
    }
  }

  protected clearSelection(): void {
    this.selectedCycleId.set(null);
    this.selectedPhaseId.set(null);
  }
}
