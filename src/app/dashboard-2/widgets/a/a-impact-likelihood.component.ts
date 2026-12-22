import { ChangeDetectionStrategy, Component, ElementRef, HostListener, Input, computed, inject, signal } from '@angular/core';
import { CyqIconComponent } from '../../../ui/cyq-icon.component';
import { CountUpDirective } from '../../../ui/interaction.directives';
import { EXCEL_EXEC_VOICES_BY_CATEGORY, ExcelControlVoice } from '../../../../services/excel-exec-voice-database';
import { GroupedGapCategory, ImpactBubble, ImpactLikelihoodWidgetComponent } from '../../../../components/widgets/impact-likelihood-widget.component';
import { AScopeSelectComponent, AVoicePanelComponent, ScopeChange, prefersReducedMotion } from './a-shared';

type Risk = 'Critical' | 'High' | 'Medium' | 'Low';
interface Tip { x: number; y: number; title: string; text: string }

/**
 * The legacy widget keeps its bubble dataset inline (9 cells, one per impact × likelihood pair).
 * Read that exact array from a legacy instance instead of duplicating ~8k lines of data.
 */
const LEGACY_BUBBLES: ImpactBubble[] = (new ImpactLikelihoodWidgetComponent() as unknown as { bubbles: ImpactBubble[] }).bubbles;

const RISK_COLOR: Record<Risk, string> = {
  Critical: 'var(--cq-critical)', High: 'var(--cq-high)', Medium: 'var(--cq-medium)', Low: 'var(--cq-low)',
};

@Component({
  selector: 'cq-a-impact-likelihood',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CyqIconComponent, CountUpDirective, AScopeSelectComponent, AVoicePanelComponent],
  template: `
    <div class="w">
      <div class="toolbar">
        <span class="sp"></span>
        <cq-a-scope (scopeChanged)="onScope($event)" />
      </div>

      <div class="board" [class.has-detail]="!!selected()">
        <div class="graph">
          <div class="plot">
            <span class="axis-y">Impact →</span>
            <div class="grid" (pointerleave)="tip.set(null)">
              <div class="cells" aria-hidden="true">
                @for (c of cells; track c.key) {
                  <span class="cell" [style.grid-column]="c.l" [style.grid-row]="4 - c.i" [style.--c]="riskColor(c.i, c.l)"></span>
                }
              </div>
              <span class="zone-lbl act">act now</span>
              <span class="zone-lbl watch">watch</span>
              <span class="tick ty" style="bottom: 18%">Low</span><span class="tick ty" style="bottom: 50%">Med</span><span class="tick ty" style="bottom: 82%">High</span>
              <span class="tick tx" style="left: 18%">Low</span><span class="tick tx" style="left: 50%">Med</span><span class="tick tx" style="left: 82%">High</span>

              @for (b of bubbles; track b.id; let bi = $index) {
                <button type="button" class="bubble" [class.on]="selected()?.id === b.id" [class.off]="!!selected() && selected()?.id !== b.id"
                        [style.left.%]="xPercent(b.likelihood)" [style.bottom.%]="yPercent(b.impact)"
                        [style.width.px]="bubbleSize(b.gaps)" [style.height.px]="bubbleSize(b.gaps)"
                        [style.--c]="color(b)" [style.--i]="bi"
                        [attr.aria-pressed]="selected()?.id === b.id"
                        [attr.aria-label]="b.gaps + ' open gaps (' + riskLevel(b.impact, b.likelihood) + ' risk)'"
                        (click)="selectBubble(b)"
                        (pointermove)="showTip($event, b.gaps + ' open gaps', riskLevel(b.impact, b.likelihood) + ' risk · ' + label(b.impact) + ' impact × ' + label(b.likelihood) + ' likelihood · ' + riskWeightPct(b) + '% of risk-weight')">
                  <span class="num" [class.small]="bubbleSize(b.gaps) < 30">{{ b.gaps }}</span>
                </button>
              }
            </div>
          </div>
          <span class="axis-x">Likelihood →</span>

          <div class="legend">
            <p><b class="t watch">Watch (bottom-left)</b> — low impact and low likelihood: unlikely, and limited harm if it happens — keep an eye on it rather than act.</p>
            <p><b class="t act">Act now (top-right)</b> — high impact and high likelihood: most likely to be exploited and most damaging if it is — close these first.</p>
            <p class="full"><b class="t">Bubble size</b> = how much open risk sits in that cell — the more, and the heavier, the gaps, the bigger the bubble.</p>
          </div>
        </div>

        @if (selected(); as b) {
          <aside class="detail" [style.--c]="color(b)" role="region" [attr.aria-label]="riskLevel(b.impact, b.likelihood) + ' risk zone detail'">
            <header class="dh">
              <div class="dt">
                <span class="cq-label rk">{{ riskLevel(b.impact, b.likelihood) }} risk</span>
                <h4>{{ riskLevel(b.impact, b.likelihood) }} risk zone</h4>
                <span class="cnt">{{ b.gaps }} open gaps</span>
              </div>
              <span class="band">{{ label(b.impact) }} × {{ label(b.likelihood) }}</span>
              <button type="button" class="cq-btn is-icon cq-anim-host" (click)="selectBubble(b)" aria-label="Close detail"><cq-icon name="close" [size]="14" /></button>
            </header>

            <div class="qb pos">
              <div class="cellpos">
                <div class="cellrb">{{ riskLevel(b.impact, b.likelihood) }}</div>
                <div class="cellil">{{ label(b.impact) }} impact × {{ label(b.likelihood) }} likelihood</div>
              </div>
              <div class="qgap">
                <div class="qgt"><b [cqCountUp]="b.gaps"></b> open gaps</div>
                <div class="qgt2">{{ riskWeightPct(b) }}% of total risk-weight sits in this zone</div>
                <div class="rw"><span [style.width.%]="riskWeightPct(b)"></span></div>
              </div>
            </div>

            <div class="qb">
              <span class="cq-label">How long it has been open</span>
              <div class="chips">
                <span class="pchip fr">Fresh <b>{{ b.fresh }}</b></span>
                <span class="pchip rec">Recurring <b>{{ b.recurring }}</b></span>
                <span class="pchip chr">Chronic <b>{{ b.chronic }}</b></span>
              </div>
            </div>

            <div class="qb">
              <span class="cq-label">Effort &amp; cost to close @if (selectedGapCategory()) { <em>({{ selectedGapCategory() }})</em> }</span>
              <div class="costs">
                <div class="cost"><span class="cq-label">Effort</span><b [cqCountUp]="displayEffort(b)" suffix=" md"></b></div>
                <div class="cost"><span class="cq-label">Opex</span><b class="opex" [cqCountUp]="displayOpex(b)" prefix="$" suffix="k"></b></div>
                <div class="cost"><span class="cq-label">Capex</span><b class="capex" [cqCountUp]="displayCapex(b)" prefix="$" suffix="k"></b></div>
              </div>
            </div>

            <div class="qb">
              <span class="cq-label">Engines contributing to this risk</span>
              <div class="chips">
                @for (e of visibleEngines(b); track e.name) {
                  <span class="cq-chip eng"><cq-icon name="network" [size]="12" />{{ e.name }} <b>{{ e.count }}</b></span>
                }
                @if (b.engines.length > 5) {
                  <button type="button" class="cq-chip more" (click)="showAllEngines.set(!showAllEngines())" [title]="showAllEngines() ? 'Show top 5 engines' : 'Show all engines'">
                    {{ showAllEngines() ? '−' : '+' + (b.engines.length - 5) }}
                  </button>
                }
              </div>
            </div>

            <div class="qb">
              <span class="cq-label">Open gaps — risk cut if closed</span>
              <div class="gaps">
                @for (g of groupedGaps(); track g.heading; let gi = $index) {
                  <div class="gap" role="button" tabindex="0" [class.on]="selectedGapCategory() === g.heading" [style.--i]="gi"
                       [attr.aria-pressed]="selectedGapCategory() === g.heading"
                       (click)="onGapRowClick(g.heading)" (keydown.enter)="onGapRowClick(g.heading)" (keydown.space)="onGapRowClick(g.heading); $event.preventDefault()">
                    <span class="gc">{{ g.count }}</span>
                    <b class="gh">{{ g.heading }}</b>
                    @if (userRole === 'ciso') {
                      <button type="button" class="cq-btn is-icon cq-anim-host redirect" (click)="openVoice(g.heading, $event)" [title]="'Open Executive Voice Database for ' + g.heading" [attr.aria-label]="'Open executive voice for ' + g.heading">
                        <cq-icon name="arrow-up-right" [size]="12" />
                      </button>
                    }
                    <span class="cq-chip cut">cuts {{ g.maxCut }} risk</span>
                    <span class="cq-chip age">Fresh</span>
                  </div>
                }
              </div>
            </div>

            <div class="shlink"><cq-icon name="wrench" [size]="14" />Open in Remediation dashboard →</div>
          </aside>
        }
      </div>

      @if (tip(); as t) {
        <div class="cq-tooltip tip" [style.left.px]="t.x" [style.top.px]="t.y"><strong>{{ t.title }}</strong>{{ t.text }}</div>
      }
      @if (voiceCategory(); as cat) {
        <cq-a-voice-panel [category]="cat" mode="exec" [showAge]="true" [showCategory]="true" [resolve]="resolveVoice" (closed)="closeVoice()" />
      }
    </div>
  `,
  styles: [`
    :host { display: block; position: relative; min-width: 0; padding-bottom: var(--cq-s5); box-sizing: border-box; }
    .w { display: flex; flex-direction: column; gap: var(--cq-s4); min-width: 0; }
    .toolbar { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }
    .sp { flex: 1; }

    .board { display: grid; grid-template-columns: 1fr; gap: var(--cq-s4); align-items: start; }
    @container w2 (min-width: 900px) { .board.has-detail { grid-template-columns: minmax(0, 1.15fr) minmax(340px, 1fr); } }
    .graph { display: flex; flex-direction: column; min-width: 0; width: 100%; }
    .board:not(.has-detail) .graph { max-width: 940px; margin: 0 auto; }
    .plot { display: flex; align-items: stretch; gap: 8px; }
    .axis-y { writing-mode: vertical-rl; transform: rotate(180deg); text-align: center; font: var(--cq-text-label); letter-spacing: .08em; text-transform: uppercase; color: var(--cq-text-3); }
    .axis-x { align-self: center; margin-top: 22px; font: var(--cq-text-label); letter-spacing: .08em; text-transform: uppercase; color: var(--cq-text-3); }
    .grid {
      position: relative; flex: 1; min-width: 0;
      aspect-ratio: 1.35; min-height: 280px; max-height: 520px; border-radius: var(--cq-r-inner); border: 1px solid var(--cq-border); background: var(--cq-surface-2);
    }
    .cells { position: absolute; inset: 0; display: grid; grid-template-columns: repeat(3, 1fr); grid-template-rows: repeat(3, 1fr); border-radius: inherit; overflow: hidden; }
    .cell { --c: var(--cq-accent); background: color-mix(in srgb, var(--c) 8%, transparent); border: 1px dashed var(--cq-border); margin: -0.5px; }
    .zone-lbl { position: absolute; font: var(--cq-text-label); letter-spacing: .1em; text-transform: uppercase; pointer-events: none; }
    .zone-lbl.act { top: 10px; right: 12px; color: var(--cq-critical); }
    .zone-lbl.watch { bottom: 10px; left: 12px; color: var(--cq-text-3); }
    .tick { position: absolute; font: var(--cq-text-data); font-size: 10px; color: var(--cq-text-3); pointer-events: none; }
    .tick.ty { left: 8px; transform: translateY(50%); }
    .tick.tx { bottom: -18px; transform: translateX(-50%); }
    .bubble {
      --c: var(--cq-accent); --bs-button-radius-soft: 50%;
      position: absolute; transform: translate(-50%, 50%); border-radius: 50%; border: 0; padding: 0; cursor: pointer;
      display: grid; place-items: center; z-index: 1;
      background: radial-gradient(circle at 35% 30%, color-mix(in srgb, var(--c) 70%, var(--cq-text-inverse)), var(--c) 70%);
      box-shadow: 0 0 0 4px color-mix(in srgb, var(--c) 18%, transparent), 0 10px 26px -10px var(--c);
      animation: bub-in 650ms var(--cq-ease-spring) both; animation-delay: calc(var(--i) * 60ms);
      transition: transform var(--cq-d-base) var(--cq-ease-spring), opacity var(--cq-d-base) var(--cq-ease), box-shadow var(--cq-d-base) var(--cq-ease);
    }
    @keyframes bub-in { from { opacity: 0; transform: translate(-50%, 50%) scale(.2); } }
    .bubble:hover, .bubble:focus-visible { transform: translate(-50%, 50%) scale(1.08); z-index: 3; box-shadow: 0 0 0 6px color-mix(in srgb, var(--c) 26%, transparent), 0 14px 30px -10px var(--c); }
    .bubble:focus-visible { outline: 2px solid var(--cq-text); outline-offset: 3px; }
    .bubble.on { z-index: 2; box-shadow: 0 0 0 3px var(--cq-surface-solid), 0 0 0 5px var(--c), 0 14px 34px -10px var(--c); }
    .bubble.off { opacity: .45; }
    .num { font: 800 14px/1 var(--cq-font-sans); font-variant-numeric: tabular-nums; color: var(--cq-text-inverse); }
    .num.small { font-size: 10px; }
    .legend { display: grid; grid-template-columns: 1fr; gap: 8px; margin-top: var(--cq-s4); padding: var(--cq-s3); border-radius: var(--cq-r-inner); background: var(--cq-surface-2); border: 1px solid var(--cq-border); }
    @container w2 (min-width: 640px) { .legend { grid-template-columns: 1fr 1fr; } .legend .full { grid-column: 1 / -1; } }
    .legend p { margin: 0; font: var(--cq-text-small); color: var(--cq-text-2); }
    .legend .t { color: var(--cq-text); }
    .legend .t.watch { color: var(--cq-low); }
    .legend .t.act { color: var(--cq-critical); }

    .detail {
      --c: var(--cq-accent); display: flex; flex-direction: column; gap: var(--cq-s3); min-width: 0;
      padding: var(--cq-s4); border-radius: var(--cq-r-inner); background: var(--cq-surface-2); border: 1px solid var(--cq-border); border-top: 3px solid var(--c);
      animation: det-in var(--cq-d-slow) var(--cq-ease) both;
    }
    @keyframes det-in { from { opacity: 0; transform: translateY(10px); } }
    .dh { display: flex; align-items: flex-start; gap: 8px; }
    .dh .cq-btn { --bs-button-radius-soft: var(--cq-r-pill); }
    .dt { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 3px; }
    .rk { color: var(--c); }
    .dh h4 { margin: 0; font: var(--cq-text-h1); font-size: 19px; color: var(--cq-text); }
    .cnt { font: var(--cq-text-small); color: var(--cq-text-3); }
    .band { flex: none; font: var(--cq-text-data); font-weight: 800; padding: 4px 10px; border-radius: var(--cq-r-pill); color: var(--c); background: color-mix(in srgb, var(--c) 14%, transparent); border: 1.5px solid color-mix(in srgb, var(--c) 40%, transparent); }
    .qb { display: flex; flex-direction: column; gap: 8px; padding-top: var(--cq-s3); border-top: 1px solid var(--cq-border); }
    .qb em { font-style: normal; color: var(--cq-accent); text-transform: none; letter-spacing: 0; }
    .qb.pos { flex-direction: row; align-items: center; gap: var(--cq-s3); border-top: 0; padding-top: 0; }
    .cellpos { flex: none; padding: 10px 14px; border-radius: var(--cq-r-chip); background: color-mix(in srgb, var(--c) 14%, transparent); border: 1px solid color-mix(in srgb, var(--c) 40%, transparent); }
    .cellrb { font: 800 15px/1.2 var(--cq-font-sans); color: var(--c); }
    .cellil { font: var(--cq-text-data); color: var(--cq-text-2); margin-top: 2px; }
    .qgap { flex: 1; min-width: 0; }
    .qgt { font: var(--cq-text-body); color: var(--cq-text-2); }
    .qgt b { font: var(--cq-text-metric-sm); color: var(--c); font-variant-numeric: tabular-nums; margin-right: 4px; }
    .qgt2 { font: var(--cq-text-small); color: var(--cq-text-3); margin-top: 4px; }
    .rw { height: 6px; margin-top: 8px; border-radius: var(--cq-r-pill); overflow: hidden; }
    .rw { background-image: repeating-linear-gradient(-55deg, var(--cq-border-strong) 0 2px, transparent 2px 7px); }
    .rw span { display: block; height: 100%; background: var(--c); border-radius: var(--cq-r-pill); animation: grow var(--cq-d-draw) var(--cq-ease) both; transform-origin: left; }
    @keyframes grow { from { transform: scaleX(0); } }
    .chips { display: flex; flex-wrap: wrap; gap: 6px; }
    .pchip { display: inline-flex; align-items: center; gap: 6px; height: 26px; padding: 0 10px; border-radius: var(--cq-r-pill); font: var(--cq-text-small); border: 1px solid var(--cq-border); background: var(--cq-surface-2); color: var(--cq-text-2); }
    .pchip b { font-variant-numeric: tabular-nums; color: var(--cq-text); }
    .pchip.fr { border-color: color-mix(in srgb, var(--cq-low) 40%, transparent); }
    .pchip.rec { border-color: color-mix(in srgb, var(--cq-medium) 40%, transparent); }
    .pchip.chr { border-color: color-mix(in srgb, var(--cq-critical) 40%, transparent); }
    .costs { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 8px; }
    .cost { display: flex; flex-direction: column; gap: 6px; padding: 10px 12px; border-radius: var(--cq-r-chip); background: var(--cq-surface-2); border: 1px solid var(--cq-border); min-width: 0; }
    .cost b { font: var(--cq-text-metric-sm); font-size: 19px; font-variant-numeric: tabular-nums; color: var(--cq-text); white-space: nowrap; }
    .cost b.opex { color: var(--cq-accent); }
    .cost b.capex { color: var(--c); }
    .eng b { color: var(--cq-text); }
    .more { --bs-button-radius-soft: var(--cq-r-pill); cursor: pointer; color: var(--cq-accent); }
    .more:focus-visible { outline: 2px solid var(--cq-accent); outline-offset: 1px; }
    .gaps { display: flex; flex-direction: column; gap: 6px; }
    .gap {
      display: flex; align-items: center; gap: 8px; flex-wrap: wrap; padding: 8px 10px; border-radius: var(--cq-r-chip); cursor: pointer;
      background: var(--cq-surface-2); border: 1px solid var(--cq-border); outline: none;
      transition: transform var(--cq-d-base) var(--cq-ease), border-color var(--cq-d-fast) var(--cq-ease), box-shadow var(--cq-d-base) var(--cq-ease);
      animation: cq-rise 400ms var(--cq-ease) both; animation-delay: calc(var(--i) * 40ms);
    }
    .gap:hover { border-color: var(--cq-border-strong); }
    .gap:focus-visible { outline: 2px solid var(--cq-accent); outline-offset: 1px; }
    .gap.on { transform: translateY(-2px); border-color: var(--cq-accent); background: var(--cq-accent-soft); box-shadow: 0 10px 22px -14px var(--cq-accent); }
    .gc { flex: none; min-width: 28px; height: 24px; padding: 0 6px; display: grid; place-items: center; border-radius: var(--cq-r-chip); background: var(--cq-surface-3); font: var(--cq-text-data); font-weight: 700; color: var(--cq-text); font-variant-numeric: tabular-nums; }
    .gh { flex: 1 1 140px; min-width: 0; font: var(--cq-text-small); font-weight: 700; color: var(--cq-text); }
    .redirect { --bs-button-radius-soft: var(--cq-r-pill); width: 24px; height: 24px; color: var(--cq-accent); }
    .cut { color: var(--cq-good); }
    .age { color: var(--cq-low); }
    .shlink { display: inline-flex; align-items: center; gap: 6px; font: var(--cq-text-small); color: var(--cq-text-3); }
    .tip { position: absolute; }
    @container w2 (max-width: 460px) {
      .costs { grid-template-columns: 1fr 1fr; }
      .qb.pos { flex-direction: column; align-items: stretch; }
      .grid { aspect-ratio: 1; min-height: 0; }
    }
  `],
})
export class AImpactLikelihoodComponent {
  /** Legacy input: the executive-voice drill-down is only offered to the CISO role. */
  @Input() userRole: 'ciso' | 'executive' = 'executive';

  private readonly host = inject(ElementRef<HTMLElement>);
  protected readonly bubbles: ImpactBubble[] = LEGACY_BUBBLES;
  protected readonly cells = [1, 2, 3].flatMap(i => [1, 2, 3].map(l => ({ key: `${i}-${l}`, i, l })));
  private readonly totalRiskWeight = this.bubbles.reduce((s, b) => s + b.riskWeight, 0) || 1;

  protected readonly selectedDomain = signal('');
  protected readonly selectedTech = signal('');
  protected readonly selected = signal<ImpactBubble | null>(null);
  protected readonly selectedGapCategory = signal<string | null>(null);
  protected readonly showAllEngines = signal(false);
  protected readonly voiceCategory = signal<string | null>(null);
  protected readonly tip = signal<Tip | null>(null);

  protected readonly groupedGaps = computed(() => { const b = this.selected(); return b ? this.getGroupedGaps(b) : []; });

  @HostListener('document:keydown.escape')
  protected onEsc(): void { if (!this.voiceCategory() && this.selected()) this.selectBubble(this.selected()!); }

  /** Legacy: scope is stored but the bubble dataset is static, so the matrix does not change. */
  protected onScope(scope: ScopeChange): void { this.selectedDomain.set(scope.domain); this.selectedTech.set(scope.tech); }

  protected selectBubble(b: ImpactBubble): void {
    this.selected.set(this.selected()?.id === b.id ? null : b);
    this.showAllEngines.set(false);
    this.voiceCategory.set(null);
    this.selectedGapCategory.set(null);
    this.tip.set(null);
    const host = this.host.nativeElement as HTMLElement;
    if (this.selected() && host.getBoundingClientRect().width < 900) {
      // Stacked layout: bring the in-place detail into view.
      setTimeout(() => host.querySelector('.detail')?.scrollIntoView({ block: 'nearest', behavior: prefersReducedMotion() ? 'auto' : 'smooth' }), 60);
    }
  }
  protected onGapRowClick(heading: string): void { this.selectedGapCategory.set(this.selectedGapCategory() === heading ? null : heading); }
  protected openVoice(heading: string, e: Event): void { e.preventDefault(); e.stopPropagation(); this.voiceCategory.set(heading); }
  protected closeVoice(): void { this.voiceCategory.set(null); this.selectedGapCategory.set(null); }

  /* ---- legacy calculations ---- */
  private selectedGroup(b: ImpactBubble): GroupedGapCategory | null {
    const cat = this.selectedGapCategory();
    return cat ? this.getGroupedGaps(b).find(g => g.heading === cat) || null : null;
  }
  protected displayEffort(b: ImpactBubble): number { const g = this.selectedGroup(b); return !g || !b.gaps ? b.effort : Math.max(1, Math.round(b.effort * (g.count / b.gaps))); }
  protected displayOpex(b: ImpactBubble): number { const g = this.selectedGroup(b); return !g || !b.gaps ? b.opex : Math.max(1, Math.round(b.opex * (g.count / b.gaps))); }
  protected displayCapex(b: ImpactBubble): number { const g = this.selectedGroup(b); return !g || !b.gaps ? b.capex : Math.max(1, Math.round(b.capex * (g.count / b.gaps))); }
  protected riskWeightPct(b: ImpactBubble): string { return ((b.riskWeight / this.totalRiskWeight) * 100).toFixed(1); }
  protected visibleEngines(b: ImpactBubble): Array<{ name: string; count: number }> { return this.showAllEngines() ? b.engines : b.engines.slice(0, 5); }
  protected xPercent(l: number): number { return 18 + (l - 1) * 32; }
  protected yPercent(i: number): number { return 18 + (i - 1) * 32; }
  protected bubbleSize(gaps: number): number {
    if (gaps <= 22) return 22;
    return Math.round(22 + ((gaps - 22) / (352 - 22)) * (100 - 22));
  }
  protected label(v: number): string { return v === 3 ? 'High' : v === 2 ? 'Medium' : 'Low'; }
  protected riskLevel(impact: number, likelihood: number): Risk {
    if (impact === 3 && likelihood === 3) return 'Critical';
    if ((impact === 2 && likelihood === 3) || (impact === 3 && likelihood === 2)) return 'High';
    if ((impact === 1 && likelihood === 3) || (impact === 2 && likelihood === 2) || (impact === 3 && likelihood === 1)) return 'Medium';
    return 'Low';
  }
  protected color(b: ImpactBubble): string { return RISK_COLOR[this.riskLevel(b.impact, b.likelihood)]; }
  protected riskColor(i: number, l: number): string { return RISK_COLOR[this.riskLevel(i, l)]; }

  private getGroupedGaps(b: ImpactBubble): GroupedGapCategory[] {
    if (!b?.gapItems) return [];
    const map = new Map<string, GroupedGapCategory>();
    b.gapItems.forEach((item, idx) => {
      if (!map.has(item.heading)) map.set(item.heading, { heading: item.heading, count: 0, maxCut: item.cut, age: item.age, items: [], expanded: false });
      const cat = map.get(item.heading)!;
      cat.count += 1;
      cat.items.push({ controlId: item.controlId || this.deriveControlId(item.heading, idx), sentence: item.sentence, cut: item.cut, age: item.age });
    });
    return Array.from(map.values());
  }
  private deriveControlId(heading: string, idx: number): string {
    if (heading === 'Capacity & Licensing') return 'CyQ-NGFW-LIC-01';
    const prefix: Record<string, string> = {
      'Threat Prevention & Detection': 'CyQ-TPD', 'Capacity & Licensing': 'CyQ-NGFW-LIC', 'Access & Identity': 'CyQ-IAM', 'Logging & SOC': 'CyQ-LOG',
      'Hardening & Currency': 'CyQ-HARD', 'Policy & Rulebase': 'CyQ-POL', 'SASE / Cloud Delivery': 'CyQ-SASE', 'Backup & Resilience': 'CyQ-BKUP', Cryptography: 'CyQ-CRYPTO',
    };
    const n = (idx % 12) + 1;
    return `${prefix[heading] || 'CyQ-CTRL'}-${n < 10 ? '0' + n : n}`;
  }
  private techFromControlId(id?: string): string {
    if (!id) return 'Security';
    if (id.includes('AM')) return 'AntiMalware';
    if (id.includes('IPS')) return 'IPS';
    if (id.includes('MSEG')) return 'Microseg';
    if (id.includes('NAC')) return 'NAC';
    if (id.includes('NGFW')) return 'NGFW';
    if (id.includes('RTSW')) return 'Routers & Switches';
    if (id.includes('SDWAN')) return 'SD-WAN';
    if (id.includes('SWG')) return 'SWG';
    if (id.includes('VPN')) return 'VPN';
    if (id.includes('WL')) return 'Wireless';
    return 'Security';
  }

  /** Legacy getModalControls(): bubble's own controls first, then the master category, then everything. */
  protected readonly resolveVoice = (query: string): ExcelControlVoice[] => {
    const raw = this.voiceCategory();
    if (!raw) return [];
    const cat = raw.toLowerCase().trim();
    let list: ExcelControlVoice[] = [];
    const b = this.selected();
    if (b?.gapItems?.length) {
      const matches = b.gapItems.filter(i => { const c = (i.heading || '').toLowerCase().trim(); return c === cat || c.includes(cat) || cat.includes(c); });
      if (matches.length) list = matches.map(i => ({ controlId: i.controlId || 'CyQ-CTRL', tech: this.techFromControlId(i.controlId), sentence: i.sentence, category: i.heading }));
    }
    if (!list.length) {
      for (const [key, val] of Object.entries(EXCEL_EXEC_VOICES_BY_CATEGORY)) {
        const k = key.toLowerCase().trim();
        if (k === cat || k.includes(cat) || cat.includes(k)) list.push(...val);
      }
    }
    if (!list.length) list = Object.values(EXCEL_EXEC_VOICES_BY_CATEGORY).flat();
    const seen = new Set<string>();
    list = list.filter(c => (seen.has(c.controlId) ? false : (seen.add(c.controlId), true)));
    const q = query.trim().toLowerCase();
    if (q) return list.filter(i => i.controlId.toLowerCase().includes(q) || i.sentence.toLowerCase().includes(q) || i.tech.toLowerCase().includes(q) || (!!i.category && i.category.toLowerCase().includes(q)));
    return list;
  };

  protected showTip(e: PointerEvent, title: string, text: string): void {
    const r = (this.host.nativeElement as HTMLElement).getBoundingClientRect();
    this.tip.set({ x: e.clientX - r.left, y: e.clientY - r.top, title, text });
  }
}
