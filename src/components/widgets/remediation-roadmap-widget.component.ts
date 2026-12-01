import { CommonModule } from '@angular/common';
import { HttpClient } from '@angular/common/http';
import { Component, OnInit, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import * as XLSX from 'xlsx';
import { BASE_URL } from '../../constants';
import { REMEDIATION_ROADMAP_ITEMS, RemediationRoadmapItem } from './remediation-roadmap-data';

export interface DomainNode {
  name: string;
  expanded: boolean;
  technologies: {
    code: string;
    label: string;
  }[];
}

export interface VendorFix {
  vendor: string;
  recommends?: string;
  gui?: string;
  guiRef?: string;
  cli?: string;
  cliRef?: string;
  summary?: string;
  video?: string;
  videoTitle?: string;
  videoUrl?: string;
  videoLabel?: string;
}

export interface RoadmapCardItem {
  id: string | number;
  sub: string;
  configCategory?: string;
  tech: string;
  techLabel: string;
  domain: string;
  severity: 'Critical' | 'High' | 'Medium' | 'Low';
  effort: 'Light' | 'Moderate' | 'Project';
  effortKey: 'light' | 'moderate' | 'project';
  manDays: number;
  skill: 'L1' | 'L2' | 'L3';
  shareOpen: number;
  gainPct: number;
  riskCut?: number;
  scoreGain?: number;
  scoreLost?: number;
  scoreGained?: number;
  ageLabel: 'Fresh' | 'Recurring' | 'Chronic';
  quadrant: 'qw' | 'bb' | 'lh' | 'bg';
  workPackage: string;
  action: string;
  gap: string;
  prereq?: string;
  compliance?: string;
  compliances?: string[];
  showAllCompliances?: boolean;
  adminRef?: string;
  admURL?: string;
  vidURL?: string;
  vidLabel?: string;
  archRef?: string;
  supports?: string;
  gui?: string;
  guiRef?: string;
  cli?: string;
  cliRef?: string;
  vendors: VendorFix[];
  selectedVendorIndex: number;
  expanded: boolean;
}

@Component({
  selector: 'app-remediation-roadmap-widget',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <section class="rm-wrapper">
      <!-- HEADER -->
      <header class="rm-header">
        <div class="rm-header-left">
          <div class="badge-row">
            <span class="pulse-indicator"></span>
            <span class="sub-badge">Remediation Desk &middot; Prioritized Work Plan</span>
          </div>
          <h1 class="widget-title">
            <span class="title-icon-wrap">
              <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                <path d="M14.7 6.3a4 4 0 0 0-5.4 5.4L3 18l3 3 6.3-6.3a4 4 0 0 0 5.4-5.4l-2.5 2.5-2.5-.7-.7-2.5z"/>
              </svg>
            </span>
            Remediation Roadmap
          </h1>
        </div>

        <div class="rm-header-right">
          <!-- Active Scope Indicator & Reset -->
          <div class="active-scope-badge" *ngIf="selectedDomain || selectedTech">
            <span class="asb-label">Scope:</span>
            <span class="asb-val">{{ selectedTech && selectedTech !== 'All' ? selectedTech : selectedDomain }}</span>
            <button type="button" class="asb-clear" (click)="clearScopeFilter()" title="Reset scope filter">&times;</button>
          </div>
        </div>
      </header>

      <!-- 2-COLUMN WORKSPACE: LEFT = Domains & Technologies side table, RIGHT = Remediation Roadmap -->
      <div class="rm-layout-grid">

      <!-- LEFT SIDE: Domains & Technologies side table -->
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
          <button
            *ngIf="selectedDomain || selectedTech"
            type="button"
            class="asb-clear-all"
            (click)="clearScopeFilter()"
            title="Reset domain/tech filter"
          >
            Reset
          </button>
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
                [class.tech-active]="selectedTech === t.code || selectedTech === t.label"
                (click)="selectTech(d, t, $event)"
              >
                <span class="tech-indicator">↳</span>
                <span class="tech-label-text">{{ t.label }}</span>
                <span class="tech-count-badge">{{ countGapsForTech(d.name, t.code, t.label) }}</span>
              </div>
            </div>
          </div>
        </div>
      </aside>

      <!-- RIGHT SIDE: MAIN CARD CONTAINER (Matching CyQ Remediation Desk view-map card) -->
      <div class="rm-card">
        <!-- CARD HEADER / TOOLBAR -->
        <div class="rm-cardhd">
          <div class="rm-sech">
            <span class="hi">
              <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                <path d="M14.7 6.3a4 4 0 0 0-5.4 5.4L3 18l3 3 6.3-6.3a4 4 0 0 0 5.4-5.4l-2.5 2.5-2.5-.7-.7-2.5z"/>
              </svg>
            </span>
            <strong class="ghead-text">
              {{ filteredItems.length }} gaps &middot;
            </strong>
            <span *ngIf="selectedDomain || (selectedTech && selectedTech !== 'All')" class="scope-tag">
              {{ selectedTech && selectedTech !== 'All' ? selectedTech : selectedDomain }}
            </span>
          </div>

          <!-- EFFORT SEGMENTED SLIDER (Matching Remediation Desk HTML slider) -->
          <div class="rm-slide">
            <button
              type="button"
              [class.on]="selectedEffort === 'all'"
              (click)="setEffortFilter('all')"
            >
              All ({{ totalEffortCount }})
            </button>
            <button
              type="button"
              class="btn-light"
              [class.on]="selectedEffort === 'light'"
              (click)="setEffortFilter('light')"
            >
              <span class="btn-dot dot-green"></span> Light ({{ lightCount }})
            </button>
            <button
              type="button"
              class="btn-mod"
              [class.on]="selectedEffort === 'moderate'"
              (click)="setEffortFilter('moderate')"
            >
              <span class="btn-dot dot-amber"></span> Moderate ({{ moderateCount }})
            </button>
            <button
              type="button"
              class="btn-proj"
              [class.on]="selectedEffort === 'project'"
              (click)="setEffortFilter('project')"
            >
              <span class="btn-dot dot-red"></span> Project ({{ projectCount }})
            </button>
          </div>

          <!-- RIGHT TOOLBAR: Search & Export -->
          <div class="rm-tools">
            <div class="search-wrap">
              <svg class="search-ico" viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2">
                <circle cx="11" cy="11" r="8"></circle>
                <line x1="21" y1="21" x2="16.65" y2="16.65"></line>
              </svg>
              <input
                type="text"
                class="search-input"
                [(ngModel)]="searchQuery"
                placeholder="Search"
              />
              <button *ngIf="searchQuery" (click)="searchQuery = ''" class="clear-search">&times;</button>
            </div>

            <div class="tool-actions">
              <button
                type="button"
                class="icon-btn"
                (click)="copyTableData()"
                [title]="isCopied ? 'Copied list!' : 'Copy roadmap list'"
              >
                <svg *ngIf="!isCopied" viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2">
                  <rect x="9" y="9" width="13" height="13" rx="2" ry="2"></rect>
                  <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"></path>
                </svg>
                <svg *ngIf="isCopied" viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="#34d399" stroke-width="2.5">
                  <polyline points="20 6 9 17 4 12"></polyline>
                </svg>
              </button>

              <button
                type="button"
                class="icon-btn"
                (click)="downloadExcel()"
                title="Download Excel roadmap"
              >
                <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2">
                  <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"></path>
                  <polyline points="7 10 12 15 17 10"></polyline>
                  <line x1="12" y1="15" x2="12" y2="3"></line>
                </svg>
              </button>
            </div>
          </div>
        </div>

        <!-- GAP LIST (Exact .glist and .g2 structure from CyQ_Remediation_v35) -->
        <div class="glist">
          <div
            class="g2"
            *ngFor="let item of pagedItems"
            [class.is-expanded]="item.expanded"
          >
            <!-- TOP ROW: Technology Badge + Config Category Badge + Severity -->
            <div class="top">
              <div class="top-tags">
                <span class="eng" *ngIf="item.techLabel">
                  <span class="hi" [innerHTML]="getTechIcon(item.tech)"></span>
                  {{ item.techLabel }}
                </span>
                <span class="eng eng-sub" *ngIf="item.configCategory || item.sub">
                  {{ item.configCategory || item.sub }}
                </span>
              </div>
              <span class="sev" [style.color]="getSevColor(item.severity)">
                {{ item.severity }}
              </span>
            </div>

            <!-- HEADING: Action / Gap text -->
            <div class="head">
              {{ item.action || item.gap }}
            </div>

            <!-- CHIPS ROW -->
            <div class="chips">
              <!-- Effort Badge -->
              <span class="pbadge" [style.background]="getEffortBg(item.effortKey)">
                {{ getEffortIcon(item.effortKey) }} {{ item.effort }}
              </span>

              <!-- Risk Cleared Pill -->
              <span
                class="pill"
                [style.background]="getSevColor(item.severity) + '1a'"
                [style.color]="getSevColor(item.severity)"
                title="Risk cut %"
              >
                Risk Cut: {{ item.riskCut != null ? item.riskCut : item.shareOpen }}%
              </span>

              <!-- Score Gain Pill -->
              <span class="pill pill-score" title="Score gained %">
                Score Gain: +{{ item.scoreGain != null ? item.scoreGain : item.gainPct }}%
              </span>

              <!-- Score Lost Pill (if available from db) -->
              <span *ngIf="item.scoreLost != null && item.scoreLost > 0" class="pill pill-score-lost" title="Score lost">
                Lost: {{ item.scoreLost }}
              </span>

              <!-- Skill Tier -->
              <span
                class="skill-pill"
                [style.color]="getSevColor(item.severity)"
                [style.border-color]="getSevColor(item.severity) + '33'"
                [style.background]="getSevColor(item.severity) + '1a'"
              >
                {{ item.skill }}
              </span>

              <!-- Work Subcategory -->
              <span class="pill pill-work">
                {{ item.workPackage }}
              </span>
            </div>

            <!-- HOW TO FIX BUTTON -->
            <button
              type="button"
              class="fixbtn"
              [class.open]="item.expanded"
              (click)="toggleExpand(item)"
            >
              🛠 How to fix
              <span class="arrow">{{ item.expanded ? '▲' : '▾' }}</span>
            </button>

            <!-- EXPANDED FIX PANEL (.fixpanel from CyQ_Remediation_v35) -->
            <div class="fixpanel" *ngIf="item.expanded">
              <!-- Vendor Selector Tabs (If vendor implementations exist) -->
              <div class="vendor-nav-wrap" *ngIf="item.vendors && item.vendors.length > 0">
                <span class="vt-title">Select Vendor Guidance:</span>
                <div class="vt-tabs">
                  <button
                    type="button"
                    *ngFor="let v of item.vendors; let vi = index"
                    class="vtab-btn"
                    [class.active]="item.selectedVendorIndex === vi"
                    (click)="item.selectedVendorIndex = vi"
                  >
                    {{ v.vendor }}
                  </button>
                </div>
              </div>

              <!-- WHAT TO DO SECTION -->
              <div class="fxh">
                <span>What to do</span>
              </div>

              <div class="fxtxt main-txt">
                {{ getCurSummary(item) }}
              </div>

              <!-- GUI PATH -->
              <div class="fxgui-wrap">
                <div class="fxh sub-h">
                  <span>🖥 GUI Path</span>
                  <button
                    type="button"
                    class="copybtn fxcopy"
                    (click)="copySection(getCurGui(item), 'gui-' + item.id)"
                    title="Copy GUI path"
                  >
                    <svg viewBox="0 0 24 24" width="12" height="12" fill="none" stroke="currentColor" stroke-width="2">
                      <rect x="9" y="9" width="13" height="13" rx="2" ry="2"></rect>
                      <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"></path>
                    </svg>
                    <span *ngIf="copiedId === 'gui-' + item.id" class="c-check">✓</span>
                  </button>
                </div>
                <div class="fxgui-box">
                  <span class="gui-lead-icon">🧭</span>
                  <span class="gui-path">{{ getCurGui(item) }}</span>
                </div>
                <div class="fxref-source" *ngIf="getCurGuiRef(item)">
                  <span class="source-lbl">Source:</span> {{ getCurGuiRef(item) }}
                </div>
              </div>

              <!-- CLI COMMAND -->
              <div class="fxcmd-wrap">
                <div class="fxh sub-h">
                  <span>⌨ CLI Command</span>
                </div>
                <div class="fxcmd">
                  <button
                    type="button"
                    class="copybtn"
                    (click)="copySection(getCurCli(item), 'cli-' + item.id)"
                    [title]="copiedId === 'cli-' + item.id ? 'Copied command!' : 'Copy command'"
                  >
                    <span *ngIf="copiedId === 'cli-' + item.id" class="copy-done">✓ Copied</span>
                    <svg *ngIf="copiedId !== 'cli-' + item.id" viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="2">
                      <rect x="9" y="9" width="13" height="13" rx="2" ry="2"></rect>
                      <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"></path>
                    </svg>
                  </button>
                  <pre><code>{{ getCurCli(item) }}</code></pre>
                </div>
                <div class="fxref-source" *ngIf="getCurCliRef(item)">
                  <span class="source-lbl">Source:</span> {{ getCurCliRef(item) }}
                </div>
              </div>

              <!-- WHY IT MATTERS -->
              <div class="fxh">
                <span>Why it matters</span>
              </div>
              <div class="fxtxt">
                Closing this clears <strong class="text-white">{{ item.shareOpen }}%</strong> of your open risk and adds
                <strong class="text-green">+{{ item.gainPct }}%</strong> to your audit score &middot;
                <strong [style.color]="getSevColor(item.severity)">{{ item.severity }}</strong> on {{ item.techLabel }}.
              </div>

              <!-- COMPLIANCE MAPPING -->
              <div class="fxcomp-wrap" *ngIf="item.compliances && item.compliances.length > 0">
                <span class="comp-label">Maps to:</span>
                <div class="comp-chips">
                  <span
                    *ngFor="let c of (item.showAllCompliances ? item.compliances : (item.compliances | slice:0:3))"
                    class="comp-chip"
                    [title]="c"
                  >
                    {{ c }}
                  </span>
                  <button
                    type="button"
                    class="comp-more-btn"
                    *ngIf="item.compliances.length > 3"
                    (click)="toggleCompliances(item, $event)"
                    [title]="item.showAllCompliances ? 'Show fewer compliances' : 'Show all ' + item.compliances.length + ' compliance mappings'"
                  >
                    {{ item.showAllCompliances ? '‹ Show less' : '...' }}
                  </button>
                </div>
              </div>

              <!-- FURTHER REFERENCES -->
              <div class="fxh" *ngIf="getCurVideos(item).length > 0 || (item.archRef && item.archRef !== '—')">
                <span>Further References</span>
              </div>
              <div class="reflinks" *ngIf="getCurVideos(item).length > 0 || (item.archRef && item.archRef !== '—')">
                <a
                  *ngFor="let vid of getCurVideos(item)"
                  class="reflink vid"
                  [href]="vid.url"
                  target="_blank"
                  rel="noopener noreferrer"
                  (click)="openTrainingVideo(vid, item, $event)"
                  title="Open video tutorial"
                >
                  ▶ {{ vid.label }} ↗
                </a>
                <span *ngIf="item.archRef && item.archRef !== '—'" class="reflink arch">
                  🏛 {{ item.archRef }}
                </span>
              </div>

              <!-- RAISE A TICKET -->
              <div class="fxh" style="margin-top: 14px;">
                <span>Raise a ticket</span>
              </div>
              <div class="acts">
                <button type="button" class="act tac" (click)="triggerAction('TAC', item)">
                  🛠 Vendor TAC ↗
                </button>
                <button type="button" class="act cyq" (click)="triggerAction('CYQ_TAC', item)">
                  📝 CyQ TAC &middot; content issue
                </button>
                <button type="button" class="act chg" (click)="triggerAction('ITSM', item)">
                  ✅ Change request &middot; your ITSM
                </button>
              </div>

              <!-- Interactive Feedback Toast -->
              <div class="action-feedback" *ngIf="activeActionFeedback === item.id">
                {{ actionFeedbackMsg }}
              </div>
            </div>
          </div>

          <!-- Empty State -->
          <div class="muted-empty" *ngIf="filteredItems.length === 0">
            No remediation gaps matching current filters.
          </div>
        </div>

        <!-- PAGINATION BAR (Max 10 per page) -->
        <div class="rm-pagination" *ngIf="filteredItems.length > 0">
          <div class="pag-info">
            Showing <strong>{{ pageStartIndex + 1 }}</strong> &ndash;
            <strong>{{ pageEndIndex }}</strong> of
            <strong>{{ filteredItems.length }}</strong> remediation gaps
          </div>

          <div class="pag-controls" *ngIf="totalPages > 1">
            <button
              type="button"
              class="pag-btn"
              [disabled]="currentPage === 1"
              (click)="goToPage(currentPage - 1)"
              title="Previous Page"
            >
              ‹
            </button>

            <div class="pag-pages">
              <button
                type="button"
                *ngFor="let p of visiblePageNumbers"
                class="pag-num"
                [class.active]="p === currentPage"
                (click)="goToPage(p)"
              >
                {{ p }}
              </button>
            </div>

            <button
              type="button"
              class="pag-btn"
              [disabled]="currentPage === totalPages"
              (click)="goToPage(currentPage + 1)"
              title="Next Page"
            >
              ›
            </button>
          </div>
        </div>
      </div><!-- close rm-card -->

      </div><!-- close rm-layout-grid -->
    </section>
  `,
  styles: [`
    :host {
      display: block;
      font-family: 'Manrope', -apple-system, BlinkMacSystemFont, sans-serif;
      color: #f1f5f9;
    }

    .rm-wrapper {
      max-width: 1440px;
      margin: 0 auto;
      display: flex;
      flex-direction: column;
      gap: 16px;
    }

    .rm-layout-grid {
      display: grid;
      grid-template-columns: 280px minmax(0, 1fr);
      gap: 20px;
      align-items: start;
    }

    @media (max-width: 1024px) {
      .rm-layout-grid {
        grid-template-columns: 1fr;
      }
    }

    /* HEADER */
    .rm-header {
      display: flex;
      justify-content: space-between;
      align-items: flex-start;
      gap: 16px;
      flex-wrap: wrap;
    }

    .badge-row {
      display: inline-flex;
      align-items: center;
      gap: 7px;
      padding: 4px 10px;
      background: rgba(0, 112, 185, 0.15);
      border: 1px solid rgba(0, 112, 185, 0.35);
      border-radius: 999px;
      margin-bottom: 6px;
    }

    .pulse-indicator {
      width: 7px;
      height: 7px;
      border-radius: 50%;
      background: #38bdf8;
      box-shadow: 0 0 8px #38bdf8;
    }

    .sub-badge {
      font-size: 11px;
      font-weight: 800;
      text-transform: uppercase;
      letter-spacing: 0.06em;
      color: #38bdf8;
    }

    .widget-title {
      margin: 0;
      font-size: 24px;
      font-weight: 800;
      color: #ffffff;
      display: flex;
      align-items: center;
      gap: 10px;
      letter-spacing: -0.02em;
    }

    .title-icon-wrap {
      display: inline-flex;
      color: #38bdf8;
    }

    /* MAIN CARD CONTAINER */
    .rm-card {
      background: #050505;
      border: 1px solid rgba(255, 255, 255, 0.08);
      border-radius: 20px;
      box-shadow: inset 0 0 0 1px rgba(255, 255, 255, 0.04), 0 20px 48px rgba(0, 0, 0, 0.4);
      padding: 20px 24px;
    }

    /* CARD HEADER & FILTER TOOLBAR */
    .rm-cardhd {
      display: flex;
      justify-content: space-between;
      align-items: center;
      gap: 16px;
      flex-wrap: wrap;
      margin-bottom: 18px;
      border-bottom: 1px solid rgba(255, 255, 255, 0.06);
      padding-bottom: 16px;
    }

    .rm-sech {
      display: inline-flex;
      align-items: center;
      gap: 8px;
      font-size: 14px;
      color: #f1f5f9;
    }

    .rm-sech .hi {
      display: inline-flex;
      color: #38bdf8;
    }

    .ghead-text {
      font-weight: 800;
      font-size: 14.5px;
    }

    .scope-tag {
      font-size: 11px;
      font-weight: 700;
      background: rgba(56, 189, 248, 0.12);
      border: 1px solid rgba(56, 189, 248, 0.28);
      color: #38bdf8;
      padding: 2px 8px;
      border-radius: 6px;
    }

    /* EFFORT SEGMENTED SLIDER (.slide from CyQ_Remediation_v35) */
    .rm-slide {
      display: inline-flex;
      background: rgba(255, 255, 255, 0.05);
      border: 1px solid rgba(255, 255, 255, 0.1);
      border-radius: 999px;
      padding: 3px;
      gap: 3px;
    }

    .rm-slide button {
      background: transparent;
      border: none;
      color: #94a3b8;
      font-family: inherit;
      font-size: 11.5px;
      font-weight: 700;
      padding: 6px 14px;
      border-radius: 999px;
      cursor: pointer;
      display: inline-flex;
      align-items: center;
      gap: 6px;
      transition: all 0.2s ease;
    }

    .rm-slide button:hover {
      color: #ffffff;
      background: rgba(255, 255, 255, 0.04);
    }

    .rm-slide button.on {
      background: #0070B9;
      color: #ffffff;
      box-shadow: 0 2px 8px rgba(0, 112, 185, 0.4);
    }

    .btn-dot {
      width: 7px;
      height: 7px;
      border-radius: 50%;
    }

    .dot-green { background: #10b981; }
    .dot-amber { background: #f59e0b; }
    .dot-red   { background: #ef4444; }

    /* RIGHT TOOLS: SEARCH & ACTION ICONS */
    .rm-tools {
      display: flex;
      align-items: center;
      gap: 10px;
    }

    .search-wrap {
      position: relative;
      width: 220px;
    }

    .search-ico {
      position: absolute;
      left: 10px;
      top: 50%;
      transform: translateY(-50%);
      color: #64748b;
      pointer-events: none;
    }

    .search-input {
      width: 100%;
      background: #08111d;
      border: 1px solid rgba(255, 255, 255, 0.12);
      border-radius: 10px;
      padding: 7px 28px 7px 30px;
      color: #ffffff;
      font-size: 12px;
      outline: none;
      transition: border-color 0.2s;
    }

    .search-input:focus {
      border-color: #38bdf8;
    }

    .clear-search {
      position: absolute;
      right: 8px;
      top: 50%;
      transform: translateY(-50%);
      background: none;
      border: none;
      color: #94a3b8;
      font-size: 15px;
      cursor: pointer;
    }

    .tool-actions {
      display: flex;
      gap: 6px;
    }

    .icon-btn {
      width: 32px;
      height: 32px;
      background: rgba(255, 255, 255, 0.05);
      border: 1px solid rgba(255, 255, 255, 0.1);
      border-radius: 8px;
      color: #cbd5e1;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      cursor: pointer;
      transition: all 0.2s ease;
    }

    .icon-btn:hover {
      background: rgba(255, 255, 255, 0.1);
      color: #ffffff;
      border-color: rgba(255, 255, 255, 0.2);
    }

    /* GAP LIST CONTAINER (.glist) */
    .glist {
      display: flex;
      flex-direction: column;
    }

    /* GAP CARD (.g2 from CyQ_Remediation_v35) */
    .g2 {
      padding: 18px 8px;
      border-bottom: 1px solid rgba(255, 255, 255, 0.06);
      transition: background 0.15s ease;
    }

    .g2:last-child {
      border-bottom: none;
    }

    .g2:hover {
      background: rgba(56, 189, 248, 0.02);
    }

    .g2 .top {
      display: flex;
      justify-content: space-between;
      align-items: flex-start;
      gap: 10px;
    }

    .g2 .top-tags {
      display: flex;
      align-items: center;
      gap: 7px;
      flex-wrap: wrap;
    }

    .g2 .eng {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      font-size: 11.5px;
      font-weight: 700;
      color: #cbd5e1;
      background: rgba(255, 255, 255, 0.05);
      border: 1px solid rgba(255, 255, 255, 0.08);
      border-radius: 7px;
      padding: 3px 10px;
    }

    .g2 .eng.eng-sub {
      color: #94a3b8;
      background: rgba(255, 255, 255, 0.03);
      border-color: rgba(255, 255, 255, 0.06);
    }

    .g2 .eng .hi {
      display: inline-flex;
      align-items: center;
      color: #38bdf8;
    }

    .g2 .sev {
      font-size: 12px;
      font-weight: 800;
      text-transform: uppercase;
      letter-spacing: 0.05em;
    }

    .g2 .head {
      font-size: 13.5px;
      font-weight: 600;
      color: #ffffff;
      margin: 8px 0 0;
      line-height: 1.45;
    }

    /* CHIPS ROW (.chips from CyQ_Remediation_v35) */
    .g2 .chips {
      display: flex;
      flex-wrap: wrap;
      gap: 7px;
      margin-top: 10px;
      align-items: center;
    }

    .pill {
      font-size: 11px;
      font-weight: 700;
      padding: 3px 9px;
      border-radius: 999px;
      background: rgba(255, 255, 255, 0.05);
      color: #cbd5e1;
      border: 1px solid rgba(255, 255, 255, 0.06);
    }

    .pill-score {
      background: rgba(16, 185, 129, 0.12);
      color: #34d399;
      border-color: rgba(16, 185, 129, 0.25);
    }

    .pill-work {
      background: #08111d;
      color: #94a3b8;
    }

    .pbadge {
      font-size: 10.5px;
      font-weight: 800;
      padding: 3px 9px;
      border-radius: 6px;
      color: #ffffff;
      display: inline-flex;
      align-items: center;
      gap: 4px;
    }

    .skill-pill {
      font-size: 10px;
      font-weight: 800;
      border-radius: 6px;
      padding: 2px 7px;
      border: 1px solid;
    }

    /* HOW TO FIX BUTTON (.fixbtn) */
    .fixbtn {
      font-family: inherit;
      font-size: 11.5px;
      font-weight: 700;
      color: #38bdf8;
      background: rgba(0, 112, 185, 0.12);
      border: 1px solid rgba(0, 112, 185, 0.35);
      border-radius: 8px;
      padding: 6px 12px;
      cursor: pointer;
      margin-top: 12px;
      display: inline-flex;
      align-items: center;
      gap: 6px;
      transition: all 0.2s ease;
    }

    .fixbtn:hover, .fixbtn.open {
      background: rgba(0, 112, 185, 0.25);
      border-color: #38bdf8;
      color: #ffffff;
    }

    .arrow {
      font-size: 10px;
    }

    /* EXPANDED FIX PANEL (.fixpanel) */
    .fixpanel {
      margin-top: 14px;
      border: 1.5px solid rgba(56, 189, 248, 0.25);
      border-radius: 14px;
      background: #08111d;
      padding: 18px 20px;
      animation: fadeIn 0.2s ease-out;
    }

    @keyframes fadeIn {
      from { opacity: 0; transform: translateY(-4px); }
      to { opacity: 1; transform: translateY(0); }
    }

    /* VENDOR TABS */
    .vendor-nav-wrap {
      display: flex;
      align-items: center;
      gap: 12px;
      margin-bottom: 14px;
      padding-bottom: 12px;
      border-bottom: 1px solid rgba(255, 255, 255, 0.08);
      flex-wrap: wrap;
    }

    .vt-title {
      font-size: 11px;
      font-weight: 800;
      text-transform: uppercase;
      color: #64748b;
      letter-spacing: 0.05em;
    }

    .vt-tabs {
      display: flex;
      gap: 6px;
      flex-wrap: wrap;
    }

    .vtab-btn {
      font-family: inherit;
      font-size: 11px;
      font-weight: 700;
      padding: 4px 10px;
      border-radius: 6px;
      background: rgba(255, 255, 255, 0.05);
      border: 1px solid rgba(255, 255, 255, 0.1);
      color: #cbd5e1;
      cursor: pointer;
      transition: all 0.15s ease;
    }

    .vtab-btn.active {
      background: #0070B9;
      color: #ffffff;
      border-color: #38bdf8;
    }

    /* SECTION HEADERS (.fxh) */
    .fxh {
      font-size: 10.5px;
      font-weight: 800;
      text-transform: uppercase;
      letter-spacing: 0.06em;
      color: #64748b;
      margin: 14px 0 6px;
      display: flex;
      align-items: center;
      gap: 8px;
    }

    .fxh:first-child {
      margin-top: 0;
    }

    .fxh.sub-h {
      color: #38bdf8;
      margin-top: 10px;
    }

    .copybtn.fxcopy {
      background: rgba(255, 255, 255, 0.06);
      border: 1px solid rgba(255, 255, 255, 0.1);
      color: #94a3b8;
      border-radius: 4px;
      padding: 2px 6px;
      cursor: pointer;
      display: inline-flex;
      align-items: center;
      gap: 4px;
      font-size: 10px;
    }

    .copybtn.fxcopy:hover {
      background: rgba(255, 255, 255, 0.15);
      color: #ffffff;
    }

    .c-check {
      color: #34d399;
      font-weight: 900;
    }

    .fxtxt {
      font-size: 12.5px;
      color: #cbd5e1;
      line-height: 1.5;
    }

    .fxtxt.main-txt {
      font-weight: 500;
      color: #f1f5f9;
    }

    /* COMPLIANCE MAPPING */
    .fxcomp-wrap {
      display: flex;
      align-items: flex-start;
      gap: 8px;
      margin-top: 8px;
      flex-wrap: wrap;
    }

    .comp-label {
      font-size: 11px;
      font-weight: 700;
      color: #94a3b8;
      padding-top: 2px;
      white-space: nowrap;
    }

    .comp-chips {
      display: flex;
      flex-wrap: wrap;
      gap: 6px;
      align-items: center;
      flex: 1;
    }

    .comp-chip {
      background: rgba(56, 189, 248, 0.08);
      color: #7dd3fc;
      border: 1px solid rgba(56, 189, 248, 0.22);
      padding: 2px 8px;
      border-radius: 6px;
      font-size: 11px;
      font-weight: 600;
      line-height: 1.4;
      display: inline-flex;
      align-items: center;
      transition: all 0.15s ease;
    }

    .comp-chip:hover {
      background: rgba(56, 189, 248, 0.16);
      border-color: rgba(56, 189, 248, 0.45);
      color: #38bdf8;
    }

    .comp-more-btn {
      background: rgba(255, 255, 255, 0.06);
      color: #cbd5e1;
      border: 1px solid rgba(255, 255, 255, 0.15);
      border-radius: 6px;
      padding: 1px 7px;
      font-size: 11px;
      font-weight: 700;
      cursor: pointer;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      line-height: 1.4;
      transition: all 0.15s ease;
    }

    .comp-more-btn:hover {
      background: rgba(56, 189, 248, 0.2);
      color: #38bdf8;
      border-color: #38bdf8;
    }

    /* GUI NAVIGATION BOX */
    .fxgui-wrap {
      margin-top: 10px;
    }

    .fxgui-box {
      display: flex;
      align-items: center;
      gap: 8px;
      background: rgba(0, 112, 185, 0.1);
      border: 1px solid rgba(0, 112, 185, 0.3);
      border-radius: 8px;
      padding: 10px 14px;
      font-size: 12px;
      color: #e2e8f0;
    }

    .gui-lead-icon {
      font-size: 14px;
    }

    .gui-path {
      font-family: monospace;
      font-weight: 700;
      color: #93c5fd;
    }

    .fxref-source {
      margin-top: 6px;
      font-size: 11.5px;
      color: #94a3b8;
      line-height: 1.4;
      word-break: break-word;
      display: flex;
      align-items: flex-start;
      gap: 5px;
    }

    .source-lbl {
      font-weight: 700;
      color: #38bdf8;
      white-space: nowrap;
    }

    /* CLI CONFIGURATION BOX (.fxcmd from CyQ_Remediation_v35) */
    .fxcmd-wrap {
      margin-top: 12px;
    }

    .fxcmd {
      position: relative;
      font-family: Consolas, 'Fira Code', Menlo, monospace;
      font-size: 12px;
      background: #020617;
      border: 1px solid rgba(255, 255, 255, 0.1);
      color: #38bdf8;
      border-radius: 9px;
      padding: 12px 14px;
      line-height: 1.5;
      overflow-x: auto;
    }

    .fxcmd pre {
      margin: 0;
      white-space: pre-wrap;
    }

    .fxcmd .copybtn {
      position: absolute;
      top: 8px;
      right: 8px;
      background: rgba(255, 255, 255, 0.08);
      border: 1px solid rgba(255, 255, 255, 0.15);
      color: #cbd5e1;
      padding: 4px 8px;
      border-radius: 6px;
      cursor: pointer;
      display: inline-flex;
      align-items: center;
      gap: 4px;
      font-size: 11px;
    }

    .fxcmd .copybtn:hover {
      background: rgba(255, 255, 255, 0.18);
      color: #ffffff;
    }

    .copy-done {
      color: #34d399;
      font-weight: 800;
    }

    .fxnote {
      font-size: 11.5px;
      color: #f87171;
      background: rgba(239, 68, 68, 0.1);
      border: 1px solid rgba(239, 68, 68, 0.25);
      padding: 8px 12px;
      border-radius: 8px;
      margin-top: 10px;
    }

    .comp-tag {
      background: rgba(255, 255, 255, 0.06);
      padding: 2px 6px;
      border-radius: 4px;
      font-family: monospace;
      color: #93c5fd;
    }

    /* REFLINKS (.reflinks from CyQ_Remediation_v35) */
    .reflinks {
      display: flex;
      flex-wrap: wrap;
      gap: 8px;
      margin-top: 8px;
    }

    .reflink {
      font-size: 11px;
      font-weight: 700;
      border-radius: 8px;
      padding: 5px 12px;
      display: inline-flex;
      align-items: center;
      gap: 6px;
      text-decoration: none;
      border: 1px solid rgba(0, 112, 185, 0.4);
      background: rgba(0, 112, 185, 0.15);
      color: #7dd3fc;
      cursor: pointer;
      transition: all 0.15s ease;
    }

    .reflink:hover {
      background: rgba(0, 112, 185, 0.3);
      color: #ffffff;
    }

    .reflink.vid {
      background: rgba(239, 68, 68, 0.12);
      border-color: rgba(239, 68, 68, 0.3);
      color: #fca5a5;
    }

    .reflink.vid:hover {
      background: rgba(239, 68, 68, 0.25);
      color: #ffffff;
    }

    .reflink.arch {
      background: rgba(148, 163, 184, 0.1);
      border-color: rgba(148, 163, 184, 0.25);
      color: #cbd5e1;
      cursor: default;
    }

    .reflink.uc {
      background: rgba(255, 255, 255, 0.04);
      border-color: rgba(255, 255, 255, 0.1);
      color: #64748b;
      cursor: default;
    }

    /* RAISE A TICKET ACTIONS (.acts from CyQ_Remediation_v35) */
    .acts {
      display: flex;
      gap: 8px;
      margin-top: 10px;
      flex-wrap: wrap;
    }

    .act {
      font-family: inherit;
      font-size: 11px;
      font-weight: 700;
      border-radius: 8px;
      padding: 6px 12px;
      display: inline-flex;
      align-items: center;
      gap: 6px;
      border: 1px solid;
      cursor: pointer;
      transition: all 0.15s ease;
    }

    .act.tac {
      background: rgba(0, 112, 185, 0.15);
      border-color: rgba(0, 112, 185, 0.4);
      color: #7dd3fc;
    }

    .act.cyq {
      background: rgba(168, 85, 247, 0.15);
      border-color: rgba(168, 85, 247, 0.4);
      color: #d8b4fe;
    }

    .act.chg {
      background: rgba(16, 185, 129, 0.15);
      border-color: rgba(16, 185, 129, 0.4);
      color: #6ee7b7;
    }

    .act.cr {
      background: rgba(245, 158, 11, 0.15);
      border-color: rgba(245, 158, 11, 0.4);
      color: #fde68a;
    }

    .act.dev {
      background: rgba(239, 68, 68, 0.15);
      border-color: rgba(239, 68, 68, 0.4);
      color: #fca5a5;
    }

    .act:hover {
      filter: brightness(1.2);
      transform: translateY(-1px);
    }

    .action-feedback {
      margin-top: 10px;
      padding: 6px 12px;
      background: rgba(16, 185, 129, 0.15);
      border: 1px solid rgba(16, 185, 129, 0.35);
      border-radius: 6px;
      color: #34d399;
      font-size: 11.5px;
      font-weight: 700;
      animation: fadeIn 0.2s ease-out;
    }

    .muted-empty {
      padding: 32px 16px;
      text-align: center;
      color: #64748b;
      font-size: 13px;
    }

    .text-green { color: #34d399 !important; }
    .text-white { color: #ffffff !important; }

    /* PAGINATION BAR */
    .rm-pagination {
      display: flex;
      justify-content: space-between;
      align-items: center;
      gap: 16px;
      margin-top: 20px;
      padding-top: 16px;
      border-top: 1px solid rgba(255, 255, 255, 0.08);
      flex-wrap: wrap;
    }

    .pag-info {
      font-size: 12px;
      color: #94a3b8;
    }

    .pag-info strong {
      color: #f1f5f9;
    }

    .pag-controls {
      display: inline-flex;
      align-items: center;
      gap: 4px;
    }

    .pag-btn, .pag-num {
      font-family: inherit;
      min-width: 32px;
      height: 32px;
      padding: 0 8px;
      background: rgba(255, 255, 255, 0.05);
      border: 1px solid rgba(255, 255, 255, 0.1);
      border-radius: 8px;
      color: #cbd5e1;
      font-size: 12px;
      font-weight: 700;
      cursor: pointer;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      transition: all 0.15s ease;
    }

    .pag-btn:hover:not(:disabled), .pag-num:hover {
      background: rgba(255, 255, 255, 0.12);
      color: #ffffff;
      border-color: rgba(255, 255, 255, 0.2);
    }

    .pag-btn:disabled {
      opacity: 0.35;
      cursor: not-allowed;
    }

    .pag-num.active {
      background: #0070B9;
      color: #ffffff;
      border-color: #38bdf8;
      box-shadow: 0 0 10px rgba(0, 112, 185, 0.5);
    }

    .pag-pages {
      display: inline-flex;
      gap: 4px;
    }

    @media (max-width: 900px) {
      .rm-cardhd {
        flex-direction: column;
        align-items: stretch;
      }
      .rm-slide {
        overflow-x: auto;
      }
      .search-wrap {
        width: 100%;
      }
      .rm-pagination {
        flex-direction: column;
        align-items: center;
        gap: 12px;
      }
    }

    /* RIGHT PANEL: Domains Tree (Cyber Blue Theme) */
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

    .asb-clear-all {
      background: rgba(239, 68, 68, 0.2);
      border: 1px solid rgba(239, 68, 68, 0.4);
      color: #fca5a5;
      font-size: 11px;
      font-weight: 700;
      padding: 2px 8px;
      border-radius: 6px;
      cursor: pointer;
      transition: all 0.15s ease;
    }

    .asb-clear-all:hover {
      background: rgba(239, 68, 68, 0.35);
      color: #ffffff;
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

    .active-scope-badge {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      padding: 4px 10px;
      background: rgba(56, 189, 248, 0.12);
      border: 1px solid rgba(56, 189, 248, 0.3);
      border-radius: 999px;
      font-size: 12px;
    }

    .asb-label {
      color: #94a3b8;
      font-weight: 600;
    }

    .asb-val {
      color: #38bdf8;
      font-weight: 800;
    }

    .asb-clear {
      background: transparent;
      border: none;
      color: #94a3b8;
      font-size: 15px;
      cursor: pointer;
      padding: 0 2px;
      display: flex;
      align-items: center;
      line-height: 1;
    }

    .asb-clear:hover {
      color: #f87171;
    }

    .pill-score-lost {
      background: rgba(248, 113, 113, 0.15);
      color: #f87171;
      border: 1px solid rgba(248, 113, 113, 0.3);
    }
  `]
})
export class RemediationRoadmapWidgetComponent implements OnInit {
  private http = inject(HttpClient);

  protected selectedDomain: string = '';
  protected selectedTech: string = '';
  protected selectedEffort: 'all' | 'light' | 'moderate' | 'project' = 'all';
  protected isCopied: boolean = false;
  private _searchQuery: string = '';
  protected get searchQuery(): string {
    return this._searchQuery;
  }
  protected set searchQuery(val: string) {
    this._searchQuery = val;
    this.currentPage = 1;
  }
  protected copiedId: string = '';
  protected activeActionFeedback: string | number | null = null;
  protected actionFeedbackMsg: string = '';

  protected readonly pageSize: number = 10;
  protected currentPage: number = 1;

  protected items: RoadmapCardItem[] = [];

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

  ngOnInit(): void {
    this.loadBaselineData();
    this.fetchDynamicGaps();
  }

  public selectDomain(d: DomainNode): void {
    if (this.selectedDomain === d.name && (!this.selectedTech || this.selectedTech === 'All')) {
      this.selectedDomain = '';
      this.selectedTech = '';
    } else {
      this.selectedDomain = d.name;
      this.selectedTech = '';
      d.expanded = true;
    }
    this.currentPage = 1;
  }

  public toggleDomainExpanded(d: DomainNode, event: Event): void {
    event.stopPropagation();
    d.expanded = !d.expanded;
  }

  public selectTech(d: DomainNode, t: { code: string; label: string }, event: Event): void {
    event.stopPropagation();
    this.selectedDomain = d.name;
    this.selectedTech = t.code;
    this.currentPage = 1;
  }

  public countGapsForDomain(domainName: string): number {
    return this.items.filter(g => g.domain.toLowerCase() === domainName.toLowerCase()).length;
  }

  public countGapsForTech(domainName: string, techCode: string, techLabel?: string): number {
    return this.items.filter(g => {
      const matchDomain = g.domain.toLowerCase() === domainName.toLowerCase();
      if (!matchDomain) return false;
      const tCode = techCode.toLowerCase();
      const tLab = (techLabel || '').toLowerCase();
      return (
        g.tech.toLowerCase() === tCode ||
        g.techLabel.toLowerCase() === tCode ||
        (tLab && g.techLabel.toLowerCase() === tLab)
      );
    }).length;
  }

  public clearScopeFilter(): void {
    this.selectedDomain = '';
    this.selectedTech = '';
    this.currentPage = 1;
  }

  protected onScopeChanged(scope: { domain: string; tech: string; label: string }): void {
    this.selectedDomain = scope.domain;
    this.selectedTech = scope.tech;
    this.currentPage = 1;
  }

  protected setEffortFilter(eff: 'all' | 'light' | 'moderate' | 'project'): void {
    this.selectedEffort = eff;
    this.currentPage = 1;
  }

  protected toggleExpand(item: RoadmapCardItem): void {
    item.expanded = !item.expanded;
  }

  protected toggleCompliances(item: RoadmapCardItem, event?: MouseEvent): void {
    if (event) {
      event.stopPropagation();
    }
    item.showAllCompliances = !item.showAllCompliances;
  }

  // --- PAGINATION HELPERS ---
  protected get totalPages(): number {
    return Math.max(1, Math.ceil(this.filteredItems.length / this.pageSize));
  }

  protected get pageStartIndex(): number {
    return (this.currentPage - 1) * this.pageSize;
  }

  protected get pageEndIndex(): number {
    return Math.min(this.currentPage * this.pageSize, this.filteredItems.length);
  }

  protected get pagedItems(): RoadmapCardItem[] {
    return this.filteredItems.slice(this.pageStartIndex, this.pageEndIndex);
  }

  protected get visiblePageNumbers(): number[] {
    const total = this.totalPages;
    const cur = this.currentPage;
    const maxVisible = 5;
    let start = Math.max(1, cur - Math.floor(maxVisible / 2));
    let end = Math.min(total, start + maxVisible - 1);
    if (end - start + 1 < maxVisible) {
      start = Math.max(1, end - maxVisible + 1);
    }
    const pages: number[] = [];
    for (let i = start; i <= end; i++) {
      pages.push(i);
    }
    return pages;
  }

  protected goToPage(page: number): void {
    if (page >= 1 && page <= this.totalPages) {
      this.currentPage = page;
    }
  }

  // --- CLI, GUI & SUMMARY HELPERS ---
  protected getCurGui(item: RoadmapCardItem): string {
    if (item.vendors && item.vendors.length > 0) {
      const v = item.vendors[item.selectedVendorIndex] || item.vendors[0];
      if (v && v.gui && v.gui !== 'NA' && v.gui.trim().length > 0) return v.gui;
    }
    if (item.gui && item.gui !== 'NA' && item.gui.trim().length > 0) return item.gui;
    return this.generateFallbackGui(item.techLabel, item.workPackage);
  }

  protected getCurGuiRef(item: RoadmapCardItem): string {
    if (item.vendors && item.vendors.length > 0) {
      const v = item.vendors[item.selectedVendorIndex] || item.vendors[0];
      if (v && v.guiRef && v.guiRef !== 'NA' && v.guiRef.trim().length > 0) return v.guiRef;
    }
    return (item.guiRef && item.guiRef !== 'NA') ? item.guiRef : '';
  }

  protected getCurCli(item: RoadmapCardItem): string {
    if (item.vendors && item.vendors.length > 0) {
      const v = item.vendors[item.selectedVendorIndex] || item.vendors[0];
      if (v && v.cli && v.cli !== 'NA' && v.cli.trim().length > 0) return v.cli;
    }
    if (item.cli && item.cli !== 'NA' && item.cli.trim().length > 0) return item.cli;
    return this.generateFallbackCli(item.techLabel, item.workPackage, item.action);
  }

  protected getCurCliRef(item: RoadmapCardItem): string {
    if (item.vendors && item.vendors.length > 0) {
      const v = item.vendors[item.selectedVendorIndex] || item.vendors[0];
      if (v && v.cliRef && v.cliRef !== 'NA' && v.cliRef.trim().length > 0) return v.cliRef;
    }
    return (item.cliRef && item.cliRef !== 'NA') ? item.cliRef : '';
  }

  protected getCurSummary(item: RoadmapCardItem): string {
    if (item.vendors && item.vendors.length > 0) {
      const v = item.vendors[item.selectedVendorIndex] || item.vendors[0];
      if (v && v.summary && v.summary.trim().length > 0) return v.summary;
    }
    return item.action || item.gap;
  }

  protected getCurVideos(item: RoadmapCardItem): { label: string; url: string }[] {
    const list: { label: string; url: string }[] = [];
    const v = (item.vendors && item.vendors.length > 0)
      ? (item.vendors[item.selectedVendorIndex] || item.vendors[0])
      : null;

    let rawUrl = (v?.videoUrl || v?.video || item.vidURL || '').trim();
    const m = rawUrl.match(/(https?:\/\/[^\s|]+)/i);
    if (m) {
      rawUrl = m[1].trim();
    }

    const safe = this.getSafeVideoUrl(rawUrl);
    if (safe) {
      list.push({
        label: v?.videoTitle || item.vidLabel || 'Training video',
        url: safe
      });
    }
    return list;
  }

  protected getSafeVideoUrl(url?: string): string {
    if (!url || typeof url !== 'string') return '';
    const trimmed = url.trim();
    if (!trimmed || trimmed === 'NA' || trimmed === '#' || trimmed.toLowerCase() === 'none') {
      return '';
    }
    if (trimmed.startsWith('//')) {
      return 'https:' + trimmed;
    }
    if (trimmed.startsWith('http://') || trimmed.startsWith('https://')) {
      return trimmed;
    }
    return 'https://' + trimmed;
  }

  protected openTrainingVideo(vid: { label: string; url: string }, item: RoadmapCardItem, event: MouseEvent): void {
    const safeUrl = this.getSafeVideoUrl(vid?.url);
    if (!safeUrl) {
      event.preventDefault();
      event.stopPropagation();
      alert('No training video link is available for this control.');
      return;
    }

    // Stop propagation so card doesn't collapse/expand
    event.stopPropagation();
    // Do NOT call event.preventDefault() so native browser navigation opens target="_blank"
  }

  protected getCurActionText(item: RoadmapCardItem): string {
    return `${item.action}\nGUI: ${this.getCurGui(item)}\nCLI: ${this.getCurCli(item)}`;
  }

  // --- RISK BAND SORTING HELPERS ---
  private getRiskBandRank(sev?: string): number {
    switch (sev?.toLowerCase()) {
      case 'critical': return 1;
      case 'high':     return 2;
      case 'medium':   return 3;
      case 'low':      return 4;
      default:         return 5;
    }
  }

  private sortGapsByRiskBand(list: RoadmapCardItem[]): RoadmapCardItem[] {
    return list.slice().sort((a, b) => {
      // Primary sort: Risk Band (Critical -> High -> Medium -> Low), strictly NOT on effort
      const rA = this.getRiskBandRank(a.severity);
      const rB = this.getRiskBandRank(b.severity);
      if (rA !== rB) {
        return rA - rB;
      }
      // Within same risk band, sort by highest risk cut, then highest score gain
      const cutA = a.riskCut != null ? a.riskCut : (a.shareOpen || 0);
      const cutB = b.riskCut != null ? b.riskCut : (b.shareOpen || 0);
      if (cutB !== cutA) {
        return cutB - cutA;
      }
      const gainA = a.scoreGain != null ? a.scoreGain : (a.gainPct || 0);
      const gainB = b.scoreGain != null ? b.scoreGain : (b.gainPct || 0);
      if (gainB !== gainA) {
        return gainB - gainA;
      }
      return String(a.id).localeCompare(String(b.id));
    });
  }

  // --- FILTERED ITEMS GETTER ---
  protected get filteredItems(): RoadmapCardItem[] {
    const matched = this.items.filter(item => {
      // Effort filter
      if (this.selectedEffort !== 'all' && item.effortKey !== this.selectedEffort) {
        return false;
      }

      // Domain filter
      if (this.selectedDomain && this.selectedDomain !== 'All') {
        if (item.domain.toLowerCase() !== this.selectedDomain.toLowerCase()) {
          return false;
        }
      }

      // Tech filter
      if (this.selectedTech && this.selectedTech !== 'All') {
        const matchesTech =
          item.tech.toLowerCase() === this.selectedTech.toLowerCase() ||
          item.techLabel.toLowerCase() === this.selectedTech.toLowerCase();
        if (!matchesTech) return false;
      }

      // Search query filter
      if (this.searchQuery.trim()) {
        const q = this.searchQuery.toLowerCase().trim();
        const curG = this.getCurGui(item).toLowerCase();
        const curC = this.getCurCli(item).toLowerCase();
        const matchesComp =
          (item.compliance && item.compliance.toLowerCase().includes(q)) ||
          (item.compliances && item.compliances.some(c => c.toLowerCase().includes(q)));
        const matches =
          item.action.toLowerCase().includes(q) ||
          item.gap.toLowerCase().includes(q) ||
          item.techLabel.toLowerCase().includes(q) ||
          (item.configCategory && item.configCategory.toLowerCase().includes(q)) ||
          item.sub.toLowerCase().includes(q) ||
          item.workPackage.toLowerCase().includes(q) ||
          matchesComp ||
          curG.includes(q) ||
          curC.includes(q);
        if (!matches) return false;
      }

      return true;
    });

    return this.sortGapsByRiskBand(matched);
  }

  // --- COUNTS ---
  protected get totalEffortCount(): number {
    return this.getScopedItems().length;
  }

  protected get lightCount(): number {
    return this.getScopedItems().filter(i => i.effortKey === 'light').length;
  }

  protected get moderateCount(): number {
    return this.getScopedItems().filter(i => i.effortKey === 'moderate').length;
  }

  protected get projectCount(): number {
    return this.getScopedItems().filter(i => i.effortKey === 'project').length;
  }

  private getScopedItems(): RoadmapCardItem[] {
    return this.items.filter(item => {
      if (this.selectedDomain && this.selectedDomain !== 'All') {
        if (item.domain.toLowerCase() !== this.selectedDomain.toLowerCase()) return false;
      }
      if (this.selectedTech && this.selectedTech !== 'All') {
        const matches =
          item.tech.toLowerCase() === this.selectedTech.toLowerCase() ||
          item.techLabel.toLowerCase() === this.selectedTech.toLowerCase();
        if (!matches) return false;
      }
      return true;
    });
  }

  // --- ACTIONS & COPY ---
  protected copySection(text: string, id: string): void {
    if (!text) return;
    navigator.clipboard.writeText(text).then(() => {
      this.copiedId = id;
      setTimeout(() => {
        if (this.copiedId === id) this.copiedId = '';
      }, 1500);
    });
  }

  protected triggerAction(type: string, item: RoadmapCardItem): void {
    this.activeActionFeedback = item.id;
    switch (type) {
      case 'TAC':
        this.actionFeedbackMsg = `Opening ${item.techLabel} vendor TAC portal...`;
        window.open('https://support.paloaltonetworks.com', '_blank');
        break;
      case 'ITSM':
        this.actionFeedbackMsg = `ServiceNow / Jira CR template copied for "${item.action.slice(0, 32)}..."`;
        navigator.clipboard.writeText(`[CR-${item.id}] ${item.action}\nDomain: ${item.domain}\nTechnology: ${item.techLabel}\nEffort: ${item.effort} (${item.manDays}d)\nSeverity: ${item.severity}\nGUI: ${this.getCurGui(item)}\nCLI:\n${this.getCurCli(item)}`);
        break;
      case 'RANGE':
        this.actionFeedbackMsg = `Provisioning Cyber Range sandbox environment for ${item.techLabel}...`;
        break;
      case 'LOGIN':
        this.actionFeedbackMsg = `Opening SSH / Bastion jump-host terminal for ${item.techLabel}...`;
        break;
      case 'CYQ_TAC':
        this.actionFeedbackMsg = `CyQ content refinement feedback logged for gap #${item.id}.`;
        break;
    }
    setTimeout(() => {
      if (this.activeActionFeedback === item.id) {
        this.activeActionFeedback = null;
      }
    }, 2800);
  }

  protected copyTableData(): void {
    const rows = this.filteredItems.map((item, idx) => ({
      '#': idx + 1,
      'Technology': item.techLabel,
      'Config Category': item.configCategory || item.sub,
      'Action': item.action,
      'Severity': item.severity,
      'Effort': item.effort,
      'Man-Days': item.manDays,
      'Risk Cleared': `${item.shareOpen}%`,
      'Score Gain': `+${item.gainPct}%`,
      'GUI Path': this.getCurGui(item),
      'CLI Command': this.getCurCli(item)
    }));

    const tsv = [
      Object.keys(rows[0] || {}).join('\t'),
      ...rows.map(r => Object.values(r).map(v => `"${String(v).replace(/"/g, '""')}"`).join('\t'))
    ].join('\n');

    navigator.clipboard.writeText(tsv).then(() => {
      this.isCopied = true;
      setTimeout(() => { this.isCopied = false; }, 2000);
    });
  }

  protected downloadExcel(): void {
    const data = this.filteredItems.map((item, idx) => ({
      'S.No': idx + 1,
      'ID': item.id,
      'Domain': item.domain,
      'Technology': item.techLabel,
      'Config Category': item.configCategory || item.sub,
      'Severity': item.severity,
      'Effort': item.effort,
      'Man-Days': item.manDays,
      'Skill Tier': item.skill,
      'Risk % Cleared': item.shareOpen,
      'Score Uplift %': item.gainPct,
      'Work Subcategory': item.workPackage,
      'Action / Gap': item.action,
      'GUI Path': this.getCurGui(item),
      'CLI Configuration': this.getCurCli(item),
      'Compliance': (item.compliances && item.compliances.length > 0) ? item.compliances.join('; ') : (item.compliance || '')
    }));

    const worksheet = XLSX.utils.json_to_sheet(data);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, 'Remediation Roadmap');
    XLSX.writeFile(workbook, `CyQ_Remediation_Roadmap_${new Date().toISOString().slice(0, 10)}.xlsx`);
  }

  // --- STYLING HELPERS ---
  protected getSevColor(sev: string): string {
    switch (sev?.toLowerCase()) {
      case 'critical': return '#ef4444';
      case 'high': return '#f97316';
      case 'medium': return '#f59e0b';
      case 'low': return '#10b981';
      default: return '#94a3b8';
    }
  }

  protected getEffortBg(eff: string): string {
    switch (eff?.toLowerCase()) {
      case 'light': return '#10b981';
      case 'moderate': return '#f59e0b';
      case 'project': return '#ef4444';
      default: return '#3b82f6';
    }
  }

  protected getEffortIcon(eff: string): string {
    switch (eff?.toLowerCase()) {
      case 'light': return '⚡';
      case 'moderate': return '🛠';
      case 'project': return '🏗';
      default: return '⚙';
    }
  }

  protected getAgeColor(age: string): string {
    switch (age?.toLowerCase()) {
      case 'chronic': return '#ef4444';
      case 'recurring': return '#f59e0b';
      case 'fresh': return '#38bdf8';
      default: return '#94a3b8';
    }
  }

  protected getTechIcon(tech: string): string {
    const t = tech?.toLowerCase() || '';
    if (t.includes('firewall') || t.includes('ngfw')) {
      return `<svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="4" width="18" height="16" rx="1"/><line x1="3" y1="9.3" x2="21" y2="9.3"/><line x1="3" y1="14.6" x2="21" y2="14.6"/><line x1="9" y1="4" x2="9" y2="9.3"/><line x1="15" y1="9.3" x2="15" y2="14.6"/></svg>`;
    }
    if (t.includes('ips') || t.includes('ids')) {
      return `<svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 3l8 3v5c0 5-3.5 8.5-8 10-4.5-1.5-8-5-8-10V6z"/><path d="M12 8v4"/><circle cx="12" cy="15.2" r="0.6" fill="currentColor"/></svg>`;
    }
    if (t.includes('malware') || t.includes('antimalware')) {
      return `<svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="2"><rect x="9" y="8" width="6" height="9" rx="3"/><path d="M12 4v4M5 10l4 1M19 10l-4 1"/></svg>`;
    }
    if (t.includes('web') || t.includes('swg') || t.includes('waf')) {
      return `<svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="9"/><path d="M3 12h18"/><path d="M12 3c3 3 3 15 0 18c-3-3-3-15 0-18z"/></svg>`;
    }
    if (t.includes('dlp') || t.includes('data')) {
      return `<svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="2"><rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/></svg>`;
    }
    if (t.includes('vpn')) {
      return `<svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="2"><circle cx="7" cy="12" r="3.5"/><path d="M10.5 12H21M17 12v3"/></svg>`;
    }
    return `<svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="9"/><path d="M12 8v4l3 3"/></svg>`;
  }

  // --- DYNAMIC DATA LOADING ---
  private fetchDynamicGaps(): void {
    this.http.get<any>(`${BASE_URL}/executive-dashboard/open-gaps`).subscribe({
      next: (res) => {
        if (res && res.domain_nodes && Array.isArray(res.domain_nodes) && res.domain_nodes.length > 0) {
          this.domainNodes = res.domain_nodes;
        }
        if (res && res.gaps && res.gaps.length > 0) {
          const loadedGaps: RoadmapCardItem[] = res.gaps.map((g: any, idx: number) => {
            const md = Number(g.manDays) || 2;
            const effKey: 'light' | 'moderate' | 'project' =
              md <= 2.5 ? 'light' : (md <= 8 ? 'moderate' : 'project');
            const effLabel: 'Light' | 'Moderate' | 'Project' =
              effKey === 'light' ? 'Light' : (effKey === 'moderate' ? 'Moderate' : 'Project');
            const skill: 'L1' | 'L2' | 'L3' =
              (g.skill as 'L1' | 'L2' | 'L3') || (md <= 2.5 ? 'L1' : (md <= 8 ? 'L2' : 'L3'));

            const vendorsList = (g.vendors && Array.isArray(g.vendors) && g.vendors.length > 0)
              ? g.vendors
              : [
                  {
                    vendor: g.techLabel || 'Primary Vendor',
                    recommends: 'Yes',
                    gui: g.gui || '',
                    cli: g.cli || '',
                    summary: g.actionGuidance || g.opVoice || ''
                  }
                ];

            const cfgCat = g.configCategory || g.config_cat || g.sub || 'General';

            return {
              id: g.id || idx + 1,
              sub: cfgCat,
              configCategory: cfgCat,
              tech: g.tech || 'General',
              techLabel: g.techLabel || g.tech || 'General',
              domain: g.domain || 'Network Security',
              severity: g.severity || 'High',
              effort: effLabel,
              effortKey: effKey,
              manDays: md,
              skill: skill,
              shareOpen: g.shareOpen !== undefined ? g.shareOpen : 0.5,
              gainPct: g.gainPct !== undefined ? g.gainPct : 0.2,
              riskCut: g.riskCut,
              scoreGain: g.scoreGain,
              scoreLost: g.scoreLost,
              scoreGained: g.scoreGained,
              ageLabel: 'Recurring' as const,
              quadrant: g.quadrant || 'qw',
              workPackage: g.workSubCategory || 'Configuration',
              action: g.actionGuidance || g.opVoice || 'Implement control configuration',
              gap: g.opVoice || g.actionGuidance || '',
              prereq: '',
              compliance: g.compliance || '',
              compliances: g.compliances || (g.compliance ? [g.compliance] : []),
              showAllCompliances: false,
              adminRef: g.adminRef || `${g.techLabel} Administration & Security Guide`,
              admURL: g.admURL || '',
              vidURL: g.vidURL || (vendorsList[0]?.videoUrl || ''),
              vidLabel: g.vidLabel || (vendorsList[0]?.videoLabel || `${g.techLabel} - Training video`),
              archRef: g.archRef || '',
              supports: g.supports || '',
              gui: g.gui || (vendorsList[0]?.gui || ''),
              guiRef: g.guiRef || (vendorsList[0]?.guiRef || ''),
              cli: g.cli || (vendorsList[0]?.cli || ''),
              cliRef: g.cliRef || (vendorsList[0]?.cliRef || ''),
              vendors: vendorsList,
              selectedVendorIndex: 0,
              expanded: false
            };
          });
          this.items = this.sortGapsByRiskBand(loadedGaps);
        }
      },
      error: () => {
        // Retain baseline data
      }
    });
  }

  private loadBaselineData(): void {
    const baselineGaps: RoadmapCardItem[] = REMEDIATION_ROADMAP_ITEMS.map((fb, idx) => {
      let guiPath = '';
      let cliCmd = '';
      if (fb.fixPA) {
        if (fb.fixPA.includes('GUI:')) {
          const parts = fb.fixPA.split('GUI:');
          guiPath = parts[1]?.split('Verify')[0]?.split('Test')[0]?.trim() || '';
        } else {
          guiPath = fb.fixPA;
        }
      }

      cliCmd = this.generateFallbackCli(fb.engine, fb.workPackageName, fb.action);

      return {
        id: fb.id,
        sub: fb.sub || fb.category || 'Configuration',
        configCategory: fb.sub || fb.category || 'Configuration',
        tech: fb.engine,
        techLabel: fb.engine,
        domain: fb.domain,
        severity: fb.severity,
        effort: fb.effort,
        effortKey: fb.effortKey,
        manDays: fb.manDays,
        skill: fb.skill,
        shareOpen: fb.shareOpen,
        gainPct: fb.gainPct,
        ageLabel: fb.ageLabel,
        quadrant: 'qw',
        workPackage: fb.workPackage,
        action: fb.action,
        gap: fb.gap,
        prereq: fb.prereq,
        compliance: fb.compliance,
        compliances: fb.compliance ? [fb.compliance] : [],
        showAllCompliances: false,
        adminRef: fb.adminRef,
        admURL: fb.admURL,
        vidURL: fb.vidURL,
        vidLabel: `${fb.engine} - Training video`,
        archRef: fb.archRef,
        supports: fb.supports,
        gui: guiPath,
        guiRef: '',
        cli: cliCmd,
        cliRef: '',
        vendors: [
          {
            vendor: 'Palo Alto Networks',
            recommends: 'Yes',
            gui: guiPath,
            guiRef: '',
            cli: cliCmd,
            cliRef: '',
            summary: fb.action,
            videoUrl: fb.vidURL,
            videoLabel: `${fb.engine} - Training video`
          }
        ],
        selectedVendorIndex: 0,
        expanded: false
      };
    });
    this.items = this.sortGapsByRiskBand(baselineGaps);
  }

  private generateFallbackCli(tech: string, workPkg: string, action: string): string {
    const t = tech.toLowerCase();
    const a = action.toLowerCase();

    if (t.includes('firewall') || t.includes('ngfw')) {
      if (a.includes('antivirus') || a.includes('av')) {
        return `set security-profile antivirus "Strict-AV" virus action reset-both\nset security-profile antivirus "Strict-AV" mlav-action reset-both\ncommit`;
      }
      if (a.includes('vulnerability') || a.includes('ips')) {
        return `set security-profile vulnerability "Strict-IPS" rules "Block-High-Critical" severity [ high critical ] action reset-both\ncommit`;
      }
      if (a.includes('url') || a.includes('web')) {
        return `set security-profile url-filtering "Strict-URL" block [ malware phishing dynamic-dns command-and-control ]\ncommit`;
      }
      if (a.includes('decryption') || a.includes('tls') || a.includes('ssl')) {
        return `set rulebase decryption rules "Inspect-Outbound" action decrypt type ssl-forward-proxy certificate "Corporate-Root-CA"\ncommit`;
      }
      return `set rulebase security rules "Enforce-${workPkg.replace(/\\s+/g, '-')}" action allow profile-setting group "Default-Security"\ncommit`;
    }

    if (t.includes('ips')) {
      return `config ips sensor\n  edit "IPS-High-Priority"\n    set scan-botnet-connections block\n    config entries\n      edit 1\n        set severity high critical\n        set action block\n      next\n    end\n  next\nend`;
    }

    if (t.includes('waf') || t.includes('appsec')) {
      return `waf rule-set enforce --protection-level strict --block-sql-injection true --block-xss true --enforce-tls 1.3`;
    }

    if (t.includes('vpn')) {
      return `set vpn ike-policy "Policy-IKEv2" encryption aes-256-gcm dh-group group20\nset vpn ipsec-policy "Suite-B" pfs group20 encryption aes-256-gcm\ncommit`;
    }

    return `configure --policy "Security-Hardening-${workPkg.replace(/\\s+/g, '-')}" --action enforce --mode block\ncommit`;
  }

  private generateFallbackGui(tech: string, workPkg: string): string {
    const t = tech.toLowerCase();
    if (t.includes('firewall') || t.includes('ngfw')) {
      return `Objects > Security Profiles > ${workPkg || 'Security Rules'} → Set action to Reset-Both / Block; attach profile to policy rule.`;
    }
    if (t.includes('ips')) {
      return `Security Profiles > Intrusion Prevention > Signatures → Enable blocking filter on High and Critical CVE signatures.`;
    }
    if (t.includes('waf')) {
      return `Security > Web Application Firewall > Policy → Set Enforce Mode and import OpenAPI v3 validation schema.`;
    }
    if (t.includes('vpn')) {
      return `Network > IPSec / GlobalProtect > Gateway → Enforce IKEv2, FIDO2 MFA, and AES-256-GCM cipher suite.`;
    }
    return `Device > Setup > Security Posture → Enforce baseline hardening configuration profile.`;
  }
}
