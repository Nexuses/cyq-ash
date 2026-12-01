import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { CountUpDirective } from '../../../ui/interaction.directives';
import { endpoint } from '../../dash2.model';

interface QuotientMetric {
  name: string;
  label: string;
  score: number;
  controls: number;
  passed: number;
  color: string;
}
interface Axis { label: string; x: number; y: number; dotX: number; dotY: number; labelX: number; labelY: number; anchor: string }
interface Tip { x: number; y: number; m: QuotientMetric }

/** Legacy PALETTE (8 series colours) mapped onto theme tokens, same order. */
const PALETTE = [
  'var(--cq-accent-2)', 'var(--cq-good)', 'var(--cq-accent)', 'var(--cq-medium)',
  'var(--cq-accent-3)', 'var(--cq-low)', 'var(--cq-accent-strong)', 'var(--cq-high)',
];

/**
 * CyQ quotient tag distribution (legacy: cyq-quotient-tag-distribution.component.ts).
 * Reads /executive-dashboard/cyq-quotient-posture rows; same radar geometry (R=115, rings at
 * 33/66/100%, min dot radius 12) and the same per-quotient score / passed / total panel.
 */
@Component({
  selector: 'cq-w2-quotient-tag-distribution',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CountUpDirective],
  template: `
    @if (quotientMetrics.length) {
      <div class="layout">
        <div class="radar-shell">
          @if (axes.length >= 3) {
            <svg viewBox="0 0 340 340" class="radar" role="img" [attr.aria-label]="'Radar of ' + axes.length + ' quotients'" (pointerleave)="clear()">
              <polygon class="ring" [attr.points]="ringOuter" />
              <polygon class="ring" [attr.points]="ringInner" />
              <polygon class="ring" [attr.points]="ringCore" />
              <text class="ring-lbl" x="174" [attr.y]="170 - 115 * 0.33 + 3">33</text>
              <text class="ring-lbl" x="174" [attr.y]="170 - 115 * 0.66 + 3">66</text>
              <text class="ring-lbl" x="174" [attr.y]="170 - 115 + 3">100</text>
              @for (a of axes; track a.label; let i = $index) {
                <line class="spoke" [class.hot]="active() === i" x1="170" y1="170" [attr.x2]="a.x" [attr.y2]="a.y" />
              }
              <g class="shape-g">
                <polygon class="shape" [attr.points]="points" />
              </g>
              @for (a of axes; track a.label; let i = $index) {
                <g class="axis" [class.hot]="active() === i" [class.dim]="active() !== null && active() !== i"
                   (pointermove)="hover($event, i)" (click)="toggle(i)">
                  <circle class="hit" [attr.cx]="a.dotX" [attr.cy]="a.dotY" r="14" />
                  <circle class="dot" [attr.cx]="a.dotX" [attr.cy]="a.dotY" r="5.5" [style.fill]="quotientMetrics[i].color" [style.--i]="i" />
                  <text class="lbl" [attr.x]="a.labelX" [attr.y]="a.labelY" [attr.text-anchor]="a.anchor">{{ a.label }}</text>
                </g>
              }
            </svg>
          } @else {
            <div class="empty">Insufficient capability dimensions recorded in database</div>
          }
        </div>

        <div class="panel" role="list">
          @for (m of quotientMetrics; track m.name; let i = $index) {
            <button type="button" class="mp" role="listitem" [style.--c]="m.color" [style.--i]="i"
                    [class.hot]="active() === i" [class.dim]="active() !== null && active() !== i"
                    [attr.aria-pressed]="pinned() === i"
                    (pointerenter)="active.set(i)" (pointerleave)="active.set(pinned())"
                    (focus)="active.set(i)" (blur)="active.set(pinned())" (click)="toggle(i)">
              <span class="mp-head"><i class="cq-dot" [style.background]="m.color"></i><span class="mp-title">{{ m.label }}</span></span>
              <span class="mp-row">
                <span class="mp-score"><span [cqCountUp]="m.score"></span>%</span>
                <span class="mp-count cq-data">{{ m.passed }}/{{ m.controls }} controls</span>
              </span>
              <span class="mp-bar"><i [style.width.%]="m.score"></i></span>
            </button>
          }
        </div>
      </div>
    } @else {
      <div class="empty">No quotient data available</div>
    }

    @if (tip(); as t) {
      <div class="cq-tooltip" [style.left.px]="t.x" [style.top.px]="t.y">
        <strong>{{ t.m.label }}</strong>{{ t.m.score }}% · {{ t.m.passed }}/{{ t.m.controls }} controls
      </div>
    }
  `,
  styles: [`
    :host { display: block; }
    .layout { display: grid; grid-template-columns: 1fr; gap: var(--cq-s4); align-items: center; }
    @container w2 (min-width: 560px) { .layout { grid-template-columns: minmax(260px, 1.2fr) minmax(220px, 1fr); } }

    .radar-shell {
      display: grid; place-items: center; padding: var(--cq-s3);
      border-radius: var(--cq-r-inner); background: var(--cq-surface-2); border: 1px solid var(--cq-border);
      min-height: 260px;
    }
    .radar { width: min(100%, 380px); overflow: visible; }
    .ring { fill: none; stroke: var(--cq-border-strong); stroke-width: 1; stroke-dasharray: 3 4; }
    .ring:first-of-type { stroke-dasharray: none; }
    .ring-lbl { font: 500 8.5px var(--cq-font-mono); fill: var(--cq-text-3); }
    .spoke { stroke: var(--cq-border); stroke-width: 1.5; transition: stroke var(--cq-d-fast) var(--cq-ease); }
    .spoke.hot { stroke: var(--cq-accent); }
    .shape-g { transform-origin: 170px 170px; animation: radar-in var(--cq-d-draw) var(--cq-ease) both; }
    .shape {
      fill: var(--cq-accent-soft); stroke: var(--cq-accent); stroke-width: 2.5; stroke-linejoin: round;
      filter: drop-shadow(0 0 8px var(--cq-accent-soft));
    }
    @keyframes radar-in { from { transform: scale(0); opacity: 0; } }
    .axis { cursor: pointer; transition: opacity var(--cq-d-fast) var(--cq-ease); }
    .axis.dim { opacity: .45; }
    .hit { fill: transparent; }
    .dot {
      stroke: var(--cq-surface-solid); stroke-width: 2;
      transform-box: fill-box; transform-origin: center;
      animation: pop 500ms var(--cq-ease-spring) both; animation-delay: calc(700ms + var(--i) * 70ms);
      transition: transform var(--cq-d-base) var(--cq-ease-spring);
    }
    .axis.hot .dot { transform: scale(1.45); }
    @keyframes pop { from { transform: scale(0); } }
    .lbl { font: 600 11.5px var(--cq-font-sans); fill: var(--cq-text-2); }
    .axis.hot .lbl { fill: var(--cq-text); }

    .panel { display: grid; gap: 8px; }
    .mp {
      display: grid; gap: 6px; text-align: left; width: 100%;
      padding: 10px 12px; border-radius: var(--cq-r-inner); cursor: pointer;
      background: var(--cq-surface-2); border: 1px solid var(--cq-border); color: var(--cq-text);
      animation: cq-rise 500ms var(--cq-ease) both; animation-delay: calc(var(--i) * 50ms);
      transition: border-color var(--cq-d-fast) var(--cq-ease), background-color var(--cq-d-fast) var(--cq-ease), opacity var(--cq-d-base) var(--cq-ease), transform var(--cq-d-base) var(--cq-ease);
    }
    .mp.hot { border-color: var(--c); background: var(--cq-surface-3); transform: translateX(2px); }
    .mp.dim { opacity: .55; }
    .mp:focus-visible { outline: 2px solid var(--cq-accent); outline-offset: 2px; }
    .mp[aria-pressed="true"] { box-shadow: inset 3px 0 0 var(--c); }
    .mp-head { display: flex; align-items: center; gap: 8px; }
    .mp-title { font: var(--cq-text-title); }
    .mp-row { display: flex; justify-content: space-between; align-items: baseline; gap: 8px; }
    .mp-score { font: var(--cq-text-metric-sm); font-variant-numeric: tabular-nums; letter-spacing: -.01em; }
    .mp-bar { height: 6px; border-radius: var(--cq-r-pill); overflow: hidden; display: block; }
    .mp-bar { background-color: var(--cq-surface-3); }
    .mp-bar i { display: block; height: 100%; border-radius: inherit; background: var(--c); transform-origin: left; animation: grow var(--cq-d-draw) var(--cq-ease) both; animation-delay: calc(200ms + var(--i) * 60ms); }
    @keyframes grow { from { transform: scaleX(0); } }

    /* Side by side: tighter quotient rows so the list stays within the radar's height. */
    @container w2 (min-width: 560px) {
      .panel { gap: 6px; }
      .mp { padding: 7px 10px; gap: 4px; }
      .mp-score { font-size: 20px; }
      .radar-shell { padding: var(--cq-s2); min-height: 0; }
    }
    .empty { color: var(--cq-text-3); font: var(--cq-text-small); text-align: center; padding: var(--cq-s6); }
    @media (prefers-reduced-motion: reduce) { .shape-g, .dot, .mp, .mp-bar i { animation: none; } }
  `],
})
export class W2QuotientTagDistributionComponent {
  protected quotientMetrics: QuotientMetric[] = [];
  protected axes: Axis[] = [];
  protected points = '';
  protected ringOuter = '';
  protected ringInner = '';
  protected ringCore = '';

  protected readonly active = signal<number | null>(null);
  protected readonly pinned = signal<number | null>(null);
  protected readonly tip = signal<Tip | null>(null);

  constructor() {
    const res = endpoint<any>('cyq-quotient-posture');
    const rows = (res && Array.isArray(res.rows)) ? res.rows : [];
    this.quotientMetrics = rows.map((r: any, idx: number) => ({
      name: r.label,
      label: r.label,
      score: typeof r.value === 'number' ? r.value : 0,
      controls: typeof r.total === 'number' ? r.total : 0,
      passed: typeof r.passed === 'number' ? r.passed : 0,
      color: PALETTE[idx % PALETTE.length],
    }));
    this.updateRadarGeometry();
  }

  protected hover(e: PointerEvent, i: number): void {
    this.active.set(i);
    this.tip.set({ x: e.clientX, y: e.clientY, m: this.quotientMetrics[i] });
  }
  protected clear(): void { this.tip.set(null); this.active.set(this.pinned()); }
  protected toggle(i: number): void {
    const next = this.pinned() === i ? null : i;
    this.pinned.set(next);
    this.active.set(next ?? i);
  }

  /** Ported unchanged from the legacy widget . */
  private updateRadarGeometry(): void {
    const N = this.quotientMetrics.length;
    if (N < 3) { this.axes = []; this.points = ''; this.ringOuter = ''; this.ringInner = ''; this.ringCore = ''; return; }
    const cx = 170, cy = 170, R = 115;
    this.ringOuter = this.computeRingPolygon(1.0, cx, cy, R, N);
    this.ringInner = this.computeRingPolygon(0.66, cx, cy, R, N);
    this.ringCore = this.computeRingPolygon(0.33, cx, cy, R, N);
    this.axes = this.quotientMetrics.map((m, i) => {
      const angle = (i * 2 * Math.PI / N) - Math.PI / 2;
      const x = Number((cx + R * Math.cos(angle)).toFixed(1));
      const y = Number((cy + R * Math.sin(angle)).toFixed(1));
      const r = Math.max(12, (m.score / 100) * R);
      const dotX = Number((cx + r * Math.cos(angle)).toFixed(1));
      const dotY = Number((cy + r * Math.sin(angle)).toFixed(1));
      const labelDist = R + 22;
      const labelX = Number((cx + labelDist * Math.cos(angle)).toFixed(1));
      const labelY = Number((cy + labelDist * Math.sin(angle) + 4).toFixed(1));
      const anchor = 'middle';
      return { label: m.label || m.name, x, y, dotX, dotY, labelX, labelY, anchor };
    });
    this.points = this.axes.map(a => `${a.dotX},${a.dotY}`).join(' ');
  }

  private computeRingPolygon(fraction: number, cx: number, cy: number, R: number, N: number): string {
    const pts: string[] = [];
    for (let i = 0; i < N; i++) {
      const angle = (i * 2 * Math.PI / N) - Math.PI / 2;
      pts.push(`${(cx + fraction * R * Math.cos(angle)).toFixed(1)},${(cy + fraction * R * Math.sin(angle)).toFixed(1)}`);
    }
    return pts.join(' ');
  }
}
