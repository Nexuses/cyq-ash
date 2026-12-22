import { ChangeDetectionStrategy, ChangeDetectorRef, Component, Input, OnInit, inject } from '@angular/core';
import { DecimalPipe, NgTemplateOutlet } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { CyqIconComponent } from '../../../ui/cyq-icon.component';
import {
  BillOfWorkRow, DomainSummary, TechSummary,
  REMEDIATION_DOMAIN_TECHS, REMEDIATION_DOMAIN_SUMMARIES, REMEDIATION_TECH_SUMMARIES, REMEDIATION_TECH_CATALOG,
} from '../../../../components/widgets/remediation-planner-data';
import { C_BASE, CScopeSelectComponent, CScope } from './c-shared';
import { CPagerComponent, pageSlice } from '../../../widgets/group-c/c-pager.component';
import { VizMeterComponent, type VizSegment } from '../../../ui/viz/viz';
import { CapexBomRow, PlannerBand, PlannerCurrency, RemediationPlannerLinks } from '../../../widgets/links/remediation-planner.links';

type Band = PlannerBand;
/** Worksheet parts: bw = bill of work · bm = capex bill of materials · tct = team capacity (editable).
 *  Dashboard parts: summary = KPIs · benchmark = benchmark vs custom + by domain / technology · capacity = team capacity (read-only). */
export type RemediationPlannerPart = 'all' | 'bw' | 'bm' | 'tct' | 'summary' | 'benchmark' | 'capacity';

/**
 * Legacy: remediation-planner-widget.component.ts + remediation-planner-data.ts.
 * Worksheet (editable Bill of Work, day-rates, currency, Benchmark/Custom, Capex BOM, team capacity) + Dashboard.
 * All calculations and constants are ported verbatim; state persists in the same localStorage key.
 */
/** Shown under the bill of work (composite) or in its info pop-over (single part). */
const EXPLAIN = `<b>How man-days &amp; cost are derived:</b> Benchmark man-days = gaps × band effort (Light 1.5 / Moderate 6 / Project 15) — bucket estimation, Project band anchored to vendor professional-services scoping. <b>Benchmark cost</b> = man-days × benchmark day-rate by skill band (India rate card (₹); rate = annual salary ÷ 220 billable days × 1.4 overhead × 1.8 market margin). In <b>Custom</b> mode the customer enters his own day-rates once and cost = man-days × his rate, shown against the Benchmark. Sources: OwnYourCareer 2026 &amp; PayScale India 2026 (India); Robert Half US Salary Guide 2026 (international).`;

@Component({
  selector: 'cq-c-remediation-planner',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [DecimalPipe, NgTemplateOutlet, FormsModule, CyqIconComponent, CScopeSelectComponent, CPagerComponent, VizMeterComponent],
  template: `
    <div class="rp" [attr.data-rev]="st.rev()" [class.bare]="bare" [class.all]="part === 'all'">
      @if (part === 'all') {
      <header class="rp-head">
            <p class="rp-sub">Worksheet to calculate · Dashboard to read the numbers. <b>Benchmark</b> = our recommended rates (locked); switch to <b>Custom</b> to enter the customer's own rates and compare.</p>
        <div class="rp-head-ctl">
          <div class="cq-seg" role="tablist" aria-label="Planner view">
            <button type="button" role="tab" [class.is-active]="activeTab === 'worksheet'" [attr.aria-selected]="activeTab === 'worksheet'" (click)="activeTab = 'worksheet'">Worksheet</button>
            <button type="button" role="tab" [class.is-active]="activeTab === 'dashboard'" [attr.aria-selected]="activeTab === 'dashboard'" (click)="activeTab = 'dashboard'">Dashboard</button>
          </div>
          <button type="button" class="cq-btn cq-anim-host" (click)="resetAllEdits()"><cq-icon name="refresh" [size]="14" /> Reset all edits</button>
        </div>
      </header>
      }

      @if (showWorksheet) {
        <!-- ================= WORKSHEET ================= -->
        @if (has('bw')) {
        <section class="filters">
          <cq-c-scope [domain]="selectedDomain" [tech]="selectedTech" (scopeChanged)="onScopeChanged($event)" />
          <div class="rates">
            <span class="eyebrow">Day-rate ({{ currency }})</span>
            @for (b of bands; track b) {
              <label class="rate" [class.editable]="rateMode === 'standard'">
                <span class="sk" [class.l1]="b === 'L1'" [class.l2]="b === 'L2'" [class.l3]="b === 'L3'">{{ b }}</span>
                @if (rateMode === 'standard') {
                  <input type="number" class="in-rate num" [(ngModel)]="standardRates[b]" (ngModelChange)="onStateMutated()" placeholder="Rate" [attr.aria-label]="b + ' day-rate'" />
                } @else {
                  <span class="num rate-val">{{ formatCurr(benchmarkRates[b]) }}</span>
                }
              </label>
            }
          </div>
          @if (part !== 'all') {
            <button type="button" class="cq-btn cq-anim-host reset" (click)="resetAllEdits()"><cq-icon name="refresh" [size]="14" /> Reset all edits</button>
          }
        </section>

        <article class="panel bowp">
          <header class="ph">
            @if (part === 'all') { <h4 class="cq-card-title">Bill of Work</h4> } @else {
              <div class="ctl">
                <cq-c-pager label="Bill of work rows" [page]="bowPage" [size]="BOW_PAGE" [total]="bowVisibleAll.length" (pageChange)="bowPage = $event" />
                <button type="button" class="cq-btn info-btn" (click)="showExplain = !showExplain" [attr.aria-expanded]="showExplain"><cq-icon name="info" [size]="14" /> How it’s derived</button>
              </div>
            }
            <div class="ctl">
              <label class="mini"><span class="eyebrow">Currency</span>
                <select [(ngModel)]="currency" (ngModelChange)="onStateMutated()">
                  <option value="INR">INR ₹</option><option value="USD">USD $</option><option value="EUR">EUR €</option><option value="GBP">GBP £</option>
                </select>
              </label>
              <div class="mini"><span class="eyebrow">Rates</span>
                <div class="cq-seg">
                  <button type="button" [class.is-active]="rateMode === 'benchmark'" (click)="setRateMode('benchmark')">Benchmark</button>
                  <button type="button" [class.is-active]="rateMode === 'standard'" (click)="setRateMode('standard')">Custom</button>
                </div>
              </div>
            </div>
          </header>
          <div class="tw">
            <table class="t bow">
              <thead>
                <tr>
                  <th class="c">Incl.</th><th class="c">Code</th><th>Sub-category</th><th class="c">Skill</th><th class="c">Gaps</th>
                  <th class="c">Man-days (md)</th><th class="c">Total man-days</th><th class="c">Opex</th><th class="c">Capex</th><th class="r">Cost ({{ currency }})</th>
                </tr>
              </thead>
              <tbody>
                @for (row of bowRowsView; track $index) {
                  @if (row.sectionHeader) {
                    <tr class="sec" (click)="toggleSectionCollapse(row.sectionCode)">
                      <td class="c" (click)="$event.stopPropagation()">
                        <input type="checkbox" [checked]="isSectionAllIncluded(row.sectionCode)" (change)="toggleSectionInclusion(row.sectionCode, $event)" [attr.aria-label]="'Include section ' + row.subCategory" />
                      </td>
                      <td class="c code-b">{{ row.code }}</td>
                      <td colspan="8">
                        <div class="sec-flex">
                          <span>{{ row.subCategory }}</span>
                          <button type="button" class="collapse" (click)="toggleSectionCollapse(row.sectionCode, $event)"
                                  [attr.aria-expanded]="!isSectionCollapsed(row.sectionCode)" [attr.title]="isSectionCollapsed(row.sectionCode) ? 'Expand section' : 'Collapse section'">
                            <cq-icon name="chevron-down" [size]="14" [class.rot]="isSectionCollapsed(row.sectionCode)" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  } @else if (!isSectionCollapsed(row.sectionCode)) {
                    <tr [class.excluded]="!row.included">
                      <td class="c"><input type="checkbox" [(ngModel)]="row.included" (ngModelChange)="onStateMutated()" [attr.aria-label]="'Include ' + row.subCategory" /></td>
                      <td class="c code">{{ row.code }}</td>
                      <td class="name">{{ row.subCategory }}</td>
                      <td class="c"><span class="sk" [class.l1]="row.skill === 'L1'" [class.l2]="row.skill === 'L2'" [class.l3]="row.skill === 'L3'">{{ row.skill }}</span></td>
                      <td class="c num b">{{ row.gaps }}</td>
                      <td class="c">
                        @if (rateMode === 'standard') {
                          <input type="number" step="0.5" min="0" class="in-md num" [(ngModel)]="row.manDays" (ngModelChange)="onStateMutated()" [disabled]="!row.included" title="Man-days per gap" />
                        } @else {
                          <span class="num">{{ row.manDays | number:'1.1-1' }}</span>
                        }
                      </td>
                      <td class="c num hi">{{ calcRowTotalManDays(row) | number:'1.1-1' }}</td>
                      <td class="c">
                        <select class="pill" [(ngModel)]="row.opex" (ngModelChange)="onStateMutated()" aria-label="Opex"><option value="Yes">Yes</option><option value="No">No</option></select>
                      </td>
                      <td class="c">
                        <select class="pill" [(ngModel)]="row.capex" (ngModelChange)="onCapexChange(row); onStateMutated()" aria-label="Capex"><option value="Yes">Yes</option><option value="No">No</option></select>
                      </td>
                      <td class="r num cost">{{ row.included && row.opex === 'Yes' ? formatCurr(calcRowCost(row)) : '—' }}</td>
                    </tr>
                  }
                }
              </tbody>
              <tfoot>
                <tr class="tot">
                  <td colspan="4"><b>Total</b></td>
                  <td class="c num hi">{{ totalGapsSelected }}</td>
                  <td class="c num muted">{{ averageManDaysPerGap | number:'1.1-1' }} md/gap</td>
                  <td class="c num hi">{{ totalManDaysSelected | number:'1.1-1' }} md</td>
                  <td colspan="2"></td>
                  <td class="r num hi">{{ formatCurr(totalCostSelected) }}</td>
                </tr>
              </tfoot>
            </table>
          </div>
          @if (part !== 'all' && showExplain) {
            <div class="explain well pop" role="note">
              <cq-icon name="book" [size]="16" />
              <p>${EXPLAIN}</p>
              <button type="button" class="act pop-x" (click)="showExplain = false" aria-label="Close"><cq-icon name="close" [size]="12" /></button>
            </div>
          }
        </article>

        @if (part === 'all') {
        <div class="explain well">
          <cq-icon name="book" [size]="16" />
          <p>${EXPLAIN}</p>
        </div>
        }
        }

        <!-- Capex BOM -->
        @if (has('bm')) {
        <article class="panel">
          <header class="ph">
            <div>
              @if (part === 'all') { <h4 class="cq-card-title">Capex — Bill of Materials</h4> }
              <span class="ph-sub">every technology flagged Capex = Yes appears here ({{ capexBomItems.length }} items)</span>
            </div>
            <button type="button" class="cq-btn is-primary" (click)="addCapexRow()">+ Add line item (any technology)</button>
          </header>
          <div class="tw">
            <table class="t bom">
              <thead>
                <tr><th class="c">S.No</th><th>Technology</th><th>Item</th><th>Part code</th><th class="c">Qty</th><th class="r">Unit cost ({{ currency }})</th><th class="r">Total</th><th class="c"><span class="sr">Actions</span></th></tr>
              </thead>
              <tbody>
                @for (item of capexBomItems; track item.id; let i = $index) {
                  <tr [class.subrow]="item.parentId">
                    <td class="c num muted b">@if (item.parentId) { <span class="indent">↳ </span> }{{ getBomItemSNo(i) }}</td>
                    <td>
                      @if (item.tech && !item.isSelectingTech && !item.isCustomTech) {
                        <div class="tags">
                          @for (t of getTechTags(item.tech); track t; let first = $first) {
                            <span class="tag">{{ t }}
                              @if (!item.parentId && first) {
                                <button type="button" class="tag-x" (click)="openTechSelect(item)" title="Change technology / choose from dropdown" aria-label="Change technology"><cq-icon name="close" [size]="11" /></button>
                              }
                            </span>
                          }
                        </div>
                      }
                      @if (item.isCustomTech && !item.parentId) {
                        <input type="text" class="in-bom" [(ngModel)]="item.customTechInput" (blur)="finishCustomTech(item, i)" (keydown.enter)="finishCustomTech(item, i)" placeholder="Type technology name..." autofocus />
                      }
                      @if ((item.isSelectingTech || !item.tech) && !item.isCustomTech && !item.parentId) {
                        <select class="in-bom" [ngModel]="item.tech" (ngModelChange)="onCapexTechDropdownChange(item, $event)" (blur)="onCapexDropdownBlur(item, i)" autofocus aria-label="Technology">
                          <option value="" disabled>Select technology</option>
                          @for (t of getAvailableTechsForBomRow(item); track t) { <option [value]="t">{{ t }}</option> }
                          <option value="__others__">Others</option>
                        </select>
                      }
                    </td>
                    <td><input type="text" class="in-bom" [(ngModel)]="item.item" (ngModelChange)="onStateMutated()" placeholder="Item / product" aria-label="Item" /></td>
                    <td><input type="text" class="in-bom" [(ngModel)]="item.partCode" (ngModelChange)="onStateMutated()" placeholder="Part code" aria-label="Part code" /></td>
                    <td class="c"><input type="number" class="in-num num" [(ngModel)]="item.qty" (ngModelChange)="onStateMutated()" min="0" aria-label="Quantity" /></td>
                    <td class="r"><input type="number" class="in-num wide num" [(ngModel)]="item.unitCost" (ngModelChange)="onStateMutated()" min="0" aria-label="Unit cost" /></td>
                    <td class="r num b">{{ formatCurr(item.qty * item.unitCost) }}</td>
                    <td class="c">
                      <div class="acts">
                        @if (!item.parentId) {
                          <button type="button" class="act" (click)="addCapexSubRow(i)" title="Add sub-row under this item (+)" aria-label="Add sub-row">+</button>
                        }
                        <button type="button" class="act del" (click)="removeCapexRow(i)" title="Remove item" aria-label="Remove item"><cq-icon name="close" [size]="12" /></button>
                      </div>
                    </td>
                  </tr>
                } @empty {
                  <tr><td colspan="8" class="empty">No Capex items added yet. Select <b>Capex = Yes</b> in the Bill of Work or click <b>+ Add line item</b> above.</td></tr>
                }
              </tbody>
              <tfoot>
                <tr class="tot"><td colspan="6" class="r"><b>Capex total (all techs)</b></td><td class="r num hi">{{ formatCurr(capexTotalAllTechs) }}</td><td></td></tr>
              </tfoot>
            </table>
          </div>
        </article>
        }

        @if (has('tct')) { <ng-container *ngTemplateOutlet="timeline; context: { editable: true }" /> }
      } @else {
        <!-- ================= DASHBOARD ================= -->
        @if (has('summary')) {
        <section class="filters">
          <label class="mini"><span class="eyebrow">Currency</span>
            <select [(ngModel)]="currency" (ngModelChange)="st.touch()">
              <option value="INR">INR ₹</option><option value="USD">USD $</option><option value="EUR">EUR €</option><option value="GBP">GBP £</option>
            </select>
          </label>
          <div class="mini"><span class="eyebrow">Rates</span>
            <div class="cq-seg">
              <button type="button" [class.is-active]="rateMode === 'benchmark'" (click)="rateMode = 'benchmark'; st.touch()">Benchmark</button>
              <button type="button" [class.is-active]="rateMode === 'standard'" (click)="rateMode = 'standard'; st.touch()">Custom</button>
            </div>
          </div>
        </section>

        <section class="kpis">
          <div class="kpi well"><span class="eyebrow">Gaps in scope</span><span class="kv num">{{ orgSummary.gaps | number }}</span></div>
          <div class="kpi well"><span class="eyebrow">Effort</span><span class="kv num">{{ orgSummary.effort | number }} <small>md</small></span></div>
          <div class="kpi well"><span class="eyebrow">Opex ({{ rateMode === 'benchmark' ? 'Benchmark' : 'Custom' }})</span><span class="kv num">{{ formatCurr(dashboardOpex) }}</span></div>
          <div class="kpi well"><span class="eyebrow">Capex (BOM)</span><span class="kv num">{{ formatCurr(capexTotalAllTechs) }}</span></div>
          <div class="kpi well grand"><span class="eyebrow">Grand total</span><span class="kv num">{{ formatCurr(dashboardOpex + capexTotalAllTechs) }}</span></div>
          <div class="kpi well"><span class="eyebrow">Time to finish</span><span class="kv">{{ timelineLongestWorkingUnits.formatted }}</span></div>
          <div class="kpi well split">
            <span class="eyebrow">Skill split (effort · cost)</span>
            <cq-viz-meter variant="lines" [segments]="skillSplitMeter()" unit=" md" [height]="28" [lineGap]="7" [legend]="false" />
            <div class="sleg">
              <span class="seg-l1"><i></i><b>L1</b> {{ teamBandEffort.L1 | number }} md · {{ formatCurr(teamBandEffort.L1 * rateForBand('L1')) }}</span>
              <span class="seg-l2"><i></i><b>L2</b> {{ teamBandEffort.L2 | number }} md · {{ formatCurr(teamBandEffort.L2 * rateForBand('L2')) }}</span>
              <span class="seg-l3"><i></i><b>L3</b> {{ teamBandEffort.L3 | number }} md · {{ formatCurr(teamBandEffort.L3 * rateForBand('L3')) }}</span>
            </div>
          </div>
        </section>
        }

        @if (has('benchmark')) {
        @if (part === 'benchmark') {
          <div class="cq-seg bview" role="tablist" aria-label="Benchmark view">
            <button type="button" role="tab" [class.is-active]="bview === 'bench'" [attr.aria-selected]="bview === 'bench'" (click)="bview = 'bench'">Benchmark vs custom</button>
            <button type="button" role="tab" [class.is-active]="bview === 'domain'" [attr.aria-selected]="bview === 'domain'" (click)="bview = 'domain'">By domain</button>
            <button type="button" role="tab" [class.is-active]="bview === 'tech'" [attr.aria-selected]="bview === 'tech'" (click)="bview = 'tech'">By technology</button>
          </div>
        }
        @if (part === 'all' || bview === 'bench') {
        <article class="panel">
          <header class="ph"><div>@if (part === 'all') { <h4 class="cq-card-title">Benchmark vs Custom</h4> }<span class="ph-sub">our recommended rates vs the customer's own</span></div></header>
          <div class="tw">
            <table class="t">
              <thead><tr><th>Skill band</th><th class="r">Benchmark effort</th><th class="r">Benchmark cost</th><th class="r">Custom effort</th><th class="r">Custom cost</th><th class="r">Δ effort</th><th class="r">Δ cost</th></tr></thead>
              <tbody>
                @for (row of benchVsStdData; track row.band) {
                  <tr>
                    <td><span class="sk" [class.l1]="row.band === 'L1'" [class.l2]="row.band === 'L2'" [class.l3]="row.band === 'L3'">{{ row.band }}</span></td>
                    <td class="r num">{{ row.bEffort | number }} md</td>
                    <td class="r num">{{ formatCurr(row.bCost) }}</td>
                    <td class="r num">{{ row.sEffort | number }} md</td>
                    <td class="r num">{{ formatCurr(row.sCost) }}</td>
                    <td class="r num" [class.neg]="getDeltaPercent(row.sEffort, row.bEffort) < 0" [class.pos]="getDeltaPercent(row.sEffort, row.bEffort) > 0">{{ getDeltaPercent(row.sEffort, row.bEffort) | number:'1.1-1' }}%</td>
                    <td class="r num" [class.neg]="getDeltaPercent(row.sCost, row.bCost) < 0" [class.pos]="getDeltaPercent(row.sCost, row.bCost) > 0">{{ getDeltaPercent(row.sCost, row.bCost) | number:'1.1-1' }}%</td>
                  </tr>
                }
                @let t = benchVsStdTotal;
                <tr class="tot">
                  <td><b>Total</b></td>
                  <td class="r num"><b>{{ t.bEffort | number }} md</b></td>
                  <td class="r num"><b>{{ formatCurr(t.bCost) }}</b></td>
                  <td class="r num"><b>{{ t.sEffort | number }} md</b></td>
                  <td class="r num"><b>{{ formatCurr(t.sCost) }}</b></td>
                  <td class="r num" [class.neg]="t.deltaEffort < 0" [class.pos]="t.deltaEffort > 0"><b>{{ t.deltaEffort | number:'1.1-1' }}%</b></td>
                  <td class="r num" [class.neg]="t.deltaCost < 0" [class.pos]="t.deltaCost > 0"><b>{{ t.deltaCost | number:'1.1-1' }}%</b></td>
                </tr>
              </tbody>
            </table>
          </div>
          <p class="foot">Benchmark = our recommended day-rates &amp; standard man-days. Custom = the customer's own day-rates (and any edited man-days). Δ shows how far the customer is from the benchmark.</p>
        </article>
        }

        <div class="two" [class.solo]="part !== 'all'">
          @if (part === 'all' || bview === 'domain') {
          <article class="panel">
            @if (part === 'all') { <header class="ph"><h4 class="cq-card-title">By domain</h4></header> }
            <div class="tw">
              <table class="t">
                <thead><tr><th>Domain</th><th class="c">Techs</th><th class="c">Gaps</th><th class="c">Effort</th><th class="r">Opex</th><th class="r">Capex</th><th class="r">Total</th></tr></thead>
                <tbody>
                  @for (d of domainSummaryRows; track d.domain) {
                    <tr>
                      <td class="name"><b>{{ d.domain }}</b></td>
                      <td class="c num">{{ d.techs }}</td><td class="c num">{{ d.gaps }}</td><td class="c num">{{ d.effort | number }} md</td>
                      <td class="r num">{{ formatCurr(d.opex) }}</td><td class="r num">{{ formatCurr(d.capex) }}</td><td class="r num hi">{{ formatCurr(d.total) }}</td>
                    </tr>
                  }
                  <tr class="tot">
                    <td><b>Org total</b></td><td class="c num"><b>{{ orgSummary.techs }}</b></td><td class="c num"><b>{{ orgSummary.gaps }}</b></td><td class="c num"><b>{{ orgSummary.effort | number }} md</b></td>
                    <td class="r num"><b>{{ formatCurr(orgSummary.opex) }}</b></td><td class="r num"><b>{{ formatCurr(orgSummary.capex) }}</b></td><td class="r num hi"><b>{{ formatCurr(orgSummary.total) }}</b></td>
                  </tr>
                </tbody>
              </table>
            </div>
          </article>
          }

          @if (part === 'all' || bview === 'tech') {
          <article class="panel">
            @if (part === 'all') { <header class="ph"><h4 class="cq-card-title">By technology</h4></header> }
            <div class="tw">
              <table class="t">
                <thead><tr><th>Technology</th><th>Domain</th><th class="c">Gaps</th><th class="c">Effort</th><th class="r">Opex</th><th class="r">Capex</th><th class="r">Total</th></tr></thead>
                <tbody>
                  @for (t of techRowsView; track t.technology) {
                    <tr>
                      <td class="name"><b>{{ t.technology }}</b></td><td class="muted small">{{ t.domain }}</td>
                      <td class="c num">{{ t.gaps }}</td><td class="c num">{{ t.effort | number }} md</td>
                      <td class="r num">{{ formatCurr(t.opex) }}</td><td class="r num">{{ formatCurr(t.capex) }}</td><td class="r num hi">{{ formatCurr(t.total) }}</td>
                    </tr>
                  }
                </tbody>
              </table>
            </div>
            @if (part !== 'all') {
              <div class="pg-row"><cq-c-pager label="Technologies" [page]="techPage" [size]="TECH_PAGE" [total]="techSummaryRows.length" (pageChange)="techPage = $event" /></div>
            }
          </article>
          }
        </div>
        }

        @if (has('capacity')) { <ng-container *ngTemplateOutlet="timeline; context: { editable: false }" /> }
      }
    </div>

    <!-- Team capacity & timeline (editable on Worksheet, read-only engineers on Dashboard) -->
    <ng-template #timeline let-editable="editable">
      <article class="panel">
        <header class="ph">
          <div>
            @if (part === 'all') { <h4 class="cq-card-title">Team capacity &amp; timeline</h4> }
            <span class="ph-sub">effort stays fixed; more engineers cut the working-days, not the man-days</span>
          </div>
          <div class="ctl">
            <label class="mini"><span class="eyebrow">Working days / wk</span>
              <select [(ngModel)]="workingDaysPerWeek" (ngModelChange)="onStateMutated()">
                @for (n of weekDays; track n) { <option [ngValue]="n">{{ n }} {{ n === 1 ? 'day' : 'days' }} / wk</option> }
              </select>
            </label>
            <label class="mini"><span class="eyebrow">View metric</span>
              <select [(ngModel)]="timelineMetric" (ngModelChange)="onStateMutated()">
                <option value="days">Days</option><option value="weeks">Weeks</option>
              </select>
            </label>
          </div>
        </header>
        <div class="cap-grid">
          @for (b of bands; track b) {
            <div class="cap well">
              <div class="cap-top">
                <span class="sk" [class.l1]="b === 'L1'" [class.l2]="b === 'L2'" [class.l3]="b === 'L3'">{{ b }}</span>
                @if (editable) {
                  <span>engineers available</span>
                  <input type="number" class="in-eng num" [(ngModel)]="teamCapacity[b]" (ngModelChange)="onStateMutated()" min="1" [attr.aria-label]="b + ' engineers available'" />
                } @else {
                  <span>engineers available: <b class="num">{{ teamCapacity[b] }}</b></span>
                }
              </div>
              <div class="cap-val num">{{ calcCapacityWorkingUnits(teamBandEffort[b], teamCapacity[b]).formatted }}</div>
              <div class="cap-sub num">{{ teamBandEffort[b] | number }} man-days</div>
            </div>
          }
          <div class="cap sum">
            <span class="eyebrow">Time to finish</span>
            <div class="sum-val num">{{ timelineLongestWorkingUnits.formatted }}</div>
            <div class="cap-sub">Total effort · <span class="num">{{ totalTeamEffort | number }}</span> man-days</div>
            <div class="sum-foot">longest band; bands run in parallel</div>
          </div>
        </div>
      </article>
    </ng-template>
  `,
  styles: [C_BASE + `
    .rp { display: flex; flex-direction: column; gap: var(--cq-s4); }
    .rp-head { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: var(--cq-s3); }
    .rp-sub { flex: 1 1 360px; margin: 0; font: var(--cq-text-small); color: var(--cq-text-3); }
    .rp-sub b { color: var(--cq-text); }
    .rp-head-ctl { display: flex; flex-wrap: wrap; gap: var(--cq-s2); align-items: center; }
    .cq-seg button { height: 28px; padding: 0 14px; }
    .filters .reset { margin-left: auto; }
    /* One part on its own: the card is the panel, so drop the inner panel chrome. */
    .rp.bare .panel { border: 0; background: transparent; padding: 0; }
    .rp.bare .tw { margin: 0; padding: 0; }
    /* Single-part compact mode: tighter rows so a page fits the builder card. */
    .rp:not(.all) .t td { padding-top: 4px; padding-bottom: 4px; }
    .rp:not(.all) .t th { padding-top: 6px; padding-bottom: 6px; }
    .rp:not(.all) .panel { position: relative; }
    .bowp > .ph { justify-content: space-between; }
    .info-btn { height: 28px; }
    .explain.pop { position: absolute; z-index: 5; left: 0; right: 0; top: 40px; padding-right: 44px; background: var(--cq-surface-solid);
      border-color: var(--cq-border-strong); box-shadow: var(--cq-shadow); animation: cq-rise 250ms var(--cq-ease) both; }
    .pop-x { position: absolute; top: 8px; right: 8px; }
    .bview { align-self: flex-start; max-width: 100%; overflow-x: auto; }
    .bview button { white-space: nowrap; }
    .two.solo { grid-template-columns: 1fr !important; }
    .pg-row { display: flex; justify-content: flex-end; margin-top: var(--cq-s3); }

    .filters { display: flex; flex-wrap: wrap; align-items: center; gap: var(--cq-s3) var(--cq-s5); }
    .rates { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; }
    .rate { display: inline-flex; align-items: center; gap: 6px; height: 32px; padding: 0 8px 0 4px; border-radius: var(--cq-r-pill); border: 1px solid var(--cq-border); background: var(--cq-surface-2); }
    .rate.editable { border-color: color-mix(in oklab, var(--cq-accent) 40%, var(--cq-border)); }
    .rate .sk { border-radius: var(--cq-r-pill); }
    .rate-val { font: var(--cq-text-data); color: var(--cq-text); }
    .mini { display: inline-flex; align-items: center; gap: 8px; }

    select, input[type=number], input[type=text] { font: var(--cq-text-small); color: var(--cq-text); background: var(--cq-surface-2); border: 1px solid var(--cq-border);
      border-radius: var(--cq-r-chip); height: 30px; padding: 0 8px; min-width: 0; transition: border-color var(--cq-d-fast) var(--cq-ease); }
    select:hover, input:hover { border-color: var(--cq-border-strong); }
    select option { background: var(--cq-surface-solid); color: var(--cq-text); }
    input:disabled { opacity: .45; }
    .rate .in-rate { width: 84px; height: 24px; border: 0; background: transparent; padding: 0 2px; }
    .in-md { width: 70px; text-align: center; }
    .in-num { width: 70px; text-align: right; }
    .in-num.wide { width: 110px; }
    .in-bom { width: 100%; min-width: 120px; }
    .in-eng { width: 64px; margin-left: auto; text-align: center; }
    .pill { border-radius: var(--cq-r-pill); height: 26px; padding: 0 6px; }

    .panel { border: 1px solid var(--cq-border); border-radius: var(--cq-r-inner); background: var(--cq-surface-2); padding: var(--cq-s4); min-width: 0; }
    .ph { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: var(--cq-s3); margin-bottom: var(--cq-s3); }
    .ph-sub { display: block; margin-top: 2px; font: var(--cq-text-small); color: var(--cq-text-3); }
    .ctl { display: flex; flex-wrap: wrap; gap: var(--cq-s3); align-items: center; }

    .tw { overflow-x: auto; margin: 0 calc(-1 * var(--cq-s4)); padding: 0 var(--cq-s4); }
    .t { width: 100%; border-collapse: separate; border-spacing: 0; font: var(--cq-text-small); }
    .t.bow { min-width: 860px; } .t.bom { min-width: 900px; } .t { min-width: 620px; }
    .t th { position: sticky; top: 0; font: var(--cq-text-label); letter-spacing: .06em; text-transform: uppercase; color: var(--cq-text-3); text-align: left;
      padding: 8px 10px; border-bottom: 1px solid var(--cq-border-strong); background: var(--cq-surface-solid); white-space: nowrap; }
    .t td { padding: 7px 10px; border-bottom: 1px solid var(--cq-border); vertical-align: middle; color: var(--cq-text-2); }
    .t tbody tr { transition: background-color var(--cq-d-fast) var(--cq-ease); }
    .t tbody tr:hover { background: var(--cq-surface-3); }
    .c { text-align: center !important; } .r { text-align: right !important; }
    .b { font-weight: 700; color: var(--cq-text) !important; }
    .hi { font-weight: 700; color: var(--cq-accent) !important; }
    .muted { color: var(--cq-text-3) !important; } .small { font-size: 11.5px; }
    .name { color: var(--cq-text) !important; }
    .code { font: var(--cq-text-data); color: var(--cq-text-3); } .code-b { font: var(--cq-text-label); color: var(--cq-text); }
    .cost { color: var(--cq-text) !important; font-weight: 600; }
    tr.sec { cursor: pointer; background: color-mix(in oklab, var(--cq-accent) 7%, transparent); }
    tr.sec td { color: var(--cq-text); font-weight: 700; border-bottom-color: var(--cq-border-strong); }
    .sec-flex { display: flex; justify-content: space-between; align-items: center; gap: 8px; }
    .collapse { display: inline-grid; place-items: center; width: 26px; height: 26px; border-radius: var(--cq-r-chip); border: 1px solid var(--cq-border); background: var(--cq-surface-2); color: var(--cq-text-2); cursor: pointer; }
    .collapse cq-icon { transition: transform var(--cq-d-base) var(--cq-ease); }
    .collapse cq-icon.rot { transform: rotate(-90deg); }
    tr.excluded td { opacity: .45; }
    tr.excluded td:first-child { opacity: 1; }
    .tot td { border-top: 1px solid var(--cq-border-strong); border-bottom: 0; color: var(--cq-text); background: var(--cq-surface-2); font-weight: 600; }
    .neg { color: var(--cq-good) !important; } .pos { color: var(--cq-critical) !important; }
    input[type=checkbox] { width: 16px; height: 16px; accent-color: var(--cq-accent); cursor: pointer; }

    .explain { display: flex; gap: var(--cq-s3); padding: var(--cq-s3) var(--cq-s4); color: var(--cq-text-3); }
    .explain cq-icon { flex: none; color: var(--cq-accent); margin-top: 2px; }
    .explain p { margin: 0; font: var(--cq-text-small); line-height: 1.55; }
    .explain b { color: var(--cq-text-2); }

    .subrow td { background: color-mix(in oklab, var(--cq-accent) 4%, transparent); }
    .indent { color: var(--cq-text-3); }
    .tags { display: inline-flex; flex-wrap: wrap; gap: 6px; align-items: center; }
    .tag { display: inline-flex; align-items: center; gap: 4px; padding: 3px 4px 3px 9px; border-radius: var(--cq-r-pill); font: var(--cq-text-data); font-weight: 600;
      color: var(--cq-accent); background: var(--cq-accent-soft); border: 1px solid color-mix(in oklab, var(--cq-accent) 30%, transparent); }
    .tag-x { display: inline-grid; place-items: center; width: 18px; height: 18px; border: 0; border-radius: 50%; background: transparent; color: inherit; cursor: pointer; }
    .tag-x:hover { background: var(--cq-surface-3); }
    .acts { display: inline-flex; gap: 4px; }
    .act { display: inline-grid; place-items: center; width: 26px; height: 26px; border-radius: var(--cq-r-chip); border: 1px solid var(--cq-border); background: var(--cq-surface-2); color: var(--cq-text-2); cursor: pointer; font: var(--cq-text-title); }
    .act:hover { color: var(--cq-accent); border-color: var(--cq-border-strong); }
    .act.del:hover { color: var(--cq-critical); }
    .empty { text-align: center; padding: 18px 12px !important; color: var(--cq-text-3) !important; }
    .empty b { color: var(--cq-text-2); }
    .sr { position: absolute; width: 1px; height: 1px; overflow: hidden; clip: rect(0 0 0 0); }

    .kpis { display: grid; gap: var(--cq-s3); grid-template-columns: repeat(2, minmax(0, 1fr)); }
    @container w2 (min-width: 720px) { .kpis { grid-template-columns: repeat(3, minmax(0, 1fr)); } }
    @container w2 (min-width: 1100px) { .kpis { grid-template-columns: repeat(6, minmax(0, 1fr)); } }
    .kpi { display: flex; flex-direction: column; gap: 6px; padding: var(--cq-s3) var(--cq-s4); min-width: 0; }
    .kv { font: var(--cq-text-metric-sm); font-size: 19px; letter-spacing: -.01em; color: var(--cq-text); overflow-wrap: anywhere; }
    .kv small { font: var(--cq-text-small); color: var(--cq-text-3); }
    .grand { border-color: color-mix(in oklab, var(--cq-accent) 40%, var(--cq-border)); background: var(--cq-accent-soft); }
    .grand .kv { color: var(--cq-accent); }
    .split { grid-column: 1 / -1; }
    .split cq-viz-meter { width: 100%; }
    .sleg { display: flex; flex-wrap: wrap; gap: 6px 18px; font: var(--cq-text-data); color: var(--cq-text-2); margin-top: 4px; }
    .sleg span { display: inline-flex; align-items: center; gap: 6px; }
    .sleg i { width: 8px; height: 8px; border-radius: 3px; background: var(--sk); }
    .sleg b { color: var(--sk); }
    .foot { margin: var(--cq-s3) 0 0; font: var(--cq-text-small); color: var(--cq-text-3); }
    .two { display: grid; gap: var(--cq-s4); grid-template-columns: 1fr; }
    @container w2 (min-width: 1280px) { .two { grid-template-columns: 1fr 1fr; } }

    .cap-grid { display: grid; gap: var(--cq-s3); grid-template-columns: 1fr; }
    @container w2 (min-width: 560px) { .cap-grid { grid-template-columns: 1fr 1fr; } }
    @container w2 (min-width: 1000px) { .cap-grid { grid-template-columns: repeat(4, 1fr); } }
    .cap { display: flex; flex-direction: column; gap: 6px; padding: var(--cq-s4); min-width: 0; }
    .cap-top { display: flex; align-items: center; gap: 8px; font: var(--cq-text-small); color: var(--cq-text-2); }
    .cap-top b { color: var(--cq-text); }
    .cap-val { font: var(--cq-text-metric-sm); font-size: 20px; color: var(--cq-text); margin-top: 4px; }
    .cap-sub { font: var(--cq-text-data); color: var(--cq-text-3); }
    .cap.sum { border-radius: var(--cq-r-inner); background: var(--cq-hero-bg); border: 1px solid var(--cq-hero-ring); }
    /* Dark "hero" island (DESIGN.md §2): text stays light in both themes. */
    .cap.sum .eyebrow, .cap.sum .cap-sub, .cap.sum .sum-foot { color: rgba(237, 233, 254, .72); }
    .sum-val { font: var(--cq-text-metric); font-size: 26px; color: #f3f2fa; }
    .sum-foot { font: var(--cq-text-small); font-style: italic; }
  `],
})
export class C2RemediationPlannerComponent implements OnInit {
  private readonly cdr = inject(ChangeDetectorRef);
  /** Shared planner state: worksheet parts edit it, dashboard parts read it. */
  protected readonly st = inject(RemediationPlannerLinks);

  /** Which sheet row to show; 'all' = the whole planner with its Worksheet / Dashboard tabs. */
  @Input() part: RemediationPlannerPart = 'all';

  protected get showWorksheet(): boolean {
    return this.part === 'all' ? this.activeTab === 'worksheet' : this.part === 'bw' || this.part === 'bm' || this.part === 'tct';
  }
  protected has(p: RemediationPlannerPart): boolean { return this.part === 'all' || this.part === p; }
  /** Compact single-part mode: rows per page for the bill of work and the technology table. */
  protected readonly BOW_PAGE = 7;
  protected readonly TECH_PAGE = 8;
  protected bowPage = 0;
  protected techPage = 0;
  protected showExplain = false;
  protected bview: 'bench' | 'domain' | 'tech' = 'bench';

  /** Bill-of-work rows that are visible (collapsed sections hide their items). */
  protected get bowVisibleAll(): BillOfWorkRow[] {
    return this.billOfWorkRows.filter(r => r.sectionHeader || !this.isSectionCollapsed(r.sectionCode));
  }
  /** Whole list in the composite; one page in the single-part widget. */
  protected get bowRowsView(): BillOfWorkRow[] {
    return this.part === 'all' ? this.billOfWorkRows : pageSlice(this.bowVisibleAll, this.bowPage, this.BOW_PAGE);
  }
  protected get techRowsView(): TechSummary[] {
    return this.part === 'all' ? this.techSummaryRows : pageSlice(this.techSummaryRows, this.techPage, this.TECH_PAGE);
  }

  protected get bare(): boolean { return this.part === 'bw' || this.part === 'bm' || this.part === 'tct' || this.part === 'capacity'; }

  protected readonly bands: Band[] = ['L1', 'L2', 'L3'];
  protected readonly weekDays = [1, 2, 3, 4, 5, 6, 7];

  protected activeTab: 'worksheet' | 'dashboard' = 'worksheet';
  // Shared state lives in RemediationPlannerLinks; these accessors keep the original template and logic unchanged.
  protected get selectedDomain() { return this.st.selectedDomain; } protected set selectedDomain(v: string) { this.st.selectedDomain = v; }
  protected get selectedTech() { return this.st.selectedTech; } protected set selectedTech(v: string) { this.st.selectedTech = v; }
  protected get currency() { return this.st.currency; } protected set currency(v: PlannerCurrency) { this.st.currency = v; }
  protected get rateMode() { return this.st.rateMode; } protected set rateMode(v: 'benchmark' | 'standard') { this.st.rateMode = v; }
  protected get workingDaysPerWeek() { return this.st.workingDaysPerWeek; } protected set workingDaysPerWeek(v: number) { this.st.workingDaysPerWeek = v; }
  protected get timelineMetric() { return this.st.timelineMetric; } protected set timelineMetric(v: 'days' | 'weeks') { this.st.timelineMetric = v; }

  protected readonly allTechnologies = [
    'NGFW', 'Anti-Malware', 'AppSec', 'Data Security', 'Email Security', 'Endpoint Security', 'IAM', 'IPS', 'Micro-segmentation', 'NAC',
    'Active Directory', 'Routers & Switches', 'SD-WAN', 'SWG', 'Security Monitoring', 'VPN', 'Vulnerability Mgmt', 'WAF', 'Wireless',
  ];

  protected readonly currencyRates = {
    INR: { symbol: '₹', rate: 1 },
    USD: { symbol: '$', rate: 0.012 },
    EUR: { symbol: '€', rate: 0.011 },
    GBP: { symbol: '£', rate: 0.0095 },
  };

  protected benchmarkRates: Record<Band, number> = { L1: 9200, L2: 22900, L3: 40100 };
  protected get standardRates() { return this.st.standardRates; } protected set standardRates(v: Record<Band, number>) { this.st.standardRates = v; }
  protected get teamCapacity() { return this.st.teamCapacity; } protected set teamCapacity(v: Record<Band, number>) { this.st.teamCapacity = v; }

  protected get billOfWorkRows() { return this.st.billOfWorkRows; } protected set billOfWorkRows(v: BillOfWorkRow[]) { this.st.billOfWorkRows = v; }
  protected get capexBomItems() { return this.st.capexBomItems; } protected set capexBomItems(v: CapexBomRow[]) { this.st.capexBomItems = v; }
  protected readonly techSummaryRows: TechSummary[] = REMEDIATION_TECH_SUMMARIES;
  protected readonly domainSummaryRows: DomainSummary[] = REMEDIATION_DOMAIN_SUMMARIES;
  protected get techCustomData() { return this.st.techCustomData; } protected set techCustomData(v: Record<string, BillOfWorkRow[]>) { this.st.techCustomData = v; }
  private saveTimeout: ReturnType<typeof setTimeout> | null = null;
  private readonly storageKey = 'cyq_remediation_planner_state';

  protected readonly orgSummary = { techs: 19, gaps: 2794, effort: 18654, opex: 527021550, capex: 0, total: 527021550 };
  protected readonly teamBandEffort: Record<Band, number> = { L1: 1829, L2: 9317, L3: 7509 };
  protected rateForBand(b: Band): number {
    return this.rateMode === 'benchmark' ? this.benchmarkRates[b] : this.standardRates[b];
  }
  protected skillSplitMeter(): VizSegment[] {
    const e = this.teamBandEffort;
    return [
      { key: 'L1', label: 'L1', value: e.L1, tone: 'var(--sk-l1)' },
      { key: 'L2', label: 'L2', value: e.L2, tone: 'var(--sk-l2)' },
      { key: 'L3', label: 'L3', value: e.L3, tone: 'var(--sk-l3)' },
    ];
  }
  protected get collapsedSections() { return this.st.collapsedSections; }

  protected get benchVsStdData() {
    return [
      { band: 'L1' as const, bEffort: 1829, bCost: 1829 * this.benchmarkRates.L1, sEffort: 1829, sCost: 1829 * this.standardRates.L1 },
      { band: 'L2' as const, bEffort: 9317, bCost: 9317 * this.benchmarkRates.L2, sEffort: 9256, sCost: 9256 * this.standardRates.L2 },
      { band: 'L3' as const, bEffort: 7509, bCost: 7509 * this.benchmarkRates.L3, sEffort: 7294, sCost: 7294 * this.standardRates.L3 },
    ];
  }

  protected get benchVsStdTotal() {
    const d = this.benchVsStdData;
    const bEffort = d.reduce((a, r) => a + r.bEffort, 0);
    const bCost = d.reduce((a, r) => a + r.bCost, 0);
    const sEffort = d.reduce((a, r) => a + r.sEffort, 0);
    const sCost = d.reduce((a, r) => a + r.sCost, 0);
    return { bEffort, bCost, sEffort, sCost, deltaEffort: this.getDeltaPercent(sEffort, bEffort), deltaCost: this.getDeltaPercent(sCost, bCost) };
  }

  /** The first instance restores the saved state; later instances (other parts) share it. */
  ngOnInit(): void {
    if (this.st.loaded) return;
    this.st.loaded = true;
    this.loadStateFromStorage();
  }

  protected setRateMode(mode: 'benchmark' | 'standard'): void { this.rateMode = mode; this.onStateMutated(); }

  protected get availableTechsForDomain(): string[] { return REMEDIATION_DOMAIN_TECHS[this.selectedDomain] || this.allTechnologies; }

  protected onScopeChanged(scope: CScope): void {
    if (scope.domain) this.selectedDomain = scope.domain;
    if (scope.tech) {
      this.selectedTech = scope.tech;
    } else {
      const available = this.availableTechsForDomain;
      if (!available.includes(this.selectedTech)) this.selectedTech = available[0] || 'NGFW';
    }
    this.onTechChange();
  }

  protected onTechChange(): void { this.loadTechBillOfWork(); this.onStateMutated(); }

  protected loadTechBillOfWork(): void {
    if (this.techCustomData[this.selectedTech] && this.techCustomData[this.selectedTech].length > 0) {
      this.billOfWorkRows = JSON.parse(JSON.stringify(this.techCustomData[this.selectedTech]));
      this.normalizePerGapEffort(this.billOfWorkRows);
      return;
    }
    const entry = REMEDIATION_TECH_CATALOG[this.selectedTech];
    if (entry && entry.billOfWorkRows && entry.billOfWorkRows.length) {
      this.billOfWorkRows = JSON.parse(JSON.stringify(entry.billOfWorkRows));
      this.billOfWorkRows.forEach(r => { r.opex = 'No'; r.capex = 'No'; });
      this.normalizePerGapEffort(this.billOfWorkRows);
    } else {
      this.initDefaultBillOfWork();
    }
  }

  private normalizePerGapEffort(rows: BillOfWorkRow[]): void {
    rows.forEach(r => {
      if (!r.sectionHeader && r.gaps > 0 && r.manDays > 0) {
        if (r.manDays > 15 || (r.gaps > 1 && (
          Math.abs(r.manDays - r.gaps * 1.5) < 0.05 ||
          Math.abs(r.manDays - r.gaps * 6.0) < 0.05 ||
          Math.abs(r.manDays - r.gaps * 15.0) < 0.05
        ))) {
          r.manDays = +(r.manDays / r.gaps).toFixed(1);
        }
      }
    });
  }

  private initDefaultBillOfWork(): void {
    const ngfw = REMEDIATION_TECH_CATALOG['NGFW'];
    if (ngfw && ngfw.billOfWorkRows) {
      this.billOfWorkRows = JSON.parse(JSON.stringify(ngfw.billOfWorkRows));
      this.billOfWorkRows.forEach(r => { r.opex = 'No'; r.capex = 'No'; });
      this.normalizePerGapEffort(this.billOfWorkRows);
    }
  }

  protected onCapexChange(_row: BillOfWorkRow): void {
    const anyCapexYes = this.billOfWorkRows.some(r => !r.sectionHeader && r.capex === 'Yes');
    const existingAuto = this.capexBomItems.find(item => item.tech === this.selectedTech && item.isAutoAdded);
    if (anyCapexYes) {
      if (!existingAuto) {
        const nextId = this.capexBomItems.length ? Math.max(...this.capexBomItems.map(i => i.id)) + 1 : 1;
        this.capexBomItems.unshift({ id: nextId, tech: this.selectedTech, item: '', partCode: '', qty: 1, unitCost: 0, isAutoAdded: true });
      }
    } else {
      const autoIdx = this.capexBomItems.findIndex(item => item.tech === this.selectedTech && item.isAutoAdded);
      if (autoIdx >= 0 && this.capexBomItems[autoIdx].unitCost === 0) this.capexBomItems.splice(autoIdx, 1);
    }
  }

  private initDefaultCapexBom(): void { this.capexBomItems = []; }

  protected isSectionCollapsed(sectionCode?: string): boolean { return !!sectionCode && !!this.collapsedSections[sectionCode]; }

  protected toggleSectionCollapse(sectionCode?: string, event?: Event): void {
    event?.stopPropagation();
    if (!sectionCode) return;
    this.collapsedSections[sectionCode] = !this.collapsedSections[sectionCode];
    this.st.touch();
  }

  protected isSectionAllIncluded(sectionCode?: string): boolean {
    if (!sectionCode) return false;
    const items = this.billOfWorkRows.filter(r => !r.sectionHeader && r.sectionCode === sectionCode);
    return items.length > 0 && items.every(r => r.included);
  }

  protected toggleSectionInclusion(sectionCode?: string, event?: Event): void {
    if (!sectionCode || !event) return;
    const checked = (event.target as HTMLInputElement).checked;
    this.billOfWorkRows.filter(r => !r.sectionHeader && r.sectionCode === sectionCode).forEach(r => r.included = checked);
    this.onCapexChange(this.billOfWorkRows[0]);
    this.onStateMutated();
  }

  protected getBomItemSNo(index: number): string {
    const item = this.capexBomItems[index];
    if (!item) return '';
    if (!item.parentId) {
      let topCount = 0;
      for (let i = 0; i <= index; i++) if (!this.capexBomItems[i].parentId) topCount++;
      return `${topCount}`;
    }
    let parentTopNum = 0;
    for (let i = 0; i < this.capexBomItems.length; i++) {
      if (!this.capexBomItems[i].parentId) {
        parentTopNum++;
        if (this.capexBomItems[i].id === item.parentId) break;
      }
    }
    if (parentTopNum === 0) parentTopNum = 1;
    let subNum = 0;
    for (let i = 0; i <= index; i++) if (this.capexBomItems[i].parentId === item.parentId) subNum++;
    return `${parentTopNum}.${subNum}`;
  }

  protected getAvailableTechsForBomRow(currentRow: CapexBomRow): string[] {
    const used = new Set(this.capexBomItems.filter(r => !r.parentId && r.id !== currentRow.id && r.tech).map(r => r.tech));
    return this.allTechnologies.filter(t => !used.has(t));
  }

  protected getTechTags(tech: string): string[] {
    if (!tech) return [];
    return tech.includes('·') ? tech.split('·').map(t => t.trim()).filter(Boolean) : [tech];
  }

  protected addCapexRow(): void {
    const nextId = this.capexBomItems.length ? Math.max(...this.capexBomItems.map(i => i.id)) + 1 : 1;
    this.capexBomItems.push({ id: nextId, tech: '', item: '', partCode: '', qty: 1, unitCost: 0, isAutoAdded: false, isSelectingTech: true });
    this.st.touch();
  }

  protected addCapexSubRow(parentIndex: number): void {
    const parent = this.capexBomItems[parentIndex];
    const targetParentId = parent.parentId ? parent.parentId : parent.id;
    const parentTech = parent.tech || this.selectedTech || 'NGFW';
    const nextId = this.capexBomItems.length ? Math.max(...this.capexBomItems.map(i => i.id)) + 1 : 1;
    this.capexBomItems.splice(parentIndex + 1, 0, { id: nextId, tech: parentTech, item: '', partCode: '', qty: 1, unitCost: 0, parentId: targetParentId, isAutoAdded: false });
    this.onStateMutated();
  }

  protected onCapexTechDropdownChange(item: CapexBomRow, val: string): void {
    if (val === '__others__') {
      item.isCustomTech = true; item.isSelectingTech = false; item.customTechInput = '';
    } else if (val) {
      item.tech = val; item.isSelectingTech = false; item.isCustomTech = false;
      this.onStateMutated();
    }
  }

  protected onCapexDropdownBlur(item: CapexBomRow, index: number): void {
    setTimeout(() => {
      if (!item.tech && !item.isCustomTech) {
        this.capexBomItems.splice(index, 1);
        this.onStateMutated();
        this.cdr.markForCheck();
      }
    }, 200);
  }

  protected finishCustomTech(item: CapexBomRow, index: number): void {
    if (item.customTechInput && item.customTechInput.trim()) {
      item.tech = item.customTechInput.trim(); item.isCustomTech = false; item.isSelectingTech = false;
    } else {
      item.isCustomTech = false; item.isSelectingTech = false;
      if (!item.tech) this.capexBomItems.splice(index, 1);
    }
    this.onStateMutated();
  }

  protected openTechSelect(item: CapexBomRow): void { item.isSelectingTech = true; item.isCustomTech = false; this.st.touch(); }

  protected removeCapexRow(index: number): void { this.capexBomItems.splice(index, 1); this.onStateMutated(); }

  protected resetAllEdits(): void {
    try { localStorage.removeItem(this.storageKey); } catch { /* storage unavailable */ }
    this.techCustomData = {};
    this.initDefaultBillOfWork();
    this.initDefaultCapexBom();
    this.standardRates = { L1: 4200, L2: 5000, L3: 40100 };
    this.teamCapacity = { L1: 10, L2: 25, L3: 50 };
    this.rateMode = 'standard';
    this.currency = 'INR';
    this.workingDaysPerWeek = 5;
    this.timelineMetric = 'days';
    this.loadTechBillOfWork();
    this.st.touch();
  }

  protected onStateMutated(): void {
    if (this.selectedTech && this.billOfWorkRows && this.billOfWorkRows.length > 0) {
      this.techCustomData[this.selectedTech] = JSON.parse(JSON.stringify(this.billOfWorkRows));
    }
    const payload = {
      selectedDomain: this.selectedDomain, selectedTech: this.selectedTech, standardRates: this.standardRates, teamCapacity: this.teamCapacity,
      capexBomItems: this.capexBomItems, techCustomData: this.techCustomData, currency: this.currency, rateMode: this.rateMode,
      workingDaysPerWeek: this.workingDaysPerWeek, timelineMetric: this.timelineMetric,
    };
    this.persist(payload);
    this.st.touch();
    if (this.saveTimeout) clearTimeout(this.saveTimeout);
    this.saveTimeout = setTimeout(() => this.persist(payload), 400);
  }

  private persist(payload: unknown): void {
    try { localStorage.setItem(this.storageKey, JSON.stringify(payload)); } catch { /* storage unavailable */ }
  }

  private loadStateFromStorage(): void {
    try {
      const raw = localStorage.getItem(this.storageKey);
      if (raw) { this.applyStatePayload(JSON.parse(raw)); return; }
    } catch { /* storage unavailable */ }
    this.loadTechBillOfWork();
    this.initDefaultCapexBom();
  }

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  private applyStatePayload(data: any): void {
    if (!data) return;
    if (data.standardRates) this.standardRates = { ...this.standardRates, ...data.standardRates };
    if (data.teamCapacity) this.teamCapacity = { ...this.teamCapacity, ...data.teamCapacity };
    if (data.capexBomItems && Array.isArray(data.capexBomItems)) {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      this.capexBomItems = data.capexBomItems.map((item: any) => ({
        ...item,
        item: (item.item === 'Item / product' || item.item == null) ? '' : item.item,
        partCode: (item.partCode === 'Part code' || item.partCode == null) ? '' : item.partCode,
      }));
    }
    if (data.techCustomData && typeof data.techCustomData === 'object') this.techCustomData = data.techCustomData;
    if (data.currency) this.currency = data.currency;
    if (data.rateMode) this.rateMode = data.rateMode;
    if (data.selectedDomain) this.selectedDomain = data.selectedDomain;
    if (data.selectedTech) this.selectedTech = data.selectedTech;
    if (data.workingDaysPerWeek) this.workingDaysPerWeek = data.workingDaysPerWeek;
    if (data.timelineMetric) this.timelineMetric = data.timelineMetric;
    this.loadTechBillOfWork();
  }

  protected getDeltaPercent(custom: number, benchmark: number): number {
    if (!benchmark) return 0;
    return ((custom - benchmark) / benchmark) * 100;
  }

  protected calcRowTotalManDays(row: BillOfWorkRow): number {
    if (row.sectionHeader) {
      const items = this.billOfWorkRows.filter(r => !r.sectionHeader && r.sectionCode === row.sectionCode);
      return items.reduce((sum, item) => sum + (item.manDays || 0) * (item.gaps || 0), 0);
    }
    return (row.manDays || 0) * (row.gaps || 0);
  }

  protected calcRowCost(row: BillOfWorkRow): number {
    const rate = this.rateMode === 'benchmark' ? this.benchmarkRates[row.skill] : this.standardRates[row.skill];
    return this.calcRowTotalManDays(row) * rate;
  }

  protected get totalGapsSelected(): number {
    return this.billOfWorkRows.filter(r => !r.sectionHeader && r.included).reduce((a, r) => a + (r.gaps || 0), 0);
  }
  protected get totalManDaysSelected(): number {
    return this.billOfWorkRows.filter(r => !r.sectionHeader && r.included).reduce((a, r) => a + this.calcRowTotalManDays(r), 0);
  }
  protected get averageManDaysPerGap(): number {
    const g = this.totalGapsSelected;
    return !g || g <= 0 ? 0 : this.totalManDaysSelected / g;
  }
  protected get totalCostSelected(): number {
    return this.billOfWorkRows.filter(r => !r.sectionHeader && r.included && r.opex === 'Yes').reduce((a, r) => a + this.calcRowCost(r), 0);
  }
  protected get capexTotalAllTechs(): number {
    return this.capexBomItems.filter(i => i.tech && i.tech.trim().length > 0).reduce((a, i) => a + (i.qty || 0) * (i.unitCost || 0), 0);
  }
  protected get dashboardOpex(): number {
    if (this.rateMode === 'benchmark') return 1829 * this.benchmarkRates.L1 + 9317 * this.benchmarkRates.L2 + 7509 * this.benchmarkRates.L3;
    return 1829 * this.standardRates.L1 + 9256 * this.standardRates.L2 + 7294 * this.standardRates.L3;
  }
  protected get totalTeamEffort(): number { return this.teamBandEffort.L1 + this.teamBandEffort.L2 + this.teamBandEffort.L3; }

  protected calcWorkingDays(manDays: number, engineers: number): number {
    if (!engineers || engineers <= 0) return manDays;
    return Math.ceil(manDays / engineers);
  }
  protected get timelineLongestWorkingDays(): number {
    return Math.max(
      this.calcWorkingDays(this.teamBandEffort.L1, this.teamCapacity.L1),
      this.calcWorkingDays(this.teamBandEffort.L2, this.teamCapacity.L2),
      this.calcWorkingDays(this.teamBandEffort.L3, this.teamCapacity.L3),
    );
  }
  private units(days: number): { value: number; formatted: string } {
    const wpd = this.workingDaysPerWeek > 0 ? this.workingDaysPerWeek : 5;
    if (this.timelineMetric === 'weeks') { const weeks = +(days / wpd).toFixed(1); return { value: weeks, formatted: `${weeks} weeks` }; }
    return { value: days, formatted: `${days} working-days` };
  }
  protected calcCapacityWorkingUnits(manDays: number, engineers: number) { return this.units(this.calcWorkingDays(manDays, engineers)); }
  protected get timelineLongestWorkingUnits() { return this.units(this.timelineLongestWorkingDays); }

  protected formatCurr(amountInINR: number): string {
    const info = this.currencyRates[this.currency];
    const converted = amountInINR * info.rate;
    if (this.currency === 'INR') return info.symbol + converted.toLocaleString('en-IN', { maximumFractionDigits: 0 });
    return info.symbol + converted.toLocaleString('en-US', { maximumFractionDigits: 0 });
  }
}
