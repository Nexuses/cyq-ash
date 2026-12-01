import { CommonModule } from '@angular/common';
import { HttpClient } from '@angular/common/http';
import { Component, OnInit, OnDestroy, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Subscription } from 'rxjs';
import { BASE_URL } from '../../constants';
import { WidgetScopeService } from '../../services/widget-scope.service';

import { CyqScopeDropdownComponent } from './cyq-scope-dropdown.component';

interface DonutSlice {
  id: string;
  label: string;
  value: number;
  color: string;
  subtext: string;
  icon: string;
}

@Component({
  selector: 'app-cyq-control-type-mix',
  standalone: true,
  imports: [CommonModule, FormsModule, CyqScopeDropdownComponent],
  template: `
    <section class="shell">
      <article class="card">
        <header class="head">
          <div class="head-left">
            <h2>Control-type mix</h2>
            <span>config-fixable vs governance</span>
          </div>
          <div class="head-right-group">
            <!-- Staggered Scope Dropdown Filter -->
            <app-cyq-scope-dropdown
              [domain]="selectedDomain"
              [tech]="selectedTech"
              (scopeChanged)="onScopeChanged($event)"
            ></app-cyq-scope-dropdown>
            <div class="head-badge">
              Total Scope: <strong>{{ total }} Controls</strong>
            </div>
          </div>
        </header>

        <div class="content-grid" *ngIf="!loading">
          <!-- Donut Chart View -->
          <div class="chart-panel">
            <div class="donut-wrapper">
              <svg viewBox="0 0 320 320" class="donut-svg" aria-label="Control type mix chart">
                <!-- Background Ring Track -->
                <circle cx="160" cy="160" r="100" class="ring-bg"></circle>

                <!-- Colored Slices -->
                <circle
                  *ngFor="let slice of slices; let i = index"
                  cx="160"
                  cy="160"
                  r="100"
                  class="donut-segment"
                  [class.active]="selectedSlice === slice.id"
                  [attr.stroke]="slice.color"
                  [attr.stroke-dasharray]="dashArray(slice.value)"
                  [attr.stroke-dashoffset]="dashOffset(i)"
                  (click)="toggleSlice(slice.id)"
                ></circle>

                <!-- Center Hole & Display -->
                <circle cx="160" cy="160" r="72" class="donut-hole"></circle>
                
                <!-- Center Text -->
                <text x="160" y="148" text-anchor="middle" class="core-total">{{ activeSlice ? activeSlice.value : total }}</text>
                <text x="160" y="172" text-anchor="middle" class="core-label">{{ activeSlice ? activeSlice.label : 'TOTAL CONTROLS' }}</text>
                <text x="160" y="190" text-anchor="middle" class="core-pct">{{ activeSlice ? percent(activeSlice.value) + '% OF TOTAL' : '100%' }}</text>
              </svg>
            </div>
          </div>

          <!-- Legend & Breakdown Cards -->
          <div class="legend-panel">
            <div
              class="legend-card"
              *ngFor="let slice of slices"
              [class.active]="selectedSlice === slice.id"
              (click)="toggleSlice(slice.id)"
            >
              <div class="legend-left">
                <span class="legend-swatch" [style.background]="slice.color"></span>
                <div class="legend-meta">
                  <strong class="legend-title">{{ slice.label }}</strong>
                  <span class="legend-desc">{{ slice.subtext }}</span>
                </div>
              </div>
              <div class="legend-right">
                <span class="legend-val">{{ slice.value }}</span>
                <span class="legend-pct" [style.color]="slice.color">{{ percent(slice.value) }}%</span>
              </div>
            </div>
          </div>
        </div>

        <div class="loading-state" *ngIf="loading">
          <div class="spinner"></div>
          <span>Loading control-type breakdown from database...</span>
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
      min-height: 480px;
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

    .head-badge {
      padding: 6px 14px;
      border-radius: 999px;
      font-size: 12px;
      color: #c9d1d9;
      background: rgba(3, 36, 58, 0.5);
      border: 1px solid rgba(255, 255, 255, 0.08);
    }

    .head-badge strong {
      color: #58a6ff;
    }

    .content-grid {
      display: grid;
      grid-template-columns: minmax(280px, 1fr) minmax(320px, 1.2fr);
      gap: 24px;
      align-items: center;
    }

    .chart-panel {
      display: flex;
      justify-content: center;
      align-items: center;
      background: rgba(3, 36, 58, 0.3);
      border: 1px solid rgba(255, 255, 255, 0.06);
      border-radius: 20px;
      padding: 24px;
    }

    .donut-wrapper {
      position: relative;
      width: 100%;
      max-width: 280px;
    }

    .donut-svg {
      width: 100%;
      height: auto;
      display: block;
    }

    .ring-bg {
      fill: none;
      stroke: rgba(255, 255, 255, 0.06);
      stroke-width: 32;
    }

    .donut-segment {
      fill: none;
      stroke-width: 32;
      transform: rotate(-90deg);
      transform-origin: 160px 160px;
      cursor: pointer;
      transition: stroke-width 0.2s ease, filter 0.2s ease;
    }

    .donut-segment:hover, .donut-segment.active {
      stroke-width: 38;
      filter: drop-shadow(0 0 10px rgba(255, 255, 255, 0.3));
    }

    .donut-hole {
      fill: #050505;
      stroke: rgba(255, 255, 255, 0.08);
      stroke-width: 1.5;
    }

    .core-total {
      fill: #ffffff;
      font-size: 32px;
      font-weight: 900;
      letter-spacing: -0.02em;
    }

    .core-label {
      fill: #8b949e;
      font-size: 10px;
      font-weight: 800;
      letter-spacing: 0.1em;
    }

    .core-pct {
      fill: #58a6ff;
      font-size: 11px;
      font-weight: 800;
    }

    .legend-panel {
      display: flex;
      flex-direction: column;
      gap: 12px;
    }

    .legend-card {
      background: rgba(3, 36, 58, 0.4);
      border: 1px solid rgba(255, 255, 255, 0.08);
      border-radius: 16px;
      padding: 14px 18px;
      display: flex;
      justify-content: space-between;
      align-items: center;
      cursor: pointer;
      transition: all 0.2s ease;
    }

    .legend-card:hover, .legend-card.active {
      background: rgba(7, 48, 74, 0.6);
      border-color: rgba(88, 166, 255, 0.4);
      transform: translateX(4px);
    }

    .legend-left {
      display: flex;
      align-items: center;
      gap: 14px;
    }

    .legend-swatch {
      width: 14px;
      height: 14px;
      border-radius: 4px;
      flex-shrink: 0;
      box-shadow: 0 0 8px currentColor;
    }

    .legend-meta {
      display: flex;
      flex-direction: column;
      gap: 2px;
    }

    .legend-title {
      font-size: 15px;
      font-weight: 800;
      color: #ffffff;
    }

    .legend-desc {
      font-size: 11.5px;
      color: #8b949e;
    }

    .legend-right {
      display: flex;
      align-items: baseline;
      gap: 8px;
    }

    .legend-val {
      font-size: 20px;
      font-weight: 900;
      color: #f0f6fc;
    }

    .legend-pct {
      font-size: 13px;
      font-weight: 800;
    }

    .loading-state {
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      gap: 12px;
      min-height: 300px;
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

    @media (max-width: 820px) {
      .content-grid {
        grid-template-columns: 1fr;
      }
    }
  `]
})
export class CyqControlTypeMixComponent implements OnInit, OnDestroy {
  private http = inject(HttpClient);
  private widgetScope = inject(WidgetScopeService);
  private scopeSub?: Subscription;

  protected selectedSlice: string | null = null;
  protected loading = true;
  protected scopeValue = 'All Domains';
  protected selectedDomain = '';
  protected selectedTech = '';
  protected hierarchy: any[] = [];
  protected total = 0;
  protected insight = '';
  protected slices: DonutSlice[] = [];

  private readonly circumference = 2 * Math.PI * 100;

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
    this.http.get<any>(`${BASE_URL}/executive-dashboard/control-type-mix${q}`).subscribe({
      next: (res) => {
        if (res && Array.isArray(res.slices)) {
          this.slices = res.slices;
          this.total = res.total || this.slices.reduce((sum, s) => sum + s.value, 0);
          this.insight = res.insight || '';
        }
        this.loading = false;
      },
      error: (err) => {
        console.error('Failed to load control-type mix data from DB:', err);
        this.loading = false;
      }
    });
  }

  protected get activeSlice(): DonutSlice | null {
    return this.slices.find(s => s.id === this.selectedSlice) ?? null;
  }

  protected toggleSlice(id: string): void {
    this.selectedSlice = this.selectedSlice === id ? null : id;
  }

  protected dashArray(value: number): string {
    if (!this.total) return `0 ${this.circumference}`;
    const arc = (value / this.total) * this.circumference;
    return `${arc} ${this.circumference - arc}`;
  }

  protected dashOffset(index: number): number {
    if (!this.total) return 0;
    const used = this.slices
      .slice(0, index)
      .reduce((sum, slice) => sum + (slice.value / this.total) * this.circumference, 0);
    return -used;
  }

  protected percent(value: number): number {
    if (!this.total) return 0;
    return Math.round((value / this.total) * 100);
  }
}

