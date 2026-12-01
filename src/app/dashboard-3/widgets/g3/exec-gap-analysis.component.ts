import { ChangeDetectionStrategy, Component, computed, signal } from '@angular/core';
import { CyqIconComponent } from '../../../ui/cyq-icon.component';
import { CountUpDirective } from '../../../ui/interaction.directives';
import { InsightComponent, VizMeterComponent, VizSegment } from '../../../ui/viz/viz';
import { PRIORITY_PAYLOAD, moneyShort } from '../../../dashboard-2/widgets/d/d-shared';
import { BarZoneItem, mapZones } from '../../../dashboard-2/widgets/d/gap-analysis-parts';
import { G3_CSS, G3_QUAD, G3_TIP, G3Quad, G3Scope, G3ScopeComponent, G3Tippable, fmtInt } from './g3-shared';

type TierKey = 'autonomous' | 'cost_approval' | 'capex_opex';
interface Tier {
  key: TierKey; title: string; short: string; note: string; icon: string; tone: string;
  gaps: number; manDays: number; riskCutPct: number; opex: number; capex: number; skill: string;
  splits: Partial<Record<G3Quad, number>>;
}

const LOOK: Record<TierKey, { short: string; note: string; icon: string; tone: string }> = {
  autonomous: { short: 'Autonomous', note: 'No opex or capex', icon: 'shield', tone: 'var(--cq-good)' },
  cost_approval: { short: 'Opex approval', note: 'Opex approval, no capex', icon: 'coins', tone: 'var(--cq-medium)' },
  capex_opex: { short: 'Capex + opex', note: 'Both capex and opex', icon: 'database', tone: 'var(--cq-critical)' },
};
const ORDER: TierKey[] = ['autonomous', 'cost_approval', 'capex_opex'];
/** Matrix layout: rows = risk (high, low), columns = effort (low, high). */
const MATRIX: G3Quad[] = ['qw', 'bb', 'lh', 'bg'];

/** Port of the legacy loadPriorityData() merge (Dashboard 2 DExecGapAnalysisComponent.mergeCost). */
function tiersFrom(res: any): Tier[] {
  const cc = res?.cost_categories ?? {};
  return ORDER.map(k => {
    const src = cc[k] ?? {};
    return {
      key: k, title: src.title ?? '', ...LOOK[k],
      gaps: src.gaps ?? 0, manDays: src.man_days ?? src.manDays ?? 0, riskCutPct: src.risk_cut_pct ?? src.riskCutPct ?? 0,
      opex: src.opex ?? 0, capex: src.capex ?? 0, skill: src.skill ?? '',
      splits: src.splits ?? src.quadrant_split ?? {},
    };
  });
}

/**
 * D3 · Executive gap analysis. Data + logic: Dashboard 2 DExecGapAnalysisComponent (endpoint 'priority-focus').
 * Cost view = risk burn-down staircase (column width = effort, step height = risk cut); Prioritization view = 2×2 risk × effort matrix.
 */
@Component({
  selector: 'cq-g3-exec-gap-analysis',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CyqIconComponent, CountUpDirective, VizMeterComponent, InsightComponent, G3ScopeComponent],
  template: `
    <div class="ega">
      <div class="top">
        <div class="cq-seg" role="tablist" aria-label="View">
          <button role="tab" type="button" class="cq-anim-host" [class.is-active]="tab() === 'cost'" [attr.aria-selected]="tab() === 'cost'" (click)="tab.set('cost')"><cq-icon name="coins" [size]="13" /> Cost of remediation</button>
          <button role="tab" type="button" class="cq-anim-host" [class.is-active]="tab() === 'strategy'" [attr.aria-selected]="tab() === 'strategy'" (click)="tab.set('strategy')"><cq-icon name="target" [size]="13" /> Prioritization</button>
        </div>
        <cq-g3-scope [domain]="domain()" [tech]="tech()" (scopeChanged)="onScope($event)" />
      </div>

      @if (tab() === 'cost') {
        <div class="cost-view">
          <!-- Burn-down staircase -->
          <section class="stair" aria-label="Risk burn-down by cost tier" (pointerleave)="hide()">
            <div class="y" aria-hidden="true"><span>100%</span><span>50%</span><span>0%</span></div>
            <div class="cols">
              @for (t of steps(); track t.key; let i = $index) {
                <button type="button" class="col cq-anim-host" [style.flex-grow]="t.manDays || 1" [style.--tone]="t.tone" [style.--d]="i"
                  [class.on]="sel() === t.key" [attr.aria-pressed]="sel() === t.key"
                  [attr.aria-label]="t.short + ': cuts ' + t.riskCutPct + '% of open risk, ' + t.manDays + ' man-days, ' + costText(t)"
                  (click)="sel.set(t.key)"
                  (pointermove)="show($event, t.short, '−' + t.riskCutPct + '% risk · ' + fmtInt(t.manDays) + ' md · ' + costText(t))"
                  (focus)="show($event, t.short, '−' + t.riskCutPct + '% risk · ' + costText(t))" (blur)="hide()">
                  <span class="plot">
                    <span class="cut" [style.bottom.%]="t.after" [style.height.%]="t.before - t.after"><b class="num">−{{ t.riskCutPct }}%</b></span>
                    <span class="left cq-hatch" [style.height.%]="t.after"></span>
                  </span>
                  <span class="cap"><cq-icon [name]="t.icon" [size]="13" /><span class="nm">{{ t.short }}</span></span>
                  <span class="md num">{{ fmtInt(t.manDays) }} md</span>
                </button>
              }
            </div>
          </section>
          <p class="axis-note">Step height = share of open risk retired · column width = effort in man-days</p>

          <!-- Selected tier -->
          @if (selTier(); as t) {
            <section class="tier well" [style.--tone]="t.tone" aria-live="polite">
              <div class="t-hero">
                <span class="t-ico"><cq-icon [name]="t.icon" [size]="16" /></span>
                <div class="t-name"><b>{{ t.title }}</b><small>{{ t.note }} · {{ t.skill }}</small></div>
                <div class="t-big"><span class="cq-metric num" [cqCountUp]="t.riskCutPct" suffix="%"></span><small>risk cut</small></div>
              </div>
              <div class="t-stats">
                <div class="st"><span class="eyebrow">Gaps</span><b class="num">{{ fmtInt(t.gaps) }}</b>
                  <span class="share"><i [style.width.%]="t.gaps / totalGaps() * 100"></i></span><small class="num">{{ pct(t.gaps, totalGaps()) }}% of gaps</small></div>
                <div class="st"><span class="eyebrow">Effort</span><b class="num">{{ fmtInt(t.manDays) }}<em> md</em></b>
                  <span class="share"><i [style.width.%]="t.manDays / totalMd() * 100"></i></span><small class="num">{{ pct(t.manDays, totalMd()) }}% of effort</small></div>
                <div class="st"><span class="eyebrow">Cost</span><b class="num">{{ money(t.opex + t.capex) }}</b>
                  @if (t.opex + t.capex > 0) {<span class="cost-split">
                    <span class="pill num" [style.--tone]="'var(--cq-medium)'">Opex {{ money(t.opex) }}</span>
                    <span class="pill num" [style.--tone]="'var(--cq-critical)'">Capex {{ money(t.capex) }}</span>
                  </span>} @else {<small>no added cost</small>}</div>
              </div>
              <div class="split">
                <span class="eyebrow">Priority split · gaps</span>
                <cq-viz-meter [segments]="splitSegs(t)" [height]="8" />
              </div>
            </section>
          }

          <cq-insight eyebrow="Verdict">
            Your team can retire <b>{{ auto().riskCutPct }}% of open risk</b> autonomously at {{ money(auto().opex + auto().capex) }}; the other {{ restRisk() }}% needs budget, {{ money(totalCapex()) }} of it capex.
          </cq-insight>
        </div>
      } @else {
        <div class="strat-view">
          <cq-viz-meter [segments]="zoneSegs()" unit="% of gaps" [height]="12" [legend]="false" [active]="selQ()" (pick)="selQ.set($any($event))" />

          <section class="matrix" aria-label="Risk by effort matrix" (pointerleave)="hide()">
            <span class="ax ay" aria-hidden="true"><span>High risk</span><span>Low risk</span></span>
            <div class="cells">
              @for (id of matrix; track id; let i = $index) {
                @if (zone(id); as z) {
                  <button type="button" class="cell cq-anim-host" [style.--tone]="q(id).tone" [style.--d]="i" [class.on]="selQ() === id" [attr.aria-pressed]="selQ() === id"
                    [attr.aria-label]="z.name + ': ' + z.gaps + ' gaps, ' + z.riskCutPct + '% risk cut, ' + z.manDays + ' man-days, ' + money(z.totalCost || 0)"
                    (click)="selQ.set(selQ() === id ? null : id)"
                    (pointermove)="show($event, z.name, z.gaps + ' gaps (' + z.pct + '%) · ' + z.manDays + ' md · ' + money(z.totalCost || 0))" (blur)="hide()">
                    <span class="bubble" [style.--s]="bubble(z.gaps)"></span>
                    <span class="c-head"><cq-icon [name]="q(id).icon" [size]="14" /> {{ z.name }}</span>
                    <span class="c-big num">{{ z.riskCutPct }}<em>%</em></span>
                    <span class="c-cap">risk cut</span>
                    <span class="c-meta num"><b>{{ fmtInt(z.gaps) }}</b> gaps · <b>{{ fmtInt(z.manDays) }}</b> md · <b>{{ money(z.totalCost || 0) }}</b></span>
                  </button>
                }
              }
            </div>
            <span class="ax ax-x" aria-hidden="true"><span>Low effort</span><span>High effort</span></span>
          </section>

          <cq-insight eyebrow="Verdict">
            Prioritizing <b>Quick Wins</b> delivers an immediate <b>{{ zone('qw')?.riskCutPct ?? 0 }}% risk reduction</b> in {{ fmtInt(zone('qw')?.manDays ?? 0) }} man-days at {{ money(zone('qw')?.totalCost || 0) }}; {{ zone('bb')?.riskCutPct ?? 0 }}% sits in Big Bets ({{ fmtInt(zone('bb')?.gaps ?? 0) }} gaps) that need project resourcing.
          </cq-insight>
        </div>
      }
    </div>
    ${G3_TIP}
  `,
  styles: [G3_CSS + `
    .ega { display: flex; flex-direction: column; gap: var(--cq-s4); }
    .top { display: flex; align-items: center; justify-content: space-between; gap: var(--cq-s3); flex-wrap: wrap; }
    .cq-seg { max-width: 100%; overflow-x: auto; scrollbar-width: none; }
    .cq-seg button { display: inline-flex; align-items: center; gap: 6px; white-space: nowrap; height: 26px; }
    .cost-view, .strat-view { display: flex; flex-direction: column; gap: var(--cq-s3); animation: cq-fade var(--cq-d-slow) var(--cq-ease) both; }

    /* staircase */
    .stair { display: grid; grid-template-columns: 34px minmax(0, 1fr); gap: 8px; }
    .y { display: flex; flex-direction: column; justify-content: space-between; height: 150px; font: var(--cq-text-data); color: var(--cq-text-3); text-align: right; }
    .cols { display: flex; gap: 4px; min-width: 0; }
    .col { flex: 1 1 0; min-width: 72px; display: flex; flex-direction: column; gap: 6px; padding: 0; border: 0; background: transparent; cursor: pointer; text-align: left; border-radius: 10px; }
    .plot { position: relative; display: block; height: 150px; border-radius: 8px; background: var(--cq-surface-2);
      background-image: linear-gradient(var(--cq-border) 1px, transparent 1px); background-size: 100% 50%; background-position: 0 -1px; overflow: hidden;
      transition: box-shadow var(--cq-d-base) var(--cq-ease); }
    .col:hover .plot { box-shadow: inset 0 0 0 1px var(--cq-border-strong); }
    .col.on .plot { box-shadow: inset 0 0 0 1.5px color-mix(in srgb, var(--tone) 70%, transparent); }
    .cut { position: absolute; left: 0; right: 0; display: grid; place-items: start center; padding-top: 6px; border-radius: 6px;
      background: color-mix(in srgb, var(--tone) 78%, transparent); transform-origin: top; animation: g3-grow-y 800ms var(--cq-ease) both; animation-delay: calc(var(--d) * 220ms);
      transition: background-color var(--cq-d-base) var(--cq-ease); }
    .col.on .cut { background: var(--tone); }
    .cut b { font: 700 12px/1 var(--cq-font-mono); color: var(--cq-text-inverse); }
    .left { position: absolute; left: 0; right: 0; bottom: 0; opacity: .7; }
    .cap { display: flex; align-items: center; gap: 5px; color: var(--tone); font: var(--cq-text-small); font-weight: 700; min-width: 0; }
    .cap .nm { color: var(--cq-text); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    .md { font: var(--cq-text-data); color: var(--cq-text-3); margin-top: -4px; }
    .axis-note { margin: 0; font: var(--cq-text-data); color: var(--cq-text-3); }

    .tier { padding: var(--cq-s4); display: flex; flex-direction: column; gap: var(--cq-s3); box-shadow: inset 0 0 0 1px color-mix(in srgb, var(--tone) 24%, transparent);
      animation: g3-in var(--cq-d-base) var(--cq-ease) both; }
    .t-hero { display: flex; align-items: center; gap: 10px; }
    .t-ico { display: grid; place-items: center; width: 32px; height: 32px; border-radius: 10px; flex: none; color: var(--tone); background: color-mix(in srgb, var(--tone) 14%, transparent); }
    .t-name { flex: 1; min-width: 0; display: flex; flex-direction: column; }
    .t-name b { font: var(--cq-text-title); color: var(--cq-text); }
    .t-name small { font: var(--cq-text-data); color: var(--cq-text-3); }
    .t-big { display: flex; flex-direction: column; align-items: flex-end; }
    .t-big .cq-metric { color: var(--tone); }
    .t-big small { font: var(--cq-text-label); letter-spacing: .06em; text-transform: uppercase; color: var(--cq-text-3); }
    .t-stats { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: var(--cq-s3); }
    .st { display: flex; flex-direction: column; gap: 4px; min-width: 0; }
    .st b { font: var(--cq-text-metric-sm); font-size: 19px; color: var(--cq-text); }
    .st b em { font: var(--cq-text-small); font-style: normal; color: var(--cq-text-3); }
    .st small { font: var(--cq-text-data); color: var(--cq-text-3); }
    .share { height: 5px; border-radius: 5px; background: var(--cq-surface-3); overflow: hidden; }
    .share i { display: block; height: 100%; border-radius: 5px; background: var(--tone); transform-origin: left; animation: g3-grow-x 900ms var(--cq-ease) both; }
    .cost-split { display: flex; flex-wrap: wrap; gap: 4px; }
    .split { display: flex; flex-direction: column; gap: 6px; }

    /* matrix */
    .matrix { display: grid; grid-template-columns: 18px minmax(0, 1fr); grid-template-rows: auto auto; gap: 6px; }
    .ax { font: var(--cq-text-label); letter-spacing: .06em; text-transform: uppercase; color: var(--cq-text-3); display: flex; justify-content: space-between; }
    .ay { writing-mode: vertical-rl; transform: rotate(180deg); flex-direction: row-reverse; }
    .ax-x { grid-column: 2; }
    .cells { display: grid; grid-template-columns: 1fr 1fr; gap: 6px; }
    .cell { position: relative; overflow: hidden; isolation: isolate; display: flex; flex-direction: column; align-items: flex-start; gap: 2px; min-height: 128px; padding: 12px 14px;
      border-radius: 12px; border: 1px solid var(--cq-border); background: var(--cq-surface-2); cursor: pointer; text-align: left;
      animation: cq-rise 500ms var(--cq-ease) both; animation-delay: calc(var(--d) * 70ms);
      transition: border-color var(--cq-d-base) var(--cq-ease), background-color var(--cq-d-base) var(--cq-ease); }
    .cell:hover { border-color: var(--cq-border-strong); }
    .cell.on { border-color: color-mix(in srgb, var(--tone) 60%, transparent); background: color-mix(in srgb, var(--tone) 9%, var(--cq-surface-2)); }
    .bubble { position: absolute; z-index: -1; right: 12px; top: 50%; width: calc(var(--s) * 1px); height: calc(var(--s) * 1px); border-radius: 50%; translate: 0 -50%;
      background: color-mix(in srgb, var(--tone) 20%, transparent);
      box-shadow: inset 0 0 0 1px color-mix(in srgb, var(--tone) 45%, transparent); animation: g3-pop 700ms var(--cq-ease) both; animation-delay: calc(var(--d) * 90ms + 150ms); }
    @keyframes g3-pop { from { transform: scale(0); } }
    .c-head { display: inline-flex; align-items: center; gap: 6px; font: var(--cq-text-title); color: var(--cq-text); }
    .c-head cq-icon { color: var(--tone); }
    .c-big { font: var(--cq-text-metric-sm); font-size: 26px; color: var(--tone); margin-top: 6px; }
    .c-big em { font-size: 15px; font-style: normal; }
    .c-cap { font: var(--cq-text-label); letter-spacing: .06em; text-transform: uppercase; color: var(--cq-text-3); }
    .c-meta { margin-top: auto; padding-top: 8px; font: var(--cq-text-data); color: var(--cq-text-3); }
    .c-meta b { color: var(--cq-text); font-weight: 600; }

    @container w2 (max-width: 480px) {
      .stair { grid-template-columns: minmax(0, 1fr); }
      .y { display: none; }
      .col { min-width: 0; }
      .cap .nm { font-size: 11px; }
      .t-stats { grid-template-columns: 1fr 1fr; }
      .cell { min-height: 118px; padding: 10px; }
      .c-meta { font-size: 10px; }
      .bubble { width: calc(var(--s) * .6px); height: calc(var(--s) * .6px); right: 8px; top: 30%; }
    }
    @container w2 (min-width: 900px) { .plot, .y { height: 200px; } }
    @media (prefers-reduced-motion: reduce) { .cut, .share i, .cell, .bubble { animation: none; } }
  `],
})
export class G3ExecGapAnalysisComponent extends G3Tippable {
  protected readonly fmtInt = fmtInt;
  protected readonly money = (v: number) => moneyShort(v);
  protected readonly matrix = MATRIX;
  protected readonly tab = signal<'cost' | 'strategy'>('cost');
  protected readonly sel = signal<TierKey>('autonomous');
  protected readonly selQ = signal<G3Quad | null>('qw');
  protected readonly domain = signal('');
  protected readonly tech = signal('');

  /** Legacy re-requests /priority-focus per scope; the bundled mock returns the same payload (no client-side filtering). */
  private readonly tiers = tiersFrom(PRIORITY_PAYLOAD);
  private readonly zones: BarZoneItem[] = mapZones(PRIORITY_PAYLOAD?.quadrants, []);

  protected readonly totalRisk = computed(() => this.tiers.reduce((a, t) => a + t.riskCutPct, 0) || 100);
  protected readonly totalGaps = computed(() => this.tiers.reduce((a, t) => a + t.gaps, 0) || 1);
  protected readonly totalMd = computed(() => this.tiers.reduce((a, t) => a + t.manDays, 0) || 1);
  protected readonly totalCapex = computed(() => this.tiers.reduce((a, t) => a + t.capex, 0));
  protected readonly auto = computed(() => this.tiers[0]);
  protected readonly restRisk = computed(() => this.tiers.slice(1).reduce((a, t) => a + t.riskCutPct, 0));

  /** Waterfall: each tier removes its risk share from what is still open. */
  protected readonly steps = computed(() => {
    const total = this.totalRisk();
    let open = 100;
    return this.tiers.map(t => {
      const before = open;
      open = Math.max(0, open - (t.riskCutPct / total) * 100);
      return { ...t, before, after: open };
    });
  });
  protected readonly selTier = computed(() => this.tiers.find(t => t.key === this.sel()) ?? null);

  protected readonly zoneSegs = computed<VizSegment[]>(() =>
    this.zones.map(z => ({ key: z.id, label: z.name, value: z.pct, tone: this.q(z.id as G3Quad).tone })));
  private readonly maxGaps = Math.max(1, ...this.zones.map(z => z.gaps));

  protected zone(id: G3Quad): BarZoneItem | undefined { return this.zones.find(z => z.id === id); }
  protected q(id: G3Quad) { return G3_QUAD[id] ?? G3_QUAD.bg; }
  protected bubble(gaps: number): number { return Math.round(28 + Math.sqrt(gaps / this.maxGaps) * 80); }
  protected pct(a: number, b: number): number { return Math.round(a / (b || 1) * 100); }
  protected costText(t: Tier): string {
    if (!t.opex && !t.capex) return '$0';
    return t.capex ? `${this.money(t.capex)} capex + ${this.money(t.opex)} opex` : `${this.money(t.opex)} opex`;
  }
  protected splitSegs(t: Tier): VizSegment[] {
    return (['qw', 'lh', 'bb', 'bg'] as G3Quad[])
      .filter(id => (t.splits[id] ?? 0) > 0)
      .map(id => ({ key: id, label: G3_QUAD[id].name, value: t.splits[id] ?? 0, tone: G3_QUAD[id].tone }));
  }
  protected onScope(s: G3Scope): void { this.domain.set(s.domain); this.tech.set(s.tech); }
}
