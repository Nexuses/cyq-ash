import { CommonModule } from '@angular/common';
import { HttpClient } from '@angular/common/http';
import { Component, OnInit, OnDestroy, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Subscription } from 'rxjs';
import { BASE_URL } from '../../constants';
import { WidgetScopeService } from '../../services/widget-scope.service';

import { CyqScopeDropdownComponent } from './cyq-scope-dropdown.component';

interface TechContributionItem {
  tech: string;
  total_controls: number;
  max_contribution_pct: number;
  current_contribution_pct: number;
  remaining_contribution_pct: number;
  risk_removed_pct: number;
  partial_pct: number;
  unmitigated_pct: number;
  risk_removed_count: number;
  partial_count: number;
  unmitigated_count: number;
}

@Component({
  selector: 'app-cyq-per-technology-contribution',
  standalone: true,
  imports: [CommonModule, FormsModule, CyqScopeDropdownComponent],
  template: `
    <section class="shell">
      <article class="card">
        <header class="head">
          <div class="head-left">
            <h2>Per-technology contribution</h2>
            <span>domain contribution and score distribution</span>
          </div>

          <!-- Staggered Scope Dropdown Filter -->
          <app-cyq-scope-dropdown
            [domain]="selectedDomain"
            [tech]="selectedTech"
            (scopeChanged)="onScopeChanged($event)"
          ></app-cyq-scope-dropdown>
        </header>

        <!-- Top Bar Titles -->
        <div class="chart-header-row">
          <div class="tech-col-header"></div>
          <div class="bars-header-grid">
            <div class="header-col contribution-header">
              <span class="header-title">Contribution</span>
              <div class="legend-mini">
                <span class="mini-dot green"></span> Achieved
                <span class="mini-dot red"></span> Unrealized
              </div>
            </div>
            <div class="center-spacer"></div>
            <div class="header-col score-header">
              <span class="header-title">Score</span>
              <div class="legend-mini">
                <span class="mini-dot green"></span> Risk Removed
                <span class="mini-dot orange"></span> Partial
                <span class="mini-dot red"></span> Unmitigated
              </div>
            </div>
          </div>
        </div>

        <!-- Rows List -->
        <div class="tech-rows-list" *ngIf="!loading">
          <div class="tech-row" *ngFor="let item of technologies">
            <!-- Technology Name on Left (No background, No count) -->
            <div class="tech-name-col" [title]="item.tech">
              {{ item.tech }}
            </div>

            <!-- Horizontally Stacked Bars Container -->
            <div class="track-area">
              <!-- Left Track: Contribution (anchored right towards dotted line) -->
              <div class="half-track left-track">
                <!-- Overall % written on top of the bar -->
                <div class="bar-top-value">
                  {{ item.max_contribution_pct }}%
                </div>

                <!-- Contribution Bar divided in 2 parts (Green + Red) -->
                <div
                  class="contrib-bar"
                  [style.width.%]="item.max_contribution_pct"
                >
                  <!-- Achieved Contribution (Green) -->
                  <div
                    class="contrib-seg seg-green"
                    [class.tight-seg]="isContribGreenTight(item)"
                    [attr.data-val]="'Achieved: ' + item.current_contribution_pct + '%'"
                    [style.width.%]="getAchievedShare(item)"
                    [title]="'Achieved Contribution: ' + item.current_contribution_pct + '%'"
                  >
                    <span *ngIf="item.current_contribution_pct > 0" class="seg-text">{{ item.current_contribution_pct }}%</span>
                  </div>

                  <!-- Remaining Unrealized (Red) -->
                  <div
                    class="contrib-seg seg-red"
                    [class.tight-seg]="isContribRedTight(item)"
                    [attr.data-val]="'Unrealized: ' + item.remaining_contribution_pct + '%'"
                    [style.width.%]="getRemainingShare(item)"
                    [title]="'Unrealized Contribution: ' + item.remaining_contribution_pct + '%'"
                  >
                    <span *ngIf="item.remaining_contribution_pct > 0" class="seg-text">{{ item.remaining_contribution_pct }}%</span>
                  </div>
                </div>
              </div>

              <!-- Middle Dotted Line -->
              <div class="dotted-divider"></div>

              <!-- Right Track: Score (stacked horizontally: Green, Orange, Red) -->
              <div class="half-track right-track">
                <div class="score-bar">
                  <div
                    *ngIf="item.risk_removed_pct > 0"
                    class="score-seg score-green"
                    [class.tight-seg]="isScoreGreenTight(item)"
                    [attr.data-val]="'Risk Removed: ' + item.risk_removed_pct + '%'"
                    [style.width.%]="item.risk_removed_pct"
                    [title]="'Risk Removed: ' + item.risk_removed_pct + '%'"
                  >
                    <span class="seg-text">{{ item.risk_removed_pct }}%</span>
                  </div>
                  <div
                    *ngIf="item.partial_pct > 0"
                    class="score-seg score-orange"
                    [class.tight-seg]="isScoreOrangeTight(item)"
                    [attr.data-val]="'Partial: ' + item.partial_pct + '%'"
                    [style.width.%]="item.partial_pct"
                    [title]="'Partial Mitigation: ' + item.partial_pct + '%'"
                  >
                    <span class="seg-text">{{ item.partial_pct }}%</span>
                  </div>
                  <div
                    *ngIf="item.unmitigated_pct > 0"
                    class="score-seg score-red"
                    [class.tight-seg]="isScoreRedTight(item)"
                    [attr.data-val]="'Unmitigated: ' + item.unmitigated_pct + '%'"
                    [style.width.%]="item.unmitigated_pct"
                    [title]="'Unmitigated Risk: ' + item.unmitigated_pct + '%'"
                  >
                    <span class="seg-text">{{ item.unmitigated_pct }}%</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        <div class="loading-state" *ngIf="loading">
          <div class="spinner"></div>
          <span>Loading per-technology contribution data...</span>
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
      margin-bottom: 18px;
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

    /* Top Bar Titles */
    .chart-header-row {
      display: grid;
      grid-template-columns: 140px 1fr;
      align-items: center;
      gap: 16px;
      margin-bottom: 10px;
      padding-bottom: 6px;
      border-bottom: 1px solid rgba(255, 255, 255, 0.04);
    }

    .bars-header-grid {
      display: grid;
      grid-template-columns: 1fr 2px 1fr;
      align-items: center;
    }

    .header-col {
      display: flex;
      align-items: center;
      gap: 10px;
    }

    .contribution-header {
      justify-content: flex-end;
      padding-right: 12px;
    }

    .score-header {
      justify-content: flex-start;
      padding-left: 12px;
    }

    .header-title {
      font-size: 13px;
      font-weight: 800;
      color: #f0f6fc;
      letter-spacing: 0.02em;
    }

    .center-spacer {
      width: 2px;
    }

    .legend-mini {
      display: flex;
      align-items: center;
      gap: 6px;
      font-size: 10.5px;
      color: #8b949e;
      font-weight: 600;
    }

    .mini-dot {
      width: 7px;
      height: 7px;
      border-radius: 50%;
      display: inline-block;
    }

    .mini-dot.green { background: #10b981; }
    .mini-dot.orange { background: #FA9200; }
    .mini-dot.red { background: #BA2525; }

    /* Rows List */
    .tech-rows-list {
      display: flex;
      flex-direction: column;
      gap: 8px;
    }

    .tech-row {
      display: grid;
      grid-template-columns: 140px 1fr;
      align-items: center;
      gap: 16px;
      padding: 4px 0;
      transition: background 0.18s ease;
    }

    .tech-row:hover {
      background: rgba(255, 255, 255, 0.02);
    }

    /* Technology Name Column (No Background, Clean Text) */
    .tech-name-col {
      font-size: 13px;
      font-weight: 700;
      color: #f0f6fc;
      text-align: right;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
      background: transparent;
      border: none;
      padding: 0;
    }

    /* Track Area */
    .track-area {
      display: grid;
      grid-template-columns: 1fr 2px 1fr;
      align-items: center;
      position: relative;
      height: 34px;
    }

    .half-track {
      position: relative;
      height: 100%;
      display: flex;
      align-items: center;
      padding-top: 10px;
    }

    .left-track {
      justify-content: flex-end;
    }

    .right-track {
      justify-content: flex-start;
    }

    /* Overall % written on top of the left bar */
    .bar-top-value {
      position: absolute;
      top: 0px;
      right: 4px;
      font-size: 10.5px;
      font-weight: 800;
      color: #58a6ff;
      line-height: 1;
      letter-spacing: 0.02em;
    }

    /* Middle Dotted Divider */
    .dotted-divider {
      width: 2px;
      height: 100%;
      border-left: 2px dashed rgba(255, 255, 255, 0.4);
      z-index: 2;
    }

    /* Contribution Bar (Left) */
    .contrib-bar {
      height: 20px;
      display: flex;
      border-radius: 6px 0 0 6px;
      background: rgba(0, 0, 0, 0.35);
      border: 1px solid rgba(255, 255, 255, 0.08);
      border-right: none;
      position: relative;
    }

    .contrib-seg {
      height: 100%;
      display: flex;
      align-items: center;
      justify-content: center;
      transition: width 0.3s ease, filter 0.15s ease;
      position: relative;
      cursor: pointer;
    }

    .contrib-seg:first-child {
      border-top-left-radius: 5px;
      border-bottom-left-radius: 5px;
    }

    .contrib-seg:hover,
    .score-seg:hover {
      filter: brightness(1.2);
      z-index: 10;
    }

    .contrib-seg.seg-green {
      background: #10b981;
    }

    .contrib-seg.seg-red {
      background: #BA2525;
    }

    /* Score Bar (Right) */
    .score-bar {
      width: 100%;
      height: 20px;
      display: flex;
      border-radius: 0 6px 6px 0;
      background: rgba(0, 0, 0, 0.35);
      border: 1px solid rgba(255, 255, 255, 0.08);
      border-left: none;
      position: relative;
    }

    .score-seg {
      height: 100%;
      display: flex;
      align-items: center;
      justify-content: center;
      transition: width 0.3s ease, filter 0.15s ease;
      border-right: 1px solid rgba(0, 0, 0, 0.15);
      position: relative;
      cursor: pointer;
    }

    .score-seg:last-child {
      border-right: none;
      border-top-right-radius: 5px;
      border-bottom-right-radius: 5px;
    }

    .score-green {
      background: #10b981;
    }

    .score-orange {
      background: #FA9200;
    }

    .score-red {
      background: #BA2525;
    }

    .seg-text {
      font-size: 10px;
      font-weight: 900;
      color: #ffffff;
      padding: 0 3px;
      white-space: nowrap;
      text-shadow: 0 1px 2px rgba(0, 0, 0, 0.85);
      transition: all 0.15s ease;
    }

    /* Reduce font size for narrow segments in left contribution bar so it fits comfortably */
    .contrib-seg.tight-seg .seg-text {
      font-size: 8px;
      padding: 0 1px;
      letter-spacing: -0.03em;
    }

    /* Hide text when the score segment on the right is too narrow */
    .score-seg.tight-seg .seg-text {
      opacity: 0;
      pointer-events: none;
    }

    /* Reveal hover tooltip badge over the hovered segment */
    .contrib-seg[data-val]:hover::after,
    .score-seg[data-val]:hover::after {
      content: attr(data-val);
      position: absolute;
      bottom: calc(100% + 6px);
      left: 50%;
      transform: translateX(-50%);
      background: #0d1117;
      color: #ffffff;
      font-size: 10.5px;
      font-weight: 800;
      padding: 3px 8px;
      border-radius: 6px;
      border: 1px solid rgba(88, 166, 255, 0.4);
      white-space: nowrap;
      pointer-events: none;
      z-index: 100;
      box-shadow: 0 4px 14px rgba(0, 0, 0, 0.7);
      letter-spacing: 0.01em;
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

    @media (max-width: 850px) {
      .chart-header-row {
        grid-template-columns: 100px 1fr;
      }
      .tech-row {
        grid-template-columns: 100px 1fr;
      }
    }
  `]
})
export class CyqPerTechnologyContributionComponent implements OnInit, OnDestroy {
  private http = inject(HttpClient);
  private widgetScope = inject(WidgetScopeService);
  private scopeSub?: Subscription;

  protected loading = true;
  protected scopeValue = 'Network Security:::All Technologies';
  protected selectedDomain = 'Network Security';
  protected selectedTech = '';
  protected availableDomains: string[] = ['Network Security'];
  protected hierarchy: any[] = [];
  protected technologies: TechContributionItem[] = [];

  ngOnInit(): void {
    this.scopeSub = this.widgetScope.hierarchy$.subscribe(list => {
      this.hierarchy = list;
      if (list && list.length > 0) {
        this.availableDomains = list.map(d => d.domain);
        if (!this.selectedDomain && list[0]?.domain) {
          this.selectedDomain = list[0].domain;
          this.scopeValue = `${list[0].domain}:::All Technologies`;
        }
      }
    });
    this.fetchData(this.selectedDomain, this.selectedTech);
  }

  ngOnDestroy(): void {
    this.scopeSub?.unsubscribe();
  }

  protected onScopeChanged(scope: { domain: string; tech: string; label: string }): void {
    this.selectedDomain = scope.domain || 'Network Security';
    this.selectedTech = scope.tech;
    this.fetchData(this.selectedDomain, this.selectedTech);
  }

  public fetchData(domain: string, tech?: string): void {
    this.loading = true;
    const url = `${BASE_URL}/executive-dashboard/per-technology-contribution?domain=${encodeURIComponent(domain)}`;
    this.http.get<any>(url).subscribe({
      next: (res) => {
        if (res) {
          if (Array.isArray(res.available_domains)) {
            this.availableDomains = res.available_domains;
          }
          if (res.domain) {
            this.selectedDomain = res.domain;
          }
          if (Array.isArray(res.technologies)) {
            let list = res.technologies;
            if (tech && tech !== 'All Technologies') {
              const techNorm = tech.toLowerCase();
              list = list.filter((t: any) => t.tech.toLowerCase() === techNorm || t.tech.toLowerCase().includes(techNorm));
            }
            this.technologies = list;
          }
        }
        this.loading = false;
      },
      error: (err) => {
        console.error('Failed to load per-technology contribution data from DB:', err);
        this.loading = false;
      }
    });
  }

  protected getAchievedShare(item: TechContributionItem): number {
    if (!item.max_contribution_pct) return 0;
    return Math.min(100, (item.current_contribution_pct / item.max_contribution_pct) * 100);
  }

  protected getRemainingShare(item: TechContributionItem): number {
    if (!item.max_contribution_pct) return 0;
    return Math.max(0, 100 - this.getAchievedShare(item));
  }

  /**
   * Helper checks to hide the % label if the bar segment is too narrow to fit text comfortably,
   * revealing it cleanly on hover.
   */
  protected isContribGreenTight(item: TechContributionItem): boolean {
    return item.current_contribution_pct < 10;
  }

  protected isContribRedTight(item: TechContributionItem): boolean {
    return item.remaining_contribution_pct < 10;
  }

  protected isScoreGreenTight(item: TechContributionItem): boolean {
    return item.risk_removed_pct < 8;
  }

  protected isScoreOrangeTight(item: TechContributionItem): boolean {
    return item.partial_pct < 8;
  }

  protected isScoreRedTight(item: TechContributionItem): boolean {
    return item.unmitigated_pct < 8;
  }
}


