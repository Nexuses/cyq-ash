import { CommonModule } from '@angular/common';
import { HttpClient } from '@angular/common/http';
import { Component, OnInit, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { BASE_URL } from '../../constants';

export interface BurnDownRoleItem {
  id: 'light' | 'moderate' | 'project';
  label: string;
  gaps: number;
  riskCutPct: number;
  manDays: number;
  color: string;
}

export interface SkillLevelItem {
  id: string;
  label: string;
  sub: string;
  gaps: number;
  manDays: number;
  riskCutPct: number;
  color: string;
  availableEngineers?: number | string | null;
  splits?: {
    qw?: number;
    lh?: number;
    bb?: number;
    bg?: number;
  };
}

export interface ConfigCategoryItem {
  name: string;
  gaps: number;
  manDays: number;
  riskCutPct: number;
  color: string;
  skillSplit?: {
    l1?: number;
    l2?: number;
    l3?: number;
  };
  splits?: {
    qw?: number;
    lh?: number;
    bb?: number;
    bg?: number;
  };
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

export interface DomainNode {
  name: string;
  expanded: boolean;
  technologies: {
    code: string;
    label: string;
  }[];
}

@Component({
  selector: 'app-operational-gap-analysis-widget',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <section class="oga-shell">
      <div class="oga-layout-grid">
        <!-- LEFT PANEL: Domains & Technologies Accordion Tree -->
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
              type="button"
              class="all-scope-btn"
              [class.active]="!selectedDomain"
              (click)="clearScope()"
              title="View all domains"
            >
              All
            </button>
          </div>

          <div class="dtp-tree">
            <div class="domain-node" *ngFor="let d of domainNodes">
              <div
                class="domain-row"
                [class.domain-active]="selectedDomain === d.name && (!selectedTech || selectedTech === 'All')"
                (click)="selectDomain(d)"
              >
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

              <div class="tech-sublist" *ngIf="d.expanded">
                <div
                  class="tech-row"
                  *ngFor="let t of d.technologies"
                  [class.tech-active]="selectedDomain === d.name && selectedTech === t.code"
                  (click)="selectTech(d, t, $event)"
                >
                  <span class="tech-dot"></span>
                  <span class="tech-name">{{ t.label }}</span>
                  <span class="tech-count-badge">{{ countGapsForTech(d.name, t.code) }}</span>
                </div>
              </div>
            </div>
          </div>
        </aside>

        <!-- RIGHT PANEL: Main Operational Gap Analysis Widget Card -->
        <main class="oga-main-card">
          <!-- Header -->
          <header class="oga-header">
            <div class="oga-header-left">
              <div class="badge-row">
                <span class="pulse-indicator"></span>
                <span class="sub-badge">Operational Gap Analysis</span>
              </div>
              <h2 class="widget-title">Operational Gap Analysis</h2>
            </div>

            <div class="oga-scope-badge">
              <span class="osb-lbl">Scope:</span>
              <span class="osb-val">{{ currentScopeLabel }}</span>
              <span class="osb-count">({{ totalOpenGaps }} Gaps)</span>
            </div>
          </header>

          <!-- Verdict Banner -->
          <div class="verdict-banner">
            <div class="vb-icon-box">
              <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="#10b981" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
                <polyline points="20 6 9 17 4 12"></polyline>
              </svg>
            </div>
            <div class="vb-content">
              <div class="vb-title">Operational Verdict</div>
              <div class="vb-text" *ngIf="activeTab === 'strategy'">
                Prioritizing <span class="pill-inline text-green">⚡ Quick Wins</span> delivers an immediate <strong class="text-green">{{ quickWinsRiskPct }}%</strong> risk reduction in just <strong class="text-cyan">{{ quickWinsManDays }}</strong> man-days at $0 cost. The remaining <strong class="text-red">{{ bigBetsRiskPct }}%</strong> of risk sits in <span class="pill-inline text-red">◎ Big Bets</span> ({{ bigBetsGaps }} gaps) requiring project resource allocation.
              </div>
              <div class="vb-text" *ngIf="activeTab !== 'strategy'">
                Your internal team can retire <strong class="text-green">{{ totalSelfSufficientPct }}%</strong> of open risk autonomously.
                The remaining <strong class="text-red">{{ costCategories.capex_opex.riskCutPct }}%</strong> requires architecture governance and executive capital sign-off.
              </div>
            </div>
          </div>

          <!-- 5-STEP SLIDING TOGGLE TAB BAR -->
          <div class="oga-toggle-wrap">
            <div class="oga-toggle-bar">
              <!-- Sliding Indicator Pill -->
              <div
                class="oga-toggle-pill"
                [class.pos-cost]="activeTab === 'cost'"
                [class.pos-strategy]="activeTab === 'strategy'"
                [class.pos-effort]="activeTab === 'effort'"
                [class.pos-skill]="activeTab === 'skill'"
                [class.pos-config]="activeTab === 'config'"
              ></div>

              <button
                type="button"
                class="oga-toggle-btn"
                [class.active]="activeTab === 'cost'"
                (click)="activeTab = 'cost'"
              >
                Cost of Remediation
              </button>

              <button
                type="button"
                class="oga-toggle-btn"
                [class.active]="activeTab === 'strategy'"
                (click)="activeTab = 'strategy'"
              >
                Prioritization Strategy
              </button>

              <button
                type="button"
                class="oga-toggle-btn"
                [class.active]="activeTab === 'effort'"
                (click)="activeTab = 'effort'"
              >
                Effort
              </button>

              <button
                type="button"
                class="oga-toggle-btn"
                [class.active]="activeTab === 'skill'"
                (click)="activeTab = 'skill'"
              >
                Skill Levels
              </button>

              <button
                type="button"
                class="oga-toggle-btn"
                [class.active]="activeTab === 'config'"
                (click)="activeTab = 'config'"
              >
                Config Category
              </button>
            </div>
          </div>

          <!-- =============================================================== -->
          <!-- TAB 1: Cost of Remediation (3 divs side-by-side)                 -->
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
            <div class="burn-viz-section">
              <div class="bbar-track">
                <div
                  *ngFor="let zone of barZones"
                  class="bseg"
                  [style.width.%]="zone.pct"
                  [style.background]="zone.color"
                  [title]="zone.name + ': ' + zone.pct + '% (' + zone.gaps + ' gaps)'"
                >
                  <span class="bseg-label" *ngIf="zone.pct >= 4">
                    {{ zone.pct }}%
                  </span>
                </div>
              </div>
            </div>

            <div class="quad-cards-grid">
              <div
                *ngFor="let zone of barZones"
                class="quad-card"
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

                <div class="qc-sub-badge">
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
                  <div class="qc-field-row qc-field-cost" *ngIf="zone.totalCost !== undefined">
                    <span class="qf-lbl">total cost:</span>
                    <span class="qf-val" [style.color]="zone.color"><strong>{{ formatCurrency(zone.totalCost) }}</strong></span>
                  </div>
                </div>
              </div>
            </div>
          </div>

          <!-- =============================================================== -->
          <!-- TAB 3: Effort (Light, Moderate, Project)                          -->
          <!-- =============================================================== -->
          <div class="tab-panel tab-effort-panel" *ngIf="activeTab === 'effort'">
            <div class="ownership-cards-grid">
              <div class="owner-card" *ngFor="let role of roles">
                <div class="oc-top">
                  <div class="oc-icon-box">
                    <svg *ngIf="role.id === 'light'" viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                      <polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"></polygon>
                    </svg>
                    <svg *ngIf="role.id === 'moderate'" viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                      <path d="M14.7 6.3a4 4 0 0 0-5.4 5.4L3 18l3 3 6.3-6.3a4 4 0 0 0 5.4-5.4l-2.5 2.5-2.5-.7-.7-2.5z"></path>
                    </svg>
                    <svg *ngIf="role.id === 'project'" viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                      <rect x="3" y="3" width="18" height="18" rx="2"></rect>
                      <path d="M9 3v18"></path>
                    </svg>
                  </div>

                  <div class="oc-pct-box">
                    <div class="oc-pct-val" [style.color]="role.color">{{ role.manDays }}</div>
                    <div class="oc-pct-lbl">man-days</div>
                  </div>
                </div>

                <div class="oc-name">{{ role.label }}</div>
                <div class="oc-meta">
                  <span>{{ role.gaps }} gaps</span>
                  &middot;
                  <span class="risk-cut-tag-red">{{ role.riskCutPct }}% risk cut</span>
                </div>
              </div>
            </div>
          </div>

          <!-- =============================================================== -->
          <!-- TAB 4: Skill Levels (L1 / L2 / L3)                               -->
          <!-- =============================================================== -->
          <div class="tab-panel tab-skill-panel" *ngIf="activeTab === 'skill'">
            <div class="ownership-cards-grid">
              <div class="owner-card" *ngFor="let sk of skillLevels">
                <div class="oc-top">
                  <div class="oc-icon-box">
                    <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                      <path d="M16 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"></path>
                      <circle cx="8.5" cy="7" r="4"></circle>
                      <polyline points="17 11 19 13 23 9"></polyline>
                    </svg>
                  </div>

                  <div class="oc-pct-box">
                    <div class="oc-pct-val" [style.color]="sk.color">{{ sk.manDays }}</div>
                    <div class="oc-pct-lbl">man-days</div>
                  </div>
                </div>

                <div class="oc-name">{{ sk.label }}</div>
                <div class="oc-meta">
                  <span>{{ sk.gaps }} gaps</span>
                  &middot;
                  <span class="risk-cut-tag-red">{{ sk.riskCutPct }}% risk cut</span>
                </div>

                <!-- Available Engineers in DB -->
                <div class="oc-engineers-bar">
                  <span class="oeb-lbl">Available in DB:</span>
                  <span class="oeb-val" [class.text-muted]="sk.availableEngineers === 'NA'">
                    {{ (sk.availableEngineers !== null && sk.availableEngineers !== undefined && sk.availableEngineers !== '') ? sk.availableEngineers : 'NA' }}
                  </span>
                </div>

                <!-- Priority Split (Quick Wins, Low-Hanging, Big Bets, Backlog tags) -->
                <div class="cc-split-wrap" *ngIf="getSkillSplits(sk).length > 0">
                  <div class="cc-split-header">
                    <span class="cc-split-lbl">Priority Split</span>
                  </div>
                  <div class="cc-split-chips">
                    <div
                      *ngFor="let s of getSkillSplits(sk)"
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
          <!-- TAB 5: Config Category (Config Category-wise Effort in Man-Days)  -->
          <!-- =============================================================== -->
          <div class="tab-panel tab-config-panel" *ngIf="activeTab === 'config'">
            <div class="config-cards-grid">
              <div class="config-card" *ngFor="let cat of configCategories">
                <div class="cf-top">
                  <div class="cf-name-wrap">
                    <span class="cf-name">{{ cat.name }}</span>
                  </div>
                  <div class="cf-stat-box">
                    <div class="cf-val text-cyan">{{ getCategoryManDays(cat) }}</div>
                    <div class="cf-lbl">{{ totalAvailableEngineers > 0 ? ('days / ' + totalAvailableEngineers + ' eng') : 'man-days' }}</div>
                  </div>
                </div>

                <div class="cf-meta">
                  <span class="cf-gaps">{{ cat.gaps }} gaps</span>
                  &middot;
                  <span class="risk-cut-tag-red">{{ cat.riskCutPct }}% risk cut</span>
                  <span *ngIf="totalAvailableEngineers > 0" class="text-muted" style="font-size: 11px;">
                    &middot; ({{ cat.manDays }} total md)
                  </span>
                </div>

                <!-- Skill Split (L1 / L2 / L3) -->
                <div class="cc-split-wrap" *ngIf="getConfigSkillSplits(cat).length > 0">
                  <div class="cc-split-header">
                    <span class="cc-split-lbl">Skill Split</span>
                  </div>
                  <div class="cc-split-chips">
                    <div
                      *ngFor="let s of getConfigSkillSplits(cat)"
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

                <!-- Priority Split (Quick Wins, Low-Hanging, Big Bets, Backlog tags) -->
                <div class="cc-split-wrap" *ngIf="getConfigPrioritySplits(cat).length > 0">
                  <div class="cc-split-header">
                    <span class="cc-split-lbl">Priority Split</span>
                  </div>
                  <div class="cc-split-chips">
                    <div
                      *ngFor="let s of getConfigPrioritySplits(cat)"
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
        </main>
      </div>
    </section>
  `,
  styles: [`
    :host {
      display: block;
      font-family: 'Manrope', -apple-system, BlinkMacSystemFont, sans-serif;
      color: #f1f5f9;
    }

    .oga-shell {
      padding: 0;
      background: transparent;
    }

    .oga-layout-grid {
      display: grid;
      grid-template-columns: 280px 1fr;
      gap: 20px;
      align-items: flex-start;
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

    .all-scope-btn {
      background: rgba(56, 189, 248, 0.15);
      border: 1px solid rgba(56, 189, 248, 0.3);
      color: #38bdf8;
      font-size: 11px;
      font-weight: 800;
      padding: 2px 8px;
      border-radius: 6px;
      cursor: pointer;
      transition: all 0.15s ease;
    }

    .all-scope-btn.active, .all-scope-btn:hover {
      background: #38bdf8;
      color: #030a14;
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
      border-left: 2.5px solid #38bdf8;
    }

    .tech-dot {
      width: 5px;
      height: 5px;
      border-radius: 50%;
      background: #38bdf8;
      opacity: 0.6;
    }

    .tech-name {
      flex: 1;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }

    .tech-count-badge {
      font-size: 9.5px;
      font-weight: 700;
      color: #94a3b8;
    }

    /* RIGHT MAIN CARD */
    .oga-main-card {
      background: #050505;
      border: 1px solid rgba(255, 255, 255, 0.08);
      border-radius: 24px;
      box-shadow: inset 0 0 0 1px rgba(255, 255, 255, 0.04), 0 20px 48px rgba(0, 0, 0, 0.4);
      padding: 24px 28px;
    }

    .oga-header {
      display: flex;
      justify-content: space-between;
      align-items: flex-start;
      gap: 20px;
      margin-bottom: 20px;
      flex-wrap: wrap;
    }

    .oga-header-left {
      flex: 1;
      min-width: 260px;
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

    .oga-scope-badge {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      background: rgba(56, 189, 248, 0.1);
      border: 1px solid rgba(56, 189, 248, 0.25);
      padding: 6px 14px;
      border-radius: 12px;
      font-size: 12px;
    }

    .osb-lbl { color: #94a3b8; font-weight: 700; }
    .osb-val { color: #38bdf8; font-weight: 800; }
    .osb-count { color: #ffffff; font-weight: 800; }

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

    /* 5-STEP SLIDING TOGGLE TAB BAR */
    .oga-toggle-wrap {
      display: flex;
      justify-content: flex-start;
      margin-bottom: 22px;
      border-bottom: 1px solid rgba(255, 255, 255, 0.08);
      padding-bottom: 14px;
      overflow-x: auto;
    }

    .oga-toggle-bar {
      position: relative;
      display: inline-flex;
      background: #08111d;
      border: 1.5px solid rgba(56, 189, 248, 0.3);
      border-radius: 999px;
      padding: 4px;
      box-shadow: inset 0 2px 8px rgba(0, 0, 0, 0.6);
      width: 780px;
      min-width: 680px;
      max-width: 100%;
    }

    .oga-toggle-pill {
      position: absolute;
      top: 4px;
      bottom: 4px;
      left: 4px;
      width: calc((100% - 8px) / 5);
      background: linear-gradient(135deg, #0284c7 0%, #38bdf8 100%);
      border-radius: 999px;
      transition: transform 0.28s cubic-bezier(0.4, 0, 0.2, 1);
      box-shadow: 0 2px 12px rgba(56, 189, 248, 0.45);
      pointer-events: none;
      z-index: 1;
    }

    .oga-toggle-pill.pos-cost { transform: translateX(0%); }
    .oga-toggle-pill.pos-strategy { transform: translateX(100%); }
    .oga-toggle-pill.pos-effort { transform: translateX(200%); }
    .oga-toggle-pill.pos-skill { transform: translateX(300%); }
    .oga-toggle-pill.pos-config { transform: translateX(400%); }

    .oga-toggle-btn {
      position: relative;
      z-index: 2;
      flex: 1;
      border: none;
      background: transparent;
      color: #94a3b8;
      font-size: 13px;
      font-weight: 800;
      padding: 9px 12px;
      border-radius: 999px;
      cursor: pointer;
      transition: color 0.2s ease;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      white-space: nowrap;
      user-select: none;
    }

    .oga-toggle-btn:hover {
      color: #ffffff;
    }

    .oga-toggle-btn.active {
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

    /* Cost Cards */
    .cost-cards-grid {
      display: grid;
      grid-template-columns: repeat(3, 1fr);
      gap: 18px;
    }

    .cost-card {
      background: #08111d;
      border: 1px solid rgba(56, 189, 248, 0.2);
      border-top: 3.5px solid #38bdf8;
      border-radius: 18px;
      padding: 22px;
      display: flex;
      flex-direction: column;
      transition: all 0.2s ease;
      box-shadow: 0 8px 24px rgba(0, 0, 0, 0.3);
    }

    .cost-card-auto {
      border-top-color: #10b981;
    }
    .cost-card-approval {
      border-top-color: #f59e0b;
    }
    .cost-card-both {
      border-top-color: #ef4444;
    }

    .pill-inline {
      display: inline-block;
      padding: 1px 7px;
      border-radius: 6px;
      font-size: 12px;
      font-weight: 800;
      background: rgba(255, 255, 255, 0.08);
      vertical-align: baseline;
    }

    .cost-card:hover {
      background: rgba(8, 17, 29, 0.95);
      border-color: rgba(56, 189, 248, 0.45);
      transform: translateY(-2px);
    }

    .cc-header {
      display: flex;
      justify-content: space-between;
      align-items: flex-start;
      gap: 10px;
      margin-bottom: 6px;
    }

    .cc-title {
      margin: 4px 0 8px 0;
      font-size: 17px;
      font-weight: 800;
      color: #ffffff;
      line-height: 1.3;
    }

    .cc-sub-text {
      font-size: 13px;
      font-weight: 700;
      color: #94a3b8;
      margin: 0 0 16px 0;
      line-height: 1.4;
    }

    .cc-stat-box { text-align: right; }
    .cc-pct-val { font-size: 28px; font-weight: 900; line-height: 1; }
    .cc-pct-lbl { font-size: 10px; font-weight: 800; color: #8b949e; text-transform: uppercase; }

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

    .cm-lbl { color: #94a3b8; font-weight: 600; }
    .cm-val { font-weight: 700; text-align: right; }

    /* Strategy Bar & Quads */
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
      border: 1px solid rgba(56, 189, 248, 0.2);
      border-top: 3.5px solid #38bdf8;
      border-radius: 16px;
      padding: 18px;
      display: flex;
      flex-direction: column;
      gap: 8px;
      transition: all 0.2s ease;
    }

    .quad-card:hover {
      background: rgba(8, 17, 29, 0.95);
      border-color: rgba(56, 189, 248, 0.45);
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

    .qc-icon { font-size: 16px; }
    .qc-name { font-size: 15px; font-weight: 800; color: #ffffff; }

    .qc-pct-box { text-align: right; }
    .qc-pct-val { font-size: 26px; font-weight: 900; line-height: 1; }
    .qc-pct-lbl { font-size: 9.5px; font-weight: 800; color: #8b949e; text-transform: uppercase; }

    .qc-sub-badge {
      font-size: 11px;
      font-weight: 700;
      padding: 2px 8px;
      border-radius: 6px;
      border: 1px solid rgba(56, 189, 248, 0.25);
      background: rgba(56, 189, 248, 0.08);
      color: #94a3b8;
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

    /* Effort & Skill Cards Grid */
    .ownership-cards-grid {
      display: grid;
      grid-template-columns: repeat(3, 1fr);
      gap: 18px;
    }

    .owner-card {
      background: #08111d;
      border: 1px solid rgba(56, 189, 248, 0.2);
      border-top: 3.5px solid #38bdf8;
      border-radius: 18px;
      padding: 22px;
      transition: all 0.2s ease;
      display: flex;
      flex-direction: column;
    }

    .owner-card:hover {
      background: rgba(8, 17, 29, 0.95);
      border-color: rgba(56, 189, 248, 0.45);
      transform: translateY(-2px);
    }

    .oc-top {
      display: flex;
      justify-content: space-between;
      align-items: center;
      margin-bottom: 12px;
    }

    .oc-icon-box {
      width: 40px;
      height: 40px;
      border-radius: 12px;
      background: rgba(56, 189, 248, 0.1);
      border: 1px solid rgba(56, 189, 248, 0.25);
      color: #38bdf8;
      display: flex;
      align-items: center;
      justify-content: center;
    }

    .oc-pct-box { text-align: right; }
    .oc-pct-val { font-size: 28px; font-weight: 900; line-height: 1; }
    .oc-pct-lbl { font-size: 10px; font-weight: 800; color: #8b949e; text-transform: uppercase; }

    .oc-name {
      font-size: 18px;
      font-weight: 800;
      color: #ffffff;
      margin-bottom: 8px;
    }

    .oc-meta {
      font-size: 13px;
      color: #cbd5e1;
      font-weight: 700;
      display: flex;
      align-items: center;
      gap: 7px;
    }

    .oc-engineers-bar {
      margin-top: 10px;
      display: flex;
      align-items: center;
      justify-content: space-between;
      background: rgba(255, 255, 255, 0.03);
      border: 1px solid rgba(255, 255, 255, 0.08);
      border-radius: 8px;
      padding: 6px 10px;
      font-size: 12px;
    }

    .oeb-lbl {
      color: #94a3b8;
      font-weight: 600;
    }

    .oeb-val {
      font-weight: 800;
      color: #38bdf8;
    }

    /* Priority Split in Skill / Cost Cards */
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

    /* Tab 5: Config Category Grid */
    .config-cards-grid {
      display: grid;
      grid-template-columns: repeat(3, 1fr);
      gap: 16px;
    }

    .config-card {
      background: #08111d;
      border: 1px solid rgba(56, 189, 248, 0.2);
      border-top: 3.5px solid #38bdf8;
      border-radius: 16px;
      padding: 18px 20px;
      display: flex;
      flex-direction: column;
      gap: 10px;
      transition: all 0.2s ease;
    }

    .config-card:hover {
      background: rgba(8, 17, 29, 0.95);
      border-color: rgba(56, 189, 248, 0.45);
      transform: translateY(-2px);
    }

    .cf-top {
      display: flex;
      justify-content: space-between;
      align-items: flex-start;
      gap: 10px;
    }

    .cf-name-wrap {
      display: flex;
      align-items: center;
      gap: 8px;
      flex: 1;
    }

    .cf-name {
      font-size: 15px;
      font-weight: 800;
      color: #ffffff;
      line-height: 1.3;
    }

    .cf-stat-box {
      text-align: right;
      flex-shrink: 0;
    }

    .cf-val {
      font-size: 24px;
      font-weight: 900;
      line-height: 1;
    }

    .cf-lbl {
      font-size: 9.5px;
      font-weight: 800;
      color: #8b949e;
      text-transform: uppercase;
      letter-spacing: 0.05em;
    }

    .cf-meta {
      font-size: 12.5px;
      color: #cbd5e1;
      font-weight: 700;
      display: flex;
      align-items: center;
      gap: 8px;
      border-top: 1px solid rgba(255, 255, 255, 0.05);
      padding-top: 10px;
    }

    .cf-gaps {
      color: #f1f5f9;
    }

    /* Risk cut tag universally styled in Red */
    .risk-cut-tag-red {
      font-size: 11.5px;
      font-weight: 800;
      color: #f87171 !important;
      background: rgba(239, 68, 68, 0.12) !important;
      border: 1px solid rgba(239, 68, 68, 0.35) !important;
      padding: 2px 7px;
      border-radius: 6px;
      display: inline-block;
    }

    /* Common utility colors */
    .text-green { color: #34d399 !important; }
    .text-amber { color: #fbbf24 !important; }
    .text-red   { color: #f87171 !important; }
    .text-cyan  { color: #38bdf8 !important; }
    .text-white { color: #ffffff !important; }
    .text-muted { color: #94a3b8 !important; }

    @media (max-width: 1100px) {
      .oga-layout-grid {
        grid-template-columns: 1fr;
      }
      .config-cards-grid {
        grid-template-columns: repeat(2, 1fr);
      }
      .cost-cards-grid,
      .ownership-cards-grid {
        grid-template-columns: 1fr;
      }
      .quad-cards-grid {
        grid-template-columns: repeat(2, 1fr);
      }
    }

    @media (max-width: 600px) {
      .config-cards-grid,
      .quad-cards-grid {
        grid-template-columns: 1fr;
      }
    }
  `]
})
export class OperationalGapAnalysisWidgetComponent implements OnInit {
  private http = inject(HttpClient);

  protected activeTab: 'cost' | 'strategy' | 'effort' | 'skill' | 'config' = 'cost';

  protected selectedDomain = '';
  protected selectedTech = '';
  protected selectedTechLabel = '';
  protected totalOpenGaps = 0;

  // Domain & Technology Tree Structure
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

  // Tab 1: Cost of Remediation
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
      desc: '',
      splits: { qw: 184, lh: 76, bb: 0, bg: 0 }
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
      desc: '',
      splits: { qw: 0, lh: 0, bb: 624, bg: 91 }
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
      desc: '',
      splits: { qw: 0, lh: 0, bb: 150, bg: 46 }
    }
  };

  // Tab 2: Prioritization Strategy
  protected barZones: BarZoneItem[] = [
    { id: 'qw', name: 'Quick Wins', icon: '⚡', sub: 'Low Effort · High Risk', gaps: 184, pct: 16, riskCutPct: 28, manDays: 276, totalCost: 0, color: '#10b981', textColor: '#34d399' },
    { id: 'lh', name: 'Low-Hanging', icon: '🫗', sub: 'Low Effort · Low Risk', gaps: 76, pct: 7, riskCutPct: 8, manDays: 114, totalCost: 0, color: '#f59e0b', textColor: '#fbbf24' },
    { id: 'bb', name: 'Big Bets', icon: '◎', sub: 'High Effort · High Risk', gaps: 774, pct: 66, riskCutPct: 56, manDays: 6120, totalCost: 14031450, color: '#ef4444', textColor: '#f87171' },
    { id: 'bg', name: 'Backlog', icon: '🗓', sub: 'High Effort · Low Risk', gaps: 137, pct: 11, riskCutPct: 8, manDays: 1110, totalCost: 1872000, color: '#64748b', textColor: '#94a3b8' }
  ];

  // Tab 3: Effort Roles
  protected lightRole: BurnDownRoleItem = {
    id: 'light',
    label: 'Light',
    gaps: 260,
    riskCutPct: 22,
    manDays: 390,
    color: '#10b981'
  };

  protected moderateRole: BurnDownRoleItem = {
    id: 'moderate',
    label: 'Moderate',
    gaps: 715,
    riskCutPct: 61,
    manDays: 4290,
    color: '#f59e0b'
  };

  protected projectRole: BurnDownRoleItem = {
    id: 'project',
    label: 'Project',
    gaps: 196,
    riskCutPct: 17,
    manDays: 2940,
    color: '#ef4444'
  };

  // Tab 4: Skill Levels (L1 / L2 / L3)
  protected skillLevels: SkillLevelItem[] = [
    { id: 'l1', label: 'L1', sub: '', gaps: 193, manDays: 712, riskCutPct: 16, color: '#10b981', availableEngineers: 'NA', splits: { qw: 84, lh: 12, bb: 71, bg: 36 } },
    { id: 'l2', label: 'L2', sub: '', gaps: 725, manDays: 3954, riskCutPct: 62, color: '#38bdf8', availableEngineers: 'NA', splits: { qw: 70, lh: 61, bb: 509, bg: 57 } },
    { id: 'l3', label: 'L3', sub: '', gaps: 253, manDays: 2954, riskCutPct: 22, color: '#a855f7', availableEngineers: 'NA', splits: { qw: 6, lh: 6, bb: 226, bg: 31 } }
  ];

  // Tab 5: Config Category
  protected configCategories: ConfigCategoryItem[] = [];

  // Gap count cache by domain/tech
  private domainGapCounts: { [key: string]: number } = {};
  private techGapCounts: { [key: string]: number } = {};

  protected get roles(): BurnDownRoleItem[] {
    return [this.lightRole, this.moderateRole, this.projectRole];
  }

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

  protected get currentScopeLabel(): string {
    if (!this.selectedDomain) return 'All Domains (Enterprise)';
    if (!this.selectedTech || this.selectedTech === 'All') return this.selectedDomain;
    return `${this.selectedDomain} → ${this.selectedTechLabel || this.selectedTech}`;
  }

  ngOnInit(): void {
    this.loadPriorityData();
    this.loadOpenGapsCounts();
  }

  protected selectDomain(d: DomainNode): void {
    if (this.selectedDomain === d.name && !this.selectedTech) {
      d.expanded = !d.expanded;
    } else {
      this.selectedDomain = d.name;
      this.selectedTech = '';
      this.selectedTechLabel = '';
      d.expanded = true;
      this.loadPriorityData();
    }
  }

  protected toggleDomainExpanded(d: DomainNode, event: Event): void {
    event.stopPropagation();
    d.expanded = !d.expanded;
  }

  protected selectTech(d: DomainNode, t: { code: string; label: string }, event: Event): void {
    event.stopPropagation();
    this.selectedDomain = d.name;
    this.selectedTech = t.code;
    this.selectedTechLabel = t.label;
    this.loadPriorityData();
  }

  protected clearScope(): void {
    this.selectedDomain = '';
    this.selectedTech = '';
    this.selectedTechLabel = '';
    this.loadPriorityData();
  }

  public countGapsForDomain(domainName: string): number {
    return this.domainGapCounts[domainName.toLowerCase()] || 0;
  }

  public countGapsForTech(domainName: string, techCode: string): number {
    const key = `${domainName.toLowerCase()}_${techCode.toLowerCase()}`;
    return this.techGapCounts[key] || 0;
  }

  private loadOpenGapsCounts(): void {
    this.http.get<any>(`${BASE_URL}/executive-dashboard/open-gaps`).subscribe({
      next: (res) => {
        if (res && res.gaps) {
          this.domainGapCounts = {};
          this.techGapCounts = {};
          for (const g of res.gaps) {
            const dKey = (g.domain || '').toLowerCase();
            const tKey = `${dKey}_${(g.tech || '').toLowerCase()}`;
            this.domainGapCounts[dKey] = (this.domainGapCounts[dKey] || 0) + 1;
            this.techGapCounts[tKey] = (this.techGapCounts[tKey] || 0) + 1;
          }
          if (res.domain_nodes && res.domain_nodes.length > 0) {
            this.domainNodes = res.domain_nodes;
          }
        }
      },
      error: (err) => {
        console.warn('[OperationalGapAnalysis] Could not fetch gap counts:', err);
      }
    });
  }

  protected loadPriorityData(): void {
    let url = `${BASE_URL}/executive-dashboard/priority-focus`;
    const params: string[] = [];
    if (this.selectedTech && this.selectedTech !== 'All') {
      params.push(`tech=${encodeURIComponent(this.selectedTech)}`);
    }
    if (this.selectedDomain && this.selectedDomain !== 'All') {
      params.push(`domain=${encodeURIComponent(this.selectedDomain)}`);
    }
    if (params.length > 0) {
      url += '?' + params.join('&');
    }

    this.http.get<any>(url).subscribe({
      next: (res) => {
        if (res) {
          this.totalOpenGaps = res.open_gaps || 0;

          // 1. Roles (Effort)
          if (res.roles) {
            if (res.roles.light) {
              this.lightRole = {
                id: 'light',
                label: 'Light',
                gaps: res.roles.light.gaps ?? this.lightRole.gaps,
                riskCutPct: res.roles.light.risk_cut_pct ?? this.lightRole.riskCutPct,
                manDays: res.roles.light.man_days ?? this.lightRole.manDays,
                color: '#10b981'
              };
            }
            if (res.roles.moderate) {
              this.moderateRole = {
                id: 'moderate',
                label: 'Moderate',
                gaps: res.roles.moderate.gaps ?? this.moderateRole.gaps,
                riskCutPct: res.roles.moderate.risk_cut_pct ?? this.moderateRole.riskCutPct,
                manDays: res.roles.moderate.man_days ?? this.moderateRole.manDays,
                color: '#f59e0b'
              };
            }
            if (res.roles.project) {
              this.projectRole = {
                id: 'project',
                label: 'Project',
                gaps: res.roles.project.gaps ?? this.projectRole.gaps,
                riskCutPct: res.roles.project.risk_cut_pct ?? this.projectRole.riskCutPct,
                manDays: res.roles.project.man_days ?? this.projectRole.manDays,
                color: '#ef4444'
              };
            }
          }

          // 2. Cost Categories
          if (res.cost_categories) {
            const cc = res.cost_categories;
            this.costCategories = {
              autonomous: {
                ...this.costCategories.autonomous,
                ...cc.autonomous,
                riskCutPct: cc.autonomous.risk_cut_pct ?? this.costCategories.autonomous.riskCutPct,
                manDays: cc.autonomous.man_days ?? this.costCategories.autonomous.manDays,
                splits: cc.autonomous.splits ?? cc.autonomous.quadrant_split ?? this.costCategories.autonomous.splits
              },
              cost_approval: {
                ...this.costCategories.cost_approval,
                ...cc.cost_approval,
                riskCutPct: cc.cost_approval.risk_cut_pct ?? this.costCategories.cost_approval.riskCutPct,
                manDays: cc.cost_approval.man_days ?? this.costCategories.cost_approval.manDays,
                splits: cc.cost_approval.splits ?? cc.cost_approval.quadrant_split ?? this.costCategories.cost_approval.splits
              },
              capex_opex: {
                ...this.costCategories.capex_opex,
                ...cc.capex_opex,
                riskCutPct: cc.capex_opex.risk_cut_pct ?? this.costCategories.capex_opex.riskCutPct,
                manDays: cc.capex_opex.man_days ?? this.costCategories.capex_opex.manDays,
                splits: cc.capex_opex.splits ?? cc.capex_opex.quadrant_split ?? this.costCategories.capex_opex.splits
              }
            };
          }

          // 3. Quadrants (Prioritization Strategy)
          if (res.quadrants && res.quadrants.length > 0) {
            this.barZones = res.quadrants;
          }

          // 4. Skill Levels (L1 / L2 / L3)
          if (res.skill_levels && res.skill_levels.length > 0) {
            this.skillLevels = res.skill_levels.map((sk: any) => ({
              id: sk.id,
              label: sk.label,
              sub: sk.sub,
              gaps: sk.gaps,
              manDays: sk.man_days,
              riskCutPct: sk.risk_cut_pct,
              color: sk.color,
              availableEngineers: (sk.available_engineers !== undefined && sk.available_engineers !== null && sk.available_engineers !== '') ? sk.available_engineers : 'NA',
              splits: sk.splits ?? sk.quadrant_split
            }));
          }

          // 5. Config Categories
          if (res.config_categories && res.config_categories.length > 0) {
            this.configCategories = res.config_categories.map((c: any) => ({
              name: c.name,
              gaps: c.gaps,
              manDays: c.man_days,
              riskCutPct: c.risk_cut_pct,
              color: c.color,
              skillSplit: c.skill_split,
              splits: c.splits ?? c.quadrant_split
            }));
          }
        }
      },
      error: (err) => {
        console.warn('[OperationalGapAnalysis] Could not fetch priority data:', err);
      }
    });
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

  protected getSkillSplits(sk: SkillLevelItem): { id: string; name: string; icon: string; gaps: number; pct: number; color: string }[] {
    if (!sk.splits) return [];
    const defs = [
      { id: 'qw', name: 'Quick Wins', icon: '⚡', color: '#10b981' },
      { id: 'lh', name: 'Low-Hanging', icon: '🫗', color: '#f59e0b' },
      { id: 'bb', name: 'Big Bets', icon: '◎', color: '#ef4444' },
      { id: 'bg', name: 'Backlog', icon: '🗓', color: '#64748b' }
    ];
    const total = sk.gaps || 1;
    return defs
      .map(d => {
        const g = (sk.splits as any)[d.id] || 0;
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

  protected getConfigSkillSplits(cat: ConfigCategoryItem): { id: string; name: string; icon: string; gaps: number; pct: number; color: string }[] {
    if (!cat.skillSplit) return [];
    const defs = [
      { id: 'l1', name: 'L1 Ops', icon: '👤', color: '#10b981' },
      { id: 'l2', name: 'L2 Eng', icon: '⚙️', color: '#38bdf8' },
      { id: 'l3', name: 'L3 Arch', icon: '🛡️', color: '#a855f7' }
    ];
    const total = cat.gaps || 1;
    return defs
      .map(d => {
        const g = (cat.skillSplit as any)[d.id] || 0;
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

  protected getConfigPrioritySplits(cat: ConfigCategoryItem): { id: string; name: string; icon: string; gaps: number; pct: number; color: string }[] {
    if (!cat.splits) return [];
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

  protected get totalAvailableEngineers(): number {
    let count = 0;
    let hasCount = false;
    for (const sk of this.skillLevels) {
      if (typeof sk.availableEngineers === 'number' && sk.availableEngineers > 0) {
        count += sk.availableEngineers;
        hasCount = true;
      }
    }
    return hasCount ? count : 0;
  }

  protected getCategoryManDays(cat: ConfigCategoryItem): number {
    const eng = this.totalAvailableEngineers;
    if (eng > 0) {
      return Math.round((cat.manDays / eng) * 10) / 10;
    }
    return cat.manDays;
  }

  protected formatCurrency(val: number): string {
    if (!val || val === 0) return '$0';
    if (val >= 1_000_000) {
      return '$' + (val / 1_000_000).toFixed(1) + 'M';
    }
    if (val >= 1_000) {
      return '$' + Math.round(val / 1_000) + 'k';
    }
    return '$' + Math.round(val).toLocaleString('en-US');
  }
}
