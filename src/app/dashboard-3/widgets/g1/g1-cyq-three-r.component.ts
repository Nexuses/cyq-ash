import { ChangeDetectionStrategy, Component, ElementRef, Input, computed, inject, signal } from '@angular/core';
import { ThreeRLinks } from '../../../widgets/links/three-r.links';
import { CyqIconComponent } from '../../../ui/cyq-icon.component';
import { CountUpDirective } from '../../../ui/interaction.directives';
import { InsightComponent, TechGlyphComponent, VizBarRowComponent, VizLineBarComponent, VizMeterComponent, VizRingComponent, VizSegment } from '../../../ui/viz/viz';
import { endpoint } from '../../../dashboard-2/dash2.model';
import { ExcelWidgetData, ScoreBand, ThreeRSummaryCard, ThreeRTechnologyRow } from '../../../../services/excel-widget-data.service';
import { G1ScopeComponent, G1Scope, G1Tip, G1_TIP_CSS, STATE_TONE, g1Tip, techMatches } from './g1-shared';

type Dim = 'resistance' | 'resilience' | 'readiness';
type State = 'removed' | 'partial' | 'unmitigated';
interface Metrics { riskRemoved: number; partialMitigated: number; unmitigated: number }

/* Same posture tables and fallbacks as Dashboard 2 (a-three-r-combined, legacy cyq-3r-combined-dashboard). */
const TECH_POSTURE: Record<string, Metrics> = {
  ActiveDirectory: { riskRemoved: 58, partialMitigated: 16, unmitigated: 26 }, AntiMalware: { riskRemoved: 60, partialMitigated: 16, unmitigated: 24 },
  AppSec: { riskRemoved: 60, partialMitigated: 15, unmitigated: 25 }, DataSec: { riskRemoved: 58, partialMitigated: 15, unmitigated: 27 },
  EmailSec: { riskRemoved: 57, partialMitigated: 16, unmitigated: 27 }, EndpointSecurity: { riskRemoved: 65, partialMitigated: 14, unmitigated: 21 },
  IAM: { riskRemoved: 58, partialMitigated: 16, unmitigated: 26 }, IPS: { riskRemoved: 59, partialMitigated: 15, unmitigated: 26 },
  Microsegmentation: { riskRemoved: 61, partialMitigated: 14, unmitigated: 25 }, NAC: { riskRemoved: 48, partialMitigated: 19, unmitigated: 33 },
  NGFW: { riskRemoved: 56, partialMitigated: 16, unmitigated: 28 }, RoutersSwitches: { riskRemoved: 49, partialMitigated: 19, unmitigated: 32 },
  SDWAN: { riskRemoved: 54, partialMitigated: 16, unmitigated: 30 }, SWG: { riskRemoved: 55, partialMitigated: 18, unmitigated: 27 },
  SecMon: { riskRemoved: 55, partialMitigated: 17, unmitigated: 28 }, VM: { riskRemoved: 38, partialMitigated: 24, unmitigated: 38 },
  VPN: { riskRemoved: 65, partialMitigated: 13, unmitigated: 22 }, WAF: { riskRemoved: 61, partialMitigated: 15, unmitigated: 24 },
  Wireless: { riskRemoved: 62, partialMitigated: 14, unmitigated: 24 },
  'Aggregate average': { riskRemoved: 58, partialMitigated: 16, unmitigated: 26 }, All: { riskRemoved: 58, partialMitigated: 16, unmitigated: 26 },
};
const DIM_POSTURE: Record<Dim, Metrics> = {
  resistance: { riskRemoved: 62, partialMitigated: 15, unmitigated: 23 },
  resilience: { riskRemoved: 58, partialMitigated: 16, unmitigated: 26 },
  readiness: { riskRemoved: 54, partialMitigated: 18, unmitigated: 28 },
};
/** R identity colours (same series as Dashboard 2). Risk states use the semantic scale. */
const DIM_COLOR: Record<Dim, string> = { resistance: 'var(--cq-accent-2)', resilience: 'var(--cq-accent)', readiness: 'var(--cq-accent-3)' };
const STATE_LABEL: Record<State, string> = { removed: 'Risk removed', partial: 'Partially mitigated', unmitigated: 'Unmitigated' };

const SIZE = 172, STROKE = 12;

@Component({
  selector: 'cq-g1-cyq-three-r',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CyqIconComponent, CountUpDirective, VizRingComponent, VizMeterComponent, VizLineBarComponent, VizBarRowComponent, TechGlyphComponent, InsightComponent, G1ScopeComponent],
  template: `
    <div class="w" (pointerleave)="tip.set(null)">
      @if (part === 'all') {
      <div class="toolbar">
        <span class="cq-label">Integrated across the 3 R's</span>
        <span class="sp"></span>
        <cq-g1-scope (scopeChanged)="onScope($event)" />
      </div>

      <section class="hero-row">
        <!-- Score gauge vs target -->
        <div class="gauge" role="group" [attr.aria-label]="'CyQ score ' + score() + ' of 100, target ' + target">
          <cq-viz-ring [value]="score()" [target]="target" [size]="size" [stroke]="stroke" [tone]="statusTone()" label="CyQ score">
            <svg class="tick" [attr.viewBox]="'0 0 ' + size + ' ' + size" aria-hidden="true">
              <line [attr.x1]="tick().x1" [attr.y1]="tick().y1" [attr.x2]="tick().x2" [attr.y2]="tick().y2" />
            </svg>
            <span class="score" [cqCountUp]="score()"></span>
            <span class="of">CyQ · of 100</span>
          </cq-viz-ring>
          <span class="status" [style.--tone]="statusTone()"><i></i>{{ status() }}</span>
          <div class="gap-scale" (pointermove)="showTip($event, 'Gap to target', score() + ' now → ' + target + ' Leading · ' + gap() + ' pts to close')"
               (pointerleave)="tip.set(null)" tabindex="0" (focus)="showTip($event, 'Gap to target', score() + ' now → ' + target + ' Leading · ' + gap() + ' pts to close')" (blur)="tip.set(null)"
               [attr.aria-label]="gap() + ' points from score ' + score() + ' to target ' + target">
            <span class="gs-track"><span class="gs-fill" [style.width.%]="score()" [style.background]="statusTone()"></span><span class="gs-gap" [style.left.%]="score()" [style.width.%]="gap()"></span><span class="gs-target" [style.left.%]="target"></span></span>
            <span class="gs-cap"><b>{{ gap() }} pts</b> to Leading ({{ target }})</span>
          </div>
        </div>

        <!-- The three R's: 100-unit waffles (removed / partial / unmitigated) -->
        <div class="rs">
          @for (card of cards; track card.key; let ci = $index) {
            <button type="button" class="r cq-anim-host" [class.on]="dim() === card.key" [style.--c]="dimColor(card.key)"
                    [attr.aria-pressed]="dim() === card.key" (click)="selectDim(card.key)" (pointerleave)="hot.set(null); tip.set(null)"
                    [attr.aria-label]="card.label + ': ' + m(card.key).riskRemoved + '% risk removed, ' + m(card.key).partialMitigated + '% partially mitigated, ' + m(card.key).unmitigated + '% unmitigated. Show technology contribution'">
              <span class="r-head"><i class="r-dot"></i><span class="r-name">{{ card.label }}</span>
                @if (dim() === card.key) { <cq-icon name="check" [size]="13" class="r-check" /> }</span>
              <span class="waffle" aria-hidden="true">
                @for (s of waffle(card.key); track $index) {
                  <i [class]="s" [class.dim]="hot()?.dim === card.key && hot()?.state !== s" [style.--d]="$index + ci * 14"
                     (pointerenter)="hoverCell($event, card.key, s)"></i>
                }
              </span>
              <span class="r-stats">
                @for (s of states; track s) {
                  <span class="st" [class.lit]="hot()?.dim === card.key && hot()?.state === s" (pointerenter)="hoverCell($event, card.key, s)">
                    <i [class]="'sw ' + s"></i><b>{{ val(card.key, s) }}%</b><em>{{ short(s) }}</em>
                  </span>
                }
              </span>
            </button>
          }
        </div>
      </section>

      <!-- Technology contribution for the selected R -->
      }
      <section class="contrib" [class.solo]="part === 'battery'">
        @if (part === 'all') {
        <div class="list">
          <header class="lh">
            <span class="cq-label">{{ activeLabel() }} · technology contribution</span>
            <span class="hint">share of {{ activeLabel().toLowerCase() }} score</span>
          </header>
          @for (r of visibleRows(); track r.technology) {
            <cq-viz-bar-row [tech]="r.technology" [label]="r.technology" [sub]="'effective ' + r.effective + '%'"
              [value]="r.pct + '%'" [pct]="r.bar" [tone]="activeColor()" [active]="selTech() === r.technology"
              (pick)="selectTech(r.technology)" />
          }
          @if (ranked().length > 6) {
            <button type="button" class="more" (click)="showAll.set(!showAll())" [attr.aria-expanded]="showAll()">
              <cq-icon [name]="showAll() ? 'chevron-down' : 'chevron-right'" [size]="13" />
              {{ showAll() ? 'Show top 6 technologies' : 'Show all ' + ranked().length + ' technologies' }}
            </button>
          }
        </div>
        }

        @if (drillRow(); as row) {
          <div class="drill" aria-live="polite">
            <div class="d-head">
              <span class="d-mark" [style.color]="activeColor()">
                @if (selTech()) { <cq-tech-glyph [tech]="row.technology" [size]="20" /> } @else { <cq-icon name="layers" [size]="18" /> }
              </span>
              <div class="d-titles">
                <span class="cq-label">{{ selTech() ? 'Selected technology' : 'All technologies' }}</span>
                <strong>{{ row.technology }}</strong>
              </div>
              @if (selTech()) {
                <button type="button" class="cq-btn is-icon cq-anim-host" (click)="selectTech(selTech())" aria-label="Clear technology"><cq-icon name="close" [size]="13" /></button>
              }
            </div>
            <span class="cq-label sub">{{ activeLabel() }} risk battery</span>
            <cq-viz-meter variant="lines" [segments]="battery()" unit="%" [height]="40" [legend]="false" />
            <span class="cq-label sub">Effective score by R</span>
            <div class="prof">
              @for (card of cards; track card.key) {
                <div class="pr" [class.on]="dim() === card.key" [style.--c]="dimColor(card.key)"
                     (pointermove)="showTip($event, row.technology + ' · ' + card.label, 'Effective ' + band(row, card.key).effective + '% · coverage ' + band(row, card.key).coverage + '%')"
                     (pointerleave)="tip.set(null)">
                  <span class="pr-n">{{ card.label }}</span>
                  <cq-viz-line-bar class="pr-bar" [pct]="band(row, card.key).effective" [tone]="dimColor(card.key)" [height]="10" />
                  <b>{{ band(row, card.key).effective }}%</b>
                </div>
              }
            </div>
          </div>
        }
      </section>

      @if (part === 'all') {
      <cq-insight eyebrow="Gap to target" [tone]="statusTone()">
        <b>{{ gap() }} points</b> separate you from Leading ({{ target }}), estimated at <b>{{ budget }}</b>; {{ weakest().label }} carries the most unmitigated risk ({{ weakest().value }}%).
      </cq-insight>
      }

      @if (tip(); as t) { <div class="g1-tip" [style.left.px]="t.x" [style.top.px]="t.y"><strong>{{ t.title }}</strong>{{ t.text }}</div> }
    </div>
  `,
  styles: [G1_TIP_CSS, `
    :host { display: block; position: relative; min-width: 0; height: 100%; box-sizing: border-box; }
    .w { display: flex; flex-direction: column; gap: var(--cq-s4); min-width: 0; height: 100%; box-sizing: border-box; }
    .toolbar { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }
    .sp { flex: 1; }

    .hero-row { display: grid; grid-template-columns: 1fr; gap: var(--cq-s4); align-items: center; }
    @container w2 (min-width: 620px) { .hero-row { grid-template-columns: 184px minmax(0, 1fr); } }

    .gauge { display: flex; flex-direction: column; align-items: center; gap: 8px; }
    .tick { position: absolute; inset: 0; width: 100%; height: 100%; overflow: visible; pointer-events: none; }
    .tick line { stroke: var(--cq-accent); stroke-width: 3; stroke-linecap: round; }
    .score { font: 700 44px/1 var(--cq-font-sans); letter-spacing: -.03em; font-variant-numeric: tabular-nums; color: var(--cq-text); }
    .of { font: var(--cq-text-label); letter-spacing: .08em; text-transform: uppercase; color: var(--cq-text-3); margin-top: 4px; }
    .status { display: inline-flex; align-items: center; gap: 6px; margin-top: -18px; padding: 3px 10px; border-radius: var(--cq-r-pill);
              background: color-mix(in srgb, var(--tone) 14%, transparent); color: var(--tone); font: 700 12px/1.3 var(--cq-font-sans); }
    .status i { width: 6px; height: 6px; border-radius: 50%; background: var(--tone); }
    .gap-scale { width: 100%; max-width: 196px; display: flex; flex-direction: column; gap: 5px; outline: none; border-radius: var(--cq-r-chip); cursor: default; }
    .gap-scale:focus-visible { outline: 2px solid var(--cq-accent); outline-offset: 3px; }
    .gs-track { position: relative; height: 8px; border-radius: var(--cq-r-chip); background: var(--cq-surface-3); }
    .gs-fill { position: absolute; left: 0; top: 0; bottom: 0; border-radius: var(--cq-r-chip); transform-origin: left; animation: g1grow var(--cq-d-draw) var(--cq-ease) both; }
    .gs-gap { position: absolute; top: 0; bottom: 0; background: repeating-linear-gradient(-55deg, var(--cq-accent) 0 2px, transparent 2px 5px); opacity: .55; border-radius: 0 var(--cq-r-chip) var(--cq-r-chip) 0; }
    .gs-target { position: absolute; top: -4px; bottom: -4px; width: 3px; margin-left: -1.5px; border-radius: 2px; background: var(--cq-accent); }
    .gs-cap { font: var(--cq-text-small); color: var(--cq-text-3); text-align: center; }
    .gs-cap b { color: var(--cq-text); font-variant-numeric: tabular-nums; }
    @keyframes g1grow { from { transform: scaleX(0); } }

    .rs { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 6px; min-width: 0; }
    .r { --c: var(--cq-accent); display: flex; flex-direction: column; gap: 10px; min-width: 0; padding: 10px; border-radius: var(--cq-r-inner);
         border: 1px solid transparent; background: var(--cq-surface-2); text-align: left; cursor: pointer; font: inherit; color: inherit;
         transition: border-color var(--cq-d-base) var(--cq-ease), background-color var(--cq-d-base) var(--cq-ease); }
    .r:hover { border-color: var(--cq-border-strong); }
    .r.on { border-color: color-mix(in srgb, var(--c) 55%, transparent); background: color-mix(in srgb, var(--c) 8%, var(--cq-surface-2)); }
    .r:focus-visible { outline: 2px solid var(--cq-accent); outline-offset: 2px; }
    .r-head { display: flex; align-items: center; gap: 7px; min-width: 0; }
    .r-dot { width: 8px; height: 8px; border-radius: 50%; background: var(--c); flex: none; }
    .r-name { font: var(--cq-text-title); font-size: 13px; color: var(--cq-text); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    .r-check { margin-left: auto; color: var(--c); flex: none; }
    .waffle { display: grid; grid-template-columns: repeat(10, minmax(0, 1fr)); gap: 2px; width: 100%; max-width: 150px; align-self: center; }
    .waffle i { aspect-ratio: 1; border-radius: 28%; animation: g1pop 420ms var(--cq-ease) both; animation-delay: calc(var(--d) * 5ms); transition: opacity var(--cq-d-fast) var(--cq-ease); }
    .waffle i.removed { background: var(--cq-good); }
    .waffle i.partial { background: repeating-linear-gradient(-55deg, var(--cq-medium) 0 1.5px, transparent 1.5px 3.5px); box-shadow: inset 0 0 0 1px color-mix(in srgb, var(--cq-medium) 60%, transparent); }
    .waffle i.unmitigated { background: color-mix(in srgb, var(--cq-critical) 22%, transparent); box-shadow: inset 0 0 0 1px color-mix(in srgb, var(--cq-critical) 45%, transparent); }
    .waffle i.dim { opacity: .18; }
    @keyframes g1pop { from { opacity: 0; transform: scale(.3); } }
    .r-stats { display: flex; justify-content: space-between; gap: 4px; flex-wrap: wrap; }
    .st { display: inline-flex; align-items: center; gap: 4px; padding: 2px 4px; border-radius: var(--cq-r-chip); transition: background-color var(--cq-d-fast) var(--cq-ease); }
    .st.lit { background: var(--cq-surface-3); }
    .st b { font: 700 12px/1 var(--cq-font-mono); font-variant-numeric: tabular-nums; color: var(--cq-text); }
    .st em { font: var(--cq-text-data); font-style: normal; color: var(--cq-text-3); }
    .sw { width: 8px; height: 8px; border-radius: 2px; flex: none; }
    .sw.removed { background: var(--cq-good); }
    .sw.partial { background: repeating-linear-gradient(-55deg, var(--cq-medium) 0 1.5px, transparent 1.5px 3px); box-shadow: inset 0 0 0 1px var(--cq-medium); }
    .sw.unmitigated { box-shadow: inset 0 0 0 1.5px var(--cq-critical); }
    @container w2 (max-width: 459px) { .r { padding: 10px 8px; } .st em { display: none; } .r-stats { justify-content: flex-start; } }

    .contrib { display: grid; grid-template-columns: 1fr; gap: var(--cq-s4); }
    @container w2 (min-width: 600px) { .contrib { grid-template-columns: minmax(0, 1.25fr) minmax(0, 1fr); align-items: start; } }
    .list { display: flex; flex-direction: column; gap: 2px; min-width: 0; }
    .lh { display: flex; align-items: baseline; justify-content: space-between; gap: 8px; flex-wrap: wrap; margin-bottom: 4px; }
    .hint { font: var(--cq-text-data); color: var(--cq-text-3); }
    .more { align-self: flex-start; display: inline-flex; align-items: center; gap: 4px; margin-top: 4px; padding: 5px 8px; margin-left: -8px; border: 0; border-radius: var(--cq-r-chip);
            background: transparent; color: var(--cq-accent); font: 600 12px/1 var(--cq-font-sans); cursor: pointer; }
    .more:hover { background: var(--cq-accent-soft); }
    .more:focus-visible { outline: 2px solid var(--cq-accent); }

    .drill { display: flex; flex-direction: column; gap: 10px; padding: var(--cq-s4); border-radius: var(--cq-r-inner); background: var(--cq-surface-2); min-width: 0; }
    .d-head { display: flex; align-items: center; gap: 10px; }
    .d-mark { display: grid; place-items: center; width: 36px; height: 36px; border-radius: var(--cq-r-chip); background: color-mix(in srgb, currentColor 14%, transparent); flex: none; }
    .d-titles { display: flex; flex-direction: column; min-width: 0; flex: 1; }
    .d-titles strong { font: 600 16px/1.25 var(--cq-font-sans); color: var(--cq-text); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    .sub { margin-top: 4px; }
    .prof { display: flex; flex-direction: column; gap: 6px; }
    .pr { --c: var(--cq-accent); display: grid; grid-template-columns: minmax(72px, 88px) minmax(0, 1fr) 46px; align-items: center; gap: 8px; opacity: .7; transition: opacity var(--cq-d-fast) var(--cq-ease); }
    .pr.on, .pr:hover { opacity: 1; }
    .pr-n { font: var(--cq-text-small); color: var(--cq-text-2); }
    .pr-bar { grid-column: 2; min-width: 0; }
    .pr b { font: 600 12px/1 var(--cq-font-mono); color: var(--cq-text); text-align: right; font-variant-numeric: tabular-nums; }
    .contrib.solo { grid-template-columns: 1fr; padding-bottom: var(--cq-s4); box-sizing: border-box; }
    .contrib.solo .drill {
      padding: var(--cq-s4);
      padding-bottom: var(--cq-s5);
      background: var(--cq-surface-2);
      border-radius: var(--cq-r-inner);
      border: 1px solid var(--cq-border);
      gap: 12px;
      min-height: 0;
    }
    .contrib.solo .prof { padding-bottom: 2px; }
    .contrib.solo .pr { grid-template-columns: minmax(72px, 88px) minmax(0, 1fr) 46px; row-gap: 4px; }
    .contrib.solo .pr b { font-size: 13px; padding-right: 2px; }
    @media (prefers-reduced-motion: reduce) { .waffle i, .gs-fill, .pr-f { animation: none; } }
  `],
})
export class G1CyqThreeRComponent {
  /** Dashboard widget split: 'battery' = the selected-technology risk battery + effective score by R (CyQ-3R-5-TCS). */
  @Input() part: 'all' | 'battery' = 'all';
  private readonly links = inject(ThreeRLinks);
  private readonly host = inject(ElementRef).nativeElement as HTMLElement;
  private readonly data = endpoint<ExcelWidgetData>('3r-threat-posture');
  private readonly rows: ThreeRTechnologyRow[] = this.data?.rows ?? [];
  protected readonly cards: ThreeRSummaryCard[] = this.data?.summaryCards ?? [];
  protected readonly target = this.data?.targetScore || 93;
  protected readonly budget = this.data?.budgetNeeded || '$120k';
  protected readonly size = SIZE;
  protected readonly stroke = STROKE;
  protected readonly states: State[] = ['removed', 'partial', 'unmitigated'];

  /** Shared with the other 3 R widgets: the R and the technology (same key as the pie: the row's technology name; '' = all). */
  protected readonly dim = this.links.r;
  protected readonly selTech = this.links.tech;
  protected readonly showAll = signal(false);
  protected readonly hot = signal<{ dim: Dim; state: State } | null>(null);
  protected readonly tip = signal<G1Tip | null>(null);

  /* ---- score (same logic as Dashboard 2) ---- */
  protected readonly score = computed(() => {
    if (this.data?.cyqScore !== undefined && this.data?.cyqScore !== null) return this.data.cyqScore;
    if (!this.cards.length) return 71;
    const product = this.cards.map(c => Math.max(1, c.value)).reduce((a, v) => a * v, 1);
    return Math.round(Math.pow(product, 1 / this.cards.length));
  });
  protected readonly status = computed(() => {
    if (this.data?.cyqStatus) return this.data.cyqStatus;
    const s = this.score();
    return s >= 80 ? 'Leading' : s >= 70 ? 'Strong' : s >= 50 ? 'Moderate' : 'Needs Improvement';
  });
  protected readonly statusTone = computed(() => {
    const s = this.score();
    return s >= 80 ? 'var(--cq-good)' : s >= 70 ? 'var(--cq-low)' : s >= 50 ? 'var(--cq-medium)' : 'var(--cq-high)';
  });
  protected readonly gap = computed(() => Math.max(0, this.target - this.score()));
  protected readonly tick = computed(() => {
    const c = SIZE / 2, r = SIZE / 2 - STROKE / 2 - 2;
    const a = ((135 + 270 * Math.min(100, this.target) / 100) * Math.PI) / 180;
    const p = (rr: number) => ({ x: c + rr * Math.cos(a), y: c + rr * Math.sin(a) });
    const i = p(r - 10), o = p(r + 10);
    return { x1: i.x, y1: i.y, x2: o.x, y2: o.y };
  });

  /* ---- 3 R metrics ---- */
  protected m(d: Dim): Metrics {
    if (DIM_POSTURE[d]) return DIM_POSTURE[d];
    const card = this.cards.find(c => c.key === d);
    const rem = Math.max(20, Math.min(85, Math.round(card?.value || 58)));
    const part = Math.max(10, Math.min(30, Math.round((100 - rem) * 0.38)));
    return { riskRemoved: rem, partialMitigated: part, unmitigated: Math.max(5, 100 - rem - part) };
  }
  protected val(d: Dim, s: State): number {
    const m = this.m(d);
    return s === 'removed' ? m.riskRemoved : s === 'partial' ? m.partialMitigated : m.unmitigated;
  }
  protected short(s: State): string { return s === 'removed' ? 'removed' : s === 'partial' ? 'partial' : 'open'; }
  protected waffle(d: Dim): State[] {
    const m = this.m(d);
    return Array.from({ length: 100 }, (_, i) => (i < m.riskRemoved ? 'removed' : i < m.riskRemoved + m.partialMitigated ? 'partial' : 'unmitigated'));
  }
  protected readonly weakest = computed(() => {
    let best = { label: '', value: -1 };
    for (const c of this.cards) { const u = this.m(c.key).unmitigated; if (u > best.value) best = { label: c.label, value: u }; }
    return best;
  });
  protected dimColor(d: Dim): string { return DIM_COLOR[d]; }
  protected readonly activeColor = computed(() => DIM_COLOR[this.dim()]);
  protected readonly activeLabel = computed(() => this.cards.find(c => c.key === this.dim())?.label ?? 'Resistance');

  /* ---- technology contribution (the D2 pie's slice shares, as ranked rows) ---- */
  protected readonly ranked = computed(() => {
    const d = this.dim();
    const total = this.rows.reduce((s, r) => s + r[d].effective, 0) || 1;
    const list = this.rows.map(r => ({ technology: r.technology, effective: r[d].effective, pct: Math.round((r[d].effective / total) * 100) }))
      .sort((a, b) => b.effective - a.effective);
    const max = list[0]?.effective || 1;
    return list.map(r => ({ ...r, bar: (r.effective / max) * 100 }));
  });
  protected readonly visibleRows = computed(() => {
    const all = this.ranked();
    if (this.showAll()) return all;
    const top = all.slice(0, 6);
    const sel = this.selTech();
    const extra = sel && !top.some(r => r.technology === sel) ? all.filter(r => r.technology === sel) : [];
    return [...top, ...extra];
  });
  private readonly aggregate = computed<ThreeRTechnologyRow | null>(() => {
    if (!this.rows.length) return null;
    const avg = (d: Dim): ScoreBand => ({
      effective: Math.round(this.rows.reduce((s, r) => s + r[d].effective, 0) / this.rows.length),
      coverage: Math.round(this.rows.reduce((s, r) => s + r[d].coverage, 0) / this.rows.length),
      color: '',
    });
    return { technology: 'Aggregate average', resistance: avg('resistance'), resilience: avg('resilience'), readiness: avg('readiness') };
  });
  protected readonly drillRow = computed(() => this.rows.find(r => r.technology === this.selTech()) ?? this.aggregate());
  protected band(row: ThreeRTechnologyRow, d: Dim): ScoreBand { return row[d]; }
  private techMetrics(row: ThreeRTechnologyRow): Metrics {
    const raw = (row?.technology || '').replace(/[\s&-]+/g, '').toLowerCase();
    for (const [k, m] of Object.entries(TECH_POSTURE)) if (k.replace(/[\s&-]+/g, '').toLowerCase() === raw) return m;
    const rem = Math.max(20, Math.min(85, Math.round(row[this.dim()].effective || 58)));
    const part = Math.max(10, Math.min(30, Math.round((100 - rem) * 0.38)));
    return { riskRemoved: rem, partialMitigated: part, unmitigated: Math.max(5, 100 - rem - part) };
  }
  protected readonly battery = computed<VizSegment[]>(() => {
    const row = this.drillRow();
    if (!row) return [];
    const m = this.techMetrics(row);
    return [
      { key: 'rem', label: STATE_LABEL.removed, value: m.riskRemoved, tone: STATE_TONE.removed, tickKind: 'block' },
      { key: 'partial', label: STATE_LABEL.partial, value: m.partialMitigated, tone: STATE_TONE.partial, tickKind: 'lines' },
      { key: 'unmitigated', label: STATE_LABEL.unmitigated, value: m.unmitigated, tone: STATE_TONE.unmitigated, tickKind: 'grey' },
    ];
  });

  /* ---- interactions ---- */
  protected selectDim(d: Dim): void { this.dim.set(d); }
  protected selectTech(t: string): void { this.selTech.set(this.selTech() === t ? '' : t); }
  protected onScope(s: G1Scope): void {
    if (!s.tech) { this.selTech.set(''); return; }
    const match = this.rows.find(r => techMatches(r.technology, s.tech, s.label));
    this.selTech.set(match?.technology ?? '');
  }
  protected hoverCell(ev: Event, d: Dim, s: State): void {
    this.hot.set({ dim: d, state: s });
    const card = this.cards.find(c => c.key === d);
    this.tip.set(g1Tip(this.host, ev, `${card?.label ?? d} · ${STATE_LABEL[s]}`, `${this.val(d, s)}% of ${card?.label.toLowerCase() ?? d} risk`));
  }
  protected showTip(ev: Event, title: string, text: string): void { this.tip.set(g1Tip(this.host, ev, title, text)); }
}
