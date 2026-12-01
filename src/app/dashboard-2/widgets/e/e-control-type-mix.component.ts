import { ChangeDetectionStrategy, Component, ElementRef, computed, inject, signal } from '@angular/core';
import { CountUpDirective } from '../../../ui/interaction.directives';
import { CyqIconComponent } from '../../../ui/cyq-icon.component';
import { DecimalPipe } from '@angular/common';
import { endpoint } from '../../dash2.model';
import { E_BASE_STYLES, E_TIP_STYLES, E_TIP_TEMPLATE, EScope, EScopePickerComponent, ETipCtl, arcDash, arcOffset } from './e-shared';

interface DonutSlice { id: string; label: string; value: number; color: string; subtext: string; icon: string }

/** Legacy slice colours (#2f62ff / #f4a11a / #a9b5ca) mapped to theme tokens by slice id. */
const SLICE_TONE: Record<string, string> = {
  technology: 'var(--cq-accent)',
  process: 'var(--cq-accent-2)',
  policy: 'var(--cq-text-3)',
};

/** Legacy: cyq-control-type-mix. Donut of Technology / Process / Policy controls, click a slice or card to focus it. */
@Component({
  selector: 'e-control-type-mix',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [EScopePickerComponent, CountUpDirective, CyqIconComponent, DecimalPipe],
  template: `
    <div class="root" (pointerleave)="tips.hide()">
      <div class="toolbar">
        <span class="total">Total scope <b class="num">{{ total() | number }}</b> controls</span>
        <span class="sp"></span>
        <e-scope-picker [domain]="selectedDomain()" [tech]="selectedTech()" (scopeChanged)="onScopeChanged($event)" />
      </div>

      <div class="content">
        <div class="chart">
          <svg viewBox="0 0 220 220" class="donut" role="img" [attr.aria-label]="'Control type mix: ' + total() + ' controls'">
            <circle cx="110" cy="110" r="84" class="track" />
            @for (s of slices(); track s.id; let i = $index) {
              <circle cx="110" cy="110" r="84" class="arc" tabindex="0" role="button"
                [class.on]="selected() === s.id" [class.dim]="selected() && selected() !== s.id"
                [attr.aria-label]="s.label + ' ' + s.value + ' controls, ' + percent(s.value) + '%'"
                [attr.stroke]="tone(s)" [attr.stroke-dasharray]="dash(s.value)" [attr.stroke-dashoffset]="offset(i)"
                [style.--i]="i"
                (click)="toggle(s.id)" (keydown.enter)="toggle(s.id)" (keydown.space)="toggle(s.id); $event.preventDefault()"
                (pointermove)="tip($event, s.label, s.value + ' controls · ' + percent(s.value) + '%')" />
            }
          </svg>
          <div class="core">
            @if (active(); as a) {
              <span class="cq-metric-sm num" [cqCountUp]="a.value"></span>
              <span class="cq-label">{{ a.label }}</span>
              <span class="pct num">{{ percent(a.value) }}% of total</span>
            } @else {
              <span class="cq-metric-sm num" [cqCountUp]="total()"></span>
              <span class="cq-label">Total controls</span>
              <span class="pct num">100%</span>
            }
          </div>
        </div>

        <div class="legend">
          @for (s of slices(); track s.id) {
            <button type="button" class="lg cq-anim-host" [class.on]="selected() === s.id" [style.--tone]="tone(s)"
                    [attr.aria-pressed]="selected() === s.id" (click)="toggle(s.id)">
              <span class="sw"></span>
              <span class="meta">
                <strong>{{ s.label }}</strong>
                <span class="desc">{{ s.subtext }}</span>
              </span>
              <span class="vals">
                <span class="v num">{{ s.value }}</span>
                <span class="p num">{{ percent(s.value) }}%</span>
              </span>
            </button>
          }
        </div>
      </div>

      @if (insight()) {
        <p class="insight cq-anim-host"><span class="ic" aria-hidden="true"><cq-icon name="sparkle" [size]="14" /></span><span [innerHTML]="insight()"></span></p>
      }
      ${E_TIP_TEMPLATE}
    </div>
  `,
  styles: [E_BASE_STYLES + E_TIP_STYLES + `
    .toolbar { display: flex; align-items: center; gap: var(--cq-s2); flex-wrap: wrap; }
    .sp { flex: 1; }
    .total { font: var(--cq-text-small); color: var(--cq-text-3); }
    .total b { color: var(--cq-text); font-weight: 700; }
    .content { display: grid; grid-template-columns: 1fr; gap: var(--cq-s4); align-items: center; }
    .chart { position: relative; width: min(220px, 100%); aspect-ratio: 1; margin: 0 auto; }
    .donut { width: 100%; height: 100%; transform: rotate(-90deg); overflow: visible; }
    .track { fill: none; stroke: var(--cq-surface-3); stroke-width: 22; }
    .arc {
      fill: none; stroke-width: 22; cursor: pointer; outline: none;
      transition: stroke-width var(--cq-d-base) var(--cq-ease-spring), opacity var(--cq-d-base) var(--cq-ease);
      animation: arc-in var(--cq-d-draw) var(--cq-ease) both; animation-delay: calc(var(--i) * 120ms);
    }
    @keyframes arc-in { from { opacity: 0; stroke-width: 0; } }
    .arc:hover, .arc.on, .arc:focus-visible { stroke-width: 30; }
    .arc.dim { opacity: .35; }
    .core { position: absolute; inset: 0; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 4px; pointer-events: none; text-align: center; }
    .core .cq-metric-sm { color: var(--cq-text); }
    .pct { font: var(--cq-text-data); color: var(--cq-text-3); text-transform: uppercase; }

    .legend { display: flex; flex-direction: column; gap: var(--cq-s2); min-width: 0; }
    .lg {
      display: grid; grid-template-columns: 4px 1fr auto; gap: var(--cq-s3); align-items: center; width: 100%;
      padding: 10px 12px; border-radius: var(--cq-r-inner); text-align: left; cursor: pointer;
      background: var(--cq-surface-2); border: 1px solid var(--cq-border); color: var(--cq-text);
      transition: background-color var(--cq-d-fast) var(--cq-ease), border-color var(--cq-d-fast) var(--cq-ease), transform var(--cq-d-base) var(--cq-ease-spring);
    }
    .lg:hover { background: var(--cq-surface-3); border-color: var(--cq-border-strong); }
    .lg.on { border-color: var(--tone); background: color-mix(in srgb, var(--tone) 12%, transparent); }
    .sw { align-self: stretch; border-radius: 4px; background: var(--tone); min-height: 28px; }
    .meta { display: flex; flex-direction: column; gap: 2px; min-width: 0; }
    .meta strong { font: var(--cq-text-small); font-weight: 700; }
    .desc { font: var(--cq-text-small); color: var(--cq-text-3); }
    .vals { display: flex; flex-direction: column; align-items: flex-end; gap: 2px; }
    .v { font: var(--cq-text-title); color: var(--cq-text); }
    .p { font: var(--cq-text-data); font-weight: 700; color: var(--tone); }
    .insight {
      display: flex; gap: var(--cq-s2); align-items: flex-start; margin: 0;
      padding: 10px 12px; border-radius: var(--cq-r-inner);
      background: var(--cq-accent-soft); color: var(--cq-text-2); font: var(--cq-text-small);
    }
    .insight :is(b, strong) { color: var(--cq-text); font-weight: 700; }
    .ic { flex: none; display: inline-grid; place-items: center; color: var(--cq-accent); margin-top: 1px; }

    @container w2 (min-width: 480px) {
      .content { grid-template-columns: minmax(170px, 220px) 1fr; }
    }
    @container w2 (min-width: 900px) {
      .content { grid-template-columns: 300px 1fr; gap: var(--cq-s8); }
      .chart { width: 300px; }
    }
  `],
})
export class EControlTypeMixComponent {
  private readonly el = inject(ElementRef<HTMLElement>);
  protected readonly tips = new ETipCtl();
  private readonly circumference = 2 * Math.PI * 84;

  protected readonly selectedDomain = signal('');
  protected readonly selectedTech = signal('');
  protected readonly slices = signal<DonutSlice[]>([]);
  protected readonly total = signal(0);
  protected readonly insight = signal('');
  protected readonly selected = signal<string | null>(null);
  protected readonly active = computed(() => this.slices().find(s => s.id === this.selected()) ?? null);

  constructor() { this.fetchData('', ''); }

  protected onScopeChanged(scope: EScope): void {
    this.selectedDomain.set(scope.domain);
    this.selectedTech.set(scope.tech);
    this.fetchData(scope.domain, scope.tech);
  }

  /** Legacy fetchData(): request was ?domain=&tech=; the bundled payload is a single response, no client-side filter. */
  private fetchData(_domain?: string, _tech?: string): void {
    const res = endpoint<any>('control-type-mix');
    if (res && Array.isArray(res.slices)) {
      const slices: DonutSlice[] = res.slices;
      this.slices.set(slices);
      this.total.set(res.total || slices.reduce((sum, s) => sum + s.value, 0));
      this.insight.set(res.insight || '');
    }
  }

  protected toggle(id: string): void { this.selected.update(v => (v === id ? null : id)); }
  protected tone(s: DonutSlice): string { return SLICE_TONE[s.id] ?? 'var(--cq-accent)'; }
  protected dash(v: number): string { return arcDash(v, this.total(), this.circumference); }
  protected offset(i: number): number { return arcOffset(this.slices().map(s => s.value), i, this.total(), this.circumference); }
  protected percent(v: number): number { return this.total() ? Math.round((v / this.total()) * 100) : 0; }
  protected tip(e: PointerEvent, title: string, text: string): void {
    this.tips.show(e, (this.el.nativeElement as HTMLElement).querySelector('.root') as HTMLElement, title, text);
  }
}
