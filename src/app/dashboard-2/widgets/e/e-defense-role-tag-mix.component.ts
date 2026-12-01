import { ChangeDetectionStrategy, Component, ElementRef, computed, inject, signal } from '@angular/core';
import { CountUpDirective } from '../../../ui/interaction.directives';
import { E_BASE_STYLES, E_TIP_STYLES, E_TIP_TEMPLATE, ETipCtl, arcDash, arcOffset } from './e-shared';

interface DonutSlice { label: string; value: number; tone: string }

/**
 * Legacy: cyq-defense-role-tag-mix. The legacy widget ships these slices as constants (no endpoint);
 * values unchanged, colours (#2f62ff / #16a34a / #38bdf8 / #f59e0b / #ef4444) mapped to tokens.
 */
const SLICES: DonutSlice[] = [
  { label: 'Preventive', value: 1840, tone: 'var(--cq-accent)' },
  { label: 'Detective', value: 764, tone: 'var(--cq-good)' },
  { label: 'Telemetry & Logging', value: 320, tone: 'var(--cq-accent-2)' },
  { label: 'Recovery & Restore', value: 142, tone: 'var(--cq-medium)' },
  { label: 'Responsive', value: 59, tone: 'var(--cq-critical)' },
];

@Component({
  selector: 'e-defense-role-tag-mix',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CountUpDirective],
  template: `
    <div class="root" (pointerleave)="tips.hide(); hover.set(null)">
      <div class="toolbar">
        <span class="cq-label">Control nature</span>
        <span class="sp"></span>
        <span class="total">Total controls <b class="num" [cqCountUp]="total"></b></span>
      </div>

      <div class="content">
        <div class="chart">
          <svg viewBox="0 0 200 200" class="donut" role="img" [attr.aria-label]="'Defense role mix, ' + total + ' controls'">
            <circle cx="100" cy="100" r="76" class="track" />
            @for (s of slices; track s.label; let i = $index) {
              <circle cx="100" cy="100" r="76" class="arc" [style.--i]="i"
                [class.on]="hover() === i" [class.dim]="hover() !== null && hover() !== i"
                [attr.stroke]="s.tone" [attr.stroke-dasharray]="dash(s.value)" [attr.stroke-dashoffset]="offset(i)"
                (pointerenter)="hover.set(i)" (pointermove)="tip($event, s)" />
            }
          </svg>
          <div class="core">
            @if (active(); as a) {
              <span class="cq-metric-sm num">{{ a.value.toLocaleString('en-US') }}</span>
              <span class="cl">{{ a.label }}</span>
              <span class="pct num">{{ percent(a.value) }}%</span>
            } @else {
              <span class="cq-metric-sm num" [cqCountUp]="total"></span>
              <span class="cl">controls</span>
            }
          </div>
        </div>

        <ul class="legend">
          @for (s of slices; track s.label; let i = $index) {
            <li class="lg" tabindex="0" [style.--tone]="s.tone" [class.on]="hover() === i"
                (pointerenter)="hover.set(i)" (focus)="hover.set(i)" (blur)="hover.set(null)">
              <span class="sw"></span>
              <span class="lbl">{{ s.label }}</span>
              <span class="val num"><b>{{ s.value.toLocaleString('en-US') }}</b> ({{ percent(s.value) }}%)</span>
              <span class="bar"><span [style.width.%]="percent(s.value)"></span></span>
            </li>
          }
        </ul>
      </div>
      ${E_TIP_TEMPLATE}
    </div>
  `,
  styles: [E_BASE_STYLES + E_TIP_STYLES + `
    .toolbar { display: flex; align-items: center; gap: var(--cq-s2); }
    .sp { flex: 1; }
    .total { font: var(--cq-text-small); color: var(--cq-text-3); }
    .total b { color: var(--cq-text); font-weight: 700; }
    .content { display: grid; grid-template-columns: 1fr; gap: var(--cq-s4); align-items: center; }
    .chart { position: relative; width: min(200px, 100%); aspect-ratio: 1; margin: 0 auto; }
    .donut { width: 100%; height: 100%; transform: rotate(-90deg); overflow: visible; }
    .track { fill: none; stroke: var(--cq-surface-3); stroke-width: 20; }
    .arc { fill: none; stroke-width: 20; transition: stroke-width var(--cq-d-base) var(--cq-ease-spring), opacity var(--cq-d-base) var(--cq-ease);
           animation: arc-in var(--cq-d-draw) var(--cq-ease) both; animation-delay: calc(var(--i) * 100ms); }
    @keyframes arc-in { from { opacity: 0; stroke-width: 0; } }
    .arc.on { stroke-width: 28; }
    .arc.dim { opacity: .3; }
    .core { position: absolute; inset: 0; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 3px; pointer-events: none; text-align: center; padding: 0 44px; }
    .core .cq-metric-sm { color: var(--cq-text); }
    .cl { font: var(--cq-text-label); letter-spacing: .06em; text-transform: uppercase; color: var(--cq-text-3); }
    .pct { font: var(--cq-text-data); color: var(--cq-text-2); }

    .legend { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; gap: 2px; min-width: 0; }
    .lg { display: grid; grid-template-columns: 10px 1fr auto; grid-template-areas: "sw lbl val" ". bar bar"; column-gap: 8px; row-gap: 4px; align-items: center;
          padding: 6px 8px; border-radius: var(--cq-r-chip); cursor: default; outline: none; transition: background-color var(--cq-d-fast) var(--cq-ease); }
    .lg:hover, .lg.on { background: var(--cq-surface-2); }
    .lg:focus-visible { outline: 2px solid var(--cq-accent); outline-offset: -2px; }
    .sw { grid-area: sw; width: 10px; height: 10px; border-radius: 3px; background: var(--tone); }
    .lbl { grid-area: lbl; font: var(--cq-text-small); color: var(--cq-text-2); min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
    .val { grid-area: val; font: var(--cq-text-data); color: var(--cq-text-3); white-space: nowrap; }
    .val b { color: var(--cq-text); font-weight: 700; }
    .bar { grid-area: bar; height: 4px; border-radius: var(--cq-r-pill); background: var(--cq-surface-3); overflow: hidden; }
    .bar span { display: block; height: 100%; border-radius: inherit; background: var(--tone); transform-origin: left; animation: grow 900ms var(--cq-ease) both; }
    @keyframes grow { from { transform: scaleX(0); } }

    @container w2 (min-width: 460px) { .content { grid-template-columns: minmax(160px, 200px) 1fr; } }
    @container w2 (min-width: 900px) { .content { grid-template-columns: 280px 1fr; gap: var(--cq-s8); } .chart { width: 280px; } }
  `],
})
export class EDefenseRoleTagMixComponent {
  private readonly el = inject(ElementRef<HTMLElement>);
  protected readonly tips = new ETipCtl();
  private readonly circumference = 2 * Math.PI * 76;

  protected readonly slices = SLICES;
  protected readonly total = SLICES.reduce((sum, s) => sum + s.value, 0);
  protected readonly hover = signal<number | null>(null);
  protected readonly active = computed(() => { const i = this.hover(); return i === null ? null : this.slices[i]; });

  protected dash(v: number): string { return arcDash(v, this.total, this.circumference); }
  protected offset(i: number): number { return arcOffset(this.slices.map(s => s.value), i, this.total, this.circumference); }
  protected percent(v: number): number { return Math.round((v / this.total) * 100); }
  protected tip(e: PointerEvent, s: DonutSlice): void {
    this.tips.show(e, (this.el.nativeElement as HTMLElement).querySelector('.root') as HTMLElement, s.label,
      `${s.value.toLocaleString('en-US')} controls · ${this.percent(s.value)}%`);
  }
}
