import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { DecimalPipe } from '@angular/common';
import { CyqIconComponent } from '../../ui/cyq-icon.component';
import { CountUpDirective, SpotlightDirective } from '../../ui/interaction.directives';
import { DashboardDataService, SEVERITY_TONE, formatMoney } from '../../core/dashboard-data.service';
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

const BASE_STYLES = `
  :host { display: block; height: 100%; }
  .cq-card { height: 100%; display: flex; flex-direction: column; }
  .value-row { display: flex; align-items: baseline; gap: 8px; flex-wrap: wrap; }
  .helper { font: var(--cq-text-small); color: var(--cq-text-2); margin-top: 6px; }
  .helper b { color: var(--cq-text); font-weight: 700; }
  .grow { flex: 1; min-height: var(--cq-s4); }
`;

/* ------------------------------------------------------------------ */
/* Open gaps — closed vs open strip (ref: Sapphire "Students")         */
/* ------------------------------------------------------------------ */
@Component({
  selector: 'cq-open-gaps-card',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CyqIconComponent, CountUpDirective, SpotlightDirective, DecimalPipe],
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

      <div class="grow"></div>

      <div class="strip" (pointerleave)="hide()">
        <div class="seg closed cq-hatch" [style.flex]="k().closed"
             (pointermove)="show($event, 'Closed controls', k().closed.toLocaleString() + ' · ' + k().closedPct + '%')"></div>
        @for (s of sev(); track s.key) {
          <button class="seg bar" [style.flex]="s.value" [style.--tone]="s.tone" [attr.aria-label]="s.key + ' open gaps ' + s.value"
                  (pointermove)="show($event, s.key + ' open gaps', s.value.toLocaleString() + ' gaps')" (click)="openSeverity(s.key)"></button>
        }
      </div>
      <div class="legend">
        <span><b>{{ k().closedPct }}%</b> closed</span>
        <span><b>{{ 100 - k().closedPct }}%</b> open</span>
      </div>
    </article>
    ${TIP}
  `,
  styles: [BASE_STYLES + `
    .strip { display: flex; gap: 4px; height: clamp(64px, 9vw, 110px); align-items: stretch; }
    .seg { border-radius: var(--cq-r-inner); min-width: 6px; border: 0; padding: 0; transition: transform var(--cq-d-base) var(--cq-ease-spring), filter var(--cq-d-fast) var(--cq-ease); }
    .closed { border: 1px solid var(--cq-border); background-color: transparent; }
    .bar { background: var(--tone); cursor: pointer; transform-origin: bottom; animation: rise 900ms var(--cq-ease) both; box-shadow: 0 0 18px -4px var(--tone); }
    .bar:hover { transform: scaleY(1.06); filter: brightness(1.1); }
    .bar:focus-visible { outline: 2px solid var(--cq-text); outline-offset: 2px; }
    @keyframes rise { from { transform: scaleY(0); } }
    .legend { display: flex; justify-content: space-between; margin-top: 8px; font: var(--cq-text-data); color: var(--cq-text-3); }
    .legend b { color: var(--cq-text); }
  `],
})
export class OpenGapsCardComponent extends Tippable {
  protected readonly data = inject(DashboardDataService);
  private readonly ui = inject(DashboardUiService);
  protected readonly k = this.data.kpis;
  protected readonly sev = this.data.severitySplit;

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
  imports: [CyqIconComponent, CountUpDirective, SpotlightDirective],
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
      <div class="grow"></div>
      <div class="ticks" aria-hidden="true">
        @for (t of ticks(); track $index) { <span [class.on]="t" [style.--d]="$index"></span> }
      </div>
    </article>
  `,
  styles: [BASE_STYLES + `
    .crit { background: var(--cq-critical-soft); color: var(--cq-critical); }
    .live { display: inline-flex; align-items: center; gap: 6px; font: var(--cq-text-label); text-transform: uppercase; letter-spacing: .08em; color: var(--cq-critical); }
    .ping { position: relative; width: 7px; height: 7px; border-radius: 50%; background: var(--cq-critical); }
    .ping::after { content: ""; position: absolute; inset: 0; border-radius: 50%; background: var(--cq-critical); animation: cq-ping 1.6s var(--cq-ease) infinite; }
    .ticks { display: grid; grid-template-columns: repeat(25, 1fr); gap: 3px; }
    .ticks span { height: 22px; border-radius: 3px; background: var(--cq-surface-3); }
    .ticks span.on { background: var(--cq-critical); box-shadow: 0 0 10px -2px var(--cq-critical); animation: tick-in 500ms var(--cq-ease) both; animation-delay: calc(var(--d) * 30ms); }
    @keyframes tick-in { from { transform: scaleY(.2); opacity: 0; } }
  `],
})
export class CriticalCardComponent {
  protected readonly data = inject(DashboardDataService);
  private readonly ui = inject(DashboardUiService);
  protected readonly k = this.data.kpis;
  protected readonly pct = computed(() => this.k().openGaps ? Math.round((this.k().critical / this.k().openGaps) * 100) : 0);
  protected readonly critQuick = computed(() => this.data.scopedGaps().filter(g => g.severity === 'Critical' && g.quadrant === 'qw').length);
  /** 25 ticks = 4% of open gaps each. */
  protected readonly ticks = computed(() => Array.from({ length: 25 }, (_, i) => i < Math.round(this.pct() / 4)));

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
  imports: [CyqIconComponent, CountUpDirective, SpotlightDirective],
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
      <div class="grow"></div>
      <div class="tiers">
        @for (s of data.skillSplit(); track s.level) {
          <button class="tier" (click)="open(s.level, s.label)" [attr.aria-label]="s.level + ' ' + s.gaps + ' gaps'">
            <span class="lvl">{{ s.level }}</span>
            <span class="pills">
              @for (p of pills; track p) { <span [class.on]="p < s.pct / 5" [style.--d]="p"></span> }
            </span>
            <span class="pct">{{ s.pct }}%</span>
          </button>
        }
      </div>
    </article>
  `,
  styles: [BASE_STYLES + `
    .unit { font: var(--cq-text-small); color: var(--cq-text-3); }
    .tiers { display: grid; gap: 6px; }
    .tier { display: grid; grid-template-columns: 26px 1fr 34px; align-items: center; gap: 8px; padding: 4px 6px; margin: 0 -6px; border: 0; background: transparent; border-radius: var(--cq-r-chip); cursor: pointer; }
    .tier:hover { background: var(--cq-surface-2); }
    .tier:focus-visible { outline: 2px solid var(--cq-accent); }
    .lvl { font: var(--cq-text-label); color: var(--cq-text-2); text-align: left; }
    .pct { font: var(--cq-text-data); color: var(--cq-text); text-align: right; }
    .pills { display: grid; grid-template-columns: repeat(20, 1fr); gap: 2px; }
    .pills span { height: 10px; border-radius: 3px; background: var(--cq-surface-3); }
    .pills span.on { background: linear-gradient(180deg, var(--cq-accent), var(--cq-accent-strong)); animation: tick-in 450ms var(--cq-ease) both; animation-delay: calc(var(--d) * 25ms); }
    @keyframes tick-in { from { opacity: 0; transform: scale(.4); } }
  `],
})
export class EffortCardComponent {
  protected readonly data = inject(DashboardDataService);
  private readonly ui = inject(DashboardUiService);
  protected readonly k = this.data.kpis;
  protected readonly pills = Array.from({ length: 20 }, (_, i) => i);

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
  imports: [CyqIconComponent, SpotlightDirective],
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
      <div class="grow"></div>
      <div class="meter" (pointerleave)="hide()">
        <button class="half free" [style.flex]="b().free.gaps" (click)="open(false)"
          (pointermove)="show($event, 'Existing team, no capex', b().free.gaps + ' gaps · ' + b().free.manDays + ' md')"></button>
        <button class="half paid" [style.flex]="b().paid.gaps" (click)="open(true)"
          (pointermove)="show($event, 'Needs capital budget', b().paid.gaps + ' gaps · ' + money(b().paid.capex))"></button>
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
    .meter { position: relative; display: flex; height: 18px; border-radius: var(--cq-r-pill); overflow: visible; }
    .half { border: 0; padding: 0; cursor: pointer; transition: filter var(--cq-d-fast) var(--cq-ease); }
    .half:hover { filter: brightness(1.15) saturate(1.2); }
    .free { border-radius: var(--cq-r-pill) 0 0 var(--cq-r-pill); background: linear-gradient(90deg, var(--cq-good), color-mix(in srgb, var(--cq-good) 60%, var(--cq-medium))); }
    .paid { border-radius: 0 var(--cq-r-pill) var(--cq-r-pill) 0; background: linear-gradient(90deg, var(--cq-medium), var(--cq-high) 60%, var(--cq-critical)); }
    .marker { position: absolute; top: -4px; bottom: -4px; width: 6px; margin-left: -3px; border-radius: 4px; background: var(--cq-surface-solid); box-shadow: 0 0 0 2px var(--cq-text); pointer-events: none; }
    .legend { display: flex; justify-content: space-between; margin-top: 10px; font: var(--cq-text-data); color: var(--cq-text-2); }
    .legend span { display: inline-flex; align-items: center; gap: 6px; }
  `],
})
export class BudgetCardComponent extends Tippable {
  protected readonly data = inject(DashboardDataService);
  private readonly ui = inject(DashboardUiService);
  protected readonly b = this.data.budgetSplit;
  protected readonly money = formatMoney;

  open(paid: boolean): void {
    const gaps = this.data.gapsWhere(g => paid ? g.capex > 0 : !g.capex, 80);
    this.ui.open({
      eyebrow: 'Budget', title: paid ? 'Needs capital budget' : 'Fix with the existing team',
      subtitle: paid ? 'New hardware, licences or redesign required.' : 'Configuration and process work. No capex.', gaps,
    });
  }
}

export { SEVERITY_TONE };
