import { ChangeDetectionStrategy, Component, computed, signal } from '@angular/core';
import { CyqIconComponent } from '../../../ui/cyq-icon.component';
import { CountUpDirective } from '../../../ui/interaction.directives';
import { InsightComponent, TechGlyphComponent, VizMeterComponent, VizSegment } from '../../../ui/viz/viz';
import { endpoint } from '../../../dashboard-2/dash2.model';
import { G3_CSS, G3_SKILL, G3_TIP, G3Scope, G3ScopeComponent, G3Tippable, fmtInt } from './g3-shared';

interface PlanRow { tag: string; eng: string; q: string; rb: string; gap: string; cut: number; age: string; level: string; md: number; controlId: string }
interface PlanScopeData { riskpct: number; gaps: number; md: number; l1: number; l2: number; l3: number; opex: number; capex: number; engines: { name: string; md: number }[]; rows: PlanRow[] }
interface PlanItem { id?: string; tech?: string; name: string; q: string; risk?: number; cost: string; why: string; glob: string; closes: number; src: string }
interface Payload { overallNow?: PlanScopeData; overallBudget?: PlanScopeData; planItems?: PlanItem[] }
type Side = 'now' | 'budget';

const EMPTY: PlanScopeData = { riskpct: 0, gaps: 0, md: 0, l1: 0, l2: 0, l3: 0, opex: 0, capex: 0, engines: [], rows: [] };
const TONE: Record<Side, string> = { now: 'var(--cq-good)', budget: 'var(--cq-critical)' };

/**
 * D3 · The mobilisation plan. Data + logic: Dashboard 2 C2MobilisationPlanComponent (endpoint 'mobilisation-plan').
 * Two-sided tornado (do now vs needs budget), L1/L2/L3 resourcing meter, top gaps / budget proposals as glyph rows.
 */
@Component({
  selector: 'cq-g3-mobilisation-plan',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CyqIconComponent, CountUpDirective, TechGlyphComponent, VizMeterComponent, InsightComponent, G3ScopeComponent],
  template: `
    <div class="mp">
      <div class="top">
        <div class="hero">
          <span class="cq-metric num" [style.color]="tone('now')" [cqCountUp]="now.riskpct" suffix="%"></span>
          <span class="hero-cap">of open risk cut <b>in-house</b>{{ now.opex + now.capex === 0 ? ', zero added cost' : '' }}</span>
        </div>
        <cq-g3-scope [domain]="domain()" [tech]="tech()" (scopeChanged)="onScope($event)" />
      </div>

      <!-- Two-sided tornado: in-house (left) vs needs budget (right) -->
      <section class="tornado" aria-label="Do now versus needs budget" (pointerleave)="hide()">
        <div class="t-head">
          <button type="button" class="side cq-anim-host" [class.on]="side() === 'now'" [style.--tone]="tone('now')" (click)="side.set('now')" [attr.aria-pressed]="side() === 'now'">
            <cq-icon name="wrench" [size]="14" /> Do now <small>in-house</small>
          </button>
          <button type="button" class="side r cq-anim-host" [class.on]="side() === 'budget'" [style.--tone]="tone('budget')" (click)="side.set('budget')" [attr.aria-pressed]="side() === 'budget'">
            <small class="num">\${{ k(budget.opex + budget.capex) }}k</small> Needs budget <cq-icon name="coins" [size]="14" />
          </button>
        </div>
        @for (m of metrics; track m.key; let i = $index) {
          <div class="t-row" [style.--d]="i">
            <span class="t-val num" [class.on]="side() === 'now'">{{ m.fmt(m.now) }}</span>
            <span class="t-track l">
              <button type="button" class="t-bar" [style.width.%]="m.now / m.max * 100" [style.--tone]="tone('now')" [class.dim]="side() === 'budget'"
                [attr.aria-label]="'Do now: ' + m.fmt(m.now) + ' ' + m.label" (click)="side.set('now')"
                (pointermove)="show($event, 'Do now · ' + m.label, m.fmt(m.now) + ' (' + share(m.now, m.budget) + '% of both)')" (focus)="show($event, 'Do now · ' + m.label, m.fmt(m.now))" (blur)="hide()"></button>
            </span>
            <span class="t-lbl">{{ m.label }}</span>
            <span class="t-track">
              <button type="button" class="t-bar" [style.width.%]="m.budget / m.max * 100" [style.--tone]="tone('budget')" [class.dim]="side() === 'now'"
                [attr.aria-label]="'Needs budget: ' + m.fmt(m.budget) + ' ' + m.label" (click)="side.set('budget')"
                (pointermove)="show($event, 'Needs budget · ' + m.label, m.fmt(m.budget) + ' (' + share(m.budget, m.now) + '% of both)')" (focus)="show($event, 'Needs budget · ' + m.label, m.fmt(m.budget))" (blur)="hide()"></button>
            </span>
            <span class="t-val r num" [class.on]="side() === 'budget'">{{ m.fmt(m.budget) }}</span>
          </div>
        }
      </section>

      <!-- Selected side: resourcing + cost -->
      <section class="res well" [style.--tone]="tone(side())">
        <div class="res-head">
          <span class="eyebrow">{{ side() === 'now' ? 'Existing team' : 'Resourcing needed' }} · L1 / L2 / L3</span>
          <span class="res-md num"><b>{{ cur().md }}</b> man-days</span>
        </div>
        <cq-viz-meter [segments]="skillSegs()" unit=" md" [height]="10" />
        @if (side() === 'budget') {
          <div class="cost">
            <span class="eyebrow">Budget split</span>
            <cq-viz-meter [segments]="costSegs()" unit="k" [height]="6" />
          </div>
        }
      </section>

      <!-- Rows: top gaps (now) or budget proposals (budget) -->
      @if (side() === 'now') {
        <section class="list" aria-label="Top gaps addressed in-house">
          <span class="eyebrow">Top gaps closed in-house</span>
          @for (g of visibleRows(); track g.controlId + $index; let i = $index) {
            @let open = openKey() === 'r' + i;
            <div class="item cq-anim-host" [class.open]="open">
              <button type="button" class="row" (click)="toggle('r' + i)" [attr.aria-expanded]="open">
                <span class="glyph" [style.color]="tone('now')"><cq-tech-glyph [tech]="g.eng" [size]="17" /></span>
                <span class="txt"><b>{{ g.gap }}</b><small>{{ g.eng }} · {{ g.tag }}</small></span>
                <span class="lvl pill" [style.--tone]="skillTone(g.level)">{{ g.level }}</span>
                <span class="cut" [attr.title]="'+' + g.cut + '% score (of ' + now.riskpct + '% in-house)'">
                  <span class="mm"><i [style.width.%]="g.cut / (now.riskpct || 1) * 100"></i></span>
                  <b class="num">+{{ g.cut }}%</b>
                </span>
              </button>
              @if (open) {
                <div class="detail">
                  <p>{{ g.gap }}</p>
                  <div class="facts">
                    <span class="pill num">{{ g.controlId }}</span>
                    <span class="pill">{{ g.q }}</span>
                    <span class="pill" [style.--tone]="'var(--cq-critical)'">{{ g.rb }}</span>
                    <span class="pill">{{ g.age }}</span>
                    <span class="pill num">{{ g.md }} man-days</span>
                  </div>
                </div>
              }
            </div>
          }
          @if (now.rows.length > 3) {
            <button type="button" class="more" [class.open]="showAll()" (click)="showAll.set(!showAll())">
              {{ showAll() ? 'Show top 3 gaps' : 'Show all ' + now.rows.length + ' gaps' }} <cq-icon name="chevron-down" [size]="12" />
            </button>
          }
        </section>
      } @else {
        <section class="list" aria-label="Budget proposals">
          <span class="eyebrow">Budget proposals &amp; strategic investments</span>
          @for (p of planItems; track p.name; let i = $index) {
            @let open = openKey() === 'p' + i;
            <div class="item cq-anim-host" [class.open]="open">
              <button type="button" class="row" (click)="toggle('p' + i)" [attr.aria-expanded]="open">
                <span class="glyph" [style.color]="tone('budget')"><cq-tech-glyph [tech]="p.tech && p.tech !== 'All' ? p.tech : 'layers'" [size]="17" /></span>
                <span class="txt"><b>{{ p.name }}</b><small>{{ p.q }} · closes {{ p.closes }} gaps</small></span>
                <span class="pill num" [style.--tone]="tone('budget')">{{ p.cost }}</span>
                <span class="cut" [attr.title]="(p.risk ?? 0) + '% of open risk'">
                  <span class="mm"><i [style.width.%]="(p.risk ?? 0) / maxPlanRisk * 100" [style.background]="tone('budget')"></i></span>
                  <b class="num">{{ p.risk ? p.risk + '%' : '–' }}</b>
                </span>
              </button>
              @if (open) {
                <div class="detail">
                  <div class="qb"><span class="eyebrow">Our gap &amp; context</span><p>{{ p.why }}</p></div>
                  <div class="qb"><span class="eyebrow">Global threat context</span><p>{{ p.glob }}</p></div>
                  <p class="src"><cq-icon name="book" [size]="12" /> {{ p.src }}</p>
                </div>
              }
            </div>
          }
        </section>
      }

      <cq-insight eyebrow="Mobilise">
        In-house work removes <b>{{ now.riskpct }}% of open risk</b> for {{ mdShare() }}% of the total effort ({{ fmtInt(now.md) }} of {{ fmtInt(now.md + budget.md) }} man-days); the remaining {{ budget.riskpct }}% needs \${{ k(budget.opex + budget.capex) }}k of budget.
      </cq-insight>
    </div>
    ${G3_TIP}
  `,
  styles: [G3_CSS + `
    .mp { display: flex; flex-direction: column; gap: var(--cq-s4); }
    .top { display: flex; align-items: flex-start; justify-content: space-between; gap: var(--cq-s3); flex-wrap: wrap; }
    .hero { display: flex; align-items: baseline; gap: 10px; flex-wrap: wrap; }
    .hero-cap { font: var(--cq-text-small); color: var(--cq-text-3); max-width: 22ch; }
    .hero-cap b { color: var(--cq-text); font-weight: 600; }

    .tornado { display: flex; flex-direction: column; gap: 8px; }
    .t-head { display: flex; justify-content: space-between; gap: 8px; }
    .side { display: inline-flex; align-items: center; gap: 6px; height: 28px; padding: 0 10px; border-radius: var(--cq-r-pill); cursor: pointer;
      border: 1px solid var(--cq-border); background: transparent; color: var(--cq-text-2); font: var(--cq-text-small); font-weight: 700;
      transition: background-color var(--cq-d-fast) var(--cq-ease), border-color var(--cq-d-fast) var(--cq-ease), color var(--cq-d-fast) var(--cq-ease); }
    .side { white-space: nowrap; }
    .side small { font: var(--cq-text-data); color: var(--cq-text-3); font-weight: 500; }
    .side cq-icon { color: var(--tone); }
    .side:hover { border-color: var(--cq-border-strong); color: var(--cq-text); }
    .side.on { color: var(--tone); background: color-mix(in srgb, var(--tone) 12%, transparent); border-color: color-mix(in srgb, var(--tone) 40%, transparent); }
    .t-row { display: grid; grid-template-columns: 52px minmax(0, 1fr) 76px minmax(0, 1fr) 52px; align-items: center; gap: 8px; }
    .t-val { font: 600 13px/1 var(--cq-font-mono); color: var(--cq-text-3); transition: color var(--cq-d-base) var(--cq-ease); }
    .t-val.on { color: var(--cq-text); }
    .t-val.r { text-align: right; }
    .t-lbl { text-align: center; font: var(--cq-text-data); color: var(--cq-text-2); white-space: nowrap; }
    .t-track { display: flex; height: 14px; border-radius: 5px; background: var(--cq-surface-2); }
    .t-track.l { justify-content: flex-end; }
    .t-bar { height: 100%; min-width: 3px; border: 0; padding: 0; border-radius: 5px; background: var(--tone); cursor: pointer;
      transform-origin: left; animation: g3-grow-x var(--cq-d-draw) var(--cq-ease) both; animation-delay: calc(var(--d) * 90ms);
      transition: opacity var(--cq-d-base) var(--cq-ease), filter var(--cq-d-fast) var(--cq-ease); }
    .t-track.l .t-bar { transform-origin: right; }
    .t-bar:hover { filter: brightness(1.12); }
    .t-bar.dim { opacity: .38; }

    .res { padding: var(--cq-s3); display: flex; flex-direction: column; gap: 8px; box-shadow: inset 0 0 0 1px color-mix(in srgb, var(--tone) 20%, transparent); }
    .res-head { display: flex; justify-content: space-between; align-items: baseline; gap: 8px; flex-wrap: wrap; }
    .res-md { font: var(--cq-text-small); color: var(--cq-text-3); }
    .res-md b { font: 600 15px/1 var(--cq-font-sans); color: var(--tone); }
    .res cq-viz-meter { --sk-l1: var(--cq-accent-2); }
    .cost { display: flex; flex-direction: column; gap: 6px; padding-top: 8px; border-top: 1px dashed var(--cq-border); }

    .list { display: flex; flex-direction: column; gap: 4px; }
    .list > .eyebrow { margin-bottom: 4px; }
    .item { border-radius: 12px; border: 1px solid transparent; transition: background-color var(--cq-d-fast) var(--cq-ease), border-color var(--cq-d-fast) var(--cq-ease); }
    .item:hover { background: var(--cq-surface-2); }
    .item.open { background: var(--cq-surface-2); border-color: var(--cq-border); }
    .row { width: 100%; display: grid; grid-template-columns: 30px minmax(0, 1fr) auto 74px; align-items: center; gap: 10px; padding: 7px 8px;
      border: 0; background: transparent; text-align: left; cursor: pointer; border-radius: inherit; }
    .glyph { display: grid; place-items: center; width: 30px; height: 30px; border-radius: 9px; background: color-mix(in srgb, currentColor 12%, transparent); }
    .txt { display: flex; flex-direction: column; min-width: 0; }
    .txt b { font: 600 13px/1.3 var(--cq-font-sans); color: var(--cq-text); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    .txt small { font: var(--cq-text-data); color: var(--cq-text-3); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    .cut { display: flex; align-items: center; gap: 6px; justify-content: flex-end; }
    .cut b { font: 600 12px/1 var(--cq-font-mono); color: var(--cq-text); min-width: 32px; text-align: right; }
    .mm { width: 32px; height: 5px; border-radius: 5px; background: var(--cq-surface-3); overflow: hidden; }
    .mm i { display: block; height: 100%; min-width: 2px; border-radius: 5px; background: var(--cq-good); transform-origin: left; animation: g3-grow-x 900ms var(--cq-ease) both; }
    .detail { padding: 0 10px 10px 48px; display: flex; flex-direction: column; gap: 8px; animation: g3-in var(--cq-d-base) var(--cq-ease) both; }
    .detail p { margin: 0; font: var(--cq-text-small); color: var(--cq-text-2); line-height: 1.55; }
    .facts { display: flex; flex-wrap: wrap; gap: 4px; }
    .qb { display: flex; flex-direction: column; gap: 3px; }
    .src { display: inline-flex; align-items: center; gap: 6px; color: var(--cq-text-3) !important; font: var(--cq-text-data) !important; }

    @container w2 (max-width: 420px) {
      .t-row { grid-template-columns: 40px minmax(0, 1fr) 62px minmax(0, 1fr) 40px; gap: 6px; }
      .row { grid-template-columns: 30px minmax(0, 1fr) 56px; }
      .row .pill { display: none; }
      .mm { display: none; }
      .detail { padding-left: 10px; }
      .side small:not(.num) { display: none; }
      .side { padding: 0 8px; }
    }
    @media (prefers-reduced-motion: reduce) { .t-bar, .mm i { animation: none; } }
  `],
})
export class G3MobilisationPlanComponent extends G3Tippable {
  private readonly res = endpoint<Payload>('mobilisation-plan') ?? {};
  protected readonly now: PlanScopeData = this.res.overallNow ?? EMPTY;
  protected readonly budget: PlanScopeData = this.res.overallBudget ?? EMPTY;
  protected readonly planItems: PlanItem[] = Array.isArray(this.res.planItems) ? this.res.planItems : [];
  protected readonly maxPlanRisk = Math.max(1, ...this.planItems.map(p => p.risk ?? 0));
  protected readonly fmtInt = fmtInt;

  protected readonly side = signal<Side>('now');
  protected readonly showAll = signal(false);
  protected readonly openKey = signal<string | null>(null);
  protected readonly domain = signal('');
  protected readonly tech = signal('');

  protected readonly metrics = [
    { key: 'risk', label: 'risk cut', now: this.now.riskpct, budget: this.budget.riskpct, fmt: (v: number) => v + '%' },
    { key: 'gaps', label: 'gaps', now: this.now.gaps, budget: this.budget.gaps, fmt: fmtInt },
    { key: 'md', label: 'man-days', now: this.now.md, budget: this.budget.md, fmt: fmtInt },
  ].map(m => ({ ...m, max: Math.max(m.now, m.budget, 1) }));

  protected readonly cur = computed(() => this.side() === 'now' ? this.now : this.budget);
  protected readonly skillSegs = computed<VizSegment[]>(() => {
    const c = this.cur();
    return [
      { key: 'l1', label: 'L1', value: c.l1, tone: G3_SKILL.l1 },
      { key: 'l2', label: 'L2', value: c.l2, tone: G3_SKILL.l2 },
      { key: 'l3', label: 'L3', value: c.l3, tone: G3_SKILL.l3 },
    ];
  });
  protected readonly costSegs = computed<VizSegment[]>(() => [
    { key: 'opex', label: 'Opex $', value: this.budget.opex / 1000, tone: 'var(--cq-medium)' },
    { key: 'capex', label: 'Capex $', value: this.budget.capex / 1000, tone: 'var(--cq-critical)' },
  ]);
  protected readonly visibleRows = computed(() => this.showAll() ? this.now.rows : this.now.rows.slice(0, 3));
  protected readonly mdShare = computed(() => Math.round(this.now.md / ((this.now.md + this.budget.md) || 1) * 100));

  protected tone(s: Side): string { return TONE[s]; }
  protected skillTone(level: string): string { return G3_SKILL[(level || '').toLowerCase() as keyof typeof G3_SKILL] ?? 'var(--cq-text-3)'; }
  protected k(v: number): string { return Math.round((v || 0) / 1000).toLocaleString('en-US'); }
  protected share(a: number, b: number): number { return Math.round(a / ((a + b) || 1) * 100); }
  protected toggle(key: string): void { this.openKey.set(this.openKey() === key ? null : key); }
  /** Legacy re-requested with ?tech/&domain; the mock payload is identical for every scope (kept as UI state). */
  protected onScope(s: G3Scope): void { this.domain.set(s.domain); this.tech.set(s.tech); }
}
