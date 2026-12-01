import { CommonModule } from '@angular/common';
import { Component, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import {
  BillOfWorkRow,
  DomainSummary,
  TechSummary,
  REMEDIATION_DOMAIN_TECHS,
  REMEDIATION_DOMAIN_SUMMARIES,
  REMEDIATION_TECH_SUMMARIES,
  REMEDIATION_TECH_CATALOG
} from './remediation-planner-data';
import { CyqScopeDropdownComponent } from './cyq-scope-dropdown.component';

export { BillOfWorkRow, DomainSummary, TechSummary };

export interface CapexBomRow {
  id: number;
  tech: string;
  item: string;
  partCode: string;
  qty: number;
  unitCost: number;
  isAutoAdded?: boolean;
  parentId?: number;
  isSelectingTech?: boolean;
  isCustomTech?: boolean;
  customTechInput?: string;
}

@Component({
  selector: 'app-remediation-planner-widget',
  standalone: true,
  imports: [CommonModule, FormsModule, CyqScopeDropdownComponent],
  template: `
    <div class="rp-shell">
      <!-- Top Title & Subtitle Banner -->
      <header class="rp-header">
        <div class="rp-header-left">
          <h1 class="rp-title">CyQ &middot; Remediation Planner</h1>
          <p class="rp-subtitle">
            Worksheet to calculate &middot; Dashboard to read the numbers. <b>Benchmark</b> = our recommended rates (locked); switch to <b>Custom</b> to enter the customer's own rates and compare.
          </p>
        </div>
        <div class="rp-header-right">
          <button type="button" class="rp-btn-reset" (click)="resetAllEdits()">
            <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"/><path d="M3 3v5h5"/></svg>
            Reset all edits
          </button>
        </div>
      </header>

      <!-- Tab Navigation (Toggle Button Tag) -->
      <nav class="rp-tabs-nav">
        <div class="rp-tab-toggle-pill">
          <button
            type="button"
            class="rp-tab-toggle-btn"
            [class.active]="activeTab === 'worksheet'"
            (click)="activeTab = 'worksheet'"
          >
            Worksheet
          </button>
          <button
            type="button"
            class="rp-tab-toggle-btn"
            [class.active]="activeTab === 'dashboard'"
            (click)="activeTab = 'dashboard'"
          >
            Dashboard
          </button>
        </div>
      </nav>

      <!-- ============================================================= -->
      <!-- TAB 1: WORKSHEET                                              -->
      <!-- ============================================================= -->
      <main class="rp-tab-content" *ngIf="activeTab === 'worksheet'">
        <!-- Filter Controls: Domain & Technology & Day-Rates in a single row -->
        <section class="rp-filter-bar">
          <div class="rp-filter-group" style="min-width: 260px;">
            <app-cyq-scope-dropdown
              [domain]="selectedDomain"
              [tech]="selectedTech"
              (scopeChanged)="onScopeChanged($event)"
            ></app-cyq-scope-dropdown>
          </div>

          <!-- Day-Rates tags next to technology in the same row -->
          <div class="rp-filter-group rp-dayrates-inline">
            <label class="rp-filter-lbl">DAY-RATE ({{ currency }})</label>
            <div class="rp-rate-chip" [class.editable]="rateMode === 'standard'">
              <span class="rp-skill-badge l1">L1</span>
              <input
                *ngIf="rateMode === 'standard'"
                type="number"
                class="rp-input-rate-inline"
                [(ngModel)]="standardRates.L1"
                (ngModelChange)="onStateMutated()"
                placeholder="Rate"
              />
              <span *ngIf="rateMode === 'benchmark'" class="rp-rate-chip-val">{{ formatCurr(benchmarkRates.L1) }}</span>
            </div>
            <div class="rp-rate-chip" [class.editable]="rateMode === 'standard'">
              <span class="rp-skill-badge l2">L2</span>
              <input
                *ngIf="rateMode === 'standard'"
                type="number"
                class="rp-input-rate-inline"
                [(ngModel)]="standardRates.L2"
                (ngModelChange)="onStateMutated()"
                placeholder="Rate"
              />
              <span *ngIf="rateMode === 'benchmark'" class="rp-rate-chip-val">{{ formatCurr(benchmarkRates.L2) }}</span>
            </div>
            <div class="rp-rate-chip" [class.editable]="rateMode === 'standard'">
              <span class="rp-skill-badge l3">L3</span>
              <input
                *ngIf="rateMode === 'standard'"
                type="number"
                class="rp-input-rate-inline"
                [(ngModel)]="standardRates.L3"
                (ngModelChange)="onStateMutated()"
                placeholder="Rate"
              />
              <span *ngIf="rateMode === 'benchmark'" class="rp-rate-chip-val">{{ formatCurr(benchmarkRates.L3) }}</span>
            </div>
          </div>
        </section>

        <!-- Unified Bill of Work and Effort & Cost Table Card -->
        <article class="rp-card rp-bow-card">
          <header class="rp-bow-header">
            <h2 class="rp-section-title">Bill of Work</h2>
            <div class="rp-cost-controls">
              <div class="rp-curr-wrap">
                <label>CURRENCY</label>
                <select class="rp-select-mini" [(ngModel)]="currency" (ngModelChange)="onStateMutated()">
                  <option value="INR">INR &#8377;</option>
                  <option value="USD">USD $</option>
                  <option value="EUR">EUR &euro;</option>
                  <option value="GBP">GBP &pound;</option>
                </select>
              </div>
              <div class="rp-rates-toggle">
                <label>RATES</label>
                <div class="rp-toggle-pill">
                  <button type="button" [class.active]="rateMode === 'benchmark'" (click)="setRateMode('benchmark')">Benchmark</button>
                  <button type="button" [class.active]="rateMode === 'standard'" (click)="setRateMode('standard')">Custom</button>
                </div>
              </div>
            </div>
          </header>
          <div class="rp-table-wrap">
            <table class="rp-table">
              <thead>
                <tr>
                  <th style="width: 44px; text-align: center;">Incl.</th>
                  <th style="width: 54px; text-align: center;">Code</th>
                  <th>Sub-category</th>
                  <th style="width: 54px; text-align: center;">Skill</th>
                  <th style="width: 60px; text-align: center;">Gaps</th>
                  <th style="width: 105px; text-align: center;">Man-Days (md)</th>
                  <th style="width: 115px; text-align: center;">Total Man-Days (md)</th>
                  <th style="width: 68px; text-align: center;">Opex</th>
                  <th style="width: 68px; text-align: center;">Capex</th>
                  <th style="width: 125px; text-align: center;">Cost ({{ currency }})</th>
                </tr>
              </thead>
              <tbody>
                <ng-container *ngFor="let row of billOfWorkRows">
                  <!-- Section Header Row with Collapsible Toggle -->
                  <tr *ngIf="row.sectionHeader" class="rp-sec-hdr-row" (click)="toggleSectionCollapse(row.sectionCode)">
                    <td style="text-align: center;" (click)="$event.stopPropagation()">
                      <input type="checkbox" [checked]="isSectionAllIncluded(row.sectionCode)" (change)="toggleSectionInclusion(row.sectionCode, $event)" />
                    </td>
                    <td class="rp-code-bold" style="text-align: center;">{{ row.code }}</td>
                    <td colspan="8" class="rp-sec-name">
                      <div class="rp-sec-hdr-flex">
                        <span>{{ row.subCategory }}</span>
                        <button type="button" class="rp-btn-collapse" (click)="toggleSectionCollapse(row.sectionCode, $event)" [title]="isSectionCollapsed(row.sectionCode) ? 'Expand section' : 'Collapse section'">
                          <span *ngIf="isSectionCollapsed(row.sectionCode)">+</span>
                          <span *ngIf="!isSectionCollapsed(row.sectionCode)">&minus;</span>
                        </button>
                      </div>
                    </td>
                  </tr>
                  <!-- Standard Item Row -->
                  <tr *ngIf="!row.sectionHeader && !isSectionCollapsed(row.sectionCode)" [class.rp-row-excluded]="!row.included">
                    <td style="text-align: center;">
                      <input type="checkbox" [(ngModel)]="row.included" (ngModelChange)="onStateMutated()" />
                    </td>
                    <td class="rp-cell-code" style="text-align: center;">{{ row.code }}</td>
                    <td class="rp-cell-name">{{ row.subCategory }}</td>
                    <td style="text-align: center;">
                      <span class="rp-skill-badge" [class.l1]="row.skill === 'L1'" [class.l2]="row.skill === 'L2'" [class.l3]="row.skill === 'L3'">{{ row.skill }}</span>
                    </td>
                    <!-- 1. Gaps (between Skill and Man-Days) -->
                    <td style="text-align: center; font-weight: 700;">{{ row.gaps }}</td>
                    <!-- 2. Man-Days (md per gap): Centrally aligned, editable in Custom tab, Read-only in Benchmark tab -->
                    <td style="text-align: center;">
                      <input
                        *ngIf="rateMode === 'standard'"
                        type="number"
                        step="0.5"
                        min="0"
                        class="rp-input-md"
                        [(ngModel)]="row.manDays"
                        (ngModelChange)="onStateMutated()"
                        [disabled]="!row.included"
                        title="Man-days per gap"
                      />
                      <span *ngIf="rateMode === 'benchmark'" class="rp-num">{{ row.manDays | number:'1.1-1' }}</span>
                    </td>
                    <!-- 3. Total Man-Days: Centrally aligned, automatically calculated (manDays * gaps), read-only -->
                    <td style="text-align: center; color: #18f2e8; font-weight: 700;" class="rp-num">
                      {{ calcRowTotalManDays(row) | number:'1.1-1' }}
                    </td>
                    <!-- 4. Opex -->
                    <td style="text-align: center;">
                      <select class="rp-pill-select" [(ngModel)]="row.opex" (ngModelChange)="onStateMutated()">
                        <option value="Yes">Yes</option>
                        <option value="No">No</option>
                      </select>
                    </td>
                    <!-- 5. Capex -->
                    <td style="text-align: center;">
                      <select class="rp-pill-select" [(ngModel)]="row.capex" (ngModelChange)="onCapexChange(row); onStateMutated()">
                        <option value="Yes">Yes</option>
                        <option value="No">No</option>
                      </select>
                    </td>
                    <!-- 6. Cost -->
                    <td style="text-align: center;" class="rp-num rp-cell-cost">
                      {{ row.included && row.opex === 'Yes' ? formatCurr(calcRowCost(row)) : '—' }}
                    </td>
                  </tr>
                </ng-container>
              </tbody>
              <tfoot>
                <tr class="rp-total-row">
                  <td colspan="4"><b>TOTAL</b></td>
                  <td style="text-align: center; font-weight: 800; color: #18f2e8;">{{ totalGapsSelected }}</td>
                  <td style="text-align: center; font-weight: 600; color: #9cd7ff;">{{ averageManDaysPerGap | number:'1.1-1' }} md/gap</td>
                  <td style="text-align: center; font-weight: 800; color: #18f2e8;">{{ totalManDaysSelected | number:'1.1-1' }} md</td>
                  <td colspan="2"></td>
                  <td style="text-align: center; font-weight: 800; color: #18f2e8;" class="rp-cell-cost">{{ formatCurr(totalCostSelected) }}</td>
                </tr>
              </tfoot>
            </table>
          </div>
        </article>

        <!-- Explainer Footer below the Bill of Work table -->
        <div class="rp-explainer-box rp-explainer-full">
          <p>
            <b>How man-days & cost are derived:</b> Benchmark man-days = gaps &times; band effort (Light 1.5 / Moderate 6 / Project 15) &mdash; bucket estimation, Project band anchored to vendor professional-services scoping. <b>Benchmark cost</b> = man-days &times; benchmark day-rate by skill band (India rate card (&#8377;); rate = annual salary &divide; 220 billable days &times; 1.4 overhead &times; 1.8 market margin). In <b>Custom</b> mode the customer enters his own day-rates once and cost = man-days &times; his rate, shown against the Benchmark. Sources: OwnYourCareer 2026 &amp; PayScale India 2026 (India); Robert Half US Salary Guide 2026 (international).
          </p>
        </div>

        <!-- ============================================================= -->
        <!-- MIDDLE: Capex — Bill of Materials (BOM)                      -->
        <!-- ============================================================= -->
        <section class="rp-card rp-bom-card">
          <header class="rp-bom-header">
            <div>
              <h2 class="rp-section-title">Capex &mdash; Bill of Materials</h2>
              <span class="rp-bom-subtitle">every technology flagged Capex = Yes appears here ({{ capexBomItems.length }} items)</span>
            </div>
            <button type="button" class="rp-btn-add rp-btn-add-top" (click)="addCapexRow()">
              + Add line item (any technology)
            </button>
          </header>

          <div class="rp-table-wrap">
            <table class="rp-table rp-bom-table">
              <thead>
                <tr>
                  <th style="width: 54px; text-align: center;">S.No</th>
                  <th style="width: 220px;">Technology</th>
                  <th>Item</th>
                  <th style="width: 180px;">Part code</th>
                  <th style="width: 80px; text-align: center;">Qty</th>
                  <th style="width: 140px; text-align: right;">Unit cost ({{ currency }})</th>
                  <th style="width: 130px; text-align: right;">Total</th>
                  <th style="width: 66px; text-align: center;"></th>
                </tr>
              </thead>
              <tbody>
                <tr *ngFor="let item of capexBomItems; let i = index" [class.rp-bom-subrow]="item.parentId">
                  <td style="text-align: center; color: var(--mut); font-weight: 700; font-size: 11.5px;">
                    <span *ngIf="item.parentId" class="rp-sub-indent">&rdsh; </span>{{ getBomItemSNo(i) }}
                  </td>
                  <td>
                    <!-- Tag view: shown when technology is selected and not in edit/dropdown mode -->
                    <div *ngIf="item.tech && !item.isSelectingTech && !item.isCustomTech" class="rp-tech-tags-wrapper" style="display:inline-flex;align-items:center;gap:6px;flex-wrap:wrap">
                      <div class="rp-tech-tag" *ngFor="let t of getTechTags(item.tech); let isFirst = first">
                        <span class="rp-tech-tag-text">{{ t }}</span>
                        <button *ngIf="!item.parentId && isFirst" type="button" class="rp-btn-tag-trash" (click)="openTechSelect(item)" title="Change technology / choose from dropdown">
                          <svg viewBox="0 0 24 24" width="11" height="11" fill="none" stroke="currentColor" stroke-width="2">
                            <path d="M3 6h18"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/><line x1="10" y1="11" x2="10" y2="17"/><line x1="14" y1="11" x2="14" y2="17"/>
                          </svg>
                        </button>
                      </div>
                    </div>

                    <!-- Custom text input view: shown when user chooses 'Others' -->
                    <input
                      *ngIf="item.isCustomTech && !item.parentId"
                      type="text"
                      class="rp-input-bom rp-input-custom-tech"
                      [(ngModel)]="item.customTechInput"
                      (blur)="finishCustomTech(item, i)"
                      (keydown.enter)="finishCustomTech(item, i)"
                      placeholder="Type technology name..."
                      autofocus
                    />

                    <!-- Dropdown view: shown when selecting / changing tech -->
                    <select
                      *ngIf="((item.isSelectingTech || !item.tech) && !item.isCustomTech) && !item.parentId"
                      class="rp-select-bom"
                      [ngModel]="item.tech"
                      (ngModelChange)="onCapexTechDropdownChange(item, $event)"
                      (blur)="onCapexDropdownBlur(item, i)"
                      autofocus
                    >
                      <option value="" disabled selected>Select technology</option>
                      <option *ngFor="let t of getAvailableTechsForBomRow(item)" [value]="t">{{ t }}</option>
                      <option value="__others__">Others</option>
                    </select>
                  </td>
                  <td>
                    <input type="text" class="rp-input-bom" [(ngModel)]="item.item" (ngModelChange)="onStateMutated()" placeholder="Item / product" />
                  </td>
                  <td>
                    <input type="text" class="rp-input-bom" [(ngModel)]="item.partCode" (ngModelChange)="onStateMutated()" placeholder="Part code" />
                  </td>
                  <td style="text-align: center;">
                    <input type="number" class="rp-input-num" [(ngModel)]="item.qty" (ngModelChange)="onStateMutated()" min="0" />
                  </td>
                  <td style="text-align: right;">
                    <input type="number" class="rp-input-num" [(ngModel)]="item.unitCost" (ngModelChange)="onStateMutated()" min="0" />
                  </td>
                  <td class="rp-txt-right rp-num">
                    {{ formatCurr(item.qty * item.unitCost) }}
                  </td>
                  <td style="text-align: center;">
                    <div class="rp-bom-row-actions">
                      <button *ngIf="!item.parentId" type="button" class="rp-btn-bom-action rp-btn-bom-sub" (click)="addCapexSubRow(i)" title="Add sub-row under this item (+)">
                        <svg viewBox="0 0 24 24" width="12" height="12" fill="none" stroke="currentColor" stroke-width="2.5"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>
                      </button>
                      <button type="button" class="rp-btn-bom-action rp-btn-bom-del" (click)="removeCapexRow(i)" title="Remove item">
                        <svg viewBox="0 0 24 24" width="12" height="12" fill="none" stroke="currentColor" stroke-width="2">
                          <path d="M3 6h18"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/><line x1="10" y1="11" x2="10" y2="17"/><line x1="14" y1="11" x2="14" y2="17"/>
                        </svg>
                      </button>
                    </div>
                  </td>
                </tr>
                <tr *ngIf="capexBomItems.length === 0">
                  <td colspan="8" style="text-align: center; color: var(--mut); padding: 16px 12px; font-size: 13px;">
                    No Capex items added yet. Select <b>Capex = Yes</b> in the Bill of Work or click <b>+ Add line item</b> above.
                  </td>
                </tr>
              </tbody>
              <tfoot>
                <tr class="rp-total-row">
                  <td colspan="6" style="text-align: right; font-weight: 800; color: #ffffff; padding-right: 14px;">
                    CAPEX TOTAL (all techs)
                  </td>
                  <td style="text-align: right; font-weight: 800; color: #18f2e8; font-size: 13.5px;">
                    {{ formatCurr(capexTotalAllTechs) }}
                  </td>
                  <td></td>
                </tr>
              </tfoot>
            </table>
          </div>
        </section>

        <!-- ============================================================= -->
        <!-- BOTTOM: Team Capacity & Timeline (Editable on Worksheet)     -->
        <!-- ============================================================= -->
        <section class="rp-card rp-timeline-card">
          <header class="rp-timeline-header">
            <div>
              <h2 class="rp-section-title">Team Capacity & Timeline</h2>
              <span class="rp-bom-subtitle">effort stays fixed; more engineers cut the working-days, not the man-days</span>
            </div>
            <div class="rp-timeline-header-controls">
              <div class="rp-filter-ctrl">
                <label>WORKING DAYS / WK</label>
                <select class="rp-select-mini" [(ngModel)]="workingDaysPerWeek" (ngModelChange)="onStateMutated()">
                  <option [ngValue]="1">1 day / wk</option>
                  <option [ngValue]="2">2 days / wk</option>
                  <option [ngValue]="3">3 days / wk</option>
                  <option [ngValue]="4">4 days / wk</option>
                  <option [ngValue]="5">5 days / wk</option>
                  <option [ngValue]="6">6 days / wk</option>
                  <option [ngValue]="7">7 days / wk</option>
                </select>
              </div>
              <div class="rp-filter-ctrl">
                <label>VIEW METRIC</label>
                <select class="rp-select-mini" [(ngModel)]="timelineMetric" (ngModelChange)="onStateMutated()">
                  <option value="days">Days</option>
                  <option value="weeks">Weeks</option>
                </select>
              </div>
            </div>
          </header>

          <div class="rp-timeline-grid">
            <!-- L1 Engineers -->
            <div class="rp-cap-card">
              <div class="rp-cap-top">
                <span class="rp-skill-badge l1">L1</span>
                <span>engineers available</span>
                <input type="number" class="rp-input-eng" [(ngModel)]="teamCapacity.L1" (ngModelChange)="onStateMutated()" min="1" />
              </div>
              <div class="rp-cap-main-val"><b>{{ calcCapacityWorkingUnits(1829, teamCapacity.L1).formatted }}</b></div>
              <div class="rp-cap-sub-val">1,829 man-days</div>
            </div>

            <!-- L2 Engineers -->
            <div class="rp-cap-card">
              <div class="rp-cap-top">
                <span class="rp-skill-badge l2">L2</span>
                <span>engineers available</span>
                <input type="number" class="rp-input-eng" [(ngModel)]="teamCapacity.L2" (ngModelChange)="onStateMutated()" min="1" />
              </div>
              <div class="rp-cap-main-val"><b>{{ calcCapacityWorkingUnits(9317, teamCapacity.L2).formatted }}</b></div>
              <div class="rp-cap-sub-val">9,317 man-days</div>
            </div>

            <!-- L3 Engineers -->
            <div class="rp-cap-card">
              <div class="rp-cap-top">
                <span class="rp-skill-badge l3">L3</span>
                <span>engineers available</span>
                <input type="number" class="rp-input-eng" [(ngModel)]="teamCapacity.L3" (ngModelChange)="onStateMutated()" min="1" />
              </div>
              <div class="rp-cap-main-val"><b>{{ calcCapacityWorkingUnits(7509, teamCapacity.L3).formatted }}</b></div>
              <div class="rp-cap-sub-val">7,509 man-days</div>
            </div>

            <!-- Summary Total -->
            <div class="rp-cap-summary">
              <div class="rp-sum-label">Time to finish</div>
              <div class="rp-sum-main">{{ timelineLongestWorkingUnits.formatted }}</div>
              <div class="rp-sum-sub">Total effort &middot; {{ totalTeamEffort | number }} man-days</div>
              <div class="rp-sum-foot">longest band; bands run in parallel</div>
            </div>
          </div>
        </section>
      </main>

      <!-- ============================================================= -->
      <!-- TAB 2: DASHBOARD                                              -->
      <!-- ============================================================= -->
      <main class="rp-tab-content" *ngIf="activeTab === 'dashboard'">
        <!-- Top Controls: Currency & Rate Mode -->
        <section class="rp-dash-controls">
          <div class="rp-curr-wrap">
            <label>CURRENCY</label>
            <select class="rp-select-mini" [(ngModel)]="currency">
              <option value="INR">INR &#8377;</option>
              <option value="USD">USD $</option>
              <option value="EUR">EUR &euro;</option>
              <option value="GBP">GBP &pound;</option>
            </select>
          </div>
          <div class="rp-rates-toggle">
            <label>RATES</label>
            <div class="rp-toggle-pill">
              <button type="button" [class.active]="rateMode === 'benchmark'" (click)="rateMode = 'benchmark'">Benchmark</button>
              <button type="button" [class.active]="rateMode === 'standard'" (click)="rateMode = 'standard'">Custom</button>
            </div>
          </div>
        </section>

        <!-- KPI Summary Cards Row -->
        <section class="rp-kpi-grid">
          <div class="rp-kpi-box">
            <div class="rp-kpi-lbl">GAPS IN SCOPE</div>
            <div class="rp-kpi-val">{{ orgSummary.gaps | number }}</div>
          </div>

          <div class="rp-kpi-box">
            <div class="rp-kpi-lbl">EFFORT</div>
            <div class="rp-kpi-val">{{ orgSummary.effort | number }} <small>md</small></div>
          </div>

          <div class="rp-kpi-box">
            <div class="rp-kpi-lbl">OPEX ({{ rateMode | uppercase }})</div>
            <div class="rp-kpi-val">{{ formatCurr(dashboardOpex) }}</div>
          </div>

          <div class="rp-kpi-box">
            <div class="rp-kpi-lbl">CAPEX (BOM)</div>
            <div class="rp-kpi-val">{{ formatCurr(capexTotalAllTechs) }}</div>
          </div>

          <div class="rp-kpi-box">
            <div class="rp-kpi-lbl">GRAND TOTAL</div>
            <div class="rp-kpi-val" style="color: #18f2e8;">{{ formatCurr(dashboardOpex + capexTotalAllTechs) }}</div>
          </div>

          <div class="rp-kpi-box">
            <div class="rp-kpi-lbl">TIME TO FINISH</div>
            <div class="rp-kpi-val">{{ timelineLongestWorkingUnits.formatted }}</div>
          </div>

          <!-- Skill Split Progress & Legend -->
          <div class="rp-kpi-box rp-kpi-split">
            <div class="rp-kpi-lbl">SKILL SPLIT (EFFORT - COST)</div>
            <div class="rp-split-bar">
              <div class="rp-sbar l1" [style.width.%]="(1829 / 18654) * 100"></div>
              <div class="rp-sbar l2" [style.width.%]="(9317 / 18654) * 100"></div>
              <div class="rp-sbar l3" [style.width.%]="(7509 / 18654) * 100"></div>
            </div>
            <div class="rp-split-legend">
              <span class="l1"><b>L1</b> 1829 md &middot; {{ formatCurr(16822200) }}</span>
              <span class="l2"><b>L2</b> 9317 md &middot; {{ formatCurr(209088450) }}</span>
              <span class="l3"><b>L3</b> 7509 md &middot; {{ formatCurr(301110900) }}</span>
            </div>
          </div>
        </section>

        <!-- Benchmark vs Custom Table -->
        <section class="rp-card">
          <header class="rp-table-card-head">
            <h2 class="rp-section-title">Benchmark vs Custom</h2>
            <span class="rp-bom-subtitle">our recommended rates vs the customer's own</span>
          </header>

          <div class="rp-table-wrap">
            <table class="rp-table">
              <thead>
                <tr>
                  <th style="width: 120px;">Skill band</th>
                  <th style="text-align: right;">Benchmark effort</th>
                  <th style="text-align: right;">Benchmark cost</th>
                  <th style="text-align: right;">Custom effort</th>
                  <th style="text-align: right;">Custom cost</th>
                  <th style="text-align: right;">&Delta; effort</th>
                  <th style="text-align: right;">&Delta; cost</th>
                </tr>
              </thead>
              <tbody>
                <tr *ngFor="let row of benchVsStdData">
                  <td><span class="rp-skill-badge" [class.l1]="row.band === 'L1'" [class.l2]="row.band === 'L2'" [class.l3]="row.band === 'L3'">{{ row.band }}</span></td>
                  <td class="rp-txt-right rp-num">{{ row.bEffort | number }} md</td>
                  <td class="rp-txt-right rp-num">{{ formatCurr(row.bCost) }}</td>
                  <td class="rp-txt-right rp-num">{{ row.sEffort | number }} md</td>
                  <td class="rp-txt-right rp-num">{{ formatCurr(row.sCost) }}</td>
                  <td class="rp-txt-right" [class.neg]="getDeltaPercent(row.sEffort, row.bEffort) < 0" [class.pos]="getDeltaPercent(row.sEffort, row.bEffort) > 0">
                    {{ getDeltaPercent(row.sEffort, row.bEffort) | number:'1.1-1' }}%
                  </td>
                  <td class="rp-txt-right" [class.neg]="getDeltaPercent(row.sCost, row.bCost) < 0" [class.pos]="getDeltaPercent(row.sCost, row.bCost) > 0">
                    {{ getDeltaPercent(row.sCost, row.bCost) | number:'1.1-1' }}%
                  </td>
                </tr>
                <tr class="rp-total-row">
                  <td><b>TOTAL</b></td>
                  <td class="rp-txt-right rp-num"><b>{{ benchVsStdTotal.bEffort | number }} md</b></td>
                  <td class="rp-txt-right rp-num"><b>{{ formatCurr(benchVsStdTotal.bCost) }}</b></td>
                  <td class="rp-txt-right rp-num"><b>{{ benchVsStdTotal.sEffort | number }} md</b></td>
                  <td class="rp-txt-right rp-num"><b>{{ formatCurr(benchVsStdTotal.sCost) }}</b></td>
                  <td class="rp-txt-right" [class.neg]="benchVsStdTotal.deltaEffort < 0" [class.pos]="benchVsStdTotal.deltaEffort > 0">
                    <b>{{ benchVsStdTotal.deltaEffort | number:'1.1-1' }}%</b>
                  </td>
                  <td class="rp-txt-right" [class.neg]="benchVsStdTotal.deltaCost < 0" [class.pos]="benchVsStdTotal.deltaCost > 0">
                    <b>{{ benchVsStdTotal.deltaCost | number:'1.1-1' }}%</b>
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
          <div class="rp-explainer-sub">
            Benchmark = our recommended day-rates &amp; standard man-days. Custom = the customer's own day-rates (and any edited man-days). &Delta; shows how far the customer is from the benchmark.
          </div>
        </section>

        <!-- By Domain Table -->
        <section class="rp-card">
          <header class="rp-table-card-head">
            <h2 class="rp-section-title">By Domain</h2>
          </header>
          <div class="rp-table-wrap">
            <table class="rp-table">
              <thead>
                <tr>
                  <th>Domain</th>
                  <th style="width: 100px; text-align: center;">Techs</th>
                  <th style="width: 120px; text-align: center;">Gaps</th>
                  <th style="width: 140px; text-align: center;">Effort</th>
                  <th style="text-align: right;">Opex</th>
                  <th style="text-align: right;">Capex</th>
                  <th style="text-align: right;">Total</th>
                </tr>
              </thead>
              <tbody>
                <tr *ngFor="let d of domainSummaryRows">
                  <td class="rp-cell-name"><b>{{ d.domain }}</b></td>
                  <td style="text-align: center; font-weight: 600;">{{ d.techs }}</td>
                  <td style="text-align: center; font-weight: 600;">{{ d.gaps }}</td>
                  <td style="text-align: center; font-weight: 600;">{{ d.effort | number }} md</td>
                  <td class="rp-txt-right rp-num">{{ formatCurr(d.opex) }}</td>
                  <td class="rp-txt-right rp-num">{{ formatCurr(d.capex) }}</td>
                  <td class="rp-txt-right rp-num" style="color: #18f2e8; font-weight: 700;">{{ formatCurr(d.total) }}</td>
                </tr>
                <tr class="rp-total-row">
                  <td><b>ORG TOTAL</b></td>
                  <td style="text-align: center;"><b>{{ orgSummary.techs }}</b></td>
                  <td style="text-align: center;"><b>{{ orgSummary.gaps }}</b></td>
                  <td style="text-align: center;"><b>{{ orgSummary.effort | number }} md</b></td>
                  <td class="rp-txt-right rp-num"><b>{{ formatCurr(orgSummary.opex) }}</b></td>
                  <td class="rp-txt-right rp-num"><b>{{ formatCurr(orgSummary.capex) }}</b></td>
                  <td class="rp-txt-right rp-num" style="color: #18f2e8;"><b>{{ formatCurr(orgSummary.total) }}</b></td>
                </tr>
              </tbody>
            </table>
          </div>
        </section>

        <!-- By Technology Table -->
        <section class="rp-card">
          <header class="rp-table-card-head">
            <h2 class="rp-section-title">By Technology</h2>
          </header>
          <div class="rp-table-wrap">
            <table class="rp-table">
              <thead>
                <tr>
                  <th style="width: 220px;">Technology</th>
                  <th>Domain</th>
                  <th style="width: 100px; text-align: center;">Gaps</th>
                  <th style="width: 140px; text-align: center;">Effort</th>
                  <th style="text-align: right;">Opex</th>
                  <th style="text-align: right;">Capex</th>
                  <th style="text-align: right;">Total</th>
                </tr>
              </thead>
              <tbody>
                <tr *ngFor="let t of techSummaryRows">
                  <td class="rp-cell-name"><b>{{ t.technology }}</b></td>
                  <td style="color: var(--mut); font-size: 12.5px;">{{ t.domain }}</td>
                  <td style="text-align: center; font-weight: 600;">{{ t.gaps }}</td>
                  <td style="text-align: center; font-weight: 600;">{{ t.effort | number }} md</td>
                  <td class="rp-txt-right rp-num">{{ formatCurr(t.opex) }}</td>
                  <td class="rp-txt-right rp-num">{{ formatCurr(t.capex) }}</td>
                  <td class="rp-txt-right rp-num" style="color: #18f2e8; font-weight: 700;">{{ formatCurr(t.total) }}</td>
                </tr>
              </tbody>
            </table>
          </div>
        </section>

        <!-- Fixed / Read-Only Team Capacity & Timeline on Dashboard Tab -->
        <section class="rp-card rp-timeline-card">
          <header class="rp-timeline-header">
            <div>
              <h2 class="rp-section-title">Team Capacity & Timeline</h2>
              <span class="rp-bom-subtitle">effort stays fixed; more engineers cut the working-days, not the man-days</span>
            </div>
            <div class="rp-timeline-header-controls">
              <div class="rp-filter-ctrl">
                <label>WORKING DAYS / WK</label>
                <select class="rp-select-mini" [(ngModel)]="workingDaysPerWeek" (ngModelChange)="onStateMutated()">
                  <option [ngValue]="1">1 day / wk</option>
                  <option [ngValue]="2">2 days / wk</option>
                  <option [ngValue]="3">3 days / wk</option>
                  <option [ngValue]="4">4 days / wk</option>
                  <option [ngValue]="5">5 days / wk</option>
                  <option [ngValue]="6">6 days / wk</option>
                  <option [ngValue]="7">7 days / wk</option>
                </select>
              </div>
              <div class="rp-filter-ctrl">
                <label>VIEW METRIC</label>
                <select class="rp-select-mini" [(ngModel)]="timelineMetric" (ngModelChange)="onStateMutated()">
                  <option value="days">Days</option>
                  <option value="weeks">Weeks</option>
                </select>
              </div>
            </div>
          </header>

          <div class="rp-timeline-grid">
            <div class="rp-cap-card">
              <div class="rp-cap-top">
                <span class="rp-skill-badge l1">L1</span>
                <span>engineers available: <b>{{ teamCapacity.L1 }}</b></span>
              </div>
              <div class="rp-cap-main-val"><b>{{ calcCapacityWorkingUnits(1829, teamCapacity.L1).formatted }}</b></div>
              <div class="rp-cap-sub-val">1,829 man-days</div>
            </div>

            <div class="rp-cap-card">
              <div class="rp-cap-top">
                <span class="rp-skill-badge l2">L2</span>
                <span>engineers available: <b>{{ teamCapacity.L2 }}</b></span>
              </div>
              <div class="rp-cap-main-val"><b>{{ calcCapacityWorkingUnits(9317, teamCapacity.L2).formatted }}</b></div>
              <div class="rp-cap-sub-val">9,317 man-days</div>
            </div>

            <div class="rp-cap-card">
              <div class="rp-cap-top">
                <span class="rp-skill-badge l3">L3</span>
                <span>engineers available: <b>{{ teamCapacity.L3 }}</b></span>
              </div>
              <div class="rp-cap-main-val"><b>{{ calcCapacityWorkingUnits(7509, teamCapacity.L3).formatted }}</b></div>
              <div class="rp-cap-sub-val">7,509 man-days</div>
            </div>

            <div class="rp-cap-summary">
              <div class="rp-sum-label">Time to finish</div>
              <div class="rp-sum-main">{{ timelineLongestWorkingUnits.formatted }}</div>
              <div class="rp-sum-sub">Total effort &middot; {{ totalTeamEffort | number }} man-days</div>
              <div class="rp-sum-foot">longest band; bands run in parallel</div>
            </div>
          </div>
        </section>
      </main>
    </div>
  `,
  styles: [`
    :host {
      --bg: transparent;
      --card: rgba(0, 0, 0, 0.55);
      --card-border: rgba(255, 255, 255, 0.1);
      --ink: #ffffff;
      --ink-dim: #c5d2e0;
      --mut: #8295a9;
      --accent: #18f2e8;
      --blue: #1e84c4;
      --navy: rgba(0, 0, 0, 0.75);
      --l1: #1bb394;
      --l2: #f8ac59;
      --l3: #ed5565;
      display: block;
      color: var(--ink);
      font-family: "Inter", -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
    }

    .rp-shell {
      max-width: 1540px;
      margin: 0 auto;
      padding: 10px 4px 40px;
      display: flex;
      flex-direction: column;
      gap: 16px;
    }

    /* Header */
    .rp-header {
      display: flex;
      justify-content: space-between;
      align-items: flex-start;
      gap: 16px;
      flex-wrap: wrap;
      padding-bottom: 4px;
    }

    .rp-title {
      font-size: 22px;
      font-weight: 800;
      margin: 0;
      color: #ffffff;
      letter-spacing: -0.02em;
    }

    .rp-subtitle {
      font-size: 13px;
      color: var(--mut);
      margin: 6px 0 0;
      line-height: 1.4;
    }

    .rp-subtitle b {
      color: var(--ink-dim);
    }

    .rp-btn-reset {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      background: rgba(255, 255, 255, 0.05);
      color: var(--ink-dim);
      border: 1px solid var(--card-border);
      padding: 7px 14px;
      border-radius: 8px;
      font-size: 12.5px;
      font-weight: 600;
      cursor: pointer;
      transition: all 0.15s ease;
    }

    .rp-btn-reset:hover {
      background: rgba(24, 242, 232, 0.12);
      border-color: var(--accent);
      color: #ffffff;
    }

    /* Tab Buttons as Toggle Button Tag */
    .rp-tabs-nav {
      display: flex;
      align-items: center;
      gap: 12px;
      padding-bottom: 2px;
    }

    .rp-tab-toggle-pill {
      display: inline-flex;
      align-items: center;
      background: #081626;
      border: 1px solid var(--card-border);
      border-radius: 9px;
      padding: 3px;
      gap: 3px;
      box-shadow: inset 0 1px 3px rgba(0, 0, 0, 0.4);
    }

    .rp-tab-toggle-btn {
      background: transparent;
      border: 0;
      border-radius: 6px;
      padding: 7px 18px;
      color: var(--mut);
      font-size: 13.5px;
      font-weight: 700;
      letter-spacing: -0.01em;
      cursor: pointer;
      transition: all 0.2s cubic-bezier(0.4, 0, 0.2, 1);
      user-select: none;
    }

    .rp-tab-toggle-btn:hover:not(.active) {
      color: var(--ink-dim);
      background: rgba(255, 255, 255, 0.05);
    }

    .rp-tab-toggle-btn.active {
      background: #1e84c4;
      color: #ffffff;
      box-shadow: 0 2px 8px rgba(30, 132, 196, 0.4), inset 0 1px 0 rgba(255, 255, 255, 0.2);
    }

    .rp-tab-content {
      display: flex;
      flex-direction: column;
      gap: 16px;
    }

    /* Filters */
    .rp-filter-bar {
      display: flex;
      gap: 18px;
      align-items: center;
      flex-wrap: wrap;
    }

    .rp-filter-group {
      display: flex;
      align-items: center;
      gap: 10px;
      background: var(--card);
      border: 1px solid var(--card-border);
      border-radius: 10px;
      padding: 6px 14px;
    }

    .rp-dayrates-inline {
      display: flex;
      align-items: center;
      gap: 10px;
    }

    .rp-rate-chip {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      background: #07121d;
      border: 1px solid var(--card-border);
      border-radius: 6px;
      padding: 2px 4px;
      transition: all 0.15s ease;
      box-sizing: border-box;
    }

    .rp-rate-chip.editable {
      border-color: rgba(30, 132, 196, 0.5);
      background: rgba(7, 18, 29, 0.85);
      padding: 2px 4px;
    }

    .rp-rate-chip-val {
      font-size: 12px;
      font-weight: 700;
      color: #ffffff;
      font-variant-numeric: tabular-nums;
      width: 76px;
      padding: 2px 6px;
      text-align: center;
      display: inline-block;
      box-sizing: border-box;
      height: 24px;
      line-height: 20px;
    }

    .rp-input-rate-inline {
      background: #07121d;
      border: 1px solid rgba(255, 255, 255, 0.12);
      border-radius: 4px;
      color: #18f2e8;
      font-size: 12px;
      font-weight: 700;
      width: 76px;
      padding: 2px 6px;
      text-align: right;
      outline: none;
      transition: all 0.15s ease;
      box-sizing: border-box;
      height: 24px;
      line-height: 18px;
    }

    .rp-input-rate-inline:focus {
      border-color: var(--accent);
      background: rgba(24, 242, 232, 0.08);
      box-shadow: 0 0 0 2px rgba(24, 242, 232, 0.2);
    }

    .rp-filter-lbl {
      font-size: 11px;
      font-weight: 800;
      color: var(--mut);
      letter-spacing: 0.05em;
      text-transform: uppercase;
    }

    .rp-select {
      background: #07121d;
      border: 1px solid var(--card-border);
      color: #ffffff;
      font-size: 13.5px;
      font-weight: 700;
      padding: 5px 12px;
      border-radius: 6px;
      outline: none;
      cursor: pointer;
    }

    .rp-select:focus {
      border-color: var(--accent);
    }

    /* Main Card Shells */
    .rp-card {
      background: var(--card);
      border: 1px solid var(--card-border);
      border-radius: 14px;
      padding: 18px 20px;
      box-shadow: 0 4px 18px rgba(0, 0, 0, 0.4);
      min-width: 0;
    }

    .rp-bow-header, .rp-cost-header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      min-height: 28px;
      margin-bottom: 8px;
    }

    .rp-section-title {
      font-size: 16px;
      font-weight: 800;
      color: #ffffff;
      margin: 0;
      line-height: 1.2;
      letter-spacing: -0.01em;
    }

    /* Main Split Grid: Equal 50/50 division so both tables have identical width and height */
    .rp-main-split {
      display: grid;
      grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
      gap: 16px;
      align-items: stretch;
    }

    .rp-bow-card, .rp-cost-card {
      display: flex;
      flex-direction: column;
      justify-content: space-between;
      height: 100%;
      box-sizing: border-box;
    }

    @media (max-width: 1200px) {
      .rp-main-split {
        grid-template-columns: 1fr;
      }
    }

    /* Effort & Cost Controls */
    .rp-cost-controls {
      display: inline-flex;
      align-items: center;
      gap: 10px;
    }

    .rp-curr-wrap, .rp-rates-toggle {
      display: inline-flex;
      align-items: center;
      gap: 6px;
    }

    .rp-curr-wrap label, .rp-rates-toggle label {
      font-size: 10px;
      font-weight: 800;
      color: var(--mut);
      letter-spacing: 0.05em;
      margin: 0;
      line-height: 1;
    }

    .rp-select-mini {
      background: #07121d;
      border: 1px solid var(--card-border);
      color: #ffffff;
      font-size: 11.5px;
      font-weight: 700;
      padding: 2px 6px;
      border-radius: 5px;
      outline: none;
      height: 24px;
      line-height: 20px;
    }

    .rp-toggle-pill {
      display: inline-flex;
      background: #07121d;
      border: 1px solid var(--card-border);
      border-radius: 5px;
      overflow: hidden;
      height: 24px;
    }

    .rp-toggle-pill button {
      background: transparent;
      border: 0;
      padding: 0 8px;
      font-size: 11px;
      font-weight: 700;
      color: var(--mut);
      cursor: pointer;
      line-height: 22px;
      transition: all 0.15s ease;
    }

    .rp-toggle-pill button.active {
      background: #1e84c4;
      color: #ffffff;
    }

    /* Tables */
    .rp-table-wrap, .rp-breakdown-wrap {
      flex: 1 1 auto;
      border: 1px solid var(--card-border);
      border-radius: 8px;
      overflow-x: auto;
      margin-top: 0;
    }

    .rp-table {
      width: 100%;
      border-collapse: collapse;
      font-size: 12.5px;
    }

    .rp-table thead tr {
      height: 34px;
    }

    .rp-table thead th {
      background: #0e1c2c;
      color: var(--ink-dim);
      font-size: 11px;
      font-weight: 800;
      text-transform: uppercase;
      letter-spacing: 0.03em;
      padding: 6px 10px;
      border-bottom: 1px solid var(--card-border);
      white-space: nowrap;
      box-sizing: border-box;
      vertical-align: middle;
    }

    .rp-cell-cost {
      font-weight: 700;
    }

    .rp-table tbody tr {
      box-sizing: border-box;
      transition: background 0.12s ease;
    }

    .rp-table tbody td {
      padding: 7px 10px;
      border-bottom: 1px solid rgba(255, 255, 255, 0.04);
      color: #ffffff;
      vertical-align: middle;
      box-sizing: border-box;
    }

    .rp-table tbody tr:hover td {
      background: rgba(30, 132, 196, 0.08);
    }

    .rp-table tfoot .rp-total-row td {
      background: #0e2238 !important;
      border-top: 2px solid var(--blue) !important;
      padding: 8px 10px;
      font-weight: 800;
      color: #ffffff;
      font-size: 12.5px;
      box-sizing: border-box;
    }

    .rp-sec-hdr-row, .rp-sec-hdr-row td {
      background: rgba(14, 34, 56, 0.8) !important;
      font-weight: 800;
      color: var(--accent) !important;
      border-top: 1px solid var(--card-border);
      user-select: none;
      cursor: pointer;
      padding: 7px 10px;
    }

    .rp-sec-hdr-flex {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
      width: 100%;
    }

    .rp-btn-collapse {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      width: 18px;
      height: 18px;
      border-radius: 4px;
      border: 1px solid rgba(24, 242, 232, 0.4);
      background: rgba(24, 242, 232, 0.12);
      color: #18f2e8;
      font-size: 13px;
      font-weight: 800;
      line-height: 1;
      cursor: pointer;
      padding: 0;
      transition: all 0.15s ease;
    }

    .rp-btn-collapse:hover {
      background: #18f2e8;
      color: #07121d;
    }

    .rp-sec-name {
      font-weight: 800;
      color: #ffffff;
    }

    .rp-row-excluded td {
      opacity: 0.45;
    }

    .rp-code-bold {
      font-weight: 800;
      color: #ffffff;
      white-space: nowrap;
    }

    .rp-cell-code {
      font-family: ui-monospace, monospace;
      font-size: 11.5px;
      color: var(--mut);
      font-weight: 700;
      white-space: nowrap;
    }

    .rp-cell-name {
      color: #ffffff;
      font-weight: 500;
      font-size: 12.5px;
      line-height: 1.4;
    }

    .rp-skill-badge {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      padding: 0 6px;
      height: 20px;
      line-height: 20px;
      border-radius: 4px;
      font-size: 10.5px;
      font-weight: 800;
      color: #ffffff;
      vertical-align: middle;
    }

    .rp-skill-badge.l1 { background: var(--l1); }
    .rp-skill-badge.l2 { background: var(--l2); color: #1c1304; }
    .rp-skill-badge.l3 { background: var(--l3); }

    .rp-pill-select {
      background: #081626;
      border: 1px solid rgba(255, 255, 255, 0.18);
      color: #ffffff;
      padding: 2px 6px;
      height: 24px;
      border-radius: 4px;
      font-size: 11.5px;
      font-weight: 700;
      vertical-align: middle;
      outline: none;
      cursor: pointer;
      transition: all 0.15s ease;
      width: 56px;
      box-sizing: border-box;
    }

    .rp-pill-select:hover, .rp-pill-select:focus {
      border-color: var(--accent);
      background: rgba(24, 242, 232, 0.1);
    }

    .rp-input-rate, .rp-input-md, .rp-input-num {
      background: rgba(24, 242, 232, 0.08);
      border: 1px solid rgba(24, 242, 232, 0.3);
      color: #18f2e8;
      padding: 0 6px;
      border-radius: 4px;
      font-size: 11.5px;
      font-weight: 700;
      text-align: right;
      height: 24px;
      vertical-align: middle;
      outline: none;
      transition: all 0.15s ease;
      box-sizing: border-box;
    }

    .rp-input-rate:focus, .rp-input-md:focus, .rp-input-num:focus, .rp-input-bom:focus, .rp-input-eng:focus {
      border-color: var(--accent);
      background: rgba(24, 242, 232, 0.15);
      box-shadow: 0 0 0 2px rgba(24, 242, 232, 0.2);
    }

    .rp-input-rate { width: 80px; text-align: center !important; }
    .rp-input-md {
      width: 64px;
      text-align: center !important;
      margin: 0 auto;
      display: inline-block;
    }
    .rp-input-num { width: 75px; }

    .rp-input-rate:focus, .rp-input-md:focus, .rp-input-num:focus, .rp-input-bom:focus, .rp-input-eng:focus {
      border-color: var(--accent);
      outline: none;
    }

    .rp-input-rate:disabled, .rp-input-md:disabled {
      background: rgba(7, 18, 29, 0.45);
      border-color: rgba(26, 39, 54, 0.6);
      color: var(--mut);
      cursor: not-allowed;
      opacity: 0.85;
      box-shadow: none;
    }

    .rp-txt-right { text-align: right; }
    .rp-num { font-variant-numeric: tabular-nums; font-weight: 600; }

    .neg { color: #ed5565; font-weight: 700; }
    .pos { color: #1bb394; font-weight: 700; }

    .rp-explainer-box {
      margin-top: 12px;
      padding: 10px 14px;
      background: rgba(255, 255, 255, 0.02);
      border: 1px solid rgba(255, 255, 255, 0.06);
      border-radius: 8px;
    }

    .rp-explainer-box p {
      font-size: 11px;
      color: var(--mut);
      margin: 0;
      line-height: 1.45;
    }

    .rp-explainer-sub {
      font-size: 11px;
      color: var(--mut);
      padding: 10px 2px 2px;
      line-height: 1.4;
    }

    /* Capex Bill of Materials */
    .rp-bom-header, .rp-table-card-head {
      display: flex;
      justify-content: space-between;
      align-items: center;
      margin-bottom: 12px;
      gap: 16px;
      flex-wrap: wrap;
    }

    .rp-btn-add-top {
      margin-left: auto;
    }

    .rp-bom-subtitle {
      font-size: 12px;
      color: var(--mut);
      font-weight: 500;
    }

    .rp-tech-tag {
      display: inline-flex;
      align-items: center;
      justify-content: space-between;
      gap: 6px;
      background: rgba(30, 132, 196, 0.15);
      border: 1px solid rgba(30, 132, 196, 0.4);
      border-radius: 6px;
      padding: 3px 8px;
      color: #9cd7ff;
      font-size: 12px;
      font-weight: 700;
      max-width: 100%;
      box-sizing: border-box;
    }

    .rp-tech-tag-text {
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }

    .rp-btn-tag-trash {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      background: transparent;
      border: 0;
      color: var(--mut);
      cursor: pointer;
      padding: 2px;
      border-radius: 3px;
      transition: all 0.15s ease;
      line-height: 1;
    }

    .rp-btn-tag-trash:hover {
      color: #ed5565;
      background: rgba(237, 85, 101, 0.18);
    }

    .rp-select-bom {
      background: rgba(0, 0, 0, 0.4);
      border: 1px solid var(--card-border);
      color: #ffffff;
      padding: 5px 8px;
      border-radius: 6px;
      font-size: 12px;
      width: 100%;
      outline: none;
    }

    .rp-input-bom {
      background: rgba(0, 0, 0, 0.4);
      border: 1px solid var(--card-border);
      color: #ffffff;
      padding: 5px 8px;
      border-radius: 6px;
      font-size: 12px;
      width: 100%;
      box-sizing: border-box;
    }

    .rp-input-bom::placeholder {
      color: rgba(255, 255, 255, 0.4);
    }

    .rp-input-custom-tech {
      border-color: rgba(24, 242, 232, 0.5);
      color: #18f2e8;
    }

    .rp-bom-row-actions {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      gap: 4px;
    }

    .rp-btn-bom-action {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      width: 22px;
      height: 22px;
      background: rgba(255, 255, 255, 0.05);
      border: 1px solid var(--card-border);
      color: var(--mut);
      border-radius: 4px;
      cursor: pointer;
      padding: 0;
      transition: all 0.15s ease;
    }

    .rp-btn-bom-sub:hover {
      color: var(--accent);
      border-color: var(--accent);
      background: rgba(24, 242, 232, 0.15);
    }

    .rp-btn-bom-del:hover {
      color: #ed5565;
      border-color: #ed5565;
      background: rgba(237, 85, 101, 0.18);
    }

    .rp-bom-subrow td {
      background: rgba(14, 34, 56, 0.35);
    }

    .rp-sub-indent {
      color: var(--accent);
      font-weight: 800;
      margin-right: 2px;
    }

    .rp-btn-add {
      background: rgba(30, 132, 196, 0.15);
      border: 1px solid var(--blue);
      color: #ffffff;
      font-size: 12.5px;
      font-weight: 700;
      padding: 6px 14px;
      border-radius: 8px;
      cursor: pointer;
      transition: all 0.15s ease;
    }

    .rp-btn-add:hover {
      background: var(--blue);
    }

    /* Timeline & Team Capacity */
    .rp-timeline-header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      gap: 16px;
      flex-wrap: wrap;
    }

    .rp-timeline-header-controls {
      display: inline-flex;
      align-items: center;
      gap: 14px;
      flex-wrap: wrap;
    }

    .rp-filter-ctrl {
      display: inline-flex;
      align-items: center;
      gap: 6px;
    }

    .rp-filter-ctrl label {
      font-size: 10px;
      font-weight: 800;
      color: var(--mut);
      letter-spacing: 0.05em;
      text-transform: uppercase;
    }

    .rp-timeline-grid {
      display: grid;
      grid-template-columns: repeat(4, 1fr);
      gap: 14px;
      margin-top: 10px;
    }

    @media (max-width: 1100px) {
      .rp-timeline-grid {
        grid-template-columns: repeat(2, 1fr);
      }
    }

    @media (max-width: 650px) {
      .rp-timeline-grid {
        grid-template-columns: 1fr;
      }
    }

    .rp-cap-card {
      background: #091624;
      border: 1px solid var(--card-border);
      border-radius: 10px;
      padding: 14px 16px;
      display: flex;
      flex-direction: column;
      gap: 6px;
    }

    .rp-cap-top {
      display: flex;
      align-items: center;
      gap: 8px;
      font-size: 12px;
      color: var(--ink-dim);
    }

    .rp-input-eng {
      width: 54px;
      margin-left: auto;
      background: #07121d;
      border: 1px solid var(--card-border);
      color: #ffffff;
      padding: 3px 6px;
      border-radius: 6px;
      text-align: center;
      font-weight: 700;
    }

    .rp-cap-main-val {
      font-size: 20px;
      font-weight: 800;
      color: #ffffff;
      letter-spacing: -0.01em;
      line-height: 1.2;
    }

    .rp-cap-sub-val {
      font-size: 12px;
      font-weight: 600;
      color: var(--mut);
    }

    .rp-cap-summary {
      background: #0e2238;
      border: 1px solid var(--blue);
      border-radius: 10px;
      padding: 14px 16px;
      display: flex;
      flex-direction: column;
      justify-content: center;
    }

    .rp-sum-label {
      font-size: 11px;
      color: var(--mut);
      text-transform: uppercase;
      font-weight: 700;
      letter-spacing: 0.04em;
    }

    .rp-sum-main {
      font-size: 22px;
      font-weight: 800;
      color: #ffffff;
      line-height: 1.15;
      margin-top: 2px;
    }

    .rp-sum-sub {
      font-size: 12px;
      font-weight: 600;
      color: var(--ink-dim);
      margin-top: 4px;
    }

    .rp-sum-foot {
      font-size: 11px;
      color: var(--mut);
      margin-top: 4px;
    }

    /* Dashboard Tab Specifics */
    .rp-kpi-grid {
      display: grid;
      grid-template-columns: repeat(6, 1fr) 2fr;
      gap: 12px;
    }

    @media (max-width: 1300px) {
      .rp-kpi-grid {
        grid-template-columns: repeat(3, 1fr);
      }
    }

    @media (max-width: 750px) {
      .rp-kpi-grid {
        grid-template-columns: 1fr;
      }
    }

    .rp-kpi-box {
      background: var(--card);
      border: 1px solid var(--card-border);
      border-radius: 10px;
      padding: 14px 16px;
      display: flex;
      flex-direction: column;
      justify-content: center;
    }

    .rp-kpi-lbl {
      font-size: 10.5px;
      font-weight: 800;
      color: var(--mut);
      letter-spacing: 0.05em;
      text-transform: uppercase;
      margin-bottom: 6px;
    }

    .rp-kpi-val {
      font-size: 22px;
      font-weight: 800;
      color: #ffffff;
      font-variant-numeric: tabular-nums;
    }

    .rp-kpi-val small {
      font-size: 13px;
      color: var(--mut);
      font-weight: 600;
    }

    .rp-kpi-split {
      display: flex;
      flex-direction: column;
      justify-content: center;
      gap: 6px;
    }

    .rp-split-bar {
      display: flex;
      height: 10px;
      border-radius: 999px;
      overflow: hidden;
      background: #07121d;
    }

    .rp-sbar.l1 { background: var(--l1); }
    .rp-sbar.l2 { background: var(--l2); }
    .rp-sbar.l3 { background: var(--l3); }

    .rp-split-legend {
      display: flex;
      gap: 12px;
      font-size: 10.5px;
      color: var(--mut);
      flex-wrap: wrap;
    }

    .rp-split-legend span.l1 b { color: var(--l1); }
    .rp-split-legend span.l2 b { color: var(--l2); }
    .rp-split-legend span.l3 b { color: var(--l3); }
  `]
})
export class RemediationPlannerWidgetComponent implements OnInit {
  protected activeTab: 'worksheet' | 'dashboard' = 'worksheet';
  protected selectedDomain = 'Network Security';
  protected selectedTech = 'NGFW';
  protected currency: 'INR' | 'USD' | 'EUR' | 'GBP' = 'INR';
  protected rateMode: 'benchmark' | 'standard' = 'standard';
  protected workingDaysPerWeek: number = 5;
  protected timelineMetric: 'days' | 'weeks' = 'days';

  protected readonly domains = [
    'Network Security',
    'Application Security',
    'Data Security',
    'Identity & Access',
    'Endpoint Security',
    'Email Security',
    'Security Operations'
  ];

  protected readonly allTechnologies = [
    'NGFW',
    'Anti-Malware',
    'AppSec',
    'Data Security',
    'Email Security',
    'Endpoint Security',
    'IAM',
    'IPS',
    'Micro-segmentation',
    'NAC',
    'Active Directory',
    'Routers & Switches',
    'SD-WAN',
    'SWG',
    'Security Monitoring',
    'VPN',
    'Vulnerability Mgmt',
    'WAF',
    'Wireless'
  ];

  // Currency multiplier relative to INR (1.0)
  protected readonly currencyRates = {
    INR: { symbol: '₹', rate: 1 },
    USD: { symbol: '$', rate: 0.012 },
    EUR: { symbol: '€', rate: 0.011 },
    GBP: { symbol: '£', rate: 0.0095 }
  };

  // Default day rates in INR
  protected benchmarkRates = {
    L1: 9200,
    L2: 22900,
    L3: 40100
  };

  protected standardRates = {
    L1: 4200,
    L2: 5000,
    L3: 40100
  };

  // Team capacity counts
  protected teamCapacity = {
    L1: 10,
    L2: 25,
    L3: 50
  };

  // Bill of Work Rows (NGFW default)
  protected billOfWorkRows: BillOfWorkRow[] = [];

  // Capex Bill of Materials (BOM) Rows
  protected capexBomItems: CapexBomRow[] = [];

  // Static reference data for all 19 technologies
  protected techSummaryRows: TechSummary[] = REMEDIATION_TECH_SUMMARIES;

  // Static reference data for 7 domains
  protected domainSummaryRows: DomainSummary[] = REMEDIATION_DOMAIN_SUMMARIES;

  // Tech-specific custom Bill of Work rows
  protected techCustomData: Record<string, BillOfWorkRow[]> = {};
  private saveTimeout: any = null;
  private readonly storageKey = 'cyq_remediation_planner_state';
  private readonly backendUrl = 'http://localhost:8000/api/remediation-planner';

  // Benchmark vs Standard Comparison Data (dynamically linked to DB rates)
  protected get benchVsStdData() {
    return [
      {
        band: 'L1' as const,
        bEffort: 1829,
        bCost: 1829 * this.benchmarkRates.L1,
        sEffort: 1829,
        sCost: 1829 * this.standardRates.L1
      },
      {
        band: 'L2' as const,
        bEffort: 9317,
        bCost: 9317 * this.benchmarkRates.L2,
        sEffort: 9256,
        sCost: 9256 * this.standardRates.L2
      },
      {
        band: 'L3' as const,
        bEffort: 7509,
        bCost: 7509 * this.benchmarkRates.L3,
        sEffort: 7294,
        sCost: 7294 * this.standardRates.L3
      }
    ];
  }

  protected get benchVsStdTotal() {
    const bEffort = this.benchVsStdData.reduce((acc, r) => acc + r.bEffort, 0);
    const bCost = this.benchVsStdData.reduce((acc, r) => acc + r.bCost, 0);
    const sEffort = this.benchVsStdData.reduce((acc, r) => acc + r.sEffort, 0);
    const sCost = this.benchVsStdData.reduce((acc, r) => acc + r.sCost, 0);
    return {
      bEffort,
      bCost,
      sEffort,
      sCost,
      deltaEffort: this.getDeltaPercent(sEffort, bEffort),
      deltaCost: this.getDeltaPercent(sCost, bCost)
    };
  }

  protected readonly orgSummary = {
    techs: 19,
    gaps: 2794,
    effort: 18654,
    opex: 527021550,
    capex: 0,
    total: 527021550
  };

  ngOnInit(): void {
    this.loadStateFromStorage();
    this.fetchStateFromBackend();
  }

  protected setRateMode(mode: 'benchmark' | 'standard'): void {
    this.rateMode = mode;
    this.onStateMutated();
  }

  protected get availableTechsForDomain(): string[] {
    return REMEDIATION_DOMAIN_TECHS[this.selectedDomain] || this.allTechnologies;
  }

  protected onScopeChanged(scope: { domain: string; tech: string; label: string }): void {
    if (scope.domain) {
      this.selectedDomain = scope.domain;
    }
    if (scope.tech) {
      this.selectedTech = scope.tech;
    } else {
      const available = this.availableTechsForDomain;
      if (!available.includes(this.selectedTech)) {
        this.selectedTech = available[0] || 'NGFW';
      }
    }
    this.onTechChange();
  }

  protected onDomainChange(): void {
    const available = this.availableTechsForDomain;
    if (!available.includes(this.selectedTech)) {
      this.selectedTech = available[0] || 'NGFW';
    }
    this.loadTechBillOfWork();
    this.onStateMutated();
  }

  protected onTechChange(): void {
    this.loadTechBillOfWork();
    this.onStateMutated();
  }

  protected loadTechBillOfWork(): void {
    if (this.techCustomData[this.selectedTech] && this.techCustomData[this.selectedTech].length > 0) {
      this.billOfWorkRows = JSON.parse(JSON.stringify(this.techCustomData[this.selectedTech]));
      this.normalizePerGapEffort(this.billOfWorkRows);
      return;
    }
    const entry = REMEDIATION_TECH_CATALOG[this.selectedTech];
    if (entry && entry.billOfWorkRows && entry.billOfWorkRows.length) {
      this.billOfWorkRows = JSON.parse(JSON.stringify(entry.billOfWorkRows));
      this.billOfWorkRows.forEach(r => {
        r.opex = 'No';
        r.capex = 'No';
      });
      this.normalizePerGapEffort(this.billOfWorkRows);
    } else {
      this.initDefaultBillOfWork();
    }
  }

  private normalizePerGapEffort(rows: BillOfWorkRow[]): void {
    rows.forEach(r => {
      if (!r.sectionHeader && r.gaps > 0 && r.manDays > 0) {
        // If manDays is currently the old multiplied total (e.g. 4.5 for 3 gaps), convert to per-gap effort (1.5)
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
      this.billOfWorkRows.forEach(r => {
        r.opex = 'No';
        r.capex = 'No';
      });
      this.normalizePerGapEffort(this.billOfWorkRows);
    }
  }

  protected onCapexChange(row: BillOfWorkRow): void {
    const anyCapexYes = this.billOfWorkRows.some(r => !r.sectionHeader && r.capex === 'Yes');
    const existingAuto = this.capexBomItems.find(item => item.tech === this.selectedTech && item.isAutoAdded);

    if (anyCapexYes) {
      if (!existingAuto) {
        const nextId = this.capexBomItems.length ? Math.max(...this.capexBomItems.map(i => i.id)) + 1 : 1;
        this.capexBomItems.unshift({
          id: nextId,
          tech: this.selectedTech,
          item: '',
          partCode: '',
          qty: 1,
          unitCost: 0,
          isAutoAdded: true
        });
      }
    } else {
      const autoIdx = this.capexBomItems.findIndex(item => item.tech === this.selectedTech && item.isAutoAdded);
      if (autoIdx >= 0 && this.capexBomItems[autoIdx].unitCost === 0) {
        this.capexBomItems.splice(autoIdx, 1);
      }
    }
  }

  private initDefaultCapexBom(): void {
    this.capexBomItems = [];
  }

  protected collapsedSections: { [sectionCode: string]: boolean } = {};

  protected isSectionCollapsed(sectionCode?: string): boolean {
    if (!sectionCode) return false;
    return !!this.collapsedSections[sectionCode];
  }

  protected toggleSectionCollapse(sectionCode?: string, event?: Event): void {
    if (event) {
      event.stopPropagation();
    }
    if (!sectionCode) return;
    this.collapsedSections[sectionCode] = !this.collapsedSections[sectionCode];
  }

  protected isSectionAllIncluded(sectionCode?: string): boolean {
    if (!sectionCode) return false;
    const items = this.billOfWorkRows.filter(r => !r.sectionHeader && r.sectionCode === sectionCode);
    return items.length > 0 && items.every(r => r.included);
  }

  protected toggleSectionInclusion(sectionCode?: string, event?: Event): void {
    if (!sectionCode || !event) return;
    const target = event.target as HTMLInputElement;
    const checked = target.checked;
    this.billOfWorkRows
      .filter(r => !r.sectionHeader && r.sectionCode === sectionCode)
      .forEach(r => r.included = checked);
    this.onCapexChange(this.billOfWorkRows[0]);
    this.onStateMutated();
  }

  protected getBomItemSNo(index: number): string {
    const item = this.capexBomItems[index];
    if (!item) return '';

    if (!item.parentId) {
      let topCount = 0;
      for (let i = 0; i <= index; i++) {
        if (!this.capexBomItems[i].parentId) {
          topCount++;
        }
      }
      return `${topCount}`;
    } else {
      let parentTopNum = 0;
      for (let i = 0; i < this.capexBomItems.length; i++) {
        if (!this.capexBomItems[i].parentId) {
          parentTopNum++;
          if (this.capexBomItems[i].id === item.parentId) {
            break;
          }
        }
      }
      if (parentTopNum === 0) parentTopNum = 1;

      let subNum = 0;
      for (let i = 0; i <= index; i++) {
        if (this.capexBomItems[i].parentId === item.parentId) {
          subNum++;
        }
      }
      return `${parentTopNum}.${subNum}`;
    }
  }

  protected getAvailableTechsForBomRow(currentRow: CapexBomRow): string[] {
    const usedTechs = new Set(
      this.capexBomItems
        .filter(r => !r.parentId && r.id !== currentRow.id && r.tech)
        .map(r => r.tech)
    );
    return this.allTechnologies.filter(t => !usedTechs.has(t));
  }

  protected getTechTags(tech: string): string[] {
    if (!tech) return [];
    if (tech.includes('·')) {
      return tech.split('·').map(t => t.trim()).filter(Boolean);
    }
    return [tech];
  }

  protected addCapexRow(): void {
    const nextId = this.capexBomItems.length ? Math.max(...this.capexBomItems.map(i => i.id)) + 1 : 1;
    this.capexBomItems.push({
      id: nextId,
      tech: '',
      item: '',
      partCode: '',
      qty: 1,
      unitCost: 0,
      isAutoAdded: false,
      isSelectingTech: true
    });
  }

  protected addCapexSubRow(parentIndex: number): void {
    const parent = this.capexBomItems[parentIndex];
    const targetParentId = parent.parentId ? parent.parentId : parent.id;
    const parentTech = parent.tech || this.selectedTech || 'NGFW';

    const nextId = this.capexBomItems.length ? Math.max(...this.capexBomItems.map(i => i.id)) + 1 : 1;
    const newRow: CapexBomRow = {
      id: nextId,
      tech: parentTech,
      item: '',
      partCode: '',
      qty: 1,
      unitCost: 0,
      parentId: targetParentId,
      isAutoAdded: false
    };

    this.capexBomItems.splice(parentIndex + 1, 0, newRow);
    this.onStateMutated();
  }

  protected onCapexTechDropdownChange(item: CapexBomRow, val: string): void {
    if (val === '__others__') {
      item.isCustomTech = true;
      item.isSelectingTech = false;
      item.customTechInput = '';
    } else if (val) {
      item.tech = val;
      item.isSelectingTech = false;
      item.isCustomTech = false;
      this.onStateMutated();
    }
  }

  protected onCapexDropdownBlur(item: CapexBomRow, index: number): void {
    setTimeout(() => {
      if (!item.tech && !item.isCustomTech) {
        this.capexBomItems.splice(index, 1);
        this.onStateMutated();
      }
    }, 200);
  }

  protected finishCustomTech(item: CapexBomRow, index: number): void {
    if (item.customTechInput && item.customTechInput.trim()) {
      item.tech = item.customTechInput.trim();
      item.isCustomTech = false;
      item.isSelectingTech = false;
      this.onStateMutated();
    } else {
      item.isCustomTech = false;
      item.isSelectingTech = false;
      if (!item.tech) {
        this.capexBomItems.splice(index, 1);
      }
      this.onStateMutated();
    }
  }

  protected openTechSelect(item: CapexBomRow): void {
    item.isSelectingTech = true;
    item.isCustomTech = false;
  }

  protected removeCapexRow(index: number): void {
    this.capexBomItems.splice(index, 1);
    this.onStateMutated();
  }

  protected resetAllEdits(): void {
    try {
      localStorage.removeItem(this.storageKey);
    } catch (_) {}

    // Reset in local memory only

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
  }

  protected onStateMutated(): void {
    if (this.selectedTech && this.billOfWorkRows && this.billOfWorkRows.length > 0) {
      this.techCustomData[this.selectedTech] = JSON.parse(JSON.stringify(this.billOfWorkRows));
    }

    const statePayload = {
      selectedDomain: this.selectedDomain,
      selectedTech: this.selectedTech,
      standardRates: this.standardRates,
      teamCapacity: this.teamCapacity,
      capexBomItems: this.capexBomItems,
      techCustomData: this.techCustomData,
      currency: this.currency,
      rateMode: this.rateMode,
      workingDaysPerWeek: this.workingDaysPerWeek,
      timelineMetric: this.timelineMetric
    };

    try {
      localStorage.setItem(this.storageKey, JSON.stringify(statePayload));
    } catch (_) {}

    if (this.saveTimeout) {
      clearTimeout(this.saveTimeout);
    }
    this.saveTimeout = setTimeout(() => {
      this.saveStateToBackend(statePayload);
    }, 400);
  }

  private saveStateToBackend(payload: any): void {
    try {
      localStorage.setItem(this.storageKey, JSON.stringify(payload));
    } catch (_) {}
  }

  private loadStateFromStorage(): void {
    try {
      const raw = localStorage.getItem(this.storageKey);
      if (raw) {
        const data = JSON.parse(raw);
        this.applyStatePayload(data);
        return;
      }
    } catch (_) {}
    this.loadTechBillOfWork();
    this.initDefaultCapexBom();
  }

  private fetchStateFromBackend(): void {
    // Standalone demo: uses local storage or bundled data directly
  }

  private applyStatePayload(data: any): void {
    if (!data) return;
    if (data.standardRates) {
      this.standardRates = { ...this.standardRates, ...data.standardRates };
    }
    if (data.teamCapacity) {
      this.teamCapacity = { ...this.teamCapacity, ...data.teamCapacity };
    }
    if (data.capexBomItems && Array.isArray(data.capexBomItems)) {
      this.capexBomItems = data.capexBomItems.map((item: any) => ({
        ...item,
        item: (item.item === 'Item / product' || item.item == null) ? '' : item.item,
        partCode: (item.partCode === 'Part code' || item.partCode == null) ? '' : item.partCode
      }));
    }
    if (data.techCustomData && typeof data.techCustomData === 'object') {
      this.techCustomData = data.techCustomData;
    }
    if (data.currency) {
      this.currency = data.currency;
    }
    if (data.rateMode) {
      this.rateMode = data.rateMode;
    }
    if (data.selectedDomain) {
      this.selectedDomain = data.selectedDomain;
    }
    if (data.selectedTech) {
      this.selectedTech = data.selectedTech;
    }
    if (data.workingDaysPerWeek) {
      this.workingDaysPerWeek = data.workingDaysPerWeek;
    }
    if (data.timelineMetric) {
      this.timelineMetric = data.timelineMetric;
    }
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
    return this.billOfWorkRows
      .filter(r => !r.sectionHeader && r.included)
      .reduce((acc, r) => acc + (r.gaps || 0), 0);
  }

  protected get totalManDaysSelected(): number {
    return this.billOfWorkRows
      .filter(r => !r.sectionHeader && r.included)
      .reduce((acc, r) => acc + this.calcRowTotalManDays(r), 0);
  }

  protected get averageManDaysPerGap(): number {
    const totalGaps = this.totalGapsSelected;
    if (!totalGaps || totalGaps <= 0) return 0;
    return this.totalManDaysSelected / totalGaps;
  }

  protected get totalCostSelected(): number {
    return this.billOfWorkRows
      .filter(r => !r.sectionHeader && r.included && r.opex === 'Yes')
      .reduce((acc, r) => acc + this.calcRowCost(r), 0);
  }

  protected get capexTotalAllTechs(): number {
    return this.capexBomItems
      .filter(item => item.tech && item.tech.trim().length > 0)
      .reduce((acc, item) => acc + (item.qty || 0) * (item.unitCost || 0), 0);
  }

  protected get dashboardOpex(): number {
    if (this.rateMode === 'benchmark') {
      return 1829 * this.benchmarkRates.L1 + 9317 * this.benchmarkRates.L2 + 7509 * this.benchmarkRates.L3;
    }
    return 1829 * this.standardRates.L1 + 9256 * this.standardRates.L2 + 7294 * this.standardRates.L3;
  }

  protected readonly teamBandEffort = {
    L1: 1829,
    L2: 9317,
    L3: 7509
  };

  protected get totalTeamEffort(): number {
    return this.teamBandEffort.L1 + this.teamBandEffort.L2 + this.teamBandEffort.L3;
  }

  protected calcWorkingDays(manDays: number, engineers: number): number {
    if (!engineers || engineers <= 0) return manDays;
    return Math.ceil(manDays / engineers);
  }

  protected get timelineLongestWorkingDays(): number {
    const d1 = this.calcWorkingDays(this.teamBandEffort.L1, this.teamCapacity.L1);
    const d2 = this.calcWorkingDays(this.teamBandEffort.L2, this.teamCapacity.L2);
    const d3 = this.calcWorkingDays(this.teamBandEffort.L3, this.teamCapacity.L3);
    return Math.max(d1, d2, d3);
  }

  protected calcCapacityWorkingUnits(manDays: number, engineers: number): { value: number; formatted: string } {
    const days = this.calcWorkingDays(manDays, engineers);
    const wpd = this.workingDaysPerWeek > 0 ? this.workingDaysPerWeek : 5;
    if (this.timelineMetric === 'weeks') {
      const weeks = +(days / wpd).toFixed(1);
      return { value: weeks, formatted: `${weeks} weeks` };
    }
    return { value: days, formatted: `${days} working-days` };
  }

  protected get timelineLongestWorkingUnits(): { value: number; formatted: string } {
    const days = this.timelineLongestWorkingDays;
    const wpd = this.workingDaysPerWeek > 0 ? this.workingDaysPerWeek : 5;
    if (this.timelineMetric === 'weeks') {
      const weeks = +(days / wpd).toFixed(1);
      return { value: weeks, formatted: `${weeks} weeks` };
    }
    return { value: days, formatted: `${days} working-days` };
  }

  protected formatCurr(amountInINR: number): string {
    const info = this.currencyRates[this.currency];
    const converted = amountInINR * info.rate;
    if (this.currency === 'INR') {
      return info.symbol + converted.toLocaleString('en-IN', { maximumFractionDigits: 0 });
    }
    return info.symbol + converted.toLocaleString('en-US', { maximumFractionDigits: 0 });
  }
}
