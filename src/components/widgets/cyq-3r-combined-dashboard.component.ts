import { CommonModule } from "@angular/common";
import { Component, OnInit } from "@angular/core";
import { ExcelWidgetDataService, ScoreBand, ThreeRTechnologyRow, ThreeRSummaryCard } from "../../services/excel-widget-data.service";
import { getTechIconDataUri } from "../../tech-icons";
import { EXCEL_EXEC_VOICES_BY_CATEGORY, ExcelControlVoice, getSkillPersona, getEffortBand } from "../../services/excel-exec-voice-database";

import { CyqScopeDropdownComponent } from "./cyq-scope-dropdown.component";

type ThreeRDimension = "resistance" | "resilience" | "readiness";

interface PieSliceModel {
  technology: string;
  value: number;
  percentage: number;
  color: string;
  path: string;
  labelX: number;
  labelY: number;
  midAngle: number;
  startAngle: number;
  endAngle: number;
  iconSize: number;
  fontSize: number;
}

@Component({
  selector: "app-cyq-3r-combined-dashboard",
  standalone: true,
  imports: [CommonModule, CyqScopeDropdownComponent],
  template: `
    <section class="dashboard-shell">
      <article class="headline-card">
        <header class="headline-header">
          <div>
            <h2>3 R's Combined Cyber Resilience View</h2>
            <p>Integrated Resistance, Resilience, and Readiness posture breakdown across active security technologies.</p>
          </div>
          <div class="header-actions-wrap">
            <app-cyq-scope-dropdown (scopeChanged)="onScopeChanged($event)"></app-cyq-scope-dropdown>
            <span class="headline-chip">Multi-Layer Posture</span>
          </div>
        </header>

        <div class="headline-grid">
          <div class="bottom-line-card">
            <div class="shield-col">
              <div class="shield-badge">
                <svg viewBox="0 0 100 120" class="shield-svg">
                  <defs>
                    <clipPath id="shieldClip">
                      <path d="M 50 4 C 75 4, 92 12, 92 35 C 92 78, 62 108, 50 116 C 38 108, 8 78, 8 35 C 8 12, 25 4, 50 4 Z"/>
                    </clipPath>
                  </defs>
                  <path d="M 50 4 C 75 4, 92 12, 92 35 C 92 78, 62 108, 50 116 C 38 108, 8 78, 8 35 C 8 12, 25 4, 50 4 Z" fill="#1e293b" stroke="#64748b" stroke-width="2"/>
                  <g clip-path="url(#shieldClip)">
                    <rect x="0" [attr.y]="cyqShieldFillY" width="100" [attr.height]="cyqShieldFillHeight" fill="#2eb872"/>
                  </g>
                  <path d="M 50 4 C 75 4, 92 12, 92 35 C 92 78, 62 108, 50 116 C 38 108, 8 78, 8 35 C 8 12, 25 4, 50 4 Z" fill="none" stroke="#e2e8f0" stroke-width="2.5"/>
                </svg>
                <div class="shield-text">
                  <div class="shield-score">{{ cyqScore }}</div>
                  <div class="shield-lbl">CyQ</div>
                </div>
              </div>
              <div class="shield-status">{{ cyqStatusLabel }}</div>
            </div>

            <div class="bl-content">
              <div class="bl-title">THE BOTTOM LINE</div>
              <p class="bl-desc">
                Your cyber posture is <b>{{ cyqStatusLabel }} ({{ cyqScore }}/100)</b> — integrated across Resistance, Resilience, and Readiness — but key <span class="hl-red">critical gaps</span> still remain. The good news: your team can handle most of it <span class="hl-green">with existing resources</span> and reach <span class="hl-green">Leading (~{{ targetScore }})</span>; estimated budget needed: <b>{{ budgetNeeded }}</b>.
              </p>
              <blockquote class="bl-quote">
                Just as a person has an IQ, your cyber has a Quotient — security is never a single straight line; it turns on many moving parts at once. CyQ weighs hundreds of signals from your own environment into one number you can trust: your Cyber Quotient.
              </blockquote>
            </div>
          </div>

          <button
            type="button"
            class="hero hero-clickable"
            *ngFor="let card of summaryCards"
            [class.active]="selectedDimension === card.key"
            [style.--accent]="card.color"
            (click)="selectDimension(card.key)"
          >
            <div class="hero-ticket">
              <span
                class="ticket-cell"
                *ngFor="let cell of cells(card)"
                [class.green]="cell === 'green'"
                [class.orange]="cell === 'orange'"
                [class.red]="cell === 'red'"
                [attr.title]="cellHoverLabel(card, cell)"
              ></span>
            </div>
            <div class="hero-name">
              <span class="hero-dot" [style.background]="card.color"></span>
              {{ card.label }}
            </div>
            <div class="hero-legend">
              <div class="legend-row" title="Risk removed: {{ getCardMetrics(card).riskRemoved }}%">
                <div class="legend-left">
                  <span class="legend-cell dot-green"></span>
                  <span class="legend-label">Risk removed</span>
                </div>
                <span class="legend-pct" [style.color]="card.color">{{ getCardMetrics(card).riskRemoved }}%</span>
              </div>
              <div class="legend-row" title="Partially mitigated: {{ getCardMetrics(card).partialMitigated }}%">
                <div class="legend-left">
                  <span class="legend-cell dot-orange"></span>
                  <span class="legend-label">Partially mitigated</span>
                </div>
                <span class="legend-pct" style="color: #cbd5e1;">{{ getCardMetrics(card).partialMitigated }}%</span>
              </div>
              <div class="legend-row" title="Unmitigated: {{ getCardMetrics(card).unmitigated }}%">
                <div class="legend-left">
                  <span class="legend-cell dot-red"></span>
                  <span class="legend-label">Unmitigated</span>
                </div>
                <span class="legend-pct" style="color: #94a3b8;">{{ getCardMetrics(card).unmitigated }}%</span>
              </div>
            </div>
          </button>
        </div>
      </article>

      <article class="detail-card">
        <header class="detail-header">
          <div class="detail-title">{{ activeSummaryCard.label }} technology contribution</div>
          <div class="detail-subtitle">
            Pie shows the {{ activeSummaryCard.label.toLowerCase() }} share of each technology. Click a slice to inspect its battery.
          </div>
        </header>

        <div class="detail-layout">
          <div class="pie-panel">
            <svg viewBox="0 0 420 420" class="pie-svg" aria-label="3 R technology contribution pie chart">
              <g
                *ngFor="let slice of pieSlices"
                class="pie-slice-group"
                [attr.transform]="pieSliceTransform(slice)"
                (pointerdown)="selectTechnology(slice.technology); $event.stopPropagation()"
              >
                <title>{{ slice.technology }}: {{ slice.percentage }}% contribution</title>
                <path
                  [attr.d]="slice.path"
                  [attr.fill]="slice.color"
                  class="pie-slice"
                  [class.active]="selectedTechnology === slice.technology"
                  (pointerdown)="selectTechnology(slice.technology); $event.stopPropagation()"
                >
                  <title>{{ slice.technology }}: {{ slice.percentage }}% contribution</title>
                </path>
                <g *ngIf="getSvgIconDataUri(slice.technology) as iconUri; else textLabel"
                   [attr.transform]="'translate(' + slice.labelX + ' ' + slice.labelY + ')'"
                   style="pointer-events: none;"
                >
                  <image
                    [attr.href]="iconUri"
                    [attr.x]="-slice.iconSize / 2"
                    [attr.y]="-slice.iconSize / 2"
                    [attr.width]="slice.iconSize"
                    [attr.height]="slice.iconSize"
                    preserveAspectRatio="xMidYMid meet"
                  />
                </g>
                <ng-template #textLabel>
                  <text
                    [attr.x]="slice.labelX"
                    [attr.y]="slice.labelY"
                    [attr.font-size]="slice.fontSize || pieLabelFontSize(slice)"
                    text-anchor="middle"
                    dominant-baseline="middle"
                    class="pie-slice-label"
                    [attr.transform]="'rotate(' + pieLabelRotation(slice) + ' ' + slice.labelX + ' ' + slice.labelY + ')'"
                  >
                    <tspan
                      *ngFor="let line of pieLabelLines(slice.technology); let idx = index"
                      [attr.x]="slice.labelX"
                      [attr.y]="pieLabelLineY(slice, idx)"
                    >
                      {{ line }}
                    </tspan>
                  </text>
                </ng-template>
              </g>
              <circle cx="210" cy="210" r="56" class="pie-core"></circle>
              <text x="210" *ngIf="selectedTechnology" y="202" text-anchor="middle" class="pie-core-label">TECH</text>
              <text x="210" [attr.y]="selectedTechnology ? 224 : 214" text-anchor="middle" class="pie-core-value">{{ selectedTechnology ? getNiceTechName(selectedTechnology) : activeSummaryCard.label }}</text>
            </svg>
          </div>

          <div class="drill-panel">
            <ng-container *ngIf="displayTechnologyRow as techRow">
              <div class="drill-heading">{{ techRow.technology }}</div>
              <div class="drill-caption">{{ activeSummaryCard.label }} battery drilldown</div>
              <div class="drill-selected-note">{{ selectedTechnology ? 'Selected slice: ' + techRow.technology : 'Aggregate average across all technologies' }}</div>
              <div class="battery-wrapper">
                <!-- Top Field Legend (Partially Mitigated with inverted arrow ▼) -->
                <div class="battery-legend-top-bar">
                  <div class="legend-spacer" [style.width.%]="getTechRiskRemoved(techRow)"></div>
                  <div
                    class="legend-col top-col"
                    [style.width.%]="getTechPartialMitigated(techRow)"
                    [title]="'Partially mitigated: ' + getTechPartialMitigated(techRow) + '%'"
                  >
                    <span class="legend-text" style="color: #cbd5e1;">Partially mitigated</span>
                    <span class="legend-arrow" style="color: #cbd5e1;">&#9660;</span>
                  </div>
                  <div class="legend-spacer" [style.width.%]="getTechUnmitigated(techRow)"></div>
                </div>

                <div class="drill-battery-shell" [style.border-color]="activeBand(techRow).color">
                  <div class="battery-interior">
                    <!-- 1. Risk Removed: Battery Color Fill -->
                    <div
                      class="battery-region region-removed"
                      [style.width.%]="getTechRiskRemoved(techRow)"
                      [style.background]="activeBand(techRow).color"
                      [title]="'Risk removed: ' + getTechRiskRemoved(techRow) + '%'"
                    >
                      <span class="seg-text" *ngIf="getTechRiskRemoved(techRow) >= 8">{{ getTechRiskRemoved(techRow) }}%</span>
                    </div>

                    <!-- 2. Partially Mitigated: Dashed Diagonal Lines & No Fill Lines -->
                    <div
                      class="battery-region region-partial"
                      [style.width.%]="getTechPartialMitigated(techRow)"
                      [style.background]="getPartialDiagonalBg(activeBand(techRow).color)"
                      [title]="'Partially mitigated: ' + getTechPartialMitigated(techRow) + '%'"
                    >
                      <span class="seg-text" *ngIf="getTechPartialMitigated(techRow) >= 8">{{ getTechPartialMitigated(techRow) }}%</span>
                    </div>

                    <!-- 3. Unmitigated: No Fill (Transparent) -->
                    <div
                      class="battery-region region-unmitigated"
                      [style.width.%]="getTechUnmitigated(techRow)"
                      [title]="'Unmitigated: ' + getTechUnmitigated(techRow) + '%'"
                    >
                      <span class="seg-text region-label-muted" *ngIf="getTechUnmitigated(techRow) >= 8">{{ getTechUnmitigated(techRow) }}%</span>
                    </div>
                  </div>

                  <div class="drill-battery-cap" [style.background]="activeBand(techRow).color"></div>
                </div>

                <!-- Bottom Field Legend (Risk Removed & Unmitigated with arrow ▲) -->
                <div class="battery-legend-bar">
                  <div
                    class="legend-col"
                    [style.width.%]="getTechRiskRemoved(techRow)"
                    [title]="'Risk removed: ' + getTechRiskRemoved(techRow) + '%'"
                  >
                    <span class="legend-arrow" [style.color]="activeBand(techRow).color">&#9650;</span>
                    <span class="legend-text" [style.color]="activeBand(techRow).color">Risk removed</span>
                  </div>
                  <div class="legend-spacer" [style.width.%]="getTechPartialMitigated(techRow)"></div>
                  <div
                    class="legend-col"
                    [style.width.%]="getTechUnmitigated(techRow)"
                    [title]="'Unmitigated: ' + getTechUnmitigated(techRow) + '%'"
                  >
                    <span class="legend-arrow" style="color: #94a3b8;">&#9650;</span>
                    <span class="legend-text" style="color: #94a3b8;">Unmitigated</span>
                  </div>
                </div>
              </div>

              <!-- Redirect Button below Battery -->
              <button
                type="button"
                class="battery-redirect-btn"
                (click)="openExecVoiceModal(techRow.technology, $event)"
                title="Open Executive Voice for {{ techRow.technology }} controls"
              >
                <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="#58a6ff" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                  <path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/>
                  <polyline points="15 3 21 3 21 9"/>
                  <line x1="10" y1="14" x2="21" y2="3"/>
                </svg>
              </button>
            </ng-container>

          </div>
        </div>
      </article>

      <!-- Executive Voice Fixed Screen Overlay Modal -->
      <div class="ev-modal-backdrop" *ngIf="activeExecVoiceModalCategory" (click)="closeExecVoiceModal($event)">
        <div class="ev-modal-window" (click)="$event.stopPropagation()">
          <div class="ev-modal-header">
            <div class="ev-modal-title-box">
              <span class="ev-modal-badge">Executive Voice Database</span>
              <h3 class="ev-modal-cat-name">{{ activeExecVoiceModalCategory }} Controls</h3>
              <span class="ev-modal-count">{{ getModalControls().length }} open gaps</span>
            </div>

            <div class="ev-modal-actions">
              <button
                type="button"
                class="ev-copy-btn"
                [class.copied]="copiedFeedback"
                (click)="copyModalGapsToClipboard()"
                title="Copy all gaps text to clipboard"
              >
                <svg *ngIf="!copiedFeedback" viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                  <rect x="9" y="9" width="13" height="13" rx="2" ry="2"/>
                  <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/>
                </svg>
                <svg *ngIf="copiedFeedback" viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="#72d888" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
                  <polyline points="20 6 9 17 4 12"/>
                </svg>
                
              </button>

              <input
                type="text"
                class="ev-search-input"
                placeholder="Search Control ID or keyword..."
                [value]="execVoiceSearchQuery"
                (input)="onSearchInput($event)"
              />
              <button type="button" class="ev-modal-close-btn" (click)="closeExecVoiceModal($event)">✕</button>
            </div>

          </div>

          <div class="ev-modal-body">
            <div class="ev-modal-card" *ngFor="let ctrl of getPaginatedModalControls()">
              <div class="ev-card-meta">
                <span class="ev-ctrl-code">{{ ctrl.controlId }}</span>
                <span class="ev-tech-tag">{{ ctrl.tech }}</span>
                <span class="cutchip">cuts 1.3% risk</span>
                <button type="button" class="row-copy-btn" [class.copied]="copiedRowId === ctrl.controlId" (click)="copyRowControlToClipboard(ctrl)" title="Copy this control text">
                  <svg *ngIf="copiedRowId !== ctrl.controlId" viewBox="0 0 24 24" width="12" height="12" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                    <rect x="9" y="9" width="13" height="13" rx="2" ry="2"/>
                    <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/>
                  </svg>
                  <svg *ngIf="copiedRowId === ctrl.controlId" viewBox="0 0 24 24" width="12" height="12" fill="none" stroke="#72d888" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
                    <polyline points="20 6 9 17 4 12"/>
                  </svg>
                  
                </button>
                <span class="skill-tag" title="Skill / Persona Requirement">👤 {{ getSkillPersona(ctrl) }}</span>
                <span class="effort-tag" [class]="getEffortClass(ctrl)" title="Effort Band">⚡ {{ getEffortBand(ctrl) }}</span>
              </div>
              <div class="ev-card-text">
                {{ ctrl.sentence }}
              </div>
            </div>

            <div class="ev-modal-empty" *ngIf="getModalControls().length === 0">
              No matching controls found in Excel master database.
            </div>
          </div>

          <div class="ev-modal-footer" *ngIf="getModalControls().length > 0">
            <span class="ev-page-info">
              Showing {{ execPageStartItem }} - {{ execPageEndItem }} of {{ getModalControls().length }} open gaps
            </span>
            <div class="ev-pagination-controls">
              <button type="button" class="ev-page-arrow" [disabled]="execModalPage <= 1" (click)="prevExecPage()" title="Previous Page">‹</button>
              <ng-container *ngFor="let p of execPageNumbers">
                <button *ngIf="p !== '...'" type="button" class="ev-page-num" [class.active]="execModalPage === p" (click)="goToExecPage(p)">
                  {{ p }}
                </button>
                <span *ngIf="p === '...'" class="ev-page-ellipsis">...</span>
              </ng-container>
              <button type="button" class="ev-page-arrow" [disabled]="execModalPage >= totalExecPages" (click)="nextExecPage()" title="Next Page">›</button>
            </div>
          </div>
        </div>
      </div>
    </section>
  `,
  styles: [
    `
      :host{display:block;font-family:"Manrope","Segoe UI",sans-serif}
      .dashboard-shell{display:grid;gap:14px}
      .headline-card,.detail-card{background:#050505;border:1px solid rgba(255,255,255,.08);border-radius:24px;box-shadow:inset 0 0 0 1px rgba(255,255,255,.04),0 16px 42px rgba(0,0,0,.24)}
      .headline-card{padding:18px 20px}
      .detail-card{padding:16px 18px}
      .headline-header,.detail-header{display:flex;justify-content:space-between;align-items:flex-start;gap:12px;flex-wrap:wrap}
      .header-actions-wrap{display:flex;align-items:center;gap:10px;flex-wrap:wrap}
      .headline-header h2,.detail-title{margin:0;color:#0070B9;font-size:18px;font-weight:800}
      .headline-header p,.detail-subtitle{margin:4px 0 0;color:#dbe8f7;font-size:12px;font-weight:600}
      .headline-chip{padding:6px 10px;border-radius:999px;background:rgba(3,36,58,.5);border:1px solid rgba(255,255,255,.08);color:#dbe8f7;font-size:10px;font-weight:800;letter-spacing:.08em;text-transform:uppercase}
      .headline-grid{display:grid;grid-template-columns:minmax(320px,1.4fr) repeat(3,minmax(180px,1fr));gap:20px;margin-top:14px;align-items:stretch}
      .bottom-line-card{background:rgba(255,255,255,0.02);border:1px solid rgba(255,255,255,0.08);border-radius:22px;padding:18px;display:flex;gap:18px;align-items:center}
      .shield-col{display:flex;flex-direction:column;align-items:center;gap:6px;min-width:84px}
      .shield-badge{position:relative;width:72px;height:86px;display:flex;align-items:center;justify-content:center}
      .shield-svg{width:100%;height:100%;filter:drop-shadow(0 4px 12px rgba(46,184,114,0.35))}
      .shield-text{position:absolute;top:50%;left:50%;transform:translate(-50%,-50%);text-align:center;color:#ffffff;line-height:1}
      .shield-score{font-size:24px;font-weight:900;letter-spacing:-0.02em}
      .shield-lbl{font-size:9px;font-weight:800;opacity:0.9;margin-top:1px}
      .shield-status{font-size:13px;font-weight:800;color:#2eb872}
      .bl-content{display:flex;flex-direction:column;gap:6px;flex:1}
      .bl-title{font-size:10.5px;font-weight:800;letter-spacing:.08em;color:#8b949e;text-transform:uppercase}
      .bl-desc{margin:0;font-size:12.5px;color:#c9d1d9;line-height:1.5;font-weight:500}
      .bl-desc b{color:#f0f6fc;font-weight:800}
      .hl-red{color:#ff7b72;font-weight:700}
      .hl-green{color:#2eb872;font-weight:700}
      .bl-quote{margin:4px 0 0;padding-left:10px;border-left:2.5px solid #388bfd;font-style:italic;font-size:11px;color:#8b949e;line-height:1.45}
      .badge-arrow{display:inline-block;font-size:10px;font-weight:800;margin:0 2px}
      .hero{background:#050505;border:1px solid #d8e0ee;border-radius:22px;padding:18px 18px 16px;color:#16365C;text-align:center;display:flex;flex-direction:column;box-shadow:0 8px 24px rgba(0,0,0,.18);height:100%;min-height:330px}
      .hero-clickable{cursor:pointer;transition:border-color .18s ease,transform .18s ease,background .18s ease}
      .hero-clickable:hover,.hero-clickable.active{border-color:var(--accent);transform:translateY(-1px);box-shadow:0 10px 28px rgba(0,0,0,.22)}
      .hero-mean{display:flex;flex-direction:column;justify-content:flex-start}
      .hero-ticket{position:relative;display:grid;grid-template-columns:repeat(10,16px);grid-auto-rows:16px;gap:4px;justify-content:center;align-content:start;min-height:196px;padding:0;background:transparent;overflow:hidden}
      .ticket-cell{width:16px;height:16px;border-radius:3px;border:1px solid rgba(255,255,255,0.15);box-sizing:border-box;transition:filter .2s ease}
      .ticket-cell.green{background:var(--accent);border-color:var(--accent)}
      .ticket-cell.orange{background:repeating-linear-gradient(-45deg,var(--accent) 0,var(--accent) 2px,transparent 2px,transparent 4.5px);border-color:rgba(255,255,255,0.3)}
      .ticket-cell.red{background:transparent;border-color:rgba(255,255,255,0.18)}
      .ticket-cell:hover{filter:brightness(1.25);z-index:2}
      .hero-value{margin-top:16px;font-size:31px;font-weight:800;line-height:1;color:var(--accent)}
      .hero-name{margin-top:10px;font-size:15px;font-weight:800;color:#ffffff}
      .hero-dot{display:inline-block;width:10px;height:10px;border-radius:999px;margin-right:8px;vertical-align:middle}
      .hero-sub{margin-top:5px;font-size:12px;color:#5a6b86}
      .hero-legend{margin-top:10px;display:flex;flex-direction:column;gap:5px;padding:8px 10px;background:rgba(255,255,255,0.03);border:1px solid rgba(255,255,255,0.08);border-radius:10px;width:100%;max-width:200px;margin-left:auto;margin-right:auto;box-sizing:border-box}
      .legend-row{display:flex;align-items:center;justify-content:space-between;gap:8px}
      .legend-left{display:flex;align-items:center;gap:7px}
      .legend-cell{width:8px;height:8px;border-radius:50%;box-sizing:border-box;flex-shrink:0}
      .legend-cell.dot-green{background:var(--accent);box-shadow:0 0 6px var(--accent)}
      .legend-cell.dot-orange{background:repeating-linear-gradient(-45deg,var(--accent) 0,var(--accent) 2px,transparent 2px,transparent 4px);border:1px solid var(--accent);box-shadow:none}
      .legend-cell.dot-red{background:transparent;border:1.5px solid rgba(255,255,255,0.45);box-shadow:none}
      .legend-label{color:#c9d1d9;font-weight:600;font-size:10.5px;white-space:nowrap}
      .legend-pct{font-weight:800;font-size:11.5px;letter-spacing:-0.01em}
      .detail-layout{display:grid;grid-template-columns:minmax(0,1.1fr) minmax(280px,.9fr);gap:18px;align-items:stretch;margin-top:14px}
      .pie-panel,.drill-panel{background:rgba(0,0,0,0.5);border:1px solid rgba(255,255,255,.08);border-radius:22px;min-height:360px}
      .pie-panel{display:flex;align-items:center;justify-content:center;padding:10px}
      .pie-svg{width:100%;max-width:420px;display:block}
      .pie-slice{stroke:rgba(5,5,5,.82);stroke-width:2;cursor:pointer;pointer-events:all;transition:filter .18s ease,transform .18s ease}
      .pie-slice.active{filter:drop-shadow(0 0 12px rgba(255,255,255,.18))}
      .pie-slice-group{cursor:pointer}
      .pie-slice-label{display:none;fill:var(--cq-text);font-size:10px;font-weight:800;pointer-events:none}
      .pie-core{fill:#050505;stroke:#0070B9;stroke-width:2}
      .pie-core-label{fill:#cfe7f7;font-size:14px;font-weight:800;letter-spacing:.18em}
      .pie-core-value{fill:#ffffff;font-size:11px;font-weight:700}
      .drill-panel{padding:22px 18px;display:flex;flex-direction:column;justify-content:center;overflow:visible !important}
      .drill-heading{font-size:22px;font-weight:800;color:#fff}
      .drill-caption{margin-top:4px;font-size:12px;font-weight:600;color:#dbe8f7}
      .drill-selected-note{margin-top:8px;font-size:12px;font-weight:700;color:#9cd7ff}
      .battery-wrapper{display:flex;flex-direction:column;width:100%;max-width:320px;margin-top:18px}
      .drill-battery-shell{position:relative;display:flex;height:62px;border:3px solid #72d888;border-radius:16px;background:rgba(0,0,0,0.6);overflow:visible !important;margin-right:12px;z-index:2;box-shadow:inset 0 2px 8px rgba(0,0,0,0.6),0 4px 16px rgba(0,0,0,0.4)}
      .battery-interior{display:flex;width:100%;height:100%;border-radius:12px;overflow:hidden}
      .battery-region{position:relative;display:flex;align-items:center;justify-content:center;height:100%;overflow:hidden;border-right:1px solid rgba(0,0,0,0.25);transition:width .35s ease,filter .2s ease;flex-shrink:0}
      .battery-region:last-of-type{border-right:none}
      .battery-region:hover{filter:brightness(1.15);z-index:3}
      .region-removed{opacity:0.95}
      .region-partial{border-right:1px solid rgba(0,0,0,0.25)}
      .region-unmitigated{background:transparent !important}
      .seg-text{font-size:11px;font-weight:900;color:#ffffff;white-space:nowrap;text-shadow:0 1px 2px rgba(0,0,0,0.85);pointer-events:none}
      .region-label-muted{color:#94a3b8 !important;text-shadow:0 1px 2px rgba(0,0,0,0.9)}
      .battery-legend-top-bar{display:flex;width:100%;margin-bottom:6px;box-sizing:border-box}
      .battery-legend-bar{display:flex;width:100%;margin-top:8px;box-sizing:border-box}
      .legend-spacer{flex-shrink:0}
      .legend-col{display:flex;flex-direction:column;align-items:center;justify-content:flex-start;text-align:center;min-width:0;overflow:visible;transition:width .35s ease}
      .legend-col.top-col{justify-content:flex-end}
      .legend-col.top-col .legend-arrow{margin-top:2px;margin-bottom:0}
      .legend-arrow{font-size:8px;line-height:1;margin-bottom:2px}
      .legend-text{font-size:9.5px;font-weight:700;line-height:1.15;white-space:normal;text-align:center;padding:0 2px}
      .hero-score-badge{margin-top:8px;font-size:24px;font-weight:900;line-height:1}
      .battery-redirect-btn{margin-top:22px;display:inline-flex;align-items:center;justify-content:center;width:32px;height:32px;border-radius:50%;background:rgba(88,166,255,0.12);border:1px solid rgba(88,166,255,0.35);color:#58a6ff;cursor:pointer;transition:all .18s ease;align-self:flex-start}
      .battery-redirect-btn:hover{background:rgba(88,166,255,0.25);border-color:#58a6ff;transform:translateY(-1px);box-shadow:0 6px 18px rgba(88,166,255,0.25)}

      .ev-modal-backdrop{position:fixed;inset:0;z-index:999999;background:rgba(0,0,0,0.85);backdrop-filter:blur(8px);display:flex;align-items:center;justify-content:center;padding:20px;animation:fadeIn .2s ease}
      @keyframes fadeIn{from{opacity:0}to{opacity:1}}
      
      .ev-modal-window{width:100%;max-width:720px;max-height:85vh;border-radius:20px;background:#080d14;border:1.5px solid #58a6ff;box-shadow:0 24px 64px rgba(0,0,0,0.95),0 0 30px rgba(88,166,255,0.25);display:flex;flex-direction:column;overflow:hidden;animation:scaleUp .22s cubic-bezier(0.16,1,0.3,1)}
      @keyframes scaleUp{from{transform:scale(0.92);opacity:0}to{transform:scale(1);opacity:1}}

      .ev-modal-header{padding:16px 20px;background:#0d1622;border-bottom:1px solid rgba(88,166,255,0.2);display:flex;align-items:center;justify-content:space-between;gap:16px;flex-wrap:wrap}
      .ev-modal-title-box{display:flex;flex-direction:column;gap:3px}
      .ev-modal-badge{font-size:9.5px;font-weight:800;text-transform:uppercase;color:#58a6ff;letter-spacing:.08em}
      .ev-modal-cat-name{margin:0;font-size:17px;font-weight:800;color:#f0f6fc}
      .ev-modal-count{font-size:11px;color:#8b949e;font-weight:600}
      
      .ev-modal-actions{display:flex;align-items:center;gap:10px}
      .ev-copy-btn{display:inline-flex;align-items:center;gap:6px;padding:6px 12px;background:rgba(88,166,255,0.12);border:1px solid rgba(88,166,255,0.35);border-radius:8px;color:#58a6ff;font-size:12px;font-weight:800;cursor:pointer;transition:all .15s ease}
      .ev-copy-btn:hover{background:rgba(88,166,255,0.25);border-color:#58a6ff;transform:translateY(-1px)}
      .ev-copy-btn.copied{background:rgba(114,216,136,0.15);border-color:rgba(114,216,136,0.4);color:#72d888}
      .ev-search-input{background:rgba(255,255,255,0.06);border:1px solid rgba(255,255,255,0.15);border-radius:8px;padding:6px 12px;color:#f0f6fc;font-size:12px;outline:none;min-width:200px;transition:all .15s ease}

      .ev-search-input:focus{border-color:#58a6ff;background:rgba(255,255,255,0.1)}
      .ev-modal-close-btn{background:rgba(255,255,255,0.08);border:1px solid rgba(255,255,255,0.15);color:#c9d1d9;font-size:16px;font-weight:800;border-radius:8px;width:32px;height:32px;cursor:pointer;display:flex;align-items:center;justify-content:center;transition:all .15s ease}
      .ev-modal-close-btn:hover{background:rgba(235,87,87,0.25);border-color:rgba(235,87,87,0.5);color:#ff7b72}

      .ev-modal-body{padding:16px 20px;display:flex;flex-direction:column;gap:10px;overflow-y:auto;flex:1}
      .ev-modal-body::-webkit-scrollbar{width:6px}
      .ev-modal-body::-webkit-scrollbar-thumb{background:rgba(88,166,255,0.35);border-radius:3px}

      .ev-modal-card{background:rgba(255,255,255,0.03);border:1px solid rgba(255,255,255,0.08);border-radius:12px;padding:12px;display:flex;flex-direction:column;gap:8px;transition:all .15s ease}
      .ev-modal-card:hover{background:rgba(255,255,255,0.05);border-color:rgba(88,166,255,0.3)}
      .ev-card-meta{display:flex;align-items:center;gap:8px;flex-wrap:wrap}
      .ev-ctrl-code{font-size:11.5px;font-weight:800;color:#f0f6fc;background:rgba(88,166,255,0.2);border:1px solid rgba(88,166,255,0.4);border-radius:6px;padding:2px 8px;letter-spacing:.03em}
      .ev-tech-tag{font-size:10px;font-weight:800;color:#a5d6ff;background:rgba(56,139,253,0.15);border:1px solid rgba(56,139,253,0.3);border-radius:6px;padding:2px 8px}
      .ev-card-text{font-size:12px;color:#dbe8f7;line-height:1.5}
      .ev-prefix{color:#58a6ff;font-weight:800;margin-right:3px}
      .ev-modal-empty{padding:24px;text-align:center;color:#8b949e;font-size:13px}

      .cutchip{font-size:8.5px;font-weight:800;color:#58a6ff;background:rgba(41,128,185,0.2);border:1px solid rgba(41,128,185,0.4);border-radius:4px;padding:1px 6px;margin-left:auto}
      .agechip{font-size:8px;font-weight:800;border-radius:4px;padding:1px 6px}
      .agechip.Fresh{color:#d29922;background:rgba(243,156,18,0.2)}
      .row-copy-btn{display:inline-flex;align-items:center;gap:4px;padding:3px 8px;background:rgba(88,166,255,0.12);border:1px solid rgba(88,166,255,0.3);border-radius:6px;color:#58a6ff;font-size:10px;font-weight:700;cursor:pointer;margin-left:6px;transition:all .15s ease}
      .row-copy-btn:hover{background:rgba(88,166,255,0.25);border-color:#58a6ff}
      .row-copy-btn.copied{background:rgba(114,216,136,0.15);border-color:rgba(114,216,136,0.4);color:#72d888}
      .skill-tag{font-size:9.5px;font-weight:800;color:#d2a8ff;background:rgba(163,113,247,0.15);border:1px solid rgba(163,113,247,0.35);border-radius:6px;padding:2px 7px;display:inline-flex;align-items:center;gap:3px;letter-spacing:.02em}
      .effort-tag{font-size:9.5px;font-weight:800;border-radius:6px;padding:2px 7px;display:inline-flex;align-items:center;gap:3px;letter-spacing:.02em}
      .effort-tag.Light,.effort-tag.low{color:#7ee787;background:rgba(46,160,67,0.18);border:1px solid rgba(46,160,67,0.35)}
      .effort-tag.Moderate,.effort-tag.medium{color:#f2cc60;background:rgba(210,153,34,0.18);border:1px solid rgba(210,153,34,0.35)}
      .effort-tag.Project,.effort-tag.high{color:#ff7b72;background:rgba(248,81,73,0.18);border:1px solid rgba(248,81,73,0.35)}
      .ev-modal-footer{display:flex;align-items:center;justify-content:space-between;padding:12px 20px;border-top:1px solid rgba(255,255,255,0.08);background:rgba(0,0,0,0.3);flex-shrink:0}
      .ev-page-info{font-size:11.5px;color:#8b949e;font-weight:600}
      .ev-pagination-controls{display:flex;align-items:center;gap:6px}
      .ev-page-arrow,.ev-page-num{background:rgba(88,166,255,0.1);border:1px solid rgba(88,166,255,0.25);border-radius:6px;color:#58a6ff;min-width:28px;height:28px;padding:0 6px;font-size:12px;font-weight:700;cursor:pointer;display:inline-flex;align-items:center;justify-content:center;transition:all .15s ease}
      .ev-page-arrow:hover:not(:disabled),.ev-page-num:hover:not(.active){background:rgba(88,166,255,0.25);border-color:#58a6ff;color:#fff}
      .ev-page-num.active{background:#0070B9;border-color:#58a6ff;color:#fff;font-weight:800;box-shadow:0 0 8px rgba(0,112,185,0.5)}
      .ev-page-arrow:disabled{opacity:0.35;cursor:not-allowed;border-color:rgba(255,255,255,0.1);color:#8b949e}
      .ev-page-ellipsis{color:#8b949e;font-size:12px;font-weight:700;padding:0 2px}
      @media (max-width:1100px){.headline-grid{grid-template-columns:1fr}.detail-layout{grid-template-columns:1fr}.pie-panel,.drill-panel{min-height:320px}}
    `,
  ],
})
export class Cyq3RCombinedDashboardComponent implements OnInit {
  protected getBadgeTransform(pct: number): string {
    if (pct < 22) {
      return 'translateX(0%)';
    }
    if (pct > 78) {
      return 'translateX(-100%)';
    }
    return 'translateX(-50%)';
  }

  protected getPartialDiagonalBg(color: string): string {
    const c = color || '#38bdf8';
    return `repeating-linear-gradient(-45deg, ${c} 0, ${c} 2.5px, transparent 2.5px, transparent 5.5px)`;
  }
  private readonly pieCenterX = 210;
  private readonly pieCenterY = 210;
  private readonly pieRadius = 126;
  private readonly technologyPalette = [
    "#72d888",
    "#8fdc6f",
    "#a7dd5d",
    "#c3db4f",
    "#d9cf4a",
    "#f0c453",
    "#f4b45c",
    "#faa45c",
    "#ff9658",
    "#ff874f",
  ];

  protected selectedDimension: ThreeRDimension = "resistance";
  protected selectedTechnology = "";

  protected rows: ThreeRTechnologyRow[] = [];
  protected summaryCards: ThreeRSummaryCard[] = [];
  protected backendCyqScore: number | null = null;
  protected backendCyqStatus: string | null = null;
  protected targetScore: number = 93;
  protected budgetNeeded: string = '$120k';

  constructor(private readonly excelData: ExcelWidgetDataService) {}

  async ngOnInit(): Promise<void> {
    const data = await this.excelData.load();
    this.rows = data.rows;
    this.summaryCards = data.summaryCards;
    if (data.cyqScore !== undefined && data.cyqScore !== null) {
      this.backendCyqScore = data.cyqScore;
    }
    if (data.cyqStatus) {
      this.backendCyqStatus = data.cyqStatus;
    }
    if (data.targetScore) {
      this.targetScore = data.targetScore;
    }
    if (data.budgetNeeded) {
      this.budgetNeeded = data.budgetNeeded;
    }
  }

  protected onScopeChanged(scope: { domain: string; tech: string; label: string }): void {
    if (scope.tech && scope.tech !== 'All Technologies') {
      const match = this.rows.find(r => r.technology.toLowerCase().includes(scope.tech.toLowerCase()) || scope.tech.toLowerCase().includes(r.technology.toLowerCase()));
      if (match) {
        this.selectedTechnology = match.technology;
        this.animatePieLayout();
      }
    } else {
      this.selectedTechnology = "";
      this.animatePieLayout();
    }
  }

  protected get geometricMeanCard(): ThreeRSummaryCard {
    if (!this.summaryCards.length) {
      return {
        key: "resistance",
        label: "Geometric mean",
        value: 0,
        coveredOf: 0,
        color: "#14b8a6",
      };
    }
    const values = this.summaryCards.map((card) => card.value / 100);
    const product = values.reduce((acc, value) => acc * value, 1);
    const mean = Math.pow(product, 1 / values.length);
    return {
      key: "resistance",
      label: "Geometric mean",
      value: Math.round(mean * 100),
      coveredOf: Math.round(this.summaryCards.reduce((sum, card) => sum + card.coveredOf, 0) / this.summaryCards.length),
      color: "#14b8a6",
    };
  }

  protected get activeSummaryCard(): ThreeRSummaryCard {
    return this.summaryCards.find((card) => card.key === this.selectedDimension) ?? {
      key: "resistance",
      label: "Resistance",
      value: 0,
      coveredOf: 0,
      color: "#2563eb",
    };
  }

  protected getNiceTechName(techId: string): string {
    if (!techId) return "";
    const mapping: Record<string, string> = {
      AntiMalware: "Anti-Malware",
      IPS: "IPS",
      Microsegmentation: "Microseg",
      NAC: "NAC",
      NGFW: "NGFW",
      RoutersSwitches: "Routers & Switches",
      SDWAN: "SD-WAN",
      SWG: "SWG",
      VPN: "VPN",
      Wireless: "Wireless",
    };
    return mapping[techId] || techId;
  }

  protected get selectedTechnologyRow(): ThreeRTechnologyRow | null {
    return this.rows.find((row) => row.technology === this.selectedTechnology) ?? null;
  }

  protected get displayTechnologyRow(): ThreeRTechnologyRow | null {
    return this.selectedTechnologyRow ?? this.aggregateTechnologyRow;
  }

  protected get aggregateTechnologyRow(): ThreeRTechnologyRow | null {
    if (!this.rows.length) {
      return null;
    }

    const averageBand = (dimension: ThreeRDimension): ScoreBand => ({
      effective: Math.round(this.rows.reduce((sum, row) => sum + row[dimension].effective, 0) / this.rows.length),
      coverage: Math.round(this.rows.reduce((sum, row) => sum + row[dimension].coverage, 0) / this.rows.length),
      color: this.activeSummaryCard.color,
    });

    return {
      technology: 'Aggregate average',
      resistance: averageBand('resistance'),
      resilience: averageBand('resilience'),
      readiness: averageBand('readiness'),
    };
  }

  protected animatedPieSlices: PieSliceModel[] = [];
  private pieAnimationFrameId: number | null = null;
  private pieAnimationStartTime = 0;
  private readonly pieAnimationDurationMs = 480;

  protected get pieSlices(): PieSliceModel[] {
    if (this.animatedPieSlices.length === 0) {
      this.animatedPieSlices = this.computeTargetPieSlices(this.selectedTechnology);
    }
    return this.animatedPieSlices;
  }

  private computeTargetPieSlices(selectedTech: string): PieSliceModel[] {
    const values = this.rows.map((row) => this.activeBand(row).effective);
    const total = values.reduce((sum, value) => sum + value, 0) || 1;
    const techNames = this.rows.map((r) => r.technology);
    const selectedIndex = selectedTech ? techNames.indexOf(selectedTech) : -1;

    let angles: { startAngle: number; endAngle: number; iconSize: number; fontSize: number }[] = [];

    if (selectedIndex !== -1) {
      const selectedAngle = 360 * 0.6; // 60% of 360 = 216 deg
      const remainingAngle = 360 - selectedAngle; // 144 deg
      const unselectedValuesSum = values.reduce((sum, v, idx) => (idx === selectedIndex ? sum : sum + v), 0) || 1;

      let cursor = -90;
      angles = techNames.map((_, idx) => {
        let span = 0;
        let iconSize = 16;
        let fontSize = 6.5;
        if (idx === selectedIndex) {
          span = selectedAngle;
          iconSize = 30;
          fontSize = 11;
        } else {
          span = (values[idx] / unselectedValuesSum) * remainingAngle;
        }
        const start = cursor;
        const end = cursor + span;
        cursor = end;
        return { startAngle: start, endAngle: end, iconSize, fontSize };
      });
    } else {
      let cursor = -90;
      angles = values.map((val) => {
        const span = (val / total) * 360;
        const start = cursor;
        const end = cursor + span;
        cursor = end;
        return { startAngle: start, endAngle: end, iconSize: 24, fontSize: 8.5 };
      });
    }

    return this.rows.map((row, index) => {
      const band = this.activeBand(row);
      const { startAngle, endAngle, iconSize, fontSize } = angles[index];
      const midAngle = (startAngle + endAngle) / 2;
      const labelPoint = this.polarToCartesian(this.pieCenterX, this.pieCenterY, this.pieRadius * 0.68, midAngle);

      return {
        technology: row.technology,
        value: band.effective,
        percentage: total > 0 ? Math.round((band.effective / total) * 100) : 0,
        color: this.technologyPalette[index % this.technologyPalette.length],
        path: this.pieSlicePath(startAngle, endAngle),
        labelX: labelPoint.x,
        labelY: labelPoint.y,
        midAngle,
        startAngle,
        endAngle,
        iconSize,
        fontSize,
      };
    });
  }

  private animatePieLayout(): void {
    const targetSlices = this.computeTargetPieSlices(this.selectedTechnology);
    if (!this.animatedPieSlices.length) {
      this.animatedPieSlices = targetSlices;
      return;
    }

    const fromSlices = [...this.animatedPieSlices];
    this.stopPieAnimation();
    this.pieAnimationStartTime = 0;

    const step = (timestamp: number) => {
      if (!this.pieAnimationStartTime) {
        this.pieAnimationStartTime = timestamp;
      }
      const rawProgress = Math.min(1, (timestamp - this.pieAnimationStartTime) / this.pieAnimationDurationMs);
      const eased = 1 - Math.pow(1 - rawProgress, 3); // Cubic ease out

      this.animatedPieSlices = targetSlices.map((target) => {
        const source = fromSlices.find((s) => s.technology === target.technology) ?? target;
        const curStart = source.startAngle + (target.startAngle - source.startAngle) * eased;
        const curEnd = source.endAngle + (target.endAngle - source.endAngle) * eased;
        const curIcon = source.iconSize + (target.iconSize - source.iconSize) * eased;
        const curFont = source.fontSize + (target.fontSize - source.fontSize) * eased;
        const midAngle = (curStart + curEnd) / 2;
        const labelPoint = this.polarToCartesian(this.pieCenterX, this.pieCenterY, this.pieRadius * 0.68, midAngle);

        return {
          ...target,
          startAngle: curStart,
          endAngle: curEnd,
          iconSize: curIcon,
          fontSize: curFont,
          midAngle,
          path: this.pieSlicePath(curStart, curEnd),
          labelX: labelPoint.x,
          labelY: labelPoint.y,
        };
      });

      if (rawProgress < 1) {
        this.pieAnimationFrameId = window.requestAnimationFrame(step);
      } else {
        this.animatedPieSlices = targetSlices;
        this.pieAnimationFrameId = null;
      }
    };

    this.pieAnimationFrameId = window.requestAnimationFrame(step);
  }

  private stopPieAnimation(): void {
    if (this.pieAnimationFrameId !== null) {
      window.cancelAnimationFrame(this.pieAnimationFrameId);
      this.pieAnimationFrameId = null;
    }
  }

  protected selectDimension(dimension: ThreeRDimension): void {
    this.selectedDimension = dimension;
    this.selectedTechnology = "";
    this.animatePieLayout();
  }

  protected selectTechnology(technology: string): void {
    if (!technology) {
      return;
    }
    if (this.selectedTechnology === technology) {
      this.selectedTechnology = "";
    } else {
      this.selectedTechnology = technology;
    }
    this.animatePieLayout();
  }



  // Audit pending controls count (controls submitted to auditor, pending approval).
  // Hook open for direct integration with audit lifecycle services.
  protected auditPendingCounts: Record<ThreeRDimension, number> = {
    resistance: 80,
    resilience: 50,
    readiness: 60,
  };

  protected get totalControlsCount(): number {
    return 1000; // Total number of controls from all master sheets
  }

  protected get cyqScore(): number {
    if (this.backendCyqScore !== null) return this.backendCyqScore;
    if (!this.summaryCards || !this.summaryCards.length) return 71;
    const values = this.summaryCards.map((card) => Math.max(1, card.value));
    const product = values.reduce((acc, v) => acc * v, 1);
    return Math.round(Math.pow(product, 1 / values.length));
  }

  protected get cyqShieldFillY(): number {
    const totalH = 112; // from y=4 to y=116
    const fillH = totalH * (this.cyqScore / 100);
    return 116 - fillH;
  }

  protected get cyqShieldFillHeight(): number {
    return 112 * (this.cyqScore / 100);
  }

  protected get cyqStatusLabel(): string {
    if (this.backendCyqStatus) return this.backendCyqStatus;
    const s = this.cyqScore;
    if (s >= 80) return "Leading";
    if (s >= 70) return "Strong";
    if (s >= 50) return "Moderate";
    return "Needs Improvement";
  }

  protected readonly techPostureMetrics: Record<string, { riskRemoved: number; partialMitigated: number; unmitigated: number }> = {
    ActiveDirectory: { riskRemoved: 58, partialMitigated: 16, unmitigated: 26 },
    AntiMalware: { riskRemoved: 60, partialMitigated: 16, unmitigated: 24 },
    AppSec: { riskRemoved: 60, partialMitigated: 15, unmitigated: 25 },
    DataSec: { riskRemoved: 58, partialMitigated: 15, unmitigated: 27 },
    EmailSec: { riskRemoved: 57, partialMitigated: 16, unmitigated: 27 },
    EndpointSecurity: { riskRemoved: 65, partialMitigated: 14, unmitigated: 21 },
    IAM: { riskRemoved: 58, partialMitigated: 16, unmitigated: 26 },
    IPS: { riskRemoved: 59, partialMitigated: 15, unmitigated: 26 },
    Microsegmentation: { riskRemoved: 61, partialMitigated: 14, unmitigated: 25 },
    NAC: { riskRemoved: 48, partialMitigated: 19, unmitigated: 33 },
    NGFW: { riskRemoved: 56, partialMitigated: 16, unmitigated: 28 },
    RoutersSwitches: { riskRemoved: 49, partialMitigated: 19, unmitigated: 32 },
    SDWAN: { riskRemoved: 54, partialMitigated: 16, unmitigated: 30 },
    SWG: { riskRemoved: 55, partialMitigated: 18, unmitigated: 27 },
    SecMon: { riskRemoved: 55, partialMitigated: 17, unmitigated: 28 },
    VM: { riskRemoved: 38, partialMitigated: 24, unmitigated: 38 },
    VPN: { riskRemoved: 65, partialMitigated: 13, unmitigated: 22 },
    WAF: { riskRemoved: 61, partialMitigated: 15, unmitigated: 24 },
    Wireless: { riskRemoved: 62, partialMitigated: 14, unmitigated: 24 },
    "Aggregate average": { riskRemoved: 58, partialMitigated: 16, unmitigated: 26 },
    All: { riskRemoved: 58, partialMitigated: 16, unmitigated: 26 },
  };

  protected readonly dimensionPostureMetrics: Record<ThreeRDimension, { riskRemoved: number; partialMitigated: number; unmitigated: number }> = {
    resistance: { riskRemoved: 62, partialMitigated: 15, unmitigated: 23 },
    resilience: { riskRemoved: 58, partialMitigated: 16, unmitigated: 26 },
    readiness: { riskRemoved: 54, partialMitigated: 18, unmitigated: 28 },
  };

  protected getCardMetrics(card: ThreeRSummaryCard): { riskRemoved: number; partialMitigated: number; unmitigated: number } {
    if (card?.key && this.dimensionPostureMetrics[card.key as ThreeRDimension]) {
      return this.dimensionPostureMetrics[card.key as ThreeRDimension];
    }
    const rem = Math.max(20, Math.min(85, Math.round(card?.value || 58)));
    const part = Math.max(10, Math.min(30, Math.round((100 - rem) * 0.38)));
    const unmit = Math.max(5, 100 - rem - part);
    return { riskRemoved: rem, partialMitigated: part, unmitigated: unmit };
  }

  protected getTechPostureMetrics(techRow: ThreeRTechnologyRow): { riskRemoved: number; partialMitigated: number; unmitigated: number } {
    const rawName = (techRow?.technology || "").replace(/[\s&-]+/g, "").toLowerCase();
    for (const [key, metrics] of Object.entries(this.techPostureMetrics)) {
      if (key.replace(/[\s&-]+/g, "").toLowerCase() === rawName) {
        return metrics;
      }
    }
    const band = this.activeBand(techRow);
    const rem = Math.max(20, Math.min(85, Math.round(band.effective || 58)));
    const part = Math.max(10, Math.min(30, Math.round((100 - rem) * 0.38)));
    const unmit = Math.max(5, 100 - rem - part);
    return { riskRemoved: rem, partialMitigated: part, unmitigated: unmit };
  }

  protected getTechRiskRemoved(techRow: ThreeRTechnologyRow): number {
    return this.getTechPostureMetrics(techRow).riskRemoved;
  }

  protected getTechPartialMitigated(techRow: ThreeRTechnologyRow): number {
    return this.getTechPostureMetrics(techRow).partialMitigated;
  }

  protected getTechUnmitigated(techRow: ThreeRTechnologyRow): number {
    return this.getTechPostureMetrics(techRow).unmitigated;
  }

  protected cells(card: ThreeRSummaryCard): ('green' | 'orange' | 'red')[] {
    const metrics = this.getCardMetrics(card);
    const greenCount = metrics.riskRemoved;
    const orangeCount = metrics.partialMitigated;

    return Array.from({ length: 100 }, (_, i) => {
      if (i < greenCount) return 'green';
      if (i < greenCount + orangeCount) return 'orange';
      return 'red';
    });
  }

  protected cellHoverLabel(card: ThreeRSummaryCard, cellState: 'green' | 'orange' | 'red'): string {
    const metrics = this.getCardMetrics(card);
    if (cellState === 'green') {
      return `Risk removed: ${metrics.riskRemoved}%`;
    }
    if (cellState === 'orange') {
      return `Partially mitigated: ${metrics.partialMitigated}%`;
    }
    return `Unmitigated: ${metrics.unmitigated}%`;
  }

  protected getSkillPersona(ctrl: any): string {
    return getSkillPersona(ctrl);
  }

  protected getEffortBand(ctrl: any): string {
    return getEffortBand(ctrl);
  }

  protected getEffortClass(ctrl: any): string {
    const e = getEffortBand(ctrl).toLowerCase();
    if (e.includes('light') || e.includes('low')) return 'Light';
    if (e.includes('project') || e.includes('high')) return 'Project';
    return 'Moderate';
  }

  protected activeExecVoiceModalCategory: string | null = null;
  protected execVoiceSearchQuery = '';

  protected copiedFeedback = false;
  protected copiedRowId: string | null = null;

  protected execModalPage = 1;
  protected readonly execModalPageSize = 10;

  protected get totalExecPages(): number {
    return Math.ceil(this.getModalControls().length / this.execModalPageSize) || 1;
  }

  protected getPaginatedModalControls(): ExcelControlVoice[] {
    const controls = this.getModalControls();
    const start = (this.execModalPage - 1) * this.execModalPageSize;
    return controls.slice(start, start + this.execModalPageSize);
  }

  protected prevExecPage(): void {
    if (this.execModalPage > 1) {
      this.execModalPage--;
    }
  }

  protected nextExecPage(): void {
    if (this.execModalPage < this.totalExecPages) {
      this.execModalPage++;
    }
  }

  protected goToExecPage(p: number | string): void {
    if (typeof p === 'number' && p >= 1 && p <= this.totalExecPages) {
      this.execModalPage = p;
    }
  }

  protected get execPageNumbers(): (number | string)[] {
    const total = this.totalExecPages;
    const current = this.execModalPage;
    if (total <= 7) {
      const pages: number[] = [];
      for (let i = 1; i <= total; i++) pages.push(i);
      return pages;
    }
    if (current <= 4) {
      return [1, 2, 3, 4, 5, '...', total];
    }
    if (current >= total - 3) {
      return [1, '...', total - 4, total - 3, total - 2, total - 1, total];
    }
    return [1, '...', current - 1, current, current + 1, '...', total];
  }

  protected get execPageStartItem(): number {
    const total = this.getModalControls().length;
    if (total === 0) return 0;
    return (this.execModalPage - 1) * this.execModalPageSize + 1;
  }

  protected get execPageEndItem(): number {
    const total = this.getModalControls().length;
    return Math.min(this.execModalPage * this.execModalPageSize, total);
  }

  protected copyRowControlToClipboard(ctrl: ExcelControlVoice): void {
    const textToCopy = `${ctrl.controlId} (${ctrl.tech}): ${ctrl.sentence}`;
    navigator.clipboard.writeText(textToCopy).then(() => {
      this.copiedRowId = ctrl.controlId;
      setTimeout(() => {
        if (this.copiedRowId === ctrl.controlId) {
          this.copiedRowId = null;
        }
      }, 2000);
    });
  }

  protected copyModalGapsToClipboard(): void {
    const controls = this.getModalControls();
    if (!controls.length) return;

    const formattedText = controls.map((c, idx) => {
      return `[${idx + 1}] ${c.controlId} (${c.tech})\nCategory: ${c.category || 'General'}\nExecutive Voice: ${c.sentence}\n`;
    }).join('\n' + '='.repeat(40) + '\n\n');

    const headerText = `=== CYQ EXECUTIVE VOICE DATABASE (${this.activeExecVoiceModalCategory || 'Selected'} Category) ===\nTotal Controls: ${controls.length}\n\n`;

    navigator.clipboard.writeText(headerText + formattedText).then(() => {
      this.copiedFeedback = true;
      setTimeout(() => {
        this.copiedFeedback = false;
      }, 2000);
    });
  }

  protected openExecVoiceModal(category: string, event?: Event): void {
    if (event) {
      event.preventDefault();
      event.stopPropagation();
    }
    this.activeExecVoiceModalCategory = category;
    this.execVoiceSearchQuery = '';
    this.execModalPage = 1;
  }

  protected closeExecVoiceModal(event?: Event): void {
    if (event) {
      event.preventDefault();
      event.stopPropagation();
    }
    this.activeExecVoiceModalCategory = null;
    this.execVoiceSearchQuery = '';
    this.execModalPage = 1;
  }

  protected onSearchInput(event: Event): void {
    const target = event.target as HTMLInputElement;
    this.execVoiceSearchQuery = target ? target.value : '';
    this.execModalPage = 1;
  }

  protected getModalControls(): ExcelControlVoice[] {
    if (!this.activeExecVoiceModalCategory) return [];
    const cat = this.activeExecVoiceModalCategory;

    let list: ExcelControlVoice[] = [];
    for (const [key, val] of Object.entries(EXCEL_EXEC_VOICES_BY_CATEGORY)) {
      if (key.toLowerCase().includes(cat.toLowerCase()) || cat.toLowerCase().includes(key.toLowerCase())) {
        list.push(...val);
      } else {
        const matchingTechs = val.filter(v => v.tech.toLowerCase().includes(cat.toLowerCase()) || cat.toLowerCase().includes(v.tech.toLowerCase()));
        if (matchingTechs.length) {
          list.push(...matchingTechs);
        }
      }
    }

    if (!list.length) {
      list = Object.values(EXCEL_EXEC_VOICES_BY_CATEGORY).flat();
    }

    if (this.execVoiceSearchQuery.trim()) {
      const q = this.execVoiceSearchQuery.toLowerCase();
      return list.filter(item => 
        item.controlId.toLowerCase().includes(q) || 
        item.sentence.toLowerCase().includes(q) ||
        item.tech.toLowerCase().includes(q)
      );
    }

    return list;
  }


  protected filledCount(value: number): number {
    return Math.max(0, Math.min(100, value));
  }

  protected coverageHoverLabel(card: ThreeRSummaryCard): string {
    return `${card.label} score: ${card.value}%`;
  }

  protected activeBand(row: ThreeRTechnologyRow): ScoreBand {
    return row[this.selectedDimension];
  }

  protected pieLabelLines(label: string): string[] {
    if (label.length <= 12) {
      return [label];
    }

    const words = label.split(" ");
    if (words.length > 1) {
      const midpoint = Math.ceil(words.length / 2);
      return [words.slice(0, midpoint).join(" "), words.slice(midpoint).join(" ")];
    }

    return [`${label.slice(0, 10)}-`, label.slice(10)];
  }

  protected getSvgIconDataUri(tech: string): string {
    return getTechIconDataUri(tech);
  }

  protected pieLabelFontSize(slice: PieSliceModel): number {
    const longestLine = Math.max(...this.pieLabelLines(slice.technology).map((line) => line.length));
    if (slice.percentage <= 6) return 6.1;
    if (longestLine <= 7) return 10;
    if (longestLine <= 10) return 8;
    return 6.4;
  }

  protected pieLabelRotation(slice: PieSliceModel): number {
    return slice.midAngle > 90 && slice.midAngle < 270 ? slice.midAngle - 180 : slice.midAngle;
  }

  protected pieLabelLineY(slice: PieSliceModel, index: number): number {
    const lines = this.pieLabelLines(slice.technology);
    if (lines.length === 1) {
      return slice.labelY;
    }
    const gap = this.pieLabelFontSize(slice) * 0.82;
    return slice.labelY + (index === 0 ? -gap / 2 : gap / 2);
  }

  protected pieSliceTransform(slice: PieSliceModel): string | null {
    if (this.selectedTechnology !== slice.technology) {
      return null;
    }

    const radians = ((slice.midAngle - 90) * Math.PI) / 180;
    const distance = 10;
    const dx = Math.cos(radians) * distance;
    const dy = Math.sin(radians) * distance;
    return `translate(${dx.toFixed(1)} ${dy.toFixed(1)})`;
  }

  private pieSlicePath(startAngle: number, endAngle: number): string {
    const start = this.polarToCartesian(this.pieCenterX, this.pieCenterY, this.pieRadius, startAngle);
    const end = this.polarToCartesian(this.pieCenterX, this.pieCenterY, this.pieRadius, endAngle);
    const largeArc = endAngle - startAngle > 180 ? 1 : 0;

    return [
      `M ${this.pieCenterX} ${this.pieCenterY}`,
      `L ${start.x.toFixed(1)} ${start.y.toFixed(1)}`,
      `A ${this.pieRadius} ${this.pieRadius} 0 ${largeArc} 1 ${end.x.toFixed(1)} ${end.y.toFixed(1)}`,
      "Z",
    ].join(" ");
  }

  private polarToCartesian(cx: number, cy: number, radius: number, angle: number) {
    const radians = ((angle - 90) * Math.PI) / 180;
    return {
      x: cx + radius * Math.cos(radians),
      y: cy + radius * Math.sin(radians),
    };
  }

}
