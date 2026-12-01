import { ChangeDetectionStrategy, Component, Input } from '@angular/core';
import { CyqIconComponent } from '../../../ui/cyq-icon.component';
import { CountUpDirective } from '../../../ui/interaction.directives';
import { C_BASE, C_TBAR_STYLES, C_TIP, CTippable } from './c-shared';
import PLAN from './exec-v60-plan.json';

/**
 * "What we can do now" / "What needs budget" — native rebuild of the two planning cards that the legacy
 * source-widget-viewer cut out of CyQ_Executive_v60 (1).html (.pcard.pcnow / .pcard.pcbud, rendered by
 * renderDynamicPlanningCard('all')). Data = that HTML's D.plan.scope.all + D.plan.items, extracted unchanged
 * into exec-v60-plan.json (rows keep only the fields the cards render).
 */
interface Row { tag: string; eng: string; gap: string; cut: number; age: string; controlId: string }
interface Tranche { riskpct: number; gaps: number; md: number; l1: number; l2: number; l3: number; opex: number; capex: number; rows: Row[] }
interface Item { name: string; q: string; risk?: number; cost: string; why: string; glob: string; closes: number; src: string }
interface Group { key: string; risk: number; gaps: number }

const DATA = PLAN as unknown as { now: Tranche; budget: Tranche; items: Item[] };

/** HTML groupNow(rows, 'eng'): sum of cut per engine (rounded), gap count, sorted by risk desc. */
function groupNow(rows: Row[]): Group[] {
  const m: Record<string, { risk: number; gaps: number }> = {};
  rows.forEach(r => { const k = r.eng; if (!m[k]) m[k] = { risk: 0, gaps: 0 }; m[k].risk += r.cut; m[k].gaps++; });
  return Object.keys(m).map(key => ({ key, risk: Math.round(m[key].risk), gaps: m[key].gaps })).sort((a, b) => b.risk - a.risk);
}

const ENG_ICON: Record<string, string> = { Firewall: 'shield', 'Web-Filtering': 'network', VPN: 'lock', IPS: 'radar', 'Anti-Malware': 'bug' };

/** Shared "By engine" panel + resourcing helpers. */
abstract class PlanCardBase extends CTippable {
  protected abstract readonly s: Tranche;
  /** Which sheet row to show; 'all' = the whole card. Set per subclass. */
  abstract part: string;
  protected openEngine: string | null = null;
  protected engines: Group[] = [];
  protected max = 1;

  protected initEngines(): void {
    this.engines = groupNow(this.s.rows || []).slice(0, 6);
    this.max = Math.max(...this.engines.map(x => x.risk).concat([1]));
  }
  protected width(g: Group): string { return (100 * g.risk / this.max).toFixed(0); }
  protected toggleEngine(k: string): void { this.openEngine = this.openEngine === k ? null : k; }
  protected rowsFor(k: string): Row[] { return (this.s.rows || []).filter(r => r.eng === k); }
  protected engIcon(e: string): string { return ENG_ICON[e] ?? 'shield'; }
}

const RES_BLOCK = `
  <div class="pcres well">
    @if (part === 'all') { <div class="eyebrow">{{ resTitle }}</div> }
    <div class="tbar" (pointerleave)="hide()">
      <span class="seg-l1" [style.flex]="s.l1 || 0" (pointermove)="show($event, 'L1', s.l1 + ' man-days')"></span>
      <span class="seg-l2" [style.flex]="s.l2 || 0" (pointermove)="show($event, 'L2', s.l2 + ' man-days')"></span>
      <span class="seg-l3" [style.flex]="s.l3 || 0" (pointermove)="show($event, 'L3', s.l3 + ' man-days')"></span>
    </div>
    <div class="tleg">
      <span class="seg-l1"><i></i>L1 <b class="num">{{ s.l1 || 0 }}</b></span>
      <span class="seg-l2"><i></i>L2 <b class="num">{{ s.l2 || 0 }}</b></span>
      <span class="seg-l3"><i></i>L3 <b class="num">{{ s.l3 || 0 }}</b></span>
    </div>
  </div>`;

const ENGINE_PANEL = `
  <section class="vpanel well">
    @if (part === 'all') { <div class="vph eyebrow">By engine</div> }
    <div class="vhdr"><span>capability</span><span>risk cut</span><span>gaps</span></div>
    @for (g of engines; track g.key) {
      <div class="vitem" [class.open]="openEngine === g.key">
        <button type="button" class="vrow" (click)="toggleEngine(g.key)" [attr.aria-expanded]="openEngine === g.key">
          <span class="vk"><cq-icon [name]="engIcon(g.key)" [size]="14" />{{ g.key }}</span>
          <span class="vbar"><span [style.width.%]="width(g)"></span></span>
          <span class="vv num">{{ g.risk }}%</span>
          <span class="vg num">{{ g.gaps }}g</span>
        </button>
        @if (openEngine === g.key) {
          <div class="sheet">
            <div class="sh-head"><cq-icon name="check" [size]="14" /> {{ g.key }} — {{ rowsFor(g.key).length }} gaps · {{ sheetHead }}</div>
            <div class="eyebrow">{{ sheetSub }} — risk cut if closed</div>
            <ul class="gaps">
              @for (r of rowsFor(g.key); track $index) {
                <li class="qgap">
                  <span class="qeng"><cq-icon [name]="engIcon(r.eng)" [size]="14" /></span>
                  <div class="qt">
                    <div class="qtop"><b>{{ r.tag }}</b> <span class="cut">cuts {{ r.cut }}% risk</span> <span class="age" [attr.data-age]="r.age">{{ r.age }}</span></div>
                    <div class="qg">{{ r.gap }}</div>
                  </div>
                </li>
              } @empty { <li class="qg">No gaps in this group.</li> }
            </ul>
          </div>
        }
      </div>
    }
  </section>`;

const CARD_STYLES = C_BASE + C_TBAR_STYLES + `
  .pcard { display: flex; flex-direction: column; gap: var(--cq-s3); }
  .pcbig { display: flex; flex-wrap: wrap; align-items: baseline; gap: 4px 10px; }
  .pcbig .cq-metric { color: var(--tone, var(--cq-text)); }
  .pcu { font: var(--cq-text-small); color: var(--cq-text-3); }
  .pctags { display: flex; flex-wrap: wrap; gap: 6px; }
  .pcres { padding: var(--cq-s3); }
  .pcres .eyebrow { margin-bottom: 8px; }
  .sub { margin-top: var(--cq-s2); }
  .items { list-style: none; margin: 0; padding: 0; display: grid; gap: 6px; }
  .bitem { border: 1px solid var(--cq-border); border-radius: var(--cq-r-inner); background: var(--cq-surface-2); padding: 10px 12px; }
  .bit { display: flex; justify-content: space-between; gap: var(--cq-s3); font: var(--cq-text-body); }
  .bit b { font-weight: 600; }
  .biq { font: var(--cq-text-data); color: var(--cq-text-3); margin-top: 3px; }
  .cid { color: var(--cq-accent); font-weight: 700; }

  .vpanel { padding: var(--cq-s3); }
  .vph { margin-bottom: 6px; }
  .vhdr, .vrow { display: grid; grid-template-columns: minmax(0, 1fr) minmax(56px, 34%) 40px 34px; align-items: center; gap: 8px; }
  .vhdr { font: var(--cq-text-label); font-size: 9.5px; letter-spacing: .08em; text-transform: uppercase; color: var(--cq-text-3); padding: 0 6px 4px; }
  .vhdr span:nth-child(3), .vhdr span:nth-child(4) { text-align: right; }
  .vrow { width: 100%; min-height: 34px; padding: 4px 6px; border: 0; border-radius: var(--cq-r-chip); background: transparent; color: inherit; cursor: pointer; text-align: left;
    transition: background-color var(--cq-d-fast) var(--cq-ease); }
  .vrow:hover, .open > .vrow { background: var(--cq-surface-3); }
  .vk { display: inline-flex; align-items: center; gap: 6px; min-width: 0; font: var(--cq-text-small); font-weight: 600; color: var(--cq-text-2); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  .vk cq-icon { color: var(--cq-text-3); flex: none; }
  .vbar { height: 7px; border-radius: 4px; background: var(--cq-surface-3); overflow: hidden; }
  .vbar > span { display: block; height: 100%; border-radius: 4px; background: var(--cq-good); transform-origin: left; animation: c-grow-x var(--cq-d-draw) var(--cq-ease) both; }
  .vv { text-align: right; font: var(--cq-text-data); font-weight: 700; color: var(--cq-text); }
  .vg { text-align: right; font: var(--cq-text-data); color: var(--cq-text-3); }
  .sheet { margin: 6px 0 8px; padding: var(--cq-s3); border-radius: var(--cq-r-chip); background: var(--cq-surface-solid); border: 1px solid var(--cq-border); animation: cq-rise 300ms var(--cq-ease) both; }
  .sh-head { display: flex; align-items: center; gap: 6px; font: var(--cq-text-title); margin-bottom: 6px; }
  .sh-head cq-icon { color: var(--cq-good); }
  .gaps { list-style: none; margin: 8px 0 0; padding: 0; display: grid; gap: 6px; max-height: 320px; overflow: auto; overscroll-behavior: contain; }
  .qgap { display: flex; gap: 8px; padding: 8px; border-radius: var(--cq-r-chip); background: var(--cq-surface-2); }
  .qeng { display: inline-grid; place-items: center; flex: none; width: 26px; height: 26px; border-radius: var(--cq-r-chip); background: var(--cq-accent-soft); color: var(--cq-accent); }
  .qt { min-width: 0; }
  .qtop { display: flex; flex-wrap: wrap; align-items: center; gap: 6px; font: var(--cq-text-small); }
  .qtop b { font-weight: 700; }
  .cut, .age { font: var(--cq-text-label); font-size: 9.5px; letter-spacing: .04em; padding: 2px 6px; border-radius: var(--cq-r-chip); }
  .cut { color: var(--cq-low); background: color-mix(in oklab, var(--cq-low) 14%, transparent); }
  .age { --a: var(--cq-medium); color: var(--a); background: color-mix(in oklab, var(--a) 14%, transparent); }
  .age[data-age="Recurring"] { --a: var(--cq-high); }
  .age[data-age="Chronic"] { --a: var(--cq-critical); }
  .qg { margin-top: 3px; font: var(--cq-text-small); color: var(--cq-text-2); line-height: 1.45; }
`;

/* ------------------------------------------------------------------ */
/* What we can do now (.pcard.pcnow)                                   */
/* ------------------------------------------------------------------ */
@Component({
  selector: 'cq-c-v60-can-do-now',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CyqIconComponent, CountUpDirective],
  template: `
    <div class="pcard">
      @if (part === 'all' || part === 'md') {
      <div class="pcbig"><span class="cq-metric num" [cqCountUp]="s.md || 0"></span><span class="pcu">man-days · existing team</span></div>
      <div class="pctags">
        <span class="cq-chip chip-good">cuts {{ s.riskpct || 0 }}% of open risk</span>
        <span class="cq-chip chip-accent">{{ s.gaps || 0 }} gaps addressed</span>
      </div>
      }
      @if (part === 'all' || part === 'res') { ${RES_BLOCK} }
      @if (top3.length && (part === 'all' || part === 'top3')) {
        @if (part === 'all') { <div class="eyebrow sub">Top 3 by risk addressed</div> }
        <ul class="items">
          @for (g of top3; track $index) {
            <li class="bitem">
              <div class="bit"><b>{{ g.gap || g.tag }}</b></div>
              <div class="biq">{{ g.eng || 'Firewall' }} · <span class="cid">{{ g.controlId || '' }}</span></div>
            </li>
          }
        </ul>
      }
      @if (part === 'all' || part === 'engine') { ${ENGINE_PANEL} }
    </div>
    ${C_TIP}
  `,
  styles: [CARD_STYLES],
})
export class C2V60CanDoNowComponent extends PlanCardBase {
  /** md = headline man-days · res = L1/L2/L3 resourcing · top3 = top 3 by risk addressed · engine = by engine. */
  @Input() override part: 'all' | 'md' | 'res' | 'top3' | 'engine' = 'all';
  protected override readonly s = DATA.now;
  protected readonly resTitle = 'Resourcing (man-days)';
  protected readonly sheetHead = 'existing resources';
  protected readonly sheetSub = 'Gaps closed at no budget';
  protected readonly top3 = (this.s.rows || []).slice(0, 3);
  constructor() { super(); this.initEngines(); }
}

/* ------------------------------------------------------------------ */
/* What needs budget (.pcard.pcbud)                                    */
/* ------------------------------------------------------------------ */
@Component({
  selector: 'cq-c-v60-needs-budget',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CyqIconComponent, CountUpDirective],
  template: `
    <div class="pcard bud">
      @if (part === 'all' || part === 'cor') {
      <div class="pcbig"><span class="cq-metric">cuts a further <span class="num" [cqCountUp]="s.riskpct || 0"></span>%</span><span class="pcu">of open risk</span></div>
      <div class="pctags">
        <span class="cq-chip chip-bad">{{ s.gaps || 0 }} gaps</span>
        <span class="cq-chip chip-bad">{{ s.md || 0 }} man-days</span>
        <span class="cq-chip chip-bad">{{ k(s.opex) }} Opex</span>
        <span class="cq-chip chip-bad">{{ k(s.capex) }} Capex</span>
      </div>
      }
      @if (part === 'all' || part === 'res') { ${RES_BLOCK} }
      @if (items.length && (part === 'all' || part === 'why')) {
        @if (part === 'all') { <div class="eyebrow sub">Why these need budget</div> }
        <ul class="items">
          @for (it of items; track it.name; let i = $index) {
            <li class="bitem btn" [class.open]="openItem === i">
              <button type="button" class="bbtn" (click)="toggleItem(i)" [attr.aria-expanded]="openItem === i">
                <span class="bit"><b>{{ it.name }}</b><span class="bicost num">{{ it.cost }}</span></span>
                <span class="biq">{{ it.q }}{{ it.risk ? ' · ' + it.risk + '% of open risk' : '' }}</span>
                <cq-icon class="chev" name="chevron-down" [size]="14" />
              </button>
              @if (openItem === i) {
                <div class="detail">
                  @if (it.risk) { <span class="cq-chip chip-bad band">{{ it.risk }}% risk</span> }
                  <div class="qb"><div class="eyebrow">Our gap</div><p>{{ it.why }}</p></div>
                  <div class="qb"><div class="eyebrow">How it’s being exploited globally</div><p>{{ it.glob }}</p></div>
                  <div class="qb">
                    <div class="eyebrow">For the board</div>
                    <div class="bdec">
                      <span class="cq-chip">closes <b class="num">{{ it.closes }}</b> gaps</span>
                      @if (it.risk) { <span class="cq-chip">cuts <b class="num">{{ it.risk }}%</b> of open risk</span> }
                      <span class="cq-chip">{{ it.cost }}</span>
                    </div>
                    <p class="src"><b>Source —</b> {{ it.src }}</p>
                  </div>
                </div>
              }
            </li>
          }
        </ul>
      }
      @if (part === 'all' || part === 'engine') { ${ENGINE_PANEL} }
    </div>
    ${C_TIP}
  `,
  styles: [CARD_STYLES + `
    .bud { --tone: var(--cq-critical); }
    .bitem.btn { padding: 0; transition: border-color var(--cq-d-fast) var(--cq-ease), background-color var(--cq-d-fast) var(--cq-ease); }
    .bitem.btn:hover, .bitem.open { border-color: var(--cq-border-strong); background: var(--cq-surface-3); }
    .bbtn { position: relative; display: grid; width: 100%; padding: 10px 34px 10px 12px; text-align: left; border: 0; background: transparent; color: inherit; cursor: pointer; border-radius: inherit; }
    .chev { position: absolute; right: 12px; top: 12px; color: var(--cq-text-3); transition: transform var(--cq-d-base) var(--cq-ease); }
    .open .chev { transform: rotate(180deg); }
    .bicost { font: var(--cq-text-data); font-weight: 700; color: var(--cq-critical); white-space: nowrap; }
    .detail { padding: 0 12px 12px; display: grid; gap: var(--cq-s3); animation: cq-rise 300ms var(--cq-ease) both; }
    .band { justify-self: start; }
    .qb p { margin: 4px 0 0; font: var(--cq-text-small); color: var(--cq-text-2); line-height: 1.5; }
    .bdec { display: flex; flex-wrap: wrap; gap: 6px; margin-top: 6px; }
    .bdec b { color: var(--cq-text); }
    .src { margin-top: 8px !important; }
    .src b { color: var(--cq-text); }
  `],
})
export class C2V60NeedsBudgetComponent extends PlanCardBase {
  /** cor = budget headline (cuts a further X%) · res = resource needed · why = why these need budget · engine = by engine. */
  @Input() override part: 'all' | 'cor' | 'res' | 'why' | 'engine' = 'all';
  protected override readonly s = DATA.budget;
  protected readonly resTitle = 'Resourcing needed (man-days)';
  protected readonly sheetHead = 'needs budget';
  protected readonly sheetSub = 'Gaps that need budget';
  /** Scope is 'all' in the viewer, so every item passes the HTML filter (scope==='all' || q===scope || 'Across quotients'). */
  protected readonly items = DATA.items.filter(() => true);
  protected openItem: number | null = null;
  constructor() { super(); this.initEngines(); }
  /** HTML k(): '$' + Math.round(n / 1000) + 'k'. */
  protected k(n: number): string { return '$' + Math.round((n || 0) / 1000) + 'k'; }
  protected toggleItem(i: number): void { this.openItem = this.openItem === i ? null : i; }
}
