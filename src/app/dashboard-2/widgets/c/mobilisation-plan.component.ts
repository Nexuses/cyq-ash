import { ChangeDetectionStrategy, Component, Input } from '@angular/core';
import { DecimalPipe } from '@angular/common';
import { CyqIconComponent } from '../../../ui/cyq-icon.component';
import { CountUpDirective } from '../../../ui/interaction.directives';
import { endpoint } from '../../dash2.model';
import { C_BASE, C_TBAR_STYLES, C_TIP, CScopeSelectComponent, CScope, CTippable } from './c-shared';

interface PlanRow { tag: string; eng: string; q: string; rb: string; gap: string; cut: number; age: string; level: string; md: number; controlId: string }
interface PlanScopeData { riskpct: number; gaps: number; md: number; l1: number; l2: number; l3: number; opex: number; capex: number; engines: { name: string; md: number }[]; rows: PlanRow[] }
interface PlanItem { name: string; q: string; risk?: number; cost: string; why: string; glob: string; closes: number; src: string }
interface Payload { overallNow?: PlanScopeData; overallBudget?: PlanScopeData; planItems?: PlanItem[] }

const EMPTY: PlanScopeData = { riskpct: 0, gaps: 0, md: 0, l1: 0, l2: 0, l3: 0, opex: 0, capex: 0, engines: [], rows: [] };

/** Legacy: mobilisation-plan-widget.component.ts — "What we can do now" vs "What needs budget". Data: endpoint('mobilisation-plan'). */
@Component({
  selector: 'cq-c-mobilisation-plan',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [DecimalPipe, CyqIconComponent, CountUpDirective, CScopeSelectComponent],
  template: `
    @if (part === 'all') {
    <div class="top">
      <p class="desc">Immediate in-house remediation vs. budget-dependent strategic initiatives</p>
      <cq-c-scope [domain]="selectedDomain" [tech]="selectedTech" (scopeChanged)="onScope($event)" />
    </div>
    }

    <div class="row2" [class.solo]="part !== 'all'">
      <!-- A · What we can do now -->
      @if (part === 'all' || part === 'now') {
      <article class="pcard now cq-anim-host">
        <header class="pch">
          @if (part === 'all') { <span class="pci"><cq-icon name="wrench" [size]="16" /> What we can do now</span> }
          <span class="cq-chip chip-good">Zero Capex · In-House</span>
        </header>
        <div class="pcbig"><span class="cq-metric num" [cqCountUp]="now.md"></span><span class="pcu">man-days · existing team</span></div>
        <div class="pctags">
          <span class="cq-chip chip-good">cuts {{ now.riskpct }}% of open risk</span>
          <span class="cq-chip chip-accent">{{ now.gaps }} gaps addressed</span>
        </div>
        <div class="pcres well">
          <div class="eyebrow">Resourcing breakdown (man-days)</div>
          <div class="tbar" (pointerleave)="hide()">
            <span class="seg-l1" [style.flex]="now.l1" (pointermove)="show($event, 'L1', now.l1 + ' man-days')"></span>
            <span class="seg-l2" [style.flex]="now.l2" (pointermove)="show($event, 'L2', now.l2 + ' man-days')"></span>
            <span class="seg-l3" [style.flex]="now.l3" (pointermove)="show($event, 'L3', now.l3 + ' man-days')"></span>
          </div>
          <div class="tleg">
            <span class="seg-l1"><i></i>L1 <b class="num">{{ now.l1 }}</b>md</span>
            <span class="seg-l2"><i></i>L2 <b class="num">{{ now.l2 }}</b>md</span>
            <span class="seg-l3"><i></i>L3 <b class="num">{{ now.l3 }}</b>md</span>
          </div>
        </div>

        <div class="eyebrow sub">Top gaps addressed by in-house effort</div>
        <ul class="items">
          @for (g of now.rows.slice(0, 3); track g.controlId + $index) {
            <li class="bitem static">
              <div class="bit"><b>{{ g.gap }}</b></div>
              <div class="biq">{{ g.eng }} · {{ g.tag }} · <span class="cut">+{{ g.cut }}% score</span></div>
            </li>
          }
        </ul>
      </article>
      }

      <!-- B · What needs budget -->
      @if (part === 'all' || part === 'budget') {
      <article class="pcard bud cq-anim-host">
        <header class="pch">
          @if (part === 'all') { <span class="pci"><cq-icon name="coins" [size]="16" /> What needs budget</span> }
          <span class="cq-chip chip-bad num">&#36;{{ (budget.opex + budget.capex) / 1000 | number:'1.0-0' }}k</span>
        </header>
        <div class="pcbig bad"><span class="cq-metric">cuts a further <span class="num" [cqCountUp]="budget.riskpct"></span>%</span><span class="pcu">of open risk</span></div>
        <div class="pctags">
          <span class="cq-chip chip-bad">{{ budget.gaps }} gaps</span>
          <span class="cq-chip chip-bad">{{ budget.md }} man-days</span>
          <span class="cq-chip chip-bad">&#36;{{ budget.opex / 1000 | number:'1.0-0' }}k Opex</span>
          <span class="cq-chip chip-bad">&#36;{{ budget.capex / 1000 | number:'1.0-0' }}k Capex</span>
        </div>
        @if (budget.gaps > 0) {
          <div class="pcres well">
            <div class="eyebrow">Resourcing needed (man-days)</div>
            <div class="tbar" (pointerleave)="hide()">
              <span class="seg-l1" [style.flex]="budget.l1" (pointermove)="show($event, 'L1', budget.l1 + ' man-days')"></span>
              <span class="seg-l2" [style.flex]="budget.l2" (pointermove)="show($event, 'L2', budget.l2 + ' man-days')"></span>
              <span class="seg-l3" [style.flex]="budget.l3" (pointermove)="show($event, 'L3', budget.l3 + ' man-days')"></span>
            </div>
            <div class="tleg">
              <span class="seg-l1"><i></i>L1 <b class="num">{{ budget.l1 }}</b>md</span>
              <span class="seg-l2"><i></i>L2 <b class="num">{{ budget.l2 }}</b>md</span>
              <span class="seg-l3"><i></i>L3 <b class="num">{{ budget.l3 }}</b>md</span>
            </div>
          </div>
        }

        <div class="eyebrow sub">Budget proposals &amp; strategic investments</div>
        <ul class="items">
          @for (item of planItems; track item.name; let i = $index) {
            <li class="bitem" [class.open]="openIdx === i">
              <button type="button" class="bbtn" (click)="toggle(i)" [attr.aria-expanded]="openIdx === i">
                <span class="bit"><b>{{ item.name }}</b><span class="bicost num">{{ item.cost }}</span></span>
                <span class="biq">{{ item.q }} {{ item.risk ? '· ' + item.risk + '% of open risk' : '' }}</span>
                <cq-icon class="chev" name="chevron-down" [size]="14" />
              </button>
              @if (openIdx === i) {
                <div class="detail">
                  <div class="qb"><div class="eyebrow">Our gap &amp; context</div><p>{{ item.why }}</p></div>
                  <div class="qb"><div class="eyebrow">Global threat context</div><p>{{ item.glob }}</p></div>
                  <div class="qb">
                    <div class="eyebrow">Board decision summary</div>
                    <div class="bdec">
                      <span class="cq-chip">Closes <b class="g num">{{ item.closes }}</b> gaps</span>
                      @if (item.risk) { <span class="cq-chip">Cuts <b class="g num">{{ item.risk }}%</b> of open risk</span> }
                      <span class="cq-chip chip-accent">{{ item.cost }}</span>
                    </div>
                    <p class="src"><b>Source feed —</b> {{ item.src }}</p>
                  </div>
                </div>
              }
            </li>
          }
        </ul>
      </article>
      }
    </div>
    ${C_TIP}
  `,
  styles: [C_BASE + C_TBAR_STYLES + `
    .top { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: var(--cq-s2); margin-bottom: var(--cq-s4); }
    .desc { font: var(--cq-text-small); color: var(--cq-text-3); margin: 0; }
    .row2 { display: grid; gap: var(--cq-s4); grid-template-columns: 1fr; }
    @container w2 (min-width: 760px) { .row2:not(.solo) { grid-template-columns: 1fr 1fr; } }
    .pcard { --tone: var(--cq-good); min-width: 0; padding: var(--cq-s5); border-radius: var(--cq-r-inner); background: var(--cq-surface-2);
      border: 1px solid color-mix(in oklab, var(--tone) 28%, var(--cq-border)); position: relative; overflow: hidden; }
    .pcard::before { content: ""; position: absolute; inset: 0 0 auto 0; height: 3px; background: linear-gradient(90deg, var(--tone), transparent); }
    .pcard.bud { --tone: var(--cq-critical); }
    /* One card on its own: the widget card is the frame, so drop the inner card chrome. */
    .row2.solo .pcard { padding: 0; border: 0; background: transparent; overflow: visible; }
    .row2.solo .pcard::before { display: none; }
    .row2.solo .pch { margin-bottom: var(--cq-s2); }
    .row2.solo .sub { margin: var(--cq-s3) 0 var(--cq-s2); }
    .row2.solo .pctags { margin: var(--cq-s2) 0; }
    .pch { display: flex; align-items: center; justify-content: space-between; gap: var(--cq-s2); flex-wrap: wrap; margin-bottom: var(--cq-s3); }
    .pci { display: inline-flex; align-items: center; gap: 8px; font: var(--cq-text-title); color: var(--tone); }
    .pcbig { display: flex; align-items: baseline; flex-wrap: wrap; gap: 4px 10px; }
    .pcbig .cq-metric { color: var(--tone); }
    .pcu { font: var(--cq-text-small); color: var(--cq-text-3); }
    .pctags { display: flex; flex-wrap: wrap; gap: 6px; margin: var(--cq-s3) 0; }
    .pcres { padding: var(--cq-s3); }
    .pcres .eyebrow { margin-bottom: 8px; }
    .sub { margin: var(--cq-s4) 0 var(--cq-s2); }
    .items { list-style: none; margin: 0; padding: 0; display: grid; gap: 6px; }
    .bitem { border: 1px solid var(--cq-border); border-radius: var(--cq-r-inner); background: var(--cq-surface-2); transition: border-color var(--cq-d-fast) var(--cq-ease), background-color var(--cq-d-fast) var(--cq-ease); }
    .bitem.static { padding: 10px 12px; }
    .bitem:not(.static):hover, .bitem.open { border-color: var(--cq-border-strong); background: var(--cq-surface-3); }
    .bbtn { position: relative; display: grid; gap: 3px; width: 100%; padding: 10px 34px 10px 12px; text-align: left; border: 0; background: transparent; color: inherit; cursor: pointer; border-radius: inherit; }
    .chev { position: absolute; right: 12px; top: 12px; color: var(--cq-text-3); transition: transform var(--cq-d-base) var(--cq-ease); }
    .open .chev { transform: rotate(180deg); }
    .bit { display: flex; justify-content: space-between; gap: var(--cq-s3); font: var(--cq-text-body); }
    .bit b { font-weight: 600; color: var(--cq-text); }
    .bicost { font: var(--cq-text-data); font-weight: 700; color: var(--cq-critical); white-space: nowrap; }
    .biq { font: var(--cq-text-data); color: var(--cq-text-3); }
    .cut { color: var(--cq-good); font-weight: 700; }
    .detail { padding: 0 12px 12px; display: grid; gap: var(--cq-s3); animation: cq-rise 300ms var(--cq-ease) both; }
    .qb p { margin: 4px 0 0; font: var(--cq-text-small); color: var(--cq-text-2); line-height: 1.5; }
    .bdec { display: flex; flex-wrap: wrap; gap: 6px; margin-top: 6px; }
    .g { color: var(--cq-good); font-weight: 700; }
    .src b { color: var(--cq-text); }
  `],
})
export class C2MobilisationPlanComponent extends CTippable {
  private readonly res = endpoint<Payload>('mobilisation-plan') ?? {};
  protected readonly now: PlanScopeData = this.res.overallNow ?? EMPTY;
  protected readonly budget: PlanScopeData = this.res.overallBudget ?? EMPTY;
  protected readonly planItems: PlanItem[] = Array.isArray(this.res.planItems) && this.res.planItems.length ? this.res.planItems : [];
  protected selectedDomain = '';
  protected selectedTech = '';
  protected openIdx: number | null = null;
  /** now = "What we can do now" card · budget = "What needs budget" card · all = both with the scope bar. */
  @Input() part: 'all' | 'now' | 'budget' = 'all';

  protected toggle(i: number): void { this.openIdx = this.openIdx === i ? null : i; }
  /** Legacy re-requested with ?tech/&domain; the mock payload is identical for every scope. */
  protected onScope(s: CScope): void { this.selectedDomain = s.domain; this.selectedTech = s.tech; }
}
