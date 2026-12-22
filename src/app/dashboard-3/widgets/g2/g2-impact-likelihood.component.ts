import { ChangeDetectionStrategy, Component, ElementRef, HostListener, Input, computed, inject, signal } from '@angular/core';
import { CyqIconComponent } from '../../../ui/cyq-icon.component';
import { CountUpDirective } from '../../../ui/interaction.directives';
import { InsightComponent, TechGlyphComponent, VizMeterComponent, VizRingComponent, VizSegment } from '../../../ui/viz/viz';
import { ImpactBubble, ImpactLikelihoodWidgetComponent } from '../../../../components/widgets/impact-likelihood-widget.component';
import { G2Tip, G2_TIP_CSS, fmtInt, g2TechLabel, g2TipAbove, g2TipAt } from './g2-shared';

/*
 * Impact × likelihood. Visual-first re-presentation of the client widget.
 * Same dataset as the Dashboard 2 port (dashboard-2/widgets/a/a-impact-likelihood.component.ts): the legacy widget keeps its
 * 9-cell bubble array inline, so it is read from a legacy instance (no duplication). Same risk banding, risk-weight share,
 * bubble sizing and the legacy pro-rating of effort / Opex / Capex when a gap category is selected.
 */

type Risk = 'Critical' | 'High' | 'Medium' | 'Low';
interface GapGroup { heading: string; count: number; maxCut: string }

const BUBBLES: ImpactBubble[] = (new ImpactLikelihoodWidgetComponent() as unknown as { bubbles: ImpactBubble[] }).bubbles;
const RISK_COLOR: Record<Risk, string> = { Critical: 'var(--cq-critical)', High: 'var(--cq-high)', Medium: 'var(--cq-medium)', Low: 'var(--cq-low)' };
const BANDS: Risk[] = ['Critical', 'High', 'Medium', 'Low'];

@Component({
  selector: 'cq-g2-impact-likelihood',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CyqIconComponent, CountUpDirective, TechGlyphComponent, InsightComponent, VizMeterComponent, VizRingComponent],
  template: `
    <div class="il">
      <div class="board">
        <!-- 3×3 matrix: tinted by risk band, bubble size = open risk in the cell -->
        <div class="plot">
          <span class="ay">Impact →</span>
          <div class="grid" (pointerleave)="tip.set(null)">
            @for (c of cells; track c.key) {
              <span class="cell" [style.grid-column]="c.l" [style.grid-row]="4 - c.i" [style.--c]="riskColor(c.i, c.l)" [class.hl]="hoverBand() === band(c.i, c.l)"></span>
            }
            @for (b of bubbles; track b.id; let i = $index) {
              <button type="button" class="bub" [class.on]="sel()?.id === b.id" [class.off]="!!sel() && sel()?.id !== b.id"
                      [style.left.%]="pos(b.likelihood)" [style.bottom.%]="pos(b.impact)" [style.--s]="sizePct(b.gaps)" [style.--c]="color(b)" [style.--i]="i"
                      [attr.aria-pressed]="sel()?.id === b.id" [attr.aria-label]="b.gaps + ' open gaps, ' + band(b.impact, b.likelihood) + ' risk, ' + weightPct(b) + '% of risk-weight. Show detail.'"
                      (click)="select(b)" (pointermove)="bubTip($event, b)" (focus)="bubFocus($event, b)" (blur)="tip.set(null)">
                <span>{{ b.gaps }}</span>
              </button>
            }
            <span class="tick ty" style="bottom: 18%">L</span><span class="tick ty" style="bottom: 50%">M</span><span class="tick ty" style="bottom: 82%">H</span>
            <span class="tick tx" style="left: 18%">L</span><span class="tick tx" style="left: 50%">M</span><span class="tick tx" style="left: 82%">H</span>
          </div>
          <span class="ax">Likelihood →</span>
        </div>

        <!-- Band summary: share of gaps vs share of risk-weight -->
        <div class="sum">
          <span class="cq-label">Gaps by risk band</span>
          <cq-viz-meter [segments]="gapSegs" [legend]="false" [height]="12" unit=" gaps" [active]="hoverBand()" (pick)="pickBand($any($event))" />
          <span class="cq-label">Risk-weight by band</span>
          <cq-viz-meter [segments]="weightSegs" [legend]="false" [height]="12" unit="%" [active]="hoverBand()" (pick)="pickBand($any($event))" />
          <div class="bands">
            @for (r of bandRows; track r.band) {
              <button type="button" class="brow" [style.--c]="r.tone" (pointerenter)="hoverBand.set(r.band)" (pointerleave)="hoverBand.set(null)"
                      (focus)="hoverBand.set(r.band)" (blur)="hoverBand.set(null)" (click)="pickBand(r.band)" [attr.aria-label]="r.band + ': ' + r.gaps + ' gaps, ' + r.weight + '% of risk-weight'">
                <i></i><span>{{ r.band }}</span><b>{{ r.gaps }}</b><em>{{ r.weight }}%</em>
              </button>
            }
            <span class="bh"><span></span><span>gaps</span><span>weight</span></span>
          </div>
        </div>
      </div>

      @if (sel(); as b) {
        <section class="det" [style.--c]="color(b)" role="region" [attr.aria-label]="band(b.impact, b.likelihood) + ' risk cell detail'">
          <header class="dh">
            <span class="badge">{{ band(b.impact, b.likelihood) }}</span>
            <div class="dt">
              <h4>{{ label(b.impact) }} impact × {{ label(b.likelihood) }} likelihood</h4>
              <p>{{ b.meaning }}</p>
            </div>
            <button type="button" class="cq-btn is-icon cq-anim-host" (click)="select(b)" aria-label="Close detail"><cq-icon name="close" [size]="14" /></button>
          </header>

          <div class="dgrid">
            <div class="share">
              <cq-viz-ring [value]="weightNum(b)" [max]="100" [size]="112" [stroke]="10" [sweep]="1" [tone]="color(b)" label="Share of risk-weight">
                <b class="rv">{{ weightPct(b) }}%</b><small>of risk-weight</small>
              </cq-viz-ring>
              <div class="sh">
                <span class="hero"><b [cqCountUp]="b.gaps"></b> open gaps</span>
                <span class="cmp">{{ gapPct(b) }}% of all {{ fmt(totalGaps) }} gaps</span>
                <span class="cq-label">How long open</span>
                <cq-viz-meter [segments]="ageSegs(b)" [legend]="true" [height]="8" />
              </div>
            </div>

            <div class="costs">
              <span class="cq-label">Effort &amp; cost to close @if (cat()) { <em>· {{ cat() }}</em> }</span>
              @for (k of costKeys; track k.key) {
                <div class="cost">
                  <span class="ci"><cq-icon [name]="k.icon" [size]="14" /></span>
                  <span class="cn">{{ k.label }}</span>
                  <span class="ct"><span [style.width.%]="costVal(b, k.key) / costMax[k.key] * 100"></span></span>
                  <b>{{ k.prefix }}{{ fmt(costVal(b, k.key)) }}{{ k.suffix }}</b>
                </div>
              }
              <span class="cnote">bars vs the largest cell</span>
            </div>
          </div>

          <div class="dgrid wide">
            <div>
              <span class="cq-label">Engines contributing</span>
              <div class="engs">
                @for (e of engines(b); track e.name) {
                  <div class="eng">
                    <span class="gl"><cq-tech-glyph [tech]="e.name" [size]="15" /></span>
                    <span class="en">{{ techLabel(e.name) }}</span>
                    <span class="et"><span [style.width.%]="e.count / b.engines[0].count * 100"></span></span>
                    <b>{{ e.count }}</b>
                  </div>
                }
              </div>
              @if (b.engines.length > 5) {
                <button type="button" class="more" (click)="allEngines.set(!allEngines())">{{ allEngines() ? 'Show top 5' : 'Show all ' + b.engines.length + ' engines' }}</button>
              }
            </div>
            <div>
              <span class="cq-label">Gap categories · click to price one</span>
              <div class="cats">
                @for (g of groups(); track g.heading; let i = $index) {
                  <button type="button" class="cat" [class.on]="cat() === g.heading" [attr.aria-pressed]="cat() === g.heading" [style.--i]="i" (click)="pickCat(g.heading)">
                    <span class="cg">{{ g.heading }}</span>
                    <span class="cb"><span [style.width.%]="g.count / groups()[0].count * 100"></span></span>
                    <b>{{ g.count }}</b>
                    <em title="Largest single-control risk cut">−{{ g.maxCut }}</em>
                  </button>
                }
              </div>
            </div>
          </div>
        </section>
      }

      <cq-insight tone="var(--cq-critical)"><span [innerHTML]="insight"></span></cq-insight>

      @if (tip(); as t) { <div class="g2-tip" [style.left.px]="t.x" [style.top.px]="t.y"><strong>{{ t.title }}</strong>{{ t.text }}</div> }
    </div>
  `,
  styles: [G2_TIP_CSS, `
    :host { display: block; position: relative; min-width: 0; padding-bottom: var(--cq-s5); box-sizing: border-box; }
    .il { display: flex; flex-direction: column; gap: 14px; min-width: 0; }
    .board { display: grid; grid-template-columns: minmax(0, 1fr); gap: 16px; align-items: center; padding-bottom: var(--cq-s3); }
    @container w2 (min-width: 500px) { .board { grid-template-columns: minmax(220px, 1.15fr) minmax(170px, 1fr); } }

    .plot { display: grid; grid-template-columns: 16px minmax(0, 1fr); grid-template-rows: auto auto; gap: 4px 6px; max-width: 380px; width: 100%; justify-self: center; }
    .ay { grid-row: 1; writing-mode: vertical-rl; transform: rotate(180deg); text-align: center; font: var(--cq-text-label); letter-spacing: .08em; text-transform: uppercase; color: var(--cq-text-3); }
    .ax { grid-column: 2; text-align: center; font: var(--cq-text-label); letter-spacing: .08em; text-transform: uppercase; color: var(--cq-text-3); }
    .grid { position: relative; aspect-ratio: 1; display: grid; grid-template-columns: repeat(3, 1fr); grid-template-rows: repeat(3, 1fr); gap: 3px; container-type: inline-size; }
    .cell { border-radius: var(--cq-r-chip); background: color-mix(in srgb, var(--c) 10%, transparent); border: 1px solid color-mix(in srgb, var(--c) 18%, transparent); transition: background-color var(--cq-d-base) var(--cq-ease); }
    .cell.hl { background: color-mix(in srgb, var(--c) 24%, transparent); }
    .tick { position: absolute; z-index: 1; font: 600 9px/1 var(--cq-font-mono); color: var(--cq-text-3); pointer-events: none; }
    .ty { left: 6px; transform: translateY(50%); }
    .tx { bottom: 4px; transform: translateX(-50%); }
    .bub { position: absolute; width: calc(var(--s) * 1cqw); aspect-ratio: 1; transform: translate(-50%, 50%); border-radius: 50%; padding: 0; cursor: pointer;
           border: 1.5px solid var(--c); background: color-mix(in srgb, var(--c) 70%, transparent); display: grid; place-items: center;
           animation: bub-in 650ms var(--cq-ease) both; animation-delay: calc(var(--i) * 50ms);
           transition: opacity var(--cq-d-base) var(--cq-ease), box-shadow var(--cq-d-base) var(--cq-ease), transform var(--cq-d-base) var(--cq-ease-spring); }
    @keyframes bub-in { from { opacity: 0; transform: translate(-50%, 50%) scale(.3); } }
    .bub span { font: 700 12px/1 var(--cq-font-mono); color: var(--cq-text); text-shadow: 0 0 4px color-mix(in srgb, var(--cq-surface-solid) 85%, transparent); }
    .bub:hover { transform: translate(-50%, 50%) scale(1.06); }
    .bub:focus-visible { outline: 2px solid var(--cq-text); outline-offset: 2px; }
    .bub.on { box-shadow: 0 0 0 3px var(--cq-surface-solid), 0 0 0 5px var(--c), 0 0 22px color-mix(in srgb, var(--c) 45%, transparent); z-index: 2; }
    .bub.off { opacity: .35; }

    .sum { display: flex; flex-direction: column; gap: 7px; min-width: 0; }
    .sum .cq-label:not(:first-child) { margin-top: 4px; }
    .bands { display: grid; grid-template-columns: minmax(0, 1fr); gap: 1px; margin-top: 6px; }
    .bh { order: -1; display: grid; grid-template-columns: minmax(0, 1fr) 48px 52px; font: var(--cq-text-data); color: var(--cq-text-3); padding: 0 8px; text-align: right; }
    .brow { display: grid; grid-template-columns: 10px minmax(0, 1fr) 48px 52px; align-items: center; gap: 8px; height: 30px; padding: 0 8px; border: 0; border-radius: var(--cq-r-chip);
            background: transparent; text-align: left; cursor: pointer; color: var(--cq-text); }
    .brow:hover { background: var(--cq-surface-2); }
    .brow:focus-visible { outline: 2px solid var(--cq-accent); outline-offset: -2px; }
    .brow i { width: 9px; height: 9px; border-radius: 3px; background: var(--c); }
    .brow span { font: 600 12px/1 var(--cq-font-sans); }
    .brow b, .brow em { font: 600 12px/1 var(--cq-font-mono); text-align: right; font-style: normal; }
    .brow em { color: var(--c); }

    .det { display: flex; flex-direction: column; gap: 14px; padding: 14px; border-radius: var(--cq-r-inner); background: var(--cq-surface-2); border: 1px solid color-mix(in srgb, var(--c) 28%, var(--cq-border));
           animation: cq-rise 400ms var(--cq-ease) both; }
    .dh { display: flex; align-items: flex-start; gap: 10px; }
    .badge { flex: none; font: 700 11px/1 var(--cq-font-mono); letter-spacing: .06em; text-transform: uppercase; color: var(--c); padding: 5px 9px; border-radius: var(--cq-r-pill); background: color-mix(in srgb, var(--c) 15%, transparent); }
    .dt { flex: 1; min-width: 0; }
    .dt h4 { margin: 0; font: var(--cq-text-title); color: var(--cq-text); }
    .dt p { margin: 3px 0 0; font: var(--cq-text-small); color: var(--cq-text-2); }
    .dgrid { display: grid; grid-template-columns: minmax(0, 1fr); gap: 16px; }
    @container w2 (min-width: 520px) { .dgrid:not(.wide) { grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); } }
    @container w2 (min-width: 680px) { .dgrid.wide { grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); } }
    .share { display: flex; align-items: center; gap: 14px; }
    .rv { font: 700 18px/1 var(--cq-font-mono); color: var(--cq-text); }
    cq-viz-ring small { font: 500 9.5px/1.1 var(--cq-font-mono); color: var(--cq-text-3); margin-top: 3px; max-width: 64px; }
    .sh { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 5px; }
    .hero { font: var(--cq-text-small); color: var(--cq-text-2); }
    .hero b { font: var(--cq-text-metric-sm); color: var(--cq-text); margin-right: 4px; }
    .cmp { font: var(--cq-text-data); color: var(--cq-text-3); margin-bottom: 4px; }

    .costs { display: flex; flex-direction: column; gap: 7px; }
    .costs em { font-style: normal; color: var(--cq-accent); text-transform: none; letter-spacing: 0; }
    .cost { display: grid; grid-template-columns: 26px 46px minmax(0, 1fr) 70px; align-items: center; gap: 8px; }
    .ci { display: grid; place-items: center; width: 26px; height: 26px; border-radius: var(--cq-r-chip); color: var(--c); background: color-mix(in srgb, var(--c) 13%, transparent); }
    .cn { font: var(--cq-text-small); color: var(--cq-text-2); }
    .ct, .et, .cb { height: 6px; border-radius: var(--cq-r-chip); background: var(--cq-surface-3); overflow: hidden; }
    .ct span, .et span, .cb span { display: block; height: 100%; border-radius: var(--cq-r-chip); background: var(--c); transform-origin: left; animation: grow 800ms var(--cq-ease) both; transition: width var(--cq-d-slow) var(--cq-ease); }
    @keyframes grow { from { transform: scaleX(0); } }
    .cost b { font: 700 13px/1 var(--cq-font-mono); color: var(--cq-text); text-align: right; }
    .cnote { font: var(--cq-text-data); color: var(--cq-text-3); }

    .engs { display: flex; flex-direction: column; gap: 3px; margin-top: 8px; }
    .eng { display: grid; grid-template-columns: 26px minmax(0, 1fr) minmax(40px, 0.8fr) 32px; align-items: center; gap: 8px; }
    .gl { display: grid; place-items: center; width: 26px; height: 26px; border-radius: var(--cq-r-chip); color: var(--c); background: color-mix(in srgb, var(--c) 12%, transparent); }
    .en { font: 600 12px/1.2 var(--cq-font-sans); color: var(--cq-text); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    .eng b, .cat b { font: 600 12px/1 var(--cq-font-mono); color: var(--cq-text); text-align: right; }
    .cats { display: flex; flex-direction: column; gap: 2px; margin-top: 8px; }
    .cat { display: grid; grid-template-columns: minmax(0, 1fr) minmax(40px, 0.45fr) 30px 44px; align-items: center; gap: 8px; padding: 5px 8px; margin: 0 -8px; border: 1px solid transparent;
           border-radius: var(--cq-r-chip); background: transparent; text-align: left; cursor: pointer; animation: cq-fade 350ms var(--cq-ease) both; animation-delay: calc(var(--i) * 30ms); }
    .cat:hover { background: var(--cq-surface-3); }
    .cat.on { background: var(--cq-accent-soft); border-color: color-mix(in srgb, var(--cq-accent) 35%, transparent); }
    .cat:focus-visible { outline: 2px solid var(--cq-accent); outline-offset: -2px; }
    .cg { font: var(--cq-text-small); color: var(--cq-text); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    .cat em { font: 600 11px/1 var(--cq-font-mono); font-style: normal; color: var(--cq-good); text-align: right; }
    .more { margin-top: 6px; height: 26px; padding: 0 11px; border-radius: var(--cq-r-pill); border: 1px solid var(--cq-border); background: transparent; color: var(--cq-text-2);
            font: var(--cq-text-small); font-weight: 600; cursor: pointer; }
    .more:hover { background: var(--cq-surface-3); color: var(--cq-text); }
    .more:focus-visible { outline: 2px solid var(--cq-accent); outline-offset: 2px; }
  `],
})
export class G2ImpactLikelihoodComponent {
  private readonly host = inject(ElementRef).nativeElement as HTMLElement;
  protected readonly bubbles = BUBBLES;
  protected readonly cells = [1, 2, 3].flatMap(i => [1, 2, 3].map(l => ({ key: `${i}-${l}`, i, l })));
  protected readonly fmt = fmtInt;
  protected readonly techLabel = g2TechLabel;
  protected readonly totalGaps = BUBBLES.reduce((s, b) => s + b.gaps, 0);
  private readonly totalWeight = BUBBLES.reduce((s, b) => s + b.riskWeight, 0) || 1;
  protected readonly costKeys: Array<{ key: 'effort' | 'opex' | 'capex'; label: string; icon: string; prefix: string; suffix: string }> = [
    { key: 'effort', label: 'Effort', icon: 'clock', prefix: '', suffix: ' md' },
    { key: 'opex', label: 'Opex', icon: 'coins', prefix: '$', suffix: 'k' },
    { key: 'capex', label: 'Capex', icon: 'server', prefix: '$', suffix: 'k' },
  ];
  protected readonly costMax = { effort: Math.max(...BUBBLES.map(b => b.effort)), opex: Math.max(...BUBBLES.map(b => b.opex)), capex: Math.max(...BUBBLES.map(b => b.capex)) };

  /** Opens on the heaviest Critical cell so the detail (the 'why') is visible without a click. */
  protected readonly sel = signal<ImpactBubble | null>(this.heaviest('Critical'));
  /** false = open with no cell selected so the matrix reads first (dashboard widget); a click opens the detail. */
  @Input() set preselect(v: boolean) { if (!v) this.sel.set(null); }
  protected readonly cat = signal<string | null>(null);
  protected readonly allEngines = signal(false);
  protected readonly hoverBand = signal<Risk | null>(null);
  protected readonly tip = signal<G2Tip | null>(null);

  protected readonly bandRows = BANDS.map(band => {
    const bs = BUBBLES.filter(b => this.band(b.impact, b.likelihood) === band);
    const w = bs.reduce((s, b) => s + b.riskWeight, 0);
    return { band, tone: RISK_COLOR[band], gaps: bs.reduce((s, b) => s + b.gaps, 0), weight: ((w / this.totalWeight) * 100).toFixed(1) };
  });
  protected readonly gapSegs: VizSegment[] = this.bandRows.map(r => ({ key: r.band, label: r.band, value: r.gaps, tone: r.tone }));
  protected readonly weightSegs: VizSegment[] = this.bandRows.map(r => ({ key: r.band, label: r.band, value: +r.weight, tone: r.tone }));

  /** Computed: share of risk-weight carried by the Critical + High cells, and how many gaps that is. */
  protected readonly insight = (() => {
    const top = this.bandRows.filter(r => r.band === 'Critical' || r.band === 'High');
    const gaps = top.reduce((s, r) => s + r.gaps, 0);
    const w = BUBBLES.filter(b => ['Critical', 'High'].includes(this.band(b.impact, b.likelihood))).reduce((s, b) => s + b.riskWeight, 0);
    return `<b>${fmtInt(gaps)} gaps</b> (${Math.round((gaps / this.totalGaps) * 100)}%) in the Critical and High cells carry <b>${((w / this.totalWeight) * 100).toFixed(1)}%</b> of total risk-weight: close these first.`;
  })();

  protected readonly groups = computed<GapGroup[]>(() => {
    const b = this.sel();
    if (!b?.gapItems) return [];
    const m = new Map<string, GapGroup>();
    b.gapItems.forEach(it => {
      if (!m.has(it.heading)) m.set(it.heading, { heading: it.heading, count: 0, maxCut: it.cut });
      m.get(it.heading)!.count += 1;
    });
    return [...m.values()].sort((a, c) => c.count - a.count);
  });

  @HostListener('document:keydown.escape') protected onEsc(): void { if (this.sel()) this.select(this.sel()!); }

  protected select(b: ImpactBubble): void {
    this.sel.set(this.sel()?.id === b.id ? null : b);
    this.cat.set(null); this.allEngines.set(false); this.tip.set(null);
    if (this.sel()) setTimeout(() => this.host.querySelector('.det')?.scrollIntoView({ block: 'nearest', behavior: 'smooth' }), 60);
  }
  private heaviest(band: Risk): ImpactBubble | null {
    return BUBBLES.filter(x => this.band(x.impact, x.likelihood) === band).sort((a, c) => c.riskWeight - a.riskWeight)[0] ?? null;
  }
  /** Picking a band opens its heaviest cell. */
  protected pickBand(band: Risk): void {
    const b = this.heaviest(band);
    if (b && this.sel()?.id !== b.id) this.select(b);
  }
  protected pickCat(h: string): void { this.cat.set(this.cat() === h ? null : h); }

  /** Legacy pro-rating: cost × (category gaps / cell gaps), min 1. */
  protected costVal(b: ImpactBubble, k: 'effort' | 'opex' | 'capex'): number {
    const c = this.cat(); const g = c ? this.groups().find(x => x.heading === c) : null;
    return !g || !b.gaps ? b[k] : Math.max(1, Math.round(b[k] * (g.count / b.gaps)));
  }
  protected engines(b: ImpactBubble): Array<{ name: string; count: number }> { return this.allEngines() ? b.engines : b.engines.slice(0, 5); }
  protected ageSegs(b: ImpactBubble): VizSegment[] {
    return [
      { label: 'Fresh', value: b.fresh, tone: 'var(--cq-accent-2)' },
      { label: 'Recurring', value: b.recurring, tone: 'var(--cq-medium)' },
      { label: 'Chronic', value: b.chronic, tone: 'var(--cq-critical)' },
    ].filter(sg => sg.value > 0); // a zero segment would still draw a sliver
  }
  protected weightPct(b: ImpactBubble): string { return ((b.riskWeight / this.totalWeight) * 100).toFixed(1); }
  protected weightNum(b: ImpactBubble): number { return (b.riskWeight / this.totalWeight) * 100; }
  protected gapPct(b: ImpactBubble): string { return ((b.gaps / this.totalGaps) * 100).toFixed(1); }
  protected pos(v: number): number { return 18 + (v - 1) * 32; }
  /** Legacy px size (22…100 on a ~360px grid) expressed as % of the grid width. */
  protected sizePct(gaps: number): number { const px = gaps <= 22 ? 22 : Math.round(22 + ((gaps - 22) / (352 - 22)) * 78); return (px / 360) * 100; }
  protected label(v: number): string { return v === 3 ? 'High' : v === 2 ? 'Medium' : 'Low'; }
  protected band(i: number, l: number): Risk {
    if (i === 3 && l === 3) return 'Critical';
    if ((i === 2 && l === 3) || (i === 3 && l === 2)) return 'High';
    if ((i === 1 && l === 3) || (i === 2 && l === 2) || (i === 3 && l === 1)) return 'Medium';
    return 'Low';
  }
  protected color(b: ImpactBubble): string { return RISK_COLOR[this.band(b.impact, b.likelihood)]; }
  protected riskColor(i: number, l: number): string { return RISK_COLOR[this.band(i, l)]; }

  protected bubTip(ev: PointerEvent, b: ImpactBubble): void {
    this.tip.set(g2TipAt(this.host, ev.clientX, ev.clientY, `${b.gaps} open gaps · ${this.band(b.impact, b.likelihood)}`, `${this.label(b.impact)} impact × ${this.label(b.likelihood)} likelihood · ${this.weightPct(b)}% of risk-weight`));
  }
  protected bubFocus(ev: FocusEvent, b: ImpactBubble): void {
    this.tip.set(g2TipAbove(this.host, ev.target as Element, `${b.gaps} open gaps · ${this.band(b.impact, b.likelihood)}`, `${this.weightPct(b)}% of risk-weight`));
  }
}
