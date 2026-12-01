import { ChangeDetectionStrategy, Component, EventEmitter, Input, Output, computed, input, signal } from '@angular/core';
import { CyqIconComponent } from '../../../ui/cyq-icon.component';
import { CountUpDirective } from '../../../ui/interaction.directives';
import { DSplitComponent, HIERARCHY_PAYLOAD, QUAD, QuadKey, moneyShort, quadSplits } from './d-shared';

/* Shared building blocks for "Executive Gap Analysis" and "Operational Gap Analysis". */

export interface CostCategoryItem {
  id: 'autonomous' | 'cost_approval' | 'capex_opex';
  title: string; sub: string; tag: string; gaps: number; manDays: number; riskCutPct: number;
  opex: number; capex: number; color: string; skill: string; desc: string;
  splits?: { qw?: number; lh?: number; bb?: number; bg?: number };
}
export interface CostCategoriesMap { autonomous: CostCategoryItem; cost_approval: CostCategoryItem; capex_opex: CostCategoryItem }
export interface BarZoneItem {
  id: QuadKey; name: string; icon: string; sub: string; gaps: number; pct: number; riskCutPct: number;
  manDays: number; totalCost?: number; color: string; textColor: string;
}

/* ------------------------------------------------------------------ */
/* Cost of remediation: 3 tiers side by side                            */
/* ------------------------------------------------------------------ */
@Component({
  selector: 'cq-d-cost-tiers',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CyqIconComponent, CountUpDirective, DSplitComponent],
  template: `
    <div class="tiers">
      @for (t of tiers(); track t.key; let i = $index) {
        <article class="tier cq-anim-host rise" [style.--i]="i" [style.--tc]="t.color">
          <header class="t-head">
            <span class="t-ico"><cq-icon [name]="t.icon" [size]="16" /></span>
            <h4>{{ t.cat.title }}</h4>
            <div class="t-pct"><span class="num" [cqCountUp]="t.cat.riskCutPct" suffix="%"></span><small>risk cut</small></div>
          </header>
          <div class="t-sub">{{ t.note }}</div>
          <div class="meter" [attr.aria-label]="t.cat.riskCutPct + '% of open risk'"><span [style.width.%]="t.cat.riskCutPct"></span></div>
          <dl class="meta">
            <div><dt>Open gaps</dt><dd><b class="num">{{ t.cat.gaps }}</b> gaps</dd></div>
            <div><dt>Effort</dt><dd class="tc"><b class="num">{{ t.cat.manDays }}</b> man-days</dd></div>
            <div><dt>Cost</dt>
              <dd class="tc">
                @switch (t.key) {
                  @case ('autonomous') { <b class="ok">$0</b> }
                  @case ('cost_approval') { <b>{{ money(t.cat.opex) }} OPEX</b> · $0 CAPEX }
                  @case ('capex_opex') { <b>{{ money(t.cat.capex) }} CAPEX</b> + {{ money(t.cat.opex) }} OPEX }
                }
              </dd>
            </div>
          </dl>
          <cq-d-split [items]="split(t.cat)" label="Priority split" />
        </article>
      }
    </div>
  `,
  styles: [`
    :host { display: block; }
    .tiers { display: grid; grid-template-columns: 1fr; gap: var(--cq-s3); }
    @container w2 (min-width: 760px) { .tiers { grid-template-columns: repeat(3, 1fr); } }
    .tier {
      position: relative; display: flex; flex-direction: column; gap: var(--cq-s3); padding: var(--cq-s4); min-width: 0;
      border-radius: var(--cq-r-inner); border: 1px solid var(--cq-border); background: var(--cq-surface-2); overflow: hidden;
      transition: border-color var(--cq-d-base) var(--cq-ease), transform var(--cq-d-base) var(--cq-ease);
      animation: cq-rise 500ms var(--cq-ease) both; animation-delay: calc(var(--i) * 60ms);
    }
    .tier::before { content: ""; position: absolute; inset: 0 0 auto 0; height: 3px; background: var(--tc); }
    .tier::after { content: ""; position: absolute; right: -60px; top: -60px; width: 160px; height: 160px; border-radius: 50%; background: radial-gradient(circle, color-mix(in srgb, var(--tc) 18%, transparent), transparent 70%); pointer-events: none; }
    .tier:hover { border-color: color-mix(in srgb, var(--tc) 45%, var(--cq-border)); transform: translateY(-2px); }
    .t-head { display: flex; align-items: flex-start; gap: 10px; }
    .t-ico { width: 30px; height: 30px; border-radius: var(--cq-r-inner); display: grid; place-items: center; flex: none; color: var(--tc); background: color-mix(in srgb, var(--tc) 14%, transparent); }
    h4 { flex: 1; margin: 0; font: var(--cq-text-title); color: var(--cq-text); min-width: 0; }
    .t-pct { text-align: right; flex: none; }
    .t-pct span { display: block; font: var(--cq-text-metric-sm); font-size: 26px; color: var(--tc); }
    .t-pct small { font: var(--cq-text-label); letter-spacing: .06em; text-transform: uppercase; color: var(--cq-text-3); }
    .t-sub { font: var(--cq-text-small); font-weight: 700; color: var(--tc); }
    .meter { height: 6px; border-radius: var(--cq-r-pill); background: var(--cq-surface-3); overflow: hidden; }
    .meter span { display: block; height: 100%; border-radius: inherit; background: var(--tc); transform-origin: left; animation: grow var(--cq-d-draw) var(--cq-ease) both; }
    @keyframes grow { from { transform: scaleX(0); } }
    .meta { margin: 0; display: flex; flex-direction: column; gap: 6px; padding: 10px 12px; border-radius: var(--cq-r-inner); background: var(--cq-surface); border: 1px solid var(--cq-border); }
    .meta div { display: flex; justify-content: space-between; gap: 10px; align-items: baseline; }
    dt { font: var(--cq-text-small); color: var(--cq-text-3); }
    dd { margin: 0; font: var(--cq-text-small); color: var(--cq-text-2); text-align: right; }
    dd b { color: var(--cq-text); font-weight: 700; }
    dd.tc b { color: var(--tc); }
    dd b.ok { color: var(--cq-accent-2); }
    .num { font-variant-numeric: tabular-nums; }
    @media (prefers-reduced-motion: reduce) { .tier, .meter span { animation: none; } }
  `],
})
export class DCostTiersComponent {
  readonly cats = input.required<CostCategoriesMap>();
  /** 'exec' → `$${val}` below 1k, 'op' → toLocaleString (legacy formatCurrency variants). */
  readonly variant = input<'exec' | 'op'>('exec');
  protected readonly tiers = computed(() => {
    const c = this.cats();
    return [
      { key: 'autonomous', cat: c.autonomous, color: 'var(--cq-good)', icon: 'shield', note: 'No OPEX or CAPEX required' },
      { key: 'cost_approval', cat: c.cost_approval, color: 'var(--cq-medium)', icon: 'coins', note: 'OPEX approval required, no CAPEX' },
      { key: 'capex_opex', cat: c.capex_opex, color: 'var(--cq-critical)', icon: 'database', note: 'Both CAPEX and OPEX required' },
    ] as const;
  });
  protected money = (v: number) => moneyShort(v, this.variant() === 'op');
  protected split = (cat: CostCategoryItem) => quadSplits(cat.splits as Record<string, number>, cat.gaps);
}

/* ------------------------------------------------------------------ */
/* Prioritization strategy: proportional burn-down bar + 4 cards        */
/* ------------------------------------------------------------------ */
@Component({
  selector: 'cq-d-strategy',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CyqIconComponent],
  template: `
    <div class="bar-wrap">
      <div class="bar" (pointerleave)="hot.set(null); tip.set(null)">
        @for (z of zones(); track z.id; let i = $index) {
          <button type="button" class="seg" [style.width.%]="z.pct" [style.background]="q(z).color" [style.--i]="i"
                  [class.dim]="hot() && hot() !== z.id" [attr.aria-label]="z.name + ': ' + z.pct + '% (' + z.gaps + ' gaps)'"
                  (pointermove)="hover($event, z)" (focus)="hot.set(z.id)" (blur)="hot.set(null)">
            @if (z.pct >= 4) { <span class="num">{{ z.pct }}%</span> }
          </button>
        }
      </div>
    </div>
    <div class="cards">
      @for (z of zones(); track z.id; let i = $index) {
        <article class="qc cq-anim-host" [style.--qc]="q(z).color" [style.--i]="i" [class.hot]="hot() === z.id"
                 (pointerenter)="hot.set(z.id)" (pointerleave)="hot.set(null)">
          <header class="qc-top">
            <span class="qc-name"><cq-icon [name]="q(z).icon" [size]="15" [style.color]="q(z).color" />{{ z.name }}</span>
            <div class="qc-pct"><span class="num">{{ z.riskCutPct }}%</span><small>risk cut</small></div>
          </header>
          <span class="qc-sub">{{ z.sub }}</span>
          <dl>
            <div><dt>Gaps</dt><dd><b class="num">{{ z.gaps }}</b> ({{ z.pct }}%)</dd></div>
            <div><dt>Effort (man-days)</dt><dd class="c"><b class="num">{{ z.manDays }}</b></dd></div>
            @if (alwaysCost() || z.totalCost !== undefined) {
              <div class="cost"><dt>Total cost</dt><dd class="qcol"><b class="num">{{ money(z.totalCost || 0) }}</b></dd></div>
            }
          </dl>
        </article>
      }
    </div>
    @if (tip(); as t) {
      <div class="cq-tooltip" [style.left.px]="t.x" [style.top.px]="t.y"><strong>{{ t.title }}</strong>{{ t.text }}</div>
    }
  `,
  styles: [`
    :host { display: flex; flex-direction: column; gap: var(--cq-s4); }
    .bar-wrap { padding: 4px; border-radius: var(--cq-r-pill); background: var(--cq-surface-2); border: 1px solid var(--cq-border); }
    .bar { display: flex; gap: 3px; height: 34px; border-radius: var(--cq-r-pill); overflow: hidden; }
    .seg {
      border: 0; padding: 0; min-width: 4px; height: 100%; display: grid; place-items: center; cursor: default;
      color: var(--cq-text-inverse); font: var(--cq-text-data); font-weight: 700;
      transform-origin: left; animation: grow var(--cq-d-draw) var(--cq-ease) both; animation-delay: calc(var(--i) * 120ms);
      transition: opacity var(--cq-d-fast) var(--cq-ease), filter var(--cq-d-fast) var(--cq-ease);
    }
    .seg:first-child { border-radius: var(--cq-r-pill) 0 0 var(--cq-r-pill); }
    .seg:last-child { border-radius: 0 var(--cq-r-pill) var(--cq-r-pill) 0; }
    .seg.dim { opacity: .35; }
    @keyframes grow { from { transform: scaleX(0); } }
    .cards { display: grid; grid-template-columns: 1fr; gap: var(--cq-s3); }
    @container w2 (min-width: 520px) { .cards { grid-template-columns: 1fr 1fr; } }
    @container w2 (min-width: 960px) { .cards { grid-template-columns: repeat(4, 1fr); } }
    .qc {
      position: relative; display: flex; flex-direction: column; gap: 10px; padding: var(--cq-s4); border-radius: var(--cq-r-inner);
      border: 1px solid var(--cq-border); background: var(--cq-surface-2); overflow: hidden; min-width: 0;
      transition: border-color var(--cq-d-base) var(--cq-ease), transform var(--cq-d-base) var(--cq-ease);
      animation: cq-rise 500ms var(--cq-ease) both; animation-delay: calc(var(--i) * 60ms);
    }
    .qc::before { content: ""; position: absolute; inset: 0 0 auto 0; height: 3px; background: var(--qc); }
    .qc.hot { border-color: color-mix(in srgb, var(--qc) 50%, var(--cq-border)); transform: translateY(-2px); }
    .qc-top { display: flex; justify-content: space-between; align-items: flex-start; gap: 8px; }
    .qc-name { display: inline-flex; align-items: center; gap: 6px; font: var(--cq-text-title); }
    .qc-pct { text-align: right; }
    .qc-pct span { display: block; font: var(--cq-text-metric-sm); color: var(--qc); }
    .qc-pct small { font: var(--cq-text-label); letter-spacing: .06em; text-transform: uppercase; color: var(--cq-text-3); }
    .qc-sub { align-self: flex-start; padding: 2px 8px; border-radius: var(--cq-r-pill); font: var(--cq-text-data); font-weight: 600; color: var(--qc); background: color-mix(in srgb, var(--qc) 12%, transparent); border: 1px solid color-mix(in srgb, var(--qc) 25%, transparent); }
    dl { margin: 0; display: flex; flex-direction: column; gap: 6px; }
    dl div { display: flex; justify-content: space-between; gap: 8px; align-items: baseline; }
    dl .cost { padding-top: 6px; border-top: 1px dashed var(--cq-border); }
    dt { font: var(--cq-text-small); color: var(--cq-text-3); }
    dd { margin: 0; font: var(--cq-text-small); color: var(--cq-text-2); }
    dd b { color: var(--cq-text); font-weight: 700; }
    dd.c b { color: var(--cq-accent-2); }
    dd.qcol b { color: var(--qc); }
    .num { font-variant-numeric: tabular-nums; }
    @media (prefers-reduced-motion: reduce) { .seg, .qc { animation: none; } }
  `],
})
export class DStrategyComponent {
  readonly zones = input.required<BarZoneItem[]>();
  readonly variant = input<'exec' | 'op'>('exec');
  /** Exec always shows total cost (`|| 0`); Operational only when defined. */
  readonly alwaysCost = input(true);
  protected readonly hot = signal<string | null>(null);
  protected readonly tip = signal<{ x: number; y: number; title: string; text: string } | null>(null);
  protected q = (z: BarZoneItem) => QUAD[z.id] ?? QUAD.bg;
  protected money = (v: number) => moneyShort(v, this.variant() === 'op');
  protected hover(e: PointerEvent, z: BarZoneItem): void {
    this.hot.set(z.id);
    this.tip.set({ x: e.clientX, y: e.clientY, title: z.name, text: `${z.pct}% (${z.gaps} gaps)` });
  }
}

/* ------------------------------------------------------------------ */
/* Scope select (replaces legacy app-cyq-scope-dropdown)                */
/* ------------------------------------------------------------------ */
@Component({
  selector: 'cq-d-scope-select',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CyqIconComponent],
  template: `
    <label class="sel cq-anim-host">
      <cq-icon name="filter" [size]="14" />
      <select [value]="value" (change)="pick($any($event.target).value)" aria-label="Domain and technology scope">
        <option value="||" [selected]="value === '||'">All Domains (All Technologies)</option>
        @for (d of hierarchy; track d.domain) {
          <optgroup [label]="d.domain">
            <option [value]="d.domain + '||'" [selected]="value === d.domain + '||'">All {{ d.domain }}</option>
            @for (t of d.technologies; track t.tech) {
              <option [value]="d.domain + '||' + t.tech" [selected]="value === d.domain + '||' + t.tech">{{ t.label }}</option>
            }
          </optgroup>
        }
      </select>
      <cq-icon name="chevron-down" [size]="13" class="chev" />
    </label>
  `,
  styles: [`
    :host { display: inline-block; max-width: 100%; }
    .sel { position: relative; display: flex; align-items: center; }
    .sel > cq-icon:first-child { position: absolute; left: 11px; color: var(--cq-text-3); pointer-events: none; }
    .chev { position: absolute; right: 10px; color: var(--cq-text-3); pointer-events: none; }
    select {
      appearance: none; -webkit-appearance: none; max-width: 100%; height: 34px; padding: 0 32px 0 32px; border-radius: var(--cq-r-pill);
      border: 1px solid var(--cq-border); background: var(--cq-surface-2); color: var(--cq-text); font: var(--cq-text-small); font-weight: 600; cursor: pointer;
      transition: border-color var(--cq-d-fast) var(--cq-ease);
    }
    select:hover { border-color: var(--cq-border-strong); }
    select:focus-visible { outline: 2px solid var(--cq-accent); outline-offset: 2px; }
    option, optgroup { background: var(--cq-surface-solid); color: var(--cq-text); }
  `],
})
export class DScopeSelectComponent {
  @Input() domain = '';
  @Input() tech = '';
  @Output() scopeChanged = new EventEmitter<{ domain: string; tech: string; label: string }>();
  protected readonly hierarchy: Array<{ domain: string; technologies: { tech: string; label: string }[] }> = HIERARCHY_PAYLOAD?.hierarchy ?? [];
  protected get value(): string { return `${this.domain}||${this.tech}`; }
  protected pick(v: string): void {
    const [domain, tech] = v.split('||');
    let label = 'All Domains (All Technologies)';
    if (domain && !tech) label = `All ${domain}`;
    if (tech) label = this.hierarchy.find(d => d.domain === domain)?.technologies.find(t => t.tech === tech)?.label || tech;
    this.scopeChanged.emit({ domain, tech, label });
  }
}

/** Legacy fallback zone values are only used when the payload lacks quadrants. */
export function mapZones(quadrants: any[] | undefined, fallback: BarZoneItem[]): BarZoneItem[] {
  if (!quadrants || !quadrants.length) return fallback;
  return quadrants.map((q: any) => ({
    id: q.id, name: q.name, icon: q.icon, sub: q.sub, gaps: q.gaps, pct: q.pct,
    riskCutPct: q.riskCutPct ?? q.risk_cut_pct ?? q.pct,
    manDays: q.manDays ?? q.man_days ?? 0,
    totalCost: q.totalCost ?? q.total_cost ?? (Number(q.opex || 0) + Number(q.capex || 0)),
    color: q.color, textColor: q.textColor,
  }));
}
