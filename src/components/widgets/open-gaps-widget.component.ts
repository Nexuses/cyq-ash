import { CommonModule } from '@angular/common';
import { Component, OnInit, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { HttpClient } from '@angular/common/http';
import * as XLSX from 'xlsx';
import { BASE_URL } from '../../constants';

export interface VendorRemediation {
  vendor: string;
  recommends: string;
  gui?: string;
  cli?: string;
  summary?: string;
}

export interface OpenGapControl {
  sno?: number;
  id: string;
  domain: string;
  tech: string;
  techLabel: string;
  opVoice: string; // Operational voice for each control
  workSubCategory: string; // Work sub-category
  manDays: number; // Effort in man-days
  opex: number; // Operational expense
  capex: number; // Capital expenditure
  quadrant: 'qw' | 'bb' | 'lh' | 'bg'; // Quick Wins, Big Bets, Low-Hanging, Backlog
  severity: 'Critical' | 'High' | 'Medium' | 'Low';
  compliance?: string;
  actionGuidance?: string;
  vendors?: VendorRemediation[];
  riskCut?: number;
  shareOpen?: number;
  gainPct?: number;
  scoreGain?: number;
  scoreLost?: number;
  scoreGained?: number;
}

export interface DomainNode {
  name: string;
  expanded: boolean;
  technologies: {
    code: string;
    label: string;
  }[];
}

export interface BackendOrgSummary {
  total_gaps: number;
  qw_count: number;
  bb_count: number;
  lh_count: number;
  bg_count: number;
  total_mandays: number;
  total_opex: number;
  total_capex: number;
}

@Component({
  selector: 'app-open-gaps-widget',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <section class="og-wrapper">
      <!-- TOP SECTION: ORGANISATION (5 Boxes) -->
      <div class="org-section">
        <div class="org-section-header">
          <div class="org-title-row">
            <span class="org-pulse-dot"></span>
            <h1 class="org-heading">ORGANISATION</h1>
          </div>
        </div>

        <div class="org-kpi-grid">
          <!-- Box 1: Org level total open gaps -->
          <div class="org-box box-total-gaps">
            <div class="box-hdr">
              <span class="box-tag">TOTAL OPEN GAPS</span>
              <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="#38bdf8" stroke-width="2">
                <circle cx="12" cy="12" r="10"></circle>
                <line x1="12" y1="8" x2="12" y2="12"></line>
                <line x1="12" y1="16" x2="12.01" y2="16"></line>
              </svg>
            </div>
            <div class="box-val text-white">{{ orgTotalGaps }}</div>
          </div>

          <!-- Box 2: Quick Wins, Big Bets and other 2 boxes from priority where to focus -->
          <div class="org-box box-priority-focus">
            <div class="box-hdr">
              <span class="box-tag">PRIORITY</span>
            </div>
            <div class="priority-mini-grid">
              <div class="p-mini-cell qw-cell" title="Quick Wins: Low effort, High risk">
                <span class="pm-lbl">⚡ Quick Wins</span>
                <span class="pm-val text-green">{{ orgQwCount }}</span>
              </div>
              <div class="p-mini-cell bb-cell" title="Big Bets: High effort, High risk">
                <span class="pm-lbl">◎ Big Bets</span>
                <span class="pm-val text-red">{{ orgBbCount }}</span>
              </div>
              <div class="p-mini-cell lh-cell" title="Low-Hanging: Low effort, Low risk">
                <span class="pm-lbl">🫗 Low-Hang</span>
                <span class="pm-val text-amber">{{ orgLhCount }}</span>
              </div>
              <div class="p-mini-cell bg-cell" title="Backlog: High effort, Low risk">
                <span class="pm-lbl">🗓 Backlog</span>
                <span class="pm-val text-muted">{{ orgBgCount }}</span>
              </div>
            </div>
          </div>

          <!-- Box 3: Effort which is man days -->
          <div class="org-box box-effort">
            <div class="box-hdr">
              <span class="box-tag">TOTAL EFFORT</span>
              <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="#34d399" stroke-width="2">
                <circle cx="12" cy="12" r="10"></circle>
                <polyline points="12 6 12 12 16 14"></polyline>
              </svg>
            </div>
            <div class="box-val text-green">
              {{ orgTotalManDays }} <span class="unit">man-days</span>
            </div>
          </div>

          <!-- Box 4: Opex -->
          <div class="org-box box-opex">
            <div class="box-hdr">
              <span class="box-tag">TOTAL OPEX</span>
              <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="#fbbf24" stroke-width="2">
                <path d="M12 1v22M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"></path>
              </svg>
            </div>
            <div class="box-val text-amber">
              {{ formatCurrency(orgTotalOpex) }}
            </div>
          </div>

          <!-- Box 5: Capex -->
          <div class="org-box box-capex">
            <div class="box-hdr">
              <span class="box-tag">TOTAL CAPEX</span>
              <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="#f87171" stroke-width="2">
                <rect x="2" y="7" width="20" height="14" rx="2" ry="2"></rect>
                <path d="M16 21V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16"></path>
              </svg>
            </div>
            <div class="box-val text-red">
              {{ formatCurrency(orgTotalCapex) }}
            </div>
          </div>
        </div>
      </div>

      <!-- MAIN WORKSPACE: Left Domains & Right Focus Table -->
      <div class="main-workspace-grid">
        <!-- LEFT PANEL: Domains & Technologies Accordion Tree (Blue Theme) -->
        <aside class="domains-tree-panel">
          <div class="dtp-header">
            <div class="dtp-title-wrap">
              <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="#38bdf8" stroke-width="2">
                <rect x="3" y="3" width="7" height="7"></rect>
                <rect x="14" y="3" width="7" height="7"></rect>
                <rect x="14" y="14" width="7" height="7"></rect>
                <rect x="3" y="14" width="7" height="7"></rect>
              </svg>
              <h2 class="dtp-title">DOMAINS &amp; TECH</h2>
            </div>
          </div>

          <div class="dtp-tree">
            <!-- Domain Node -->
            <div class="domain-node" *ngFor="let d of domainNodes">
              <div
                class="domain-row"
                [class.domain-active]="selectedDomain === d.name && (!selectedTech || selectedTech === 'All')"
                (click)="selectDomain(d)"
              >
                <!-- Expand/Collapse Chevron -->
                <button
                  type="button"
                  class="chevron-btn"
                  (click)="toggleDomainExpanded(d, $event)"
                  [title]="d.expanded ? 'Collapse domain' : 'Expand technologies'"
                >
                  <span class="chevron-arrow" [class.expanded]="d.expanded">▼</span>
                </button>

                <span class="domain-name">{{ d.name }}</span>
                <span class="domain-count-badge">{{ countGapsForDomain(d.name) }}</span>
              </div>

              <!-- Indented Technologies List when Domain is Expanded -->
              <div class="tech-sublist" *ngIf="d.expanded">
                <div
                  class="tech-row"
                  *ngFor="let t of d.technologies"
                  [class.tech-active]="selectedTech === t.code"
                  (click)="selectTech(d, t, $event)"
                >
                  <span class="tech-indicator">↳</span>
                  <span class="tech-label-text">{{ t.label }}</span>
                  <span class="tech-count-badge">{{ countGapsForTech(d.name, t.code) }}</span>
                </div>
              </div>
            </div>
          </div>
        </aside>

        <!-- RIGHT PANEL: 4 Quadrant Selector Tabs + Blue Table Section -->
        <main class="right-view-panel">
          <!-- SCOPE HEADER (Placed above the 4 priority boxes per requirement) -->
          <div class="scope-above-quads">
            <div class="saq-left">
              <span class="saq-scope-label">
                Scope: <strong class="text-cyan">{{ currentScopeLabel }}</strong>
              </span>
              <span
                *ngIf="selectedQuadrant"
                class="quad-filter-tag"
                [class]="'tag-' + selectedQuadrant"
                (click)="selectedQuadrant = null"
                title="Click to clear quadrant filter"
              >
                &middot; {{ getQuadTitle(selectedQuadrant) }} &times;
              </span>
            </div>
            <div class="saq-right">
              <span class="bts-count-pill">{{ filteredTableRows.length }} Gaps</span>
            </div>
          </div>

          <!-- 4 Selectable Quadrant Boxes from Priority Where to Focus Widget -->
          <div class="quad-selector-row">
            <!-- Box 1: Quick Wins -->
            <button
              type="button"
              class="quad-sel-box box-qw"
              [class.quad-active]="selectedQuadrant === 'qw'"
              (click)="toggleQuadrant('qw')"
              [title]="selectedQuadrant === 'qw' ? 'Click to unselect Quick Wins' : 'Click to filter by Quick Wins'"
            >
              <div class="qsb-title">
                <span class="qsb-dot dot-green"></span> Quick Wins
              </div>
              <div class="qsb-stats">
                <span class="qsb-gaps-val text-green">{{ getScopeCountByQuad('qw') }}</span>
                <span class="qsb-gaps-lbl">gaps</span>
              </div>
              <div class="qsb-sub">Low Effort &middot; High Risk &middot; {{ getScopeEffortByQuad('qw') }} md</div>
            </button>

            <!-- Box 2: Big Bets -->
            <button
              type="button"
              class="quad-sel-box box-bb"
              [class.quad-active]="selectedQuadrant === 'bb'"
              (click)="toggleQuadrant('bb')"
              [title]="selectedQuadrant === 'bb' ? 'Click to unselect Big Bets' : 'Click to filter by Big Bets'"
            >
              <div class="qsb-title">
                <span class="qsb-dot dot-red"></span> Big Bets
              </div>
              <div class="qsb-stats">
                <span class="qsb-gaps-val text-red">{{ getScopeCountByQuad('bb') }}</span>
                <span class="qsb-gaps-lbl">gaps</span>
              </div>
              <div class="qsb-sub">High Effort &middot; High Risk &middot; {{ getScopeEffortByQuad('bb') }} md</div>
            </button>

            <!-- Box 3: Low-Hanging -->
            <button
              type="button"
              class="quad-sel-box box-lh"
              [class.quad-active]="selectedQuadrant === 'lh'"
              (click)="toggleQuadrant('lh')"
              [title]="selectedQuadrant === 'lh' ? 'Click to unselect Low-Hanging' : 'Click to filter by Low-Hanging'"
            >
              <div class="qsb-title">
                <span class="qsb-dot dot-amber"></span> Low-Hanging
              </div>
              <div class="qsb-stats">
                <span class="qsb-gaps-val text-amber">{{ getScopeCountByQuad('lh') }}</span>
                <span class="qsb-gaps-lbl">gaps</span>
              </div>
              <div class="qsb-sub">Low Effort &middot; Low Risk &middot; {{ getScopeEffortByQuad('lh') }} md</div>
            </button>

            <!-- Box 4: Backlog -->
            <button
              type="button"
              class="quad-sel-box box-bg"
              [class.quad-active]="selectedQuadrant === 'bg'"
              (click)="toggleQuadrant('bg')"
              [title]="selectedQuadrant === 'bg' ? 'Click to unselect Backlog' : 'Click to filter by Backlog'"
            >
              <div class="qsb-title">
                <span class="qsb-dot dot-muted"></span> Backlog
              </div>
              <div class="qsb-stats">
                <span class="qsb-gaps-val text-muted">{{ getScopeCountByQuad('bg') }}</span>
                <span class="qsb-gaps-lbl">gaps</span>
              </div>
              <div class="qsb-sub">High Effort &middot; Low Risk &middot; {{ getScopeEffortByQuad('bg') }} md</div>
            </button>
          </div>

          <!-- BLUE SECTION TABLE: Shows sno, gaps, work sub category, effort, risk cut / score loss, opex, capex, remediation -->
          <div class="blue-table-section">
            <!-- Table Toolbar -->
            <div class="bts-toolbar">
              <div class="bts-info">
                <span class="bts-table-heading">OPEN GAPS INVENTORY</span>
              </div>

              <!-- Toolbar Right Actions: Search + Copy & Download Icon Buttons -->
              <div class="bts-actions-group">
                <!-- Filter / Search -->
                <div class="bts-search">
                  <input
                    type="text"
                    class="bts-search-input"
                    [(ngModel)]="searchQuery"
                    placeholder="Search"
                  />
                  <button *ngIf="searchQuery" (click)="searchQuery = ''" class="bts-clear-btn">&times;</button>
                </div>

                <!-- 2 Icon-Only Action Buttons: Copy & Download -->
                <div class="bts-icon-btns">
                  <button
                    type="button"
                    class="bts-icon-btn"
                    (click)="copyTableData()"
                    [title]="tableCopied ? 'Copied table to clipboard!' : 'Copy table data'"
                  >
                    <svg *ngIf="!tableCopied" viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                      <rect x="9" y="9" width="13" height="13" rx="2" ry="2"></rect>
                      <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"></path>
                    </svg>
                    <svg *ngIf="tableCopied" viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="#34d399" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
                      <polyline points="20 6 9 17 4 12"></polyline>
                    </svg>
                  </button>

                  <button
                    type="button"
                    class="bts-icon-btn"
                    (click)="downloadTableExcel()"
                    title="Download table data (Excel)"
                  >
                    <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                      <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"></path>
                      <polyline points="7 10 12 15 17 10"></polyline>
                      <line x1="12" y1="15" x2="12" y2="3"></line>
                    </svg>
                  </button>
                </div>
              </div>
            </div>

            <!-- Table Container -->
            <div class="bts-table-wrapper">
              <div *ngIf="isLoading" class="table-loading-overlay">
                <div class="loading-spinner"></div>
                <span>Loading open gaps from database...</span>
              </div>

              <table class="bts-table">
                <thead>
                  <tr>
                    <th class="th-sno">S.NO</th>
                    <th class="th-gaps">GAPS</th>
                    <th class="th-subcat">WORK SUB CATEGORY</th>
                    <th class="th-days">EFFORT<br>(MAN-DAYS)</th>
                    <th class="th-score">RISK CUT /<br>SCORE LOSS</th>
                    <th class="th-opex">OPEX</th>
                    <th class="th-capex">CAPEX</th>
                    <th class="th-remed">REMEDIATION</th>
                  </tr>
                </thead>
                <tbody>
                  <ng-container *ngFor="let row of filteredTableRows; let idx = index">
                    <tr [class.tr-expanded-active]="expandedRowId === row.id">
                      <!-- 1. Serial Number -->
                      <td class="td-sno">{{ idx + 1 }}</td>

                      <!-- 2. Gaps (Operational Voice text only) -->
                      <td class="td-gaps">
                        <div class="op-voice-text" [title]="row.opVoice">
                          {{ row.opVoice }}
                        </div>
                      </td>

                      <!-- 3. Work Sub Category -->
                      <td class="td-subcat">
                        <span class="subcat-chip">{{ row.workSubCategory }}</span>
                      </td>

                      <!-- 4. Effort Man Days in different lines -->
                      <td class="td-days">
                        <div class="days-split-cell">
                          <span class="days-num" [class.days-light]="roundDays(row.manDays) <= 2" [class.days-mod]="roundDays(row.manDays) > 2 && roundDays(row.manDays) <= 8" [class.days-proj]="roundDays(row.manDays) > 8">{{ roundDays(row.manDays) }}</span>
                          <span class="days-unit">man-days</span>
                        </div>
                      </td>

                      <!-- 5. Risk Cut / Score Loss from DB -->
                      <td class="td-score">
                        <div class="score-split-cell">
                          <span class="rc-pill" title="Risk cut / averted">% Risk: {{ row.riskCut !== undefined ? row.riskCut : (row.shareOpen || 0) }}%</span>
                          <span class="sl-pill" title="Audit score lost without this control">Lost: {{ row.scoreLost !== undefined && row.scoreLost !== null ? row.scoreLost : '-' }}</span>
                        </div>
                      </td>

                      <!-- 6. Opex -->
                      <td class="td-opex">
                        <span class="cost-text" [class.cost-zero]="row.opex === 0">
                          {{ formatCurrency(row.opex) }}
                        </span>
                      </td>

                      <!-- 7. Capex -->
                      <td class="td-capex">
                        <span class="cost-text" [class.cost-zero]="row.capex === 0">
                          {{ formatCurrency(row.capex) }}
                        </span>
                      </td>

                      <!-- 8. Remediation Action Arrow Column -->
                      <td class="td-remed">
                        <button
                          type="button"
                          class="remed-arrow-btn"
                          (click)="openDetail(row, $event)"
                          [class.open]="activeDetailRow?.id === row.id"
                          title="View remediation guidance popup"
                        >
                          <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" class="arrow-svg">
                            <polyline points="6 9 12 15 18 9"></polyline>
                          </svg>
                        </button>
                      </td>
                    </tr>
                  </ng-container>

                  <!-- Empty State -->
                  <tr *ngIf="filteredTableRows.length === 0 && !isLoading">
                    <td colspan="8" class="td-empty">
                      <div class="empty-box">
                        <svg viewBox="0 0 24 24" width="32" height="32" fill="none" stroke="#64748b" stroke-width="1.5">
                          <circle cx="12" cy="12" r="10"></circle>
                          <line x1="8" y1="12" x2="16" y2="12"></line>
                        </svg>
                        <span>No open gaps match the current filters.</span>
                        <button *ngIf="selectedQuadrant" (click)="selectedQuadrant = null" class="clear-quad-btn">
                          Clear Quadrant Filter
                        </button>
                      </div>
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        </main>
      </div>

      <!-- Detail Drawer/Modal for Remediation Inspection -->
      <div class="detail-backdrop" *ngIf="activeDetailRow" (click)="closeDetail()">
        <div class="detail-modal" (click)="$event.stopPropagation()">
          <div class="dm-header">
            <div class="dm-title-box">
              <span class="dm-domain-tech">{{ activeDetailRow.domain }} &rsaquo; {{ activeDetailRow.techLabel }}</span>
            </div>
            <div class="dm-header-actions">
              <button
                type="button"
                class="dm-icon-btn"
                (click)="copyDetailFix()"
                [title]="copied ? 'Copied remediation details!' : 'Copy remediation details'"
              >
                <svg *ngIf="!copied" viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                  <rect x="9" y="9" width="13" height="13" rx="2" ry="2"></rect>
                  <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"></path>
                </svg>
                <svg *ngIf="copied" viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="#34d399" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
                  <polyline points="20 6 9 17 4 12"></polyline>
                </svg>
              </button>
              <button type="button" class="dm-close" (click)="closeDetail()" title="Close">&times;</button>
            </div>
          </div>

          <div class="dm-body">
            <div class="dm-section">
              <div class="dm-gap-header" style="display: flex; align-items: center; justify-content: space-between; margin-bottom: 2px;">
                <div class="dm-sec-label">GAP</div>
                <span class="subcat-chip" *ngIf="activeDetailRow.workSubCategory">{{ activeDetailRow.workSubCategory }}</span>
              </div>
              <div class="dm-box dm-gap-box">{{ activeDetailRow.opVoice }}</div>
            </div>

            <!-- VENDOR REMEDIATION & CONFIGURATION GUIDANCE -->
            <div class="dm-section dm-vendor-section" *ngIf="activeDetailRow.vendors && activeDetailRow.vendors.length > 0">
              <div class="dm-vendor-header">
                <div class="dm-sec-label">VENDOR REMEDIATION &amp; CONFIGURATION</div>
                <span class="dm-vendor-count">{{ activeDetailRow.vendors.length }} Vendor{{ activeDetailRow.vendors.length > 1 ? 's' : '' }} Available</span>
              </div>

              <!-- Vendor Selection Tabs -->
              <div class="vendor-tabs-bar">
                <button
                  type="button"
                  *ngFor="let v of activeDetailRow.vendors; let vIdx = index"
                  class="vendor-tab-btn"
                  [class.active]="selectedVendorIndex === vIdx"
                  (click)="selectedVendorIndex = vIdx"
                >
                  <span class="vtb-name">{{ v.vendor }}</span>
                  <span
                    *ngIf="v.recommends === 'Yes'"
                    class="vtb-badge badge-rec"
                  >
                    Recommended
                  </span>
                </button>
              </div>

              <!-- Active Vendor Details -->
              <div class="vendor-details-card" *ngIf="activeDetailRow.vendors[selectedVendorIndex] as curV">
                <!-- Summary / Recommendation -->
                <div class="vd-summary-box" *ngIf="curV.summary && curV.summary !== 'NA'">
                  <span class="vd-label">VENDOR RECOMMENDATION</span>
                  <p class="vd-summary-text">{{ curV.summary }}</p>
                </div>

                <!-- GUI Navigation Path (if available) -->
                <div class="vd-path-box" *ngIf="curV.gui && curV.gui !== 'NA'">
                  <div class="vdp-header">
                    <span class="vdp-title">
                      <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="#38bdf8" stroke-width="2">
                        <rect x="2" y="3" width="20" height="14" rx="2" ry="2"></rect>
                        <line x1="8" y1="21" x2="16" y2="21"></line>
                        <line x1="12" y1="17" x2="12" y2="21"></line>
                      </svg>
                      GUI NAVIGATION PATH
                    </span>
                    <button
                      type="button"
                      class="vd-copy-icon-btn"
                      (click)="copyText(curV.gui, 'gui')"
                      [title]="copiedKey === 'gui' ? 'Copied GUI path!' : 'Copy GUI path'"
                    >
                      <svg *ngIf="copiedKey !== 'gui'" viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                        <rect x="9" y="9" width="13" height="13" rx="2" ry="2"></rect>
                        <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"></path>
                      </svg>
                      <svg *ngIf="copiedKey === 'gui'" viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="#34d399" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
                        <polyline points="20 6 9 17 4 12"></polyline>
                      </svg>
                    </button>
                  </div>
                  <div class="vdp-content">{{ curV.gui }}</div>
                </div>

                <!-- CLI Command (if available) -->
                <div class="vd-cli-box" *ngIf="curV.cli && curV.cli !== 'NA'">
                  <div class="vdp-header">
                    <span class="vdp-title">
                      <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="#34d399" stroke-width="2">
                        <polyline points="4 17 10 11 4 5"></polyline>
                        <line x1="12" y1="19" x2="20" y2="19"></line>
                      </svg>
                      CLI CONFIGURATION COMMAND
                    </span>
                    <button
                      type="button"
                      class="vd-copy-icon-btn"
                      (click)="copyText(curV.cli, 'cli')"
                      [title]="copiedKey === 'cli' ? 'Copied CLI command!' : 'Copy CLI command'"
                    >
                      <svg *ngIf="copiedKey !== 'cli'" viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                        <rect x="9" y="9" width="13" height="13" rx="2" ry="2"></rect>
                        <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"></path>
                      </svg>
                      <svg *ngIf="copiedKey === 'cli'" viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="#34d399" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
                        <polyline points="20 6 9 17 4 12"></polyline>
                      </svg>
                    </button>
                  </div>
                  <pre class="vdp-code"><code>{{ curV.cli }}</code></pre>
                </div>
              </div>
            </div>

            <!-- ENGINEER REMEDIATION ACTION -->
            <div class="dm-section" *ngIf="activeDetailRow.actionGuidance && (!activeDetailRow.vendors || activeDetailRow.vendors.length === 0)">
              <div class="dm-sec-label">ENGINEER REMEDIATION ACTION</div>
              <div class="dm-box dm-action-box">{{ activeDetailRow.actionGuidance }}</div>
            </div>
          </div>
        </div>
      </div>
    </section>
  `,
  styles: [`
    :host {
      display: block;
      font-family: 'Manrope', -apple-system, BlinkMacSystemFont, sans-serif;
      color: #f1f5f9;
      background: transparent;
    }

    .og-wrapper {
      display: flex;
      flex-direction: column;
      gap: 22px;
      padding: 0;
    }

    /* TOP SECTION: ORGANISATION */
    .org-section {
      background: #050505;
      border: 1px solid rgba(255, 255, 255, 0.08);
      border-radius: 20px;
      padding: 20px 24px;
      box-shadow: 0 12px 32px rgba(0, 0, 0, 0.4);
    }

    .org-section-header {
      margin-bottom: 16px;
    }

    .org-title-row {
      display: flex;
      align-items: center;
      gap: 10px;
    }

    .org-pulse-dot {
      width: 9px;
      height: 9px;
      border-radius: 50%;
      background: #38bdf8;
      box-shadow: 0 0 10px #38bdf8;
    }

    .org-heading {
      margin: 0;
      font-size: 20px;
      font-weight: 900;
      letter-spacing: 0.08em;
      color: #ffffff;
      text-transform: uppercase;
    }

    .org-sub {
      font-size: 12px;
      color: #94a3b8;
      font-weight: 600;
      margin-top: 4px;
      display: block;
    }

    .org-kpi-grid {
      display: grid;
      grid-template-columns: repeat(5, 1fr);
      gap: 14px;
    }

    @media (max-width: 1200px) {
      .org-kpi-grid {
        grid-template-columns: repeat(3, 1fr);
      }
    }

    @media (max-width: 768px) {
      .org-kpi-grid {
        grid-template-columns: 1fr;
      }
    }

    .org-box {
      background: #090d14;
      border: 1px solid rgba(255, 255, 255, 0.09);
      border-radius: 14px;
      padding: 16px;
      display: flex;
      flex-direction: column;
      justify-content: center;
      min-height: 90px;
      box-shadow: 0 6px 18px rgba(0, 0, 0, 0.35);
      transition: transform 0.15s ease, border-color 0.15s ease;
    }

    .org-box:hover {
      transform: translateY(-2px);
      border-color: rgba(56, 189, 248, 0.3);
    }

    .box-hdr {
      display: flex;
      align-items: center;
      justify-content: space-between;
      margin-bottom: 8px;
    }

    .box-tag {
      font-size: 10px;
      font-weight: 800;
      letter-spacing: 0.06em;
      color: #64748b;
      text-transform: uppercase;
    }

    .box-val {
      font-size: 26px;
      font-weight: 900;
      line-height: 1.1;
      letter-spacing: -0.02em;
    }

    .box-val .unit {
      font-size: 12px;
      font-weight: 700;
      color: #94a3b8;
      margin-left: 3px;
    }

    /* Box 2: Priority Focus Mini Grid */
    .box-priority-focus {
      padding: 12px 14px;
    }

    .priority-mini-grid {
      display: grid;
      grid-template-columns: repeat(2, 1fr);
      gap: 6px;
    }

    .p-mini-cell {
      display: flex;
      align-items: center;
      justify-content: space-between;
      padding: 5px 8px;
      border-radius: 6px;
      background: rgba(255, 255, 255, 0.03);
      border: 1px solid rgba(255, 255, 255, 0.05);
    }

    .pm-lbl {
      font-size: 10px;
      font-weight: 700;
      color: #cbd5e1;
      white-space: nowrap;
    }

    .pm-val {
      font-size: 13px;
      font-weight: 900;
    }

    /* MAIN WORKSPACE GRID */
    .main-workspace-grid {
      display: grid;
      grid-template-columns: 290px 1fr;
      gap: 18px;
      align-items: flex-start;
    }

    @media (max-width: 1024px) {
      .main-workspace-grid {
        grid-template-columns: 1fr;
      }
    }

    /* LEFT PANEL: Domains Tree (Cyber Blue Theme) */
    .domains-tree-panel {
      background: linear-gradient(180deg, #07172c 0%, #030a14 100%);
      border: 1.5px solid rgba(56, 189, 248, 0.35);
      border-radius: 20px;
      padding: 16px;
      box-shadow: 0 12px 32px rgba(0, 0, 0, 0.5), inset 0 0 20px rgba(0, 112, 185, 0.15);
      position: sticky;
      top: 20px;
      max-height: calc(100vh - 120px);
      overflow-y: auto;
    }

    .domains-tree-panel::-webkit-scrollbar {
      width: 5px;
    }

    .domains-tree-panel::-webkit-scrollbar-thumb {
      background: rgba(56, 189, 248, 0.3);
      border-radius: 3px;
    }

    .dtp-header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      padding-bottom: 12px;
      border-bottom: 1px solid rgba(56, 189, 248, 0.2);
      margin-bottom: 12px;
    }

    .dtp-title-wrap {
      display: flex;
      align-items: center;
      gap: 7px;
    }

    .dtp-title {
      margin: 0;
      font-size: 13.5px;
      font-weight: 800;
      color: #38bdf8;
      letter-spacing: 0.05em;
    }

    .dtp-tree {
      display: flex;
      flex-direction: column;
      gap: 8px;
    }

    .domain-node {
      display: flex;
      flex-direction: column;
      border-radius: 10px;
      overflow: hidden;
      background: rgba(0, 0, 0, 0.35);
      border: 1px solid rgba(56, 189, 248, 0.18);
    }

    .domain-row {
      display: flex;
      align-items: center;
      gap: 8px;
      padding: 9px 10px;
      cursor: pointer;
      transition: background 0.15s ease;
      user-select: none;
    }

    .domain-row:hover {
      background: rgba(0, 112, 185, 0.2);
    }

    .domain-row.domain-active {
      background: rgba(0, 112, 185, 0.35);
      border-left: 3px solid #38bdf8;
    }

    .chevron-btn {
      background: transparent;
      border: none;
      color: #38bdf8;
      font-size: 10px;
      cursor: pointer;
      padding: 2px 4px;
      display: flex;
      align-items: center;
      justify-content: center;
    }

    .chevron-arrow {
      display: inline-block;
      transition: transform 0.2s ease;
      transform: rotate(-90deg);
    }

    .chevron-arrow.expanded {
      transform: rotate(0deg);
    }

    .domain-name {
      font-size: 12.5px;
      font-weight: 800;
      color: #f1f5f9;
      flex: 1;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }

    .domain-count-badge {
      font-size: 10px;
      font-weight: 800;
      color: #bae6fd;
      background: rgba(56, 189, 248, 0.15);
      border: 1px solid rgba(56, 189, 248, 0.3);
      padding: 2px 6px;
      border-radius: 12px;
    }

    .tech-sublist {
      display: flex;
      flex-direction: column;
      padding: 4px 6px 6px 14px;
      background: rgba(0, 0, 0, 0.5);
      border-top: 1px solid rgba(56, 189, 248, 0.15);
      gap: 4px;
    }

    .tech-row {
      display: flex;
      align-items: center;
      gap: 7px;
      padding: 6px 8px;
      border-radius: 6px;
      cursor: pointer;
      font-size: 11.5px;
      color: #cbd5e1;
      transition: all 0.15s ease;
    }

    .tech-row:hover {
      background: rgba(0, 112, 185, 0.25);
      color: #ffffff;
    }

    .tech-row.tech-active {
      background: rgba(0, 112, 185, 0.45);
      color: #38bdf8;
      font-weight: 800;
      border-left: 2px solid #38bdf8;
    }

    .tech-indicator {
      color: #38bdf8;
      font-size: 10px;
    }

    .tech-label-text {
      flex: 1;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }

    .tech-count-badge {
      font-size: 9.5px;
      font-weight: 700;
      color: #38bdf8;
      background: rgba(56, 189, 248, 0.15);
      padding: 1px 5px;
      border-radius: 10px;
    }

    /* RIGHT PANEL: 4 Quadrant Selector & Blue Table */
    .right-view-panel {
      display: flex;
      flex-direction: column;
      gap: 16px;
    }

    .scope-above-quads {
      display: flex;
      justify-content: space-between;
      align-items: center;
      gap: 12px;
      padding: 10px 16px;
      background: rgba(0, 112, 185, 0.12);
      border: 1px solid rgba(56, 189, 248, 0.28);
      border-radius: 12px;
      box-shadow: inset 0 0 15px rgba(0, 112, 185, 0.15);
    }

    .saq-left {
      display: flex;
      align-items: center;
      gap: 8px;
      flex-wrap: wrap;
    }

    .saq-scope-label {
      font-size: 13px;
      font-weight: 700;
      color: #cbd5e1;
    }

    .saq-right {
      display: flex;
      align-items: center;
    }

    /* 4 Quadrants Row */
    .quad-selector-row {
      display: grid;
      grid-template-columns: repeat(4, 1fr);
      gap: 12px;
    }

    @media (max-width: 900px) {
      .quad-selector-row {
        grid-template-columns: repeat(2, 1fr);
      }
    }

    .quad-sel-box {
      border: 1.5px solid rgba(255, 255, 255, 0.09);
      border-radius: 14px;
      background: #090d14;
      padding: 14px 16px;
      text-align: left;
      cursor: pointer;
      display: flex;
      flex-direction: column;
      transition: all 0.2s cubic-bezier(0.16, 1, 0.3, 1);
      outline: none;
      position: relative;
    }

    .quad-sel-box:hover {
      transform: translateY(-2px);
      box-shadow: 0 8px 24px rgba(0, 0, 0, 0.4);
    }

    .qsb-dot {
      width: 7px;
      height: 7px;
      border-radius: 50%;
      display: inline-block;
      flex-shrink: 0;
    }

    .dot-green { background: #34d399; box-shadow: 0 0 6px #34d399; }
    .dot-red   { background: #f87171; box-shadow: 0 0 6px #f87171; }
    .dot-amber { background: #fbbf24; box-shadow: 0 0 6px #fbbf24; }
    .dot-muted { background: #94a3b8; box-shadow: 0 0 6px #94a3b8; }

    .qsb-title {
      font-size: 13.5px;
      font-weight: 800;
      color: #ffffff;
      margin-bottom: 6px;
      display: flex;
      align-items: center;
      gap: 8px;
    }

    .qsb-stats {
      display: flex;
      align-items: baseline;
      gap: 4px;
      margin-bottom: 6px;
    }

    .qsb-gaps-val {
      font-size: 22px;
      font-weight: 900;
      line-height: 1;
    }

    .qsb-gaps-lbl {
      font-size: 11px;
      color: #94a3b8;
      font-weight: 600;
    }

    .qsb-sub {
      font-size: 10px;
      color: #64748b;
      font-weight: 600;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }

    /* Active Highlight States for Quadrant Selection */
    .box-qw.quad-active {
      border-color: #34d399;
      background: linear-gradient(135deg, rgba(52, 211, 153, 0.18) 0%, #091712 100%);
      box-shadow: 0 0 20px rgba(52, 211, 153, 0.25);
    }

    .box-bb.quad-active {
      border-color: #f87171;
      background: linear-gradient(135deg, rgba(248, 113, 113, 0.18) 0%, #1a0b0e 100%);
      box-shadow: 0 0 20px rgba(248, 113, 113, 0.25);
    }

    .box-lh.quad-active {
      border-color: #fbbf24;
      background: linear-gradient(135deg, rgba(251, 191, 36, 0.18) 0%, #191206 100%);
      box-shadow: 0 0 20px rgba(251, 191, 36, 0.25);
    }

    .box-bg.quad-active {
      border-color: #94a3b8;
      background: linear-gradient(135deg, rgba(148, 163, 184, 0.18) 0%, #101317 100%);
      box-shadow: 0 0 20px rgba(148, 163, 184, 0.2);
    }

    /* BLUE SECTION TABLE */
    .blue-table-section {
      background: linear-gradient(180deg, #091a31 0%, #051020 100%);
      border: 1.5px solid #0070B9;
      border-radius: 18px;
      padding: 16px;
      box-shadow: 0 16px 40px rgba(0, 0, 0, 0.6), inset 0 0 30px rgba(0, 112, 185, 0.25);
    }

    .bts-toolbar {
      display: flex;
      justify-content: space-between;
      align-items: center;
      gap: 14px;
      margin-bottom: 12px;
      flex-wrap: wrap;
    }

    .bts-table-heading {
      font-size: 13px;
      font-weight: 800;
      letter-spacing: 0.05em;
      color: #38bdf8;
      text-transform: uppercase;
    }

    .bts-info {
      display: flex;
      align-items: center;
      gap: 10px;
    }

    .quad-filter-tag {
      font-size: 11px;
      font-weight: 700;
      padding: 2px 8px;
      border-radius: 12px;
      margin-left: 6px;
      cursor: pointer;
    }

    .tag-qw { background: rgba(52, 211, 153, 0.2); color: #34d399; border: 1px solid #34d399; }
    .tag-bb { background: rgba(248, 113, 113, 0.2); color: #f87171; border: 1px solid #f87171; }
    .tag-lh { background: rgba(251, 191, 36, 0.2);  color: #fbbf24; border: 1px solid #fbbf24; }
    .tag-bg { background: rgba(148, 163, 184, 0.2); color: #cbd5e1; border: 1px solid #94a3b8; }

    .bts-count-pill {
      font-size: 11px;
      font-weight: 800;
      color: #38bdf8;
      background: rgba(56, 189, 248, 0.15);
      border: 1px solid rgba(56, 189, 248, 0.35);
      padding: 3px 9px;
      border-radius: 12px;
    }

    .bts-actions-group {
      display: flex;
      align-items: center;
      gap: 10px;
    }

    .bts-search {
      position: relative;
      width: 250px;
    }

    .bts-search-input {
      width: 100%;
      height: 34px;
      padding: 0 28px 0 12px;
      border-radius: 8px;
      background: rgba(0, 0, 0, 0.4);
      border: 1px solid rgba(56, 189, 248, 0.3);
      color: #ffffff;
      font-size: 12px;
      outline: none;
      transition: all 0.15s ease;
    }

    .bts-search-input:focus {
      border-color: #38bdf8;
      background: rgba(0, 0, 0, 0.6);
      box-shadow: 0 0 0 2px rgba(56, 189, 248, 0.25);
    }

    .bts-clear-btn {
      position: absolute;
      right: 8px;
      top: 50%;
      transform: translateY(-50%);
      background: transparent;
      border: none;
      color: #94a3b8;
      font-size: 16px;
      cursor: pointer;
    }

    .bts-icon-btns {
      display: flex;
      align-items: center;
      gap: 6px;
    }

    .bts-icon-btn {
      width: 34px;
      height: 34px;
      display: flex;
      align-items: center;
      justify-content: center;
      border-radius: 8px;
      background: rgba(0, 0, 0, 0.4);
      border: 1px solid rgba(56, 189, 248, 0.3);
      color: #38bdf8;
      cursor: pointer;
      outline: none;
      transition: all 0.15s ease;
      padding: 0;
    }

    .bts-icon-btn:hover {
      background: rgba(56, 189, 248, 0.2);
      border-color: #38bdf8;
      color: #ffffff;
      transform: translateY(-1px);
      box-shadow: 0 4px 12px rgba(56, 189, 248, 0.25);
    }

    .bts-icon-btn:active {
      transform: translateY(0);
    }

    /* Table Styles */
    .bts-table-wrapper {
      position: relative;
      max-height: 480px;
      overflow-y: auto;
      border: 1px solid rgba(255, 255, 255, 0.08);
      border-radius: 12px;
      background: rgba(0, 0, 0, 0.3);
    }

    .table-loading-overlay {
      position: absolute;
      inset: 0;
      background: rgba(0, 0, 0, 0.7);
      backdrop-filter: blur(4px);
      z-index: 10;
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      gap: 12px;
      color: #38bdf8;
      font-size: 13px;
      font-weight: 700;
    }

    .loading-spinner {
      width: 28px;
      height: 28px;
      border: 3px solid rgba(56, 189, 248, 0.2);
      border-top-color: #38bdf8;
      border-radius: 50%;
      animation: spin 0.8s linear infinite;
    }

    @keyframes spin {
      to { transform: rotate(360deg); }
    }

    .bts-table-wrapper::-webkit-scrollbar {
      width: 6px;
    }

    .bts-table-wrapper::-webkit-scrollbar-thumb {
      background: rgba(56, 189, 248, 0.3);
      border-radius: 3px;
    }

    .bts-table {
      width: 100%;
      border-collapse: collapse;
      text-align: left;
      font-size: 12px;
    }

    .bts-table th {
      position: sticky;
      top: 0;
      background: #09213d;
      color: #38bdf8;
      font-size: 10.5px;
      font-weight: 800;
      letter-spacing: 0.05em;
      padding: 10px 12px;
      border-bottom: 1.5px solid rgba(56, 189, 248, 0.35);
      z-index: 2;
      white-space: nowrap;
    }

    .th-sno { width: 44px; text-align: center; }
    .th-gaps { width: 32%; }
    .th-subcat { width: 14%; }
    .th-days { width: 11%; text-align: center; line-height: 1.25; }
    .th-score { width: 14%; text-align: center; line-height: 1.25; }
    .th-opex { width: 9%; text-align: right; }
    .th-capex { width: 9%; text-align: right; }
    .th-remed { width: 85px; text-align: center; }

    .bts-table tbody tr {
      border-bottom: 1px solid rgba(255, 255, 255, 0.05);
      transition: background 0.12s ease;
    }

    .bts-table tbody tr:hover {
      background: rgba(56, 189, 248, 0.06);
    }

    .bts-table tbody tr.tr-expanded-active {
      background: rgba(0, 112, 185, 0.22);
    }

    .bts-table td {
      padding: 11px 12px;
      vertical-align: middle;
    }

    .td-sno {
      text-align: center;
      color: #64748b;
      font-weight: 800;
      font-size: 11px;
    }

    .td-gaps {
      color: #f1f5f9;
    }

    .op-voice-text {
      font-size: 12px;
      line-height: 1.45;
      color: #e2e8f0;
      font-weight: 500;
    }

    .td-subcat {
      white-space: nowrap;
    }

    .subcat-chip {
      font-size: 11px;
      font-weight: 700;
      color: #cbd5e1;
      background: rgba(255, 255, 255, 0.04);
      border: 1px solid rgba(255, 255, 255, 0.08);
      padding: 3px 8px;
      border-radius: 6px;
      display: inline-block;
      max-width: 160px;
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }

    .td-days {
      text-align: center;
      white-space: nowrap;
    }

    .days-split-cell {
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 2px;
    }

    .days-num {
      font-size: 12.5px;
      font-weight: 800;
      padding: 1px 6px;
      border-radius: 5px;
    }

    .days-unit {
      font-size: 9.5px;
      color: #64748b;
      font-weight: 700;
      text-transform: uppercase;
      letter-spacing: 0.03em;
    }

    .days-light { background: rgba(52, 211, 153, 0.15); color: #34d399; }
    .days-mod   { background: rgba(56, 189, 248, 0.15);  color: #38bdf8; }
    .days-proj  { background: rgba(248, 113, 113, 0.15); color: #f87171; }

    .td-score {
      text-align: center;
      white-space: nowrap;
    }

    .score-split-cell {
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 3px;
    }

    .rc-pill {
      font-size: 10px;
      font-weight: 800;
      color: #38bdf8;
      background: rgba(56, 189, 248, 0.14);
      border: 1px solid rgba(56, 189, 248, 0.3);
      padding: 1px 6px;
      border-radius: 5px;
      white-space: nowrap;
    }

    .sl-pill {
      font-size: 9.5px;
      font-weight: 800;
      color: #f87171;
      background: rgba(248, 113, 113, 0.12);
      border: 1px solid rgba(248, 113, 113, 0.25);
      padding: 1px 5px;
      border-radius: 5px;
      white-space: nowrap;
    }

    .td-opex, .td-capex {
      text-align: right;
      white-space: nowrap;
    }

    .cost-text {
      font-size: 11.5px;
      font-weight: 800;
      color: #f1f5f9;
      font-variant-numeric: tabular-nums;
    }

    .cost-zero {
      color: #64748b !important;
      font-weight: 600;
    }

    .td-remed {
      text-align: center;
    }

    .remed-arrow-btn {
      width: 32px;
      height: 32px;
      margin: 0 auto;
      display: flex;
      align-items: center;
      justify-content: center;
      border-radius: 8px;
      background: rgba(56, 189, 248, 0.12);
      border: 1px solid rgba(56, 189, 248, 0.3);
      color: #38bdf8;
      cursor: pointer;
      outline: none;
      transition: all 0.18s ease;
      padding: 0;
    }

    .remed-arrow-btn:hover {
      background: #0070B9;
      border-color: #38bdf8;
      color: #ffffff;
      transform: scale(1.08);
      box-shadow: 0 0 10px rgba(56, 189, 248, 0.4);
    }

    .remed-arrow-btn.open {
      background: #0070B9;
      border-color: #38bdf8;
      color: #ffffff;
      box-shadow: 0 0 12px rgba(0, 112, 185, 0.5);
    }

    .arrow-svg {
      transition: transform 0.2s ease;
    }

    .arrow-svg.rotated {
      transform: rotate(180deg);
    }

    /* INLINE EXPANDED ROW & PANEL */
    .tr-inline-expanded {
      background: #050e1c !important;
    }

    .td-inline-expanded {
      padding: 0 !important;
      border-bottom: 2px solid #0070B9 !important;
    }

    .inline-expanded-panel {
      padding: 16px 20px 20px;
      background: linear-gradient(180deg, #081a34 0%, #050e1c 100%);
      border-top: 1px solid rgba(56, 189, 248, 0.25);
      box-shadow: inset 0 6px 18px rgba(0, 0, 0, 0.6);
    }

    .iep-header {
      display: flex;
      justify-content: space-between;
      align-items: flex-start;
      gap: 16px;
      margin-bottom: 14px;
      border-bottom: 1px solid rgba(255, 255, 255, 0.08);
      padding-bottom: 12px;
    }

    .iep-title-group {
      display: flex;
      align-items: center;
      gap: 10px;
      flex-wrap: wrap;
    }

    .iep-gap-title-text {
      font-size: 13.5px;
      font-weight: 800;
      color: #ffffff;
      line-height: 1.4;
    }

    .iep-wsub-tag {
      font-size: 11px;
      font-weight: 800;
      color: #38bdf8;
      background: rgba(56, 189, 248, 0.16);
      border: 1px solid rgba(56, 189, 248, 0.35);
      padding: 3px 10px;
      border-radius: 999px;
      letter-spacing: 0.03em;
      text-transform: uppercase;
      white-space: nowrap;
    }

    .iep-close-btn {
      background: transparent;
      border: none;
      color: #94a3b8;
      font-size: 22px;
      cursor: pointer;
      line-height: 1;
      padding: 0 4px;
      transition: color 0.15s;
    }

    .iep-close-btn:hover {
      color: #ffffff;
    }

    .iep-vendor-section {
      margin-top: 6px;
      background: rgba(0, 0, 0, 0.35);
      border: 1px solid rgba(56, 189, 248, 0.2);
      border-radius: 12px;
      padding: 14px;
      display: flex;
      flex-direction: column;
      gap: 12px;
    }

    .iep-vendor-header {
      display: flex;
      justify-content: space-between;
      align-items: center;
    }

    .iep-sec-label {
      font-size: 11px;
      font-weight: 800;
      color: #38bdf8;
      letter-spacing: 0.06em;
      text-transform: uppercase;
    }

    .iep-vendor-count {
      font-size: 11px;
      color: #94a3b8;
      font-weight: 600;
    }

    .td-empty {
      padding: 40px 20px;
      text-align: center;
    }

    .empty-box {
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 10px;
      color: #94a3b8;
      font-size: 13px;
    }

    .clear-quad-btn {
      background: #0070B9;
      border: 1px solid #38bdf8;
      border-radius: 6px;
      color: #ffffff;
      font-size: 11.5px;
      font-weight: 700;
      padding: 5px 12px;
      cursor: pointer;
    }

    /* Common Utility Colors */
    .text-white { color: #ffffff !important; }
    .text-green { color: #34d399 !important; }
    .text-red   { color: #f87171 !important; }
    .text-amber { color: #fbbf24 !important; }
    .text-cyan  { color: #38bdf8 !important; }
    .text-muted { color: #94a3b8 !important; }

    /* Detail Modal */
    .detail-backdrop {
      position: fixed;
      inset: 0;
      background: rgba(0, 0, 0, 0.85);
      backdrop-filter: blur(8px);
      z-index: 999999;
      display: flex;
      align-items: center;
      justify-content: center;
      padding: 20px;
    }

    .detail-modal {
      width: 100%;
      max-width: 760px;
      background: #081528;
      border: 1.5px solid #0070B9;
      border-radius: 18px;
      box-shadow: 0 24px 64px rgba(0, 0, 0, 0.95), 0 0 30px rgba(0, 112, 185, 0.3);
      display: flex;
      flex-direction: column;
      overflow: hidden;
      animation: scaleIn 0.2s cubic-bezier(0.16, 1, 0.3, 1);
    }

    @keyframes scaleIn {
      from { opacity: 0; transform: scale(0.96); }
      to   { opacity: 1; transform: scale(1); }
    }

    .dm-header {
      padding: 16px 20px;
      background: rgba(0, 0, 0, 0.4);
      border-bottom: 1px solid rgba(255, 255, 255, 0.08);
      display: flex;
      align-items: center;
      justify-content: space-between;
    }

    .dm-title-box {
      display: flex;
      align-items: baseline;
      gap: 10px;
    }

    .dm-domain-tech {
      font-size: 14px;
      color: #38bdf8;
      font-weight: 800;
      letter-spacing: 0.02em;
    }

    .dm-header-actions {
      display: flex;
      align-items: center;
      gap: 10px;
    }

    .dm-icon-btn {
      width: 32px;
      height: 32px;
      display: flex;
      align-items: center;
      justify-content: center;
      border-radius: 8px;
      background: rgba(255, 255, 255, 0.05);
      border: 1px solid rgba(56, 189, 248, 0.3);
      color: #38bdf8;
      cursor: pointer;
      outline: none;
      transition: all 0.15s ease;
      padding: 0;
    }

    .dm-icon-btn:hover {
      background: rgba(56, 189, 248, 0.2);
      border-color: #38bdf8;
      color: #ffffff;
      transform: translateY(-1px);
      box-shadow: 0 4px 12px rgba(56, 189, 248, 0.25);
    }

    .dm-icon-btn:active {
      transform: translateY(0);
    }

    .dm-close {
      background: transparent;
      border: none;
      color: #94a3b8;
      font-size: 22px;
      cursor: pointer;
      line-height: 1;
      padding: 0 4px;
    }

    .dm-close:hover {
      color: #ffffff;
    }

    .dm-body {
      padding: 20px;
      display: flex;
      flex-direction: column;
      gap: 16px;
      max-height: 70vh;
      overflow-y: auto;
    }

    .dm-section {
      display: flex;
      flex-direction: column;
      gap: 6px;
    }

    .dm-sec-label {
      font-size: 10px;
      font-weight: 800;
      color: #94a3b8;
      letter-spacing: 0.06em;
      text-transform: uppercase;
    }

    .dm-box {
      padding: 12px 14px;
      border-radius: 10px;
      font-size: 13px;
      line-height: 1.5;
    }

    .dm-gap-box {
      background: rgba(239, 68, 68, 0.08);
      border: 1px solid rgba(239, 68, 68, 0.25);
      color: #fee2e2;
    }

    .dm-action-box {
      background: rgba(16, 185, 129, 0.08);
      border: 1px solid rgba(16, 185, 129, 0.25);
      color: #d1fae5;
    }

    /* Vendor Remediation & Guidance */
    .dm-vendor-section {
      background: rgba(0, 0, 0, 0.35);
      border: 1px solid rgba(56, 189, 248, 0.2);
      border-radius: 12px;
      padding: 14px;
      gap: 12px;
    }

    .dm-vendor-header {
      display: flex;
      align-items: center;
      justify-content: space-between;
    }

    .dm-vendor-count {
      font-size: 11px;
      font-weight: 700;
      color: #38bdf8;
      background: rgba(56, 189, 248, 0.12);
      padding: 2px 8px;
      border-radius: 6px;
    }

    .vendor-tabs-bar {
      display: flex;
      flex-wrap: wrap;
      gap: 8px;
    }

    .vendor-tab-btn {
      display: flex;
      align-items: center;
      gap: 6px;
      padding: 6px 12px;
      background: rgba(255, 255, 255, 0.04);
      border: 1px solid rgba(255, 255, 255, 0.1);
      border-radius: 8px;
      color: #94a3b8;
      font-size: 11.5px;
      font-weight: 700;
      cursor: pointer;
      transition: all 0.15s ease;
    }

    .vendor-tab-btn:hover {
      background: rgba(56, 189, 248, 0.1);
      border-color: rgba(56, 189, 248, 0.3);
      color: #ffffff;
    }

    .vendor-tab-btn.active {
      background: rgba(0, 112, 185, 0.35);
      border-color: #38bdf8;
      color: #ffffff;
      box-shadow: 0 0 12px rgba(56, 189, 248, 0.25);
    }

    .vtb-name {
      font-weight: 800;
    }

    .vtb-badge {
      font-size: 9.5px;
      font-weight: 800;
      padding: 1px 5px;
      border-radius: 4px;
      text-transform: uppercase;
      letter-spacing: 0.03em;
    }

    .badge-rec {
      background: rgba(52, 211, 153, 0.2);
      color: #34d399;
      border: 1px solid rgba(52, 211, 153, 0.4);
    }

    .badge-alt {
      background: rgba(148, 163, 184, 0.15);
      color: #cbd5e1;
      border: 1px solid rgba(148, 163, 184, 0.25);
    }

    .vendor-details-card {
      display: flex;
      flex-direction: column;
      gap: 10px;
      background: rgba(0, 0, 0, 0.45);
      border: 1px solid rgba(255, 255, 255, 0.08);
      border-radius: 10px;
      padding: 12px 14px;
    }

    .vd-summary-box {
      border-bottom: 1px solid rgba(255, 255, 255, 0.06);
      padding-bottom: 8px;
    }

    .vd-label {
      font-size: 9.5px;
      font-weight: 800;
      color: #64748b;
      letter-spacing: 0.05em;
      text-transform: uppercase;
      display: block;
      margin-bottom: 3px;
    }

    .vd-summary-text {
      margin: 0;
      font-size: 12.5px;
      line-height: 1.45;
      color: #e2e8f0;
    }

    .vd-path-box, .vd-cli-box {
      display: flex;
      flex-direction: column;
      gap: 6px;
      background: rgba(255, 255, 255, 0.02);
      border: 1px solid rgba(255, 255, 255, 0.06);
      border-radius: 8px;
      padding: 10px 12px;
    }

    .vdp-header {
      display: flex;
      align-items: center;
      justify-content: space-between;
    }

    .vdp-title {
      display: flex;
      align-items: center;
      gap: 6px;
      font-size: 10px;
      font-weight: 800;
      color: #94a3b8;
      letter-spacing: 0.05em;
    }

    .vd-copy-icon-btn {
      width: 26px;
      height: 26px;
      display: flex;
      align-items: center;
      justify-content: center;
      background: rgba(56, 189, 248, 0.12);
      border: 1px solid rgba(56, 189, 248, 0.3);
      color: #38bdf8;
      border-radius: 6px;
      cursor: pointer;
      padding: 0;
      transition: all 0.15s ease;
      outline: none;
    }

    .vd-copy-icon-btn:hover {
      background: rgba(56, 189, 248, 0.25);
      border-color: #38bdf8;
      color: #ffffff;
      transform: translateY(-1px);
    }

    .vd-copy-icon-btn:active {
      transform: translateY(0);
    }

    .vdp-content {
      font-size: 12px;
      line-height: 1.4;
      color: #bae6fd;
      font-weight: 600;
      word-break: break-word;
    }

    .vdp-code {
      margin: 0;
      padding: 8px 10px;
      background: #020617;
      border: 1px solid rgba(52, 211, 153, 0.25);
      border-radius: 6px;
      color: #a7f3d0;
      font-family: 'JetBrains Mono', 'Fira Code', 'Courier New', monospace;
      font-size: 11.5px;
      line-height: 1.4;
      white-space: pre-wrap;
      word-break: break-all;
    }

    .vd-na-note {
      display: flex;
      align-items: center;
      gap: 8px;
      font-size: 11.5px;
      color: #94a3b8;
      padding: 8px 10px;
      background: rgba(255, 255, 255, 0.02);
      border-radius: 6px;
    }

    .na-icon {
      font-size: 13px;
      color: #38bdf8;
    }

    .dm-metrics-grid {
      display: grid;
      grid-template-columns: repeat(2, 1fr);
      gap: 10px;
    }

    .dmm-card {
      background: rgba(255, 255, 255, 0.03);
      border: 1px solid rgba(255, 255, 255, 0.07);
      border-radius: 10px;
      padding: 10px 12px;
    }

    .dmm-k {
      font-size: 9.5px;
      font-weight: 800;
      color: #64748b;
      letter-spacing: 0.04em;
      display: block;
    }

    .dmm-v {
      font-size: 15px;
      font-weight: 900;
      margin-top: 3px;
      display: block;
    }

  `]
})
export class OpenGapsWidgetComponent implements OnInit {
  private http = inject(HttpClient);

  // Selected Scope
  protected selectedDomain: string = 'Network Security';
  protected selectedTech: string = '';
  protected selectedTechLabel: string = '';
  protected selectedQuadrant: 'qw' | 'bb' | 'lh' | 'bg' | null = null; // Unselected by default so all gaps are visible; can select and unselect freely
  protected searchQuery: string = '';
  protected activeDetailRow: OpenGapControl | null = null;
  protected expandedRowId: string | null = null; // ID of currently inline-expanded row
  protected copied: boolean = false;
  protected isLoading: boolean = false;
  protected selectedVendorIndex: number = 0;
  protected copiedKey: string = '';

  public toggleRowExpand(row: OpenGapControl, event: MouseEvent): void {
    this.openDetail(row, event);
  }

  // Domain & Technology Tree Structure (dynamic from database)
  protected domainNodes: DomainNode[] = [
    {
      name: 'Network Security',
      expanded: true,
      technologies: [
        { code: 'NGFW', label: 'Next-Gen Firewall (NGFW)' },
        { code: 'IPS', label: 'IPS / IDS' },
        { code: 'WAF', label: 'Web App Firewall (WAF)' },
        { code: 'VPN', label: 'VPN' },
        { code: 'Microsegmentation', label: 'Microsegmentation' },
        { code: 'NAC', label: 'Network Access Control (NAC)' },
        { code: 'AntiMalware', label: 'Anti-Malware' },
        { code: 'SWG', label: 'Secure Web Gateway' },
        { code: 'SDWAN', label: 'SD-WAN' },
        { code: 'Wireless', label: 'Wireless Security' }
      ]
    },
    {
      name: 'Identity & Access',
      expanded: false,
      technologies: [
        { code: 'ActiveDirectory', label: 'Active Directory' },
        { code: 'IAM', label: 'Identity & Access Mgmt' }
      ]
    },
    {
      name: 'Application Security',
      expanded: false,
      technologies: [
        { code: 'AppSec', label: 'Application Security' },
        { code: 'WAF', label: 'Web App Firewall' }
      ]
    },
    {
      name: 'Endpoint Security',
      expanded: false,
      technologies: [
        { code: 'EndpointSecurity', label: 'Endpoint Protection (EDR)' }
      ]
    },
    {
      name: 'Data Security',
      expanded: false,
      technologies: [
        { code: 'DataSec', label: 'Data Security / DLP' }
      ]
    },
    {
      name: 'Email Security',
      expanded: false,
      technologies: [
        { code: 'EmailSec', label: 'Email Security Gateway' }
      ]
    },
    {
      name: 'Security Operations',
      expanded: false,
      technologies: [
        { code: 'SecMon', label: 'Security Monitoring / SIEM' },
        { code: 'VM', label: 'Vulnerability Management' }
      ]
    }
  ];

  protected backendOrgSummary: BackendOrgSummary | null = null;

  // Complete Open Gap Controls (loaded directly from database)
  protected allGaps: OpenGapControl[] = [];

  ngOnInit(): void {
    this.fetchBackendGaps();
  }

  private fetchBackendGaps(): void {
    this.isLoading = true;
    this.http.get<any>(`${BASE_URL}/executive-dashboard/open-gaps`).subscribe({
      next: (res) => {
        this.isLoading = false;
        if (res) {
          if (res.gaps && res.gaps.length > 0) {
            this.allGaps = res.gaps.map((g: any) => ({
              ...g,
              opVoice: this.cleanOpVoice(g.opVoice || ''),
              manDays: Math.round((Number(g.manDays) || 0) * 10) / 10
            }));
          }
          if (res.domain_nodes && res.domain_nodes.length > 0) {
            this.domainNodes = res.domain_nodes;
            // Default to first domain if none selected
            if (!this.selectedDomain && this.domainNodes.length > 0) {
              this.selectedDomain = this.domainNodes[0].name;
              this.domainNodes[0].expanded = true;
            }
          }
          if (res.org_summary) {
            this.backendOrgSummary = res.org_summary;
          }
        }
      },
      error: (err) => {
        this.isLoading = false;
        console.warn('[OpenGapsWidget] Could not fetch dynamic data from DB, keeping baseline fallback:', err);
      }
    });
  }

  // --- ORG LEVEL CALCULATIONS (5 Top Boxes) ---
  public get orgTotalGaps(): number {
    return this.backendOrgSummary ? this.backendOrgSummary.total_gaps : this.allGaps.length;
  }

  public get orgQwCount(): number {
    return this.backendOrgSummary ? this.backendOrgSummary.qw_count : this.allGaps.filter(g => g.quadrant === 'qw').length;
  }

  public get orgBbCount(): number {
    return this.backendOrgSummary ? this.backendOrgSummary.bb_count : this.allGaps.filter(g => g.quadrant === 'bb').length;
  }

  public get orgLhCount(): number {
    return this.backendOrgSummary ? this.backendOrgSummary.lh_count : this.allGaps.filter(g => g.quadrant === 'lh').length;
  }

  public get orgBgCount(): number {
    return this.backendOrgSummary ? this.backendOrgSummary.bg_count : this.allGaps.filter(g => g.quadrant === 'bg').length;
  }

  public get orgTotalManDays(): number {
    const total = this.backendOrgSummary ? this.backendOrgSummary.total_mandays : this.allGaps.reduce((acc, g) => acc + g.manDays, 0);
    return Math.round(total * 10) / 10;
  }

  public get orgTotalOpex(): number {
    return this.backendOrgSummary ? this.backendOrgSummary.total_opex : this.allGaps.reduce((acc, g) => acc + g.opex, 0);
  }

  public get orgTotalCapex(): number {
    return this.backendOrgSummary ? this.backendOrgSummary.total_capex : this.allGaps.reduce((acc, g) => acc + g.capex, 0);
  }

  // --- SCOPE FILTERING (Domain & Tech Tree) ---
  public selectDomain(d: DomainNode): void {
    if (this.selectedDomain === d.name && !this.selectedTech) {
      // Toggle accordion expansion
      d.expanded = !d.expanded;
    } else {
      this.selectedDomain = d.name;
      this.selectedTech = '';
      this.selectedTechLabel = '';
      d.expanded = true;
    }
  }

  public toggleDomainExpanded(d: DomainNode, event: Event): void {
    event.stopPropagation();
    d.expanded = !d.expanded;
  }

  public selectTech(d: DomainNode, t: { code: string; label: string }, event: Event): void {
    event.stopPropagation();
    this.selectedDomain = d.name;
    this.selectedTech = t.code;
    this.selectedTechLabel = t.label;
  }

  public countGapsForDomain(domainName: string): number {
    return this.allGaps.filter(g => g.domain.toLowerCase() === domainName.toLowerCase()).length;
  }

  public countGapsForTech(domainName: string, techCode: string): number {
    return this.allGaps.filter(g =>
      g.domain.toLowerCase() === domainName.toLowerCase() &&
      g.tech.toLowerCase() === techCode.toLowerCase()
    ).length;
  }

  // Scope Gaps List (before quadrant filter)
  public get scopedGaps(): OpenGapControl[] {
    return this.allGaps.filter(g => {
      if (this.selectedDomain && g.domain.toLowerCase() !== this.selectedDomain.toLowerCase()) {
        return false;
      }
      if (this.selectedTech && g.tech.toLowerCase() !== this.selectedTech.toLowerCase()) {
        return false;
      }
      return true;
    });
  }

  public get currentScopeLabel(): string {
    if (!this.selectedDomain) return 'Enterprise';
    if (!this.selectedTech) return this.selectedDomain;
    return `${this.selectedDomain} → ${this.selectedTechLabel || this.selectedTech}`;
  }

  // --- 4 QUADRANT SELECTOR METHODS (Select / Unselect) ---
  public toggleQuadrant(q: 'qw' | 'bb' | 'lh' | 'bg'): void {
    if (this.selectedQuadrant === q) {
      this.selectedQuadrant = null; // Unselect freely
    } else {
      this.selectedQuadrant = q;
    }
  }

  public getScopeCountByQuad(q: 'qw' | 'bb' | 'lh' | 'bg'): number {
    return this.scopedGaps.filter(g => g.quadrant === q).length;
  }

  public getScopeEffortByQuad(q: 'qw' | 'bb' | 'lh' | 'bg'): number {
    const total = this.scopedGaps.filter(g => g.quadrant === q).reduce((acc, g) => acc + g.manDays, 0);
    return Math.round(total * 10) / 10;
  }

  public getQuadTitle(q: string): string {
    switch (q) {
      case 'qw': return 'Quick Wins';
      case 'bb': return 'Big Bets';
      case 'lh': return 'Low-Hanging';
      default: return 'Backlog';
    }
  }

  // --- FILTERED TABLE ROWS (with S.NO, operational voice, subcat, man days, opex, capex) ---
  public get filteredTableRows(): OpenGapControl[] {
    const q = this.searchQuery.trim().toLowerCase();
    return this.scopedGaps.filter(g => {
      // 1. Quadrant filter (if selected)
      if (this.selectedQuadrant && g.quadrant !== this.selectedQuadrant) {
        return false;
      }
      // 2. Search query filter
      if (q) {
        const matches = g.id.toLowerCase().includes(q) ||
                        g.opVoice.toLowerCase().includes(q) ||
                        g.workSubCategory.toLowerCase().includes(q) ||
                        g.techLabel.toLowerCase().includes(q);
        if (!matches) return false;
      }
      return true;
    });
  }

  // --- HELPERS ---
  public formatCurrency(val: number): string {
    if (!val || val === 0) return '$0';
    return '$' + Math.round(val).toLocaleString('en-US');
  }

  public openDetail(row: OpenGapControl, event?: MouseEvent): void {
    if (event) {
      event.stopPropagation();
    }
    this.activeDetailRow = row;
    this.copied = false;
    this.selectedVendorIndex = 0;
    this.copiedKey = '';
  }

  public closeDetail(): void {
    this.activeDetailRow = null;
  }

  public copyText(text: string, key: string): void {
    if (!text) return;
    navigator.clipboard.writeText(text);
    this.copiedKey = key;
    setTimeout(() => {
      if (this.copiedKey === key) this.copiedKey = '';
    }, 2500);
  }

  protected tableCopied: boolean = false;

  public copyTableData(): void {
    const rows = this.filteredTableRows;
    if (!rows.length) return;
    const header = [
      'S.NO',
      'DOMAIN',
      'TECHNOLOGY',
      'PRIORITY FOCUS',
      'GAPS',
      'WORK SUB CATEGORY',
      'EFFORT (MAN-DAYS)',
      'OPEX',
      'CAPEX'
    ].join('\t');
    const lines = rows.map((r, i) => [
      i + 1,
      r.domain,
      r.techLabel || r.tech,
      this.getQuadTitle(r.quadrant),
      r.opVoice.replace(/[\r\n\t]+/g, ' ').trim(),
      r.workSubCategory,
      this.roundDays(r.manDays),
      r.opex,
      r.capex
    ].join('\t'));
    const tsv = [header, ...lines].join('\n');
    navigator.clipboard.writeText(tsv);
    this.tableCopied = true;
    setTimeout(() => { this.tableCopied = false; }, 2500);
  }

  public downloadTableExcel(): void {
    const rows = this.filteredTableRows;
    if (!rows.length) return;

    const data = rows.map((r, i) => ({
      'S.NO': i + 1,
      'DOMAIN': r.domain,
      'TECHNOLOGY': r.techLabel || r.tech,
      'PRIORITY FOCUS': this.getQuadTitle(r.quadrant),
      'GAPS': r.opVoice,
      'WORK SUB CATEGORY': r.workSubCategory,
      'EFFORT (MAN-DAYS)': this.roundDays(r.manDays),
      'OPEX': r.opex,
      'CAPEX': r.capex
    }));

    const worksheet = XLSX.utils.json_to_sheet(data);

    // Set auto column widths for great readability
    worksheet['!cols'] = [
      { wch: 6 },  // S.NO
      { wch: 22 }, // DOMAIN
      { wch: 28 }, // TECHNOLOGY
      { wch: 16 }, // PRIORITY FOCUS
      { wch: 65 }, // GAPS
      { wch: 26 }, // WORK SUB CATEGORY
      { wch: 20 }, // EFFORT (MAN-DAYS)
      { wch: 14 }, // OPEX
      { wch: 14 }  // CAPEX
    ];

    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, 'Open Gaps');

    const scopeName = (this.selectedDomain || 'all').toLowerCase().replace(/[\s\W]+/g, '_');
    XLSX.writeFile(workbook, `open_gaps_${scopeName}.xlsx`);
  }

  public cleanOpVoice(text: string): string {
    if (!text) return '';
    return text.replace(/^\s*Not\s+in\s+place\s*[\u2014\u2013\u2212\-\—\–\:\.]+\s*/i, '').trim();
  }

  public roundDays(days: number): number {
    return Math.round((Number(days) || 0) * 10) / 10;
  }

  public copyDetailFix(): void {
    if (!this.activeDetailRow) return;
    let txt = `${this.activeDetailRow.domain} > ${this.activeDetailRow.techLabel}\n` +
      `Gap: ${this.activeDetailRow.opVoice}\n` +
      `Work Sub-Category: ${this.activeDetailRow.workSubCategory}\n` +
      `Effort: ${this.roundDays(this.activeDetailRow.manDays)} Man-Days | Opex: ${this.formatCurrency(this.activeDetailRow.opex)} | Capex: ${this.formatCurrency(this.activeDetailRow.capex)}\n`;

    if (this.activeDetailRow.vendors && this.activeDetailRow.vendors.length > 0) {
      const curV = this.activeDetailRow.vendors[this.selectedVendorIndex];
      if (curV) {
        txt += `Vendor: ${curV.vendor}${curV.recommends === 'Yes' ? ' (Recommended)' : ''}\n`;
        if (curV.summary) txt += `Recommendation: ${curV.summary}\n`;
        if (curV.gui) txt += `GUI Path: ${curV.gui}\n`;
        if (curV.cli) txt += `CLI Command: ${curV.cli}\n`;
      }
    } else if (this.activeDetailRow.actionGuidance) {
      txt += `Action Guidance: ${this.activeDetailRow.actionGuidance}\n`;
    }

    navigator.clipboard.writeText(txt);
    this.copied = true;
    setTimeout(() => { this.copied = false; }, 3000);
  }
}
