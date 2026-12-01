import { CommonModule } from '@angular/common';
import { HttpClient } from '@angular/common/http';
import { Component, OnInit, OnDestroy, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Subscription } from 'rxjs';
import { BASE_URL } from '../../constants';
import { WidgetScopeService } from '../../services/widget-scope.service';

import { CyqScopeDropdownComponent } from './cyq-scope-dropdown.component';

interface EffortCategory {
  id: string;
  label: string;
  icon: string;
  count: number;
  gaps: number;
  man_days: number;
  man_days_percent: number;
  cost: number;
  cost_formatted: string;
  color: string;
  subtext: string;
}

@Component({
  selector: 'app-cyq-roadmap-by-effort',
  standalone: true,
  imports: [CommonModule, FormsModule, CyqScopeDropdownComponent],
  template: `
    <section class="shell">
      <article class="card">
        <header class="head">
          <div class="head-left">
            <h2>Roadmap by effort</h2>
            <span>sequence the work</span>
          </div>
          <div class="head-right-group">
            <!-- Staggered Scope Dropdown Filter -->
            <app-cyq-scope-dropdown
              [domain]="selectedDomain"
              [tech]="selectedTech"
              (scopeChanged)="onScopeChanged($event)"
            ></app-cyq-scope-dropdown>
            <div class="total-badges-group">
              <div class="total-badge">
                Total Workload: <strong>{{ totalManDays }} Man-Days</strong>
              </div>
              <div class="total-badge sub-badge">
                <strong>{{ totalGaps }}</strong> Gaps / <strong>{{ totalCount }}</strong> Controls
              </div>
            </div>
          </div>
        </header>

        <!-- Top 4 Priority Quadrant Stat Cards -->
        <div class="stats-grid" *ngIf="!loading">
          <div
            class="stat-card"
            *ngFor="let cat of categories"
            [class.active]="selectedCategory === cat.id"
            (click)="selectCategory(cat.id)"
          >
            <div class="stat-top">
              <div class="stat-title-wrap">
                <span class="stat-icon">{{ cat.icon }}</span>
                <span class="stat-label">{{ cat.label }}</span>
              </div>
            </div>

            <!-- Main Big Number: Effort in Man-Days from DB -->
            <div class="stat-num-wrap">
              <span class="stat-num" [style.color]="cat.color">{{ cat.man_days }}</span>
              <span class="stat-unit">man-days</span>
            </div>

            <!-- Meta Row: Gaps and Total Cost (Capex + Opex) -->
            <div class="stat-meta-row">
              <span class="meta-pill gaps-pill">
                <strong>{{ cat.gaps }}</strong> gaps
              </span>
              <span class="meta-pill cost-pill" [title]="'Capex + Opex: ' + cat.cost_formatted">
                {{ cat.cost_formatted }}
              </span>
            </div>
          </div>
        </div>

        <div class="loading-state" *ngIf="loading">
          <div class="spinner"></div>
          <span>Loading roadmap effort data from database...</span>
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
      padding: 22px 26px;
    }

    .head {
      display: flex;
      justify-content: space-between;
      align-items: center;
      gap: 16px;
      flex-wrap: wrap;
      margin-bottom: 22px;
      padding-bottom: 16px;
      border-bottom: 1px solid rgba(255, 255, 255, 0.06);
    }

    .head-left h2 {
      margin: 0;
      font-size: 18px;
      font-weight: 800;
      color: #0070B9;
      letter-spacing: -0.01em;
    }

    .head-left span {
      display: block;
      margin-top: 4px;
      color: #dbe8f7;
      font-size: 12.5px;
      font-weight: 600;
    }

    .head-right-group {
      display: flex;
      align-items: center;
      gap: 12px;
      flex-wrap: wrap;
    }

    .domain-selector-wrap {
      display: flex;
      align-items: center;
      gap: 8px;
    }

    .domain-label {
      font-size: 12px;
      color: #8b949e;
      font-weight: 700;
    }

    .domain-select {
      background: rgba(7, 48, 74, 0.6);
      color: #58a6ff;
      border: 1px solid rgba(88, 166, 255, 0.35);
      border-radius: 10px;
      padding: 6px 14px;
      font-size: 12.5px;
      font-weight: 700;
      outline: none;
      cursor: pointer;
    }

    .domain-select option {
      background: #0d1117;
      color: #ffffff;
    }

    .total-badges-group {
      display: flex;
      align-items: center;
      gap: 10px;
      flex-wrap: wrap;
    }

    .total-badge {
      padding: 6px 14px;
      border-radius: 999px;
      font-size: 12px;
      color: #c9d1d9;
      background: rgba(3, 36, 58, 0.5);
      border: 1px solid rgba(255, 255, 255, 0.08);
    }

    .total-badge strong {
      color: #58a6ff;
    }

    .sub-badge {
      background: rgba(255, 255, 255, 0.03);
      color: #8b949e;
    }

    .stats-grid {
      display: grid;
      grid-template-columns: repeat(4, 1fr);
      gap: 16px;
    }

    .stat-card {
      background: rgba(3, 36, 58, 0.4);
      border: 1px solid rgba(255, 255, 255, 0.08);
      border-radius: 18px;
      padding: 18px 20px;
      cursor: pointer;
      transition: all 0.2s ease;
      display: flex;
      flex-direction: column;
      position: relative;
    }

    .stat-card:hover, .stat-card.active {
      background: rgba(7, 48, 74, 0.6);
      border-color: rgba(88, 166, 255, 0.35);
      transform: translateY(-2px);
      box-shadow: 0 8px 24px rgba(0, 0, 0, 0.3);
    }

    .stat-top {
      display: flex;
      justify-content: space-between;
      align-items: center;
      margin-bottom: 12px;
    }

    .stat-title-wrap {
      display: flex;
      align-items: center;
      gap: 6px;
    }

    .stat-icon {
      font-size: 14px;
    }

    .stat-label {
      font-size: 14.5px;
      font-weight: 800;
      color: #ffffff;
    }

    .stat-badge {
      font-size: 11px;
      font-weight: 800;
      letter-spacing: 0.02em;
    }

    .stat-num-wrap {
      display: flex;
      align-items: baseline;
      gap: 8px;
      margin-bottom: 10px;
    }

    .stat-num {
      font-size: 34px;
      font-weight: 900;
      line-height: 1;
      letter-spacing: -0.02em;
    }

    .stat-unit {
      font-size: 12px;
      color: #8b949e;
      font-weight: 700;
      text-transform: uppercase;
      letter-spacing: 0.04em;
    }

    .stat-meta-row {
      display: flex;
      align-items: center;
      gap: 8px;
      margin-bottom: 10px;
      flex-wrap: wrap;
    }

    .meta-pill {
      font-size: 11px;
      font-weight: 700;
      padding: 3px 8px;
      border-radius: 6px;
      border: 1px solid rgba(255, 255, 255, 0.08);
      background: rgba(255, 255, 255, 0.04);
      color: #c9d1d9;
    }

    .gaps-pill strong {
      color: #f87171;
    }

    .cost-pill {
      color: #60a5fa;
      background: rgba(59, 130, 246, 0.08);
      border-color: rgba(59, 130, 246, 0.2);
    }

    .stat-sub {
      font-size: 11.5px;
      color: #8b949e;
      line-height: 1.4;
      margin-top: auto;
    }

    .loading-state {
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      gap: 12px;
      min-height: 180px;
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

    @media (max-width: 1100px) {
      .stats-grid {
        grid-template-columns: repeat(2, 1fr);
      }
    }

    @media (max-width: 600px) {
      .stats-grid {
        grid-template-columns: 1fr;
      }
    }
  `]
})
export class CyqRoadmapByEffortComponent implements OnInit, OnDestroy {
  private http = inject(HttpClient);
  private widgetScope = inject(WidgetScopeService);
  private scopeSub?: Subscription;

  protected selectedCategory = 'quick-wins';
  protected loading = true;
  protected scopeValue = 'All Domains';
  protected selectedDomain = '';
  protected selectedTech = '';
  protected hierarchy: any[] = [];
  protected totalCount = 0;
  protected totalManDays = 0;
  protected totalGaps = 0;
  protected totalCostFormatted = '';
  protected categories: EffortCategory[] = [];

  ngOnInit(): void {
    this.scopeSub = this.widgetScope.hierarchy$.subscribe(list => {
      this.hierarchy = list;
    });
    this.fetchData('', '');
  }

  ngOnDestroy(): void {
    this.scopeSub?.unsubscribe();
  }

  protected onScopeChanged(scope: { domain: string; tech: string; label: string }): void {
    this.selectedDomain = scope.domain;
    this.selectedTech = scope.tech;
    this.fetchData(scope.domain, scope.tech);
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
    this.http.get<any>(`${BASE_URL}/executive-dashboard/roadmap-by-effort${q}`).subscribe({
      next: (res) => {
        if (res && Array.isArray(res.categories)) {
          this.categories = res.categories;
          this.totalCount = res.totalCount || 0;
          this.totalManDays = res.totalManDays || 0;
          this.totalGaps = res.totalGaps || 0;
          this.totalCostFormatted = res.totalCostFormatted || '';
        }
        this.loading = false;
      },
      error: (err) => {
        console.error('Failed to load roadmap-by-effort data from DB:', err);
        this.loading = false;
      }
    });
  }

  protected selectCategory(id: string): void {
    this.selectedCategory = id;
  }
}


