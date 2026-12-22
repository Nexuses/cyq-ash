import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { DecimalPipe } from '@angular/common';
import { CyqIconComponent } from '../../ui/cyq-icon.component';
import { CountUpDirective, SpotlightDirective } from '../../ui/interaction.directives';
import { DashboardDataService, SEVERITY_TONE, formatMoney } from '../../core/dashboard-data.service';
import { VizLineBarComponent, VizSegment } from '../../ui/viz/viz';
import { DashboardUiService } from '../../core/dashboard-ui.service';

export interface Tip { x: number; y: number; title: string; text: string }

/** Small mixin-like base for hover tooltips. */
abstract class Tippable {
  readonly tip = signal<Tip | null>(null);
  show(e: PointerEvent | MouseEvent, title: string, text: string): void { this.tip.set({ x: e.clientX, y: e.clientY, title, text }); }
  hide(): void { this.tip.set(null); }
}

const TIP = `
  @if (tip(); as t) {
    <div class="cq-tooltip" [style.left.px]="t.x" [style.top.px]="t.y"><strong>{{ t.title }}</strong>{{ t.text }}</div>
  }`;

/** Primary thin-line bar height — shared across org summary row-1 cards. */
export const ORG_SUMMARY_BAR_H = 52;

const BASE_STYLES = `
  :host { display: block; height: 100%; min-height: 0; }
  .cq-card { height: 100%; display: flex; flex-direction: column; box-sizing: border-box; }
  .value-row { display: flex; align-items: baseline; gap: 8px; flex-wrap: wrap; }
  .helper { font: var(--cq-text-small); color: var(--cq-text-2); margin-top: 4px; margin-bottom: 0; }
  .helper b { color: var(--cq-text); font-weight: 700; }
  .grow { flex: 1 1 auto; min-height: 8px; }
  .chart-block { flex: none; width: 100%; margin-top: auto; padding-top: var(--cq-s3); }
  .chart-block cq-viz-line-bar, .bar-cell cq-viz-line-bar { display: block; width: 100%; }
`;

/* ------------------------------------------------------------------ */
/* Open gaps — closed vs open strip (ref: Sapphire "Students")         */
/* ------------------------------------------------------------------ */
@Component({
  selector: 'cq-open-gaps-card',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CyqIconComponent, CountUpDirective, SpotlightDirective, DecimalPipe, VizLineBarComponent],
  template: `
    <article class="cq-card cq-anim-host" cqSpotlight>
      <header class="cq-card-head">
        <span class="cq-icon-chip"><cq-icon name="target" [size]="16" /></span>
        <h3 class="cq-card-title">Open gaps</h3>
        <span class="cq-spacer"></span>
        <button class="cq-btn" (click)="openAll()">View all</button>
      </header>

      <div class="value-row"><span class="cq-metric" [cqCountUp]="k().openGaps"></span></div>
      <p class="helper">of <b>{{ k().controls | number }}</b> controls in {{ data.scope() }}</p>
      <div class="grow" aria-hidden="true"></div>
      <div class="chart-block strip" (pointerleave)="hide()" (pointermove)="stripTip($event)">
        <cq-viz-line-bar [segments]="openGapSegs()" [height]="barH" ariaLabel="Open versus closed controls" />
      </div>
      <div class="legend">
        <span><b>{{ k().closedPct }}%</b> closed</span>
        <span><b>{{ 100 - k().closedPct }}%</b> open</span>
      </div>
    </article>
    ${TIP}
  `,
  styles: [BASE_STYLES + `
    .strip { width: 100%; cursor: default; }
    .legend { flex: none; display: flex; justify-content: space-between; margin-top: 8px; font: var(--cq-text-data); color: var(--cq-text-3); }
    .legend b { color: var(--cq-text); }
  `],
})
export class OpenGapsCardComponent extends Tippable {
  protected readonly data = inject(DashboardDataService);
  private readonly ui = inject(DashboardUiService);
  protected readonly k = this.data.kpis;
  protected readonly sev = this.data.severitySplit;
  protected readonly barH = ORG_SUMMARY_BAR_H;
  protected readonly openGapSegs = computed((): VizSegment[] => {
    const k = this.k();
    const segs: VizSegment[] = [{ key: 'closed', label: 'Closed', value: k.closed, tone: 'var(--cq-text-3)', tickKind: 'grey' }];
    for (const s of this.sev()) {
      if (s.value > 0) segs.push({ key: s.key, label: s.key, value: s.value, tone: s.tone, tickKind: 'solid' });
    }
    return segs;
  });

  stripTip(e: PointerEvent): void {
    const el = e.currentTarget as HTMLElement;
    const x = e.clientX - el.getBoundingClientRect().left;
    const ratio = x / Math.max(1, el.clientWidth);
    const k = this.k();
    const total = k.closed + this.sev().reduce((a, s) => a + s.value, 0) || 1;
  const closedEnd = k.closed / total;
  if (ratio <= closedEnd) this.show(e, 'Closed controls', `${k.closed.toLocaleString()} · ${k.closedPct}%`);
  else {
    let acc = closedEnd;
    for (const s of this.sev()) {
      acc += s.value / total;
      if (ratio <= acc) { this.show(e, `${s.key} open gaps`, `${s.value.toLocaleString()} gaps`); return; }
    }
  }
  }

  openAll(): void {
    this.ui.open({ eyebrow: 'Open gaps', title: `${this.k().openGaps.toLocaleString()} open gaps`, subtitle: `Highest severity first · ${this.data.scope()}`, gaps: this.data.gapsWhere(() => true, 80) });
  }
  openSeverity(sev: string): void {
    const gaps = this.data.gapsWhere(g => g.severity === sev, 80);
    this.ui.open({ eyebrow: 'Severity', title: `${sev} gaps`, subtitle: `${gaps.length} shown · ${this.data.scope()}`, gaps });
  }
}

/* ------------------------------------------------------------------ */
/* Critical gaps                                                       */
/* ------------------------------------------------------------------ */
@Component({
  selector: 'cq-critical-card',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CyqIconComponent, CountUpDirective, SpotlightDirective, VizLineBarComponent],
  template: `
    <article class="cq-card cq-anim-host is-interactive" cqSpotlight tabindex="0" (click)="open()" (keydown.enter)="open()">
      <header class="cq-card-head">
        <span class="cq-icon-chip crit"><cq-icon name="alert" [size]="16" /></span>
        <h3 class="cq-card-title">Critical gaps</h3>
        <span class="cq-spacer"></span>
        <span class="live"><span class="ping"></span>Live</span>
      </header>
      <div class="value-row">
        <span class="cq-metric" [cqCountUp]="k().critical"></span>
        <span class="cq-delta is-bad">{{ pct() }}% of open</span>
      </div>
      <p class="helper"><b>{{ critQuick() }}</b> are Quick Wins you can close this week</p>
      <div class="grow" aria-hidden="true"></div>
      <div class="chart-block">
        <cq-viz-line-bar [pct]="pct()" tone="var(--cq-critical)" [height]="barH" [ariaLabel]="pct() + '% of open gaps are critical'" />
      </div>
    </article>
  `,
  styles: [BASE_STYLES + `
    .crit { background: var(--cq-critical-soft); color: var(--cq-critical); }
    .live { display: inline-flex; align-items: center; gap: 6px; font: var(--cq-text-label); text-transform: uppercase; letter-spacing: .08em; color: var(--cq-critical); }
    .ping { position: relative; width: 7px; height: 7px; border-radius: 50%; background: var(--cq-critical); }
    .ping::after { content: ""; position: absolute; inset: 0; border-radius: 50%; background: var(--cq-critical); animation: cq-ping 1.6s var(--cq-ease) infinite; }
  `],
})
export class CriticalCardComponent {
  protected readonly data = inject(DashboardDataService);
  private readonly ui = inject(DashboardUiService);
  protected readonly k = this.data.kpis;
  protected readonly pct = computed(() => this.k().openGaps ? Math.round((this.k().critical / this.k().openGaps) * 100) : 0);
  protected readonly critQuick = computed(() => this.data.scopedGaps().filter(g => g.severity === 'Critical' && g.quadrant === 'qw').length);
  protected readonly barH = ORG_SUMMARY_BAR_H;

  open(): void {
    const gaps = this.data.gapsWhere(g => g.severity === 'Critical', 80);
    this.ui.open({ eyebrow: 'Severity', title: 'Critical gaps', subtitle: `${gaps.length} critical gaps · ${this.data.scope()}`, gaps });
  }
}

/* ------------------------------------------------------------------ */
/* Effort by skill tier                                                */
/* ------------------------------------------------------------------ */
@Component({
  selector: 'cq-effort-card',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CyqIconComponent, CountUpDirective, SpotlightDirective, VizLineBarComponent],
  template: `
    <article class="cq-card cq-anim-host" cqSpotlight>
      <header class="cq-card-head">
        <span class="cq-icon-chip"><cq-icon name="clock" [size]="16" /></span>
        <h3 class="cq-card-title">Effort to close</h3>
      </header>
      <div class="value-row">
        <span class="cq-metric" [cqCountUp]="k().manDays" [decimals]="1"></span>
        <span class="unit">man-days</span>
      </div>
      <p class="helper">across {{ k().openGaps.toLocaleString() }} gaps, by skill tier</p>
      <div class="grow" aria-hidden="true"></div>
      <div class="chart-block tiers">
        @for (s of data.skillSplit(); track s.level) {
          <button class="tier" (click)="open(s.level, s.label)" [attr.aria-label]="s.level + ' ' + s.gaps + ' gaps'">
            <span class="lvl">{{ s.level }}</span>
            <span class="bar-cell"><cq-viz-line-bar [pct]="s.pct" tone="var(--cq-accent)" [height]="barH" [ariaLabel]="s.level + ' ' + s.pct + ' percent'" /></span>
            <span class="pct">{{ s.pct }}%</span>
          </button>
        }
      </div>
    </article>
  `,
  styles: [BASE_STYLES + `
    .unit { font: var(--cq-text-small); color: var(--cq-text-3); }
    .tiers { display: grid; gap: 8px; width: 100%; }
    .tier { display: grid; grid-template-columns: 34px minmax(0, 1fr) 44px; align-items: center; gap: 10px; padding: 6px 4px; margin: 0; border: 0; background: transparent; border-radius: var(--cq-r-chip); cursor: pointer; }
    .tier:hover { background: var(--cq-surface-2); }
    .tier:focus-visible { outline: 2px solid var(--cq-accent); }
    .lvl { font: 700 13px/1 var(--cq-font-sans); letter-spacing: .06em; color: var(--cq-text); text-align: left; }
    .pct { font: 700 15px/1 var(--cq-font-mono); color: var(--cq-text); text-align: right; font-variant-numeric: tabular-nums; }
    .bar-cell { grid-column: 2; min-width: 0; display: block; }
  `],
})
export class EffortCardComponent {
  protected readonly data = inject(DashboardDataService);
  private readonly ui = inject(DashboardUiService);
  protected readonly k = this.data.kpis;
  protected readonly barH = ORG_SUMMARY_BAR_H;

  open(level: string, label: string): void {
    const gaps = this.data.gapsWhere(g => g.skill === level, 80);
    this.ui.open({ eyebrow: 'Skill tier', title: `${level} · ${label}`, subtitle: `Gaps that need ${label.toLowerCase()} engineers · ${this.data.scope()}`, gaps });
  }
}

/* ------------------------------------------------------------------ */
/* Budget: no capex vs needs capex (ref: watch AQI gradient bar)       */
/* ------------------------------------------------------------------ */
@Component({
  selector: 'cq-budget-card',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CyqIconComponent, SpotlightDirective, VizLineBarComponent],
  template: `
    <article class="cq-card cq-anim-host" cqSpotlight>
      <header class="cq-card-head">
        <span class="cq-icon-chip"><cq-icon name="coins" [size]="16" /></span>
        <h3 class="cq-card-title">Budget needed</h3>
      </header>
      <div class="value-row">
        <span class="cq-metric">{{ money(b().paid.capex) }}</span>
        <span class="unit">capex</span>
      </div>
      <p class="helper"><b>{{ b().freePct }}%</b> of gaps need no new spend</p>
      <div class="grow" aria-hidden="true"></div>
      <div class="chart-block meter" (pointerleave)="hide()" (click)="meterClick($event)" (pointermove)="meterTip($event)">
        <cq-viz-line-bar [segments]="budgetSegs()" [height]="barH" ariaLabel="Gaps by budget need" />
        <span class="marker" [style.left.%]="b().freePct"></span>
      </div>
      <div class="legend">
        <span><span class="cq-dot" style="background: var(--cq-good)"></span>{{ b().free.gaps }} in-house</span>
        <span>{{ b().paid.gaps }} need budget<span class="cq-dot" style="background: var(--cq-high); margin-left: 6px"></span></span>
      </div>
    </article>
    ${TIP}
  `,
  styles: [BASE_STYLES + `
    .unit { font: var(--cq-text-small); color: var(--cq-text-3); }
    .meter { position: relative; width: 100%; border-radius: 4px; overflow: visible; cursor: pointer; }
    .marker { position: absolute; top: -4px; bottom: -4px; width: 6px; margin-left: -3px; border-radius: 4px; background: var(--cq-surface-solid); box-shadow: 0 0 0 2px var(--cq-text); pointer-events: none; }
    .legend { flex: none; display: flex; justify-content: space-between; margin-top: 10px; font: var(--cq-text-data); color: var(--cq-text-2); }
    .legend span { display: inline-flex; align-items: center; gap: 6px; }
  `],
})
export class BudgetCardComponent extends Tippable {
  protected readonly data = inject(DashboardDataService);
  private readonly ui = inject(DashboardUiService);
  protected readonly b = this.data.budgetSplit;
  protected readonly money = formatMoney;
  protected readonly barH = ORG_SUMMARY_BAR_H;
  protected readonly budgetSegs = computed((): VizSegment[] => {
    const b = this.b();
    return [
      { key: 'free', label: 'In-house', value: b.free.gaps, tone: 'var(--cq-good)', tickKind: 'solid' },
      { key: 'paid', label: 'Needs budget', value: b.paid.gaps, tone: 'var(--cq-high)', tickKind: 'solid' },
    ];
  });

  meterTip(e: PointerEvent): void {
    const el = e.currentTarget as HTMLElement;
    const ratio = (e.clientX - el.getBoundingClientRect().left) / Math.max(1, el.clientWidth);
    const b = this.b();
    const total = b.free.gaps + b.paid.gaps || 1;
    const split = b.free.gaps / total;
    if (ratio <= split) this.show(e, 'Existing team, no capex', `${b.free.gaps} gaps · ${b.free.manDays} md`);
    else this.show(e, 'Needs capital budget', `${b.paid.gaps} gaps · ${this.money(b.paid.capex)}`);
  }
  meterClick(e: MouseEvent): void {
    const el = e.currentTarget as HTMLElement;
    const ratio = (e.clientX - el.getBoundingClientRect().left) / Math.max(1, el.clientWidth);
    const b = this.b();
    const total = b.free.gaps + b.paid.gaps || 1;
    this.open(ratio > b.free.gaps / total);
  }

  open(paid: boolean): void {
    const gaps = this.data.gapsWhere(g => paid ? g.capex > 0 : !g.capex, 80);
    this.ui.open({
      eyebrow: 'Budget', title: paid ? 'Needs capital budget' : 'Fix with the existing team',
      subtitle: paid ? 'New hardware, licences or redesign required.' : 'Configuration and process work. No capex.', gaps,
    });
  }
}

export { SEVERITY_TONE };
