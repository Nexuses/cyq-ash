import { CommonModule } from '@angular/common';
import { Component, HostListener, OnInit, inject } from '@angular/core';
import { CisaKevService, CostOfDoingNothingApiResponse } from '../../services/cisa-kev.service';

export interface KevCveItem {
  cve: string;
  name: string;
  technique: string;
  likelihood: 'High' | 'Medium' | 'Low';
  ransomware: boolean;
  notes?: string;
}

export interface TrajectoryRow {
  month: number;
  q: number;
  doNothing: number;
  yourPlan: number;
  fixed: boolean;
  x: number;
  yDoNothing: number;
  yYourPlan: number;
}

export interface BandConfig {
  name: 'High' | 'Medium' | 'Low';
  baseGrowth: number; // % per quarter
  existingKev: number;
  color: string;
  lightColor: string;
}

import { CyqScopeDropdownComponent } from './cyq-scope-dropdown.component';

@Component({
  selector: 'app-cost-of-doing-nothing-widget',
  standalone: true,
  imports: [CommonModule, CyqScopeDropdownComponent],
  template: `
    <div class="cdn-widget-shell">
      <!-- Section Header -->
      <header class="cdn-header">
        <div class="cdn-header-main">
          <div class="cdn-title-badge">
            <span class="cdn-pulse-dot"></span>
            <span>Executive Risk Trajectory</span>
          </div>
          <h2 class="cdn-title">Cost of Doing Nothing</h2>
          <p class="cdn-subtitle" *ngIf="viewMode === 'scenario'">
            Quantifying compounding organizational exposure when critical cyber gaps remain unaddressed vs proactive remediation.
          </p>
          <p class="cdn-subtitle" *ngIf="viewMode === 'allBands'">
            Left: how risk grows if the open critical gaps stay open. Right: what's driving it.
          </p>
        </div>

        <div class="cdn-header-right-group" style="display: flex; align-items: center; gap: 12px; flex-wrap: wrap;">
          <app-cyq-scope-dropdown (scopeChanged)="onScopeChanged($event)"></app-cyq-scope-dropdown>
          <div class="cdn-view-modes">
            <button
              type="button"
              class="cdn-mode-btn"
              [class.active]="viewMode === 'scenario'"
              (click)="viewMode = 'scenario'"
            >
              What-If Scenario Dial
            </button>
            <button
              type="button"
              class="cdn-mode-btn"
              [class.active]="viewMode === 'allBands'"
              (click)="viewMode = 'allBands'"
            >
              Multi-Band Model (0-12mo)
            </button>
          </div>
        </div>
      </header>

      <!-- Main Grid Layout -->
      <div class="cdn-layout-grid">
        <!-- LEFT: Simulation Graph -->
        <section class="cdn-card cdn-left-card">
          <!-- Controls Bar (Only in scenario mode) -->
          <div class="cdn-controls-bar" *ngIf="viewMode === 'scenario'">
            <div class="cdn-controls-row-main">
              <!-- Likelihood Selector (Dropdown) -->
              <div class="cdn-control-row">
                <span class="cdn-ctrl-lbl">Likelihood</span>
                <select
                  class="cdn-select"
                  [value]="selectedBand"
                  (change)="onBandSelectChange($event)"
                >
                  <option *ngFor="let bandKey of bandKeys" [value]="bandKey">
                    {{ bandKey }}
                  </option>
                </select>
              </div>

              <!-- Fix Timeline Selector (Dropdown) -->
              <div class="cdn-control-row">
                <span class="cdn-ctrl-lbl">Fix by</span>
                <select
                  class="cdn-select"
                  [value]="fixMonth"
                  (change)="onFixMonthSelectChange($event)"
                >
                  <option *ngFor="let opt of fixOptions" [value]="opt.month">
                    {{ opt.label }}
                  </option>
                </select>
              </div>

              <!-- New Exploits Input -->
              <div class="cdn-control-row cdn-new-vulns-row">
                <span class="cdn-ctrl-lbl">New vulns</span>
                <input
                  type="number"
                  id="exinput"
                  min="0"
                  step="1"
                  class="cdn-numin"
                  [value]="newVulns"
                  (input)="onNewVulnsChange($event)"
                />
                <span class="cdn-ctrlnote">actively-exploited (CISA KEV) added this year</span>
              </div>
            </div>
          </div>

          <!-- Multi-Band Overview Info (Only in allBands mode) -->
          <div class="cdn-bands-info-bar" *ngIf="viewMode === 'allBands'">
            <div class="cdn-band-stat" *ngFor="let b of bandKeys">
              <span class="cdn-band-indicator" [style.background]="bands[b].color"></span>
              <strong [style.color]="bands[b].color">{{ b }} Band:</strong>
              <span>+{{ bands[b].baseGrowth }}%/quarter compounding (+{{ bands[b].baseGrowth * 4 }}% by 12 mo)</span>
            </div>
          </div>

          <!-- Graph Title & Subtitle -->
          <div class="cdn-graph-meta">
            <div>
              <h3 class="cdn-graph-title" id="gtitle">
                
                <ng-container *ngIf="viewMode === 'allBands'">
                  Risk growth over today's open risk — by likelihood band
                </ng-container>
              </h3>
              <p class="cdn-graph-sub" *ngIf="viewMode === 'allBands'">
                0% = today's open risk (not zero). High-likelihood gaps compound fastest.
              </p>
            </div>
            <span class="cdn-graph-badge" *ngIf="viewMode === 'scenario'">
              Compounding Growth: {{ (adjustedGrowthRate).toFixed(1) }}%/qtr
              <span *ngIf="multiplier > 1.0" class="cdn-mult-tag">({{ multiplier.toFixed(2) }}x threat mult)</span>
            </span>
          </div>

          <!-- SVG Chart Container -->
          <div class="cdn-chart-container">
            <svg
              viewBox="0 0 560 330"
              class="cdn-chart-svg"
              preserveAspectRatio="xMidYMid meet"
              role="img"
              aria-label="Risk Trajectory Chart"
            >
              <!-- Background Grid Lines & Y-Axis Labels -->
              <g class="cdn-grid-lines">
                <ng-container *ngIf="viewMode === 'scenario'">
                  <ng-container *ngFor="let tick of yTicksScenario">
                    <line
                      [attr.x1]="chartMargins.left"
                      [attr.y1]="getYPos(tick)"
                      [attr.x2]="chartMargins.left + plotWidth"
                      [attr.y2]="getYPos(tick)"
                      stroke="rgba(255, 255, 255, 0.08)"
                      stroke-width="1"
                    />
                    <text
                      [attr.x]="chartMargins.left - 8"
                      [attr.y]="getYPos(tick) + 4"
                      text-anchor="end"
                      class="cdn-svg-tick"
                    >
                      {{ tick }}%
                    </text>
                  </ng-container>
                </ng-container>

                <ng-container *ngIf="viewMode === 'allBands'">
                  <ng-container *ngFor="let tick of yTicksAllBands">
                    <line
                      [attr.x1]="chartMargins.left"
                      [attr.y1]="getAllBandsYPos(tick)"
                      [attr.x2]="chartMargins.left + plotWidth"
                      [attr.y2]="getAllBandsYPos(tick)"
                      stroke="rgba(255, 255, 255, 0.08)"
                      stroke-width="1"
                    />
                    <text
                      [attr.x]="chartMargins.left - 8"
                      [attr.y]="getAllBandsYPos(tick) + 4"
                      text-anchor="end"
                      class="cdn-svg-tick"
                    >
                      +{{ tick }}%
                    </text>
                  </ng-container>
                </ng-container>
              </g>

              <!-- X-Axis Labels -->
              <g class="cdn-x-labels">
                <ng-container *ngFor="let mo of months; let i = index">
                  <text
                    [attr.x]="getXPos(i)"
                    [attr.y]="chartMargins.top + plotHeight + 24"
                    text-anchor="middle"
                    class="cdn-svg-x-label"
                  >
                    {{ monthLabels[i] }}
                  </text>
                </ng-container>
              </g>

              <!-- SCENARIO MODE RENDERING -->
              <ng-container *ngIf="viewMode === 'scenario'">
                <!-- Difference Area Shading -->
                <path
                  [attr.d]="scenarioAreaPath"
                  [attr.fill]="isPointsAvoided ? 'rgba(57, 201, 138, 0.15)' : 'rgba(255, 109, 95, 0.18)'"
                />

                <!-- Do Nothing Baseline Path (Dashed) -->
                <path
                  [attr.d]="doNothingLinePath"
                  fill="none"
                  stroke="#9bb5ce"
                  stroke-width="2"
                  stroke-dasharray="6 5"
                  opacity="0.85"
                />

                <!-- Your Plan Path (Solid Accent Line) -->
                <path
                  [attr.d]="yourPlanLinePath"
                  fill="none"
                  [attr.stroke]="isPointsAvoided ? '#39c98a' : '#ff6d5f'"
                  stroke-width="3"
                  stroke-linejoin="round"
                  stroke-linecap="round"
                />

                <!-- Your Plan Data Node Points & Labels -->
                <g *ngFor="let row of trajectoryData; let i = index">
                  <circle
                    [attr.cx]="row.x"
                    [attr.cy]="row.yYourPlan"
                    r="4"
                    fill="#07121d"
                    [attr.stroke]="isPointsAvoided ? '#39c98a' : '#ff6d5f'"
                    stroke-width="2.2"
                  />
                  <!-- Data Label -->
                  <text
                    [attr.x]="row.x + (i === 0 ? 5 : i === 4 ? -4 : 0)"
                    [attr.y]="row.yYourPlan - 9"
                    [attr.text-anchor]="i === 0 ? 'start' : i === 4 ? 'end' : 'middle'"
                    class="cdn-svg-point-label"
                    [attr.fill]="isPointsAvoided ? '#39c98a' : '#ff6d5f'"
                  >
                    {{ row.yourPlan.toFixed(1) }}%
                  </text>
                </g>
              </ng-container>

              <!-- ALL BANDS MODE RENDERING -->
              <ng-container *ngIf="viewMode === 'allBands'">
                <!-- Shaded Under-Area & Lines for Low, Medium, High -->
                <ng-container *ngFor="let bKey of bandOrder">
                  <path
                    [attr.d]="getAllBandsAreaPath(bKey)"
                    [attr.fill]="bands[bKey].color"
                    fill-opacity="0.08"
                  />
                  <path
                    [attr.d]="getAllBandsLinePath(bKey)"
                    fill="none"
                    [attr.stroke]="bands[bKey].color"
                    stroke-width="2.6"
                    stroke-linejoin="round"
                    stroke-linecap="round"
                  />
                  <!-- Points -->
                  <g *ngFor="let pt of getAllBandsPoints(bKey); let i = index">
                    <circle
                      [attr.cx]="pt.x"
                      [attr.cy]="pt.y"
                      r="3.6"
                      fill="#07121d"
                      [attr.stroke]="bands[bKey].color"
                      stroke-width="2"
                    />
                    <!-- Quarter Label on High or 12mo end label -->
                    <text
                      *ngIf="bKey === 'High' && i > 0"
                      [attr.x]="pt.x"
                      [attr.y]="pt.y - 9"
                      text-anchor="middle"
                      class="cdn-svg-point-label"
                      [attr.fill]="bands[bKey].color"
                    >
                      +{{ pt.val.toFixed(1) }}%
                    </text>
                    <text
                      *ngIf="i === 4 && bKey !== 'High'"
                      [attr.x]="pt.x + 9"
                      [attr.y]="pt.y + 4"
                      text-anchor="start"
                      class="cdn-svg-point-label"
                      [attr.fill]="bands[bKey].color"
                    >
                      +{{ pt.val.toFixed(1) }}%
                    </text>
                  </g>
                </ng-container>
                <text
                  [attr.x]="getXPos(0)"
                  [attr.y]="getAllBandsYPos(0) + 19"
                  font-size="10.5"
                  fill="#9bb5ce"
                >
                  0% = today's open risk
                </text>
              </ng-container>
            </svg>
          </div>

          <!-- Chart Legend & Bottom Delta Summary -->
          <footer class="cdn-chart-footer">
            <div class="cdn-legend" *ngIf="viewMode === 'scenario'">
              <div class="cdn-legend-item">
                <span class="cdn-line-sample cdn-line-dashed"></span>
                <span>Do nothing</span>
              </div>
              <div class="cdn-legend-item">
                <span class="cdn-line-sample cdn-line-solid" [style.background]="isPointsAvoided ? '#39c98a' : '#ff6d5f'"></span>
                <span>Your plan</span>
              </div>
            </div>

            <div class="cdn-legend" *ngIf="viewMode === 'allBands'">
              <div class="cdn-legend-item" *ngFor="let bKey of bandKeys">
                <span class="cdn-line-sample cdn-line-solid" [style.background]="bands[bKey].color"></span>
                <span>{{ bKey }} (+{{ bands[bKey].baseGrowth }}%/qtr)</span>
              </div>
            </div>

            <!-- Dynamic Delta Callout Banner (Scenario Mode) -->
            <div class="cdn-delta-callout" *ngIf="viewMode === 'scenario'">
              <ng-container *ngIf="deltaPointsAbs < 0.05">
                <span>Annual compounding rate: <strong>{{ trajectoryData[4].doNothing.toFixed(1) }}%</strong></span>
              </ng-container>
              <ng-container *ngIf="deltaPoints > 0.05">
                <span>Annual compounding rate: do nothing <strong>{{ trajectoryData[4].doNothing.toFixed(1) }}%</strong> → your plan <strong>{{ trajectoryData[4].yourPlan.toFixed(1) }}%</strong></span>
                <span class="cdn-delta-pill cdn-pill-good">
                  ▼ {{ deltaPoints.toFixed(1) }} pts avoided
                </span>
              </ng-container>
              <ng-container *ngIf="deltaPoints < -0.05">
                <span>Annual compounding rate: do nothing <strong>{{ trajectoryData[4].doNothing.toFixed(1) }}%</strong> → your plan <strong>{{ trajectoryData[4].yourPlan.toFixed(1) }}%</strong></span>
                <span class="cdn-delta-pill cdn-pill-alarm">
                  ▲ {{ deltaPointsAbs.toFixed(1) }} pts worse
                </span>
              </ng-container>
            </div>

            <!-- Calculation Formula Box -->
            <div class="cdn-formula-box">
              <div class="cdn-formula-header">
                <span class="cdn-formula-icon">📐</span>
                <span class="cdn-formula-title">Calculation Formula</span>
              </div>
              <div class="cdn-formula-content">
                <div class="cdn-formula-main-row">
                  <code class="cdn-formula-code cdn-formula-highlight">P = p * time * effective wt</code>
                </div>
                <div class="cdn-formula-breakdown">
                  <div class="cdn-formula-item">
                    <span class="cdn-formula-sym">P</span>
                    <span class="cdn-formula-eq">=</span>
                    <span class="cdn-formula-desc">probability of risk getting exploited / compounded over a defined time interval</span>
                  </div>
                  <div class="cdn-formula-item">
                    <span class="cdn-formula-sym">p</span>
                    <span class="cdn-formula-eq">=</span>
                    <span class="cdn-formula-desc">probability of risk getting exploited now</span>
                  </div>
                  <div class="cdn-formula-item">
                    <span class="cdn-formula-sym">effective wt</span>
                    <span class="cdn-formula-eq">=</span>
                    <span class="cdn-formula-desc">impact</span>
                  </div>
                </div>
              </div>
            </div>

            <!-- Model Note (All Bands Mode) -->
            <p class="cdn-model-note" *ngIf="viewMode === 'allBands'">
              Model B · expected-incidents × impact, summed onto each band's open risk. High band slope = <b>+12.5% / quarter</b> (matches the panel).
            </p>
          </footer>
        </section>

        <!-- RIGHT BOX 1: What-If Scenario Dial (CyQ_CostSection_GUI.html style) -->
        <aside class="cdn-card cdn-right-panel" *ngIf="viewMode === 'scenario'">
          <div class="cdn-panel-header">
            <span class="cdn-eyebrow">Why doing nothing compounds</span>
            <h3 class="cdn-panel-headline">
              The longer these critical gaps stay open, the faster your risk compounds
            </h3>
          </div>

          <!-- MITRE Context Banner -->
          <div class="cdn-threat-box">
            <span>
              Open critical gaps span <b>{{ tacticsList.length }} MITRE ATT&CK tactics</b>. The most‑matched technique is
              <b>{{ topTechniqueId }}</b> ({{ topTechniqueName }}).
            </span>
          </div>

          <!-- Metrics Tiles Grid (GUI Style) -->
          <div class="cdn-tiles-grid">
            <!-- Tile 1: Open Critical Gaps -->
            <div class="cdn-tile cdn-t-open">
              <div class="cdn-tl">Open critical gaps</div>
              <div class="cdn-big cdn-val-alarm">{{ openCriticalTotal }}</div>
              <div class="cdn-likelihood-box">
                <div class="cdn-likelihood-lbl">Likelihood</div>
                <div class="cdn-likelihood-tags">
                  <span class="cdn-lh-tag cdn-lh-high">
                    <span class="cdn-lh-dot" style="background:#ff6d5f"></span>
                    High {{ openCriticalHigh }}
                  </span>
                  <span class="cdn-lh-tag cdn-lh-med">
                    <span class="cdn-lh-dot" style="background:#e0a94a"></span>
                    Med {{ openCriticalMed }}
                  </span>
                  <span class="cdn-lh-tag cdn-lh-low">
                    <span class="cdn-lh-dot" style="background:#39c98a"></span>
                    Low {{ openCriticalLow }}
                  </span>
                </div>
              </div>
            </div>

            <!-- Tile 2: Compounding Rate -->
            <div class="cdn-tile cdn-t-rt">
              <div class="cdn-tl">Compounding rate</div>
              <div class="cdn-big cdn-val-indigo">
                +{{ (adjustedGrowthRate).toFixed(1) }}%<span class="cdn-sub-unit">/qtr</span>
              </div>
            </div>

            <!-- Tile 3: Matching CISA KEV (Full Width, Clickable) -->
            <div class="cdn-tile cdn-t-kev cdn-tile-full cdn-tile-interactive" (click)="openKevModal()">
              <div class="cdn-tl">Matching CISA KEV</div>
              <div class="cdn-big cdn-val-alarm">
                {{ matchingKevTotal }} 
              </div>
              <div class="cdn-line">
                <span class="cdn-dv">{{ highLikelihoodMatches }}</span> high‑likelihood of the <span class="cdn-dv">{{ matchingKevTotal }}</span>
              </div>
              <div class="cdn-line">MITRE tactics matched:</div>
              <div class="cdn-tags">
                <span
                  *ngFor="let t of tacticsList"
                  class="cdn-tag"
                  [ngClass]="{
                    'cdn-tag-control-wise': isMostGapsTactic(t) && !isMostKevTactic(t),
                    'cdn-tag-exploit-wise': isMostKevTactic(t)
                  }"
                  [attr.data-tooltip]="getTacticTooltip(t)"
                  [title]="getTacticTooltip(t)"
                >
                  {{ t }}
                </span>
              </div>
              <div class="cdn-line cdn-rw-tech-line">
                <span class="cdn-dv">{{ ransomwareTechniquesCount }}/{{ totalTechniquesCount }}</span> Exploit techniques used by ransomware
              </div>
              <button type="button" class="cdn-viewlink" (click)="$event.stopPropagation(); openKevModal()">
                View vulnerabilities ▸
              </button>
            </div>

            <!-- Tile 4: Threat Coverage (Full Width) -->
            <div class="cdn-tile cdn-t-th cdn-tile-full">
              <div class="cdn-tl">Threat coverage</div>
              <div class="cdn-line">
                <span class="cdn-dv">3</span> threat types matched:
              </div>
              <div class="cdn-tags">
                <span class="cdn-tag cdn-tag-max">Vulnerability Exploitation · most</span>
                <span class="cdn-tag">Malware / Drive‑by</span>
                <span class="cdn-tag">C2 / Botnet</span>
              </div>
            </div>
          </div>
        </aside>

        <!-- RIGHT BOX 2: Multi-Band Model (0-12mo) (CyQ_CostSection_Full.html style) -->
        <aside class="cdn-card cdn-right-panel" *ngIf="viewMode === 'allBands'">
          <div class="cdn-panel-header">
            <span class="cdn-eyebrow">Why doing nothing compounds</span>
            <h3 class="cdn-panel-headline">
              The longer these critical gaps stay open, the faster your risk compounds
            </h3>
          </div>

          <!-- MITRE Context Banner -->
          <div class="cdn-threat-box">
            <span>
              Open critical gaps span <b>{{ tacticsList.length }} MITRE ATT&CK tactics</b>. The most‑matched technique is
              <b>{{ topTechniqueId }}</b> ({{ topTechniqueName }}).
            </span>
          </div>

          <!-- Metrics Tiles 2x2 Grid (Full Style) -->
          <div class="cdn-tiles-grid">
            <!-- Tile 1: Open Critical Gaps -->
            <div class="cdn-tile cdn-t-open">
              <div class="cdn-lab">Open critical gaps</div>
              <div class="cdn-big cdn-val-alarm">
                {{ openCriticalTotal }}<span class="cdn-sub-slash"> / {{ openCriticalMax }}</span>
              </div>
              <div class="cdn-likelihood-box">
                <div class="cdn-likelihood-lbl">Likelihood</div>
                <div class="cdn-likelihood-tags">
                  <span class="cdn-lh-tag cdn-lh-high">
                    <span class="cdn-lh-dot" style="background:#ff6d5f"></span>
                    High {{ openCriticalHigh }}
                  </span>
                  <span class="cdn-lh-tag cdn-lh-med">
                    <span class="cdn-lh-dot" style="background:#e0a94a"></span>
                    Med {{ openCriticalMed }}
                  </span>
                  <span class="cdn-lh-tag cdn-lh-low">
                    <span class="cdn-lh-dot" style="background:#39c98a"></span>
                    Low {{ openCriticalLow }}
                  </span>
                </div>
              </div>
            </div>

            <!-- Tile 2: Matching CISA KEV -->
            <div class="cdn-tile cdn-t-kev cdn-tile-interactive" (click)="openKevModal()">
              <div class="cdn-lab">Matching CISA KEV</div>
              <div class="cdn-big cdn-val-alarm">{{ matchingKevTotal }}</div>
              <button type="button" class="cdn-viewlink" (click)="$event.stopPropagation(); openKevModal()">
                View vulnerabilities ▸
              </button>
            </div>

            <!-- Tile 3: Threat Coverage -->
            <div class="cdn-tile cdn-t-threat">
              <div class="cdn-lab">Threat coverage</div>
              <div class="cdn-big cdn-threat-title">Vuln Exploitation</div>
              <div class="cdn-sub-desc">then Malware · C2 · Credential Access</div>
            </div>

            <!-- Tile 4: Compounding Rate -->
            <div class="cdn-tile cdn-t-rate">
              <div class="cdn-lab">Compounding rate</div>
              <div class="cdn-big cdn-val-indigo">
                +12.5%<span class="cdn-sub-unit">/qtr</span>
              </div>
            </div>
          </div>
        </aside>
      </div>

      <!-- KEV VULNERABILITIES MODAL -->
      <div
        class="cdn-modal-backdrop"
        [class.open]="isKevModalOpen"
        (click)="onBackdropClick($event)"
      >
        <div
          class="cdn-modal-container"
          role="dialog"
          aria-label="CISA KEV Vulnerabilities"
          (click)="$event.stopPropagation()"
        >
          <header class="cdn-modal-header">
            <div>
              <h4 class="cdn-modal-title">Vulnerabilities matching CISA KEV</h4>
              <p class="cdn-modal-subtitle" *ngIf="viewMode === 'scenario'">
                {{ matchingKevTotal }} actively-exploited CVEs · sample shown (live from CISA KEV)
              </p>
              <p class="cdn-modal-subtitle" *ngIf="viewMode === 'allBands'">
                {{ matchingKevTotal }} actively-exploited CVEs on your open critical techniques · {{ ransomwareCount }} ransomware-linked · live list
              </p>
            </div>
            <button type="button" class="cdn-modal-close" (click)="closeKevModal()">✕</button>
          </header>

          <div class="cdn-cve-list">
            <div class="cdn-cve-row" *ngFor="let item of activeKevItems">
              <div class="cdn-cve-main">
                <a
                  [href]="'https://nvd.nist.gov/vuln/detail/' + item.cve"
                  target="_blank"
                  rel="noopener noreferrer"
                  class="cdn-cve-link"
                >
                  {{ item.cve }}
                  <span class="cdn-link-icon">↗</span>
                </a>
                <span class="cdn-cve-name">{{ item.name }} · {{ item.technique }}</span>
              </div>

              <div class="cdn-cve-side">
                <span class="cdn-rw-badge" *ngIf="item.ransomware">☣ ransomware</span>
                <span class="cdn-std-badge" *ngIf="!item.ransomware">—</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  `,
  styles: [`
    :host {
      display: block;
      width: 100%;
      color: #eef1f6;
      font-family: 'IBM Plex Sans', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
    }

    .cdn-widget-shell {
      position: relative;
      max-width: 1520px;
      margin: 0 auto;
      padding: 4px 0 24px;
    }

    /* Header */
    .cdn-header {
      display: flex;
      justify-content: space-between;
      align-items: flex-start;
      gap: 20px;
      margin-bottom: 24px;
      flex-wrap: wrap;
    }

    .cdn-title-badge {
      display: inline-flex;
      align-items: center;
      gap: 8px;
      padding: 4px 10px;
      border-radius: 999px;
      background: rgba(0, 112, 185, 0.16);
      border: 1px solid rgba(0, 112, 185, 0.35);
      color: #70c4ff;
      font-size: 11px;
      font-weight: 700;
      letter-spacing: 0.06em;
      text-transform: uppercase;
      margin-bottom: 8px;
    }

    .cdn-pulse-dot {
      width: 7px;
      height: 7px;
      border-radius: 50%;
      background: #0070B9;
      box-shadow: 0 0 8px #0070B9;
    }

    .cdn-title {
      font-size: 26px;
      font-weight: 700;
      letter-spacing: -0.02em;
      color: #ffffff;
      margin: 0 0 6px;
    }

    .cdn-subtitle {
      font-size: 14px;
      color: #9bb5ce;
      margin: 0;
      max-width: 760px;
      line-height: 1.45;
    }

    .cdn-view-modes {
      display: flex;
      gap: 8px;
      background: rgba(0, 0, 0, 0.6);
      border: 1px solid rgba(255, 255, 255, 0.1);
      padding: 5px;
      border-radius: 12px;
    }

    .cdn-mode-btn {
      padding: 8px 14px;
      border-radius: 8px;
      border: 0;
      background: transparent;
      color: #9bb5ce;
      font-size: 12.5px;
      font-weight: 600;
      cursor: pointer;
      transition: all 0.18s ease;
    }

    .cdn-mode-btn.active {
      background: #0070B9;
      color: #ffffff;
      box-shadow: 0 4px 12px rgba(0, 112, 185, 0.35);
    }

    /* Layout Grid */
    .cdn-layout-grid {
      display: grid;
      grid-template-columns: minmax(0, 1.45fr) minmax(0, 1fr);
      gap: 20px;
      align-items: stretch;
    }

    @media (max-width: 1100px) {
      .cdn-layout-grid {
        grid-template-columns: 1fr;
      }
    }

    .cdn-card {
      background: rgba(0, 0, 0, 0.5);
      border: 1px solid rgba(255, 255, 255, 0.09);
      border-radius: 20px;
      padding: 22px;
      backdrop-filter: blur(12px);
      box-shadow: 0 16px 36px rgba(0, 0, 0, 0.3);
      display: flex;
      flex-direction: column;
    }

    /* Left Card / Controls */
    .cdn-controls-bar {
      display: flex;
      align-items: center;
      padding-bottom: 10px;
      border-bottom: 1px solid rgba(255, 255, 255, 0.08);
      margin-bottom: 10px;
    }

    .cdn-controls-row-main {
      display: flex;
      align-items: center;
      gap: 14px;
      flex-wrap: nowrap;
      width: 100%;
      overflow-x: auto;
    }

    .cdn-control-row {
      display: inline-flex;
      gap: 6px;
      align-items: center;
      flex: 0 0 auto;
      white-space: nowrap;
    }

    .cdn-new-vulns-row {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      flex: 0 1 auto;
      min-width: 0;
    }

    .cdn-ctrl-lbl {
      font-size: 11px;
      font-weight: 700;
      letter-spacing: 0.02em;
      text-transform: uppercase;
      color: #9bb5ce;
      white-space: nowrap;
      flex-shrink: 0;
    }

    .cdn-btn-pills {
      display: flex;
      gap: 6px;
      flex-wrap: wrap;
      align-items: center;
    }

    .cdn-bband-btn {
      border: 1px solid rgba(255, 255, 255, 0.1);
      background: rgba(3, 15, 26, 0.7);
      color: #aab3c2;
      border-radius: 9px;
      padding: 5px 14px;
      font-size: 12.5px;
      font-weight: 600;
      cursor: pointer;
      transition: all 0.15s ease;
    }

    .cdn-bband-btn:hover {
      color: #ffffff;
      border-color: rgba(255, 255, 255, 0.2);
    }

    .cdn-bband-btn.on {
      background: var(--sel-color, #7c8cff);
      color: #ffffff;
      border-color: var(--sel-color, #7c8cff);
      box-shadow: 0 2px 8px rgba(0, 0, 0, 0.35);
    }

    .cdn-seg-btn {
      border: 1px solid rgba(255, 255, 255, 0.1);
      background: rgba(3, 15, 26, 0.7);
      color: #aab3c2;
      border-radius: 8px;
      padding: 5px 11px;
      font-size: 12px;
      font-weight: 600;
      cursor: pointer;
      font-family: 'IBM Plex Mono', monospace;
      transition: all 0.15s ease;
    }

    .cdn-seg-btn:hover {
      color: #ffffff;
      border-color: rgba(255, 255, 255, 0.2);
    }

    .cdn-seg-btn.on {
      background: #e0a94a;
      color: #07121d;
      border-color: #e0a94a;
      font-weight: 700;
      box-shadow: 0 2px 8px rgba(224, 169, 74, 0.3);
    }

    .cdn-select {
      background-color: #0d1624;
      border: 1px solid #223247;
      border-radius: 8px;
      color: #f5f7fb;
      font-size: 12px;
      font-weight: 600;
      padding: 5px 24px 5px 9px;
      outline: none;
      cursor: pointer;
      appearance: none;
      -webkit-appearance: none;
      -moz-appearance: none;
      background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='10' height='10' viewBox='0 0 24 24' fill='none' stroke='%2370c4ff' stroke-width='2.5' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpolyline points='6 9 12 15 18 9'%3E%3C/polyline%3E%3C/svg%3E");
      background-repeat: no-repeat;
      background-position: right 8px center;
      transition: all 0.15s ease;
      width: auto;
      min-width: max-content;
      flex: 0 0 auto;
    }

    .cdn-select:hover {
      border-color: #0070B9;
      background-color: #121e30;
    }

    .cdn-select:focus {
      border-color: #70c4ff;
      box-shadow: 0 0 0 2px rgba(0, 112, 185, 0.35);
    }

    .cdn-select option {
      background: #0a121d;
      color: #ffffff;
      padding: 8px;
    }

    .cdn-numin {
      width: 54px;
      font-family: 'IBM Plex Mono', monospace;
      font-weight: 700;
      font-size: 13px;
      padding: 4px 6px;
      border: 1px solid #e0a94a;
      border-radius: 8px;
      background: rgba(224, 169, 74, 0.1);
      color: #e0a94a;
      outline: none;
      text-align: center;
      flex: 0 0 auto;
    }

    .cdn-numin:focus {
      box-shadow: 0 0 0 2px rgba(224, 169, 74, 0.3);
    }

    .cdn-ctrlnote {
      font-size: 11px;
      color: #9bb5ce;
      white-space: nowrap;
    }

    /* All Bands Info Bar */
    .cdn-bands-info-bar {
      display: flex;
      flex-wrap: wrap;
      gap: 16px;
      padding-bottom: 14px;
      border-bottom: 1px solid rgba(255, 255, 255, 0.08);
      margin-bottom: 14px;
    }

    .cdn-band-stat {
      display: flex;
      align-items: center;
      gap: 7px;
      font-size: 12px;
      color: #9bb5ce;
    }

    .cdn-band-indicator {
      width: 10px;
      height: 10px;
      border-radius: 3px;
    }

    /* Graph Meta */
    .cdn-graph-meta {
      display: flex;
      justify-content: space-between;
      align-items: flex-start;
      margin-bottom: 2px;
      gap: 16px;
    }

    .cdn-graph-title {
      font-size: 15px;
      font-weight: 600;
      color: #f5f7fb;
      margin: 0;
    }

    .cdn-graph-sub {
      color: #9bb5ce;
      font-size: 12.5px;
      margin: 3px 0 0;
    }

    .cdn-graph-badge {
      font-family: 'IBM Plex Mono', monospace;
      font-size: 11px;
      font-weight: 700;
      color: #70c4ff;
      background: rgba(0, 112, 185, 0.15);
      padding: 3px 8px;
      border-radius: 6px;
      border: 1px solid rgba(0, 112, 185, 0.3);
      white-space: nowrap;
    }

    .cdn-mult-tag {
      color: #e0a94a;
      margin-left: 4px;
    }

    /* Chart SVG */
    .cdn-chart-container {
      width: 100%;
      margin: 0;
    }

    .cdn-chart-svg {
      width: 100%;
      height: auto;
      display: block;
    }

    .cdn-svg-tick {
      fill: #6f7a8c;
      font-family: 'IBM Plex Sans', sans-serif;
      font-size: 10.5px;
      font-weight: 500;
    }

    .cdn-svg-x-label {
      fill: #9bb5ce;
      font-family: 'IBM Plex Sans', sans-serif;
      font-size: 11.5px;
      font-weight: 600;
    }

    .cdn-svg-point-label {
      font-family: 'IBM Plex Mono', monospace;
      font-size: 10.5px;
      font-weight: 700;
    }

    /* Chart Footer */
    .cdn-chart-footer {
      margin-top: 16px;
      padding-top: 14px;
      border-top: 1px solid rgba(255, 255, 255, 0.08);
      display: flex;
      flex-direction: column;
      gap: 12px;
    }

    .cdn-legend {
      display: flex;
      flex-wrap: wrap;
      gap: 16px;
      font-size: 12px;
      color: #aab3c2;
    }

    .cdn-legend-item {
      display: flex;
      align-items: center;
      gap: 7px;
    }

    .cdn-line-sample {
      width: 16px;
      height: 0;
      border-radius: 2px;
    }

    .cdn-line-dashed {
      border-top: 2.5px dashed #9bb5ce;
    }

    .cdn-line-solid {
      border-top: 3px solid;
      height: 0;
    }

    .cdn-delta-callout {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
      padding: 10px 14px;
      border-radius: 10px;
      background: rgba(3, 19, 32, 0.85);
      border: 1px solid rgba(255, 255, 255, 0.06);
      font-size: 13px;
      color: #eef1f6;
    }

    .cdn-delta-pill {
      font-family: 'IBM Plex Mono', monospace;
      font-weight: 700;
      font-size: 12px;
      padding: 3px 8px;
      border-radius: 6px;
      white-space: nowrap;
    }

    .cdn-pill-good {
      background: rgba(57, 201, 138, 0.15);
      color: #39c98a;
      border: 1px solid rgba(57, 201, 138, 0.35);
    }

    .cdn-pill-alarm {
      background: rgba(255, 109, 95, 0.15);
      color: #ff6d5f;
      border: 1px solid rgba(255, 109, 95, 0.35);
    }

    .cdn-model-note {
      font-size: 11.5px;
      color: #9bb5ce;
      margin: 0;
      line-height: 1.45;
    }

    .cdn-model-note b {
      color: #eef1f6;
    }

    /* Formula Box */
    .cdn-formula-box {
      background: rgba(3, 19, 32, 0.75);
      border: 1px solid rgba(0, 112, 185, 0.22);
      border-radius: 10px;
      padding: 10px 14px;
      display: flex;
      flex-direction: column;
      gap: 8px;
    }

    .cdn-formula-header {
      display: flex;
      align-items: center;
      gap: 6px;
    }

    .cdn-formula-icon {
      font-size: 12px;
    }

    .cdn-formula-title {
      font-size: 10.5px;
      font-weight: 700;
      letter-spacing: 0.05em;
      text-transform: uppercase;
      color: #70c4ff;
    }

    .cdn-formula-content {
      display: flex;
      flex-direction: column;
      gap: 6px;
    }

    .cdn-formula-main-row {
      display: flex;
      align-items: center;
    }

    .cdn-formula-highlight {
      font-family: 'IBM Plex Mono', monospace;
      font-size: 13px;
      font-weight: 700;
      color: #70c4ff;
      background: rgba(0, 112, 185, 0.15);
      padding: 4px 10px;
      border-radius: 6px;
      border: 1px solid rgba(0, 112, 185, 0.35);
      letter-spacing: 0.02em;
    }

    .cdn-formula-breakdown {
      display: flex;
      flex-direction: column;
      gap: 4px;
      margin-top: 2px;
      padding-top: 6px;
      border-top: 1px dashed rgba(255, 255, 255, 0.08);
    }

    .cdn-formula-item {
      display: flex;
      align-items: baseline;
      gap: 6px;
      font-size: 11px;
      line-height: 1.4;
    }

    .cdn-formula-sym {
      font-family: 'IBM Plex Mono', monospace;
      font-weight: 700;
      color: #e0a94a;
      white-space: nowrap;
      min-width: 86px;
    }

    .cdn-formula-eq {
      color: #9bb5ce;
      font-weight: 600;
    }

    .cdn-formula-desc {
      color: #c0d3e5;
    }

    /* Right Panel (Shared) */
    .cdn-right-panel {
      display: flex;
      flex-direction: column;
      gap: 14px;
    }

    .cdn-eyebrow {
      font-size: 11px;
      font-weight: 700;
      letter-spacing: 0.08em;
      text-transform: uppercase;
      color: #ff6d5f;
      margin: 0 0 4px;
      display: block;
    }

    .cdn-panel-headline {
      font-size: 18px;
      font-weight: 600;
      line-height: 1.3;
      color: #ffffff;
      margin: 0 0 12px;
    }

    .cdn-threat-box {
      background: rgba(255, 109, 95, 0.12);
      border-radius: 12px;
      padding: 12px 14px;
      font-size: 13.5px;
      line-height: 1.5;
      color: #eef1f6;
      border: 1px solid rgba(255, 109, 95, 0.25);
    }

    .cdn-threat-box b {
      color: #ff6d5f;
    }

    .cdn-tiles-grid {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 11px;
    }

    .cdn-tile {
      background: rgba(3, 15, 26, 0.7);
      border: 1px solid rgba(255, 255, 255, 0.08);
      border-radius: 13px;
      padding: 13px 14px;
      display: flex;
      flex-direction: column;
    }

    .cdn-tile-full {
      grid-column: 1 / -1;
    }

    .cdn-tile-interactive {
      cursor: pointer;
      transition: all 0.18s ease;
    }

    .cdn-tile-interactive:hover {
      background: rgba(7, 48, 74, 0.45);
      border-color: rgba(0, 112, 185, 0.45);
    }

    .cdn-tl, .cdn-lab {
      font-size: 10px;
      font-weight: 600;
      letter-spacing: 0.03em;
      text-transform: uppercase;
      color: #6f7a8c;
      margin: 0 0 6px;
    }

    .cdn-big {
      font-size: 24px;
      font-weight: 700;
      font-family: 'IBM Plex Mono', monospace;
      line-height: 1;
    }

    .cdn-val-alarm {
      color: #ff6d5f;
    }

    .cdn-val-indigo {
      color: #7c8cff;
    }

    .cdn-sub-slash {
      font-size: 14px;
      color: #6f7a8c;
      font-weight: 500;
    }

    .cdn-sub-unit {
      font-size: 12px;
      color: #6f7a8c;
      font-weight: 500;
      font-family: 'IBM Plex Sans', sans-serif;
    }

    .cdn-sub-desc {
      font-size: 11px;
      color: #aab3c2;
      margin-top: 5px;
      line-height: 1.35;
    }

    .cdn-threat-title {
      font-size: 14.5px;
      font-family: 'IBM Plex Sans', sans-serif;
      font-weight: 700;
    }

    .cdn-line {
      font-size: 12px;
      color: #aab3c2;
      margin-top: 7px;
    }

    .cdn-likelihood-box {
      margin-top: 9px;
      padding-top: 8px;
      border-top: 1px solid rgba(255, 255, 255, 0.07);
      display: flex;
      flex-direction: column;
      gap: 5px;
    }

    .cdn-likelihood-lbl {
      font-size: 10px;
      font-weight: 700;
      letter-spacing: 0.05em;
      text-transform: uppercase;
      color: #70c4ff;
    }

    .cdn-likelihood-tags {
      display: flex;
      align-items: center;
      gap: 5px;
      flex-wrap: wrap;
    }

    .cdn-lh-tag {
      display: inline-flex;
      align-items: center;
      gap: 5px;
      font-size: 11px;
      font-weight: 600;
      padding: 2px 7px;
      border-radius: 5px;
    }

    .cdn-lh-high {
      background: rgba(255, 109, 95, 0.14);
      border: 1px solid rgba(255, 109, 95, 0.35);
      color: #ff8c80;
    }

    .cdn-lh-med {
      background: rgba(224, 169, 74, 0.14);
      border: 1px solid rgba(224, 169, 74, 0.35);
      color: #f3c473;
    }

    .cdn-lh-low {
      background: rgba(57, 201, 138, 0.14);
      border: 1px solid rgba(57, 201, 138, 0.35);
      color: #6fe3b1;
    }

    .cdn-lh-dot {
      width: 6px;
      height: 6px;
      border-radius: 50%;
    }

    .cdn-dv {
      font-weight: 700;
      color: #5b9dff;
    }

    .cdn-tags {
      display: flex;
      flex-wrap: wrap;
      gap: 6px;
      margin-top: 6px;
    }

    .cdn-tag {
      font-size: 10.5px;
      font-weight: 600;
      padding: 3px 8px;
      border-radius: 6px;
      background: rgba(255, 255, 255, 0.05);
      border: 1px solid rgba(255, 255, 255, 0.08);
      color: #aab3c2;
      position: relative;
      transition: all 0.15s ease;
    }

    .cdn-tag-control-wise {
      border-color: #e0a94a;
      background: rgba(224, 169, 74, 0.16);
      color: #f3c473;
      font-weight: 700;
      cursor: help;
    }

    .cdn-tag-control-wise:hover {
      background: rgba(224, 169, 74, 0.28);
      border-color: #f3c473;
      color: #ffffff;
    }

    .cdn-tag-exploit-wise {
      border-color: #ff6d5f;
      background: rgba(255, 109, 95, 0.16);
      color: #ff8c80;
      font-weight: 700;
      cursor: help;
    }

    .cdn-tag-exploit-wise:hover {
      background: rgba(255, 109, 95, 0.28);
      border-color: #ff8c80;
      color: #ffffff;
    }

    .cdn-tag[data-tooltip]:not([data-tooltip=""]):hover::after {
      content: attr(data-tooltip);
      position: absolute;
      bottom: calc(100% + 6px);
      left: 50%;
      transform: translateX(-50%);
      background: #0d1e30;
      color: #ffffff;
      padding: 3px 7px;
      border-radius: 4px;
      font-size: 10px;
      font-weight: 700;
      letter-spacing: 0.03em;
      white-space: nowrap;
      pointer-events: none;
      z-index: 100;
      border: 1px solid rgba(255, 255, 255, 0.2);
      box-shadow: 0 4px 12px rgba(0, 0, 0, 0.5);
    }

    .cdn-tag-max {
      border-color: #ff6d5f;
      background: rgba(255, 109, 95, 0.15);
      color: #ff6d5f;
    }

    .cdn-tag-rw {
      border-color: #ff6d5f;
      background: rgba(255, 109, 95, 0.15);
      color: #ff6d5f;
    }

    .cdn-viewlink {
      margin-top: 8px;
      font-size: 11px;
      font-weight: 700;
      font-family: 'IBM Plex Mono', monospace;
      color: #ff6d5f;
      cursor: pointer;
      border: none;
      background: none;
      padding: 0;
      text-align: left;
      display: inline-block;
    }

    .cdn-viewlink:hover {
      text-decoration: underline;
    }

    .cdn-badge {
      display: inline-block;
      font-size: 9px;
      font-weight: 700;
      font-family: 'IBM Plex Mono', monospace;
      padding: 2px 6px;
      border-radius: 5px;
      margin-top: 8px;
      align-self: flex-start;
    }

    .cdn-badge-rw {
      background: rgba(255, 109, 95, 0.15);
      color: #ff6d5f;
    }

    /* Modal */
    .cdn-modal-backdrop {
      position: fixed;
      inset: 0;
      background: rgba(0, 0, 0, 0.72);
      backdrop-filter: blur(8px);
      display: none;
      align-items: center;
      justify-content: center;
      padding: 20px;
      z-index: 100;
    }

    .cdn-modal-backdrop.open {
      display: flex;
    }

    .cdn-modal-container {
      background: #161b23;
      border: 1px solid #242c38;
      border-radius: 16px;
      max-width: 540px;
      width: 100%;
      max-height: 80vh;
      display: flex;
      flex-direction: column;
      box-shadow: 0 24px 64px rgba(0, 0, 0, 0.6);
      overflow: hidden;
    }

    .cdn-modal-header {
      display: flex;
      justify-content: space-between;
      align-items: flex-start;
      padding: 20px 22px 12px;
      border-bottom: 1px solid #242c38;
      gap: 16px;
    }

    .cdn-modal-title {
      font-size: 16px;
      font-weight: 600;
      color: #eef1f6;
      margin: 0 0 4px;
    }

    .cdn-modal-subtitle {
      font-size: 12px;
      color: #6f7a8c;
      margin: 0;
      line-height: 1.4;
    }

    .cdn-modal-close {
      background: none;
      border: 0;
      color: #6f7a8c;
      font-size: 20px;
      cursor: pointer;
      padding: 0;
      line-height: 1;
      transition: color 0.15s ease;
    }

    .cdn-modal-close:hover {
      color: #ffffff;
    }

    .cdn-cve-list {
      padding: 12px 22px 20px;
      overflow-y: auto;
      display: flex;
      flex-direction: column;
      gap: 0;
    }

    .cdn-cve-row {
      display: grid;
      grid-template-columns: 1fr auto;
      gap: 10px;
      align-items: center;
      padding: 9px 0;
      border-bottom: 1px solid #242c38;
      font-size: 13px;
    }

    .cdn-cve-main {
      display: flex;
      flex-direction: column;
      gap: 2px;
    }

    .cdn-cve-link {
      font-family: 'IBM Plex Mono', monospace;
      font-size: 13px;
      font-weight: 700;
      color: #7c8cff;
      text-decoration: none;
      display: inline-flex;
      align-items: center;
      gap: 4px;
    }

    .cdn-cve-link:hover {
      text-decoration: underline;
    }

    .cdn-link-icon {
      font-size: 11px;
    }

    .cdn-cve-name {
      font-size: 11.5px;
      color: #aab3c2;
    }

    .cdn-rw-badge {
      font-family: 'IBM Plex Mono', monospace;
      font-size: 9px;
      font-weight: 700;
      color: #ff6d5f;
      background: rgba(255, 109, 95, 0.15);
      padding: 2px 6px;
      border-radius: 5px;
      white-space: nowrap;
    }

    .cdn-std-badge {
      font-family: 'IBM Plex Mono', monospace;
      font-size: 9px;
      color: #6f7a8c;
      padding: 2px 6px;
      white-space: nowrap;
    }
  `]
})
export class CostOfDoingNothingWidgetComponent implements OnInit {
  private readonly cisaKevService = inject(CisaKevService);

  protected viewMode: 'scenario' | 'allBands' = 'scenario';

  // Constants
  protected readonly TODAY = 100.0;
  protected readonly FLOOR = 2.0;
  protected readonly months = [0, 3, 6, 9, 12];
  protected readonly monthLabels = ['Today', '3 mo', '6 mo', '9 mo', '12 mo'];

  protected selectedDomain = '';
  protected selectedTech = '';

  protected onScopeChanged(scope: { domain: string; tech: string; label: string }): void {
    this.selectedDomain = scope.domain;
    this.selectedTech = scope.tech;
  }

  // CISA KEV & Gaps Dynamic Correlation Data
  protected matchingKevTotal = 1244;
  protected highLikelihoodMatches = 133;
  protected ransomwareCount = 278;
  protected ransomwareTechniquesCount = 6;
  protected totalTechniquesCount = 6;
  protected tacticsList: string[] = [
    'Credential Access (92 Gaps)',
    'Initial Access (51 Gaps)',
    'Lateral Movement (49 Gaps)',
    'Impact (33 Gaps)'
  ];
  protected mitreTactics: string[] = ['T1190', 'T1059', 'T1078', 'T1566'];
  protected topTechniqueId = 'T1190';
  protected topTechniqueName = 'Exploit Public-Facing Application';
  protected mostCisaKevMatched = 'Initial Access (1,038 CVEs)';
  protected openCriticalTotal = 34;
  protected openCriticalMax = 82;
  protected openCriticalHigh = 71;
  protected openCriticalMed = 221;
  protected openCriticalLow = 119;

  // Bands configuration
  protected bands: Record<'High' | 'Medium' | 'Low', BandConfig> = {
    High: {
      name: 'High',
      baseGrowth: 12.5,
      existingKev: 48,
      color: '#ff6d5f',
      lightColor: '#ff8c80'
    },
    Medium: {
      name: 'Medium',
      baseGrowth: 6.25,
      existingKev: 22,
      color: '#e0a94a',
      lightColor: '#f3c473'
    },
    Low: {
      name: 'Low',
      baseGrowth: 2.5,
      existingKev: 7,
      color: '#39c98a',
      lightColor: '#6fe3b1'
    }
  };

  public ngOnInit(): void {
    this.cisaKevService.getCostOfDoingNothingData().subscribe({
      next: (res: CostOfDoingNothingApiResponse | null) => {
        if (res) {
          if (res.matching_cisa_kev) {
            this.matchingKevTotal = res.matching_cisa_kev.total || 1678;
            this.highLikelihoodMatches = res.matching_cisa_kev.high_likelihood_matches || 846;
            this.ransomwareCount = res.matching_cisa_kev.ransomware_linked || 350;
            if (res.matching_cisa_kev.ransomware_techniques_count !== undefined) {
              this.ransomwareTechniquesCount = res.matching_cisa_kev.ransomware_techniques_count;
            }
            if (res.matching_cisa_kev.total_techniques_count !== undefined) {
              this.totalTechniquesCount = res.matching_cisa_kev.total_techniques_count;
            } else if (res.mitre_technique_summary?.total_techniques_spanned) {
              this.totalTechniquesCount = res.mitre_technique_summary.total_techniques_spanned;
            }
            if (res.matching_cisa_kev.tactics && res.matching_cisa_kev.tactics.length > 0) {
              this.tacticsList = res.matching_cisa_kev.tactics;
            }
            if (res.matching_cisa_kev.most_cisa_kev_matched) {
              this.mostCisaKevMatched = res.matching_cisa_kev.most_cisa_kev_matched;
            }
          }
          if (res.open_critical_gaps) {
            this.openCriticalTotal = res.open_critical_gaps.total || 5;
            this.openCriticalMax = res.open_critical_gaps.max || 7;
            this.openCriticalHigh = res.open_critical_gaps.high || 3;
            this.openCriticalMed = res.open_critical_gaps.medium || 1;
            this.openCriticalLow = res.open_critical_gaps.low || 1;
          }
          if (res.bands) {
            this.bands = res.bands;
          }
          if (res.mitre_technique_summary) {
            if (res.mitre_technique_summary.top_technique) {
              this.topTechniqueId = res.mitre_technique_summary.top_technique;
              this.mitreTactics = [res.mitre_technique_summary.top_technique, 'T1059', 'T1078', 'T1566'];
            }
            if (res.mitre_technique_summary.top_technique_name) {
              this.topTechniqueName = res.mitre_technique_summary.top_technique_name;
            }
          }
          if (res.kev_items && res.kev_items.length > 0) {
            this.kevItemsAllBands = res.kev_items;
            this.kevItemsScenario = res.kev_items;
          }
        }
      },
      error: () => {
        // Fallbacks already pre-populated
      }
    });
  }

  protected readonly bandKeys: Array<'High' | 'Medium' | 'Low'> = ['High', 'Medium', 'Low'];
  protected readonly bandOrder: Array<'High' | 'Medium' | 'Low'> = ['Low', 'Medium', 'High'];

  protected readonly fixOptions = [
    { label: 'Now', month: 0 },
    { label: '3 mo', month: 3 },
    { label: '6 mo', month: 6 },
    { label: '9 mo', month: 9 },
    { label: 'Never', month: 9999 }
  ];

  // Active state
  protected selectedBand: 'High' | 'Medium' | 'Low' = 'High';
  protected fixMonth = 9999;
  protected newVulns = 0;
  protected isKevModalOpen = false;

  // Chart dimensions & margins
  protected readonly svgWidth = 560;
  protected readonly svgHeight = 330;
  protected readonly chartMargins = { top: 14, right: 30, bottom: 42, left: 48 };

  protected get plotWidth(): number {
    return this.svgWidth - this.chartMargins.left - this.chartMargins.right;
  }

  protected get plotHeight(): number {
    return this.svgHeight - this.chartMargins.top - this.chartMargins.bottom;
  }

  // Ticks
  protected readonly yTicksScenario = [0, 40, 80, 120, 160];
  protected readonly yMaxScenario = 175;

  protected readonly yTicksAllBands = [0, 10, 20, 30, 40, 50];
  protected readonly yMaxAllBands = 55;

  // Representative CISA KEV data from the do nothing folder
  protected kevItemsScenario: KevCveItem[] = [
    {
      cve: 'CVE-2021-44228',
      name: 'Apache Log4j (Log4Shell)',
      technique: 'T1190 · High',
      likelihood: 'High',
      ransomware: true
    },
    {
      cve: 'CVE-2023-34362',
      name: 'MOVEit Transfer SQLi',
      technique: 'T1190',
      likelihood: 'High',
      ransomware: true
    },
    {
      cve: 'CVE-2021-26855',
      name: 'MS Exchange ProxyLogon',
      technique: 'T1190',
      likelihood: 'High',
      ransomware: true
    },
    {
      cve: 'CVE-2024-3400',
      name: 'PAN-OS GlobalProtect RCE',
      technique: 'T1190',
      likelihood: 'High',
      ransomware: false
    }
  ];

  protected kevItemsAllBands: KevCveItem[] = [
    {
      cve: 'CVE-2021-44228',
      name: 'Apache Log4j (Log4Shell) RCE',
      technique: 'T1190',
      likelihood: 'High',
      ransomware: true
    },
    {
      cve: 'CVE-2023-34362',
      name: 'Progress MOVEit Transfer SQLi',
      technique: 'T1190',
      likelihood: 'High',
      ransomware: true
    },
    {
      cve: 'CVE-2021-26855',
      name: 'Microsoft Exchange ProxyLogon',
      technique: 'T1190',
      likelihood: 'High',
      ransomware: true
    },
    {
      cve: 'CVE-2019-19781',
      name: 'Citrix ADC / Gateway RCE',
      technique: 'T1190',
      likelihood: 'High',
      ransomware: true
    },
    {
      cve: 'CVE-2018-13379',
      name: 'Fortinet FortiOS SSL-VPN path traversal',
      technique: 'T1190',
      likelihood: 'Medium',
      ransomware: true
    },
    {
      cve: 'CVE-2022-1388',
      name: 'F5 BIG-IP iControl REST auth bypass',
      technique: 'T1190',
      likelihood: 'Medium',
      ransomware: false
    },
    {
      cve: 'CVE-2024-3400',
      name: 'Palo Alto PAN-OS GlobalProtect RCE',
      technique: 'T1190',
      likelihood: 'High',
      ransomware: false
    }
  ];

  protected get activeKevItems(): KevCveItem[] {
    return this.kevItemsAllBands && this.kevItemsAllBands.length > 0 ? this.kevItemsAllBands : this.kevItemsScenario;
  }

  public getMostGapsTactic(): string {
    return this.tacticsList && this.tacticsList.length > 0 ? this.tacticsList[0] : '';
  }

  public isMostGapsTactic(tacticStr: string): boolean {
    return tacticStr === this.getMostGapsTactic();
  }

  public isMostKevTactic(tacticStr: string): boolean {
    if (!this.mostCisaKevMatched || !tacticStr) return false;
    const baseTactic = tacticStr.split('(')[0].trim().toLowerCase();
    const baseKev = this.mostCisaKevMatched.split('(')[0].trim().toLowerCase();
    return baseTactic === baseKev;
  }

  public getTacticTooltip(tacticStr: string): string {
    if (this.isMostKevTactic(tacticStr)) {
      return 'Exploit wise';
    }
    if (this.isMostGapsTactic(tacticStr)) {
      return 'Control Wise';
    }
    return '';
  }

  @HostListener('document:keydown', ['$event'])
  protected handleKeyboardEvent(event: KeyboardEvent): void {
    if (event.key === 'Escape' && this.isKevModalOpen) {
      this.closeKevModal();
    }
  }

  protected setBand(band: 'High' | 'Medium' | 'Low'): void {
    this.selectedBand = band;
  }

  protected setFixMonth(month: number): void {
    this.fixMonth = month;
  }

  protected onNewVulnsChange(event: Event): void {
    const val = parseInt((event.target as HTMLInputElement).value, 10);
    this.newVulns = isNaN(val) || val < 0 ? 0 : val;
  }

  protected openKevModal(): void {
    this.isKevModalOpen = true;
  }

  protected closeKevModal(): void {
    this.isKevModalOpen = false;
  }

  protected onBackdropClick(event: MouseEvent): void {
    if (event.target === event.currentTarget) {
      this.closeKevModal();
    }
  }

  // Model Computations
  protected get currentBandConfig(): BandConfig {
    return this.bands[this.selectedBand];
  }

  protected get multiplier(): number {
    const existing = this.currentBandConfig.existingKev;
    return existing > 0 ? (existing + this.newVulns) / existing : 1.0;
  }

  protected get adjustedGrowthRate(): number {
    return this.currentBandConfig.baseGrowth * this.multiplier;
  }

  protected get trajectoryData(): TrajectoryRow[] {
    const base = this.currentBandConfig.baseGrowth;
    const adj = this.adjustedGrowthRate;

    return this.months.map((month, q) => {
      const fixed = month > this.fixMonth;
      const doNothing = this.TODAY + base * q;
      const yourPlan = fixed ? this.FLOOR : this.TODAY + adj * q;
      const x = this.getXPos(q);
      const yDoNothing = this.getYPos(doNothing);
      const yYourPlan = this.getYPos(yourPlan);

      return {
        month,
        q,
        doNothing,
        yourPlan,
        fixed,
        x,
        yDoNothing,
        yYourPlan
      };
    });
  }

  protected get deltaPoints(): number {
    const endRow = this.trajectoryData[4];
    return endRow.doNothing - endRow.yourPlan;
  }

  protected get deltaPointsAbs(): number {
    return Math.abs(this.deltaPoints);
  }

  protected get isPointsAvoided(): boolean {
    return this.deltaPoints >= -0.05;
  }

  // SVG coordinate helpers
  protected getXPos(index: number): number {
    return this.chartMargins.left + (index / 4) * this.plotWidth;
  }

  protected getYPos(value: number): number {
    const clamped = Math.max(0, Math.min(value, this.yMaxScenario));
    return this.chartMargins.top + (1 - clamped / this.yMaxScenario) * this.plotHeight;
  }

  protected getAllBandsYPos(value: number): number {
    const clamped = Math.max(0, Math.min(value, this.yMaxAllBands));
    return this.chartMargins.top + (1 - clamped / this.yMaxAllBands) * this.plotHeight;
  }

  // SVG Paths
  protected get doNothingLinePath(): string {
    return this.trajectoryData
      .map((row, i) => `${i === 0 ? 'M' : 'L'} ${row.x.toFixed(1)} ${row.yDoNothing.toFixed(1)}`)
      .join(' ');
  }

  protected get yourPlanLinePath(): string {
    return this.trajectoryData
      .map((row, i) => `${i === 0 ? 'M' : 'L'} ${row.x.toFixed(1)} ${row.yYourPlan.toFixed(1)}`)
      .join(' ');
  }

  protected get scenarioAreaPath(): string {
    const data = this.trajectoryData;
    if (!data.length) return '';

    let path = data
      .map((row, i) => `${i === 0 ? 'M' : 'L'} ${row.x.toFixed(1)} ${row.yDoNothing.toFixed(1)}`)
      .join(' ');

    for (let i = data.length - 1; i >= 0; i--) {
      path += ` L ${data[i].x.toFixed(1)} ${data[i].yYourPlan.toFixed(1)}`;
    }
    path += ' Z';
    return path;
  }

  // Multi-band helpers
  protected getAllBandsPoints(bandKey: 'High' | 'Medium' | 'Low'): Array<{ x: number; y: number; val: number }> {
    const b = this.bands[bandKey];
    return this.months.map((_, i) => {
      const val = b.baseGrowth * i;
      return {
        x: this.getXPos(i),
        y: this.getAllBandsYPos(val),
        val
      };
    });
  }

  protected getAllBandsLinePath(bandKey: 'High' | 'Medium' | 'Low'): string {
    const pts = this.getAllBandsPoints(bandKey);
    return pts.map((pt, i) => `${i === 0 ? 'M' : 'L'} ${pt.x.toFixed(1)} ${pt.y.toFixed(1)}`).join(' ');
  }

  protected getAllBandsAreaPath(bandKey: 'High' | 'Medium' | 'Low'): string {
    const pts = this.getAllBandsPoints(bandKey);
    const zeroY = this.getAllBandsYPos(0);
    let path = pts.map((pt, i) => `${i === 0 ? 'M' : 'L'} ${pt.x.toFixed(1)} ${pt.y.toFixed(1)}`).join(' ');
    path += ` L ${pts[4].x.toFixed(1)} ${zeroY.toFixed(1)} L ${pts[0].x.toFixed(1)} ${zeroY.toFixed(1)} Z`;
    return path;
  }

  protected onBandSelectChange(event: Event): void {
    const val = (event.target as HTMLSelectElement).value as 'High' | 'Medium' | 'Low';
    this.setBand(val);
  }

  protected onFixMonthSelectChange(event: Event): void {
    const val = Number((event.target as HTMLSelectElement).value);
    this.setFixMonth(val);
  }
}

