import { CommonModule } from '@angular/common';
import { Component, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { CyqScopeDropdownComponent } from './cyq-scope-dropdown.component';

export interface EffortRiskPoint {
  id: string;
  name: string;
  domain: string;
  technology: string;
  riskPct: number; // 0-100 (x axis)
  effortDays: number; // days of effort
  effortNorm: number; // 0-100 (y axis: inverted so low effort is high up)
  gaps: number;
  quadrant: 'quick-wins' | 'big-bets' | 'low-hanging' | 'backlog';
  tone: 'good' | 'warn' | 'bad';
  x: number; // SVG %
  y: number; // SVG %
}

@Component({
  selector: 'app-effort-vs-risk-widget',
  standalone: true,
  imports: [CommonModule, FormsModule, CyqScopeDropdownComponent],
  template: `
    <section class="evr-shell">
      <article class="evr-card">
        <!-- Header -->
        <header class="evr-header">
          <div class="evr-header-left">
            <div class="badge-row">
              <span class="pulse-indicator"></span>
              <span class="sub-badge">Action Prioritization Matrix</span>
            </div>
            <h2 class="widget-title">Effort vs Risk</h2>
            <p class="widget-desc">
              Controls mapped by risk reduction vs implementation effort.
              Top-right / Quick Wins represent low-effort, high-impact fixes that can be retired immediately.
            </p>
          </div>

          <div class="evr-header-scope">
            <app-cyq-scope-dropdown
              [domain]="selectedDomain"
              [tech]="selectedTech === 'All' ? '' : selectedTech"
              (scopeChanged)="onScopeChanged($event)"
            ></app-cyq-scope-dropdown>
          </div>
        </header>

        <!-- Quadrant KPI Cards -->
        <div class="quad-cards-grid">
          <div
            class="quad-card q-wins"
            [class.active]="selectedQuadrant === 'quick-wins'"
            (click)="selectQuadrant('quick-wins')"
          >
            <div class="qc-top">
              <span class="qc-dot dot-wins"></span>
              <span class="qc-tag">DO NOW</span>
            </div>
            <div class="qc-title">Quick Wins</div>
            <div class="qc-val">{{ countByQuad('quick-wins') }} <span class="qc-unit">controls</span></div>
            <div class="qc-desc">High risk, low effort (≤2 days). Retire immediately in-house.</div>
          </div>

          <div
            class="quad-card q-bets"
            [class.active]="selectedQuadrant === 'big-bets'"
            (click)="selectQuadrant('big-bets')"
          >
            <div class="qc-top">
              <span class="qc-dot dot-bets"></span>
              <span class="qc-tag">STRATEGIC</span>
            </div>
            <div class="qc-title">Big Bets</div>
            <div class="qc-val">{{ countByQuad('big-bets') }} <span class="qc-unit">controls</span></div>
            <div class="qc-desc">High risk, project effort (&gt;10 days). Plan budget and architecture.</div>
          </div>

          <div
            class="quad-card q-low"
            [class.active]="selectedQuadrant === 'low-hanging'"
            (click)="selectQuadrant('low-hanging')"
          >
            <div class="qc-top">
              <span class="qc-dot dot-low"></span>
              <span class="qc-tag">TACTICAL</span>
            </div>
            <div class="qc-title">Low-Hanging</div>
            <div class="qc-val">{{ countByQuad('low-hanging') }} <span class="qc-unit">controls</span></div>
            <div class="qc-desc">Low risk, low effort. Clean up during standard maintenance windows.</div>
          </div>

          <div
            class="quad-card q-back"
            [class.active]="selectedQuadrant === 'backlog'"
            (click)="selectQuadrant('backlog')"
          >
            <div class="qc-top">
              <span class="qc-dot dot-back"></span>
              <span class="qc-tag">BACKLOG</span>
            </div>
            <div class="qc-title">Backlog</div>
            <div class="qc-val">{{ countByQuad('backlog') }} <span class="qc-unit">controls</span></div>
            <div class="qc-desc">Low risk, high effort. Deprioritize until next audit review cycle.</div>
          </div>
        </div>

        <!-- 2D Scatter Matrix Canvas -->
        <div class="matrix-canvas-wrapper">
          <div class="matrix-canvas">
            <!-- 4 Background Quadrant Overlays -->
            <div class="quad-bg quad-bg-low-hanging">
              <span class="quad-watermark">LOW HANGING</span>
            </div>
            <div class="quad-bg quad-bg-quick-wins">
              <span class="quad-watermark watermark-accent">DO NOW · QUICK WINS</span>
            </div>
            <div class="quad-bg quad-bg-backlog">
              <span class="quad-watermark">BACKLOG</span>
            </div>
            <div class="quad-bg quad-bg-big-bets">
              <span class="quad-watermark">BIG BETS (PROJECTS)</span>
            </div>

            <!-- Quadrant Dividing Center Lines -->
            <div class="div-line div-v"></div>
            <div class="div-line div-h"></div>

            <!-- Axis Labels -->
            <div class="axis-label x-label">LOW RISK ← RISK SCORE → HIGH RISK</div>
            <div class="axis-label y-label">HIGH EFFORT ← IMPLEMENTATION EFFORT → LOW EFFORT</div>

            <!-- Interactive Bubble Points -->
            <div
              class="matrix-bubble"
              *ngFor="let p of filteredPoints"
              [style.left.%]="p.x"
              [style.top.%]="p.y"
              [class.bubble-active]="activePoint?.id === p.id"
              [class]="'bubble-' + p.quadrant"
              (click)="selectPoint(p)"
              (mouseenter)="hoverPoint = p"
              (mouseleave)="hoverPoint = null"
            >
              <span class="bubble-inner">
                {{ p.id }}
              </span>

              <!-- Hover Tooltip -->
              <div class="bubble-tooltip" *ngIf="hoverPoint?.id === p.id && activePoint?.id !== p.id">
                <div class="tip-id">{{ p.id }} · {{ p.technology }}</div>
                <div class="tip-name">{{ p.name }}</div>
                <div class="tip-meta">
                  <span>Risk: <b>{{ p.riskPct }}%</b></span>
                  <span>Effort: <b>{{ p.effortDays }}d</b></span>
                </div>
              </div>
            </div>
          </div>
        </div>

        <!-- Selected Point Drilldown Card -->
        <div class="point-drill-card" *ngIf="activePoint">
          <div class="drill-head">
            <div class="drill-left">
              <span class="drill-badge" [class]="'badge-' + activePoint.quadrant">
                {{ getQuadName(activePoint.quadrant) }}
              </span>
              <h3 class="drill-title">{{ activePoint.id }} — {{ activePoint.name }}</h3>
              <div class="drill-sub">{{ activePoint.domain }} · {{ activePoint.technology }}</div>
            </div>
            <button type="button" class="drill-close" (click)="activePoint = null">&times;</button>
          </div>

          <div class="drill-metrics-strip">
            <div class="dm-box">
              <span class="dm-label">SHARE OF OPEN RISK</span>
              <span class="dm-val text-red">{{ activePoint.riskPct }}%</span>
            </div>
            <div class="dm-box">
              <span class="dm-label">ESTIMATED EFFORT</span>
              <span class="dm-val text-cyan">{{ activePoint.effortDays }} Man-Days</span>
            </div>
            <div class="dm-box">
              <span class="dm-label">ASSOCIATED GAPS</span>
              <span class="dm-val text-amber">{{ activePoint.gaps }} Findings</span>
            </div>
            <div class="dm-box">
              <span class="dm-label">PRIORITY VERDICT</span>
              <span class="dm-val text-green">{{ getQuadAction(activePoint.quadrant) }}</span>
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

    .evr-shell {
      padding: 0;
      background: transparent;
    }

    .evr-card {
      background: #050505;
      border: 1px solid rgba(255, 255, 255, 0.08);
      border-radius: 24px;
      box-shadow: inset 0 0 0 1px rgba(255, 255, 255, 0.04), 0 20px 48px rgba(0, 0, 0, 0.4);
      padding: 24px 28px;
    }

    .evr-header {
      display: flex;
      justify-content: space-between;
      align-items: flex-start;
      gap: 20px;
      margin-bottom: 22px;
      flex-wrap: wrap;
    }

    .evr-header-left {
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

    .widget-desc {
      margin: 6px 0 0;
      font-size: 13px;
      color: #94a3b8;
      line-height: 1.5;
    }

    .evr-header-scope {
      display: flex;
      align-items: center;
    }

    /* Quadrant Summary Grid */
    .quad-cards-grid {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(220px, 1fr));
      gap: 12px;
      margin-bottom: 20px;
    }

    .quad-card {
      background: rgba(255, 255, 255, 0.03);
      border: 1px solid rgba(255, 255, 255, 0.07);
      border-radius: 14px;
      padding: 14px 16px;
      cursor: pointer;
      transition: all 0.2s ease;
    }

    .quad-card:hover {
      background: rgba(255, 255, 255, 0.06);
      transform: translateY(-2px);
    }

    .quad-card.active {
      border-color: #38bdf8;
      background: rgba(56, 189, 248, 0.08);
      box-shadow: 0 0 16px rgba(56, 189, 248, 0.2);
    }

    .qc-top {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
    }

    .qc-dot {
      width: 8px;
      height: 8px;
      border-radius: 50%;
    }

    .dot-wins { background: #10b981; box-shadow: 0 0 8px rgba(16, 185, 129, 0.8); }
    .dot-bets { background: #f59e0b; box-shadow: 0 0 8px rgba(245, 158, 11, 0.8); }
    .dot-low  { background: #38bdf8; box-shadow: 0 0 8px rgba(56, 189, 248, 0.8); }
    .dot-back { background: #94a3b8; box-shadow: 0 0 8px rgba(148, 163, 184, 0.8); }

    .qc-tag {
      font-size: 10px;
      font-weight: 800;
      letter-spacing: 0.06em;
      color: #8b949e;
    }

    .qc-title {
      font-size: 15px;
      font-weight: 800;
      color: #ffffff;
      margin-top: 6px;
    }

    .qc-val {
      font-size: 22px;
      font-weight: 900;
      color: #ffffff;
      margin: 4px 0;
    }

    .qc-unit {
      font-size: 12px;
      font-weight: 600;
      color: #8b949e;
    }

    .qc-desc {
      font-size: 11px;
      color: #94a3b8;
      line-height: 1.4;
    }

    /* 2D Scatter Matrix Canvas */
    .matrix-canvas-wrapper {
      background: #08111d;
      border: 1px solid rgba(255, 255, 255, 0.08);
      border-radius: 18px;
      padding: 24px;
      margin-bottom: 20px;
    }

    .matrix-canvas {
      position: relative;
      height: 480px;
      border: 1px solid rgba(255, 255, 255, 0.12);
      border-radius: 12px;
      background: #050b14;
      overflow: hidden;
    }

    /* Quadrant Background Tints */
    .quad-bg {
      position: absolute;
      display: flex;
      align-items: center;
      justify-content: center;
      pointer-events: none;
    }

    .quad-bg-low-hanging {
      top: 0; left: 0; width: 50%; height: 50%;
      background: rgba(56, 189, 248, 0.02);
      border-right: 1px dashed rgba(255, 255, 255, 0.1);
      border-bottom: 1px dashed rgba(255, 255, 255, 0.1);
    }

    .quad-bg-quick-wins {
      top: 0; right: 0; width: 50%; height: 50%;
      background: rgba(16, 185, 129, 0.05);
      border-bottom: 1px dashed rgba(255, 255, 255, 0.1);
    }

    .quad-bg-backlog {
      bottom: 0; left: 0; width: 50%; height: 50%;
      background: rgba(148, 163, 184, 0.015);
      border-right: 1px dashed rgba(255, 255, 255, 0.1);
    }

    .quad-bg-big-bets {
      bottom: 0; right: 0; width: 50%; height: 50%;
      background: rgba(245, 158, 11, 0.03);
    }

    .quad-watermark {
      font-size: 13px;
      font-weight: 800;
      letter-spacing: 0.1em;
      color: rgba(255, 255, 255, 0.08);
      user-select: none;
    }

    .watermark-accent {
      color: rgba(16, 185, 129, 0.28) !important;
      font-size: 16px;
      font-weight: 900;
    }

    .div-line {
      position: absolute;
      background: rgba(255, 255, 255, 0.15);
      pointer-events: none;
    }

    .div-v {
      top: 0; bottom: 0; left: 50%; width: 1px;
    }

    .div-h {
      left: 0; right: 0; top: 50%; height: 1px;
    }

    .axis-label {
      position: absolute;
      font-size: 11px;
      font-weight: 800;
      letter-spacing: 0.08em;
      color: #0070B9;
      pointer-events: none;
    }

    .x-label {
      bottom: 12px;
      left: 50%;
      transform: translateX(-50%);
    }

    .y-label {
      top: 50%;
      left: 12px;
      transform: translateY(-50%) rotate(-90deg);
      transform-origin: left center;
    }

    /* Plotted Bubbles */
    .matrix-bubble {
      position: absolute;
      transform: translate(-50%, -50%);
      cursor: pointer;
      z-index: 10;
      transition: transform 0.2s cubic-bezier(0.16, 1, 0.3, 1), box-shadow 0.2s ease;
    }

    .bubble-inner {
      width: 44px;
      height: 44px;
      border-radius: 50%;
      display: flex;
      align-items: center;
      justify-content: center;
      font-size: 10px;
      font-weight: 800;
      color: #ffffff;
      border: 2px solid;
      box-shadow: 0 4px 14px rgba(0, 0, 0, 0.5);
    }

    .bubble-quick-wins .bubble-inner {
      background: rgba(16, 185, 129, 0.3);
      border-color: #10b981;
      color: #d1fae5;
    }

    .bubble-big-bets .bubble-inner {
      background: rgba(245, 158, 11, 0.3);
      border-color: #f59e0b;
      color: #fef3c7;
    }

    .bubble-low-hanging .bubble-inner {
      background: rgba(56, 189, 248, 0.3);
      border-color: #38bdf8;
      color: #e0f2fe;
    }

    .bubble-backlog .bubble-inner {
      background: rgba(148, 163, 184, 0.3);
      border-color: #94a3b8;
      color: #f8fafc;
    }

    .matrix-bubble:hover {
      transform: translate(-50%, -50%) scale(1.22);
      z-index: 50;
    }

    .matrix-bubble.bubble-active {
      transform: translate(-50%, -50%) scale(1.3);
      z-index: 60;
    }

    .matrix-bubble.bubble-active .bubble-inner {
      box-shadow: 0 0 20px #38bdf8;
      border-color: #ffffff;
    }

    /* Tooltip */
    .bubble-tooltip {
      position: absolute;
      bottom: calc(100% + 10px);
      left: 50%;
      transform: translateX(-50%);
      background: #0f172a;
      border: 1px solid rgba(56, 189, 248, 0.4);
      border-radius: 8px;
      padding: 8px 12px;
      width: 180px;
      pointer-events: none;
      box-shadow: 0 10px 24px rgba(0, 0, 0, 0.8);
      z-index: 100;
    }

    .tip-id {
      font-size: 11px;
      font-weight: 800;
      color: #38bdf8;
    }

    .tip-name {
      font-size: 11.5px;
      font-weight: 600;
      color: #ffffff;
      margin: 3px 0;
      line-height: 1.3;
    }

    .tip-meta {
      display: flex;
      justify-content: space-between;
      font-size: 10px;
      color: #94a3b8;
      border-top: 1px solid rgba(255, 255, 255, 0.1);
      padding-top: 4px;
      margin-top: 4px;
    }

    .tip-meta b {
      color: #ffffff;
    }

    /* Point Drilldown Card */
    .point-drill-card {
      background: #08111d;
      border: 1.5px solid #38bdf8;
      border-radius: 16px;
      padding: 18px 22px;
      animation: fadeIn 0.2s ease-out;
    }

    @keyframes fadeIn {
      from { opacity: 0; transform: translateY(6px); }
      to { opacity: 1; transform: translateY(0); }
    }

    .drill-head {
      display: flex;
      align-items: flex-start;
      justify-content: space-between;
      gap: 14px;
      margin-bottom: 14px;
    }

    .drill-badge {
      font-size: 10px;
      font-weight: 800;
      letter-spacing: 0.06em;
      padding: 2px 8px;
      border-radius: 4px;
      display: inline-block;
      margin-bottom: 6px;
    }

    .badge-quick-wins { background: rgba(16, 185, 129, 0.2); color: #10b981; border: 1px solid rgba(16, 185, 129, 0.4); }
    .badge-big-bets { background: rgba(245, 158, 11, 0.2); color: #f59e0b; border: 1px solid rgba(245, 158, 11, 0.4); }
    .badge-low-hanging { background: rgba(56, 189, 248, 0.2); color: #38bdf8; border: 1px solid rgba(56, 189, 248, 0.4); }
    .badge-backlog { background: rgba(148, 163, 184, 0.2); color: #94a3b8; border: 1px solid rgba(148, 163, 184, 0.4); }

    .drill-title {
      margin: 0;
      font-size: 17px;
      font-weight: 800;
      color: #ffffff;
    }

    .drill-sub {
      font-size: 12px;
      color: #94a3b8;
      margin-top: 3px;
    }

    .drill-close {
      background: rgba(255, 255, 255, 0.08);
      border: 1px solid rgba(255, 255, 255, 0.15);
      border-radius: 8px;
      width: 28px;
      height: 28px;
      color: #cbd5e1;
      font-size: 16px;
      cursor: pointer;
    }

    .drill-close:hover {
      background: rgba(239, 68, 68, 0.25);
      color: #ef4444;
    }

    .drill-metrics-strip {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(160px, 1fr));
      gap: 10px;
    }

    .dm-box {
      background: rgba(255, 255, 255, 0.03);
      border: 1px solid rgba(255, 255, 255, 0.06);
      border-radius: 10px;
      padding: 10px 14px;
    }

    .dm-label {
      font-size: 9.5px;
      font-weight: 800;
      letter-spacing: 0.05em;
      color: #64748b;
      display: block;
    }

    .dm-val {
      font-size: 16px;
      font-weight: 900;
      margin-top: 4px;
      display: block;
    }

    .text-red { color: #f87171 !important; }
    .text-cyan { color: #38bdf8 !important; }
    .text-amber { color: #fbbf24 !important; }
    .text-green { color: #34d399 !important; }
  `]
})
export class EffortVsRiskWidgetComponent implements OnInit {
  protected selectedDomain = '';
  protected selectedTech = '';
  protected selectedQuadrant: string | null = null;
  protected activePoint: EffortRiskPoint | null = null;
  protected hoverPoint: EffortRiskPoint | null = null;

  protected points: EffortRiskPoint[] = [
    // Quick Wins (High Risk, Low Effort) -> x: 55-90%, y: 15-42% (top-right)
    { id: 'ARCH-11', name: 'Cloud & VPC Microsegmentation Boundaries', domain: 'Network Security', technology: 'NGFW', riskPct: 84, effortDays: 2, effortNorm: 85, gaps: 4, quadrant: 'quick-wins', tone: 'good', x: 78, y: 22 },
    { id: 'EDR-05', name: 'Automated Endpoint Quarantine Playbooks', domain: 'Endpoint Security', technology: 'EndpointSecurity', riskPct: 82, effortDays: 1, effortNorm: 90, gaps: 6, quadrant: 'quick-wins', tone: 'good', x: 86, y: 18 },
    { id: 'FW-01', name: 'Deprecation of Stale Any-Any Firewall Rules', domain: 'Network Security', technology: 'NGFW', riskPct: 95, effortDays: 2, effortNorm: 82, gaps: 8, quadrant: 'quick-wins', tone: 'good', x: 88, y: 28 },
    { id: 'VPN-04', name: 'Zero-Trust Posture Checks on Remote VPN', domain: 'Network Security', technology: 'VPN', riskPct: 68, effortDays: 2, effortNorm: 78, gaps: 3, quadrant: 'quick-wins', tone: 'good', x: 65, y: 32 },

    // Big Bets (High Risk, High Effort) -> x: 55-95%, y: 55-88% (bottom-right)
    { id: 'IPS-03', name: 'Enterprise TLS 1.3 Outbound Decryption', domain: 'Network Security', technology: 'IPS', riskPct: 88, effortDays: 18, effortNorm: 30, gaps: 12, quadrant: 'big-bets', tone: 'bad', x: 84, y: 75 },
    { id: 'IAM-09', name: 'Dynamic Vaulting & Secret Rotation', domain: 'Identity & Access', technology: 'IAM', riskPct: 94, effortDays: 24, effortNorm: 20, gaps: 15, quadrant: 'big-bets', tone: 'bad', x: 90, y: 82 },
    { id: 'DATA-03', name: 'DSPM Data Discovery & Egress DLP Policies', domain: 'Data Security', technology: 'DataSec', riskPct: 86, effortDays: 16, effortNorm: 35, gaps: 9, quadrant: 'big-bets', tone: 'bad', x: 72, y: 68 },
    { id: 'WAF-02', name: 'API Gateway Schema Enforcement & Throttling', domain: 'Application Security', technology: 'WAF', riskPct: 79, effortDays: 12, effortNorm: 40, gaps: 7, quadrant: 'big-bets', tone: 'bad', x: 62, y: 62 },

    // Low-Hanging Fruit (Low Risk, Low Effort) -> x: 15-45%, y: 15-42% (top-left)
    { id: 'SYS-01', name: 'Authenticated Internal NTP Cluster Redirect', domain: 'Network Security', technology: 'Routers & Switches', riskPct: 32, effortDays: 1, effortNorm: 92, gaps: 2, quadrant: 'low-hanging', tone: 'good', x: 28, y: 20 },
    { id: 'LOG-02', name: 'Switch Port Security Portfast & BPDU Guard', domain: 'Network Security', technology: 'Routers & Switches', riskPct: 40, effortDays: 2, effortNorm: 80, gaps: 3, quadrant: 'low-hanging', tone: 'good', x: 38, y: 30 },
    { id: 'SWG-01', name: 'SafeSearch & Known Malicious Category Block', domain: 'Network Security', technology: 'SWG', riskPct: 38, effortDays: 1, effortNorm: 88, gaps: 2, quadrant: 'low-hanging', tone: 'good', x: 22, y: 26 },

    // Backlog (Low Risk, High Effort) -> x: 15-45%, y: 55-88% (bottom-left)
    { id: 'WIFI-06', name: '802.11r Fast BSS Transition Roaming Audit', domain: 'Network Security', technology: 'Wireless', riskPct: 24, effortDays: 14, effortNorm: 25, gaps: 4, quadrant: 'backlog', tone: 'warn', x: 24, y: 78 },
    { id: 'VM-08', name: 'Non-Production Sandbox Kernel Live-Patching', domain: 'SecOps & Analytics', technology: 'VM', riskPct: 42, effortDays: 20, effortNorm: 22, gaps: 6, quadrant: 'backlog', tone: 'warn', x: 36, y: 84 },
    { id: 'NAC-04', name: 'Legacy Guest SSID Dot1x Re-architecture', domain: 'Network Security', technology: 'NAC', riskPct: 34, effortDays: 16, effortNorm: 28, gaps: 5, quadrant: 'backlog', tone: 'warn', x: 18, y: 70 },
  ];

  ngOnInit(): void {}

  protected onScopeChanged(scope: { domain: string; tech: string; label: string }): void {
    this.selectedDomain = scope.domain;
    this.selectedTech = scope.tech;
  }

  protected get filteredPoints(): EffortRiskPoint[] {
    return this.points.filter(p => {
      if (this.selectedDomain && p.domain.toLowerCase() !== this.selectedDomain.toLowerCase()) {
        return false;
      }
      if (this.selectedTech && this.selectedTech !== 'All' && p.technology.toLowerCase() !== this.selectedTech.toLowerCase()) {
        return false;
      }
      if (this.selectedQuadrant && p.quadrant !== this.selectedQuadrant) {
        return false;
      }
      return true;
    });
  }

  protected countByQuad(q: string): number {
    return this.points.filter(p => {
      if (this.selectedDomain && p.domain.toLowerCase() !== this.selectedDomain.toLowerCase()) {
        return false;
      }
      if (this.selectedTech && this.selectedTech !== 'All' && p.technology.toLowerCase() !== this.selectedTech.toLowerCase()) {
        return false;
      }
      return p.quadrant === q;
    }).length;
  }

  protected selectQuadrant(q: 'quick-wins' | 'big-bets' | 'low-hanging' | 'backlog'): void {
    if (this.selectedQuadrant === q) {
      this.selectedQuadrant = null;
    } else {
      this.selectedQuadrant = q;
    }
  }

  protected selectPoint(p: EffortRiskPoint): void {
    this.activePoint = p;
  }

  protected getQuadName(q: string): string {
    switch (q) {
      case 'quick-wins': return 'Quick Wins · Do Now';
      case 'big-bets': return 'Big Bets · Strategic';
      case 'low-hanging': return 'Low-Hanging Fruit · Tactical';
      default: return 'Deprioritized Backlog';
    }
  }

  protected getQuadAction(q: string): string {
    switch (q) {
      case 'quick-wins': return 'Execute immediately with internal engineering staff';
      case 'big-bets': return 'Requires architectural review & Capex proposal';
      case 'low-hanging': return 'Schedule during sprint cleanup or maintenance';
      default: return 'Defer to subsequent quarterly audit reviews';
    }
  }
}
