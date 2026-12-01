import { CommonModule } from '@angular/common';
import { HttpClient } from '@angular/common/http';
import { Component, OnInit, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { BASE_URL } from '../../constants';
import { CyqScopeDropdownComponent } from './cyq-scope-dropdown.component';

export interface BurnDownRoleItem {
  id: 'light' | 'moderate' | 'project';
  label: string;
  gaps: number;
  riskCutPct: number;
  manDays: number;
  color: string;
}

export interface CostCategoryItem {
  id: 'autonomous' | 'cost_approval' | 'capex_opex';
  title: string;
  sub: string;
  tag: string;
  gaps: number;
  manDays: number;
  riskCutPct: number;
  opex: number;
  capex: number;
  color: string;
  skill: string;
  desc: string;
  splits?: {
    qw?: number;
    lh?: number;
    bb?: number;
    bg?: number;
  };
}

export interface CostCategoriesMap {
  autonomous: CostCategoryItem;
  cost_approval: CostCategoryItem;
  capex_opex: CostCategoryItem;
}

export interface BarZoneItem {
  id: 'qw' | 'lh' | 'bb' | 'bg';
  name: string;
  icon: string;
  sub: string;
  gaps: number;
  pct: number;
  riskCutPct: number;
  manDays: number;
  totalCost?: number;
  color: string;
  textColor: string;
}

@Component({
  selector: 'app-risk-burn-down-widget',
  standalone: true,
  imports: [CommonModule, FormsModule, CyqScopeDropdownComponent],
  template: `
    <section class="rbd-shell">
      <article class="rbd-card">
        <!-- Header: Risk burn down who must act / Executive Gap Analysis -->
        <header class="rbd-header">
          <div class="rbd-header-left">
            <div class="badge-row">
              <span class="pulse-indicator"></span>
              <span class="sub-badge">Risk burn down who must act</span>
            </div>
            <h2 class="widget-title">Executive Gap Analysis</h2>
          </div>

          <div class="rbd-header-scope">
            <app-cyq-scope-dropdown
              [domain]="selectedDomain"
              [tech]="selectedTech === 'All' ? '' : selectedTech"
              (scopeChanged)="onScopeChanged($event)"
            ></app-cyq-scope-dropdown>
          </div>
        </header>

        <!-- Executive Verdict Banner -->
        <div class="verdict-banner">
          <div class="vb-icon-box">
            <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="#10b981" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
              <polyline points="20 6 9 17 4 12"></polyline>
            </svg>
          </div>
          <div class="vb-content">
            <div class="vb-title">Executive Verdict</div>
            <div class="vb-text" *ngIf="activeTab === 'cost'">
              Your internal team can retire <strong class="text-green">{{ totalSelfSufficientPct }}%</strong> of open risk autonomously.
              The remaining <strong class="text-red">{{ costCategories.capex_opex.riskCutPct }}%</strong> requires architecture governance and executive sign-off.
            </div>
            <div class="vb-text" *ngIf="activeTab === 'strategy'">
              Prioritizing <span class="pill-inline text-green">⚡ Quick Wins</span> delivers an immediate <strong class="text-green">{{ quickWinsRiskPct }}%</strong> risk reduction in just <strong class="text-cyan">{{ quickWinsManDays }}</strong> man-days at $0 cost. The remaining <strong class="text-red">{{ bigBetsRiskPct }}%</strong> of risk sits in <span class="pill-inline text-red">◎ Big Bets</span> ({{ bigBetsGaps }} gaps) requiring project resource allocation.
            </div>
          </div>
        </div>

        <!-- SLIDING 2-STEP TOGGLE TAB BAR (Cost of Remediation & Prioritization Strategy) -->
        <div class="rbd-toggle-wrap">
          <div class="rbd-toggle-bar">
            <!-- Sliding toggle button indicator that moves across 2 tabs -->
            <div
              class="rbd-toggle-pill"
              [class.pos-cost]="activeTab === 'cost'"
              [class.pos-strategy]="activeTab === 'strategy'"
            ></div>

            <button
              type="button"
              class="rbd-toggle-btn"
              [class.active]="activeTab === 'cost'"
              (click)="activeTab = 'cost'"
            >
              <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2">
                <line x1="12" y1="1" x2="12" y2="23"></line>
                <path d="M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"></path>
              </svg>
              Cost of Remediation
            </button>

            <button
              type="button"
              class="rbd-toggle-btn"
              [class.active]="activeTab === 'strategy'"
              (click)="activeTab = 'strategy'"
            >
              <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2">
                <path d="M12 20V10M18 20V4M6 20v-4"></path>
              </svg>
              Prioritization Strategy
            </button>
          </div>
        </div>

        <!-- =============================================================== -->
        <!-- TAB 1: Cost of Remediation (3 divs side by side from DB)         -->
        <!-- =============================================================== -->
        <div class="tab-panel tab-cost-panel" *ngIf="activeTab === 'cost'">
          <div class="cost-cards-grid">
            <!-- Div 1: Autonomous Remediation -->
            <div class="cost-card cost-card-auto">
              <div class="cc-header">
                <h4 class="cc-title">{{ costCategories.autonomous.title }}</h4>
                <div class="cc-stat-box">
                  <div class="cc-pct-val text-green">{{ costCategories.autonomous.riskCutPct }}%</div>
                  <div class="cc-pct-lbl">risk cut</div>
                </div>
              </div>

              <div class="cc-sub-text text-green">
                No OPEX or CAPEX required
              </div>

              <div class="cc-meta-list">
                <div class="cc-meta-row">
                  <span class="cm-lbl">Open Gaps:</span>
                  <span class="cm-val text-white"><strong>{{ costCategories.autonomous.gaps }}</strong> gaps</span>
                </div>
                <div class="cc-meta-row">
                  <span class="cm-lbl">Effort:</span>
                  <span class="cm-val text-green"><strong>{{ costCategories.autonomous.manDays }}</strong> man-days</span>
                </div>
                <div class="cc-meta-row">
                  <span class="cm-lbl">Cost:</span>
                  <span class="cm-val text-cyan"><strong>$0</strong></span>
                </div>
              </div>

              <!-- Priority Split (Quick Wins, Low-Hanging, Big Bets, Backlog tags) -->
              <div class="cc-split-wrap">
                <div class="cc-split-header">
                  <span class="cc-split-lbl">Priority Split</span>
                </div>
                <div class="cc-split-chips">
                  <div
                    *ngFor="let s of getCategorySplits(costCategories.autonomous)"
                    class="cc-split-chip"
                    [style.border-color]="s.color + '40'"
                    [style.background]="s.color + '14'"
                  >
                    <span class="cs-icon">{{ s.icon }}</span>
                    <span class="cs-name" [style.color]="s.color">{{ s.name }}</span>
                    <span class="cs-val text-white"><strong>{{ s.gaps }}</strong> ({{ s.pct }}%)</span>
                  </div>
                </div>
              </div>
            </div>

            <!-- Div 2: Remediation That Needs Cost Approval -->
            <div class="cost-card cost-card-approval">
              <div class="cc-header">
                <h4 class="cc-title">{{ costCategories.cost_approval.title }}</h4>
                <div class="cc-stat-box">
                  <div class="cc-pct-val text-amber">{{ costCategories.cost_approval.riskCutPct }}%</div>
                  <div class="cc-pct-lbl">risk cut</div>
                </div>
              </div>

              <div class="cc-sub-text text-amber">
                OPEX approval required, no CAPEX
              </div>

              <div class="cc-meta-list">
                <div class="cc-meta-row">
                  <span class="cm-lbl">Open Gaps:</span>
                  <span class="cm-val text-white"><strong>{{ costCategories.cost_approval.gaps }}</strong> gaps</span>
                </div>
                <div class="cc-meta-row">
                  <span class="cm-lbl">Effort:</span>
                  <span class="cm-val text-amber"><strong>{{ costCategories.cost_approval.manDays }}</strong> man-days</span>
                </div>
                <div class="cc-meta-row">
                  <span class="cm-lbl">Cost:</span>
                  <span class="cm-val text-amber"><strong>{{ formatCurrency(costCategories.cost_approval.opex) }} OPEX</strong> &middot; $0 CAPEX</span>
                </div>
              </div>

              <!-- Priority Split (Quick Wins, Low-Hanging, Big Bets, Backlog tags) -->
              <div class="cc-split-wrap">
                <div class="cc-split-header">
                  <span class="cc-split-lbl">Priority Split</span>
                </div>
                <div class="cc-split-chips">
                  <div
                    *ngFor="let s of getCategorySplits(costCategories.cost_approval)"
                    class="cc-split-chip"
                    [style.border-color]="s.color + '40'"
                    [style.background]="s.color + '14'"
                  >
                    <span class="cs-icon">{{ s.icon }}</span>
                    <span class="cs-name" [style.color]="s.color">{{ s.name }}</span>
                    <span class="cs-val text-white"><strong>{{ s.gaps }}</strong> ({{ s.pct }}%)</span>
                  </div>
                </div>
              </div>
            </div>

            <!-- Div 3: Capex Opex Both Required -->
            <div class="cost-card cost-card-both">
              <div class="cc-header">
                <h4 class="cc-title">{{ costCategories.capex_opex.title }}</h4>
                <div class="cc-stat-box">
                  <div class="cc-pct-val text-red">{{ costCategories.capex_opex.riskCutPct }}%</div>
                  <div class="cc-pct-lbl">risk cut</div>
                </div>
              </div>

              <div class="cc-sub-text text-red">
                Both CAPEX and OPEX required
              </div>

              <div class="cc-meta-list">
                <div class="cc-meta-row">
                  <span class="cm-lbl">Open Gaps:</span>
                  <span class="cm-val text-white"><strong>{{ costCategories.capex_opex.gaps }}</strong> gaps</span>
                </div>
                <div class="cc-meta-row">
                  <span class="cm-lbl">Effort:</span>
                  <span class="cm-val text-red"><strong>{{ costCategories.capex_opex.manDays }}</strong> man-days</span>
                </div>
                <div class="cc-meta-row">
                  <span class="cm-lbl">Cost:</span>
                  <span class="cm-val text-red"><strong>{{ formatCurrency(costCategories.capex_opex.capex) }} CAPEX</strong> + {{ formatCurrency(costCategories.capex_opex.opex) }} OPEX</span>
                </div>
              </div>

              <!-- Priority Split (Quick Wins, Low-Hanging, Big Bets, Backlog tags) -->
              <div class="cc-split-wrap">
                <div class="cc-split-header">
                  <span class="cc-split-lbl">Priority Split</span>
                </div>
                <div class="cc-split-chips">
                  <div
                    *ngFor="let s of getCategorySplits(costCategories.capex_opex)"
                    class="cc-split-chip"
                    [style.border-color]="s.color + '40'"
                    [style.background]="s.color + '14'"
                  >
                    <span class="cs-icon">{{ s.icon }}</span>
                    <span class="cs-name" [style.color]="s.color">{{ s.name }}</span>
                    <span class="cs-val text-white"><strong>{{ s.gaps }}</strong> ({{ s.pct }}%)</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        <!-- =============================================================== -->
        <!-- TAB 2: Prioritization Strategy (Bar with ONLY %, 4 divs below)   -->
        <!-- =============================================================== -->
        <div class="tab-panel tab-strategy-panel" *ngIf="activeTab === 'strategy'">
          <!-- Burn-down Visual Progress Bar Section -->
          <div class="burn-viz-section">
            <!-- Proportional 4-Segment Burn-down Bar (ONLY % inside per point 4) -->
            <div class="bbar-track">
              <div
                *ngFor="let zone of barZones"
                class="bseg"
                [style.width.%]="zone.pct"
                [style.background]="zone.color"
                [title]="zone.name + ': ' + zone.pct + '% (' + zone.gaps + ' gaps)'"
              >
                <!-- ONLY write % inside the bar per point 4 -->
                <span class="bseg-label" *ngIf="zone.pct >= 4">
                  {{ zone.pct }}%
                </span>
              </div>
            </div>
          </div>

          <!-- 4 DIVS BELOW THE BAR (Defining 4 divisions of bar with risk cut %) -->
          <div class="quad-cards-grid">
            <div
              *ngFor="let zone of barZones"
              class="quad-card"
              [style.border-top-color]="zone.color"
            >
              <div class="qc-top">
                <div class="qc-title-wrap">
                  <span class="qc-icon">{{ zone.icon }}</span>
                  <span class="qc-name">{{ zone.name }}</span>
                </div>
                <div class="qc-pct-box">
                  <div class="qc-pct-val" [style.color]="zone.color">{{ zone.riskCutPct }}%</div>
                  <div class="qc-pct-lbl">risk cut</div>
                </div>
              </div>

              <div class="qc-sub-badge" [style.color]="zone.textColor" [style.background]="zone.color + '1a'" [style.border-color]="zone.color + '33'">
                {{ zone.sub }}
              </div>

              <!-- Structured Fields: gaps, effort (man days), total cost -->
              <div class="qc-fields-list">
                <div class="qc-field-row">
                  <span class="qf-lbl">gaps:</span>
                  <span class="qf-val text-white"><strong>{{ zone.gaps }}</strong> ({{ zone.pct }}%)</span>
                </div>
                <div class="qc-field-row">
                  <span class="qf-lbl">effort:(man days)</span>
                  <span class="qf-val text-cyan"><strong>{{ zone.manDays }}</strong></span>
                </div>
                <div class="qc-field-row qc-field-cost">
                  <span class="qf-lbl">total cost:</span>
                  <span class="qf-val" [style.color]="zone.color"><strong>{{ formatCurrency(zone.totalCost || 0) }}</strong></span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </article>
    </section>
  `,
  styles: [`
    :host {
      display: block;
      font-family: 'Manrope', -apple-system, BlinkMacSystemFont, sans-serif;
      color: #f1f5f9;
    }

    .rbd-shell {
      padding: 0;
      background: transparent;
    }

    .rbd-card {
      background: #050505;
      border: 1px solid rgba(255, 255, 255, 0.08);
      border-radius: 24px;
      box-shadow: inset 0 0 0 1px rgba(255, 255, 255, 0.04), 0 20px 48px rgba(0, 0, 0, 0.4);
      padding: 24px 28px;
    }

    .rbd-header {
      display: flex;
      justify-content: space-between;
      align-items: flex-start;
      gap: 20px;
      margin-bottom: 22px;
      flex-wrap: wrap;
    }

    .rbd-header-left {
      flex: 1;
      min-width: 280px;
    }

    .badge-row {
      display: inline-flex;
      align-items: center;
      gap: 7px;
      padding: 4px 10px;
      background: rgba(0, 112, 185, 0.15);
      border: 1px solid rgba(0, 112, 185, 0.35);
      border-radius: 999px;
      margin-bottom: 8px;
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
      letter-spacing: -0.02em;
    }

    .rbd-header-scope {
      display: flex;
      align-items: center;
    }

    /* Verdict Banner */
    .verdict-banner {
      display: grid;
      grid-template-columns: 48px 1fr;
      gap: 16px;
      align-items: center;
      background: linear-gradient(135deg, rgba(16, 185, 129, 0.08) 0%, rgba(8, 17, 29, 0.95) 100%);
      border: 1.5px solid rgba(16, 185, 129, 0.3);
      border-radius: 16px;
      padding: 16px 20px;
      margin-bottom: 22px;
    }

    .vb-icon-box {
      width: 44px;
      height: 44px;
      border-radius: 12px;
      background: rgba(16, 185, 129, 0.15);
      border: 1px solid rgba(16, 185, 129, 0.35);
      display: flex;
      align-items: center;
      justify-content: center;
    }

    .vb-title {
      font-size: 11px;
      font-weight: 800;
      letter-spacing: 0.08em;
      color: #34d399;
      text-transform: uppercase;
    }

    .vb-text {
      font-size: 13.5px;
      color: #f1f5f9;
      line-height: 1.5;
      margin-top: 3px;
    }

    .pill-inline {
      font-weight: 800;
      padding: 1px 6px;
      border-radius: 4px;
      background: rgba(255, 255, 255, 0.06);
    }

    /* SLIDING 2-WAY TOGGLE TAB BAR */
    .rbd-toggle-wrap {
      display: flex;
      justify-content: flex-start;
      margin-bottom: 22px;
      border-bottom: 1px solid rgba(255, 255, 255, 0.08);
      padding-bottom: 14px;
    }

    .rbd-toggle-bar {
      position: relative;
      display: inline-flex;
      background: #08111d;
      border: 1.5px solid rgba(56, 189, 248, 0.3);
      border-radius: 999px;
      padding: 4px;
      box-shadow: inset 0 2px 8px rgba(0, 0, 0, 0.6);
      width: 440px;
      max-width: 100%;
    }

    .rbd-toggle-pill {
      position: absolute;
      top: 4px;
      bottom: 4px;
      left: 4px;
      width: calc((100% - 8px) / 2);
      background: linear-gradient(135deg, #0284c7 0%, #38bdf8 100%);
      border-radius: 999px;
      transition: transform 0.28s cubic-bezier(0.4, 0, 0.2, 1);
      box-shadow: 0 2px 12px rgba(56, 189, 248, 0.45);
      pointer-events: none;
      z-index: 1;
    }

    .rbd-toggle-pill.pos-cost {
      transform: translateX(0%);
    }

    .rbd-toggle-pill.pos-strategy {
      transform: translateX(100%);
    }

    .rbd-toggle-btn {
      position: relative;
      z-index: 2;
      flex: 1;
      border: none;
      background: transparent;
      color: #94a3b8;
      font-size: 13.5px;
      font-weight: 800;
      padding: 10px 18px;
      border-radius: 999px;
      cursor: pointer;
      transition: color 0.2s ease;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      gap: 8px;
      white-space: nowrap;
      user-select: none;
    }

    .rbd-toggle-btn:hover {
      color: #ffffff;
    }

    .rbd-toggle-btn.active {
      color: #030a14;
      font-weight: 900;
    }

    .tab-panel {
      animation: fadeIn 0.25s ease;
    }

    @keyframes fadeIn {
      from { opacity: 0; transform: translateY(4px); }
      to { opacity: 1; transform: translateY(0); }
    }

    /* TAB 1: Cost of Remediation Cards Grid */
    .cost-cards-grid {
      display: grid;
      grid-template-columns: repeat(3, 1fr);
      gap: 18px;
    }

    .cost-card {
      background: #08111d;
      border: 1px solid rgba(255, 255, 255, 0.08);
      border-radius: 18px;
      padding: 22px;
      display: flex;
      flex-direction: column;
      transition: all 0.2s ease;
      box-shadow: 0 8px 24px rgba(0, 0, 0, 0.3);
    }

    .cost-card:hover {
      background: rgba(8, 17, 29, 0.95);
      border-color: rgba(56, 189, 248, 0.3);
      transform: translateY(-2px);
    }

    .cost-card-auto {
      border-top: 3.5px solid #10b981;
    }

    .cost-card-approval {
      border-top: 3.5px solid #f59e0b;
    }

    .cost-card-both {
      border-top: 3.5px solid #ef4444;
    }

    .cc-header {
      display: flex;
      justify-content: space-between;
      align-items: flex-start;
      gap: 10px;
      margin-bottom: 6px;
    }

    .cc-sub-text {
      font-size: 13px;
      font-weight: 700;
      margin: 0 0 16px 0;
      line-height: 1.4;
    }

    .cc-stat-box {
      text-align: right;
    }

    .cc-pct-val {
      font-size: 28px;
      font-weight: 900;
      line-height: 1;
    }

    .cc-pct-lbl {
      font-size: 10px;
      font-weight: 800;
      color: #8b949e;
      text-transform: uppercase;
      letter-spacing: 0.05em;
    }

    .cc-title {
      margin: 4px 0 8px 0;
      font-size: 17px;
      font-weight: 800;
      color: #ffffff;
      line-height: 1.3;
    }

    .cc-desc {
      margin: 0 0 16px 0;
      font-size: 12.5px;
      color: #94a3b8;
      line-height: 1.5;
      flex-grow: 1;
    }

    .cc-meta-list {
      display: flex;
      flex-direction: column;
      gap: 9px;
      border-top: 1px solid rgba(255, 255, 255, 0.06);
      padding-top: 14px;
    }

    .cc-meta-row {
      display: flex;
      justify-content: space-between;
      align-items: center;
      gap: 12px;
      font-size: 12.5px;
    }

    .cm-lbl {
      color: #94a3b8;
      font-weight: 600;
    }

    .cm-val {
      font-weight: 700;
      text-align: right;
    }

    /* Priority Split in Cost Cards */
    .cc-split-wrap {
      margin-top: 14px;
      padding-top: 12px;
      border-top: 1px dashed rgba(255, 255, 255, 0.1);
      display: flex;
      flex-direction: column;
      gap: 8px;
    }

    .cc-split-header {
      display: flex;
      align-items: center;
      justify-content: space-between;
    }

    .cc-split-lbl {
      font-size: 10.5px;
      font-weight: 800;
      color: #94a3b8;
      text-transform: uppercase;
      letter-spacing: 0.06em;
    }

    .cc-split-chips {
      display: flex;
      flex-wrap: wrap;
      gap: 6px;
    }

    .cc-split-chip {
      display: inline-flex;
      align-items: center;
      gap: 5px;
      padding: 4px 8px;
      border-radius: 6px;
      border: 1px solid;
      font-size: 11.5px;
      line-height: 1.2;
    }

    .cs-icon {
      font-size: 11px;
    }

    .cs-name {
      font-weight: 700;
    }

    .cs-val {
      font-weight: 600;
    }

    /* TAB 2: Prioritization Strategy */
    .burn-viz-section {
      background: #08111d;
      border: 1px solid rgba(255, 255, 255, 0.08);
      border-radius: 18px;
      padding: 22px 24px;
      margin-bottom: 18px;
    }

    .bbar-track {
      position: relative;
      width: 100%;
      height: 46px;
      background: #1e293b;
      border: 1px solid rgba(255, 255, 255, 0.15);
      border-radius: 12px;
      overflow: hidden;
      display: flex;
      box-shadow: inset 0 2px 6px rgba(0, 0, 0, 0.4);
    }

    .bseg {
      height: 100%;
      display: flex;
      align-items: center;
      justify-content: center;
      transition: width 0.5s ease;
      position: relative;
      flex-shrink: 0;
    }

    .bseg-label {
      font-size: 13px;
      font-weight: 900;
      color: #ffffff;
      white-space: nowrap;
      text-shadow: 0 1px 3px rgba(0, 0, 0, 0.9);
      padding: 0 6px;
    }

    .quad-cards-grid {
      display: grid;
      grid-template-columns: repeat(4, 1fr);
      gap: 14px;
    }

    .quad-card {
      background: #08111d;
      border: 1px solid rgba(255, 255, 255, 0.08);
      border-top: 3.5px solid;
      border-radius: 16px;
      padding: 18px;
      display: flex;
      flex-direction: column;
      gap: 8px;
      transition: all 0.2s ease;
    }

    .quad-card:hover {
      background: rgba(8, 17, 29, 0.95);
      border-color: rgba(56, 189, 248, 0.3);
      transform: translateY(-2px);
    }

    .qc-top {
      display: flex;
      justify-content: space-between;
      align-items: center;
      gap: 8px;
    }

    .qc-title-wrap {
      display: flex;
      align-items: center;
      gap: 6px;
    }

    .qc-icon {
      font-size: 16px;
    }

    .qc-name {
      font-size: 15px;
      font-weight: 800;
      color: #ffffff;
    }

    .qc-pct-box {
      text-align: right;
    }

    .qc-pct-val {
      font-size: 26px;
      font-weight: 900;
      line-height: 1;
    }

    .qc-pct-lbl {
      font-size: 9.5px;
      font-weight: 800;
      color: #8b949e;
      text-transform: uppercase;
      letter-spacing: 0.05em;
    }

    .qc-sub-badge {
      font-size: 11px;
      font-weight: 700;
      padding: 2px 8px;
      border-radius: 6px;
      border: 1px solid;
      display: inline-block;
      align-self: flex-start;
    }

    .qc-fields-list {
      display: flex;
      flex-direction: column;
      gap: 7px;
      margin-top: 8px;
      padding-top: 10px;
      border-top: 1px solid rgba(255, 255, 255, 0.08);
    }

    .qc-field-row {
      display: flex;
      justify-content: space-between;
      align-items: center;
      gap: 8px;
      font-size: 12.5px;
    }

    .qf-lbl {
      color: #94a3b8;
      font-weight: 700;
      font-size: 11.5px;
      text-transform: uppercase;
      letter-spacing: 0.04em;
    }

    .qf-val {
      font-weight: 700;
      text-align: right;
    }

    .qc-field-cost {
      margin-top: 2px;
      padding-top: 6px;
      border-top: 1px dashed rgba(255, 255, 255, 0.08);
    }

    /* Common utility colors */
    .text-green { color: #34d399 !important; }
    .text-amber { color: #fbbf24 !important; }
    .text-red   { color: #f87171 !important; }
    .text-cyan  { color: #38bdf8 !important; }
    .text-white { color: #ffffff !important; }
    .text-muted { color: #94a3b8 !important; }

    @media (max-width: 900px) {
      .verdict-banner {
        grid-template-columns: 1fr;
      }
      .cost-cards-grid {
        grid-template-columns: 1fr;
      }
      .quad-cards-grid {
        grid-template-columns: repeat(2, 1fr);
      }
    }

    @media (max-width: 550px) {
      .quad-cards-grid {
        grid-template-columns: 1fr;
      }
    }
  `]
})
export class RiskBurnDownWidgetComponent implements OnInit {
  private http = inject(HttpClient);

  protected activeTab: 'cost' | 'strategy' = 'cost';

  protected selectedDomain = '';
  protected selectedTech = '';

  // Tab 1: Cost of Remediation categories from DB
  protected costCategories: CostCategoriesMap = {
    autonomous: {
      id: 'autonomous',
      title: 'Autonomous Remediation',
      sub: 'Opex: No · Capex: No',
      tag: 'Zero Additional Cost',
      gaps: 260,
      manDays: 390,
      riskCutPct: 22,
      opex: 0,
      capex: 0,
      color: '#10b981',
      skill: 'L1 / L2 Internal Engineers',
      desc: 'In-house configuration hardening & policy enforcement using existing tools and licenses.',
      splits: { qw: 160, lh: 79, bb: 0, bg: 0 }
    },
    cost_approval: {
      id: 'cost_approval',
      title: 'Remediation That Needs Cost Approval',
      sub: 'Opex: Yes · Capex: No',
      tag: 'Operational Budget Required',
      gaps: 715,
      manDays: 4290,
      riskCutPct: 61,
      opex: 4504500,
      capex: 0,
      color: '#f59e0b',
      skill: 'L2 / L3 Specialist Support',
      desc: 'Specialized tuning, contractor hours, and service subscriptions requiring operational sign-off.',
      splits: { qw: 0, lh: 0, bb: 609, bg: 100 }
    },
    capex_opex: {
      id: 'capex_opex',
      title: 'Capex Opex Both Required',
      sub: 'Opex: Yes · Capex: Yes',
      tag: 'Strategic Capital Investment',
      gaps: 196,
      manDays: 2940,
      riskCutPct: 17,
      opex: 3283000,
      capex: 6860000,
      color: '#ef4444',
      skill: 'L3 Architecture & Procurement',
      desc: 'Major architecture deployments, hardware/appliance procurement, and capital infrastructure investment.',
      splits: { qw: 0, lh: 0, bb: 197, bg: 24 }
    }
  };

  // Tab 2: Prioritization Strategy quadrants
  protected barZones: BarZoneItem[] = [
    { id: 'qw', name: 'Quick Wins', icon: '⚡', sub: 'Low Effort · High Risk', gaps: 184, pct: 16, riskCutPct: 28, manDays: 276, totalCost: 0, color: '#10b981', textColor: '#34d399' },
    { id: 'lh', name: 'Low-Hanging', icon: '🫗', sub: 'Low Effort · Low Risk', gaps: 76, pct: 7, riskCutPct: 8, manDays: 114, totalCost: 0, color: '#f59e0b', textColor: '#fbbf24' },
    { id: 'bb', name: 'Big Bets', icon: '◎', sub: 'High Effort · High Risk', gaps: 774, pct: 66, riskCutPct: 56, manDays: 6120, totalCost: 14031450, color: '#ef4444', textColor: '#f87171' },
    { id: 'bg', name: 'Backlog', icon: '🗓', sub: 'High Effort · Low Risk', gaps: 137, pct: 11, riskCutPct: 8, manDays: 1110, totalCost: 1872000, color: '#64748b', textColor: '#94a3b8' }
  ];

  protected get totalSelfSufficientPct(): number {
    return this.costCategories.autonomous.riskCutPct;
  }

  protected get quickWinsZone(): BarZoneItem | undefined {
    return this.barZones.find(z => z.id === 'qw');
  }

  protected get bigBetsZone(): BarZoneItem | undefined {
    return this.barZones.find(z => z.id === 'bb');
  }

  protected get quickWinsRiskPct(): number {
    return this.quickWinsZone?.riskCutPct ?? 28;
  }

  protected get quickWinsManDays(): number {
    return this.quickWinsZone?.manDays ?? 276;
  }

  protected get bigBetsRiskPct(): number {
    return this.bigBetsZone?.riskCutPct ?? 56;
  }

  protected get bigBetsGaps(): number {
    return this.bigBetsZone?.gaps ?? 774;
  }

  ngOnInit(): void {
    this.loadPriorityData();
  }

  protected onScopeChanged(scope: { domain: string; tech: string; label: string }): void {
    this.selectedDomain = scope.domain;
    this.selectedTech = scope.tech;
    this.loadPriorityData();
  }

  protected formatCurrency(val: number): string {
    if (!val || val === 0) return '$0';
    if (val >= 1000000) {
      return `$${(val / 1000000).toFixed(1)}M`;
    }
    if (val >= 1000) {
      return `$${Math.round(val / 1000)}k`;
    }
    return `$${val}`;
  }

  protected getCategorySplits(cat: CostCategoryItem): { id: string; name: string; icon: string; gaps: number; pct: number; color: string }[] {
    if (!cat || !cat.splits) return [];
    const defs = [
      { id: 'qw', name: 'Quick Wins', icon: '⚡', color: '#10b981' },
      { id: 'lh', name: 'Low-Hanging', icon: '🫗', color: '#f59e0b' },
      { id: 'bb', name: 'Big Bets', icon: '◎', color: '#ef4444' },
      { id: 'bg', name: 'Backlog', icon: '🗓', color: '#64748b' }
    ];
    const total = cat.gaps || 1;
    return defs
      .map(d => {
        const g = (cat.splits as any)[d.id] || 0;
        const pct = Math.round((g / total) * 100);
        return {
          id: d.id,
          name: d.name,
          icon: d.icon,
          gaps: g,
          pct,
          color: d.color
        };
      })
      .filter(s => s.gaps > 0);
  }

  private loadPriorityData(): void {
    const params = new URLSearchParams();
    if (this.selectedTech && this.selectedTech !== 'All') {
      params.set('tech', this.selectedTech);
    }
    if (this.selectedDomain && this.selectedDomain !== 'All') {
      params.set('domain', this.selectedDomain);
    }
    const query = params.toString() ? `?${params.toString()}` : '';
    this.http.get<any>(`${BASE_URL}/executive-dashboard/priority-focus${query}`).subscribe({
      next: (res) => {
        // 1. Cost categories (Tab 1)
        if (res && res.cost_categories) {
          const cc = res.cost_categories;
          if (cc.autonomous) {
            this.costCategories.autonomous = {
              ...this.costCategories.autonomous,
              ...cc.autonomous,
              manDays: cc.autonomous.man_days ?? cc.autonomous.manDays ?? this.costCategories.autonomous.manDays,
              riskCutPct: cc.autonomous.risk_cut_pct ?? cc.autonomous.riskCutPct ?? this.costCategories.autonomous.riskCutPct,
              splits: cc.autonomous.splits ?? cc.autonomous.quadrant_split ?? this.costCategories.autonomous.splits
            };
          }
          if (cc.cost_approval) {
            this.costCategories.cost_approval = {
              ...this.costCategories.cost_approval,
              ...cc.cost_approval,
              manDays: cc.cost_approval.man_days ?? cc.cost_approval.manDays ?? this.costCategories.cost_approval.manDays,
              riskCutPct: cc.cost_approval.risk_cut_pct ?? cc.cost_approval.riskCutPct ?? this.costCategories.cost_approval.riskCutPct,
              splits: cc.cost_approval.splits ?? cc.cost_approval.quadrant_split ?? this.costCategories.cost_approval.splits
            };
          }
          if (cc.capex_opex) {
            this.costCategories.capex_opex = {
              ...this.costCategories.capex_opex,
              ...cc.capex_opex,
              manDays: cc.capex_opex.man_days ?? cc.capex_opex.manDays ?? this.costCategories.capex_opex.manDays,
              riskCutPct: cc.capex_opex.risk_cut_pct ?? cc.capex_opex.riskCutPct ?? this.costCategories.capex_opex.riskCutPct,
              splits: cc.capex_opex.splits ?? cc.capex_opex.quadrant_split ?? this.costCategories.capex_opex.splits
            };
          }
        }

        // 2. Prioritization strategy quadrants (Tab 2)
        if (res && res.quadrants && res.quadrants.length > 0) {
          this.barZones = res.quadrants.map((q: any) => ({
            id: q.id,
            name: q.name,
            icon: q.icon,
            sub: q.sub,
            gaps: q.gaps,
            pct: q.pct,
            riskCutPct: q.riskCutPct ?? q.risk_cut_pct ?? q.pct,
            manDays: q.manDays ?? q.man_days ?? 0,
            totalCost: q.totalCost ?? q.total_cost ?? (Number(q.opex || 0) + Number(q.capex || 0)),
            color: q.color,
            textColor: q.textColor
          }));
        }
      },
      error: () => {
        // Retain baseline data
      }
    });
  }
}
