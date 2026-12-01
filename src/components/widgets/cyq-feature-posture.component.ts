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

interface FeaturePostureRow {
  label: string;
  value: number;
  passed: number;
  total: number;
  color: string;
  technologies?: TechBreakdownItem[];
  domains?: DomainBreakdownItem[];
}

@Component({
  selector: 'app-cyq-feature-posture',
  standalone: true,
  imports: [CommonModule, FormsModule, CyqScopeDropdownComponent],
  template: `
    <section class="shell">
      <article class="card">
        <header class="head">
          <div class="head-left">
            <h2>Feature posture</h2>
            <span>pass rate by feature area · click icon to view contribution</span>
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

                <!-- Fallback label if filled area is too narrow (< 12%) -->
                <span *ngIf="row.value < 12" class="outside-pct-text" [style.left.%]="row.value + 1.5">
                  {{ row.value }}%
                </span>
              </div>
            </div>

            <!-- Expanded Sub-Bars: Technology-wise Contribution Breakdown -->
            <div
              class="breakdown-drawer"
              *ngIf="isExpanded(row.label) && activeContributionView === 'technology' && row.technologies && row.technologies.length > 0"
            >
              <div class="breakdown-header">
                <span class="bh-title">TECHNOLOGY BREAKDOWN</span>
                <span class="bh-sub">{{ row.technologies.length }} contributing technologies</span>
              </div>

              <div class="breakdown-list">
                <div class="breakdown-item" *ngFor="let t of row.technologies">
                  <div class="bi-info">
                    <span class="bi-name" [title]="t.tech_label">{{ t.tech_label }}</span>
                    <span class="bi-counts">{{ t.passed }}/{{ t.total }} controls</span>
                  </div>

                  <div class="bi-track">
                    <div
                      class="bi-fill"
                      [style.width.%]="t.value"
                      [style.background]="getBarColor(t.value)"
                      [title]="t.tech_label + ': ' + t.value + '% (' + t.passed + '/' + t.total + ')'"
                    >
                      <span *ngIf="t.value >= 15" class="bi-pct-text">{{ t.value }}%</span>
                    </div>
                    <span *ngIf="t.value < 15" class="bi-outside-pct" [style.left.%]="t.value + 2">
                      {{ t.value }}%
                    </span>
                  </div>
                </div>
              </div>
            </div>

            <!-- Expanded Sub-Bars: Domain-wise Contribution Breakdown -->
            <div
              class="breakdown-drawer"
              *ngIf="isExpanded(row.label) && activeContributionView === 'domain' && row.domains && row.domains.length > 0"
            >
              <div class="breakdown-header">
                <span class="bh-title">DOMAIN BREAKDOWN</span>
                <span class="bh-sub">{{ row.domains.length }} contributing domains</span>
              </div>

              <div class="breakdown-list">
                <div class="breakdown-item" *ngFor="let d of row.domains">
                  <div class="bi-info">
                    <span class="bi-name" [title]="d.domain_label">{{ d.domain_label }}</span>
                    <span class="bi-counts">{{ d.passed }}/{{ d.total }} controls</span>
                  </div>

                  <div class="bi-track">
                    <div
                      class="bi-fill"
                      [style.width.%]="d.value"
                      [style.background]="getBarColor(d.value)"
                      [title]="d.domain_label + ': ' + d.value + '% (' + d.passed + '/' + d.total + ')'"
                    >
                      <span *ngIf="d.value >= 15" class="bi-pct-text">{{ d.value }}%</span>
                    </div>
                    <span *ngIf="d.value < 15" class="bi-outside-pct" [style.left.%]="d.value + 2">
                      {{ d.value }}%
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        <div *ngIf="loading" class="loading-state">
          <div class="spinner"></div>
          <span>Loading feature posture...</span>
        </div>

        <div *ngIf="!loading && rows.length === 0" class="empty-state">
          <span>No feature data available for the selected scope.</span>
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

    .shell {
      padding: 0;
      background: transparent;
    }

    .card {
      background: #050505;
      border: 1px solid rgba(255, 255, 255, 0.08);
      border-radius: 24px;
      box-shadow: inset 0 0 0 1px rgba(255, 255, 255, 0.04), 0 20px 48px rgba(0, 0, 0, 0.4);
      padding: 24px 28px;
    }

    .head {
      display: flex;
      justify-content: space-between;
      align-items: flex-start;
      gap: 20px;
      margin-bottom: 24px;
      flex-wrap: wrap;
    }

    .head-left h2 {
      margin: 0;
      font-size: 22px;
      font-weight: 800;
      color: #ffffff;
      letter-spacing: -0.02em;
    }

    .head-left span {
      font-size: 13px;
      color: #94a3b8;
      font-weight: 500;
      margin-top: 4px;
      display: block;
    }

    .head-right-controls {
      display: flex;
      align-items: center;
      gap: 12px;
      flex-wrap: wrap;
    }

    /* Technology vs Domain View Toggle Pill */
    .view-toggle-wrap {
      display: flex;
      align-items: center;
    }

    .view-toggle-pill {
      display: inline-flex;
      background: #08111d;
      border: 1.5px solid rgba(56, 189, 248, 0.3);
      border-radius: 999px;
      padding: 3px;
      box-shadow: inset 0 2px 6px rgba(0, 0, 0, 0.5);
      gap: 2px;
    }

    .view-toggle-btn {
      border: none;
      background: transparent;
      color: #94a3b8;
      font-size: 12px;
      font-weight: 700;
      padding: 6px 12px;
      border-radius: 999px;
      cursor: pointer;
      transition: all 0.2s ease;
      display: inline-flex;
      align-items: center;
      gap: 6px;
      user-select: none;
    }

    .view-toggle-btn:hover {
      color: #ffffff;
    }

    .view-toggle-btn.active {
      background: linear-gradient(135deg, #0284c7 0%, #38bdf8 100%);
      color: #030a14;
      font-weight: 800;
      box-shadow: 0 2px 8px rgba(56, 189, 248, 0.4);
    }

    /* Bars Container */
    .bars-container {
      display: flex;
      flex-direction: column;
      gap: 12px;
    }

    .bar-group {
      background: #08111d;
      border: 1px solid rgba(255, 255, 255, 0.06);
      border-radius: 14px;
      padding: 12px 16px;
      transition: all 0.2s ease;
    }

    .bar-group:hover {
      background: rgba(8, 17, 29, 0.95);
      border-color: rgba(56, 189, 248, 0.25);
    }

    .bar-group.is-expanded {
      background: #091524;
      border-color: rgba(56, 189, 248, 0.35);
      box-shadow: 0 8px 24px rgba(0, 0, 0, 0.4);
    }

    .bar-row {
      display: grid;
      grid-template-columns: 240px 1fr;
      align-items: center;
      gap: 18px;
    }

    .bar-info-col {
      display: flex;
      flex-direction: column;
      gap: 3px;
      min-width: 0;
    }

    .label-with-icon {
      display: flex;
      align-items: center;
      gap: 8px;
      min-width: 0;
    }

    .expand-icon-btn {
      width: 22px;
      height: 22px;
      border-radius: 6px;
      border: 1px solid rgba(56, 189, 248, 0.25);
      background: rgba(56, 189, 248, 0.08);
      color: #38bdf8;
      display: flex;
      align-items: center;
      justify-content: center;
      cursor: pointer;
      transition: all 0.15s ease;
      flex-shrink: 0;
      padding: 0;
    }

    .expand-icon-btn:hover {
      background: #38bdf8;
      color: #030a14;
      border-color: #38bdf8;
    }

    .expand-icon-btn.active {
      background: #38bdf8;
      color: #030a14;
      border-color: #38bdf8;
      transform: rotate(90deg);
    }

    .bar-label {
      font-size: 13.5px;
      font-weight: 700;
      color: #f1f5f9;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }

    .bar-meta {
      font-size: 11px;
      color: #94a3b8;
      font-weight: 500;
      padding-left: 30px;
    }

    .bar-track {
      position: relative;
      width: 100%;
      height: 26px;
      background: #101c2e;
      border: 1px solid rgba(255, 255, 255, 0.08);
      border-radius: 8px;
      overflow: hidden;
      display: flex;
      align-items: center;
    }

    .bar-fill {
      height: 100%;
      border-radius: 6px;
      transition: width 0.4s ease;
      display: flex;
      align-items: center;
      justify-content: flex-end;
      padding-right: 8px;
      box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.2);
    }

    .fill-pct-text {
      font-size: 11.5px;
      font-weight: 800;
      color: #ffffff;
      text-shadow: 0 1px 2px rgba(0, 0, 0, 0.8);
      user-select: none;
    }

    .outside-pct-text {
      position: absolute;
      font-size: 11px;
      font-weight: 800;
      color: #94a3b8;
      user-select: none;
    }

    /* Breakdown Drawer */
    .breakdown-drawer {
      margin-top: 12px;
      padding-top: 12px;
      border-top: 1px solid rgba(56, 189, 248, 0.15);
      animation: fadeIn 0.2s ease;
    }

    @keyframes fadeIn {
      from { opacity: 0; transform: translateY(-4px); }
      to { opacity: 1; transform: translateY(0); }
    }

    .breakdown-header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      margin-bottom: 10px;
      padding: 0 4px;
    }

    .bh-title {
      font-size: 10.5px;
      font-weight: 800;
      color: #38bdf8;
      letter-spacing: 0.06em;
      text-transform: uppercase;
    }

    .bh-sub {
      font-size: 11px;
      color: #64748b;
      font-weight: 600;
    }

    .breakdown-list {
      display: flex;
      flex-direction: column;
      gap: 8px;
    }

    .breakdown-item {
      display: grid;
      grid-template-columns: 220px 1fr;
      align-items: center;
      gap: 16px;
      background: rgba(0, 0, 0, 0.25);
      border: 1px solid rgba(255, 255, 255, 0.04);
      border-radius: 8px;
      padding: 6px 12px;
    }

    .bi-info {
      display: flex;
      justify-content: space-between;
      align-items: center;
      gap: 8px;
      min-width: 0;
    }

    .bi-name {
      font-size: 12px;
      font-weight: 700;
      color: #cbd5e1;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }

    .bi-counts {
      font-size: 10.5px;
      color: #64748b;
      font-weight: 600;
      flex-shrink: 0;
    }

    .bi-track {
      position: relative;
      width: 100%;
      height: 18px;
      background: #0b1420;
      border-radius: 6px;
      overflow: hidden;
      display: flex;
      align-items: center;
    }

    .bi-fill {
      height: 100%;
      border-radius: 5px;
      display: flex;
      align-items: center;
      justify-content: flex-end;
      padding-right: 6px;
      transition: width 0.3s ease;
    }

    .bi-pct-text {
      font-size: 10px;
      font-weight: 800;
      color: #ffffff;
      text-shadow: 0 1px 2px rgba(0, 0, 0, 0.8);
    }

    .bi-outside-pct {
      position: absolute;
      font-size: 9.5px;
      font-weight: 800;
      color: #64748b;
    }

    .loading-state, .empty-state {
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      padding: 48px 20px;
      color: #94a3b8;
      gap: 12px;
      font-size: 13.5px;
    }

    .spinner {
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

    @media (max-width: 768px) {
      .bar-row {
        grid-template-columns: 1fr;
        gap: 8px;
      }
      .breakdown-item {
        grid-template-columns: 1fr;
        gap: 6px;
      }
    }
  `]
})
export class CyqFeaturePostureComponent implements OnInit, OnDestroy {
  private http = inject(HttpClient);
  private widgetScope = inject(WidgetScopeService);
  private scopeSub?: Subscription;

  protected loading = true;
  protected scopeValue = 'All Domains';
  protected selectedDomain = '';
  protected selectedTech = '';
  protected activeContributionView: 'technology' | 'domain' = 'technology';
  protected availableDomains: string[] = [];
  protected hierarchy: any[] = [];
  protected rows: FeaturePostureRow[] = [];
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

  public setDomain(domain: string): void {
    this.selectedDomain = domain;
    this.expandedCategories.clear();
    this.fetchData(domain, this.selectedTech);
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
    this.rows.sort((a: FeaturePostureRow, b: FeaturePostureRow) => {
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
    const url = `${BASE_URL}/executive-dashboard/feature-posture${q}`;
    this.http.get<any>(url).subscribe({
      next: (res) => {
        if (res) {
          if (Array.isArray(res.available_domains)) {
            this.availableDomains = res.available_domains;
          }
          if (res.domain) {
            this.selectedDomain = res.domain;
          }
          if (Array.isArray(res.rows)) {
            this.rows = res.rows;
            this.sortRows();
          }
        }
        this.loading = false;
      },
      error: (err) => {
        console.error('Failed to load feature posture:', err);
        this.loading = false;
      }
    });
  }
}
