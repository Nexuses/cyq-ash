import { ChangeDetectionStrategy, Component, Input, computed, inject, signal } from '@angular/core';
import { DecimalPipe } from '@angular/common';
import { CyqIconComponent } from '../../ui/cyq-icon.component';
import { CountUpDirective, SpotlightDirective } from '../../ui/interaction.directives';
import { DashboardDataService, Quadrant, formatMoney } from '../../core/dashboard-data.service';
import { DashboardUiService } from '../../core/dashboard-ui.service';

interface Tip { x: number; y: number; title: string; text: string }
const TIP = `
  @if (tip(); as t) {
    <div class="cq-tooltip" [style.left.px]="t.x" [style.top.px]="t.y"><strong>{{ t.title }}</strong>{{ t.text }}</div>
  }`;

/* ------------------------------------------------------------------ */
/* Gap heatmap: domain × configuration area (ref: Sapphire engagement) */
/* ------------------------------------------------------------------ */
@Component({
  selector: 'cq-gap-heatmap',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CyqIconComponent, SpotlightDirective],
  template: `
    <article class="cq-card cq-anim-host hm-card" cqSpotlight>
      <header class="cq-card-head">
        <span class="cq-icon-chip"><cq-icon name="grid" [size]="16" /></span>
        <div>
          <h3 class="cq-card-title">Where the gaps sit</h3>
          <p class="cq-card-sub">Open gaps by domain and configuration area</p>
        </div>
        <span class="cq-spacer"></span>
        <div class="cq-seg" role="tablist" aria-label="Measure">
          <button role="tab" [class.is-active]="measure() === 'gaps'" (click)="measure.set('gaps')">All</button>
          <button role="tab" [class.is-active]="measure() === 'critical'" (click)="measure.set('critical')">Critical</button>
        </div>
      </header>

      <div class="legend">
        @for (l of legend; track l.step) { <span><i [style.background]="'var(--cq-heat-' + l.step + ')'"></i>{{ l.label }}</span> }
      </div>

      <div class="scroll">
        <div class="hm" [style.--cols]="hm.columns.length" (pointerleave)="tip.set(null); hot.set(null)">
          <span></span>
          @for (c of hm.columns; track c; let ci = $index) {
            <span class="col-head" [class.hot]="hot()?.c === ci" [title]="c">{{ abbreviate(c) }}</span>
          }
          @for (r of hm.rows; track r.domain; let ri = $index) {
            <span class="row-head" [class.hot]="hot()?.r === ri" [class.scoped]="data.scope() === r.domain">{{ r.short }}</span>
            @for (cell of r.cells; track cell.category; let ci = $index) {
              <button class="cell" [style.background]="'var(--cq-heat-' + step(cell) + ')'" [style.--d]="ri + ci"
                      [class.dim]="data.isScoped() && data.scope() !== r.domain"
                      [class.peak]="step(cell) === 4"
                      [attr.aria-label]="r.domain + ', ' + cell.category + ': ' + val(cell) + ' gaps'"
                      (pointermove)="hover($event, ri, ci, r.domain, cell)"
                      (focus)="hot.set({ r: ri, c: ci })"
                      (click)="open(r.domain, cell.category)"></button>
            }
          }
        </div>
      </div>
    </article>
    ${TIP}
  `,
  styles: [`
    :host { display: block; height: 100%; }
    .hm-card { height: 100%; display: flex; flex-direction: column; }
    .legend { display: flex; gap: 14px; flex-wrap: wrap; margin-bottom: var(--cq-s3); font: var(--cq-text-data); color: var(--cq-text-2); }
    .legend span { display: inline-flex; align-items: center; gap: 6px; }
    .legend i { width: 10px; height: 10px; border-radius: 3px; display: inline-block; }
    .scroll { overflow-x: auto; margin: 0 -4px; padding: 0 4px 4px; flex: 1; }
    .hm { display: grid; grid-template-columns: 76px repeat(var(--cols), minmax(36px, 1fr)); gap: 5px; min-width: 560px; }
    .col-head { font: 500 10px/1.15 var(--cq-font-mono); color: var(--cq-text-3); text-align: center; padding-bottom: 4px; overflow: hidden; text-overflow: ellipsis; display: flex; align-items: flex-end; justify-content: center; min-height: 26px; word-break: break-word; transition: color var(--cq-d-fast) var(--cq-ease); }
    .row-head { font: 600 11px/1 var(--cq-font-mono); color: var(--cq-text-2); display: flex; align-items: center; transition: color var(--cq-d-fast) var(--cq-ease); }
    .row-head.scoped { color: var(--cq-accent); }
    .hot { color: var(--cq-text) !important; }
    .cell {
      aspect-ratio: 1.25; min-height: 26px; border: 0; padding: 0; border-radius: 7px; cursor: pointer;
      animation: pop 500ms var(--cq-ease) both; animation-delay: calc(var(--d) * 22ms);
      transition: transform var(--cq-d-base) var(--cq-ease-spring), opacity var(--cq-d-base) var(--cq-ease), box-shadow var(--cq-d-fast) var(--cq-ease);
    }
    .cell.peak { box-shadow: 0 0 16px -4px var(--cq-accent); }
    .cell:hover, .cell:focus-visible { transform: scale(1.14); outline: 2px solid var(--cq-text); outline-offset: 1px; z-index: 1; }
    .cell.dim { opacity: .28; }
    @keyframes pop { from { opacity: 0; transform: scale(.4); } }
  `],
})
export class GapHeatmapComponent {
  protected readonly data = inject(DashboardDataService);
  private readonly ui = inject(DashboardUiService);
  protected readonly hm = this.data.heatmap;
  protected readonly measure = signal<'gaps' | 'critical'>('gaps');
  protected readonly tip = signal<Tip | null>(null);
  protected readonly hot = signal<{ r: number; c: number } | null>(null);
  protected readonly legend = [
    { step: 0, label: 'None' }, { step: 1, label: 'Low' }, { step: 2, label: 'Medium' }, { step: 3, label: 'High' }, { step: 4, label: 'Hotspot' },
  ];
  private readonly maxCrit = Math.max(1, ...this.hm.rows.flatMap(r => r.cells.map(c => c.critical)));

  protected val(cell: { gaps: number; critical: number }): number { return this.measure() === 'gaps' ? cell.gaps : cell.critical; }
  protected step(cell: { gaps: number; critical: number }): number {
    const v = this.val(cell);
    if (!v) return 0;
    const ratio = v / (this.measure() === 'gaps' ? this.hm.max : this.maxCrit);
    return ratio > .66 ? 4 : ratio > .4 ? 3 : ratio > .18 ? 2 : 1;
  }
  private static readonly SHORT: Record<string, string> = {
    'Hardening & Updates': 'Hardening', 'Access & Identity': 'Access', 'Logging & SOC': 'Logging',
    'Threat Prevention & Detection': 'Threat prev.', 'Architecture & Placement': 'Architecture',
    'Web Application Security': 'Web apps', 'Process & Governance': 'Governance', 'Policy & Rulebase': 'Policy',
    'Privilege Account Management': 'Privileged', 'Authentication & Protocols': 'Auth',
  };
  protected abbreviate(c: string): string { return GapHeatmapComponent.SHORT[c] ?? c.split(' ')[0]; }
  protected hover(e: PointerEvent, r: number, c: number, domain: string, cell: { category: string; gaps: number; critical: number }): void {
    this.hot.set({ r, c });
    this.tip.set({ x: e.clientX, y: e.clientY, title: `${domain} · ${cell.category}`, text: `${cell.gaps} open · ${cell.critical} critical` });
  }
  protected open(domain: string, category: string): void {
    const crit = this.measure() === 'critical';
    const gaps = this.data.gaps
      .filter(g => g.domain === domain && g.configCategory === category && (!crit || g.severity === 'Critical'))
      .sort((a, b) => ['Critical', 'High', 'Medium', 'Low', 'NA'].indexOf(a.severity) - ['Critical', 'High', 'Medium', 'Low', 'NA'].indexOf(b.severity));
    this.ui.open({ eyebrow: domain, title: category, subtitle: `${gaps.length} ${crit ? 'critical ' : ''}open gaps`, gaps });
  }
}

/* ------------------------------------------------------------------ */
/* Priority quadrants                                                  */
/* ------------------------------------------------------------------ */
@Component({
  selector: 'cq-priority-quadrants',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CyqIconComponent, SpotlightDirective, CountUpDirective],
  template: `
    <article class="cq-card cq-anim-host" [class.bare]="bare" cqSpotlight>
      @if (!bare) {
      <header class="cq-card-head">
        <span class="cq-icon-chip"><cq-icon name="route" [size]="16" /></span>
        <div>
          <h3 class="cq-card-title">Where to focus</h3>
          <p class="cq-card-sub">Risk × effort. Bubble = share of open gaps</p>
        </div>
      </header>
      }
      <div class="axes">
        <span class="y cq-label">Risk ↑</span>
        <div class="grid2" [class.insights]="insights">
          @for (q of ordered(); track q.key) {
            <button class="quad cq-anim-host" [style.--tone]="q.tone" [class.is-active]="sel() === q.key" (click)="open(q.key)" (pointerenter)="sel.set(q.key)" (pointerleave)="sel.set(null)">
              <span class="q-head"><cq-icon [name]="q.icon" [size]="16" /><span>{{ q.label }}</span></span>
              <span class="q-num" [cqCountUp]="q.gaps"></span>
              <span class="q-meta">{{ q.manDays }} md · {{ money(q.cost) }}</span>
              <span class="bubble" [style.--s]="q.pct"></span>
              <span class="q-hint">{{ q.hint }}</span>
              @if (insights) { <span class="q-ins"><b>{{ q.pct }}%</b> of open gaps · <b>{{ q.critical }}</b> critical</span> }
            </button>
          }
        </div>
        <span class="x cq-label">Effort →</span>
      </div>
    </article>
  `,
  styles: [`
    :host { display: block; height: 100%; }
    .cq-card { height: 100%; }
    .axes { display: grid; grid-template-columns: 18px 1fr; grid-template-rows: 1fr auto; gap: 6px; }
    .y { writing-mode: vertical-rl; transform: rotate(180deg); text-align: center; }
    .x { grid-column: 2; text-align: right; }
    .grid2 { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; }
    .quad {
      position: relative; overflow: hidden; isolation: isolate; min-height: 118px;
      display: flex; flex-direction: column; align-items: flex-start; gap: 4px; padding: 12px;
      border-radius: var(--cq-r-inner); border: 1px solid var(--cq-border); background: var(--cq-surface-2);
      text-align: left; cursor: pointer; transition: border-color var(--cq-d-fast) var(--cq-ease), transform var(--cq-d-base) var(--cq-ease);
    }
    .quad:hover, .quad.is-active { border-color: color-mix(in srgb, var(--tone) 55%, transparent); transform: translateY(-2px); }
    .quad:focus-visible { outline: 2px solid var(--tone); }
    .q-head { display: flex; align-items: center; gap: 6px; font: 600 12px/1 var(--cq-font-sans); color: var(--tone); }
    .q-num { font: var(--cq-text-metric-sm); font-variant-numeric: tabular-nums; color: var(--cq-text); margin-top: 4px; }
    .q-meta { font: var(--cq-text-data); color: var(--cq-text-3); }
    .q-hint { font: var(--cq-text-small); color: var(--cq-text-2); max-height: 0; opacity: 0; transition: all var(--cq-d-base) var(--cq-ease); }
    .quad:hover .q-hint, .quad.is-active .q-hint { max-height: 40px; opacity: 1; }
    .bubble {
      position: absolute; z-index: -1; right: -10px; bottom: -10px;
      width: calc(30px + var(--s) * 2.2px); height: calc(30px + var(--s) * 2.2px); border-radius: 50%;
      background: radial-gradient(circle at 35% 35%, color-mix(in srgb, var(--tone) 70%, white 10%), color-mix(in srgb, var(--tone) 25%, transparent) 70%);
      opacity: .35; filter: blur(.5px); transition: transform var(--cq-d-slow) var(--cq-ease-spring), opacity var(--cq-d-base) var(--cq-ease);
      animation: float 7s ease-in-out infinite;
    }
    /* bare: no card chrome (the host already frames it); insights: hints always shown + share of gaps */
    .cq-card.bare { padding: 0; background: transparent; border: 0; box-shadow: none; backdrop-filter: none; -webkit-backdrop-filter: none; }
    .cq-card.bare::before, .cq-card.bare::after { display: none; }
    .grid2.insights .q-hint { max-height: 40px; opacity: 1; }
    .q-ins { font: var(--cq-text-data); color: var(--cq-text-2); }
    .q-ins b { color: var(--tone); font-variant-numeric: tabular-nums; }
    .quad:hover .bubble { transform: scale(1.12); opacity: .55; }
    @keyframes float { 50% { translate: -4px -6px; } }
  `],
})
export class PriorityQuadrantsComponent {
  /** Drop the card chrome and title (when placed inside another card). Default keeps today's look. */
  @Input() bare = false;
  /** Always show each zone's hint plus its share of open gaps and critical count. */
  @Input() insights = false;
  protected readonly data = inject(DashboardDataService);
  private readonly ui = inject(DashboardUiService);
  protected readonly money = formatMoney;
  protected readonly sel = signal<Quadrant | null>(null);
  /** Visual order: top row = high risk (Quick Wins, Big Bets), bottom = lower risk. */
  protected readonly ordered = computed(() => [...this.data.quadrants()].sort((a, b) => a.order - b.order));

  protected open(q: Quadrant): void {
    const meta = this.data.quadrants().find(x => x.key === q)!;
    this.ui.open({ eyebrow: 'Priority', title: meta.label, subtitle: `${meta.hint} · ${meta.gaps} gaps · ${meta.manDays} man-days`, gaps: this.data.gapsWhere(g => g.quadrant === q, 80) });
  }
}

/* ------------------------------------------------------------------ */
/* Risk posture rings (ref: watch activity rings)                      */
/* ------------------------------------------------------------------ */
@Component({
  selector: 'cq-posture-rings',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CyqIconComponent, SpotlightDirective, DecimalPipe],
  template: `
    <article class="cq-card cq-anim-host" cqSpotlight>
      <header class="cq-card-head">
        <span class="cq-icon-chip"><cq-icon name="shield" [size]="16" /></span>
        <h3 class="cq-card-title">Risk posture</h3>
        <span class="cq-spacer"></span>
        <span class="cq-chip">Enterprise</span>
      </header>
      <div class="body">
        <svg viewBox="0 0 120 120" class="rings" role="img" aria-label="Controls by mitigation state">
          @for (s of rings; track s.key; let i = $index) {
            <circle class="track" cx="60" cy="60" [attr.r]="52 - i * 15" />
            <circle class="arc" cx="60" cy="60" [attr.r]="52 - i * 15" [style.stroke]="s.tone" [class.dim]="active() && active() !== s.key"
              [attr.stroke-dasharray]="(circ(52 - i * 15) * s.pct / 100) + ' 999'" [style.--d]="i" />
          }
        </svg>
        <ul class="keys">
          @for (s of rings; track s.key) {
            <li (pointerenter)="active.set(s.key)" (pointerleave)="active.set(null)" [class.is-active]="active() === s.key" [title]="s.hint">
              <span class="cq-dot" [style.background]="s.tone"></span>
              <span class="k-label">{{ s.label }}</span>
              <span class="k-val">{{ s.pct }}%</span>
              <span class="k-sub">{{ s.count | number }} controls</span>
            </li>
          }
        </ul>
      </div>
    </article>
  `,
  styles: [`
    :host { display: block; height: 100%; }
    .cq-card { height: 100%; }
    .body { display: grid; grid-template-columns: 104px minmax(0, 1fr); gap: var(--cq-s4); align-items: center; }
    .rings { width: 104px; height: 104px; transform: rotate(-90deg); }
    .rings circle { fill: none; stroke-width: 11; stroke-linecap: round; }
    .track { stroke: var(--cq-surface-3); }
    .arc { animation: draw 1300ms var(--cq-ease) both; animation-delay: calc(var(--d) * 140ms); transition: opacity var(--cq-d-base) var(--cq-ease); filter: drop-shadow(0 0 4px color-mix(in srgb, currentColor 40%, transparent)); }
    .arc.dim { opacity: .25; }
    @keyframes draw { from { stroke-dasharray: 0 999; } }
    .keys { list-style: none; margin: 0; padding: 0; display: grid; gap: 6px; }
    .keys li { display: grid; grid-template-columns: 10px 1fr auto; column-gap: 8px; align-items: center; padding: 6px 8px; margin: 0 -8px; border-radius: 10px; cursor: default; transition: background-color var(--cq-d-fast) var(--cq-ease); }
    .keys li.is-active { background: var(--cq-surface-2); }
    .k-label { font: 600 12px/1.2 var(--cq-font-sans); color: var(--cq-text); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    .k-val { font: 600 13px/1 var(--cq-font-mono); color: var(--cq-text); }
    .k-sub { grid-column: 2 / -1; font: var(--cq-text-data); color: var(--cq-text-3); }
    @media (max-width: 400px) { .body { grid-template-columns: 1fr; justify-items: center; } }
  `],
})
export class PostureRingsComponent {
  private readonly data = inject(DashboardDataService);
  protected readonly active = signal<string | null>(null);
  protected readonly rings = this.data.posture.segments.map(s => ({
    ...s, pct: this.data.posture.total ? Math.round((s.count / this.data.posture.total) * 100) : 0,
  }));
  protected circ(r: number): number { return 2 * Math.PI * r; }
}

/* ------------------------------------------------------------------ */
/* Kill-chain coverage (ref: "Temperatures at the North Pole" dots)    */
/* ------------------------------------------------------------------ */
@Component({
  selector: 'cq-kill-chain',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CyqIconComponent, SpotlightDirective],
  template: `
    <article class="cq-card cq-anim-host" cqSpotlight>
      <header class="cq-card-head">
        <span class="cq-icon-chip"><cq-icon name="activity" [size]="16" /></span>
        <div>
          <h3 class="cq-card-title">Attack-path coverage</h3>
          <p class="cq-card-sub">Share of controls in place at each stage. Overall {{ data.coverage.overall }}%</p>
        </div>
        <span class="cq-spacer"></span>
        <div class="cq-seg" role="tablist" aria-label="Framework">
          <button role="tab" [class.is-active]="view() === 'kc'" (click)="view.set('kc')">Kill chain</button>
          <button role="tab" [class.is-active]="view() === 'tac'" (click)="view.set('tac')">ATT&amp;CK</button>
        </div>
      </header>

      <div class="track" (pointerleave)="tip.set(null)">
        @for (s of items(); track s.id; let i = $index) {
          <button class="stage" [style.--tone]="tone(s.coverage)" [style.--d]="i"
                  (pointermove)="tip.set({ x: $event.clientX, y: $event.clientY, title: s.label, text: s.coverage + '% covered · ' + s.open + ' open of ' + s.total })"
                  [attr.aria-label]="s.label + ' ' + s.coverage + ' percent covered'">
            <span class="dot"><span class="fill" [style.height.%]="s.coverage"></span><b>{{ s.coverage }}</b></span>
            <span class="name">{{ s.label }}</span>
          </button>
          @if (i < items().length - 1) { <span class="link" aria-hidden="true"></span> }
        }
      </div>

      <div class="zones">
        @for (z of data.coverage.zones; track z.id) {
          <div class="zone" [style.--tone]="tone(z.coverage)">
            <span class="cq-label">{{ z.label }}</span>
            <span class="z-val">{{ z.coverage }}<small>%</small></span>
            <span class="z-bars">
              <span><i [style.width.%]="z.prevent"></i></span>
              <span><i [style.width.%]="z.detect"></i></span>
            </span>
            <span class="z-meta">Prevent {{ z.prevent }}% · Detect {{ z.detect }}% · {{ z.total }} controls</span>
          </div>
        }
      </div>

      <div class="scale">
        <span><i style="background: var(--cq-critical)"></i>&lt; 50%</span>
        <span><i style="background: var(--cq-medium)"></i>50–64%</span>
        <span><i style="background: var(--cq-good)"></i>65%+</span>
      </div>
    </article>
    ${TIP}
  `,
  styles: [`
    :host { display: block; height: 100%; }
    .cq-card { height: 100%; display: flex; flex-direction: column; }
    .track { display: flex; align-items: flex-start; overflow-x: auto; padding: 8px 2px 4px; gap: 0; flex: 1; }
    .stage { flex: 1 0 68px; display: flex; flex-direction: column; align-items: center; gap: 8px; border: 0; background: transparent; cursor: default; padding: 0; }
    .stage:focus-visible { outline: 2px solid var(--cq-accent); border-radius: 12px; }
    .dot {
      position: relative; width: 52px; height: 52px; border-radius: 50%; overflow: hidden;
      display: grid; place-items: center; background: var(--cq-surface-3);
      box-shadow: inset 0 0 0 1px color-mix(in srgb, var(--tone) 50%, transparent);
      transition: transform var(--cq-d-base) var(--cq-ease-spring), box-shadow var(--cq-d-base) var(--cq-ease);
      animation: cq-rise 600ms var(--cq-ease) both; animation-delay: calc(var(--d) * 60ms);
    }
    .fill { position: absolute; left: 0; right: 0; bottom: 0; background: linear-gradient(180deg, color-mix(in srgb, var(--tone) 85%, white 15%), var(--tone)); opacity: .85; animation: fill 1200ms var(--cq-ease) both; animation-delay: calc(var(--d) * 60ms + 200ms); }
    @keyframes fill { from { height: 0; } }
    .dot b { position: relative; font: 700 13px/1 var(--cq-font-mono); color: var(--cq-text); text-shadow: 0 1px 2px rgba(0,0,0,.35); }
    .stage:hover .dot { transform: scale(1.12); box-shadow: 0 0 24px -4px var(--tone), inset 0 0 0 1px var(--tone); }
    .name { font: var(--cq-text-data); color: var(--cq-text-2); text-align: center; line-height: 1.25; max-width: 84px; }
    .link { flex: 0 0 12px; height: 1px; margin-top: 26px; background: var(--cq-border-strong); }
    .zones { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 8px; margin-top: var(--cq-s4); }
    .zone { display: flex; flex-direction: column; gap: 6px; padding: 12px; border-radius: 14px; background: var(--cq-surface-2); border: 1px solid var(--cq-border); }
    .z-val { font: var(--cq-text-metric-sm); color: var(--cq-text); font-variant-numeric: tabular-nums; }
    .z-val small { font: var(--cq-text-small); color: var(--cq-text-3); margin-left: 2px; }
    .z-bars { display: grid; gap: 4px; }
    .z-bars span { height: 5px; border-radius: 5px; background: var(--cq-surface-3); overflow: hidden; }
    .z-bars i { display: block; height: 100%; border-radius: 5px; background: var(--tone); animation: grow 1s var(--cq-ease) both; transform-origin: left; }
    .z-bars span + span i { opacity: .55; }
    @keyframes grow { from { transform: scaleX(0); } }
    .z-meta { font: var(--cq-text-data); color: var(--cq-text-3); }
    @media (max-width: 639px) { .zones { grid-template-columns: 1fr; } }
    .scale { display: flex; gap: 14px; margin-top: var(--cq-s3); font: var(--cq-text-data); color: var(--cq-text-3); }
    .scale span { display: inline-flex; align-items: center; gap: 6px; }
    .scale i { width: 8px; height: 8px; border-radius: 50%; display: inline-block; }
  `],
})
export class KillChainComponent {
  protected readonly data = inject(DashboardDataService);
  protected readonly view = signal<'kc' | 'tac'>('kc');
  protected readonly tip = signal<Tip | null>(null);
  protected readonly items = computed(() => this.view() === 'kc' ? this.data.coverage.killChain : this.data.coverage.tactics);
  protected tone(c: number): string { return c < 50 ? 'var(--cq-critical)' : c < 65 ? 'var(--cq-medium)' : 'var(--cq-good)'; }
}

/* ------------------------------------------------------------------ */
/* Domain leaderboard (click to scope the whole dashboard)             */
/* ------------------------------------------------------------------ */
@Component({
  selector: 'cq-domain-board',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CyqIconComponent, SpotlightDirective, DecimalPipe],
  template: `
    <article class="cq-card cq-anim-host" cqSpotlight>
      <header class="cq-card-head">
        <span class="cq-icon-chip"><cq-icon name="layers" [size]="16" /></span>
        <div>
          <h3 class="cq-card-title">Domains</h3>
          <p class="cq-card-sub">Click a domain to focus the dashboard</p>
        </div>
      </header>
      <ul class="rows">
        @for (d of data.domainRows(); track d.domain; let i = $index) {
          <li>
            <button class="row cq-anim-host" [class.is-active]="data.scope() === d.domain" (click)="toggle(d.domain)" [style.--i]="i">
              <span class="ic"><cq-icon [name]="d.icon" [size]="16" /></span>
              <span class="name"><strong>{{ d.domain }}</strong><small>{{ d.controls | number }} controls · {{ d.techs }} tech</small></span>
              <span class="bar" [attr.aria-label]="d.closedPct + '% closed'">
                <span class="closed" [style.width.%]="d.closedPct"></span>
              </span>
              <span class="num"><strong>{{ d.openGaps }}</strong><small>open</small></span>
            </button>
          </li>
        }
      </ul>
    </article>
  `,
  styles: [`
    :host { display: block; height: 100%; }
    .cq-card { height: 100%; }
    .rows { list-style: none; margin: 0; padding: 0; display: grid; gap: 4px; }
    .row {
      width: 100%; display: grid; grid-template-columns: 30px minmax(0, 1.4fr) minmax(60px, 1fr) 44px; align-items: center; gap: 10px;
      padding: 8px; border: 1px solid transparent; border-radius: 12px; background: transparent; text-align: left; cursor: pointer;
      transition: background-color var(--cq-d-fast) var(--cq-ease), border-color var(--cq-d-fast) var(--cq-ease);
      animation: cq-rise 500ms var(--cq-ease) both; animation-delay: calc(var(--i) * 45ms);
    }
    .row:hover { background: var(--cq-surface-2); }
    .row.is-active { background: var(--cq-accent-soft); border-color: color-mix(in srgb, var(--cq-accent) 40%, transparent); }
    .row:focus-visible { outline: 2px solid var(--cq-accent); }
    .ic { display: grid; place-items: center; width: 30px; height: 30px; border-radius: 9px; background: var(--cq-surface-3); color: var(--cq-text-2); }
    .row.is-active .ic { color: var(--cq-accent); }
    .name { display: flex; flex-direction: column; min-width: 0; }
    .name strong { font: 600 13px/1.2 var(--cq-font-sans); color: var(--cq-text); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    .name small, .num small { font: var(--cq-text-data); color: var(--cq-text-3); }
    .bar { position: relative; height: 8px; border-radius: 8px; background: var(--cq-critical-soft); overflow: hidden; }
    .closed { position: absolute; inset: 0 auto 0 0; border-radius: 8px; background: linear-gradient(90deg, var(--cq-accent-strong), var(--cq-accent)); animation: grow 1s var(--cq-ease) both; transform-origin: left; }
    @keyframes grow { from { transform: scaleX(0); } }
    .num { display: flex; flex-direction: column; align-items: flex-end; }
    .num strong { font: 600 14px/1.1 var(--cq-font-mono); color: var(--cq-text); }
  `],
})
export class DomainBoardComponent {
  protected readonly data = inject(DashboardDataService);
  protected toggle(domain: string): void {
    this.data.setScope(this.data.scope() === domain ? 'All domains' : domain);
  }
}
