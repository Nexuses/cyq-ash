import { CommonModule } from '@angular/common';
import { HttpClient } from '@angular/common/http';
import { Component, ElementRef, HostListener, OnInit, OnDestroy, ViewChild, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Subscription } from 'rxjs';
import { BASE_URL } from '../../constants';
import { WidgetScopeService } from '../../services/widget-scope.service';

import { CyqScopeDropdownComponent } from './cyq-scope-dropdown.component';

export interface GapItem {
  id?: string;
  q: string;
  exec_voice?: string;
  op_voice?: string;
  g: string; // Engine/Group
  w: string; // Work category
  capex?: string | number | null;
}

export type ViewMode = 'overall' | 'engine' | 'work';

export interface HeatmapRow {
  nm: string;
  qw: number;
  bb: number;
  lh: number;
  bg: number;
  tot: number;
}

export interface BubblePoint {
  e: number;
  r: number;
  v: number;
  q: 'qw' | 'bb' | 'lh' | 'bg';
  x: number;
  y: number;
  radius: number;
}

@Component({
  selector: 'app-priority-focus-widget',
  standalone: true,
  imports: [CommonModule, FormsModule, CyqScopeDropdownComponent],
  template: `
    <div class="priority-widget-shell">
      <!-- Top Header Card -->
      <div class="pf-header-card">
        <div class="pf-header-left">
          <div class="pf-title-row">
            <div class="pf-title-badge">
              <span class="pf-pulse-dot"></span>
              <span>Remediation Strategy</span>
            </div>

            <!-- Staggered Scope Dropdown Filter -->
            <app-cyq-scope-dropdown
              [domain]="selectedDomain"
              [tech]="selectedTech === 'All' ? '' : selectedTech"
              (scopeChanged)="onScopeChanged($event)"
            ></app-cyq-scope-dropdown>
          </div>

          <h2 class="pf-title">Priority — Where to Focus</h2>
          <p class="pf-sub">
            Risk = Impact × Likelihood × Effort. Lines fixed to policy: <b>low‑effort = Light</b> · <b>act = High &amp; Critical</b>.
            Bubble size = open gaps. <b>{{ selectedTech === 'All' ? 'Enterprise (All Engines)' : selectedTech }}</b> · <b>{{ totalControls }}</b> controls · <b>{{ openGapsCount }}</b> open gaps.
          </p>
        </div>

        <!-- Right-Aligned View Mode Toggle -->
        <div class="pf-header-right">
          <div class="seg" id="toggle">
            <button
              type="button"
              [class.on]="view === 'overall'"
              (click)="setView('overall')"
            >
              Overall<span class="hint">the priority map</span>
            </button>
            <button
              type="button"
              [class.on]="view === 'engine'"
              (click)="setView('engine')"
            >
              By engine<span class="hint">who owns each zone</span>
            </button>
            <button
              type="button"
              [class.on]="view === 'work'"
              (click)="setView('work')"
            >
              By work<span class="hint">what kind of work</span>
            </button>
          </div>
        </div>
      </div>

      <!-- Legend Bar -->
      

      <!-- Main Layout -->
      <div class="pf-layout">
        <!-- Left: Quadrant Chart -->
        <div class="pf-card pf-chart-card">
          <!-- Controls Bar Above Graph -->
          <div class="chart-top-bar">
            <div class="chart-controls">
              <button
                *ngIf="isDragEnabled && (fenceE !== 1 || fenceR !== 2)"
                type="button"
                class="reset-fence-btn"
                (click)="resetFence()"
                title="Reset thresholds to default"
              >
                ↺ Reset
              </button>

              <button
                type="button"
                class="drag-toggle-btn"
                [class.active]="isDragEnabled"
                (click)="toggleDragEnabled()"
                [attr.aria-pressed]="isDragEnabled"
              >
                <span class="toggle-icon">{{ isDragEnabled ? '🔓' : '🔒' }}</span>
                <span class="toggle-label">{{ isDragEnabled ? 'Zone Change: ON' : 'Enable Zone Change' }}</span>
                <span class="toggle-switch-track" [class.on]="isDragEnabled">
                  <span class="toggle-switch-thumb"></span>
                </span>
              </button>
            </div>
          </div>

          <div class="chart-wrapper">
            <svg
              #chartSvg
              viewBox="0 0 720 470"
              role="img"
              aria-label="Priority quadrant"
              class="quadrant-svg"
              [class.grabbing]="isDragEnabled && isDraggingFence"
            >
              <!-- Zone Backgrounds (Dynamically Resized and Recalculated) -->
              <!-- Top-Left: Quick Wins -->
              <rect [attr.x]="PX.L" [attr.y]="PX.T" [attr.width]="xF(fenceE) - PX.L" [attr.height]="yF(fenceR) - PX.T" fill="var(--qw-t)" class="zone-rect"></rect>
              <!-- Top-Right: Big Bets -->
              <rect [attr.x]="xF(fenceE)" [attr.y]="PX.T" [attr.width]="PX.R - xF(fenceE)" [attr.height]="yF(fenceR) - PX.T" fill="var(--bb-t)" class="zone-rect"></rect>
              <!-- Bottom-Left: Low-Hanging -->
              <rect [attr.x]="PX.L" [attr.y]="yF(fenceR)" [attr.width]="xF(fenceE) - PX.L" [attr.height]="PX.B - yF(fenceR)" fill="var(--lh-t)" class="zone-rect"></rect>
              <!-- Bottom-Right: Backlog -->
              <rect [attr.x]="xF(fenceE)" [attr.y]="yF(fenceR)" [attr.width]="PX.R - xF(fenceE)" [attr.height]="PX.B - yF(fenceR)" fill="var(--bg4-t)" class="zone-rect"></rect>

              <!-- Grid Lines (4x3 Grid) -->
              <line [attr.x1]="PX.L + colW" [attr.y1]="PX.T" [attr.x2]="PX.L + colW" [attr.y2]="PX.B" stroke="var(--grid)"></line>
              <line [attr.x1]="PX.L + colW * 2" [attr.y1]="PX.T" [attr.x2]="PX.L + colW * 2" [attr.y2]="PX.B" stroke="var(--grid)"></line>
              <line [attr.x1]="PX.L" [attr.y1]="PX.T + rowH" [attr.x2]="PX.R" [attr.y2]="PX.T + rowH" stroke="var(--grid)"></line>
              <line [attr.x1]="PX.L" [attr.y1]="PX.T + rowH * 2" [attr.x2]="PX.R" [attr.y2]="PX.T + rowH * 2" stroke="var(--grid)"></line>
              <line [attr.x1]="PX.L" [attr.y1]="PX.T + rowH * 3" [attr.x2]="PX.R" [attr.y2]="PX.T + rowH * 3" stroke="var(--grid)"></line>

              <!-- Outer Frame -->
              <rect [attr.x]="PX.L" [attr.y]="PX.T" [attr.width]="PX.R - PX.L" [attr.height]="PX.B - PX.T" fill="none" stroke="var(--line)"></rect>

              <!-- Axis Labels: Effort (X) -->
              <text *ngFor="let e of EFFORT; let i = index" [attr.x]="xCol(i)" [attr.y]="PX.B + 18" text-anchor="middle" font-size="11.5" fill="var(--mut)">{{ e }}</text>
              <text [attr.x]="(PX.L + PX.R) / 2" [attr.y]="PX.B + 36" text-anchor="middle" font-size="12" fill="var(--ink2)" font-weight="600">Effort →</text>

              <!-- Axis Labels: Risk (Y) -->
              <text *ngFor="let r of RISK; let ri = index" [attr.x]="PX.L - 9" [attr.y]="yRow(ri) + 4" text-anchor="end" font-size="11.5" [attr.fill]="RISKCOL[r]" font-weight="700">{{ r }}</text>
              <text [attr.x]="16" [attr.y]="(PX.T + PX.B) / 2" text-anchor="middle" font-size="12" fill="var(--ink2)" font-weight="600" [attr.transform]="'rotate(-90 16 ' + (PX.T + PX.B) / 2 + ')'">Risk (Impact × Likelihood) →</text>

              <!-- Zone Corner Labels -->
              <text [attr.x]="PX.L + 8" [attr.y]="PX.T + 16" text-anchor="start" font-size="10.5" font-weight="800" fill="var(--qw)" opacity="0.9">⚡ QUICK WINS</text>
              <text [attr.x]="PX.R - 8" [attr.y]="PX.T + 16" text-anchor="end" font-size="10.5" font-weight="800" fill="var(--bb)" opacity="0.9">◎ BIG BETS</text>
              <text [attr.x]="PX.L + 8" [attr.y]="PX.B - 8" text-anchor="start" font-size="10.5" font-weight="800" fill="var(--lh)" opacity="0.9">🫗 LOW-HANGING</text>
              <text [attr.x]="PX.R - 8" [attr.y]="PX.B - 8" text-anchor="end" font-size="10.5" font-weight="800" fill="var(--bg4)" opacity="0.9">🗓 BACKLOG</text>

              <!-- Risk Bubbles (Colored dynamically by quadrant zone) -->
              <g
                *ngFor="let b of bubbles"
                class="bub"
                [class.selected-bub]="selectedDetail && selectedDetail.e === b.e && selectedDetail.r === b.r"
                (mousemove)="onBubbleHover($event, b)"
                (mouseleave)="onBubbleLeave()"
                (click)="openDetail(b.e, b.r)"
              >
                <!-- Outer glow halo for selected/clicked bubble -->
                <circle
                  *ngIf="selectedDetail && selectedDetail.e === b.e && selectedDetail.r === b.r"
                  [attr.cx]="b.x"
                  [attr.cy]="b.y - 4"
                  [attr.r]="b.radius + 6"
                  fill="none"
                  stroke="#ffffff"
                  stroke-width="1.8"
                  opacity="0.85"
                  stroke-dasharray="3 3"
                ></circle>
                <circle
                  [attr.cx]="b.x"
                  [attr.cy]="(selectedDetail && selectedDetail.e === b.e && selectedDetail.r === b.r) ? b.y - 4 : b.y"
                  [attr.r]="(selectedDetail && selectedDetail.e === b.e && selectedDetail.r === b.r) ? b.radius + 2 : b.radius"
                  [attr.fill]="QM[b.q][1]"
                  [attr.stroke]="(selectedDetail && selectedDetail.e === b.e && selectedDetail.r === b.r) ? '#ffffff' : 'var(--card)'"
                  [attr.stroke-width]="(selectedDetail && selectedDetail.e === b.e && selectedDetail.r === b.r) ? 2.6 : 1.6"
                  opacity="0.95"
                ></circle>
                <text
                  *ngIf="b.radius >= 11"
                  [attr.x]="b.x"
                  [attr.y]="(selectedDetail && selectedDetail.e === b.e && selectedDetail.r === b.r) ? b.y : b.y + 4"
                  text-anchor="middle"
                  [attr.font-size]="getBubbleFontSize(b.radius) + ((selectedDetail && selectedDetail.e === b.e && selectedDetail.r === b.r) ? 1 : 0)"
                  font-weight="800"
                  fill="#ffffff"
                >
                  {{ b.v }}
                </text>
              </g>

              <!-- UNIFIED DRAGGABLE POLICY FENCE LINES & HANDLE -->
              <g
                class="fence-group"
                [class.drag-enabled]="isDragEnabled"
                [class.active-drag]="isDraggingFence"
                (mousedown)="startFenceDrag($event)"
                (touchstart)="startFenceDrag($event)"
              >
                <!-- Wide invisible grab areas (only active when drag is enabled) -->
                <line *ngIf="isDragEnabled" [attr.x1]="xF(fenceE)" [attr.y1]="PX.T - 6" [attr.x2]="xF(fenceE)" [attr.y2]="PX.B + 6" stroke="transparent" stroke-width="26" class="grab-hitbox"></line>
                <line *ngIf="isDragEnabled" [attr.x1]="PX.L - 6" [attr.y1]="yF(fenceR)" [attr.x2]="PX.R + 6" [attr.y2]="yF(fenceR)" stroke="transparent" stroke-width="26" class="grab-hitbox"></line>

                <!-- Visible Dotted White Crosshair Lines -->
                <line [attr.x1]="xF(fenceE)" [attr.y1]="PX.T - 6" [attr.x2]="xF(fenceE)" [attr.y2]="PX.B + 6" stroke="#ffffff" stroke-width="2.6" stroke-dasharray="6 4" class="fence-line-v" [class.editable]="isDragEnabled"></line>
                <line [attr.x1]="PX.L - 6" [attr.y1]="yF(fenceR)" [attr.x2]="PX.R + 6" [attr.y2]="yF(fenceR)" stroke="#ffffff" stroke-width="2.6" stroke-dasharray="6 4" class="fence-line-h" [class.editable]="isDragEnabled"></line>

                <!-- Intersection Draggable Handle -->
                <ng-container *ngIf="isDragEnabled">
                  <circle [attr.cx]="xF(fenceE)" [attr.cy]="yF(fenceR)" r="18" fill="rgba(0, 112, 185, 0.3)" stroke="#0070B9" stroke-width="1.8" class="handle-pulse"></circle>
                  <circle [attr.cx]="xF(fenceE)" [attr.cy]="yF(fenceR)" r="8" fill="#ffffff" stroke="#0070B9" stroke-width="2.2" class="handle-core"></circle>
                  <text [attr.x]="xF(fenceE)" [attr.y]="yF(fenceR) + 3.5" text-anchor="middle" font-size="10" font-weight="900" fill="#0070B9" pointer-events="none">✥</text>
                </ng-container>
                <ng-container *ngIf="!isDragEnabled">
                  <circle [attr.cx]="xF(fenceE)" [attr.cy]="yF(fenceR)" r="4" fill="#ffffff" opacity="0.6"></circle>
                </ng-container>
              </g>
            </svg>
          </div>
          <div class="foot">
            <ng-container *ngIf="isDragEnabled">
              <b>Drag the white dotted crosshair</b> to reposition thresholds between grid cells. Bubbles and zones recolor automatically.
            </ng-container>
            <ng-container *ngIf="!isDragEnabled">
              Thresholds locked to policy. <b>Click "Enable Zone Change" above to reposition.</b>
            </ng-container>
          </div>
        </div>

        <!-- Right: Dynamic Panel -->
        <div class="pf-rightcol">
          <!-- KPI Cards Mode (Overall) -->
          <div class="pf-card" *ngIf="view === 'overall' && !selectedDetail">
            <div class="hmhead">Your four priority zones <span>— open gaps in each</span></div>
            <div class="kpis2">
              <div class="kpi qw-bg" (click)="filterZone('qw')">
                <div class="n qw-col">{{ zoneCounts.qw }}</div>
                <div class="t qw-col">⚡ Quick Wins</div>
                <div class="d">Do this week</div>
              </div>
              <div class="kpi bb-bg" (click)="filterZone('bb')">
                <div class="n bb-col">{{ zoneCounts.bb }}</div>
                <div class="t bb-col">◎ Big Bets</div>
                <div class="d">Plan as projects</div>
              </div>
              <div class="kpi lh-bg" (click)="filterZone('lh')">
                <div class="n lh-col">{{ zoneCounts.lh }}</div>
                <div class="t lh-col">🫗 Low-Hanging</div>
                <div class="d">Mop up when free</div>
              </div>
              <div class="kpi bg4-bg" (click)="filterZone('bg')">
                <div class="n bg4-col">{{ zoneCounts.bg }}</div>
                <div class="t bg4-col">🗓 Backlog</div>
                <div class="d">Defer / accept</div>
              </div>
            </div>
          </div>

          <!-- Heatmap Mode (By Engine / By Work) -->
          <div class="pf-card" *ngIf="(view === 'engine' || view === 'work') && !selectedDetail">
            <div class="hmhead">
              {{ view === 'engine' ? 'Which engine owns each zone' : 'Which work type sits in each zone' }}
              <span>— gap count · darker = more · rows sorted by total</span>
            </div>
            <div class="hmwrap">
              <table class="hm">
                <thead>
                  <tr>
                    <th class="col-name">{{ view === 'engine' ? 'Engine' : 'Work sub-category' }}</th>
                    <th class="col-qw" style="background: #2E7D32">⚡ Quick Wins</th>
                    <th class="col-bb" style="background: #C0392B">◎ Big Bets</th>
                    <th class="col-lh" style="background: #C9971C">🫗 Low-Hanging</th>
                    <th class="col-bg" style="background: #737C8C">🗓 Backlog</th>
                    <th class="col-tot" style="background: var(--ink2)">Total</th>
                  </tr>
                </thead>
                <tbody>
                  <tr *ngFor="let r of heatmapRows">
                    <td class="col-name">{{ r.nm }}</td>
                    <td class="col-cell" [style.background]="getHeatColor(r.qw)" [style.color]="getHeatTextColor(r.qw)">{{ r.qw || '·' }}</td>
                    <td class="col-cell" [style.background]="getHeatColor(r.bb)" [style.color]="getHeatTextColor(r.bb)">{{ r.bb || '·' }}</td>
                    <td class="col-cell" [style.background]="getHeatColor(r.lh)" [style.color]="getHeatTextColor(r.lh)">{{ r.lh || '·' }}</td>
                    <td class="col-cell" [style.background]="getHeatColor(r.bg)" [style.color]="getHeatTextColor(r.bg)">{{ r.bg || '·' }}</td>
                    <td class="col-tot tot">{{ r.tot }}</td>
                  </tr>
                </tbody>
              </table>
            </div>
            <div class="foot" *ngIf="heatmapRows.length">
              Read a row across to see how one {{ view === 'engine' ? 'engine' : 'work type' }}'s gaps spread over the four zones. Biggest: <b>{{ heatmapRows[0].nm }} ({{ heatmapRows[0].tot }})</b>.
            </div>
          </div>

          <!-- Detail List Mode -->
          <div class="pf-card" *ngIf="selectedDetail">
            <div class="dhead">
              <span class="dtitle">
                <b>{{ RISK[selectedDetail.r] }} risk · {{ EFFORT[selectedDetail.e] }} effort</b> —
                {{ selectedDetail.items.length }} open gap{{ selectedDetail.items.length !== 1 ? 's' : '' }} ·
                <span [style.color]="QM[quad(selectedDetail.e, selectedDetail.r)][4]" style="font-weight: 700">
                  {{ QM[quad(selectedDetail.e, selectedDetail.r)][3] }} {{ QM[quad(selectedDetail.e, selectedDetail.r)][0] }}
                </span>
              </span>
              <button type="button" class="backbtn" (click)="closeDetail()">← Back</button>
            </div>
            <div class="dscroll">
              <table class="dt">
                <thead>
                  <tr>
                    <th>What's missing / to do</th>
                    <th>Engine</th>
                    <th>Work</th>
                    <th style="text-align: center">Capex</th>
                  </tr>
                </thead>
                <tbody>
                  <tr *ngFor="let x of selectedDetail.items">
                    <td>{{ x.exec_voice || x.q }}</td>
                    <td class="eng">{{ x.g }}</td>
                    <td class="eng">{{ x.w }}</td>
                    <td class="capex-col">{{ x.capex || '-' }}</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>

      <!-- Tooltip -->
      <div
        class="pf-tip"
        *ngIf="tooltip.visible"
        [style.left.px]="tooltip.x"
        [style.top.px]="tooltip.y"
      >
        <div [innerHTML]="tooltip.content"></div>
      </div>
    </div>
  `,
  styles: [`
    :host {
      --bg: transparent;
      --card: rgba(0, 0, 0, 0.55);
      --ink: #e8ecf4;
      --ink2: #b8c2d6;
      --mut: #8592a8;
      --line: rgba(255, 255, 255, 0.1);
      --grid: rgba(255, 255, 255, 0.05);
      --accent: #0070B9;
      --qw: #5FB865;
      --bb: #E0736E;
      --lh: #E0B84A;
      --bg4: #9AA3B4;
      --qw-t: #17301b;
      --bb-t: #331a1a;
      --lh-t: #332a12;
      --bg4-t: #1d2536;
      --fence: #ffffff;
      --heat: 127, 155, 208;
      display: block;
      font-family: "IBM Plex Sans", -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
      color: var(--ink);
    }

    .priority-widget-shell {
      max-width: 1520px;
      margin: 0 auto;
      display: flex;
      flex-direction: column;
      gap: 14px;
    }

    /* Top Header Card */
    .pf-header-card {
      background: var(--card);
      border: 1px solid var(--line);
      border-radius: 18px;
      padding: 16px 20px;
      display: flex;
      justify-content: space-between;
      align-items: center;
      flex-wrap: wrap;
      gap: 16px;
      box-shadow: 0 10px 30px rgba(0, 0, 0, 0.25);
    }

    .pf-header-left {
      flex: 1;
      min-width: 320px;
    }

    .pf-title-row {
      display: flex;
      align-items: center;
      gap: 12px;
      flex-wrap: wrap;
      margin-bottom: 6px;
    }

    .pf-title-badge {
      display: inline-flex;
      align-items: center;
      gap: 8px;
      padding: 4px 10px;
      border-radius: 999px;
      background: rgba(0, 112, 185, 0.15);
      border: 1px solid rgba(0, 112, 185, 0.35);
      color: #72b9ec;
      font-size: 11px;
      font-weight: 700;
      text-transform: uppercase;
      letter-spacing: 0.05em;
    }

    .tech-select-wrapper {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      background: rgba(0, 112, 185, 0.12);
      border: 1px solid rgba(0, 112, 185, 0.35);
      border-radius: 8px;
      padding: 2px 8px;
    }

    .tech-select-label {
      font-size: 11px;
      font-weight: 700;
      color: #72b9ec;
      text-transform: uppercase;
      letter-spacing: 0.04em;
    }

    .tech-select {
      background: transparent;
      border: none;
      color: #ffffff;
      font-family: inherit;
      font-size: 11.5px;
      font-weight: 700;
      cursor: pointer;
      outline: none;
      padding: 2px 4px;
    }

    .tech-select option {
      background: #161d2e;
      color: #ffffff;
    }

    .pf-pulse-dot {
      width: 7px;
      height: 7px;
      border-radius: 50%;
      background: #0070B9;
      box-shadow: 0 0 8px #0070B9;
    }

    .pf-title {
      font-size: 20px;
      font-weight: 800;
      margin: 0 0 4px;
      color: #ffffff;
    }

    .pf-sub {
      color: var(--mut);
      font-size: 12.5px;
      margin: 0;
      line-height: 1.45;
    }

    .pf-sub b {
      color: var(--ink);
    }

    /* Right-Aligned Segmented Toggle */
    .pf-header-right {
      display: flex;
      justify-content: flex-end;
      align-items: center;
    }

    .seg {
      display: inline-flex;
      border: 1px solid var(--line);
      border-radius: 12px;
      overflow: hidden;
      background: rgba(7, 18, 29, 0.6);
      box-shadow: 0 4px 16px rgba(0, 0, 0, 0.2);
    }

    .seg button {
      border: 0;
      background: transparent;
      color: var(--ink2);
      font: inherit;
      font-size: 13px;
      font-weight: 700;
      padding: 9px 18px;
      cursor: pointer;
      text-align: center;
      transition: all 0.15s ease-in-out;
      border-right: 1px solid var(--line);
    }

    .seg button:last-child {
      border-right: none;
    }

    .seg button:hover {
      background: rgba(255, 255, 255, 0.05);
      color: #ffffff;
    }

    .seg button.on {
      background: var(--accent);
      color: #ffffff;
      box-shadow: inset 0 0 10px rgba(0, 0, 0, 0.2);
    }

    .seg .hint {
      font-size: 10.5px;
      font-weight: 500;
      opacity: 0.82;
      display: block;
      margin-top: 1px;
    }

    /* Legend Bar */
    .pf-legend-bar {
      background: var(--card);
      border: 1px solid var(--line);
      border-radius: 14px;
      padding: 10px 18px;
      display: flex;
      align-items: center;
      justify-content: space-between;
      flex-wrap: wrap;
      gap: 16px;
      font-size: 12px;
    }

    .legend-title {
      font-weight: 700;
      color: var(--mut);
      text-transform: uppercase;
      letter-spacing: 0.04em;
      font-size: 11px;
    }

    .legend-items {
      display: flex;
      flex-wrap: wrap;
      gap: 16px;
    }

    .fence-status-badge {
      display: inline-flex;
      align-items: center;
      gap: 8px;
      padding: 4px 12px;
      border-radius: 8px;
      background: rgba(0, 112, 185, 0.14);
      border: 1px solid rgba(0, 112, 185, 0.4);
      color: #9cd7ff;
      font-size: 11.5px;
    }

    .fence-icon {
      font-size: 13px;
      color: #0070B9;
      font-weight: 900;
    }

    .reset-fence-btn {
      background: rgba(255, 255, 255, 0.1);
      border: 1px solid rgba(255, 255, 255, 0.2);
      color: #ffffff;
      font-size: 11px;
      padding: 2px 8px;
      border-radius: 4px;
      cursor: pointer;
      margin-left: 4px;
    }

    .reset-fence-btn:hover {
      background: #0070B9;
    }

    .lg {
      display: inline-flex;
      align-items: center;
      gap: 7px;
      color: var(--ink);
      font-weight: 600;
    }

    .sw {
      width: 12px;
      height: 12px;
      border-radius: 50%;
      display: inline-block;
    }

    .sw.qw { background: #5FB865; }
    .sw.bb { background: #E0736E; }
    .sw.lh { background: #E0B84A; }
    .sw.bg4 { background: #9AA3B4; }

    /* Main 2-Column Layout */
    .pf-layout {
      display: grid;
      grid-template-columns: 0.95fr 1.05fr;
      gap: 16px;
      align-items: stretch;
    }

    @media (max-width: 1080px) {
      .pf-layout {
        grid-template-columns: 1fr;
      }
    }

    .pf-card {
      background: var(--card);
      border: 1px solid var(--line);
      border-radius: 18px;
      padding: 14px 16px;
      box-shadow: 0 10px 30px rgba(0, 0, 0, 0.2);
      display: flex;
      flex-direction: column;
      height: 520px;
      min-height: 520px;
      max-height: 520px;
      box-sizing: border-box;
      overflow: hidden;
    }

    .pf-chart-card {
      padding: 10px 14px 8px;
    }

    /* Chart Top Controls Bar */
    .chart-top-bar {
      display: flex;
      justify-content: space-between;
      align-items: center;
      flex-wrap: wrap;
      gap: 10px;
      margin-bottom: 6px;
      padding: 0 4px;
      min-height: 32px;
    }

    .chart-top-title {
      display: flex;
      align-items: center;
      gap: 8px;
      flex-wrap: wrap;
    }

    .matrix-tag {
      font-size: 11.5px;
      font-weight: 800;
      color: #ffffff;
      text-transform: uppercase;
      letter-spacing: 0.05em;
    }

    .threshold-tag {
      font-size: 11px;
      font-weight: 600;
      color: var(--mut);
      background: rgba(255, 255, 255, 0.05);
      padding: 2px 8px;
      border-radius: 6px;
      border: 1px solid rgba(255, 255, 255, 0.08);
    }

    .chart-controls {
      display: flex;
      align-items: center;
      gap: 8px;
    }

    .drag-toggle-btn {
      display: inline-flex;
      align-items: center;
      gap: 8px;
      padding: 5px 12px;
      border-radius: 999px;
      font-size: 11.5px;
      font-weight: 700;
      cursor: pointer;
      border: 1px solid rgba(255, 255, 255, 0.15);
      background: rgba(255, 255, 255, 0.04);
      color: var(--ink2);
      transition: all 0.2s cubic-bezier(0.2, 0.8, 0.2, 1);
      user-select: none;
    }

    .drag-toggle-btn:hover {
      background: rgba(255, 255, 255, 0.09);
      border-color: rgba(255, 255, 255, 0.25);
      color: #ffffff;
    }

    .drag-toggle-btn.active {
      background: rgba(0, 112, 185, 0.22);
      border-color: #0070B9;
      color: #9cd7ff;
      box-shadow: 0 0 14px rgba(0, 112, 185, 0.35);
    }

    .toggle-icon {
      font-size: 12px;
      line-height: 1;
    }

    .toggle-label {
      font-size: 11.5px;
      font-weight: 700;
      letter-spacing: 0.02em;
    }

    .toggle-switch-track {
      width: 24px;
      height: 13px;
      border-radius: 999px;
      background: rgba(255, 255, 255, 0.18);
      position: relative;
      transition: background 0.2s ease;
      display: inline-block;
    }

    .toggle-switch-thumb {
      position: absolute;
      width: 9px;
      height: 9px;
      border-radius: 50%;
      background: #ffffff;
      top: 2px;
      left: 2px;
      transition: transform 0.2s cubic-bezier(0.34, 1.56, 0.64, 1);
    }

    .toggle-switch-track.on {
      background: #0070B9;
    }

    .toggle-switch-track.on .toggle-switch-thumb {
      transform: translateX(11px);
    }

    .chart-wrapper {
      flex: 1;
      min-height: 0;
      display: flex;
      align-items: center;
      justify-content: center;
      user-select: none;
      overflow: hidden;
    }

    .quadrant-svg {
      width: 100%;
      height: 100%;
      max-height: 450px;
      display: block;
    }

    .quadrant-svg.grabbing {
      cursor: grabbing !important;
    }

    .zone-rect {
      transition: width 0.18s cubic-bezier(0.2, 0.8, 0.2, 1), height 0.18s cubic-bezier(0.2, 0.8, 0.2, 1), x 0.18s cubic-bezier(0.2, 0.8, 0.2, 1), y 0.18s cubic-bezier(0.2, 0.8, 0.2, 1);
    }

    .bub {
      cursor: pointer;
      transition: all 0.2s cubic-bezier(0.34, 1.56, 0.64, 1);
    }

    .bub:hover circle {
      filter: drop-shadow(0 0 8px rgba(255, 255, 255, 0.45));
    }

    .bub circle {
      transition: fill 0.2s ease, r 0.2s cubic-bezier(0.34, 1.56, 0.64, 1), cy 0.2s cubic-bezier(0.34, 1.56, 0.64, 1), stroke 0.2s ease, stroke-width 0.2s ease, filter 0.2s ease;
    }

    .bub text {
      transition: y 0.2s cubic-bezier(0.34, 1.56, 0.64, 1), font-size 0.2s ease;
    }

    .bub.selected-bub circle {
      filter: drop-shadow(0 6px 12px rgba(0, 0, 0, 0.8)) drop-shadow(0 0 8px rgba(255, 255, 255, 0.5));
    }

    /* Fence Drag Group Styles */
    .fence-group {
      cursor: default;
    }

    .fence-group.drag-enabled {
      cursor: grab;
    }

    .fence-group.drag-enabled.active-drag {
      cursor: grabbing;
    }

    .grab-hitbox {
      cursor: grab;
      pointer-events: stroke;
    }

    .fence-line-v, .fence-line-h {
      pointer-events: none;
      filter: drop-shadow(0 0 2px rgba(0, 0, 0, 0.5));
      transition: x1 0.18s cubic-bezier(0.2, 0.8, 0.2, 1), x2 0.18s cubic-bezier(0.2, 0.8, 0.2, 1), y1 0.18s cubic-bezier(0.2, 0.8, 0.2, 1), y2 0.18s cubic-bezier(0.2, 0.8, 0.2, 1);
    }

    .fence-line-v.editable, .fence-line-h.editable {
      filter: drop-shadow(0 0 4px rgba(0, 112, 185, 0.85));
    }

    .handle-pulse {
      cursor: grab;
      filter: drop-shadow(0 0 6px #0070B9);
      transition: cx 0.18s cubic-bezier(0.2, 0.8, 0.2, 1), cy 0.18s cubic-bezier(0.2, 0.8, 0.2, 1);
    }

    .handle-core {
      cursor: grab;
      transition: cx 0.18s cubic-bezier(0.2, 0.8, 0.2, 1), cy 0.18s cubic-bezier(0.2, 0.8, 0.2, 1);
    }

    .fence-group.drag-enabled:hover .handle-pulse {
      fill: rgba(0, 112, 185, 0.45);
      stroke-width: 2.2;
    }

    .foot {
      color: var(--mut);
      font-size: 11.5px;
      text-align: center;
      margin-top: 6px;
      line-height: 1.4;
    }

    .foot b {
      color: var(--ink);
    }

    /* Right Column Dynamic Content */
    .pf-rightcol {
      display: flex;
      flex-direction: column;
      min-width: 0;
      height: 520px;
      min-height: 520px;
      max-height: 520px;
    }

    .pf-rightcol .pf-card {
      height: 100%;
      max-height: 100%;
      padding: 16px 18px;
    }

    .hmhead {
      font-size: 14px;
      font-weight: 700;
      margin: 2px 0 12px;
      color: #ffffff;
    }

    .hmhead span {
      color: var(--mut);
      font-weight: 500;
      font-size: 12px;
    }

    /* KPI 2x2 Grid */
    .kpis2 {
      display: grid;
      grid-template-columns: 1fr 1fr;
      grid-auto-rows: 1fr;
      gap: 12px;
      flex: 1;
    }

    .kpi {
      display: flex;
      flex-direction: column;
      justify-content: center;
      padding: 18px;
      border-radius: 14px;
      cursor: pointer;
      transition: transform 0.15s ease, box-shadow 0.15s ease;
      border: 1px solid rgba(255, 255, 255, 0.05);
    }

    .kpi:hover {
      transform: translateY(-2px);
      box-shadow: 0 8px 24px rgba(0, 0, 0, 0.35);
    }

    .kpi.qw-bg { background: var(--qw-t); border-color: rgba(95, 184, 101, 0.25); }
    .kpi.bb-bg { background: var(--bb-t); border-color: rgba(224, 115, 110, 0.25); }
    .kpi.lh-bg { background: var(--lh-t); border-color: rgba(224, 184, 74, 0.25); }
    .kpi.bg4-bg { background: var(--bg4-t); border-color: rgba(154, 163, 180, 0.25); }

    .kpi .n {
      font-size: 34px;
      font-weight: 800;
      line-height: 1;
    }

    .kpi .n.qw-col { color: var(--qw); }
    .kpi .n.bb-col { color: var(--bb); }
    .kpi .n.lh-col { color: var(--lh); }
    .kpi .n.bg4-col { color: var(--bg4); }

    .kpi .t {
      font-size: 14.5px;
      font-weight: 700;
      margin-top: 6px;
    }

    .kpi .t.qw-col { color: var(--qw); }
    .kpi .t.bb-col { color: var(--bb); }
    .kpi .t.lh-col { color: var(--lh); }
    .kpi .t.bg4-col { color: var(--bg4); }

    .kpi .d {
      font-size: 12px;
      color: var(--ink2);
      margin-top: 3px;
    }

    /* Heatmap Table */
    .hmwrap {
      overflow-y: auto;
      overflow-x: hidden;
      flex: 1;
      min-height: 0;
      padding-right: 1px;
    }

    .hmwrap::-webkit-scrollbar, .dscroll::-webkit-scrollbar {
      width: 6px;
      height: 6px;
    }

    .hmwrap::-webkit-scrollbar-thumb, .dscroll::-webkit-scrollbar-thumb {
      background: rgba(0, 112, 185, 0.45);
      border-radius: 999px;
    }

    .hmwrap::-webkit-scrollbar-track, .dscroll::-webkit-scrollbar-track {
      background: rgba(255, 255, 255, 0.02);
    }

    table.hm {
      border-collapse: separate;
      border-spacing: 0;
      width: 100%;
      table-layout: fixed;
      font-size: 11px;
    }

    table.hm thead th {
      font-size: 10.5px;
      font-weight: 700;
      color: #fff;
      border-radius: 6px 6px 0 0;
      line-height: 1.25;
      padding: 7px 4px;
      text-align: center;
      vertical-align: middle;
      white-space: normal;
      word-break: normal;
      overflow-wrap: normal;
    }

    table.hm th.col-name, table.hm td.col-name {
      width: 27%;
      text-align: left;
      font-weight: 600;
      color: var(--ink);
      white-space: normal;
      word-break: break-word;
      overflow-wrap: anywhere;
      padding-left: 8px;
    }

    table.hm th.col-qw { width: 15%; }
    table.hm th.col-bb { width: 14%; }
    table.hm th.col-lh { width: 16%; }
    table.hm th.col-bg { width: 14%; }
    table.hm th.col-tot, table.hm td.col-tot { width: 14%; }

    table.hm td {
      padding: 7px 4px;
      border-bottom: 1px solid var(--grid);
      font-variant-numeric: tabular-nums;
      font-weight: 700;
      color: var(--ink);
      text-align: center;
      vertical-align: middle;
      white-space: nowrap;
      box-sizing: border-box;
    }

    table.hm td.col-cell {
      text-align: center;
    }

    table.hm td.tot {
      font-weight: 800;
      color: var(--ink2);
      text-align: center;
    }

    table.hm tbody tr:hover td {
      background: rgba(0, 112, 185, 0.12) !important;
    }

    /* Detail View Table */
    .dhead {
      display: flex;
      justify-content: space-between;
      align-items: center;
      gap: 10px;
      margin-bottom: 10px;
    }

    .dtitle {
      font-size: 13px;
      color: var(--ink);
      line-height: 1.35;
    }

    .backbtn {
      border: 1px solid var(--line);
      background: rgba(255, 255, 255, 0.05);
      color: #ffffff;
      font: inherit;
      font-size: 12px;
      font-weight: 600;
      padding: 6px 14px;
      border-radius: 8px;
      cursor: pointer;
      white-space: nowrap;
      transition: all 0.15s;
    }

    .backbtn:hover {
      background: var(--accent);
      border-color: var(--accent);
    }

    .dscroll {
      overflow-y: auto;
      overflow-x: hidden;
      flex: 1;
      min-height: 0;
      padding-right: 4px;
    }

    table.dt {
      border-collapse: separate;
      border-spacing: 0;
      width: 100%;
      table-layout: fixed;
      font-size: 11px;
    }

    table.dt th {
      position: sticky;
      top: 0;
      background: var(--card);
      text-align: left;
      color: var(--mut);
      font-size: 10px;
      text-transform: uppercase;
      letter-spacing: 0.03em;
      padding: 6px 6px;
      border-bottom: 1px solid var(--line);
      z-index: 1;
      word-break: break-word;
      white-space: normal;
    }

    table.dt th:nth-child(1) { width: 54%; }
    table.dt th:nth-child(2) { width: 16%; }
    table.dt th:nth-child(3) { width: 18%; }
    table.dt th:nth-child(4) { width: 12%; text-align: center; }

    table.dt td {
      padding: 6px 6px;
      border-bottom: 1px solid var(--grid);
      vertical-align: top;
      color: var(--ink);
      line-height: 1.35;
      word-break: break-word;
      overflow-wrap: anywhere;
      white-space: normal;
    }

    table.dt td.mono {
      font-family: "IBM Plex Mono", ui-monospace, monospace;
      font-size: 10px;
      color: #72b9ec;
      white-space: normal;
      word-break: break-word;
      font-weight: 600;
    }

    table.dt td.eng {
      white-space: normal;
      word-break: break-word;
      color: var(--ink2);
      font-weight: 600;
      font-size: 10.5px;
    }

    table.dt td.capex-col {
      text-align: center;
      color: #18f2e8;
      font-weight: 600;
      font-size: 11px;
    }

    /* Floating Tooltip */
    .pf-tip {
      position: fixed;
      pointer-events: none;
      background: #031320;
      border: 1px solid rgba(0, 112, 185, 0.5);
      color: #ffffff;
      font-size: 12px;
      padding: 8px 12px;
      border-radius: 8px;
      z-index: 999;
      max-width: 240px;
      box-shadow: 0 8px 24px rgba(0, 0, 0, 0.5);
      line-height: 1.4;
    }
  `]
})
export class PriorityFocusWidgetComponent implements OnInit, OnDestroy {
  @ViewChild('chartSvg', { static: false }) protected chartSvg!: ElementRef<SVGSVGElement>;
  private http = inject(HttpClient);
  private widgetScope = inject(WidgetScopeService);
  private scopeSub?: Subscription;

  protected selectedDomain = '';
  protected view: ViewMode = 'overall';
  protected selectedTech = 'All';
  protected availableTechs: string[] = ['All', 'AntiMalware', 'IPS', 'Microsegmentation', 'NAC', 'NGFW', 'RoutersSwitches', 'SDWAN', 'SWG', 'VPN', 'Wireless'];
  protected totalControls = 995;
  protected openGapsCount = 411;
  protected isLoading = false;

  protected onScopeChanged(scope: { domain: string; tech: string; label: string }): void {
    this.selectedDomain = scope.domain;
    this.selectedTech = scope.tech || 'All';
    this.loadDynamicData(this.selectedTech);
  }

  // Dynamic Policy Fence Coordinates (Grid Boundary Indices)
  // fenceE: 1 (between Light & Moderate) or 2 (between Moderate & Project)
  // fenceR: 1 (between Low & Medium), 2 (between Medium & High), 3 (between High & Critical)
  protected fenceE = 1;
  protected fenceR = 2;
  protected isDraggingFence = false;
  protected isDragEnabled = false;

  protected readonly EFFORT = ['Light', 'Moderate', 'Project'];
  protected readonly RISK = ['Low', 'Medium', 'High', 'Critical'];
  protected readonly RISKCOL: Record<string, string> = {
    Low: '#8CA0B3',
    Medium: '#C9971C',
    High: '#D9722B',
    Critical: '#C0392B'
  };

  protected readonly QORD: Array<'qw' | 'bb' | 'lh' | 'bg'> = ['qw', 'bb', 'lh', 'bg'];
  protected readonly QM: Record<string, [string, string, string, string, string]> = {
    qw: ['Quick Wins', 'var(--qw)', 'var(--qw-t)', '⚡', '#2E7D32'],
    bb: ['Big Bets', 'var(--bb)', 'var(--bb-t)', '◎', '#C0392B'],
    lh: ['Low-Hanging', 'var(--lh)', 'var(--lh-t)', '🫗', '#C9971C'],
    bg: ['Backlog', 'var(--bg4)', 'var(--bg4-t)', '🗓', '#737C8C']
  };

  // SVG Geometry constants
  protected readonly PX = { L: 78, R: 700, T: 24, B: 410 };
  protected readonly colW = (700 - 78) / 3;
  protected readonly rowH = (410 - 24) / 4;

  protected xCol(e: number): number { return this.PX.L + this.colW * (e + 0.5); }
  protected yRow(r: number): number { return this.PX.B - this.rowH * (r + 0.5); }
  protected xF(k: number): number { return this.PX.L + this.colW * k; }
  protected yF(k: number): number { return this.PX.B - this.rowH * k; }

  // Priority Focus Data Matrix & Detail Items (Dynamically updated from MongoDB)
  protected DATA: Record<string, any> = {
    overall: {
      "2,3": 2, "2,2": 8, "1,1": 49, "2,1": 21, "0,1": 18, "1,0": 97,
      "0,0": 61, "2,0": 23, "1,2": 77, "0,2": 13, "1,3": 26, "0,3": 3
    },
    engine: {
      "2,3": { "Firewall": 2 },
      "2,2": { "Firewall": 5, "DNS-Security": 1, "Web-Filtering": 2 },
      "1,1": { "Firewall": 34, "SSL-Inspection": 2, "VPN": 3, "Anti-Malware": 2, "Sandbox": 5, "Web-Filtering": 3 },
      "2,1": { "Firewall": 18, "IPS": 1, "Web-Filtering": 2 },
      "0,1": { "Firewall": 18 },
      "1,0": { "Firewall": 84, "Identity": 7, "DNS-Security": 1, "Web-Filtering": 3, "SSL-Inspection": 2 },
      "0,0": { "Firewall": 61 },
      "2,0": { "Firewall": 23 },
      "1,2": { "Firewall": 14, "SSL-Inspection": 3, "VPN": 9, "DNS-Security": 2, "Anti-Malware": 13, "Sandbox": 7, "IPS": 6, "Web-Filtering": 21, "DLP": 1, "Identity": 1 },
      "0,2": { "Firewall": 11, "DNS-Security": 1, "SSL-Inspection": 1 },
      "1,3": { "Firewall": 3, "VPN": 1, "DNS-Security": 1, "Anti-Malware": 6, "IPS": 7, "Web-Filtering": 5, "DLP": 2, "Identity": 1 },
      "0,3": { "Anti-Malware": 1, "VPN": 1, "DNS-Security": 1 }
    },
    work: {
      "2,3": { "Placement & topology": 2 },
      "2,2": { "Segmentation & zoning": 2, "Placement & topology": 1, "Platform hardening": 2, "Security-profile tuning": 3 },
      "1,1": { "Segmentation & zoning": 3, "Platform hardening": 24, "Feature enablement": 1, "Rule-base edit": 6, "Identity integration": 2, "Decryption / TLS inspection": 2, "Placement & topology": 1, "Security-profile tuning": 10 },
      "2,1": { "Placement & topology": 8, "Platform hardening": 3, "Segmentation & zoning": 5, "Security-profile tuning": 4, "Identity integration": 1 },
      "0,1": { "Segmentation & zoning": 2, "Placement & topology": 1, "Platform hardening": 8, "Rule-base edit": 5, "Identity integration": 1, "Security-profile tuning": 1 },
      "1,0": { "Placement & topology": 1, "Platform hardening": 54, "HA & backup config": 10, "Backup & recovery drill": 1, "Logging & telemetry": 5, "Identity integration": 11, "Segmentation & zoning": 1, "Rule-base edit": 4, "Rule-lifecycle review": 1, "Security-profile tuning": 7, "Decryption / TLS inspection": 2 },
      "0,0": { "Segmentation & zoning": 2, "Platform hardening": 34, "HA & backup config": 1, "Logging & telemetry": 20, "Rule-base edit": 2, "Identity integration": 2 },
      "2,0": { "Platform hardening": 5, "HA & backup config": 1, "Change management": 8, "Rule-lifecycle review": 9 },
      "1,2": { "Identity integration": 2, "Platform hardening": 13, "Rule-base edit": 7, "Decryption / TLS inspection": 5, "Security-profile tuning": 50 },
      "0,2": { "Rule-base edit": 5, "Platform hardening": 4, "Logging & telemetry": 1, "Security-profile tuning": 1, "Decryption / TLS inspection": 1, "Identity integration": 1 },
      "1,3": { "Rule-base edit": 1, "Platform hardening": 1, "Security-profile tuning": 22, "Identity integration": 2 },
      "0,3": { "Security-profile tuning": 1, "Platform hardening": 2 }
    }
  };

  protected DETAIL: Record<string, GapItem[]> = {
    "2,3": [
      { id: "CyQ-NGFW-ARCH-01", q: "[Perimeter] No dedicated perimeter firewall separating your internal network from the internet in place. Engineer action: Put in place dedicated perimeter firewall separating your internal network from the internet.", g: "Firewall", w: "Placement & topology" },
      { id: "CyQ-NGFW-ARCH-03", q: "[DMZ] If you operate a single firewall, have you used it to create separate DMZ zones so internet-facing servers are isolated from internal systems — not in place. Engineer action: Ensure if you operate a single firewall, have you used it…", g: "Firewall", w: "Placement & topology" }
    ],
    "2,2": [
      { id: "CyQ-NGFW-ARCH-02", q: "[Perimeter] You do not deploy multiple layers of firewalls (e.g. perimeter, internal/core, data-centre) on a defence-in-depth basis, rather than relying on a single firewall. Engineer action: Ensure you deploy multiple layers of firewalls…", g: "Firewall", w: "Segmentation & zoning" },
      { id: "CyQ-NGFW-VFW-07", q: "[Admin-Access] The management/root virtual firewall (which controls the others) restricted and hardened, with administrative access tightly is not limited. Engineer action: Limit the management/root virtual firewall (which controls the ot…", g: "Firewall", w: "Placement & topology" },
      { id: "CyQ-NGFW-ARCH-26", q: "[Segmentation] Applications/systems that process or store sensitive data are not isolated from non-sensitive systems via micro-segmentation. Engineer action: Isolate applications/systems that process or store sensitive data from non-sensi…", g: "Firewall", w: "Segmentation & zoning" },
      { id: "CyQ-NGFW-INF-03", q: "[Virtual-FW] The firewall's bare-metal/virtual host is not hardened per leading benchmarks (CIS and/or vendor best practices). Engineer action: Harden the firewall's bare-metal/virtual host per leading benchmarks (CIS and/or vendor best p…", g: "Firewall", w: "Platform hardening" },
      { id: "CyQ-NGFW-INF-06", q: "[Virtual-FW] The management server's bare-metal/virtual host is not hardened per leading benchmarks (CIS and/or vendor best practices). Engineer action: Harden the management server's bare-metal/virtual host per leading benchmarks (CIS an…", g: "Firewall", w: "Platform hardening" },
      { id: "CyQ-NGFW-DNS-04", q: "[DNS-Policy] DNS policies are not configured (where licensed). Engineer action: Configure DNS policies (where licensed).", g: "DNS-Security", w: "Security-profile tuning" },
      { id: "CyQ-NGFW-POL-56", q: "[URL-Categories] No documented process to control and regulate access to remote-access tools (TeamViewer, AnyDesk, AmmyAdmin, etc.) in place. Engineer action: Establish documented process to control and regulate access to remote-access to…", g: "Web-Filtering", w: "Security-profile tuning" },
      { id: "CyQ-NGFW-POL-57", q: "[SaaS-Control] No documented process to control and regulate access to file-hosting services (Google Drive, OneDrive, Dropbox, Box, etc.) in place. Engineer action: Establish documented process to control and regulate access to file-hosti…", g: "Web-Filtering", w: "Security-profile tuning" }
    ],
    "1,1": [
      { id: "CyQ-NGFW-ARCH-04", q: "[Vendor-Diversity] Where you operate multiple firewall layers, do you use firewalls from different vendors at different layers to reduce common-vulnerability risk — not in place.", g: "Firewall", w: "Segmentation & zoning" },
      { id: "CyQ-NGFW-FW-01", q: "[Firmware] No defined process to regularly apply firmware upgrades and security patches/hotfixes, keeping all NGFWs on a current, vendor-supported OS in place.", g: "Firewall", w: "Platform hardening" },
      { id: "CyQ-NGFW-POL-01", q: "[Stateful] Stateful inspection is not enabled on the NGFWs. Engineer action: Enable stateful inspection on the NGFWs.", g: "Firewall", w: "Feature enablement" },
      { id: "CyQ-NGFW-IDN-03", q: "[Auth/Password] The minimum password length is not set in line with the organisation's requirement.", g: "Firewall", w: "Platform hardening" },
      { id: "CyQ-NGFW-AM-09", q: "[Grayware] Grayware detection is not enabled in the Antivirus profile. Engineer action: Enable grayware detection in the Antivirus profile.", g: "Anti-Malware", w: "Security-profile tuning" },
      { id: "CyQ-NGFW-SBX-04", q: "[Detonation] WildFire file size upload limits maximised — not in place.", g: "Sandbox", w: "Security-profile tuning" }
    ],
    "2,1": [
      { id: "CyQ-NGFW-ARCH-07", q: "[Admin-Access] No divided the network into zones based on business function or application role.", g: "Firewall", w: "Placement & topology" },
      { id: "CyQ-NGFW-ARCH-08", q: "[Placement] High-risk or untrusted networks placed in dedicated zones are not isolated from corporate network.", g: "Firewall", w: "Placement & topology" },
      { id: "CyQ-NGFW-VFW-01", q: "[Virtual-FW] Multiple virtual firewall instances are not configured on a single physical appliance.", g: "Firewall", w: "Placement & topology" },
      { id: "CyQ-NGFW-IPS-13", q: "[Profile-Coverage] IPS signatures tuned to the environment, with false positives and exceptions documented.", g: "IPS", w: "Security-profile tuning" }
    ],
    "0,1": [
      { id: "CyQ-NGFW-ARCH-09", q: "[Vendor-Diversity] Traffic from third parties/partners is not terminated into a dedicated zone.", g: "Firewall", w: "Segmentation & zoning" },
      { id: "CyQ-NGFW-POL-06", q: "[Stateful] Out-of-state ICMP packets are not dropped. Engineer action: Drop out-of-state ICMP packets.", g: "Firewall", w: "Platform hardening" },
      { id: "CyQ-NGFW-POL-19", q: "[Services] Firewall policies are not enforced to disallow Telnet across the enterprise.", g: "Firewall", w: "Rule-base edit" }
    ],
    "1,0": [
      { id: "CyQ-NGFW-SYS-04", q: "[Time-Sync] The external NTP source a reliable, trusted provider — not in place.", g: "Firewall", w: "Platform hardening" },
      { id: "CyQ-NGFW-ACC-02", q: "[Crypto] 'Global Strong Encryption' is not enabled on the NGFW.", g: "Firewall", w: "Platform hardening" },
      { id: "CyQ-NGFW-BAK-02", q: "[Backup-Restore] No process for scheduled backups of the firewall configuration in place.", g: "Firewall", w: "HA & backup config" }
    ],
    "0,0": [
      { id: "CyQ-NGFW-ARCH-11", q: "[Cloud] No cloud or hybrid workloads in place.", g: "Firewall", w: "Segmentation & zoning" },
      { id: "CyQ-NGFW-SYS-01", q: "[Time-Sync] Does the NGFW use an NTP server to synchronise its system time — not in place.", g: "Firewall", w: "Platform hardening" },
      { id: "CyQ-NGFW-LOG-02", q: "[Event-Logging] Event logging is not enabled.", g: "Firewall", w: "Logging & telemetry" }
    ],
    "2,0": [
      { id: "CyQ-NGFW-SYS-11", q: "[Banners] No configured access warning banners on the NGFW in place.", g: "Firewall", w: "Platform hardening" },
      { id: "CyQ-NGFW-POL-37", q: "[Change-Mgmt] A change management and security impact assessment is not conducted before modifying rules.", g: "Firewall", w: "Change management" },
      { id: "CyQ-NGFW-POL-48", q: "[Rule-Hygiene] No periodic process in place to optimise the NGFW rulebase and remove clutter.", g: "Firewall", w: "Rule-lifecycle review" }
    ],
    "1,2": [
      { id: "CyQ-NGFW-IDN-01", q: "[Hardening] Client authentication secured (e.g., MFA or cert-based) — not in place.", g: "Firewall", w: "Identity integration" },
      { id: "CyQ-NGFW-SSL-01", q: "[Forward-Decrypt] SSL forward proxy (outbound decryption) is not configured on the firewall.", g: "SSL-Inspection", w: "Decryption / TLS inspection" },
      { id: "CyQ-NGFW-AM-02", q: "[AV-Scanning] The solution is not configured to scan office documents, PDFs, executables for malware.", g: "Anti-Malware", w: "Security-profile tuning" }
    ],
    "0,2": [
      { id: "CyQ-NGFW-POL-04", q: "[Stateful] Anti-spoofing is not enabled on all interfaces. Engineer action: Enable anti-spoofing.", g: "Firewall", w: "Rule-base edit" },
      { id: "CyQ-NGFW-POL-17", q: "[Protocol-Restrict] Firewall policies are not enforced to disallow rules with 'ANY' in source/destination.", g: "Firewall", w: "Rule-base edit" }
    ],
    "1,3": [
      { id: "CyQ-NGFW-POL-16", q: "[Rule-Hygiene] A default drop/cleanup rule is not configured.", g: "Firewall", w: "Rule-base edit" },
      { id: "CyQ-NGFW-VPN-02", q: "[Authentication] MFA/2FA is not enabled for users connecting to the remote-access VPN.", g: "VPN", w: "Identity integration" },
      { id: "CyQ-NGFW-IPS-01", q: "[Profile-Coverage] The IPS Security Profile is not applied to firewall policies.", g: "IPS", w: "Security-profile tuning" }
    ],
    "0,3": [
      { id: "CyQ-NGFW-AM-20", q: "[Anti-Malware] Real-time outbreak prevention engine enabled — not in place.", g: "Anti-Malware", w: "Security-profile tuning" },
      { id: "CyQ-NGFW-VPN-14", q: "[VPN] Secure TLS 1.3 key encapsulation enabled for remote tunnels.", g: "VPN", w: "Platform hardening" },
      { id: "CyQ-NGFW-DNS-09", q: "[DNS-Security] Secure DNS-over-HTTPS inspection enabled.", g: "DNS-Security", w: "Platform hardening" }
    ]
  };

  protected bubbles: BubblePoint[] = [];
  protected zoneCounts = { qw: 0, bb: 0, lh: 0, bg: 0 };
  protected heatmapRows: HeatmapRow[] = [];
  protected maxHeatmapVal = 1;

  protected selectedDetail: { e: number; r: number; q: 'qw' | 'bb' | 'lh' | 'bg'; items: GapItem[] } | null = null;

  protected tooltip = {
    visible: false,
    x: 0,
    y: 0,
    content: ''
  };

  ngOnInit(): void {
    this.recalculateAll();
    this.scopeSub = this.widgetScope.scope$.subscribe(scope => {
      const tech = (scope.tech && scope.tech !== 'All Technologies') ? scope.tech : 'All';
      this.selectedTech = tech;
      this.loadDynamicData(tech);
    });
  }

  ngOnDestroy(): void {
    this.scopeSub?.unsubscribe();
  }

  protected onTechSelectChange(event: Event): void {
    const select = event.target as HTMLSelectElement;
    if (select) {
      this.selectedTech = select.value;
      this.loadDynamicData(this.selectedTech);
    }
  }

  protected loadDynamicData(tech?: string): void {
    this.isLoading = true;
    const filterTech = tech ?? this.selectedTech;
    const params = filterTech && filterTech !== 'All' ? `?tech=${encodeURIComponent(filterTech)}&open_only=true` : '?open_only=true';
    this.http.get<any>(`${BASE_URL}/executive-dashboard/priority-focus${params}`).subscribe({
      next: (res) => {
        if (res && res.data) {
          this.DATA = res.data;
          this.DETAIL = res.detail || {};
          this.totalControls = res.total_controls || 0;
          this.openGapsCount = res.open_gaps || 0;
          if (res.available_techs && res.available_techs.length > 0) {
            this.availableTechs = ['All', ...res.available_techs];
          }
        }
        this.isLoading = false;
        this.selectedDetail = null;
        this.recalculateAll();
      },
      error: (err) => {
        console.warn('[PriorityFocusWidget] Could not fetch dynamic data, using fallback data:', err);
        this.isLoading = false;
        this.recalculateAll();
      }
    });
  }

  protected setView(mode: ViewMode): void {
    this.view = mode;
    this.selectedDetail = null;
    this.buildHeatmap();
  }

  // Dynamic Zone Classification based on Current Draggable Policy Fence
  protected quad(e: number, r: number): 'qw' | 'bb' | 'lh' | 'bg' {
    const lowE = e < this.fenceE;
    const hiR = r >= this.fenceR;
    return hiR ? (lowE ? 'qw' : 'bb') : (lowE ? 'lh' : 'bg');
  }

  protected recalculateAll(): void {
    this.calculateZoneCounts();
    this.buildBubbles();
    this.buildHeatmap();
    if (this.selectedDetail) {
      this.selectedDetail.q = this.quad(this.selectedDetail.e, this.selectedDetail.r);
    }
  }

  private calculateZoneCounts(): void {
    this.zoneCounts = { qw: 0, bb: 0, lh: 0, bg: 0 };
    for (const k in this.DATA['overall']) {
      const [e, r] = k.split(',').map(Number);
      this.zoneCounts[this.quad(e, r)] += this.DATA['overall'][k];
    }
  }

  private buildBubbles(): void {
    const cells: { e: number; r: number; v: number }[] = Object.entries(this.DATA['overall']).map(([k, v]) => {
      const [e, r] = k.split(',').map(Number);
      return { e, r, v: v as number };
    });

    const maxC = Math.max(...cells.map(c => c.v));
    const maxR = Math.min(this.colW, this.rowH) / 2 - 6;

    this.bubbles = cells.map(c => {
      const q = this.quad(c.e, c.r);
      const rr = Math.max(6, 6 + (maxR - 6) * Math.sqrt(c.v / maxC));
      return {
        e: c.e,
        r: c.r,
        v: c.v,
        q,
        x: this.xCol(c.e),
        y: this.yRow(c.r),
        radius: rr
      };
    });
  }

  private buildHeatmap(): void {
    if (this.view === 'overall') {
      this.heatmapRows = [];
      return;
    }

    const src = this.DATA[this.view] || {};
    const m: Record<string, { qw: number; bb: number; lh: number; bg: number }> = {};

    for (const k in src) {
      const [e, r] = k.split(',').map(Number);
      const q = this.quad(e, r);
      for (const nm in src[k]) {
        m[nm] = m[nm] || { qw: 0, bb: 0, lh: 0, bg: 0 };
        m[nm][q] += src[k][nm];
      }
    }

    this.heatmapRows = Object.entries(m).map(([nm, q]) => ({
      nm,
      qw: q.qw,
      bb: q.bb,
      lh: q.lh,
      bg: q.bg,
      tot: q.qw + q.bb + q.lh + q.bg
    })).sort((a, b) => b.tot - a.tot);

    this.maxHeatmapVal = Math.max(1, ...this.heatmapRows.flatMap(r => [r.qw, r.bb, r.lh, r.bg]));
  }

  protected toggleDragEnabled(): void {
    this.isDragEnabled = !this.isDragEnabled;
    if (!this.isDragEnabled) {
      this.isDraggingFence = false;
    }
  }

  // Draggable Policy Fence Handlers
  protected startFenceDrag(event: MouseEvent | TouchEvent): void {
    if (!this.isDragEnabled) return;
    event.preventDefault();
    event.stopPropagation();
    this.isDraggingFence = true;
    this.updateFenceFromEvent(event);
  }

  @HostListener('window:mousemove', ['$event'])
  @HostListener('window:touchmove', ['$event'])
  protected onWindowPointerMove(event: MouseEvent | TouchEvent): void {
    if (!this.isDragEnabled || !this.isDraggingFence) return;
    this.updateFenceFromEvent(event);
  }

  @HostListener('window:mouseup')
  @HostListener('window:touchend')
  protected onWindowPointerUp(): void {
    if (this.isDraggingFence) {
      this.isDraggingFence = false;
    }
  }

  private getSvgCoordinates(event: MouseEvent | TouchEvent): { x: number; y: number } | null {
    if (!this.chartSvg?.nativeElement) return null;
    const svg = this.chartSvg.nativeElement;
    const rect = svg.getBoundingClientRect();
    const clientX = 'touches' in event ? event.touches[0].clientX : (event as MouseEvent).clientX;
    const clientY = 'touches' in event ? event.touches[0].clientY : (event as MouseEvent).clientY;
    const viewBoxWidth = 720;
    const viewBoxHeight = 470;
    const scaleX = viewBoxWidth / rect.width;
    const scaleY = viewBoxHeight / rect.height;
    return {
      x: (clientX - rect.left) * scaleX,
      y: (clientY - rect.top) * scaleY
    };
  }

  protected updateFenceFromEvent(event: MouseEvent | TouchEvent): void {
    const coords = this.getSvgCoordinates(event);
    if (!coords) return;

    // Nearest column boundary in [1, 2]
    let eCandidate = Math.round((coords.x - this.PX.L) / this.colW);
    eCandidate = Math.max(1, Math.min(2, eCandidate));

    // Nearest row boundary in [1, 3]
    let rCandidate = Math.round((this.PX.B - coords.y) / this.rowH);
    rCandidate = Math.max(1, Math.min(3, rCandidate));

    if (eCandidate !== this.fenceE || rCandidate !== this.fenceR) {
      this.fenceE = eCandidate;
      this.fenceR = rCandidate;
      this.recalculateAll();
    }
  }

  protected resetFence(): void {
    this.fenceE = 1;
    this.fenceR = 2;
    this.recalculateAll();
  }

  protected getHeatColor(val: number): string {
    if (!val) return 'transparent';
    const a = 0.12 + 0.72 * (val / this.maxHeatmapVal);
    return `rgba(127, 155, 208, ${a.toFixed(2)})`;
  }

  protected getHeatTextColor(val: number): string {
    if (!val) return 'var(--ink)';
    const a = 0.12 + 0.72 * (val / this.maxHeatmapVal);
    return a > 0.55 ? '#ffffff' : 'var(--ink)';
  }

  protected getBubbleFontSize(radius: number): number {
    return Math.min(13, radius * 0.9);
  }

  protected onBubbleHover(ev: MouseEvent, b: BubblePoint): void {
    if (this.isDraggingFence) return;
    this.tooltip.visible = true;
    this.tooltip.x = ev.clientX + 14;
    this.tooltip.y = ev.clientY + 14;
    this.tooltip.content = `<b>${this.RISK[b.r]} risk · ${this.EFFORT[b.e]} effort</b><br>${b.v} gaps → ${this.QM[b.q][3]} ${this.QM[b.q][0]}`;
  }

  protected onBubbleLeave(): void {
    this.tooltip.visible = false;
  }

  protected openDetail(e: number, r: number): void {
    if (this.isDraggingFence) return;
    const key = `${e},${r}`;
    const items = this.DETAIL[key] || [];
    const q = this.quad(e, r);
    this.selectedDetail = { e, r, q, items };
  }

  protected closeDetail(): void {
    this.selectedDetail = null;
  }

  protected filterZone(q: 'qw' | 'bb' | 'lh' | 'bg'): void {
    const zoneBubbles = this.bubbles.filter(b => b.q === q).sort((a, b) => b.v - a.v);
    if (zoneBubbles.length > 0) {
      this.openDetail(zoneBubbles[0].e, zoneBubbles[0].r);
    }
  }
}
