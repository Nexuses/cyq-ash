import { ChangeDetectionStrategy, Component, computed, signal } from '@angular/core';
import { CyqIconComponent } from '../../../ui/cyq-icon.component';
import { CountUpDirective } from '../../../ui/interaction.directives';
import { InsightComponent, VizMeterComponent, VizSegment } from '../../../ui/viz/viz';
import { endpoint } from '../../../dashboard-2/dash2.model';
import { G3_CSS, G3_QUAD, G3_TIP, G3Quad, G3Scope, G3ScopeComponent, G3Tippable, fmt1, fmtInt } from './g3-shared';

interface EffortCategory {
  id: string; label: string; icon: string; count: number; gaps: number; man_days: number;
  man_days_percent: number; cost: number; cost_formatted: string; color: string; subtext: string;
}
interface Payload { totalCount: number; totalManDays: number; totalGaps: number; totalCost?: number; totalCostFormatted: string; categories: EffortCategory[] }

const ID_TO_Q: Record<string, G3Quad> = { 'quick-wins': 'qw', 'big-bets': 'bb', 'low-hanging': 'lh', 'backlog': 'bg' };
/** The recommended sequence: act on high risk first (light, then heavy), then low risk. */
const SEQUENCE = ['quick-wins', 'big-bets', 'low-hanging', 'backlog'];

/**
 * D3 · Roadmap by effort. Data + logic: Dashboard 2 C2RoadmapByEffortComponent (endpoint 'roadmap-by-effort').
 * Four quadrants as a numbered route with man-days share bars; click a station to open its detail in place.
 */
@Component({
  selector: 'cq-g3-roadmap-by-effort',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CyqIconComponent, CountUpDirective, VizMeterComponent, InsightComponent, G3ScopeComponent],
  template: `
    <div class="rb">
      <div class="top">
        <div class="hero">
          <span class="cq-metric num" [cqCountUp]="totalManDays"></span>
          <span class="hero-cap"><b>man-days</b> to close {{ fmtInt(totalGaps) }} gaps across {{ fmtInt(totalCount) }} controls · {{ totalCostFormatted }}</span>
        </div>
        <cq-g3-scope [domain]="domain()" [tech]="tech()" (scopeChanged)="onScope($event)" />
      </div>

      <cq-viz-meter [segments]="shareSegs()" unit="% of effort" [height]="12" [legend]="false" [active]="sel()" (pick)="sel.set($event)" />

      <ol class="route" aria-label="Recommended sequence">
        @for (c of ordered(); track c.id; let i = $index; let last = $last) {
          @let open = sel() === c.id;
          <li class="stop" [style.--tone]="look(c.id).tone" [style.--d]="i" [class.open]="open">
            <span class="rail" [class.last]="last" aria-hidden="true"></span>
            <button type="button" class="row cq-anim-host" (click)="sel.set(c.id)" [attr.aria-expanded]="open"
              (pointermove)="show($event, c.label, fmtInt(c.man_days) + ' md · ' + c.man_days_percent + '% of effort · ' + c.gaps + ' gaps')" (pointerleave)="hide()">
              <span class="badge"><cq-icon [name]="look(c.id).icon" [size]="14" /><i class="num">{{ i + 1 }}</i></span>
              <span class="txt"><b>{{ c.label }}</b><small>{{ c.subtext }}</small></span>
              <span class="bar"><i [style.width.%]="c.man_days_percent / maxPct() * 100"></i></span>
              <span class="val num"><b>{{ fmtInt(c.man_days) }}</b><small>{{ c.man_days_percent }}%</small></span>
            </button>
            @if (open) {
              <div class="detail">
                <div class="d-cell">
                  <span class="eyebrow">Open gaps</span>
                  <span class="d-num num"><b>{{ fmtInt(c.gaps) }}</b> of {{ fmtInt(c.count) }} controls</span>
                  <span class="dots" role="img" [attr.aria-label]="c.gaps + ' open of ' + c.count + ' controls'">
                    <i class="fill" [style.width.%]="c.gaps / (c.count || 1) * 100"></i>
                  </span>
                </div>
                <div class="d-cell">
                  <span class="eyebrow">Effort / gap</span>
                  <span class="d-num num"><b>{{ fmt1(c.man_days / (c.gaps || 1)) }}</b> md</span>
                </div>
                <div class="d-cell">
                  <span class="eyebrow">Cost · capex + opex</span>
                  <span class="d-num num"><b>{{ c.cost_formatted }}</b> · {{ pct(c.cost, totalCost) }}% of total</span>
                </div>
              </div>
            }
          </li>
        }
      </ol>

      @if (qw(); as w) {
        <cq-insight eyebrow="Start here">
          Start with the <b>{{ fmtInt(w.gaps) }} Quick Wins</b> ({{ w.subtext.toLowerCase() }}): just {{ w.man_days_percent }}% of the workload, {{ fmtInt(w.man_days) }} of {{ fmtInt(totalManDays) }} man-days.
        </cq-insight>
      }
    </div>
    ${G3_TIP}
  `,
  styles: [G3_CSS + `
    .rb { display: flex; flex-direction: column; gap: var(--cq-s4); }
    .top { display: flex; align-items: flex-start; justify-content: space-between; gap: var(--cq-s3); flex-wrap: wrap; }
    .hero { display: flex; align-items: baseline; gap: 10px; flex-wrap: wrap; }
    .hero-cap { font: var(--cq-text-small); color: var(--cq-text-3); max-width: 28ch; }
    .hero-cap b { color: var(--cq-text); font-weight: 600; }

    .route { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; }
    .stop { position: relative; padding-left: 0; animation: cq-rise 500ms var(--cq-ease) both; animation-delay: calc(var(--d) * 80ms); }
    .rail { position: absolute; left: 22px; top: 38px; bottom: -6px; width: 2px; background: var(--cq-border-strong); }
    .rail.last { display: none; }
    .row { position: relative; width: 100%; display: grid; grid-template-columns: 30px minmax(0, 1.3fr) minmax(56px, 1fr) 54px; align-items: center; gap: 10px;
      padding: 8px; border: 1px solid transparent; border-radius: 12px; background: transparent; text-align: left; cursor: pointer;
      transition: background-color var(--cq-d-fast) var(--cq-ease), border-color var(--cq-d-fast) var(--cq-ease); }
    .row:hover { background: var(--cq-surface-2); }
    .open .row { background: color-mix(in srgb, var(--tone) 9%, var(--cq-surface-2)); border-color: color-mix(in srgb, var(--tone) 35%, transparent); }
    .badge { position: relative; display: grid; place-items: center; width: 30px; height: 30px; border-radius: 50%; color: var(--tone);
      background: var(--cq-surface-solid); box-shadow: inset 0 0 0 1.5px color-mix(in srgb, var(--tone) 60%, transparent); }
    .badge i { position: absolute; right: -4px; bottom: -3px; min-width: 14px; height: 14px; padding: 0 3px; border-radius: 7px; display: grid; place-items: center;
      font: 700 9px/1 var(--cq-font-mono); font-style: normal; color: var(--cq-text-inverse); background: var(--tone); }
    .txt { display: flex; flex-direction: column; min-width: 0; }
    .txt b { font: 600 13px/1.3 var(--cq-font-sans); color: var(--cq-text); }
    .txt small { font: var(--cq-text-data); color: var(--cq-text-3); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    .bar { height: 8px; border-radius: 8px; background: var(--cq-surface-3); overflow: hidden; }
    .bar i { display: block; height: 100%; min-width: 3px; border-radius: 8px; background: var(--tone); transform-origin: left; animation: g3-grow-x 900ms var(--cq-ease) both; animation-delay: calc(var(--d) * 80ms + 200ms); }
    .val { display: flex; flex-direction: column; align-items: flex-end; }
    .val b { font: 600 14px/1.1 var(--cq-font-mono); color: var(--cq-text); }
    .val small { font: var(--cq-text-data); color: var(--cq-text-3); }

    .detail { margin: 4px 0 8px 48px; display: grid; grid-template-columns: 1.4fr 1fr; gap: 10px 14px; padding: 10px 12px; border-radius: 10px; background: var(--cq-surface-2);
      animation: g3-in var(--cq-d-base) var(--cq-ease) both; }
    .d-cell { display: flex; flex-direction: column; gap: 4px; min-width: 0; }
    .d-cell:first-child { grid-column: 1 / -1; }
    .d-num { font: var(--cq-text-small); color: var(--cq-text-3); }
    .d-num b { font: 600 16px/1.1 var(--cq-font-sans); color: var(--cq-text); }
    .dots { position: relative; display: block; height: 8px; border-radius: 8px; overflow: hidden;
      background: repeating-linear-gradient(90deg, var(--cq-surface-3) 0 6px, transparent 6px 8px); }
    .dots .fill { position: absolute; inset: 0 auto 0 0; background: repeating-linear-gradient(90deg, var(--tone) 0 6px, transparent 6px 8px);
      transform-origin: left; animation: g3-grow-x 800ms var(--cq-ease) both; }

    @container w2 (max-width: 400px) {
      .row { grid-template-columns: 30px minmax(0, 1fr) 54px; }
      .bar { grid-column: 2 / -1; grid-row: 2; }
      .detail { margin-left: 8px; grid-template-columns: 1fr; }
      .rail { display: none; }
    }
    @media (prefers-reduced-motion: reduce) { .stop, .bar i, .dots .fill { animation: none; } }
  `],
})
export class G3RoadmapByEffortComponent extends G3Tippable {
  private readonly res = endpoint<Payload>('roadmap-by-effort');
  private readonly categories: EffortCategory[] = Array.isArray(this.res?.categories) ? this.res.categories : [];
  protected readonly totalCount = this.res?.totalCount || 0;
  protected readonly totalManDays = this.res?.totalManDays || 0;
  protected readonly totalGaps = this.res?.totalGaps || 0;
  protected readonly totalCostFormatted = this.res?.totalCostFormatted || '';
  protected readonly totalCost = this.res?.totalCost || this.categories.reduce((a, c) => a + (c.cost || 0), 0);
  protected readonly fmtInt = fmtInt;
  protected readonly fmt1 = fmt1;

  protected readonly sel = signal('quick-wins');
  protected readonly domain = signal('');
  protected readonly tech = signal('');

  protected readonly ordered = computed(() => [...this.categories].sort((a, b) => this.rank(a.id) - this.rank(b.id)));
  protected readonly maxPct = computed(() => Math.max(1, ...this.categories.map(c => c.man_days_percent)));
  protected readonly qw = computed(() => this.categories.find(c => c.id === 'quick-wins') ?? null);
  protected readonly shareSegs = computed<VizSegment[]>(() =>
    this.ordered().map(c => ({ key: c.id, label: c.label, value: c.man_days_percent, tone: this.look(c.id).tone })));

  protected look(id: string) { return G3_QUAD[ID_TO_Q[id]] ?? { tone: 'var(--cq-accent)', icon: 'grid' }; }
  protected pct(a: number, b: number): number { return Math.round(a / (b || 1) * 100); }
  private rank(id: string): number { const i = SEQUENCE.indexOf(id); return i < 0 ? 99 : i; }
  /** Legacy re-requested the API with domain/tech params; the mock returns the same payload, so no client-side filtering. */
  protected onScope(s: G3Scope): void { this.domain.set(s.domain); this.tech.set(s.tech); }
}
