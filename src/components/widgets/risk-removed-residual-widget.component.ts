import { CommonModule } from '@angular/common';
import { Component, OnInit, ViewEncapsulation } from '@angular/core';
import { CyqScopeDropdownComponent } from './cyq-scope-dropdown.component';

export interface RiskBandSegment {
  id: string;
  riskBand: 'Medium' | 'High' | 'Critical';
  color: string;
  manDays: number;
  count: number;
  flex: number;
}

export interface RegionGroup {
  id: string;
  label: string;
  percent: number;
  count: number;
  manDays: number;
  color?: string;
  flex: number;
  segments?: RiskBandSegment[];
}

@Component({
  selector: 'app-risk-removed-residual-widget',
  standalone: true,
  imports: [CommonModule, CyqScopeDropdownComponent],
  encapsulation: ViewEncapsulation.None,
  template: `
    <div class="rrr-widget-shell">
      <section class="rrr-bar-card">
        <div class="rrr-card-header">
          <div>
            <h3 class="rrr-card-title">Risk removed vs residual risk</h3>
            <p class="rrr-card-desc">Control scoring distribution: Scored 1 (Risk Removed), Partial 0.25–0.75, and Score 0 (Unmitigated)</p>
          </div>
          <div style="display: flex; align-items: center; gap: 12px; flex-wrap: wrap;">
            <app-cyq-scope-dropdown
              [domain]="selectedDomain"
              [tech]="selectedTech"
              (scopeChanged)="onScopeChanged($event)"
            ></app-cyq-scope-dropdown>
            <div class="rrr-total-badge">
              Total Controls: <strong>{{ totalControls }}</strong> | Total Effort: <strong>{{ totalManDays }}</strong> md
            </div>
          </div>
        </div>

        <!-- The Continuous Stacked Bar with Regional Text: Risk Removed x% | Partial Mitigation x% | Unmitigated Risk x% -->
        <div class="rrr-stacked-bar-container">
          <div class="rrr-stacked-bar">
            <!-- 1. Green Region: Risk Removed (Score = 1.0) -->
            <div
              class="rrr-region region-green"
              [style.flex]="greenRegion.flex || 59"
              [title]="'Risk Removed: ' + greenRegion.count + ' controls (' + greenRegion.percent + '%), ' + greenRegion.manDays + ' md'"
            >
              <span class="region-label">Risk removed {{ greenRegion.percent }}%</span>
            </div>

            <!-- 2. Orange Region: Partial Mitigation (Scores 0.25, 0.5, 0.75) -->
            <div
              *ngIf="orangeRegion.flex > 0"
              class="rrr-region region-orange"
              [style.flex]="orangeRegion.flex"
              [title]="orangeLabel + ': ' + orangeRegion.count + ' controls (' + orangeRegion.percent + '%), ' + orangeTotalManDays + ' md'"
            >
              <span class="region-label">{{ orangeLabel }} {{ orangeRegion.percent }}%</span>
            </div>

            <!-- 3. Red Region: Unmitigated Risk (Score = 0.0) -->
            <div
              class="rrr-region region-red"
              [style.flex]="redRegion.flex || 41"
              [title]="redLabel + ': ' + redRegion.count + ' controls (' + redRegion.percent + '%), ' + redTotalManDays + ' md'"
            >
              <span class="region-label">{{ redLabel }} {{ redRegion.percent }}%</span>
            </div>
          </div>
        </div>

        <!-- Single Unified 'Effort Required' Box Below the Bar -->
        <div class="rrr-effort-container">
          <div class="rrr-effort-header">
            <div class="effort-title-wrap">
              <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="#58a6ff" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                <polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"></polygon>
              </svg>
              <h4 class="effort-title">Effort Required</h4>
            </div>
            <span class="effort-total-badge">{{ effortRequiredManDays }} Man-Days Total</span>
          </div>

          <div class="rrr-effort-cards">
            <!-- Orange Overall Effort Card (Partial Scores) -->
            <div class="effort-card effort-orange">
              <div class="effort-card-left">
                <span class="legend-dot" style="background: #FA9200; box-shadow: 0 0 8px rgba(250, 146, 0, 0.6);" title="Partial Mitigation"></span>
                <div class="effort-info">
                  <strong class="effort-name">{{ orangeLabel }}</strong>
                  <span class="effort-desc">Audit controls with partial compliance score (0.25, 0.5, 0.75)</span>
                </div>
              </div>
              <div class="effort-card-right">
                <span class="effort-val val-orange">{{ orangeTotalManDays }}</span>
                <span class="effort-unit">Man-Days</span>
              </div>
            </div>

            <!-- Red Overall Effort Card (Zero Scores / Gaps) -->
            <div class="effort-card effort-red">
              <div class="effort-card-left">
                <span class="legend-dot" style="background: #BA2525; box-shadow: 0 0 8px rgba(186, 37, 37, 0.6);" title="Unmitigated Risk"></span>
                <div class="effort-info">
                  <strong class="effort-name">{{ redLabel }}</strong>
                  <span class="effort-desc">Audit controls with score 0 (Open gaps / missing controls)</span>
                </div>
              </div>
              <div class="effort-card-right">
                <span class="effort-val val-red">{{ redTotalManDays }}</span>
                <span class="effort-unit">Man-Days</span>
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  `,
  styles: [`
    .rrr-widget-shell {
      display: block;
      font-family: "Manrope", "Segoe UI", sans-serif;
      color: #e6edf5;
    }

    /* Main Card */
    .rrr-bar-card {
      background: transparent;
      border: 1px solid rgba(255, 255, 255, 0.08);
      border-radius: 20px;
      padding: 24px 26px;
      box-shadow: inset 0 0 0 1px rgba(255, 255, 255, 0.04);
    }

    .rrr-card-header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      margin-bottom: 20px;
      gap: 16px;
      flex-wrap: wrap;
    }

    .rrr-card-title {
      margin: 0;
      font-size: 18px;
      font-weight: 800;
      color: #0070B9;
      letter-spacing: -0.01em;
    }

    .rrr-card-desc {
      margin: 4px 0 0;
      font-size: 12px;
      color: #9bb5ce;
    }

    .rrr-total-badge {
      font-size: 12px;
      color: #9bb5ce;
      background: rgba(7, 48, 74, 0.4);
      padding: 8px 16px;
      border-radius: 999px;
      border: 1px solid rgba(0, 112, 185, 0.35);
    }

    .rrr-total-badge strong {
      color: #ffffff;
      font-weight: 800;
      font-size: 13px;
    }

    /* Stacked Bar - Single Continuous Bar */
    .rrr-stacked-bar-container {
      margin: 10px 0 24px;
    }

    .rrr-stacked-bar {
      display: flex;
      height: 54px;
      border-radius: 14px;
      overflow: hidden;
      background: transparent;
      border: 1px solid rgba(255, 255, 255, 0.14);
      gap: 0;
      padding: 0;
    }

    .rrr-region {
      position: relative;
      display: flex;
      align-items: center;
      justify-content: center;
      overflow: hidden;
      border-right: 1px solid rgba(0, 0, 0, 0.2);
      transition: filter 0.2s ease;
      min-width: 60px;
    }

    .rrr-region:last-child {
      border-right: none;
    }

    .rrr-region:hover {
      filter: brightness(1.12);
      z-index: 2;
    }

    .region-green {
      background: #10b981;
    }

    .region-orange {
      background: #FA9200;
    }

    .region-red {
      background: #BA2525;
    }

    .sub-segments-bar {
      position: absolute;
      inset: 0;
      display: flex;
      width: 100%;
      height: 100%;
      pointer-events: none;
      z-index: 1;
    }

    .sub-seg {
      height: 100%;
      border-right: 1px solid rgba(0, 0, 0, 0.12);
    }

    .sub-seg:last-child {
      border-right: none;
    }

    .region-label {
      position: relative;
      z-index: 2;
      color: #ffffff;
      font-weight: 800;
      font-size: 13.5px;
      letter-spacing: 0.02em;
      text-shadow: 0 1px 4px rgba(0, 0, 0, 0.85), 0 0 10px rgba(0, 0, 0, 0.6);
      white-space: nowrap;
      padding: 0 10px;
    }

    /* Effort Required Container */
    .rrr-effort-container {
      margin-top: 18px;
      border-top: 1px solid rgba(255, 255, 255, 0.06);
      padding-top: 20px;
    }

    .rrr-effort-header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      margin-bottom: 14px;
    }

    .effort-title-wrap {
      display: flex;
      align-items: center;
      gap: 8px;
    }

    .effort-title {
      margin: 0;
      font-size: 14.5px;
      font-weight: 800;
      color: #58a6ff;
      letter-spacing: 0.03em;
      text-transform: uppercase;
    }

    .effort-total-badge {
      font-size: 12px;
      font-weight: 800;
      color: #f0f6fc;
      background: rgba(88, 166, 255, 0.12);
      border: 1px solid rgba(88, 166, 255, 0.3);
      padding: 4px 12px;
      border-radius: 999px;
    }

    .rrr-effort-cards {
      display: grid;
      grid-template-columns: repeat(2, 1fr);
      gap: 16px;
    }

    .effort-card {
      display: flex;
      justify-content: space-between;
      align-items: center;
      padding: 16px 20px;
      border-radius: 16px;
      background: rgba(255, 255, 255, 0.02);
      border: 1px solid rgba(255, 255, 255, 0.07);
      transition: all 0.2s ease;
      gap: 16px;
    }

    .effort-card:hover {
      background: rgba(7, 48, 74, 0.35);
      border-color: rgba(88, 166, 255, 0.35);
      transform: translateY(-1px);
    }

    .effort-orange { border-left: 3px solid #FA9200; }
    .effort-red { border-left: 3px solid #E64809; }

    .effort-card-left {
      display: flex;
      align-items: center;
      gap: 12px;
    }

    .dot-cluster {
      display: flex;
      align-items: center;
      gap: 5px;
      flex-shrink: 0;
    }

    .legend-dot {
      width: 10px;
      height: 10px;
      border-radius: 3px;
      flex-shrink: 0;
    }

    .dot-orange-1 { background: #FAAF00; }
    .dot-orange-2 { background: #FA9200; }
    .dot-orange-3 { background: #FA7900; }

    .dot-red-1 { background: #FC826A; }
    .dot-red-2 { background: #E64809; }
    .dot-red-3 { background: #BA2525; }

    .effort-info {
      display: flex;
      flex-direction: column;
      gap: 2px;
    }

    .effort-name {
      font-size: 14.5px;
      font-weight: 800;
      color: #ffffff;
    }

    .effort-desc {
      font-size: 11.5px;
      color: #8b949e;
    }

    .effort-card-right {
      display: flex;
      align-items: baseline;
      gap: 6px;
      text-align: right;
    }

    .effort-val {
      font-size: 24px;
      font-weight: 900;
      line-height: 1;
      letter-spacing: -0.01em;
    }

    .val-orange { color: #FA9200; }
    .val-red { color: #E64809; }

    .effort-unit {
      font-size: 11px;
      font-weight: 700;
      color: #8b949e;
      text-transform: uppercase;
    }

    @media (max-width: 900px) {
      .rrr-effort-cards {
        grid-template-columns: 1fr;
      }
    }
  `]
})
export class RiskRemovedResidualWidgetComponent implements OnInit {
  // Suggested taxonomy labels for executive presentation
  protected readonly orangeLabel = 'Partial Mitigation';
  protected readonly redLabel = 'Unmitigated Risk';

  protected selectedDomain = '';
  protected selectedTech = '';

  protected onScopeChanged(scope: { domain: string; tech: string; label: string }): void {
    this.selectedDomain = scope.domain;
    this.selectedTech = scope.tech;
  }

  protected totalControls = 2794;
  protected totalManDays = 13224;
  protected effortRequiredManDays = 5476.5;

  // 1. Green section (Score 1.0 = Risk Removed)
  protected greenRegion: RegionGroup = {
    id: 'green',
    label: 'Risk Removed',
    percent: 59,
    count: 1651,
    manDays: 7747.5,
    color: '#10b981',
    flex: 59
  };

  // 2. Orange sections (Scores 0.25, 0.5, 0.75: Medium -> High -> Critical from left to right)
  // Light: #FAAF00, Medium: #FA9200, Dark: #FA7900
  protected orangeSegments: RiskBandSegment[] = [
    { id: 'orange-med', riskBand: 'Medium', color: '#FAAF00', manDays: 0, count: 0, flex: 1 },
    { id: 'orange-high', riskBand: 'High', color: '#FA9200', manDays: 0, count: 0, flex: 1 },
    { id: 'orange-crit', riskBand: 'Critical', color: '#FA7900', manDays: 0, count: 0, flex: 1 }
  ];

  protected orangeRegion: RegionGroup = {
    id: 'orange',
    label: 'Partial Mitigation',
    percent: 0,
    count: 0,
    manDays: 0,
    flex: 0
  };

  // 3. Red sections (Score 0.0: Medium -> High -> Critical from left to right)
  // Light: #FC826A, Medium: #E64809, Dark: #BA2525
  protected redSegments: RiskBandSegment[] = [
    { id: 'red-med', riskBand: 'Medium', color: '#FC826A', manDays: 0, count: 211, flex: 211 },
    { id: 'red-high', riskBand: 'High', color: '#E64809', manDays: 4248.0, count: 730, flex: 730 },
    { id: 'red-crit', riskBand: 'Critical', color: '#BA2525', manDays: 1228.5, count: 202, flex: 202 }
  ];

  protected redRegion: RegionGroup = {
    id: 'red',
    label: 'Unmitigated Risk',
    percent: 41,
    count: 1143,
    manDays: 5476.5,
    flex: 41
  };

  ngOnInit(): void {
    this.fetchDataFromDb();
  }

  async fetchDataFromDb(): Promise<void> {
    // Offline snapshot data is already initialized in properties
    return;
  }

  protected get orangeTotalManDays(): number {
    return this.orangeRegion.manDays || this.orangeSegments.reduce((sum, s) => sum + s.manDays, 0);
  }

  protected get redTotalManDays(): number {
    return this.redRegion.manDays || this.redSegments.reduce((sum, s) => sum + s.manDays, 0);
  }
}
