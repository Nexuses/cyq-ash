import { CommonModule } from '@angular/common';
import { HttpClient } from '@angular/common/http';
import { Component, OnInit, OnDestroy, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Subscription } from 'rxjs';
import { BASE_URL } from '../../constants';
import { WidgetScopeService } from '../../services/widget-scope.service';

import { CyqScopeDropdownComponent } from './cyq-scope-dropdown.component';

interface DomainBreakdownItem {
  domain: string;
  domain_label: string;
  total: number;
  passed: number;
  value: number;
  color: string;
}

interface TechBreakdownItem {
  tech: string;
  tech_label: string;
  total: number;
  passed: number;
  value: number;
  color: string;
}

interface EnforcePolicyRow {
  label: string;
  value: number;
  passed: number;
  total: number;
  color: string;
  technologies?: TechBreakdownItem[];
  domains?: DomainBreakdownItem[];
}

@Component({
  selector: 'app-cyq-enforce-policy-tag-coverage',
  standalone: true,
  imports: [CommonModule, FormsModule, CyqScopeDropdownComponent],
  template: `
    <section class="shell">
      <article class="card">
        <header class="head">
          <div class="head-left">
            <h2>Enforce policy tag coverage</h2>
            <span>coverage by policy enforcement rule from tags · click icon to view contribution</span>
          </div>

          <div class="head-right-controls">
            <!-- Technology vs Domain Wide Toggle Pill -->
            <div class="view-toggle-wrap">
              <div class="view-toggle-pill">
                <button
                  type="button"
                  class="view-toggle-btn"
                  [class.active]="activeContributionView === 'technology'"
                  (click)="setContributionView('technology')"
                >
                  <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                    <rect x="2" y="3" width="20" height="14" rx="2" ry="2"></rect>
                    <line x1="8" y1="21" x2="16" y2="21"></line>
                    <line x1="12" y1="17" x2="12" y2="21"></line>
                  </svg>
                  <span>Technology</span>
                </button>
                <button
                  type="button"
                  class="view-toggle-btn"
                  [class.active]="activeContributionView === 'domain'"
                  (click)="setContributionView('domain')"
                >
                  <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                    <circle cx="12" cy="12" r="10"></circle>
                    <line x1="2" y1="12" x2="22" y2="12"></line>
                    <path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"></path>
                  </svg>
                  <span>Domain</span>
                </button>
              </div>
            </div>

            <!-- Staggered Scope Dropdown Filter -->
            <app-cyq-scope-dropdown
              [domain]="selectedDomain"
              [tech]="selectedTech"
              (scopeChanged)="onScopeChanged($event)"
            ></app-cyq-scope-dropdown>
          </div>
        </header>

        <!-- Dynamic Rows List with Expandable Contribution Breakdown -->
        <div class="bars-container" *ngIf="!loading">
          <div
            class="bar-group"
            *ngFor="let row of rows"
            [class.is-expanded]="isExpanded(row.label)"
          >
            <!-- Main Bar Row -->
            <div class="bar-row">
              <div class="bar-info-col">
                <div class="label-with-icon">
                  <!-- Small Icon Button to Expand Contribution -->
                  <button
                    type="button"
                    class="expand-icon-btn"
                    [class.active]="isExpanded(row.label)"
                    (click)="toggleExpand(row.label, $event)"
                    [title]="isExpanded(row.label) ? 'Collapse contribution' : ('Expand ' + activeContributionView + '-wise contribution')"
                  >
                    <svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
                      <polyline points="9 18 15 12 9 6"></polyline>
                    </svg>
                  </button>

                  <span class="bar-label" [title]="row.label">{{ row.label }}</span>
                </div>

                <span class="bar-meta" *ngIf="activeContributionView === 'technology'">
                  {{ row.passed }}/{{ row.total }} controls · {{ (row.technologies?.length || 1) }} tech{{ (row.technologies?.length || 1) > 1 ? 's' : '' }}
                </span>
                <span class="bar-meta" *ngIf="activeContributionView === 'domain'">
                  {{ row.passed }}/{{ row.total }} controls · {{ (row.domains?.length || 1) }} domain{{ (row.domains?.length || 1) > 1 ? 's' : '' }}
                </span>
              </div>

              <!-- Full 100% Track Container -->
              <div class="bar-track">
                <!-- Filled Section (0-100%) -->
                <div
                  class="bar-fill"
                  [style.width.%]="row.value"
                  [style.background]="getBarColor(row.value)"
                  [title]="row.label + ': ' + row.value + '% (' + row.passed + '/' + row.total + ' controls)'"
                >
                  <!-- Percentage written INSIDE on top of the filled section -->
                  <span *ngIf="row.value >= 12" class="fill-pct-text">
                    {{ row.value }}%
                  </span>
                </div>

                <!-- Outside fallback for very narrow fills -->
                <span *ngIf="row.value < 12" class="outside-pct-text" [style.color]="getBarColor(row.value)">
                  {{ row.value }}%
                </span>
              </div>
            </div>

            <!-- Contribution Drawer (Expanded Space) -->
            <div class="tech-drawer" *ngIf="isExpanded(row.label)">
              <div class="drawer-inner">
                <div class="drawer-header">
                  <div class="drawer-title-group">
                    <span class="drawer-tag">{{ activeContributionView === 'technology' ? 'Technology Contribution' : 'Domain Contribution' }}</span>
                    <span class="drawer-subtitle"><strong>{{ row.label }}</strong></span>
                  </div>
                  <span class="drawer-badge">
                    {{ activeContributionView === 'technology' ? ((row.technologies?.length || 0) + ' Technologies') : ((row.domains?.length || 0) + ' Domains') }}
                  </span>
                </div>

                <!-- Tech Cards Grid -->
                <div class="tech-cards-grid" *ngIf="activeContributionView === 'technology'">
                  <div
                    class="tech-contrib-card"
                    *ngFor="let tech of (row.technologies || [])"
                  >
                    <div class="tech-card-head">
                      <span class="tech-name" [title]="tech.tech_label || tech.tech">{{ tech.tech_label || tech.tech }}</span>
                      <span class="tech-mini-meta">{{ tech.passed }}/{{ tech.total }} controls</span>
                    </div>

                    <div class="tech-bar-wrap">
                      <div class="tech-bar-top">
                        <span class="tech-score-text" [style.color]="getBarColor(tech.value)">{{ tech.value }}%</span>
                      </div>
                      <div class="tech-mini-track">
                        <div
                          class="tech-mini-fill"
                          [style.width.%]="tech.value"
                          [style.background]="getBarColor(tech.value)"
                        ></div>
                      </div>
                    </div>
                  </div>
                </div>

                <!-- Domain Cards Grid -->
                <div class="tech-cards-grid" *ngIf="activeContributionView === 'domain'">
                  <div
                    class="tech-contrib-card"
                    *ngFor="let dom of (row.domains || [])"
                  >
                    <div class="tech-card-head">
                      <span class="tech-name" [title]="dom.domain_label || dom.domain">{{ dom.domain_label || dom.domain }}</span>
                      <span class="tech-mini-meta">{{ dom.passed }}/{{ dom.total }} controls</span>
                    </div>

                    <div class="tech-bar-wrap">
                      <div class="tech-bar-top">
                        <span class="tech-score-text" [style.color]="getBarColor(dom.value)">{{ dom.value }}%</span>
                      </div>
                      <div class="tech-mini-track">
                        <div
                          class="tech-mini-fill"
                          [style.width.%]="dom.value"
                          [style.background]="getBarColor(dom.value)"
                        ></div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div class="empty-state" *ngIf="!rows.length">
            No enforce policy tags recorded for this selection.
          </div>
        </div>

        <div class="loading-state" *ngIf="loading">
          <div class="spinner"></div>
          <span>Loading dynamic enforce policy data from database...</span>
        </div>
      </article>
    </section>
  `,
  styles: [`
    :host {
      display: block;
      font-family: "Manrope", "Segoe UI", sans-serif;
    }

    .shell {
      background: transparent;
      padding: 0;
    }

    .card {
      background: rgba(0, 0, 0, 0.5);
      border: 1px solid rgba(255, 255, 255, 0.08);
      border-radius: 24px;
      box-shadow: inset 0 0 0 1px rgba(255, 255, 255, 0.04), 0 16px 42px rgba(0, 0, 0, 0.24);
      padding: 24px 28px;
      min-height: 380px;
    }

    .head {
      display: flex;
      justify-content: space-between;
      align-items: center;
      gap: 16px;
      margin-bottom: 20px;
      padding-bottom: 14px;
      border-bottom: 1px solid rgba(255, 255, 255, 0.06);
      flex-wrap: wrap;
    }

    .head-left h2 {
      margin: 0;
      font-size: 20px;
      font-weight: 800;
      color: #0070B9;
      letter-spacing: -0.01em;
    }

    .head-left span {
      display: block;
      margin-top: 4px;
      color: #dbe8f7;
      font-size: 13px;
      font-weight: 600;
    }

    .head-right-controls {
      display: flex;
      align-items: center;
      gap: 12px;
      flex-wrap: wrap;
    }

    .view-toggle-wrap {
      display: inline-flex;
      align-items: center;
    }

    .view-toggle-pill {
      display: inline-flex;
      background: rgba(0, 0, 0, 0.45);
      border: 1px solid rgba(88, 166, 255, 0.25);
      border-radius: 999px;
      padding: 3px;
      gap: 3px;
      box-shadow: inset 0 1px 3px rgba(0, 0, 0, 0.4);
    }

    .view-toggle-btn {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      gap: 7px;
      padding: 7px 18px;
      min-width: 120px;
      border: none;
      border-radius: 999px;
      background: transparent;
      color: #9bb5ce;
      font-size: 12.5px;
      font-weight: 700;
      font-family: inherit;
      cursor: pointer;
      transition: all 0.22s cubic-bezier(0.4, 0, 0.2, 1);
      letter-spacing: 0.02em;
    }

    .view-toggle-btn:hover:not(.active) {
      color: #ffffff;
      background: rgba(255, 255, 255, 0.06);
    }

    .view-toggle-btn.active {
      background: linear-gradient(135deg, #0070B9 0%, #005088 100%);
      color: #ffffff;
      box-shadow: 0 2px 10px rgba(0, 112, 185, 0.45);
      font-weight: 800;
    }

    .view-toggle-btn svg {
      flex-shrink: 0;
    }

    .bars-container {
      display: flex;
      flex-direction: column;
      gap: 12px;
    }

    .bar-group {
      display: flex;
      flex-direction: column;
      border-radius: 14px;
      background: rgba(255, 255, 255, 0.015);
      border: 1px solid rgba(255, 255, 255, 0.04);
      transition: background 0.2s ease, border-color 0.2s ease, margin 0.25s ease;
      overflow: hidden;
    }

    .bar-group:hover {
      background: rgba(255, 255, 255, 0.03);
      border-color: rgba(255, 255, 255, 0.08);
    }

    .bar-group.is-expanded {
      background: rgba(7, 48, 74, 0.25);
      border-color: rgba(0, 112, 185, 0.35);
      box-shadow: 0 4px 20px rgba(0, 0, 0, 0.3);
    }

    .bar-row {
      display: grid;
      grid-template-columns: 240px 1fr;
      align-items: center;
      gap: 16px;
      padding: 12px 16px;
    }

    .bar-info-col {
      display: flex;
      flex-direction: column;
      gap: 4px;
      min-width: 0;
    }

    .label-with-icon {
      display: flex;
      align-items: center;
      gap: 8px;
      min-width: 0;
    }

    .expand-icon-btn {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      width: 22px;
      height: 22px;
      border-radius: 6px;
      background: rgba(0, 112, 185, 0.15);
      border: 1px solid rgba(88, 166, 255, 0.3);
      color: #58a6ff;
      cursor: pointer;
      padding: 0;
      flex-shrink: 0;
      transition: all 0.2s cubic-bezier(0.4, 0, 0.2, 1);
    }

    .expand-icon-btn:hover {
      background: rgba(0, 112, 185, 0.35);
      border-color: #58a6ff;
      color: #ffffff;
      transform: scale(1.08);
    }

    .expand-icon-btn.active {
      background: #0070B9;
      border-color: #58a6ff;
      color: #ffffff;
      transform: rotate(90deg);
      box-shadow: 0 0 10px rgba(0, 112, 185, 0.5);
    }

    .bar-label {
      font-size: 13.5px;
      font-weight: 700;
      color: #e6edf5;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }

    .bar-meta {
      font-size: 11px;
      color: #8b949e;
      font-weight: 600;
      padding-left: 30px;
    }

    .bar-track {
      position: relative;
      width: 100%;
      height: 32px;
      background: #1e293b;
      border: 1px solid rgba(255, 255, 255, 0.12);
      border-radius: 6px;
      overflow: hidden;
      display: flex;
      align-items: center;
      box-shadow: inset 0 2px 4px rgba(0, 0, 0, 0.25);
    }

    .bar-fill {
      height: 100%;
      background: #0070B9;
      display: flex;
      align-items: center;
      justify-content: flex-end;
      padding-right: 10px;
      border-radius: 4px 0 0 4px;
      transition: width 0.6s cubic-bezier(0.4, 0, 0.2, 1);
      position: relative;
    }

    .fill-pct-text {
      font-size: 12.5px;
      font-weight: 900;
      color: #ffffff;
      text-shadow: 0 1px 3px rgba(0, 0, 0, 0.8), 0 0 6px rgba(0, 0, 0, 0.5);
      letter-spacing: 0.01em;
      white-space: nowrap;
    }

    .outside-pct-text {
      position: absolute;
      left: calc(var(--fill-width, 0%) + 10px);
      font-size: 12.5px;
      font-weight: 900;
      white-space: nowrap;
      padding-left: 6px;
      color: #0070B9 !important;
      text-shadow: 0 1px 2px rgba(0, 0, 0, 0.8);
    }

    .tech-drawer {
      border-top: 1px solid rgba(0, 112, 185, 0.2);
      background: rgba(4, 18, 32, 0.7);
      padding: 16px 20px 20px;
      animation: slideDown 0.25s ease-out;
    }

    @keyframes slideDown {
      from {
        opacity: 0;
        transform: translateY(-8px);
      }
      to {
        opacity: 1;
        transform: translateY(0);
      }
    }

    .drawer-inner {
      display: flex;
      flex-direction: column;
      gap: 14px;
    }

    .drawer-header {
      display: flex;
      align-items: center;
      justify-content: space-between;
      padding-bottom: 10px;
      border-bottom: 1px solid rgba(255, 255, 255, 0.06);
    }

    .drawer-title-group {
      display: flex;
      align-items: center;
      gap: 10px;
    }

    .drawer-tag {
      font-size: 11.5px;
      font-weight: 800;
      color: #58a6ff;
      text-transform: uppercase;
      letter-spacing: 0.05em;
      background: rgba(0, 112, 185, 0.2);
      padding: 2px 8px;
      border-radius: 4px;
      border: 1px solid rgba(88, 166, 255, 0.25);
    }

    .drawer-subtitle {
      font-size: 13px;
      color: #e6edf5;
    }

    .drawer-badge {
      font-size: 11.5px;
      font-weight: 700;
      color: #8b949e;
      background: rgba(255, 255, 255, 0.05);
      padding: 3px 10px;
      border-radius: 999px;
      border: 1px solid rgba(255, 255, 255, 0.08);
    }

    .tech-cards-grid {
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(200px, 1fr));
      gap: 12px;
    }

    .tech-contrib-card {
      background: rgba(255, 255, 255, 0.03);
      border: 1px solid rgba(255, 255, 255, 0.06);
      border-radius: 10px;
      padding: 12px 14px;
      display: flex;
      flex-direction: column;
      gap: 6px;
      transition: all 0.2s ease;
    }

    .tech-contrib-card:hover {
      background: rgba(255, 255, 255, 0.06);
      border-color: rgba(88, 166, 255, 0.3);
      transform: translateY(-2px);
    }

    .tech-card-head {
      display: flex;
      justify-content: space-between;
      align-items: center;
      gap: 8px;
      margin-bottom: 6px;
    }

    .tech-name {
      font-size: 12px;
      font-weight: 800;
      color: #e6edf5;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
      min-width: 0;
    }

    .tech-mini-meta {
      font-size: 10.5px;
      color: #8b949e;
      font-weight: 600;
      white-space: nowrap;
      flex-shrink: 0;
    }

    .tech-bar-wrap {
      display: flex;
      flex-direction: column;
      gap: 3px;
    }

    .tech-bar-top {
      display: flex;
      justify-content: flex-end;
    }

    .tech-score-text {
      font-size: 12px;
      font-weight: 800;
      color: #0070B9;
      letter-spacing: -0.01em;
      line-height: 1;
    }

    .tech-mini-track {
      height: 6px;
      border-radius: 4px;
      background: #1e293b;
      border: 1px solid rgba(255, 255, 255, 0.12);
      overflow: hidden;
    }

    .tech-mini-fill {
      height: 100%;
      border-radius: 4px;
      background: #0070B9;
      transition: width 0.3s ease;
    }

    .empty-state {
      padding: 30px;
      text-align: center;
      color: #8b949e;
      font-size: 13px;
    }

    .loading-state {
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      gap: 12px;
      min-height: 220px;
      color: #8b949e;
      font-size: 13px;
    }

    .spinner {
      width: 28px;
      height: 28px;
      border: 3px solid rgba(88, 166, 255, 0.2);
      border-top-color: #58a6ff;
      border-radius: 50%;
      animation: spin 0.8s linear infinite;
    }

    @keyframes spin {
      to { transform: rotate(360deg); }
    }

    @media (max-width: 800px) {
      .bar-row {
        grid-template-columns: 1fr;
        gap: 8px;
      }
      .bar-meta {
        padding-left: 0;
      }
      .tech-cards-grid {
        grid-template-columns: 1fr;
      }
    }
  `]
})
export class CyqEnforcePolicyTagCoverageComponent implements OnInit, OnDestroy {
  private http = inject(HttpClient);
  private widgetScope = inject(WidgetScopeService);
  private scopeSub?: Subscription;

  protected loading = true;
  protected selectedDomain = '';
  protected selectedTech = '';
  protected activeContributionView: 'technology' | 'domain' = 'technology';
  protected hierarchy: any[] = [];
  protected rows: EnforcePolicyRow[] = [];
  protected expandedCategories = new Set<string>();

  ngOnInit(): void {
    this.scopeSub = this.widgetScope.hierarchy$.subscribe(list => {
      this.hierarchy = list;
    });
    this.fetchData('', '');
  }

  ngOnDestroy(): void {
    this.scopeSub?.unsubscribe();
  }

  protected setContributionView(view: 'technology' | 'domain'): void {
    this.activeContributionView = view;
  }

  protected onScopeChanged(scope: { domain: string; tech: string; label: string }): void {
    this.selectedDomain = scope.domain;
    this.selectedTech = scope.tech;
    this.expandedCategories.clear();
    this.fetchData(scope.domain, scope.tech);
  }

  protected toggleExpand(categoryLabel: string, event: Event): void {
    event.stopPropagation();
    if (this.expandedCategories.has(categoryLabel)) {
      this.expandedCategories.delete(categoryLabel);
    } else {
      this.expandedCategories.add(categoryLabel);
    }
  }

  protected isExpanded(categoryLabel: string): boolean {
    return this.expandedCategories.has(categoryLabel);
  }

  protected getBarColor(value: number): string {
    if (value === 100) return '#10b981';
    if (value === 0) return '#ef4444';
    return '#0070B9';
  }

  private sortRows(): void {
    if (!this.rows) return;
    this.rows.sort((a: EnforcePolicyRow, b: EnforcePolicyRow) => {
      const aCount = a.technologies?.length || 0;
      const bCount = b.technologies?.length || 0;
      const countDiff = bCount - aCount;
      if (countDiff !== 0) return countDiff;
      return (b.total || 0) - (a.total || 0);
    });
  }

  public fetchData(domain?: string, tech?: string): void {
    this.loading = true;
    const params = new URLSearchParams();
    if (domain && domain !== 'All Domains') {
      params.set('domain', domain);
    }
    if (tech && tech !== 'All Technologies') {
      params.set('tech', tech);
    }
    const q = params.toString() ? `?${params.toString()}` : '';
    const url = `${BASE_URL}/executive-dashboard/enforce-policy-coverage${q}`;
    this.http.get<any>(url).subscribe({
      next: (res) => {
        if (res && Array.isArray(res.rows)) {
          this.rows = res.rows;
          this.sortRows();
        }
        this.loading = false;
      },
      error: (err) => {
        console.error('Failed to load enforce policy coverage:', err);
        this.loading = false;
      }
    });
  }
}
