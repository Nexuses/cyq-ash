import { CommonModule } from '@angular/common';
import { Component, Input } from '@angular/core';
import { EXCEL_EXEC_VOICES_BY_CATEGORY, ExcelControlVoice, getSkillPersona, getEffortBand } from '../../services/excel-exec-voice-database';

export interface GapItem {
  controlId?: string;
  heading: string;
  sentence: string;
  cut: string;
  age: 'Chronic' | 'Recurring' | 'Fresh';
  expanded?: boolean;
}

export interface ControlExecutiveVoiceItem {
  controlId: string;
  sentence: string;
  cut: string;
  age: 'Chronic' | 'Recurring' | 'Fresh';
}

export interface GroupedGapCategory {
  heading: string;
  count: number;
  maxCut: string;
  age: 'Chronic' | 'Recurring' | 'Fresh';
  items: ControlExecutiveVoiceItem[];
  expanded?: boolean;
}

export interface ImpactBubble {
  id: number;
  gaps: number;
  impact: 1 | 2 | 3;      // 1=Low, 2=Medium, 3=High (Y-axis)
  likelihood: 1 | 2 | 3;  // 1=Low, 2=Medium, 3=High (X-axis)
  riskWeight: number;
  meaning: string;
  chronic: number;
  recurring: number;
  fresh: number;
  gapItems: GapItem[];
  engines: Array<{ name: string; count: number }>;
  threats: string[];
  effort: number;
  opex: number;
  capex: number;
}

const GAP_LAYOUT_ICON = `<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="#ffffff" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" style="display:block;position:relative;z-index:10;opacity:1;visibility:visible;"><rect x="3" y="4" width="18" height="16" rx="3.5" stroke="#ffffff" stroke-width="2.2" fill="none"/><line x1="3" y1="11.5" x2="21" y2="11.5" stroke="#ffffff" stroke-width="2.2"/><line x1="9" y1="4" x2="9" y2="11.5" stroke="#ffffff" stroke-width="2.2"/><line x1="15" y1="11.5" x2="15" y2="20" stroke="#ffffff" stroke-width="2.2"/></svg>`;
const FW_ICON = `<svg viewBox="0 0 16 16" width="14" height="14" fill="none" stroke="#8b949e" stroke-width="1.25" stroke-linecap="round" stroke-linejoin="round"><rect x="2" y="3.5" width="12" height="9" rx="1"/><path d="M2 7h12M6 3.5v3.5M10 7v5.5"/></svg>`;

import { CyqScopeDropdownComponent } from './cyq-scope-dropdown.component';

@Component({
  selector: 'app-impact-likelihood-widget',
  standalone: true,
  imports: [CommonModule, CyqScopeDropdownComponent],
  template: `
    <section class="matrix-shell">
      <div class="matrix-top-bar" style="display: flex; justify-content: flex-end; margin-bottom: 12px;">
        <app-cyq-scope-dropdown (scopeChanged)="onScopeChanged($event)"></app-cyq-scope-dropdown>
      </div>
      <div class="matrix-board no-detail">
        <div class="graph-col">
          <div class="axis axis-y">Impact →</div>

          <div class="grid">
            <span class="label-act-now">act now</span>
            <span class="label-watch">watch</span>
            <div class="grid-line line-h1"></div>
            <div class="grid-line line-h2"></div>
            <div class="grid-line line-v1"></div>
            <div class="grid-line line-v2"></div>

            <button
              type="button"
              class="bubble"
              *ngFor="let b of bubbles"
              [class.active]="selectedBubble?.id === b.id"
              [style.left.%]="xPercent(b.likelihood)"
              [style.bottom.%]="yPercent(b.impact)"
              [style.width.px]="getBubbleSize(b.gaps)"
              [style.height.px]="getBubbleSize(b.gaps)"
              [style.background]="getRiskColor(b)"
              (click)="selectBubble(b)"
              [title]="b.gaps + ' open gaps (' + getRiskLevel(b.impact, b.likelihood) + ' risk)'"
            >
              <span>{{ b.gaps }}</span>
            </button>
          </div>

          <div class="axis axis-x">Likelihood →</div>

          <div class="matrix-legend-container">
            <div class="matrix-legend-row1">
              <div class="legend-col">
                <span class="legend-title watch-title">Watch (bottom‑left)</span> — low impact and low likelihood: unlikely, and limited harm if it happens — keep an eye on it rather than act.
              </div>
              <div class="legend-col">
                <span class="legend-title act-title">Act now (top‑right)</span> — high impact and high likelihood: most likely to be exploited and most damaging if it is — close these first.
              </div>
            </div>

            <div class="matrix-legend-row2">
              <span class="legend-title bubble-title">Bubble size</span> = how much open risk sits in that cell — the more, and the heavier, the gaps, the bigger the bubble.
            </div>
          </div>
        </div>

        
      </div>
    </section>

        <div class="ev-modal-backdrop" *ngIf="selectedBubble as b" (click)="selectBubble(b)">
      <div class="ev-modal-window bubble-detail-modal" (click)="$event.stopPropagation()">
        <div class="ev-modal-header">
          <div class="ev-modal-title-box">
            <span class="ev-modal-badge">{{ getRiskTitle(b) }}</span>
            <h3 class="ev-modal-cat-name">{{ getRiskLevel(b.impact, b.likelihood) }} Risk Zone</h3>
            <span class="ev-modal-count">{{ b.gaps }} open gaps</span>
          </div>
          <div class="ev-modal-actions">
            <span class="shband" [style.background]="getRiskTint(b)" [style.color]="getRiskColor(b)" [style.borderColor]="getRiskBorder(b)" style="margin-left: auto; border: 1.5px solid; font-weight: 800; font-size: 11px; padding: 3px 10px; border-radius: 20px;">
              {{ getImpactLabel(b.impact) }} × {{ getImpactLabel(b.likelihood) }}
            </span>
            <button type="button" class="ev-modal-close-btn" (click)="selectBubble(b)">✕</button>
          </div>
        </div>
        <div class="ev-modal-body">
          <div class="qb qb1">
            <div class="cellpos" [style.background]="getRiskTint(b)" [style.borderColor]="getRiskBorder(b)">
              <div class="cellrb" [style.color]="getRiskColor(b)">{{ getRiskLevel(b.impact, b.likelihood) }}</div>
              <div class="cellil">{{ getImpactLabel(b.impact) }} impact × {{ getImpactLabel(b.likelihood) }} likelihood</div>
            </div>
            <div class="qgap">
              <div class="qgt"><b [style.color]="getRiskColor(b)">{{ b.gaps }}</b> open gaps</div>
              <div class="qgt2">{{ getRiskWeightPercent(b) }}% of total risk-weight sits in this zone</div>
            </div>
          </div>

          <div class="qb">
            <div class="qbh">HOW LONG IT HAS BEEN OPEN</div>
            <div class="perschips">
              <span class="pchip pc-fr">Fresh <b>{{ b.fresh }}</b></span>
              <span class="pchip pc-rec">Recurring <b>{{ b.recurring }}</b></span>
              <span class="pchip pc-chr">Chronic <b>{{ b.chronic }}</b></span>
            </div>
          </div>

          <div class="qb">
            <div class="qbh">EFFORT &amp; COST TO CLOSE <span *ngIf="selectedGapCategory" style="color:#58a6ff; font-size:9.5px; text-transform:none; font-weight:700;">({{ selectedGapCategory }})</span></div>
            <div class="qcgrid">
              <div class="qcst">
                <div class="qcl">EFFORT</div>
                <div class="qcv">{{ getDisplayEffort(b) }} md</div>
              </div>
              <div class="qcst">
                <div class="qcl">OPEX</div>
                <div class="qcv" style="color:#58a6ff">\${{ getDisplayOpex(b) }}k</div>
              </div>
              <div class="qcst">
                <div class="qcl">CAPEX</div>
                <div class="qcv" [style.color]="getRiskColor(b)">\${{ getDisplayCapex(b) }}k</div>
              </div>
            </div>
          </div>

          <div class="qb">
            <div class="qbh">ENGINES CONTRIBUTING TO THIS RISK</div>
            <div class="perschips engwrap">
              <span class="engchip" *ngFor="let e of getVisibleEngines(b)">
                <span [innerHTML]="FW_ICON"></span>
                {{ e.name }} <b>{{ e.count }}</b>
              </span>
              <span class="engchip morechip" *ngIf="b.engines.length > 5" (click)="showAllEngines = !showAllEngines" [title]="showAllEngines ? 'Show top 5 engines' : 'Show all engines'">
                <b>{{ showAllEngines ? '-' : '+' + (b.engines.length - 5) }}</b>
              </span>
            </div>
          </div>

          <div class="qb">
            <div class="qbh">OPEN GAPS — RISK CUT IF CLOSED</div>
            <div class="qgap2-block">
              <div
                class="qgap2"
                *ngFor="let group of getGroupedGaps(b)"
                [class.row-raised]="selectedGapCategory === group.heading"
                (click)="onGapRowClick(group.heading, $event)"
              >
                <span class="gap-count-box">{{ group.count }}</span>
                <div class="qgapt">
                  <div class="gap-title-row">
                    <b>{{ group.heading }}</b>
                    <button
                      *ngIf="userRole === 'ciso'"
                      type="button"
                      class="redirect-btn"
                      (click)="openExecVoiceModal(group.heading, $event)"
                      title="Open Executive Voice Database for {{ group.heading }}"
                    >
                      <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="#58a6ff" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                        <path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/>
                        <polyline points="15 3 21 3 21 9"/>
                        <line x1="10" y1="14" x2="21" y2="3"/>
                      </svg>
                    </button>
                    <span class="cutchip">cuts {{ group.maxCut }} risk</span>
                    <span class="agechip Fresh">Fresh</span>
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div class="shlink">Open in Remediation dashboard →</div>
        </div>
      </div>
    </div>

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
              <span>{{ copiedFeedback ? '✓ Copied All!' : 'Copy Gaps' }}</span>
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

        <!-- High Z-Index Screen Overlay Modal for Executive Voice -->
    

        <div class="ev-modal-body">
          <div class="ev-modal-card" *ngFor="let ctrl of getPaginatedModalControls()">
            <div class="ev-card-meta">
              <span class="ev-ctrl-code">{{ ctrl.controlId }}</span>
              <span class="ev-tech-tag">{{ ctrl.tech }}</span>
              <span class="ev-cat-tag" *ngIf="ctrl.category">{{ ctrl.category }}</span>
              <span class="cutchip">cuts 1.3% risk</span>
              <span class="agechip Fresh">Fresh</span>
              <button type="button" class="row-copy-btn" [class.copied]="copiedRowId === ctrl.controlId" (click)="copyRowControlToClipboard(ctrl)" title="Copy this control text">
                <svg *ngIf="copiedRowId !== ctrl.controlId" viewBox="0 0 24 24" width="12" height="12" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                  <rect x="9" y="9" width="13" height="13" rx="2" ry="2"/>
                  <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/>
                </svg>
                <svg *ngIf="copiedRowId === ctrl.controlId" viewBox="0 0 24 24" width="12" height="12" fill="none" stroke="#72d888" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
                  <polyline points="20 6 9 17 4 12"/>
                </svg>
                <span>{{ copiedRowId === ctrl.controlId ? '✓' : '' }}</span>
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
  `,
  styles: [`
    :host{display:block;font-family:"Manrope","Segoe UI",sans-serif}
    .matrix-shell{padding:0;background:transparent}
    .matrix-board{display:grid;grid-template-columns:minmax(360px,1.05fr) minmax(340px,0.95fr);gap:24px;align-items:start;transition:all .2s ease}
    .matrix-board.no-detail{grid-template-columns:1fr;max-width:760px;margin:0 auto}
    .graph-col{position:relative;padding-left:32px;padding-bottom:28px}
    .grid{position:relative;min-height:540px;padding:26px 18px 18px 48px;border-radius:22px;background:linear-gradient(45deg,#78c44b 0%,#f5d74f 35%,#ff9a3c 70%,#d43d32 100%);border:1px solid rgba(255,255,255,.08);overflow:hidden}
    .grid-line{position:absolute;background:rgba(255,255,255,0.25);pointer-events:none}
    .line-h1{left:0;right:0;top:33.333%;height:1px}
    .line-h2{left:0;right:0;top:66.666%;height:1px}
    .line-v1{top:0;bottom:0;left:33.333%;width:1px}
    .line-v2{top:0;bottom:0;left:66.666%;width:1px}

    .axis{color:#dbe8f7;font-size:13px;font-weight:800;letter-spacing:0.04em;text-transform:uppercase}
    .axis-x{margin-top:10px;text-align:center;width:100%}
    .label-act-now {
      position: absolute;
      top: 12px;
      right: 18px;
      color: #ffffff !important;
      font-weight: 800;
      font-size: 13px;
      text-transform: lowercase;
      pointer-events: none;
      z-index: 4;
      letter-spacing: 0.02em;
    }
    .label-watch {
      position: absolute;
      bottom: 12px;
      left: 54px;
      color: #1f2a37 !important;
      font-weight: 800;
      font-size: 13px;
      text-transform: lowercase;
      pointer-events: none;
      z-index: 4;
      letter-spacing: 0.02em;
    }
    .matrix-legend-container {
      margin-top: 18px;
      display: flex;
      flex-direction: column;
      gap: 10px;
    }
    .matrix-legend-row1 {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 12px;
    }
    .legend-col {
      background: rgba(255, 255, 255, 0.03);
      border: 1px solid rgba(255, 255, 255, 0.08);
      border-radius: 12px;
      padding: 10px 14px;
      font-size: 11.5px;
      color: #8b949e;
      line-height: 1.45;
    }
    .matrix-legend-row2 {
      background: rgba(255, 255, 255, 0.03);
      border: 1px solid rgba(255, 255, 255, 0.08);
      border-radius: 12px;
      padding: 10px 14px;
      font-size: 11.5px;
      color: #8b949e;
      line-height: 1.45;
    }
    .legend-title {
      font-weight: 800;
      color: #f0f6fc;
    }
    .watch-title {
      color: #79c0ff;
    }
    .act-title {
      color: #ff7b72;
    }
    .bubble-title {
      color: #d29922;
    }
    .axis-y{position:absolute;left:4px;top:50%;transform:rotate(-90deg) translateX(-50%);transform-origin:left center;white-space:nowrap}
    
    .bubble{position:absolute;transform:translate(-50%,50%);border:2.5px solid rgba(255,255,255,0.92);border-radius:50% !important;aspect-ratio:1/1 !important;padding:0 !important;margin:0 !important;box-sizing:border-box !important;color:#fff;font-size:11px;font-weight:800;box-shadow:0 8px 20px rgba(0,0,0,0.35);cursor:pointer;display:flex;align-items:center;justify-content:center;text-align:center;line-height:1;transition:all .18s ease-in-out;z-index:5}
    .bubble:hover{transform:translate(-50%,50%) scale(1.12);z-index:5;box-shadow:0 12px 28px rgba(0,0,0,0.5)}
    .bubble.active{outline:3.5px solid #ffffff;outline-offset:2px;z-index:5;box-shadow:0 12px 28px rgba(0,0,0,0.6)}

    .detail{padding:0;color:#c9d1d9;border-radius:24px;background:#050505;border:1px solid rgba(255,255,255,.08);max-height:600px;overflow-y:auto;box-shadow:inset 0 0 0 1px rgba(255,255,255,.04),0 16px 42px rgba(0,0,0,.35)}
    .detail::-webkit-scrollbar{width:5px}
    .detail::-webkit-scrollbar-track{background:rgba(255,255,255,.02)}
    .detail::-webkit-scrollbar-thumb{background:rgba(255,255,255,.15);border-radius:3px}
    .sheethd{position:sticky;top:0;background:#050505;border-bottom:1px solid rgba(255,255,255,.08);padding:12px 16px;font-size:16px;font-weight:800;color:#f0f6fc;display:flex;align-items:center;z-index:10}
    .qhdico{display:inline-flex;margin-right:8px}
    .sheet-title-text{font-size:15px;font-weight:800;color:#f0f6fc}
    .shband{font-weight:800;font-size:11px;padding:3px 10px;border-radius:20px;margin-left:auto;border:1px solid}
    .sheetbody{background:#050505;border-radius:0 0 24px 24px;padding:14px 16px;color:#c9d1d9}
    .qb{margin-bottom:14px}
    .qb1{display:flex;align-items:center;gap:14px;background:rgba(255,255,255,0.02);border:1px solid rgba(255,255,255,0.06);border-radius:16px;padding:10px 14px}
    .cellpos{border-radius:12px;padding:8px 12px;text-align:center;min-width:100px;border:1px solid}
    .cellrb{font-size:18px;font-weight:800}
    .cellil{color:#8b949e;font-size:9.5px;font-weight:700;margin-top:2px}
    .qgap{flex:1}
    .qgt{font-size:12px;color:#c9d1d9;font-weight:600}
    .qgt b{font-size:24px;font-weight:800;margin-right:4px}
    .qgt2{font-size:11px;color:#8b949e;margin-top:2px}
    .qbh{font-size:10px;font-weight:800;text-transform:uppercase;letter-spacing:.05em;color:#8b949e;margin-top:14px;margin-bottom:8px}
    .perschips{display:flex;flex-wrap:wrap;gap:8px}
    .pchip{font-size:11px;font-weight:700;border-radius:8px;padding:4px 10px}
    .pc-chr{background:rgba(192,57,43,0.2);border:1px solid rgba(192,57,43,0.4);color:#ff7b72}
    .pc-rec{background:rgba(211,84,0,0.2);border:1px solid rgba(211,84,0,0.4);color:#ffa657}
    .pc-fr{background:rgba(243,156,18,0.2);border:1px solid rgba(243,156,18,0.4);color:#d29922}
    .pchip b{font-weight:800;font-size:13px;margin-left:4px}
    .qgap2{position:relative;display:flex;gap:10px;align-items:flex-start;margin-bottom:12px;max-width:100%}
    .gap-count-box{flex:0 0 auto;width:24px;height:24px;border-radius:6px;background:rgba(88,166,255,0.18);border:1px solid rgba(88,166,255,0.35);color:#58a6ff;font-size:12px;font-weight:800;display:flex;align-items:center;justify-content:center;margin-top:2px}
    .qgapt{font-size:11px;color:#c9d1d9;line-height:1.4;flex:1;min-width:0;display:block;position:relative}
    .gap-title-row{display:flex;align-items:center;flex-wrap:wrap;gap:6px;cursor:pointer;user-select:none}
    .gap-title-row b{color:#f0f6fc;font-weight:800}
    
    .redirect-btn{background:transparent;border:none;padding:2px 4px;margin:0;cursor:pointer;display:inline-flex;align-items:center;color:#58a6ff;border-radius:4px;transition:all .15s ease}
    .redirect-btn:hover,.redirect-btn.active{color:#79c0ff;background:rgba(88,166,255,0.2);transform:scale(1.25)}

    .ev-modal-backdrop{position:fixed !important;top:0 !important;left:0 !important;right:0 !important;bottom:0 !important;width:100vw !important;height:100vh !important;z-index:2147483647 !important;background:rgba(0,0,0,0.85) !important;backdrop-filter:blur(10px) !important;-webkit-backdrop-filter:blur(10px) !important;display:flex !important;align-items:center !important;justify-content:center !important;padding:20px !important;box-sizing:border-box !important;animation:fadeIn .2s ease}
    @keyframes fadeIn{from{opacity:0}to{opacity:1}}
    
    .ev-modal-window{width:100%;max-width:720px;max-height:85vh;border-radius:20px;background:#080d14;border:1.5px solid #58a6ff;box-shadow:0 24px 64px rgba(0,0,0,0.95),0 0 30px rgba(88,166,255,0.25);display:flex;flex-direction:column;overflow:hidden;animation:scaleUp .22s cubic-bezier(0.16,1,0.3,1)}
    .ev-modal-window.bubble-detail-modal{max-width:540px !important;box-shadow:0 24px 64px rgba(0,0,0,0.95) !important;border:1.5px solid rgba(88,166,255,0.4) !important}
    .qgap2{transition:all .18s ease;border:1px solid transparent;border-radius:8px;padding:4px 6px;cursor:pointer}
    .qgap2:hover{background:rgba(255,255,255,0.04)}
    .qgap2.row-raised{transform:translateY(-4px) scale(1.01);background:rgba(88,166,255,0.2) !important;border:1.5px solid #58a6ff !important;box-shadow:0 8px 22px rgba(0,0,0,0.6)}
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
    .ev-cat-tag{font-size:10px;font-weight:800;color:#7ee787;background:rgba(46,160,67,0.15);border:1px solid rgba(46,160,67,0.3);border-radius:6px;padding:2px 8px}
    .ev-tech-tag{font-size:10px;font-weight:800;color:#a5d6ff;background:rgba(56,139,253,0.15);border:1px solid rgba(56,139,253,0.3);border-radius:6px;padding:2px 8px}
    .ev-card-text{font-size:12px;color:#dbe8f7;line-height:1.5}
    .ev-prefix{color:#58a6ff;font-weight:800;margin-right:3px}
    .ev-modal-empty{padding:24px;text-align:center;color:#8b949e;font-size:13px}

    .cutchip{font-size:8.5px;font-weight:800;color:#58a6ff;background:rgba(41,128,185,0.2);border:1px solid rgba(41,128,185,0.4);border-radius:4px;padding:1px 6px;margin-left:auto}
    .agechip{font-size:8px;font-weight:800;border-radius:4px;padding:1px 6px}
    .agechip.Chronic{color:#ff7b72;background:rgba(192,57,43,0.2)}
    .agechip.Recurring{color:#ffa657;background:rgba(211,84,0,0.2)}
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
    .viewall{display:inline-flex;align-items:center;gap:6px;font-size:11px;font-weight:800;color:#58a6ff;cursor:pointer;margin-top:6px}
    .engwrap{gap:7px}
    .engchip{display:inline-flex;align-items:center;gap:5px;font-size:11px;font-weight:700;color:#c9d1d9;background:rgba(255,255,255,0.04);border:1px solid rgba(255,255,255,0.08);border-radius:8px;padding:4px 10px}
    .engchip b{color:#58a6ff;font-weight:800;margin-left:3px}
    .engchip.morechip{cursor:pointer;background:rgba(88,166,255,0.15);border-color:rgba(88,166,255,0.35);color:#58a6ff;transition:all .15s ease}
    .engchip.morechip:hover{background:rgba(88,166,255,0.28);border-color:rgba(88,166,255,0.5)}
    .qcgrid{display:flex;gap:10px}
    .qcst{flex:1;background:rgba(255,255,255,0.03);border:1px solid rgba(255,255,255,0.08);border-radius:12px;padding:9px;text-align:center}
    .qcl{font-size:9px;font-weight:800;text-transform:uppercase;color:#8b949e}
    .qcv{font-size:15px;font-weight:800;color:#f0f6fc;margin-top:2px}
    .qgap2-block{display:flex;flex-direction:column;gap:4px;width:100%;margin-bottom:6px}
    .inline-exec-popup{
      margin: 2px 0 8px 0;
      background: #080d14;
      border: 1.5px solid #58a6ff;
      border-radius: 14px;
      padding: 12px;
      box-shadow: 0 8px 24px rgba(0,0,0,0.6), 0 0 16px rgba(88,166,255,0.2);
      animation: fadeIn .2s ease;
      display: flex;
      flex-direction: column;
      gap: 8px;
      max-height: 340px;
      overflow-y: auto;
    }
    .inline-exec-popup::-webkit-scrollbar{width:5px}
    .inline-exec-popup::-webkit-scrollbar-thumb{background:rgba(88,166,255,0.35);border-radius:3px}
    .inline-popup-header{display:flex;justify-content:space-between;align-items:center;padding-bottom:6px;border-bottom:1px solid rgba(88,166,255,0.25)}
    .inline-popup-title{font-size:10.5px;font-weight:800;color:#58a6ff;text-transform:uppercase;letter-spacing:0.04em}
    .inline-popup-actions{display:flex;align-items:center;gap:6px}
    .inline-modal-link{background:rgba(88,166,255,0.15);border:1px solid rgba(88,166,255,0.35);color:#58a6ff;border-radius:6px;padding:2px 7px;font-size:10px;font-weight:800;cursor:pointer;transition:all .15s ease}
    .inline-modal-link:hover{background:rgba(88,166,255,0.3);color:#ffffff}
    .inline-close-btn{background:transparent;border:none;color:#8b949e;font-size:12px;font-weight:800;cursor:pointer;padding:2px 5px}
    .inline-close-btn:hover{color:#ff7b72}
    .inline-popup-body{display:flex;flex-direction:column;gap:8px}
    .inline-ctrl-card{background:rgba(255,255,255,0.03);border:1px solid rgba(255,255,255,0.08);border-radius:10px;padding:9px;display:flex;flex-direction:column;gap:6px}
    .inline-ctrl-meta{display:flex;align-items:center;gap:6px;flex-wrap:wrap}
    .inline-ctrl-text{font-size:11.5px;color:#dbe8f7;line-height:1.45}
    .shlink{margin-top:12px;font-size:12px;font-weight:800;color:#58a6ff;background:rgba(31,78,120,0.25);border:1px solid rgba(31,78,120,0.4);border-radius:12px;padding:11px 12px;text-align:center;cursor:pointer}
    @media (max-width:980px){.matrix-board{grid-template-columns:1fr}.grid{min-height:520px}.axis-x{margin-left:44px}.label-act-now {
      position: absolute;
      top: 12px;
      right: 18px;
      color: #ffffff !important;
      font-weight: 800;
      font-size: 13px;
      text-transform: lowercase;
      pointer-events: none;
      z-index: 4;
      letter-spacing: 0.02em;
    }
    .label-watch {
      position: absolute;
      bottom: 12px;
      left: 54px;
      color: #1f2a37 !important;
      font-weight: 800;
      font-size: 13px;
      text-transform: lowercase;
      pointer-events: none;
      z-index: 4;
      letter-spacing: 0.02em;
    }
    .matrix-legend-container {
      margin-top: 18px;
      display: flex;
      flex-direction: column;
      gap: 10px;
    }
    .matrix-legend-row1 {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 12px;
    }
    .legend-col {
      background: rgba(255, 255, 255, 0.03);
      border: 1px solid rgba(255, 255, 255, 0.08);
      border-radius: 12px;
      padding: 10px 14px;
      font-size: 11.5px;
      color: #8b949e;
      line-height: 1.45;
    }
    .matrix-legend-row2 {
      background: rgba(255, 255, 255, 0.03);
      border: 1px solid rgba(255, 255, 255, 0.08);
      border-radius: 12px;
      padding: 10px 14px;
      font-size: 11.5px;
      color: #8b949e;
      line-height: 1.45;
    }
    .legend-title {
      font-weight: 800;
      color: #f0f6fc;
    }
    .watch-title {
      color: #79c0ff;
    }
    .act-title {
      color: #ff7b72;
    }
    .bubble-title {
      color: #d29922;
    }
    .axis-y{position:static;transform:none;margin:0 0 12px}}
  `]
})
export class ImpactLikelihoodWidgetComponent {
  protected readonly GAP_LAYOUT_ICON = GAP_LAYOUT_ICON;
  protected readonly FW_ICON = FW_ICON;

  protected selectedDomain = '';
  protected selectedTech = '';

  protected onScopeChanged(scope: { domain: string; tech: string; label: string }): void {
    this.selectedDomain = scope.domain;
    this.selectedTech = scope.tech;
  }

  protected bubbles: ImpactBubble[] = [
  {
    "id": 1,
    "gaps": 80,
    "impact": 2,
    "likelihood": 3,
    "riskWeight": 5760,
    "meaning": "Likely to be hit, but the damage is contained \u2014 close opportunistically.",
    "chronic": 0,
    "recurring": 0,
    "fresh": 80,
    "gapItems": [
      {
        "controlId": "CyQ-NGFW-ARCH-02",
        "heading": "B1 Segmentation & zoning",
        "sentence": "A High business risk. A flat or poorly-isolated network lets an attacker who lands on one host move freely to critical systems (ATT&CK T1021). This has been exploited in the real world \u2014 In the Target breach, attackers crossed a flat network from a vendor link straight into payment systems. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
        "cut": "1.0%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-NGFW-POL-02",
        "heading": "A2 Rule-base edit",
        "sentence": "A High business risk. A flat or poorly-isolated network lets an attacker who lands on one host move freely to critical systems (ATT&CK T1021). This has been exploited in the real world \u2014 In the Target breach, attackers crossed a flat network from a vendor link straight into payment systems. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
        "cut": "1.3%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-NGFW-POL-03",
        "heading": "A3 Security-profile tuning",
        "sentence": "A High business risk. A flood of traffic takes critical services offline. This has been exploited in the real world \u2014 The Mirai botnet's spoofed-traffic DDoS knocked Dyn \u2014 and with it Twitter, Netflix and Reddit \u2014 offline. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
        "cut": "1.6%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-NGFW-POL-04",
        "heading": "A3 Security-profile tuning",
        "sentence": "A High business risk. Without anti-spoofing, attackers forge source IP addresses to bypass filters and amplify attacks (ATT&CK T1498). This has been exploited in the real world \u2014 The Mirai botnet's spoofed-traffic DDoS knocked Dyn \u2014 and with it Twitter, Netflix and Reddit \u2014 offline. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
        "cut": "1.9%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-NGFW-POL-05",
        "heading": "A2 Rule-base edit",
        "sentence": "A High business risk. A gap here weakens the firewall's protection and gives attackers an opening. This has been exploited in the real world \u2014 In 2023\u201324, state-linked actors mass-exploited unpatched Ivanti, Fortinet and Cisco edge appliances to break into government and enterprise networks. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
        "cut": "2.2%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-NGFW-POL-13",
        "heading": "A2 Rule-base edit",
        "sentence": "A High business risk. A flat or poorly-isolated network lets an attacker who lands on one host move freely to critical systems (ATT&CK T1021). This has been exploited in the real world \u2014 In the Target breach, attackers crossed a flat network from a vendor link straight into payment systems. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
        "cut": "2.5%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-NGFW-POL-15",
        "heading": "A3 Security-profile tuning",
        "sentence": "A High business risk. A gap here weakens the firewall's protection and gives attackers an opening. This has been exploited in the real world \u2014 In 2023\u201324, state-linked actors mass-exploited unpatched Ivanti, Fortinet and Cisco edge appliances to break into government and enterprise networks. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
        "cut": "2.8%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-NGFW-POL-29",
        "heading": "A3 Security-profile tuning",
        "sentence": "A High business risk. Without intrusion prevention, known exploits reach unpatched systems and are weaponised within days. This has been exploited in the real world \u2014 Worms like WannaCry spread via the EternalBlue exploit, and Log4Shell was mass-exploited within days of disclosure. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
        "cut": "3.1%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-NGFW-POL-36",
        "heading": "A3 Security-profile tuning",
        "sentence": "A High business risk. Without intrusion prevention, known exploits reach unpatched systems and are weaponised within days. This has been exploited in the real world \u2014 Worms like WannaCry spread via the EternalBlue exploit, and Log4Shell was mass-exploited within days of disclosure. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
        "cut": "1.0%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-NGFW-SSL-01",
        "heading": "A4 Decryption / TLS inspection",
        "sentence": "A High business risk. Threats hidden inside encrypted traffic pass through uninspected \u2014 most web traffic and malware now use TLS. Left unaddressed it is a directly exploitable weakness. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
        "cut": "1.3%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-NGFW-SSL-02",
        "heading": "A4 Decryption / TLS inspection",
        "sentence": "A High business risk. Threats hidden inside encrypted traffic pass through uninspected \u2014 most web traffic and malware now use TLS. Left unaddressed it is a directly exploitable weakness. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
        "cut": "1.6%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-NGFW-SSL-03",
        "heading": "A4 Decryption / TLS inspection",
        "sentence": "A High business risk. Threats hidden inside encrypted traffic pass through uninspected \u2014 most web traffic and malware now use TLS. Left unaddressed it is a directly exploitable weakness. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
        "cut": "1.9%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-NGFW-VPN-03",
        "heading": "A2 Rule-base edit",
        "sentence": "A High business risk. A weakly-secured VPN is an open door for remote attackers \u2014 weak crypto, missing MFA or unpatched gateways are routinely abused. This has been exploited in the real world \u2014 The Colonial Pipeline attack began with a single VPN account that had no MFA. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
        "cut": "2.2%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-NGFW-VPN-04",
        "heading": "A2 Rule-base edit",
        "sentence": "A High business risk. Malware and ransomware are delivered and execute instead of being stopped at the gateway. This has been exploited in the real world \u2014 The Change Healthcare ransomware attack disrupted US healthcare payments for weeks. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
        "cut": "2.5%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-NGFW-VPN-05",
        "heading": "A2 Rule-base edit",
        "sentence": "A High business risk. A weakly-secured VPN is an open door for remote attackers \u2014 weak crypto, missing MFA or unpatched gateways are routinely abused. This has been exploited in the real world \u2014 The Colonial Pipeline attack began with a single VPN account that had no MFA. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
        "cut": "2.8%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-NGFW-VPN-06",
        "heading": "A2 Rule-base edit",
        "sentence": "A High business risk. A weakly-secured VPN is an open door for remote attackers \u2014 weak crypto, missing MFA or unpatched gateways are routinely abused. This has been exploited in the real world \u2014 The Colonial Pipeline attack began with a single VPN account that had no MFA. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
        "cut": "3.1%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-NGFW-VPN-07",
        "heading": "A2 Rule-base edit",
        "sentence": "A High business risk. Threats hidden inside encrypted traffic pass through uninspected \u2014 most web traffic and malware now use TLS. Left unaddressed it is a directly exploitable weakness. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
        "cut": "1.0%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-NGFW-VPN-08",
        "heading": "A2 Rule-base edit",
        "sentence": "A High business risk. A weakly-secured VPN is an open door for remote attackers \u2014 weak crypto, missing MFA or unpatched gateways are routinely abused. This has been exploited in the real world \u2014 The Colonial Pipeline attack began with a single VPN account that had no MFA. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
        "cut": "1.3%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-NGFW-VPN-10",
        "heading": "A2 Rule-base edit",
        "sentence": "A High business risk. A weakly-secured VPN is an open door for remote attackers \u2014 weak crypto, missing MFA or unpatched gateways are routinely abused. This has been exploited in the real world \u2014 The Colonial Pipeline attack began with a single VPN account that had no MFA. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
        "cut": "1.6%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-NGFW-DNS-01",
        "heading": "A2 Rule-base edit",
        "sentence": "A High business risk. Malware reaches its command server and data is smuggled out over DNS, unseen by other controls (ATT&CK T1071.004 / T1048). This has been exploited in the real world \u2014 The SolarWinds Sunburst backdoor used DNS-based command-and-control to reach thousands of networks. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
        "cut": "1.9%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-NGFW-DNS-03",
        "heading": "A2 Rule-base edit",
        "sentence": "A High business risk. Malware reaches its command server and data is smuggled out over DNS, unseen by other controls (ATT&CK T1071.004 / T1048). This has been exploited in the real world \u2014 The SolarWinds Sunburst backdoor used DNS-based command-and-control to reach thousands of networks. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
        "cut": "2.2%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-NGFW-DNS-04",
        "heading": "A2 Rule-base edit",
        "sentence": "A High business risk. Malware reaches its command server and data is smuggled out over DNS, unseen by other controls (ATT&CK T1071.004 / T1048). This has been exploited in the real world \u2014 The SolarWinds Sunburst backdoor used DNS-based command-and-control to reach thousands of networks. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
        "cut": "2.5%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-NGFW-AM-02",
        "heading": "A2 Rule-base edit",
        "sentence": "A High business risk. Malware and ransomware are delivered and execute instead of being stopped at the gateway. This has been exploited in the real world \u2014 The Change Healthcare ransomware attack disrupted US healthcare payments for weeks. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
        "cut": "2.8%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-NGFW-AM-03",
        "heading": "A2 Rule-base edit",
        "sentence": "A High business risk. Malware and ransomware are delivered and execute instead of being stopped at the gateway. This has been exploited in the real world \u2014 The Change Healthcare ransomware attack disrupted US healthcare payments for weeks. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
        "cut": "3.1%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-NGFW-SBX-01",
        "heading": "A2 Rule-base edit",
        "sentence": "A High business risk. Never-seen-before (zero-day) malware slips past signature checks and detonates inside the network. Left unaddressed it is a directly exploitable weakness. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
        "cut": "1.0%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-NGFW-AM-05",
        "heading": "A2 Rule-base edit",
        "sentence": "A High business risk. Malware and ransomware are delivered and execute instead of being stopped at the gateway. This has been exploited in the real world \u2014 The Change Healthcare ransomware attack disrupted US healthcare payments for weeks. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
        "cut": "1.3%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-NGFW-AM-07",
        "heading": "A2 Rule-base edit",
        "sentence": "A High business risk. Malware and ransomware are delivered and execute instead of being stopped at the gateway. This has been exploited in the real world \u2014 The Change Healthcare ransomware attack disrupted US healthcare payments for weeks. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
        "cut": "1.6%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-NGFW-AM-08",
        "heading": "A2 Rule-base edit",
        "sentence": "A High business risk. Malware and ransomware are delivered and execute instead of being stopped at the gateway. This has been exploited in the real world \u2014 The Change Healthcare ransomware attack disrupted US healthcare payments for weeks. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
        "cut": "1.9%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-NGFW-AM-10",
        "heading": "A2 Rule-base edit",
        "sentence": "A High business risk. Malware and ransomware are delivered and execute instead of being stopped at the gateway. This has been exploited in the real world \u2014 The Change Healthcare ransomware attack disrupted US healthcare payments for weeks. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
        "cut": "2.2%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-NGFW-AM-11",
        "heading": "A2 Rule-base edit",
        "sentence": "A High business risk. Malware and ransomware are delivered and execute instead of being stopped at the gateway. This has been exploited in the real world \u2014 The Change Healthcare ransomware attack disrupted US healthcare payments for weeks. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
        "cut": "2.5%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-NGFW-AM-14",
        "heading": "A2 Rule-base edit",
        "sentence": "A High business risk. Malware and ransomware are delivered and execute instead of being stopped at the gateway. This has been exploited in the real world \u2014 The Change Healthcare ransomware attack disrupted US healthcare payments for weeks. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
        "cut": "2.8%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-NGFW-AM-15",
        "heading": "A2 Rule-base edit",
        "sentence": "A High business risk. Malware and ransomware are delivered and execute instead of being stopped at the gateway. This has been exploited in the real world \u2014 The Change Healthcare ransomware attack disrupted US healthcare payments for weeks. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
        "cut": "3.1%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-NGFW-AM-16",
        "heading": "A2 Rule-base edit",
        "sentence": "A High business risk. Malware and ransomware are delivered and execute instead of being stopped at the gateway. This has been exploited in the real world \u2014 The Change Healthcare ransomware attack disrupted US healthcare payments for weeks. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
        "cut": "1.0%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-NGFW-AM-17",
        "heading": "A2 Rule-base edit",
        "sentence": "A High business risk. Malware and ransomware are delivered and execute instead of being stopped at the gateway. This has been exploited in the real world \u2014 The Change Healthcare ransomware attack disrupted US healthcare payments for weeks. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
        "cut": "1.3%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-NGFW-SBX-02",
        "heading": "A2 Rule-base edit",
        "sentence": "A High business risk. Never-seen-before (zero-day) malware slips past signature checks and detonates inside the network. Left unaddressed it is a directly exploitable weakness. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
        "cut": "1.6%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-NGFW-SBX-03",
        "heading": "A2 Rule-base edit",
        "sentence": "A High business risk. Never-seen-before (zero-day) malware slips past signature checks and detonates inside the network. Left unaddressed it is a directly exploitable weakness. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
        "cut": "1.9%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-NGFW-SBX-05",
        "heading": "A2 Rule-base edit",
        "sentence": "A High business risk. Never-seen-before (zero-day) malware slips past signature checks and detonates inside the network. Left unaddressed it is a directly exploitable weakness. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
        "cut": "2.2%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-NGFW-SBX-06",
        "heading": "A2 Rule-base edit",
        "sentence": "A High business risk. Never-seen-before (zero-day) malware slips past signature checks and detonates inside the network. Left unaddressed it is a directly exploitable weakness. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
        "cut": "2.5%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-NGFW-SBX-11",
        "heading": "A2 Rule-base edit",
        "sentence": "A High business risk. Without intrusion prevention, known exploits reach unpatched systems and are weaponised within days. This has been exploited in the real world \u2014 Worms like WannaCry spread via the EternalBlue exploit, and Log4Shell was mass-exploited within days of disclosure. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
        "cut": "2.8%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-NGFW-SBX-12",
        "heading": "A2 Rule-base edit",
        "sentence": "A High business risk. Without intrusion prevention, known exploits reach unpatched systems and are weaponised within days. This has been exploited in the real world \u2014 Worms like WannaCry spread via the EternalBlue exploit, and Log4Shell was mass-exploited within days of disclosure. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
        "cut": "3.1%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-NGFW-IPS-03",
        "heading": "A3 Security-profile tuning",
        "sentence": "A High business risk. Without intrusion prevention, known exploits reach unpatched systems and are weaponised within days. This has been exploited in the real world \u2014 Worms like WannaCry spread via the EternalBlue exploit, and Log4Shell was mass-exploited within days of disclosure. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
        "cut": "1.0%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-NGFW-IPS-04",
        "heading": "A3 Security-profile tuning",
        "sentence": "A High business risk. Without intrusion prevention, known exploits reach unpatched systems and are weaponised within days. This has been exploited in the real world \u2014 Worms like WannaCry spread via the EternalBlue exploit, and Log4Shell was mass-exploited within days of disclosure. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
        "cut": "1.3%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-NGFW-IPS-05",
        "heading": "A3 Security-profile tuning",
        "sentence": "A High business risk. Without intrusion prevention, known exploits reach unpatched systems and are weaponised within days. This has been exploited in the real world \u2014 Worms like WannaCry spread via the EternalBlue exploit, and Log4Shell was mass-exploited within days of disclosure. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
        "cut": "1.6%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-NGFW-IPS-06",
        "heading": "A3 Security-profile tuning",
        "sentence": "A High business risk. Without intrusion prevention, known exploits reach unpatched systems and are weaponised within days. This has been exploited in the real world \u2014 Worms like WannaCry spread via the EternalBlue exploit, and Log4Shell was mass-exploited within days of disclosure. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
        "cut": "1.9%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-NGFW-IPS-07",
        "heading": "A3 Security-profile tuning",
        "sentence": "A High business risk. Without intrusion prevention, known exploits reach unpatched systems and are weaponised within days. This has been exploited in the real world \u2014 Worms like WannaCry spread via the EternalBlue exploit, and Log4Shell was mass-exploited within days of disclosure. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
        "cut": "2.2%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-NGFW-IPS-11",
        "heading": "A3 Security-profile tuning",
        "sentence": "A High business risk. Without intrusion prevention, known exploits reach unpatched systems and are weaponised within days. This has been exploited in the real world \u2014 Worms like WannaCry spread via the EternalBlue exploit, and Log4Shell was mass-exploited within days of disclosure. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
        "cut": "2.5%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-NGFW-WEB-02",
        "heading": "A2 Rule-base edit",
        "sentence": "A High business risk. Users reach malicious or phishing sites and hand over credentials or download malware (ATT&CK T1566). This has been exploited in the real world \u2014 Scattered Spider phished and social-engineered its way into MGM Resorts and Caesars. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
        "cut": "2.8%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-NGFW-WEB-03",
        "heading": "A2 Rule-base edit",
        "sentence": "A High business risk. Users reach malicious or phishing sites and hand over credentials or download malware (ATT&CK T1566). This has been exploited in the real world \u2014 Scattered Spider phished and social-engineered its way into MGM Resorts and Caesars. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
        "cut": "3.1%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-NGFW-WEB-04",
        "heading": "A2 Rule-base edit",
        "sentence": "A High business risk. Users reach malicious or phishing sites and hand over credentials or download malware (ATT&CK T1566). This has been exploited in the real world \u2014 Scattered Spider phished and social-engineered its way into MGM Resorts and Caesars. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
        "cut": "1.0%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-NGFW-WEB-06",
        "heading": "A2 Rule-base edit",
        "sentence": "A High business risk. Users reach malicious or phishing sites and hand over credentials or download malware (ATT&CK T1566). This has been exploited in the real world \u2014 Scattered Spider phished and social-engineered its way into MGM Resorts and Caesars. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
        "cut": "1.3%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-NGFW-WEB-08",
        "heading": "A2 Rule-base edit",
        "sentence": "A High business risk. Users reach malicious or phishing sites and hand over credentials or download malware (ATT&CK T1566). This has been exploited in the real world \u2014 Scattered Spider phished and social-engineered its way into MGM Resorts and Caesars. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
        "cut": "1.6%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-NGFW-WEB-09",
        "heading": "A2 Rule-base edit",
        "sentence": "A High business risk. Users reach malicious or phishing sites and hand over credentials or download malware (ATT&CK T1566). This has been exploited in the real world \u2014 Scattered Spider phished and social-engineered its way into MGM Resorts and Caesars. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
        "cut": "1.9%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-NGFW-WEB-10",
        "heading": "A2 Rule-base edit",
        "sentence": "A High business risk. Users reach malicious or phishing sites and hand over credentials or download malware (ATT&CK T1566). This has been exploited in the real world \u2014 Scattered Spider phished and social-engineered its way into MGM Resorts and Caesars. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
        "cut": "2.2%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-NGFW-WEB-11",
        "heading": "A2 Rule-base edit",
        "sentence": "A High business risk. Users reach malicious or phishing sites and hand over credentials or download malware (ATT&CK T1566). This has been exploited in the real world \u2014 Scattered Spider phished and social-engineered its way into MGM Resorts and Caesars. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
        "cut": "2.5%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-NGFW-WEB-14",
        "heading": "A2 Rule-base edit",
        "sentence": "A High business risk. Users reach malicious or phishing sites and hand over credentials or download malware (ATT&CK T1566). This has been exploited in the real world \u2014 Scattered Spider phished and social-engineered its way into MGM Resorts and Caesars. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
        "cut": "2.8%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-NGFW-WEB-15",
        "heading": "A2 Rule-base edit",
        "sentence": "A High business risk. Users reach malicious or phishing sites and hand over credentials or download malware (ATT&CK T1566). This has been exploited in the real world \u2014 Scattered Spider phished and social-engineered its way into MGM Resorts and Caesars. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
        "cut": "3.1%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-NGFW-WEB-16",
        "heading": "A2 Rule-base edit",
        "sentence": "A High business risk. Users reach malicious or phishing sites and hand over credentials or download malware (ATT&CK T1566). This has been exploited in the real world \u2014 Scattered Spider phished and social-engineered its way into MGM Resorts and Caesars. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
        "cut": "1.0%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-NGFW-WEB-17",
        "heading": "A2 Rule-base edit",
        "sentence": "A High business risk. Users reach malicious or phishing sites and hand over credentials or download malware (ATT&CK T1566). This has been exploited in the real world \u2014 Scattered Spider phished and social-engineered its way into MGM Resorts and Caesars. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
        "cut": "1.3%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-NGFW-WEB-20",
        "heading": "A2 Rule-base edit",
        "sentence": "A High business risk. Users reach malicious or phishing sites and hand over credentials or download malware (ATT&CK T1566). This has been exploited in the real world \u2014 Scattered Spider phished and social-engineered its way into MGM Resorts and Caesars. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
        "cut": "1.6%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-NGFW-WEB-22",
        "heading": "A2 Rule-base edit",
        "sentence": "A High business risk. Users reach malicious or phishing sites and hand over credentials or download malware (ATT&CK T1566). This has been exploited in the real world \u2014 Scattered Spider phished and social-engineered its way into MGM Resorts and Caesars. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
        "cut": "1.9%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-NGFW-WEB-23",
        "heading": "A2 Rule-base edit",
        "sentence": "A High business risk. Malware and ransomware are delivered and execute instead of being stopped at the gateway. This has been exploited in the real world \u2014 The Change Healthcare ransomware attack disrupted US healthcare payments for weeks. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
        "cut": "2.2%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-NGFW-POL-56",
        "heading": "A2 Rule-base edit",
        "sentence": "A High business risk. Users reach malicious or phishing sites and hand over credentials or download malware (ATT&CK T1566). This has been exploited in the real world \u2014 Scattered Spider phished and social-engineered its way into MGM Resorts and Caesars. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
        "cut": "2.5%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-NGFW-POL-57",
        "heading": "A2 Rule-base edit",
        "sentence": "A High business risk. Users reach malicious or phishing sites and hand over credentials or download malware (ATT&CK T1566). This has been exploited in the real world \u2014 Scattered Spider phished and social-engineered its way into MGM Resorts and Caesars. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
        "cut": "2.8%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-NGFW-WEB-27",
        "heading": "A2 Rule-base edit",
        "sentence": "A High business risk. Users reach malicious or phishing sites and hand over credentials or download malware (ATT&CK T1566). This has been exploited in the real world \u2014 Scattered Spider phished and social-engineered its way into MGM Resorts and Caesars. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
        "cut": "3.1%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-NGFW-WEB-28",
        "heading": "A2 Rule-base edit",
        "sentence": "A High business risk. Users reach malicious or phishing sites and hand over credentials or download malware (ATT&CK T1566). This has been exploited in the real world \u2014 Scattered Spider phished and social-engineered its way into MGM Resorts and Caesars. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
        "cut": "1.0%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-NGFW-WEB-31",
        "heading": "A2 Rule-base edit",
        "sentence": "A High business risk. Users reach malicious or phishing sites and hand over credentials or download malware (ATT&CK T1566). This has been exploited in the real world \u2014 Scattered Spider phished and social-engineered its way into MGM Resorts and Caesars. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
        "cut": "1.3%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-NGFW-WEB-32",
        "heading": "A2 Rule-base edit",
        "sentence": "A High business risk. Users reach malicious or phishing sites and hand over credentials or download malware (ATT&CK T1566). This has been exploited in the real world \u2014 Scattered Spider phished and social-engineered its way into MGM Resorts and Caesars. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
        "cut": "1.6%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-NGFW-WEB-33",
        "heading": "A2 Rule-base edit",
        "sentence": "A High business risk. Users reach malicious or phishing sites and hand over credentials or download malware (ATT&CK T1566). This has been exploited in the real world \u2014 Scattered Spider phished and social-engineered its way into MGM Resorts and Caesars. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
        "cut": "1.9%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-NGFW-DLP-02",
        "heading": "A2 Rule-base edit",
        "sentence": "A High business risk. Sensitive data leaves the organisation unnoticed (ATT&CK T1048). This has been exploited in the real world \u2014 The MOVEit / Cl0p campaign exfiltrated data on tens of millions of people from thousands of organisations. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
        "cut": "2.2%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-NGFW-SBX-13",
        "heading": "A2 Rule-base edit",
        "sentence": "A High business risk. Without inline cloud analysis on the WildFire/malware path, novel or evasive files are delivered to users before the cloud sandbox verdict returns, letting zero-day malware reach the endpoint. Signature engines alone miss these unknown files. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
        "cut": "2.5%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-NGFW-AM-18",
        "heading": "A2 Rule-base edit",
        "sentence": "A High business risk. Without Content Disarm and Reconstruction, weaponised macros, scripts and embedded objects can pass through in otherwise-clean-looking documents that signature AV misses. Users then open files that execute attacker code. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
        "cut": "2.8%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-NGFW-MON-09",
        "heading": "A2 Rule-base edit",
        "sentence": "A High business risk. Without alerts on CPU, memory and session-table exhaustion, a resource-based DoS or capacity failure can silently degrade or take the firewall offline before anyone notices. An unnoticed outage can sever connectivity for the whole estate. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
        "cut": "3.1%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-NGFW-DNS-07",
        "heading": "A2 Rule-base edit",
        "sentence": "A High business risk. Without DNS spoofing/cache-poisoning protection, attackers can inject forged DNS responses that redirect users to malicious sites. Poisoned resolution can funnel users to phishing or malware infrastructure. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
        "cut": "1.0%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-NGFW-POL-59",
        "heading": "A2 Rule-base edit",
        "sentence": "A High business risk. Unrestricted IP fragmentation lets attackers split malicious payloads to evade deep inspection and mount fragment-based resource-exhaustion attacks. Evaded payloads and fragment floods threaten both breach and availability. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
        "cut": "1.3%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-NGFW-VPN-13",
        "heading": "A2 Rule-base edit",
        "sentence": "A High business risk. If decrypted VPN traffic bypasses interface access rules, remote and partner sites are implicitly fully trusted and can reach internal resources without policy inspection. One compromised partner then has an open path inside. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
        "cut": "1.6%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-NGFW-WEB-34",
        "heading": "A2 Rule-base edit",
        "sentence": "A High business risk. If WAF/reverse-proxy protection is not enabled on published web servers, application-layer attacks such as injection, XSS and path traversal reach the servers unfiltered. A breached web server can become a foothold for exfiltration. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
        "cut": "1.9%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-NGFW-POL-60",
        "heading": "A2 Rule-base edit",
        "sentence": "A High business risk. Relying only on vendor feeds means emerging or sector-specific indicators of compromise are not blocked until the vendor catches up. That lag leaves a window for known-bad infrastructure to reach the estate. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
        "cut": "2.2%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-NGFW-SSL-07",
        "heading": "A4 Decryption / TLS inspection",
        "sentence": "A High business risk. If HTTPS inspection does not validate destination server certificates, sessions to sites with untrusted, expired or revoked certificates are allowed, enabling man-in-the-middle interception and server impersonation. This weakens a core control over encrypted traffic at the internet edge. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
        "cut": "2.5%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-NGFW-POL-66",
        "heading": "A2 Rule-base edit",
        "sentence": "A High business risk. Without Aggressive Aging, a surge in the connection table or memory - including during DoS - can exhaust the gateway's resources and force it to drop legitimate traffic. This threatens gateway stability and availability under load. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
        "cut": "2.8%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-NGFW-POL-73",
        "heading": "A2 Rule-base edit",
        "sentence": "A High business risk. Predictable IP identification values let fingerprinting tools infer the presence and type of the appliance, aiding targeted reconnaissance. This helps attackers profile the device before attacking. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
        "cut": "3.1%",
        "age": "Fresh",
        "expanded": false
      }
    ],
    "engines": [
      {
        "name": "NGFW",
        "count": 80
      }
    ],
    "threats": [
      "NGFW",
      "NGFW",
      "NGFW",
      "NGFW",
      "NGFW",
      "NGFW"
    ],
    "effort": 246,
    "opex": 111,
    "capex": 73
  },
  {
    "id": 2,
    "gaps": 82,
    "impact": 3,
    "likelihood": 3,
    "riskWeight": 8856,
    "meaning": "Direct line of fire, maximum fallout \u2014 drop everything and fix these first.",
    "chronic": 0,
    "recurring": 0,
    "fresh": 82,
    "gapItems": [
      {
        "controlId": "CyQ-AM-ARCH-01",
        "heading": "B2 Placement & topology",
        "sentence": "A critical business risk. An appliance in the wrong position or mode sees the wrong traffic and misses malware it should catch. This has been seen in the real world \u2014 ransomware crews routinely enter through paths that were never routed through malware inspection. It also affects our adherence to regulations like <Regulation>.",
        "cut": "1.0%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-AM-SYS-01",
        "heading": "A6 Platform hardening",
        "sentence": "A critical business risk. Malware reaches endpoints when the appliance isn't scanning the right traffic with current detection content. This has been seen in the real world \u2014 WannaCry ransomware spread through networks in hours by exploiting unpatched systems that inline malware inspection would have flagged. It also affects our adherence to regulations like <Regulation>.",
        "cut": "1.3%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-AM-SEC-01",
        "heading": "A3 Security-profile tuning",
        "sentence": "A critical business risk. Malware reaches endpoints when the appliance isn't scanning the right traffic with current detection content. This has been seen in the real world \u2014 WannaCry ransomware spread through networks in hours by exploiting unpatched systems that inline malware inspection would have flagged. It also affects our adherence to regulations like <Regulation>.",
        "cut": "1.6%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-AM-SEC-02",
        "heading": "A3 Security-profile tuning",
        "sentence": "A critical business risk. Unknown and evasive malware slips past signature-only defences when files aren't detonated and behaviour-analysed. This has been seen in the real world \u2014 the Emotet loader repeatedly evaded signature detection and reinfected organisations worldwide until a coordinated takedown. It also affects our adherence to regulations like <Regulation>.",
        "cut": "1.9%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-AM-SEC-03",
        "heading": "A3 Security-profile tuning",
        "sentence": "A critical business risk. Malware reaches endpoints when the appliance isn't scanning the right traffic with current detection content. This has been seen in the real world \u2014 WannaCry ransomware spread through networks in hours by exploiting unpatched systems that inline malware inspection would have flagged. It also affects our adherence to regulations like <Regulation>.",
        "cut": "2.2%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-AM-SEC-10",
        "heading": "A3 Security-profile tuning",
        "sentence": "A critical business risk. Malware reaches endpoints when the appliance isn't scanning the right traffic with current detection content. This has been seen in the real world \u2014 WannaCry ransomware spread through networks in hours by exploiting unpatched systems that inline malware inspection would have flagged. It also affects our adherence to regulations like <Regulation>.",
        "cut": "2.5%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-IPS-ARCH-01",
        "heading": "B2 Placement & topology",
        "sentence": "A critical business risk. Unpatched, exploitable services are attacked within days of a flaw going public \u2014 this is exactly what IPS signatures stop. This has been exploited in the real world \u2014 worms like WannaCry spread via the EternalBlue exploit, and Log4Shell was mass-exploited within days of disclosure. It also affects our adherence to regulations like <Regulation>.",
        "cut": "2.8%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-IPS-SYS-01",
        "heading": "A3 Security-profile tuning",
        "sentence": "A critical business risk. Unpatched, exploitable services are attacked within days of a flaw going public \u2014 this is exactly what IPS signatures stop. This has been exploited in the real world \u2014 worms like WannaCry spread via the EternalBlue exploit, and Log4Shell was mass-exploited within days of disclosure. It also affects our adherence to regulations like <Regulation>.",
        "cut": "3.1%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-IPS-SEC-01",
        "heading": "A3 Security-profile tuning",
        "sentence": "A critical business risk. Unpatched, exploitable services are attacked within days of a flaw going public \u2014 this is exactly what IPS signatures stop. This has been exploited in the real world \u2014 worms like WannaCry spread via the EternalBlue exploit, and Log4Shell was mass-exploited within days of disclosure. It also affects our adherence to regulations like <Regulation>.",
        "cut": "1.0%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-IPS-SEC-02",
        "heading": "A3 Security-profile tuning",
        "sentence": "A critical business risk. Unpatched, exploitable services are attacked within days of a flaw going public \u2014 this is exactly what IPS signatures stop. This has been exploited in the real world \u2014 worms like WannaCry spread via the EternalBlue exploit, and Log4Shell was mass-exploited within days of disclosure. It also affects our adherence to regulations like <Regulation>.",
        "cut": "1.3%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-IPS-SEC-04",
        "heading": "A3 Security-profile tuning",
        "sentence": "A critical business risk. Unpatched, exploitable services are attacked within days of a flaw going public \u2014 this is exactly what IPS signatures stop. This has been exploited in the real world \u2014 worms like WannaCry spread via the EternalBlue exploit, and Log4Shell was mass-exploited within days of disclosure. It also affects our adherence to regulations like <Regulation>.",
        "cut": "1.6%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-IPS-SEC-06",
        "heading": "A3 Security-profile tuning",
        "sentence": "A critical business risk. Malware slips through when files aren't inspected inline, reaching endpoints and spreading. This has been exploited in the real world \u2014 the Emotet network infected organisations worldwide through malicious files before takedown. It also affects our adherence to regulations like <Regulation>.",
        "cut": "1.9%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-IPS-SEC-09",
        "heading": "A3 Security-profile tuning",
        "sentence": "A critical business risk. Unfiltered web-application attacks (injection, deserialisation) reach vulnerable apps behind the sensor. This has been exploited in the real world \u2014 Log4Shell was mass-exploited against public-facing applications within days of disclosure. It also affects our adherence to regulations like <Regulation>.",
        "cut": "2.2%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-MSEG-ARCH-01",
        "heading": "B2 Placement & topology",
        "sentence": "A critical business risk. Without enforced east-west segmentation, an attacker who lands on one workload can pivot freely across a flat internal network to reach crown-jewel systems. This has been seen in the real world - the Target breach began at an HVAC vendor and pivoted across a flat network to the payment systems; NotPetya spread laterally across entire enterprises in minutes. It also affects our adherence to regulations like <Regulation>.",
        "cut": "2.5%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-MSEG-ARCH-02",
        "heading": "B1 Segmentation & zoning",
        "sentence": "A critical business risk. Without enforced east-west segmentation, an attacker who lands on one workload can pivot freely across a flat internal network to reach crown-jewel systems. This has been seen in the real world - the Target breach began at an HVAC vendor and pivoted across a flat network to the payment systems; NotPetya spread laterally across entire enterprises in minutes. It also affects our adherence to regulations like <Regulation>.",
        "cut": "2.8%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-MSEG-POL-01",
        "heading": "B1 Segmentation & zoning",
        "sentence": "A critical business risk. Without enforced east-west segmentation, an attacker who lands on one workload can pivot freely across a flat internal network to reach crown-jewel systems. This has been seen in the real world - the Target breach began at an HVAC vendor and pivoted across a flat network to the payment systems; NotPetya spread laterally across entire enterprises in minutes. It also affects our adherence to regulations like <Regulation>.",
        "cut": "3.1%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-MSEG-POL-04",
        "heading": "B1 Segmentation & zoning",
        "sentence": "A critical business risk. Without enforced east-west segmentation, an attacker who lands on one workload can pivot freely across a flat internal network to reach crown-jewel systems. This has been seen in the real world - the Target breach began at an HVAC vendor and pivoted across a flat network to the payment systems; NotPetya spread laterally across entire enterprises in minutes. It also affects our adherence to regulations like <Regulation>.",
        "cut": "1.0%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-MSEG-PROTO-02",
        "heading": "B1 Segmentation & zoning",
        "sentence": "A critical business risk. Leaving risky east-west protocols (SMB, RDP, WMI) open between workloads gives self-propagating malware the ports it needs to spread. This has been seen in the real world - WannaCry and NotPetya wormed across internal networks over open SMB, and Target's attackers moved laterally to the point-of-sale estate. It also affects our adherence to regulations like <Regulation>.",
        "cut": "1.3%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-MSEG-PROTO-05",
        "heading": "B1 Segmentation & zoning",
        "sentence": "A critical business risk. Leaving risky east-west protocols (SMB, RDP, WMI) open between workloads gives self-propagating malware the ports it needs to spread. This has been seen in the real world - WannaCry and NotPetya wormed across internal networks over open SMB, and Target's attackers moved laterally to the point-of-sale estate. It also affects our adherence to regulations like <Regulation>.",
        "cut": "1.6%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-MSEG-VIS-03",
        "heading": "B1 Segmentation & zoning",
        "sentence": "A critical business risk. Without enforced east-west segmentation, an attacker who lands on one workload can pivot freely across a flat internal network to reach crown-jewel systems. This has been seen in the real world - the Target breach began at an HVAC vendor and pivoted across a flat network to the payment systems; NotPetya spread laterally across entire enterprises in minutes. It also affects our adherence to regulations like <Regulation>.",
        "cut": "1.9%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-MSEG-ARCH-05",
        "heading": "B1 Segmentation & zoning",
        "sentence": "A critical business risk. Without enforced east-west segmentation, an attacker who lands on one workload can pivot freely across a flat internal network to reach crown-jewel systems. This has been seen in the real world - the Target breach began at an HVAC vendor and pivoted across a flat network to the payment systems; NotPetya spread laterally across entire enterprises in minutes. It also affects our adherence to regulations like <Regulation>.",
        "cut": "2.2%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-NAC-SYS-01",
        "heading": "A6 Platform hardening",
        "sentence": "A critical business risk. An unsupported NAC version carries unpatched, exploitable flaws on a security-critical system.",
        "cut": "2.5%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-NAC-SYS-02",
        "heading": "A6 Platform hardening",
        "sentence": "A critical business risk. Slow patching leaves a known hole open on the system that governs all network access.",
        "cut": "2.8%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-NGFW-ARCH-01",
        "heading": "B2 Placement & topology",
        "sentence": "A Critical business risk. A flat or poorly-isolated network lets an attacker who lands on one host move freely to critical systems (ATT&CK T1021). This has been exploited in the real world \u2014 In the Target breach, attackers crossed a flat network from a vendor link straight into payment systems. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
        "cut": "3.1%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-NGFW-ARCH-03",
        "heading": "B2 Placement & topology",
        "sentence": "A Critical business risk. A flat or poorly-isolated network lets an attacker who lands on one host move freely to critical systems (ATT&CK T1021). This has been exploited in the real world \u2014 In the Target breach, attackers crossed a flat network from a vendor link straight into payment systems. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
        "cut": "1.0%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-NGFW-POL-16",
        "heading": "A2 Rule-base edit",
        "sentence": "A Critical business risk. Loose, unused or mis-ordered rules silently open paths that attackers find by scanning. Left unaddressed it is a directly exploitable weakness. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
        "cut": "1.3%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-NGFW-POL-18",
        "heading": "A2 Rule-base edit",
        "sentence": "A Critical business risk. Managing the device over unencrypted protocols exposes credentials and sessions to sniffing and hijack on the network path (ATT&CK T1040). This has been exploited in the real world \u2014 The Mirai botnet hijacked hundreds of thousands of devices left on open Telnet with default credentials. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
        "cut": "1.6%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-NGFW-WEB-01",
        "heading": "A2 Rule-base edit",
        "sentence": "A Critical business risk. Users reach malicious or phishing sites and hand over credentials or download malware (ATT&CK T1566). This has been exploited in the real world \u2014 Scattered Spider phished and social-engineered its way into MGM Resorts and Caesars. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
        "cut": "1.9%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-NGFW-VPN-02",
        "heading": "A2 Rule-base edit",
        "sentence": "A Critical business risk. Without MFA, a single stolen or phished password is enough to log in as an administrator. This has been exploited in the real world \u2014 The Snowflake breaches (~165 organisations) succeeded purely because accounts lacked MFA. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
        "cut": "2.2%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-NGFW-DNS-05",
        "heading": "A2 Rule-base edit",
        "sentence": "A Critical business risk. Malware reaches its command server and data is smuggled out over DNS, unseen by other controls (ATT&CK T1071.004 / T1048). This has been exploited in the real world \u2014 The SolarWinds Sunburst backdoor used DNS-based command-and-control to reach thousands of networks. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
        "cut": "2.5%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-NGFW-AM-01",
        "heading": "A2 Rule-base edit",
        "sentence": "A Critical business risk. Without a perimeter control, internal systems are reachable directly from the internet and are scanned and hit within minutes. Left unaddressed it is a directly exploitable weakness. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
        "cut": "2.8%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-NGFW-AM-04",
        "heading": "A2 Rule-base edit",
        "sentence": "A Critical business risk. Malware and ransomware are delivered and execute instead of being stopped at the gateway. This has been exploited in the real world \u2014 The Change Healthcare ransomware attack disrupted US healthcare payments for weeks. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
        "cut": "3.1%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-NGFW-DNS-06",
        "heading": "A2 Rule-base edit",
        "sentence": "A Critical business risk. Malware reaches its command server and data is smuggled out over DNS, unseen by other controls (ATT&CK T1071.004 / T1048). This has been exploited in the real world \u2014 The SolarWinds Sunburst backdoor used DNS-based command-and-control to reach thousands of networks. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
        "cut": "1.0%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-NGFW-AM-06",
        "heading": "A2 Rule-base edit",
        "sentence": "A Critical business risk. Malware and ransomware are delivered and execute instead of being stopped at the gateway. This has been exploited in the real world \u2014 The Change Healthcare ransomware attack disrupted US healthcare payments for weeks. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
        "cut": "1.3%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-NGFW-AM-13",
        "heading": "A2 Rule-base edit",
        "sentence": "A Critical business risk. Malware and ransomware are delivered and execute instead of being stopped at the gateway. This has been exploited in the real world \u2014 The Change Healthcare ransomware attack disrupted US healthcare payments for weeks. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
        "cut": "1.6%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-NGFW-IPS-01",
        "heading": "A3 Security-profile tuning",
        "sentence": "A Critical business risk. Without intrusion prevention, known exploits reach unpatched systems and are weaponised within days. This has been exploited in the real world \u2014 Worms like WannaCry spread via the EternalBlue exploit, and Log4Shell was mass-exploited within days of disclosure. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
        "cut": "1.9%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-NGFW-IPS-02",
        "heading": "A3 Security-profile tuning",
        "sentence": "A Critical business risk. Without intrusion prevention, known exploits reach unpatched systems and are weaponised within days. This has been exploited in the real world \u2014 Worms like WannaCry spread via the EternalBlue exploit, and Log4Shell was mass-exploited within days of disclosure. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
        "cut": "2.2%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-NGFW-IPS-08",
        "heading": "A3 Security-profile tuning",
        "sentence": "A Critical business risk. Without intrusion prevention, known exploits reach unpatched systems and are weaponised within days. This has been exploited in the real world \u2014 Worms like WannaCry spread via the EternalBlue exploit, and Log4Shell was mass-exploited within days of disclosure. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
        "cut": "2.5%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-NGFW-IPS-09",
        "heading": "A3 Security-profile tuning",
        "sentence": "A Critical business risk. Without intrusion prevention, known exploits reach unpatched systems and are weaponised within days. This has been exploited in the real world \u2014 Worms like WannaCry spread via the EternalBlue exploit, and Log4Shell was mass-exploited within days of disclosure. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
        "cut": "2.8%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-NGFW-IPS-10",
        "heading": "A3 Security-profile tuning",
        "sentence": "A Critical business risk. Without intrusion prevention, known exploits reach unpatched systems and are weaponised within days. This has been exploited in the real world \u2014 Worms like WannaCry spread via the EternalBlue exploit, and Log4Shell was mass-exploited within days of disclosure. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
        "cut": "3.1%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-NGFW-IPS-12",
        "heading": "A3 Security-profile tuning",
        "sentence": "A Critical business risk. Without intrusion prevention, known exploits reach unpatched systems and are weaponised within days. This has been exploited in the real world \u2014 Worms like WannaCry spread via the EternalBlue exploit, and Log4Shell was mass-exploited within days of disclosure. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
        "cut": "1.0%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-NGFW-WEB-18",
        "heading": "A2 Rule-base edit",
        "sentence": "A Critical business risk. Users reach malicious or phishing sites and hand over credentials or download malware (ATT&CK T1566). This has been exploited in the real world \u2014 Scattered Spider phished and social-engineered its way into MGM Resorts and Caesars. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
        "cut": "1.3%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-NGFW-WEB-19",
        "heading": "A2 Rule-base edit",
        "sentence": "A Critical business risk. Users reach malicious or phishing sites and hand over credentials or download malware (ATT&CK T1566). This has been exploited in the real world \u2014 Scattered Spider phished and social-engineered its way into MGM Resorts and Caesars. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
        "cut": "1.6%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-NGFW-WEB-21",
        "heading": "A2 Rule-base edit",
        "sentence": "A Critical business risk. Users reach malicious or phishing sites and hand over credentials or download malware (ATT&CK T1566). This has been exploited in the real world \u2014 Scattered Spider phished and social-engineered its way into MGM Resorts and Caesars. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
        "cut": "1.9%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-NGFW-WEB-24",
        "heading": "A2 Rule-base edit",
        "sentence": "A Critical business risk. Malware and ransomware are delivered and execute instead of being stopped at the gateway. This has been exploited in the real world \u2014 The Change Healthcare ransomware attack disrupted US healthcare payments for weeks. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
        "cut": "2.2%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-NGFW-WEB-25",
        "heading": "A2 Rule-base edit",
        "sentence": "A Critical business risk. Users reach malicious or phishing sites and hand over credentials or download malware (ATT&CK T1566). This has been exploited in the real world \u2014 Scattered Spider phished and social-engineered its way into MGM Resorts and Caesars. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
        "cut": "2.5%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-NGFW-DLP-01",
        "heading": "A2 Rule-base edit",
        "sentence": "A Critical business risk. Sensitive data leaves the organisation unnoticed (ATT&CK T1048). This has been exploited in the real world \u2014 The MOVEit / Cl0p campaign exfiltrated data on tens of millions of people from thousands of organisations. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
        "cut": "2.8%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-NGFW-DLP-03",
        "heading": "A2 Rule-base edit",
        "sentence": "A Critical business risk. Sensitive data leaves the organisation unnoticed (ATT&CK T1048). This has been exploited in the real world \u2014 The MOVEit / Cl0p campaign exfiltrated data on tens of millions of people from thousands of organisations. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
        "cut": "3.1%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-NGFW-IDN-40",
        "heading": "A5 Identity integration",
        "sentence": "A Critical risk. If admins sign in with only a password, one stolen or phished credential hands an attacker full control of the firewall and every rule on it.",
        "cut": "1.0%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-NGFW-AM-19",
        "heading": "A2 Rule-base edit",
        "sentence": "A Critical business risk. Without email protection on inspected SMTP traffic, spam, malware and zero-day attachments pass to and from mailboxes uninspected, enabling phishing and malware delivery. Email is the primary route for ransomware and credential theft. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
        "cut": "1.3%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-NGFW-AM-20",
        "heading": "A2 Rule-base edit",
        "sentence": "A Critical business risk. Without a File Blocking profile, high-risk file types like PE executables, encrypted archives and .hta/.vbe scripts are delivered to users whenever malware scanning returns no verdict, opening a direct route for malware, ransomware and credential-theft payloads. This removes a key delivery-stage barrier at the internet edge. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
        "cut": "1.6%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-NGFW-IPS-14",
        "heading": "A3 Security-profile tuning",
        "sentence": "A Critical business risk. Without a defined staging policy for newly downloaded IPS protections, new signatures either auto-activate and risk false-positive outages or sit inactive, leaving public-facing services unprotected against fresh exploits. At the internet edge this can leave a window of unblocked exploitation. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
        "cut": "1.9%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-NGFW-VPN-14",
        "heading": "A2 Rule-base edit",
        "sentence": "A Critical business risk. If the default fallback group is not excluded from remote-access VPN policies, newly created or directory-synced users can be silently granted broad VPN access they were never meant to have. At the internet edge this can silently over-provision remote access. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
        "cut": "2.2%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-NGFW-DNS-09",
        "heading": "A2 Rule-base edit",
        "sentence": "A Critical business risk. Without DNS Rebinding protection, attacker-controlled JavaScript in a browser can abuse DNS rebinding to bypass the same-origin policy and reach internal hosts. At the internet edge this opens a browser-based pivot into the internal network. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
        "cut": "2.5%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-RTSW-MGMT-01",
        "heading": "A2 Rule-base edit",
        "sentence": "A critical business risk. Cleartext or exposed management protocols and unhardened services hand attackers the device itself. This has been seen in the real world - the Mirai botnet hijacked network devices left on open management protocols with default credentials, and Cisco Smart Install has been abused to pull configs and run code on switches left exposed. It also affects our adherence to regulations like <Regulation>.",
        "cut": "2.8%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-RTSW-MGMT-04",
        "heading": "A2 Rule-base edit",
        "sentence": "A critical business risk. Shared, default, or over-privileged admin access lets an intruder seize the switching and routing fabric. This has been seen in the real world - state-linked Salt Typhoon actors moved through telecom provider routers using compromised administrative access. It also affects our adherence to regulations like <Regulation>.",
        "cut": "3.1%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-RTSW-SYS-01",
        "heading": "A6 Platform hardening",
        "sentence": "A critical business risk. Devices left on end-of-life or unpatched firmware are exploited soon after a flaw becomes public. This has been seen in the real world - state actors have mass-exploited unpatched edge routers and switches to establish footholds in enterprise networks. It also affects our adherence to regulations like <Regulation>.",
        "cut": "1.0%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-RTSW-VPN-05",
        "heading": "A2 Rule-base edit",
        "sentence": "A critical business risk. A VPN headend using weak crypto or no MFA is a direct remote entry point into the internal network. This has been seen in the real world - the Colonial Pipeline intrusion began through a remote-access account that had no MFA. It also affects our adherence to regulations like <Regulation>.",
        "cut": "1.3%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-RTSW-NAC-01",
        "heading": "A2 Rule-base edit",
        "sentence": "A critical business risk. An unauthenticated access port lets any device onto the network with no identity check.",
        "cut": "1.6%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-RTSW-MGMT-16",
        "heading": "A2 Rule-base edit",
        "sentence": "A high business risk. Shared, default, or over-privileged admin access lets an intruder seize the switching and routing fabric. This has been seen in the real world - state-linked Salt Typhoon actors moved through telecom provider routers using compromised administrative access. It also affects our adherence to regulations like <Regulation>.",
        "cut": "1.9%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-SDWAN-SYS-01",
        "heading": "A6 Platform hardening",
        "sentence": "A critical business risk. An unsupported SD-WAN version carries unpatched, exploitable flaws on internet-facing devices.",
        "cut": "2.2%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-SDWAN-SYS-02",
        "heading": "A6 Platform hardening",
        "sentence": "A critical business risk. SD-WAN gear is actively exploited; slow patching leaves a known internet-facing hole open.",
        "cut": "2.5%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-SWG-ARCH-01",
        "heading": "B2 Placement & topology",
        "sentence": "A critical business risk. Users reach malicious and compromised sites that push malware straight to the endpoint. This has been exploited in the real world \u2014 SocGholish and drive-by campaigns deliver malware through compromised and malicious websites. It also affects our adherence to regulations like <Regulation>.",
        "cut": "2.8%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-SWG-ARCH-04",
        "heading": "B1 Segmentation & zoning",
        "sentence": "A critical business risk. Users reach malicious and compromised sites that push malware straight to the endpoint. This has been exploited in the real world \u2014 SocGholish and drive-by campaigns deliver malware through compromised and malicious websites. It also affects our adherence to regulations like <Regulation>.",
        "cut": "3.1%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-SWG-SYS-01",
        "heading": "A6 Platform hardening",
        "sentence": "A critical business risk. Users reach malicious and compromised sites that push malware straight to the endpoint. This has been exploited in the real world \u2014 SocGholish and drive-by campaigns deliver malware through compromised and malicious websites. It also affects our adherence to regulations like <Regulation>.",
        "cut": "1.0%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-SWG-URL-01",
        "heading": "A2 Rule-base edit",
        "sentence": "A critical business risk. Users reach malicious and compromised sites that push malware straight to the endpoint. This has been exploited in the real world \u2014 SocGholish and drive-by campaigns deliver malware through compromised and malicious websites. It also affects our adherence to regulations like <Regulation>.",
        "cut": "1.3%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-SWG-URL-03",
        "heading": "A2 Rule-base edit",
        "sentence": "A critical business risk. Users reach malicious and compromised sites that push malware straight to the endpoint. This has been exploited in the real world \u2014 SocGholish and drive-by campaigns deliver malware through compromised and malicious websites. It also affects our adherence to regulations like <Regulation>.",
        "cut": "1.6%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-SWG-URL-04",
        "heading": "A2 Rule-base edit",
        "sentence": "A critical business risk. Employees submit corporate logins to fake pages, handing attackers an easy way in. This has been exploited in the real world \u2014 the 0ktapus phishing wave harvested employee credentials through look-alike login sites across 130+ companies. It also affects our adherence to regulations like <Regulation>.",
        "cut": "1.9%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-SWG-URL-11",
        "heading": "A2 Rule-base edit",
        "sentence": "A critical business risk. Users reach malicious and compromised sites that push malware straight to the endpoint. This has been exploited in the real world \u2014 SocGholish and drive-by campaigns deliver malware through compromised and malicious websites. It also affects our adherence to regulations like <Regulation>.",
        "cut": "2.2%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-SWG-URL-12",
        "heading": "A2 Rule-base edit",
        "sentence": "A critical business risk. Users reach malicious and compromised sites that push malware straight to the endpoint. This has been exploited in the real world \u2014 SocGholish and drive-by campaigns deliver malware through compromised and malicious websites. It also affects our adherence to regulations like <Regulation>.",
        "cut": "2.5%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-SWG-SASE-01",
        "heading": "A2 Rule-base edit",
        "sentence": "A critical business risk. Endpoints that bypass the SASE cloud send traffic to the internet with no inspection. This has been exploited in the real world \u2014 attackers exploit any path that escapes web inspection. It also affects our adherence to regulations like <Regulation>.",
        "cut": "2.8%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-SWG-SASE-03",
        "heading": "A2 Rule-base edit",
        "sentence": "A critical business risk. Split-tunnel bypass means a large share of user traffic is never inspected. Left unaddressed it is a directly exploitable weakness. It also affects our adherence to regulations like <Regulation>.",
        "cut": "3.1%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-SWG-SASE-04",
        "heading": "A2 Rule-base edit",
        "sentence": "A critical business risk. Roaming users off the corporate network are a prime malware entry point when unprotected. Left unaddressed it is a directly exploitable weakness. It also affects our adherence to regulations like <Regulation>.",
        "cut": "1.0%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-SWG-URL-13",
        "heading": "A2 Rule-base edit",
        "sentence": "A critical business risk. Users reach malicious and compromised sites that push malware straight to the endpoint. This has been exploited in the real world \u2014 SocGholish and drive-by campaigns deliver malware through compromised and malicious websites. It also affects our adherence to regulations like <Regulation>.",
        "cut": "1.3%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-SWG-MAL-01",
        "heading": "A2 Rule-base edit",
        "sentence": "A critical business risk. Users reach malicious and compromised sites that push malware straight to the endpoint. This has been exploited in the real world \u2014 SocGholish and drive-by campaigns deliver malware through compromised and malicious websites. It also affects our adherence to regulations like <Regulation>.",
        "cut": "1.6%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-VPN-ARCH-01",
        "heading": "B2 Placement & topology",
        "sentence": "A critical business risk. Internet-facing VPN gateways are prime targets \u2014 a single unpatched or misconfigured edge appliance becomes the way in. This has been exploited in the real world \u2014 state-linked and criminal actors have mass-exploited internet-facing enterprise VPN gateways to gain initial access and move laterally. It also affects our adherence to regulations like <Regulation>.",
        "cut": "1.9%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-VPN-SYS-01",
        "heading": "A6 Platform hardening",
        "sentence": "A critical business risk. Internet-facing VPN gateways are prime targets \u2014 a single unpatched or misconfigured edge appliance becomes the way in. This has been exploited in the real world \u2014 state-linked and criminal actors have mass-exploited internet-facing enterprise VPN gateways to gain initial access and move laterally. It also affects our adherence to regulations like <Regulation>.",
        "cut": "2.2%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-VPN-SYS-02",
        "heading": "A6 Platform hardening",
        "sentence": "A critical business risk. Internet-facing VPN gateways are prime targets \u2014 a single unpatched or misconfigured edge appliance becomes the way in. This has been exploited in the real world \u2014 state-linked and criminal actors have mass-exploited internet-facing enterprise VPN gateways to gain initial access and move laterally. It also affects our adherence to regulations like <Regulation>.",
        "cut": "2.5%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-VPN-AUTH-01",
        "heading": "A2 Rule-base edit",
        "sentence": "A critical business risk. Remote-access without strong authentication is exactly how attackers walk straight into the network. This has been exploited in the real world \u2014 the Colonial Pipeline intrusion began through a remote-access VPN account that had no multi-factor authentication. It also affects our adherence to regulations like <Regulation>.",
        "cut": "2.8%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-WL-ENC-01",
        "heading": "A2 Rule-base edit",
        "sentence": "A critical business risk. Weak or missing wireless encryption lets an attacker within radio range capture and decrypt traffic, and crack a shared key offline. This has happened in the real world \u2014 attackers cracked weak Wi-Fi encryption in the TJX/TJ Maxx retail breach to steal tens of millions of payment-card records, and the KRACK weakness showed WPA2 handshakes could be replayed to decrypt traffic. It also affects our adherence to regulations like <Regulation>.",
        "cut": "3.1%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-WL-ENC-04",
        "heading": "A2 Rule-base edit",
        "sentence": "A critical business risk. Weak wireless authentication or admin access lets an attacker join the network or seize the controller itself. This has happened in the real world \u2014 the TJX/TJ Maxx breach began over an insecure store wireless network that gave intruders a foothold into the payment environment. It also affects our adherence to regulations like <Regulation>.",
        "cut": "1.0%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-WL-SYS-01",
        "heading": "A6 Platform hardening",
        "sentence": "A critical business risk. Without redundant, patched controllers, a failure or a jamming/exploit attack knocks wireless offline or leaves a known flaw open. Left unaddressed it is a directly exploitable weakness. It also affects our adherence to regulations like <Regulation>.",
        "cut": "1.3%",
        "age": "Fresh",
        "expanded": false
      }
    ],
    "engines": [
      {
        "name": "NGFW",
        "count": 31
      },
      {
        "name": "SWG",
        "count": 13
      },
      {
        "name": "Microsegmentation",
        "count": 8
      },
      {
        "name": "IPS",
        "count": 7
      },
      {
        "name": "AntiMalware",
        "count": 6
      },
      {
        "name": "RoutersSwitches",
        "count": 6
      },
      {
        "name": "VPN",
        "count": 4
      },
      {
        "name": "Wireless",
        "count": 3
      },
      {
        "name": "NAC",
        "count": 2
      },
      {
        "name": "SDWAN",
        "count": 2
      }
    ],
    "threats": [
      "AntiMalware",
      "AntiMalware",
      "AntiMalware",
      "AntiMalware",
      "AntiMalware",
      "AntiMalware"
    ],
    "effort": 244,
    "opex": 110,
    "capex": 78
  },
  {
    "id": 3,
    "gaps": 352,
    "impact": 3,
    "likelihood": 2,
    "riskWeight": 25344,
    "meaning": "Severe fallout, slightly lower odds \u2014 schedule fix in the next sprint.",
    "chronic": 0,
    "recurring": 0,
    "fresh": 352,
    "gapItems": [
      {
        "controlId": "CyQ-AM-ARCH-02",
        "heading": "B1 Segmentation & zoning",
        "sentence": "A high business risk. Malware reaches endpoints when the appliance isn't scanning the right traffic with current detection content. This has been seen in the real world \u2014 WannaCry ransomware spread through networks in hours by exploiting unpatched systems that inline malware inspection would have flagged. It also affects our adherence to regulations like <Regulation>.",
        "cut": "1.0%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-AM-ARCH-03",
        "heading": "B2 Placement & topology",
        "sentence": "A high business risk. Without resilient backups and failover, an outage or attack on the appliance leaves the network unscanned and slow to recover. This has been seen in the real world \u2014 NotPetya recovery at Maersk hinged on a single surviving backup after the malware wiped the rest. It also affects our adherence to regulations like <Regulation>.",
        "cut": "1.3%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-AM-ARCH-04",
        "heading": "B1 Segmentation & zoning",
        "sentence": "A high business risk. An undersized or unlicensed appliance drops or bypasses traffic under load, opening an unscanned path for malware. This has been seen in the real world \u2014 organisations have suffered breaches through inspection paths that silently failed open under peak load. It also affects our adherence to regulations like <Regulation>.",
        "cut": "1.6%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-AM-SYS-02",
        "heading": "A6 Platform hardening",
        "sentence": "A high business risk. Unknown and evasive malware slips past signature-only defences when files aren't detonated and behaviour-analysed. This has been seen in the real world \u2014 the Emotet loader repeatedly evaded signature detection and reinfected organisations worldwide until a coordinated takedown. It also affects our adherence to regulations like <Regulation>.",
        "cut": "1.9%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-AM-SYS-03",
        "heading": "A6 Platform hardening",
        "sentence": "A high business risk. Weak or shared admin access to the appliance lets an attacker disable the very control meant to stop malware. This has been seen in the real world \u2014 the Colonial Pipeline intrusion began with one account that had no MFA. It also affects our adherence to regulations like <Regulation>.",
        "cut": "2.2%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-AM-SYS-04",
        "heading": "A6 Platform hardening",
        "sentence": "A high business risk. An undersized or unlicensed appliance drops or bypasses traffic under load, opening an unscanned path for malware. This has been seen in the real world \u2014 organisations have suffered breaches through inspection paths that silently failed open under peak load. It also affects our adherence to regulations like <Regulation>.",
        "cut": "2.5%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-AM-SEC-04",
        "heading": "A3 Security-profile tuning",
        "sentence": "A high business risk. Unknown and evasive malware slips past signature-only defences when files aren't detonated and behaviour-analysed. This has been seen in the real world \u2014 the Emotet loader repeatedly evaded signature detection and reinfected organisations worldwide until a coordinated takedown. It also affects our adherence to regulations like <Regulation>.",
        "cut": "2.8%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-AM-SEC-06",
        "heading": "A3 Security-profile tuning",
        "sentence": "A high business risk. Compromised hosts beacon out to attacker command-and-control when malicious callbacks aren't detected and blocked. This has been seen in the real world \u2014 the TrickBot and Emotet botnets used C2 callbacks to pull follow-on ransomware onto infected networks. It also affects our adherence to regulations like <Regulation>.",
        "cut": "3.1%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-AM-SEC-07",
        "heading": "A3 Security-profile tuning",
        "sentence": "A high business risk. Compromised hosts beacon out to attacker command-and-control when malicious callbacks aren't detected and blocked. This has been seen in the real world \u2014 the TrickBot and Emotet botnets used C2 callbacks to pull follow-on ransomware onto infected networks. It also affects our adherence to regulations like <Regulation>.",
        "cut": "1.0%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-AM-SEC-08",
        "heading": "A3 Security-profile tuning",
        "sentence": "A high business risk. Malware reaches endpoints when the appliance isn't scanning the right traffic with current detection content. This has been seen in the real world \u2014 WannaCry ransomware spread through networks in hours by exploiting unpatched systems that inline malware inspection would have flagged. It also affects our adherence to regulations like <Regulation>.",
        "cut": "1.3%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-AM-SEC-09",
        "heading": "A3 Security-profile tuning",
        "sentence": "A high business risk. Unknown and evasive malware slips past signature-only defences when files aren't detonated and behaviour-analysed. This has been seen in the real world \u2014 the Emotet loader repeatedly evaded signature detection and reinfected organisations worldwide until a coordinated takedown. It also affects our adherence to regulations like <Regulation>.",
        "cut": "1.6%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-AM-SEC-11",
        "heading": "A3 Security-profile tuning",
        "sentence": "A high business risk. Without containment, one infected host lets malware move laterally and seed ransomware across the estate. This has been seen in the real world \u2014 NotPetya spread laterally across flat networks and destroyed systems at Maersk and Merck within minutes. It also affects our adherence to regulations like <Regulation>.",
        "cut": "1.9%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-AM-SSL-01",
        "heading": "A4 Decryption / TLS inspection",
        "sentence": "A high business risk. Malware hides inside encrypted web and file transfers and passes uninspected when TLS isn't decrypted upstream. This has been seen in the real world \u2014 attackers increasingly deliver malware over HTTPS specifically to evade appliances that do not inspect encrypted traffic. It also affects our adherence to regulations like <Regulation>.",
        "cut": "2.2%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-AM-PROC-04",
        "heading": "A2 Rule-base edit",
        "sentence": "A high business risk. Without resilient backups and failover, an outage or attack on the appliance leaves the network unscanned and slow to recover. This has been seen in the real world \u2014 NotPetya recovery at Maersk hinged on a single surviving backup after the malware wiped the rest. It also affects our adherence to regulations like <Regulation>.",
        "cut": "2.5%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-AM-PROC-05",
        "heading": "A2 Rule-base edit",
        "sentence": "A high business risk. Without resilient backups and failover, an outage or attack on the appliance leaves the network unscanned and slow to recover. This has been seen in the real world \u2014 NotPetya recovery at Maersk hinged on a single surviving backup after the malware wiped the rest. It also affects our adherence to regulations like <Regulation>.",
        "cut": "2.8%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-AM-ACC-01",
        "heading": "A2 Rule-base edit",
        "sentence": "A high business risk. Weak or shared admin access to the appliance lets an attacker disable the very control meant to stop malware. This has been seen in the real world \u2014 the Colonial Pipeline intrusion began with one account that had no MFA. It also affects our adherence to regulations like <Regulation>.",
        "cut": "3.1%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-AM-ACC-02",
        "heading": "A2 Rule-base edit",
        "sentence": "A high business risk. Weak or shared admin access to the appliance lets an attacker disable the very control meant to stop malware. This has been seen in the real world \u2014 the Colonial Pipeline intrusion began with one account that had no MFA. It also affects our adherence to regulations like <Regulation>.",
        "cut": "1.0%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-AM-ACC-03",
        "heading": "A2 Rule-base edit",
        "sentence": "A high business risk. Weak or shared admin access to the appliance lets an attacker disable the very control meant to stop malware. This has been seen in the real world \u2014 the Colonial Pipeline intrusion began with one account that had no MFA. It also affects our adherence to regulations like <Regulation>.",
        "cut": "1.3%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-AM-LOG-01",
        "heading": "A7 Logging & telemetry",
        "sentence": "A high business risk. Without logs, alerting and response, a malware intrusion runs undetected for months and the SOC is blind. This has been seen in the real world \u2014 the SolarWinds Sunburst campaign dwelled undetected in thousands of networks for months before discovery. It also affects our adherence to regulations like <Regulation>.",
        "cut": "1.6%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-AM-LOG-02",
        "heading": "A7 Logging & telemetry",
        "sentence": "A high business risk. Without logs, alerting and response, a malware intrusion runs undetected for months and the SOC is blind. This has been seen in the real world \u2014 the SolarWinds Sunburst campaign dwelled undetected in thousands of networks for months before discovery. It also affects our adherence to regulations like <Regulation>.",
        "cut": "1.9%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-AM-LOG-06",
        "heading": "A7 Logging & telemetry",
        "sentence": "A high business risk. Without logs, alerting and response, a malware intrusion runs undetected for months and the SOC is blind. This has been seen in the real world \u2014 the SolarWinds Sunburst campaign dwelled undetected in thousands of networks for months before discovery. It also affects our adherence to regulations like <Regulation>.",
        "cut": "2.2%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-AM-LOG-07",
        "heading": "A7 Logging & telemetry",
        "sentence": "A high business risk. Without logs, alerting and response, a malware intrusion runs undetected for months and the SOC is blind. This has been seen in the real world \u2014 the SolarWinds Sunburst campaign dwelled undetected in thousands of networks for months before discovery. It also affects our adherence to regulations like <Regulation>.",
        "cut": "2.5%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-AM-ACC-05",
        "heading": "A2 Rule-base edit",
        "sentence": "A high business risk. Physical access to the appliance lets an intruder console, serial-reset or power-cycle the device and bypass every logical control that protects it. This has been seen in the real world \u2014 physical-access and insider attacks have reset or cloned security appliances that RBAC and MFA alone could not stop. It also affects our adherence to regulations like <Regulation>.",
        "cut": "2.8%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-AM-ARCH-06",
        "heading": "B1 Segmentation & zoning",
        "sentence": "A high business risk. Without redundant power inside the appliance, a single power-supply failure drops the inline malware control offline and opens an unscanned path. This has been seen in the real world \u2014 NotPetya recovery at Maersk hinged on a single surviving node after the rest were lost. It also affects our adherence to regulations like <Regulation>.",
        "cut": "3.1%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-AM-ARCH-07",
        "heading": "B2 Placement & topology",
        "sentence": "A high business risk. Without an uninterruptible power supply, a voltage spike or outage disables the inline malware control and fails it open. This has been seen in the real world \u2014 data-centre power events have knocked inline inspection offline, leaving traffic unscanned until power returned. It also affects our adherence to regulations like <Regulation>.",
        "cut": "1.0%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-AM-ARCH-08",
        "heading": "B2 Placement & topology",
        "sentence": "A high business risk. Placed on the wrong side of a proxy or NAT, the appliance attributes every detection to the proxy address, so responders cannot find the truly infected host. This has been seen in the real world \u2014 botnets like TrickBot and Emotet kept beaconing while responders chased a single shared IP instead of the compromised endpoint. It also affects our adherence to regulations like <Regulation>.",
        "cut": "1.3%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-AM-ARCH-09",
        "heading": "B1 Segmentation & zoning",
        "sentence": "A high business risk. If the sensor's monitoring interface pairs are not segregated, the security appliance itself can bridge two segments and become the lateral-movement path attackers use. This has been seen in the real world \u2014 WannaCry spread across flat networks in hours by moving laterally between segments that should have been isolated. It also affects our adherence to regulations like <Regulation>.",
        "cut": "1.6%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-AM-ARCH-10",
        "heading": "B2 Placement & topology",
        "sentence": "A high business risk. A one-directional or lossy SPAN/TAP feed silently blinds the malware sensor, so threats cross the network on traffic it never sees. This has been seen in the real world \u2014 WannaCry crossed networks in hours on traffic that mis-configured mirror ports never delivered to the sensor. It also affects our adherence to regulations like <Regulation>.",
        "cut": "1.9%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-IPS-ARCH-02",
        "heading": "B1 Segmentation & zoning",
        "sentence": "A high business risk. An IPS in the wrong position or mode sees the wrong traffic and misses attacks it should block. This has been exploited in the real world \u2014 state-linked actors mass-exploited unpatched edge network devices to break into enterprise networks. It also affects our adherence to regulations like <Regulation>.",
        "cut": "2.2%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-IPS-ARCH-03",
        "heading": "B2 Placement & topology",
        "sentence": "A high business risk. An IPS in the wrong position or mode sees the wrong traffic and misses attacks it should block. This has been exploited in the real world \u2014 state-linked actors mass-exploited unpatched edge network devices to break into enterprise networks. It also affects our adherence to regulations like <Regulation>.",
        "cut": "2.5%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-IPS-ARCH-04",
        "heading": "B1 Segmentation & zoning",
        "sentence": "A high business risk. Unpatched, exploitable services are attacked within days of a flaw going public \u2014 this is exactly what IPS signatures stop. This has been exploited in the real world \u2014 worms like WannaCry spread via the EternalBlue exploit, and Log4Shell was mass-exploited within days of disclosure. It also affects our adherence to regulations like <Regulation>.",
        "cut": "2.8%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-IPS-ARCH-05",
        "heading": "B1 Segmentation & zoning",
        "sentence": "A high business risk. Unpatched, exploitable services are attacked within days of a flaw going public \u2014 this is exactly what IPS signatures stop. This has been exploited in the real world \u2014 worms like WannaCry spread via the EternalBlue exploit, and Log4Shell was mass-exploited within days of disclosure. It also affects our adherence to regulations like <Regulation>.",
        "cut": "3.1%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-IPS-ARCH-06",
        "heading": "B1 Segmentation & zoning",
        "sentence": "A high business risk. Volumetric and protocol floods knock services offline when the sensor can't absorb or filter them. This has been exploited in the real world \u2014 the Mirai botnet's DDoS knocked Dyn \u2014 and with it Twitter, Netflix and Reddit \u2014 offline. It also affects our adherence to regulations like <Regulation>.",
        "cut": "1.0%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-IPS-ARCH-07",
        "heading": "B2 Placement & topology",
        "sentence": "A high business risk. Volumetric and protocol floods knock services offline when the sensor can't absorb or filter them. This has been exploited in the real world \u2014 the Mirai botnet's DDoS knocked Dyn \u2014 and with it Twitter, Netflix and Reddit \u2014 offline. It also affects our adherence to regulations like <Regulation>.",
        "cut": "1.3%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-IPS-ARCH-08",
        "heading": "B2 Placement & topology",
        "sentence": "A high business risk. Volumetric and protocol floods knock services offline when the sensor can't absorb or filter them. This has been exploited in the real world \u2014 the Mirai botnet's DDoS knocked Dyn \u2014 and with it Twitter, Netflix and Reddit \u2014 offline. It also affects our adherence to regulations like <Regulation>.",
        "cut": "1.6%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-IPS-SYS-02",
        "heading": "A3 Security-profile tuning",
        "sentence": "A high business risk. Unpatched, exploitable services are attacked within days of a flaw going public \u2014 this is exactly what IPS signatures stop. This has been exploited in the real world \u2014 worms like WannaCry spread via the EternalBlue exploit, and Log4Shell was mass-exploited within days of disclosure. It also affects our adherence to regulations like <Regulation>.",
        "cut": "1.9%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-IPS-SEC-05",
        "heading": "A3 Security-profile tuning",
        "sentence": "A high business risk. Attackers use evasion and protocol tricks to bypass inspection that isn't hardened against them. Left unaddressed it is a directly exploitable weakness. It also affects our adherence to regulations like <Regulation>.",
        "cut": "2.2%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-IPS-SEC-07",
        "heading": "A3 Security-profile tuning",
        "sentence": "A high business risk. Compromised hosts beacon out to command-and-control when malicious destinations aren't blocked. This has been exploited in the real world \u2014 the SolarWinds Sunburst backdoor used covert command-and-control to reach thousands of networks. It also affects our adherence to regulations like <Regulation>.",
        "cut": "2.5%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-IPS-SEC-08",
        "heading": "A3 Security-profile tuning",
        "sentence": "A high business risk. Volumetric and protocol floods knock services offline when the sensor can't absorb or filter them. This has been exploited in the real world \u2014 the Mirai botnet's DDoS knocked Dyn \u2014 and with it Twitter, Netflix and Reddit \u2014 offline. It also affects our adherence to regulations like <Regulation>.",
        "cut": "2.8%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-IPS-SEC-10",
        "heading": "A3 Security-profile tuning",
        "sentence": "A high business risk. Compromised hosts beacon out to command-and-control when malicious destinations aren't blocked. This has been exploited in the real world \u2014 the SolarWinds Sunburst backdoor used covert command-and-control to reach thousands of networks. It also affects our adherence to regulations like <Regulation>.",
        "cut": "3.1%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-IPS-SEC-11",
        "heading": "A3 Security-profile tuning",
        "sentence": "A high business risk. Attackers use evasion and protocol tricks to bypass inspection that isn't hardened against them. Left unaddressed it is a directly exploitable weakness. It also affects our adherence to regulations like <Regulation>.",
        "cut": "1.0%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-IPS-SEC-12",
        "heading": "A3 Security-profile tuning",
        "sentence": "A high business risk. Unpatched, exploitable services are attacked within days of a flaw going public \u2014 this is exactly what IPS signatures stop. This has been exploited in the real world \u2014 worms like WannaCry spread via the EternalBlue exploit, and Log4Shell was mass-exploited within days of disclosure. It also affects our adherence to regulations like <Regulation>.",
        "cut": "1.3%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-IPS-SEC-14",
        "heading": "A3 Security-profile tuning",
        "sentence": "A high business risk. Unpatched, exploitable services are attacked within days of a flaw going public \u2014 this is exactly what IPS signatures stop. This has been exploited in the real world \u2014 worms like WannaCry spread via the EternalBlue exploit, and Log4Shell was mass-exploited within days of disclosure. It also affects our adherence to regulations like <Regulation>.",
        "cut": "1.6%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-IPS-SEC-15",
        "heading": "A3 Security-profile tuning",
        "sentence": "A high business risk. Unpatched, exploitable services are attacked within days of a flaw going public \u2014 this is exactly what IPS signatures stop. This has been exploited in the real world \u2014 worms like WannaCry spread via the EternalBlue exploit, and Log4Shell was mass-exploited within days of disclosure. It also affects our adherence to regulations like <Regulation>.",
        "cut": "1.9%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-IPS-SSL-01",
        "heading": "A3 Security-profile tuning",
        "sentence": "A high business risk. Threats hide inside encrypted traffic and pass uninspected when TLS isn't decrypted. Left unaddressed it is a directly exploitable weakness. It also affects our adherence to regulations like <Regulation>.",
        "cut": "2.2%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-IPS-ACC-01",
        "heading": "A3 Security-profile tuning",
        "sentence": "A high business risk. Weak or shared admin access lets an attacker seize the security control itself. This has been exploited in the real world \u2014 the Colonial Pipeline attack began with a single account that had no MFA. It also affects our adherence to regulations like <Regulation>.",
        "cut": "2.5%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-IPS-ACC-02",
        "heading": "A3 Security-profile tuning",
        "sentence": "A high business risk. Weak or shared admin access lets an attacker seize the security control itself. This has been exploited in the real world \u2014 the Colonial Pipeline attack began with a single account that had no MFA. It also affects our adherence to regulations like <Regulation>.",
        "cut": "2.8%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-IPS-ACC-03",
        "heading": "A3 Security-profile tuning",
        "sentence": "A high business risk. Weak or shared admin access lets an attacker seize the security control itself. This has been exploited in the real world \u2014 the Colonial Pipeline attack began with a single account that had no MFA. It also affects our adherence to regulations like <Regulation>.",
        "cut": "3.1%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-IPS-ACC-04",
        "heading": "A3 Security-profile tuning",
        "sentence": "A high business risk. Weak or shared admin access lets an attacker seize the security control itself. This has been exploited in the real world \u2014 the Colonial Pipeline attack began with a single account that had no MFA. It also affects our adherence to regulations like <Regulation>.",
        "cut": "1.0%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-IPS-ACC-05",
        "heading": "A3 Security-profile tuning",
        "sentence": "A high business risk. Cleartext management protocols and unhardened services hand attackers the device. This has been exploited in the real world \u2014 the Mirai botnet hijacked devices left on open management protocols with default credentials. It also affects our adherence to regulations like <Regulation>.",
        "cut": "1.3%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-IPS-ACC-06",
        "heading": "A3 Security-profile tuning",
        "sentence": "A high business risk. Weak or shared admin access lets an attacker seize the security control itself. This has been exploited in the real world \u2014 the Colonial Pipeline attack began with a single account that had no MFA. It also affects our adherence to regulations like <Regulation>.",
        "cut": "1.6%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-IPS-ACC-08",
        "heading": "A3 Security-profile tuning",
        "sentence": "A high business risk. Cleartext management protocols and unhardened services hand attackers the device. This has been exploited in the real world \u2014 the Mirai botnet hijacked devices left on open management protocols with default credentials. It also affects our adherence to regulations like <Regulation>.",
        "cut": "1.9%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-IPS-ACC-09",
        "heading": "A3 Security-profile tuning",
        "sentence": "A high business risk. Weak or shared admin access lets an attacker seize the security control itself. This has been exploited in the real world \u2014 the Colonial Pipeline attack began with a single account that had no MFA. It also affects our adherence to regulations like <Regulation>.",
        "cut": "2.2%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-IPS-ACC-10",
        "heading": "A3 Security-profile tuning",
        "sentence": "A high business risk. Weak or shared admin access lets an attacker seize the security control itself. This has been exploited in the real world \u2014 the Colonial Pipeline attack began with a single account that had no MFA. It also affects our adherence to regulations like <Regulation>.",
        "cut": "2.5%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-IPS-ACC-11",
        "heading": "A3 Security-profile tuning",
        "sentence": "A high business risk. Weak or shared admin access lets an attacker seize the security control itself. This has been exploited in the real world \u2014 the Colonial Pipeline attack began with a single account that had no MFA. It also affects our adherence to regulations like <Regulation>.",
        "cut": "2.8%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-IPS-ACC-12",
        "heading": "A3 Security-profile tuning",
        "sentence": "A high business risk. Cleartext management protocols and unhardened services hand attackers the device. This has been exploited in the real world \u2014 the Mirai botnet hijacked devices left on open management protocols with default credentials. It also affects our adherence to regulations like <Regulation>.",
        "cut": "3.1%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-IPS-URL-01",
        "heading": "A3 Security-profile tuning",
        "sentence": "A medium business risk. Compromised hosts beacon out to command-and-control when malicious destinations aren't blocked. This has been exploited in the real world \u2014 the SolarWinds Sunburst backdoor used covert command-and-control to reach thousands of networks. It also affects our adherence to regulations like <Regulation>.",
        "cut": "1.0%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-IPS-SEC-16",
        "heading": "A3 Security-profile tuning",
        "sentence": "A high business risk. Attackers use evasion and protocol tricks to bypass inspection that isn't hardened against them. Left unaddressed it is a directly exploitable weakness. It also affects our adherence to regulations like <Regulation>.",
        "cut": "1.3%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-IPS-SSL-02",
        "heading": "A3 Security-profile tuning",
        "sentence": "A high business risk. Threats hide inside encrypted traffic and pass uninspected when TLS isn't decrypted. Left unaddressed it is a directly exploitable weakness. It also affects our adherence to regulations like <Regulation>.",
        "cut": "1.6%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-IPS-SEC-17",
        "heading": "A3 Security-profile tuning",
        "sentence": "A high business risk. Unpatched, exploitable services are attacked within days of a flaw going public \u2014 this is exactly what IPS signatures stop. This has been exploited in the real world \u2014 worms like WannaCry spread via the EternalBlue exploit, and Log4Shell was mass-exploited within days of disclosure. It also affects our adherence to regulations like <Regulation>.",
        "cut": "1.9%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-IPS-ACC-13",
        "heading": "A3 Security-profile tuning",
        "sentence": "A high business risk. Weak or shared admin access lets an attacker seize the security control itself. This has been exploited in the real world \u2014 the Colonial Pipeline attack began with a single account that had no MFA. It also affects our adherence to regulations like <Regulation>.",
        "cut": "2.2%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-IPS-ACC-14",
        "heading": "A3 Security-profile tuning",
        "sentence": "A high business risk. Weak or shared admin access lets an attacker seize the security control itself. This has been exploited in the real world \u2014 the Colonial Pipeline attack began with a single account that had no MFA. It also affects our adherence to regulations like <Regulation>.",
        "cut": "2.5%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-IPS-SYS-09",
        "heading": "A3 Security-profile tuning",
        "sentence": "A high business risk. Unpatched, exploitable services are attacked within days of a flaw going public \u2014 this is exactly what IPS signatures stop. This has been exploited in the real world \u2014 worms like WannaCry spread via the EternalBlue exploit, and Log4Shell was mass-exploited within days of disclosure. It also affects our adherence to regulations like <Regulation>.",
        "cut": "2.8%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-MSEG-ARCH-03",
        "heading": "B2 Placement & topology",
        "sentence": "A high business risk. Without enforced east-west segmentation, an attacker who lands on one workload can pivot freely across a flat internal network to reach crown-jewel systems. This has been seen in the real world - the Target breach began at an HVAC vendor and pivoted across a flat network to the payment systems; NotPetya spread laterally across entire enterprises in minutes. It also affects our adherence to regulations like <Regulation>.",
        "cut": "3.1%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-MSEG-ARCH-04",
        "heading": "B1 Segmentation & zoning",
        "sentence": "A high business risk. Without resilient backup and recovery of the policy engine, an outage or attack on the controller drops enforcement and leaves workloads exposed. This has been seen in the real world - NotPetya destroyed Maersk's systems, which recovered only because one domain-controller backup survived by chance. It also affects our adherence to regulations like <Regulation>.",
        "cut": "1.0%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-MSEG-POL-02",
        "heading": "B1 Segmentation & zoning",
        "sentence": "A high business risk. Without enforced east-west segmentation, an attacker who lands on one workload can pivot freely across a flat internal network to reach crown-jewel systems. This has been seen in the real world - the Target breach began at an HVAC vendor and pivoted across a flat network to the payment systems; NotPetya spread laterally across entire enterprises in minutes. It also affects our adherence to regulations like <Regulation>.",
        "cut": "1.3%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-MSEG-POL-03",
        "heading": "B1 Segmentation & zoning",
        "sentence": "A high business risk. Without enforced east-west segmentation, an attacker who lands on one workload can pivot freely across a flat internal network to reach crown-jewel systems. This has been seen in the real world - the Target breach began at an HVAC vendor and pivoted across a flat network to the payment systems; NotPetya spread laterally across entire enterprises in minutes. It also affects our adherence to regulations like <Regulation>.",
        "cut": "1.6%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-MSEG-POL-05",
        "heading": "B1 Segmentation & zoning",
        "sentence": "A high business risk. Without enforced east-west segmentation, an attacker who lands on one workload can pivot freely across a flat internal network to reach crown-jewel systems. This has been seen in the real world - the Target breach began at an HVAC vendor and pivoted across a flat network to the payment systems; NotPetya spread laterally across entire enterprises in minutes. It also affects our adherence to regulations like <Regulation>.",
        "cut": "1.9%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-MSEG-IDN-01",
        "heading": "B1 Segmentation & zoning",
        "sentence": "A high business risk. Weak or shared access to the segmentation control plane lets an attacker seize the policy engine itself and switch off the segmentation. This has been seen in the real world - the Colonial Pipeline intrusion began with a single account that had no MFA. It also affects our adherence to regulations like <Regulation>.",
        "cut": "2.2%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-MSEG-PROTO-01",
        "heading": "B1 Segmentation & zoning",
        "sentence": "A high business risk. Leaving risky east-west protocols (SMB, RDP, WMI) open between workloads gives self-propagating malware the ports it needs to spread. This has been seen in the real world - WannaCry and NotPetya wormed across internal networks over open SMB, and Target's attackers moved laterally to the point-of-sale estate. It also affects our adherence to regulations like <Regulation>.",
        "cut": "2.5%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-MSEG-PROTO-03",
        "heading": "B1 Segmentation & zoning",
        "sentence": "A high business risk. Leaving risky east-west protocols (SMB, RDP, WMI) open between workloads gives self-propagating malware the ports it needs to spread. This has been seen in the real world - WannaCry and NotPetya wormed across internal networks over open SMB, and Target's attackers moved laterally to the point-of-sale estate. It also affects our adherence to regulations like <Regulation>.",
        "cut": "2.8%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-MSEG-PROTO-04",
        "heading": "B1 Segmentation & zoning",
        "sentence": "A high business risk. Leaving risky east-west protocols (SMB, RDP, WMI) open between workloads gives self-propagating malware the ports it needs to spread. This has been seen in the real world - WannaCry and NotPetya wormed across internal networks over open SMB, and Target's attackers moved laterally to the point-of-sale estate. It also affects our adherence to regulations like <Regulation>.",
        "cut": "3.1%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-MSEG-PROTO-06",
        "heading": "B1 Segmentation & zoning",
        "sentence": "A high business risk. Leaving risky east-west protocols (SMB, RDP, WMI) open between workloads gives self-propagating malware the ports it needs to spread. This has been seen in the real world - WannaCry and NotPetya wormed across internal networks over open SMB, and Target's attackers moved laterally to the point-of-sale estate. It also affects our adherence to regulations like <Regulation>.",
        "cut": "1.0%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-MSEG-MGMT-01",
        "heading": "B1 Segmentation & zoning",
        "sentence": "A high business risk. Weak or shared access to the segmentation control plane lets an attacker seize the policy engine itself and switch off the segmentation. This has been seen in the real world - the Colonial Pipeline intrusion began with a single account that had no MFA. It also affects our adherence to regulations like <Regulation>.",
        "cut": "1.3%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-MSEG-MGMT-02",
        "heading": "B1 Segmentation & zoning",
        "sentence": "A high business risk. Weak or shared access to the segmentation control plane lets an attacker seize the policy engine itself and switch off the segmentation. This has been seen in the real world - the Colonial Pipeline intrusion began with a single account that had no MFA. It also affects our adherence to regulations like <Regulation>.",
        "cut": "1.6%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-MSEG-MGMT-03",
        "heading": "B1 Segmentation & zoning",
        "sentence": "A high business risk. Weak or shared access to the segmentation control plane lets an attacker seize the policy engine itself and switch off the segmentation. This has been seen in the real world - the Colonial Pipeline intrusion began with a single account that had no MFA. It also affects our adherence to regulations like <Regulation>.",
        "cut": "1.9%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-MSEG-VIS-01",
        "heading": "B1 Segmentation & zoning",
        "sentence": "A high business risk. Without a map of real application flows, segmentation policy is guesswork and blind spots let lateral movement go unseen. This has been seen in the real world - Target's attackers moved undetected across a flat network because east-west traffic was neither mapped nor constrained. It also affects our adherence to regulations like <Regulation>.",
        "cut": "2.2%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-MSEG-VIS-02",
        "heading": "B1 Segmentation & zoning",
        "sentence": "A high business risk. Without a map of real application flows, segmentation policy is guesswork and blind spots let lateral movement go unseen. This has been seen in the real world - Target's attackers moved undetected across a flat network because east-west traffic was neither mapped nor constrained. It also affects our adherence to regulations like <Regulation>.",
        "cut": "2.5%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-MSEG-SYS-01",
        "heading": "B1 Segmentation & zoning",
        "sentence": "A high business risk. Ungoverned or stale segmentation rules quietly drift into permissive 'any-any' gaps that reopen the lateral-movement paths the control was meant to close. Left unaddressed it is a directly exploitable weakness. It also affects our adherence to regulations like <Regulation>.",
        "cut": "2.8%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-MSEG-SYS-04",
        "heading": "B1 Segmentation & zoning",
        "sentence": "A high business risk. Weak or shared access to the segmentation control plane lets an attacker seize the policy engine itself and switch off the segmentation. This has been seen in the real world - the Colonial Pipeline intrusion began with a single account that had no MFA. It also affects our adherence to regulations like <Regulation>.",
        "cut": "3.1%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-MSEG-PROC-03",
        "heading": "B1 Segmentation & zoning",
        "sentence": "A high business risk. Without resilient backup and recovery of the policy engine, an outage or attack on the controller drops enforcement and leaves workloads exposed. This has been seen in the real world - NotPetya destroyed Maersk's systems, which recovered only because one domain-controller backup survived by chance. It also affects our adherence to regulations like <Regulation>.",
        "cut": "1.0%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-MSEG-PROC-04",
        "heading": "B1 Segmentation & zoning",
        "sentence": "A high business risk. Without resilient backup and recovery of the policy engine, an outage or attack on the controller drops enforcement and leaves workloads exposed. This has been seen in the real world - NotPetya destroyed Maersk's systems, which recovered only because one domain-controller backup survived by chance. It also affects our adherence to regulations like <Regulation>.",
        "cut": "1.3%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-MSEG-SOC-01",
        "heading": "B1 Segmentation & zoning",
        "sentence": "A high business risk. Without east-west flow logs and alerting, lateral movement runs undetected for months and the team is blind to the spread. This has been seen in the real world - Salt Typhoon lurked inside US telecom networks for an extended period before discovery. It also affects our adherence to regulations like <Regulation>.",
        "cut": "1.6%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-MSEG-SOC-03",
        "heading": "B1 Segmentation & zoning",
        "sentence": "A high business risk. Without east-west flow logs and alerting, lateral movement runs undetected for months and the team is blind to the spread. This has been seen in the real world - Salt Typhoon lurked inside US telecom networks for an extended period before discovery. It also affects our adherence to regulations like <Regulation>.",
        "cut": "1.9%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-MSEG-SOC-04",
        "heading": "B1 Segmentation & zoning",
        "sentence": "A high business risk. Without east-west flow logs and alerting, lateral movement runs undetected for months and the team is blind to the spread. This has been seen in the real world - Salt Typhoon lurked inside US telecom networks for an extended period before discovery. It also affects our adherence to regulations like <Regulation>.",
        "cut": "2.2%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-MSEG-SOC-05",
        "heading": "B1 Segmentation & zoning",
        "sentence": "A high business risk. Without east-west flow logs and alerting, lateral movement runs undetected for months and the team is blind to the spread. This has been seen in the real world - Salt Typhoon lurked inside US telecom networks for an extended period before discovery. It also affects our adherence to regulations like <Regulation>.",
        "cut": "2.5%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-MSEG-VIS-04",
        "heading": "B1 Segmentation & zoning",
        "sentence": "A high business risk. Without a map of real application flows, segmentation policy is guesswork and blind spots let lateral movement go unseen. This has been seen in the real world - Target's attackers moved undetected across a flat network because east-west traffic was neither mapped nor constrained. It also affects our adherence to regulations like <Regulation>.",
        "cut": "2.8%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-MSEG-POL-07",
        "heading": "B1 Segmentation & zoning",
        "sentence": "A high business risk. Without a map of real application flows, segmentation policy is guesswork and blind spots let lateral movement go unseen. This has been seen in the real world - Target's attackers moved undetected across a flat network because east-west traffic was neither mapped nor constrained. It also affects our adherence to regulations like <Regulation>.",
        "cut": "3.1%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-MSEG-SYS-05",
        "heading": "B1 Segmentation & zoning",
        "sentence": "A high business risk. Without enforced east-west segmentation, an attacker who lands on one workload can pivot freely across a flat internal network to reach crown-jewel systems. This has been seen in the real world - the Target breach began at an HVAC vendor and pivoted across a flat network to the payment systems; NotPetya spread laterally across entire enterprises in minutes. It also affects our adherence to regulations like <Regulation>.",
        "cut": "1.0%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-MSEG-IDN-03",
        "heading": "B1 Segmentation & zoning",
        "sentence": "A high business risk. Weak or shared access to the segmentation control plane lets an attacker seize the policy engine itself and switch off the segmentation. This has been seen in the real world - the Colonial Pipeline intrusion began with a single account that had no MFA. It also affects our adherence to regulations like <Regulation>.",
        "cut": "1.3%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-MSEG-PROTO-07",
        "heading": "B1 Segmentation & zoning",
        "sentence": "A high business risk. Leaving risky east-west protocols (SMB, RDP, WMI) open between workloads gives self-propagating malware the ports it needs to spread. This has been seen in the real world - WannaCry and NotPetya wormed across internal networks over open SMB, and Target's attackers moved laterally to the point-of-sale estate. It also affects our adherence to regulations like <Regulation>.",
        "cut": "1.6%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-MSEG-POL-08",
        "heading": "B1 Segmentation & zoning",
        "sentence": "A high business risk. Without enforced east-west segmentation, an attacker who lands on one workload can pivot freely across a flat internal network to reach crown-jewel systems. This has been seen in the real world - the Target breach began at an HVAC vendor and pivoted across a flat network to the payment systems; NotPetya spread laterally across entire enterprises in minutes. It also affects our adherence to regulations like <Regulation>.",
        "cut": "1.9%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-MSEG-SOC-08",
        "heading": "B1 Segmentation & zoning",
        "sentence": "A high business risk. Without east-west flow logs and alerting, lateral movement runs undetected for months and the team is blind to the spread. This has been seen in the real world - Salt Typhoon lurked inside US telecom networks for an extended period before discovery. It also affects our adherence to regulations like <Regulation>.",
        "cut": "2.2%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-NAC-ARCH-01",
        "heading": "B2 Placement & topology",
        "sentence": "A high business risk. A NAC outage without HA either fails access open (no control) or fails closed (business outage).",
        "cut": "2.5%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-NAC-ARCH-03",
        "heading": "B2 Placement & topology",
        "sentence": "A high business risk. A NAC console reachable from user VLANs is a high-value target that governs all access.",
        "cut": "2.8%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-NAC-ARCH-04",
        "heading": "B1 Segmentation & zoning",
        "sentence": "A high business risk. An undefined failure mode means an outage silently drops all access control or all connectivity.",
        "cut": "3.1%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-NAC-AUTH-01",
        "heading": "A2 Rule-base edit",
        "sentence": "A high business risk. Without 802.1X, any device plugging in gets network access with no identity check.",
        "cut": "1.0%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-NAC-AUTH-02",
        "heading": "A2 Rule-base edit",
        "sentence": "A high business risk. Password-based EAP exposes credentials to cracking and relay; EAP-TLS removes the shared-secret weakness.",
        "cut": "1.3%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-NAC-AUTH-03",
        "heading": "A2 Rule-base edit",
        "sentence": "A high business risk. An open MAB fallback lets an attacker spoof a known MAC and skip authentication entirely.",
        "cut": "1.6%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-NAC-PROFILE-01",
        "heading": "A2 Rule-base edit",
        "sentence": "A high business risk. Without profiling, unmanaged and rogue devices are indistinguishable from trusted ones.",
        "cut": "1.9%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-NAC-PROFILE-03",
        "heading": "A2 Rule-base edit",
        "sentence": "A high business risk. Without anomaly detection, an attacker spoofs a trusted device's identity to gain its access.",
        "cut": "2.2%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-NAC-POSTURE-01",
        "heading": "A2 Rule-base edit",
        "sentence": "A high business risk. Without posture checks, an infected or non-compliant device connects straight into the network.",
        "cut": "2.5%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-NAC-POSTURE-03",
        "heading": "A2 Rule-base edit",
        "sentence": "A high business risk. Posture assessment without enforcement is theatre \u2014 non-compliant devices still get in.",
        "cut": "2.8%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-NAC-POLICY-01",
        "heading": "A1 Feature enablement",
        "sentence": "A high business risk. A flat permit policy lets any authenticated device reach the whole network.",
        "cut": "3.1%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-NAC-POLICY-02",
        "heading": "A1 Feature enablement",
        "sentence": "A high business risk. Without dynamic authorization, every endpoint lands in the same broad segment regardless of trust.",
        "cut": "1.0%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-NAC-POLICY-04",
        "heading": "A1 Feature enablement",
        "sentence": "A high business risk. Without default-deny, an unknown or rogue device gets access before it is ever evaluated.",
        "cut": "1.3%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-NAC-SEG-01",
        "heading": "A2 Rule-base edit",
        "sentence": "A high business risk. Without group-based segmentation, a compromised IoT/guest device can move laterally to corporate.",
        "cut": "1.6%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-NAC-SEG-02",
        "heading": "A2 Rule-base edit",
        "sentence": "A high business risk. Without CoA, a quarantine or policy change never reaches an already-connected attacker.",
        "cut": "1.9%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-NAC-INTEG-02",
        "heading": "A2 Rule-base edit",
        "sentence": "A high business risk. Without automated containment, a flagged compromised device stays on the network during response.",
        "cut": "2.2%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-NAC-INTEG-03",
        "heading": "A2 Rule-base edit",
        "sentence": "A high business risk. Raw NAC logs are never turned into detections for credential attacks or rogue onboarding.",
        "cut": "2.5%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-NAC-CERT-02",
        "heading": "A2 Rule-base edit",
        "sentence": "A high business risk. Without client validation of the server cert, an evil-twin harvests credentials by impersonating the NAC.",
        "cut": "2.8%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-NAC-SYS-03",
        "heading": "A6 Platform hardening",
        "sentence": "A high business risk. Left-on services and open ports are easy footholds on the NAC platform.",
        "cut": "3.1%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-NAC-ACC-01",
        "heading": "A2 Rule-base edit",
        "sentence": "A high business risk. A stolen NAC admin credential without MFA lets an attacker rewrite every access policy.",
        "cut": "1.0%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-NAC-ACC-02",
        "heading": "A2 Rule-base edit",
        "sentence": "A high business risk. Over-broad or shared super-admin use lets any operator alter the whole access policy unaccountably.",
        "cut": "1.3%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-NAC-ACC-03",
        "heading": "A2 Rule-base edit",
        "sentence": "A high business risk. Default or shared NAC admin accounts remove accountability and are the first tried.",
        "cut": "1.6%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-NAC-SOC-01",
        "heading": "A2 Rule-base edit",
        "sentence": "A high business risk. Without NAC logs, credential attacks, MAB abuse and rogue onboarding run undetected.",
        "cut": "1.9%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-NAC-SOC-03",
        "heading": "A2 Rule-base edit",
        "sentence": "A high business risk. NAC alerts that stay on the appliance are invisible to the SOC.",
        "cut": "2.2%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-NAC-PROC-02",
        "heading": "A2 Rule-base edit",
        "sentence": "A high business risk. A failure loses the NAC policy with no quick restore, dropping all access control.",
        "cut": "2.5%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-NAC-ACC-05",
        "heading": "A2 Rule-base edit",
        "sentence": "A medium business risk. An unattended, still-authenticated admin console lets anyone at the keyboard rewrite every access policy.",
        "cut": "2.8%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-NAC-SYS-06",
        "heading": "A6 Platform hardening",
        "sentence": "A high business risk. Without connection and rate limits a connection flood can exhaust the NAC and drop access control for everyone.",
        "cut": "3.1%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-NAC-AUTH-07",
        "heading": "A2 Rule-base edit",
        "sentence": "A medium business risk. Unsuppressed repeat-failure clients flood the auth service and can exhaust it, dropping legitimate authentications.",
        "cut": "1.0%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-NGFW-IDN-01",
        "heading": "A5 Identity integration",
        "sentence": "A High business risk. Without MFA, a single stolen or phished password is enough to log in as an administrator. This has been exploited in the real world \u2014 The Snowflake breaches (~165 organisations) succeeded purely because accounts lacked MFA. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
        "cut": "1.3%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-NGFW-IDN-02",
        "heading": "A5 Identity integration",
        "sentence": "A High business risk. Weak or never-locked passwords fall to brute-force and password-spraying (ATT&CK T1110). This has been exploited in the real world \u2014 In 2024, the Russian state group Midnight Blizzard (APT29) used password spraying to breach Microsoft's corporate email. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
        "cut": "1.6%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-NGFW-IDN-28",
        "heading": "A5 Identity integration",
        "sentence": "A High business risk. A default or built-in account is publicly documented, so an attacker can log straight in and take full control. This has been exploited in the real world \u2014 The Mirai botnet hijacked hundreds of thousands of devices left on open Telnet with default credentials. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
        "cut": "1.9%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-NGFW-POL-17",
        "heading": "A2 Rule-base edit",
        "sentence": "A High business risk. Loose, unused or mis-ordered rules silently open paths that attackers find by scanning. Left unaddressed it is a directly exploitable weakness. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
        "cut": "2.2%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-NGFW-POL-23",
        "heading": "A2 Rule-base edit",
        "sentence": "A High business risk. A gap here weakens the firewall's protection and gives attackers an opening. This has been exploited in the real world \u2014 In 2023\u201324, state-linked actors mass-exploited unpatched Ivanti, Fortinet and Cisco edge appliances to break into government and enterprise networks. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
        "cut": "2.5%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-NGFW-POL-25",
        "heading": "A2 Rule-base edit",
        "sentence": "A High business risk. A gap here weakens the firewall's protection and gives attackers an opening. This has been exploited in the real world \u2014 In 2023\u201324, state-linked actors mass-exploited unpatched Ivanti, Fortinet and Cisco edge appliances to break into government and enterprise networks. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
        "cut": "2.8%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-NGFW-POL-28",
        "heading": "A2 Rule-base edit",
        "sentence": "A High business risk. A gap here weakens the firewall's protection and gives attackers an opening. This has been exploited in the real world \u2014 In 2023\u201324, state-linked actors mass-exploited unpatched Ivanti, Fortinet and Cisco edge appliances to break into government and enterprise networks. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
        "cut": "3.1%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-NGFW-VFW-07",
        "heading": "A2 Rule-base edit",
        "sentence": "A High business risk. A flat or poorly-isolated network lets an attacker who lands on one host move freely to critical systems (ATT&CK T1021). This has been exploited in the real world \u2014 In the Target breach, attackers crossed a flat network from a vendor link straight into payment systems. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
        "cut": "1.0%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-NGFW-ARCH-26",
        "heading": "A2 Rule-base edit",
        "sentence": "A High business risk. A flat or poorly-isolated network lets an attacker who lands on one host move freely to critical systems (ATT&CK T1021). This has been exploited in the real world \u2014 In the Target breach, attackers crossed a flat network from a vendor link straight into payment systems. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
        "cut": "1.3%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-NGFW-INF-03",
        "heading": "A2 Rule-base edit",
        "sentence": "A High business risk. A gap here weakens the firewall's protection and gives attackers an opening. This has been exploited in the real world \u2014 In 2023\u201324, state-linked actors mass-exploited unpatched Ivanti, Fortinet and Cisco edge appliances to break into government and enterprise networks. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
        "cut": "1.6%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-NGFW-INF-06",
        "heading": "A2 Rule-base edit",
        "sentence": "A High business risk. A gap here weakens the firewall's protection and gives attackers an opening. This has been exploited in the real world \u2014 In 2023\u201324, state-linked actors mass-exploited unpatched Ivanti, Fortinet and Cisco edge appliances to break into government and enterprise networks. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
        "cut": "1.9%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-NGFW-IDN-41",
        "heading": "A5 Identity integration",
        "sentence": "A High risk. Without per-command control and logging, a rogue or compromised admin account can run any command with no approval and leave no trail to catch or investigate it.",
        "cut": "2.2%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-NGFW-ACC-19",
        "heading": "A2 Rule-base edit",
        "sentence": "A High risk. If saved passwords and keys sit in the configuration in readable form, anyone who gets a copy of the config \u2014 a backup or a stolen file \u2014 can read every credential.",
        "cut": "2.5%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-NGFW-LIC-01",
        "heading": "A1 Feature enablement",
        "sentence": "A High risk. When a license lapses, the firewall quietly stops getting new threat signatures and updates \u2014 it keeps running but stops catching new attacks.",
        "cut": "2.8%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-NGFW-VPN-12",
        "heading": "A2 Rule-base edit",
        "sentence": "A High risk. Aggressive Mode exposes the pre-shared-key hash on the wire, letting an attacker capture it and crack the VPN password offline.",
        "cut": "3.1%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-NGFW-IDN-53",
        "heading": "A5 Identity integration",
        "sentence": "A High business risk. Without strong password hashing at rest, a leaked config or backup lets attackers crack weakly hashed admin passwords offline. Cracked admin passwords grant durable control of the firewall. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
        "cut": "1.0%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-NGFW-POL-65",
        "heading": "A2 Rule-base edit",
        "sentence": "A High business risk. Without rate-limiting rules, a flood of connections or bandwidth from abusive sources can exhaust firewall and downstream capacity, causing denial of service. This threatens availability of the protected services. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
        "cut": "1.3%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-NGFW-IDN-56",
        "heading": "A5 Identity integration",
        "sentence": "A High business risk. If the firewall's LDAP/AD bind account holds domain-administrator rights, compromise of the firewall or its stored credentials hands an attacker privileged control of the directory. This turns a firewall compromise into a directory-wide one. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
        "cut": "1.6%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-RTSW-MGMT-02",
        "heading": "A2 Rule-base edit",
        "sentence": "A high business risk. Cleartext or exposed management protocols and unhardened services hand attackers the device itself. This has been seen in the real world - the Mirai botnet hijacked network devices left on open management protocols with default credentials, and Cisco Smart Install has been abused to pull configs and run code on switches left exposed. It also affects our adherence to regulations like <Regulation>.",
        "cut": "1.9%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-RTSW-MGMT-03",
        "heading": "A2 Rule-base edit",
        "sentence": "A high business risk. Cleartext or exposed management protocols and unhardened services hand attackers the device itself. This has been seen in the real world - the Mirai botnet hijacked network devices left on open management protocols with default credentials, and Cisco Smart Install has been abused to pull configs and run code on switches left exposed. It also affects our adherence to regulations like <Regulation>.",
        "cut": "2.2%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-RTSW-MGMT-05",
        "heading": "A2 Rule-base edit",
        "sentence": "A high business risk. Cleartext or exposed management protocols and unhardened services hand attackers the device itself. This has been seen in the real world - the Mirai botnet hijacked network devices left on open management protocols with default credentials, and Cisco Smart Install has been abused to pull configs and run code on switches left exposed. It also affects our adherence to regulations like <Regulation>.",
        "cut": "2.5%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-RTSW-MGMT-06",
        "heading": "A2 Rule-base edit",
        "sentence": "A high business risk. Cleartext or exposed management protocols and unhardened services hand attackers the device itself. This has been seen in the real world - the Mirai botnet hijacked network devices left on open management protocols with default credentials, and Cisco Smart Install has been abused to pull configs and run code on switches left exposed. It also affects our adherence to regulations like <Regulation>.",
        "cut": "2.8%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-RTSW-MGMT-08",
        "heading": "A2 Rule-base edit",
        "sentence": "A high business risk. Shared, default, or over-privileged admin access lets an intruder seize the switching and routing fabric. This has been seen in the real world - state-linked Salt Typhoon actors moved through telecom provider routers using compromised administrative access. It also affects our adherence to regulations like <Regulation>.",
        "cut": "3.1%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-RTSW-MGMT-09",
        "heading": "A2 Rule-base edit",
        "sentence": "A high business risk. Shared, default, or over-privileged admin access lets an intruder seize the switching and routing fabric. This has been seen in the real world - state-linked Salt Typhoon actors moved through telecom provider routers using compromised administrative access. It also affects our adherence to regulations like <Regulation>.",
        "cut": "1.0%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-RTSW-MGMT-12",
        "heading": "A2 Rule-base edit",
        "sentence": "A high business risk. Cleartext or exposed management protocols and unhardened services hand attackers the device itself. This has been seen in the real world - the Mirai botnet hijacked network devices left on open management protocols with default credentials, and Cisco Smart Install has been abused to pull configs and run code on switches left exposed. It also affects our adherence to regulations like <Regulation>.",
        "cut": "1.3%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-RTSW-MGMT-13",
        "heading": "A2 Rule-base edit",
        "sentence": "A high business risk. Cleartext or exposed management protocols and unhardened services hand attackers the device itself. This has been seen in the real world - the Mirai botnet hijacked network devices left on open management protocols with default credentials, and Cisco Smart Install has been abused to pull configs and run code on switches left exposed. It also affects our adherence to regulations like <Regulation>.",
        "cut": "1.6%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-RTSW-CP-01",
        "heading": "A2 Rule-base edit",
        "sentence": "A high business risk. Unauthenticated routing and an unprotected control plane let an attacker hijack or flood the forwarding path. This has been seen in the real world - BGP route hijacks have redirected large volumes of internet traffic through attacker-controlled networks, and control-plane floods have taken core devices offline. It also affects our adherence to regulations like <Regulation>.",
        "cut": "1.9%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-RTSW-CP-02",
        "heading": "A2 Rule-base edit",
        "sentence": "A high business risk. Unauthenticated routing and an unprotected control plane let an attacker hijack or flood the forwarding path. This has been seen in the real world - BGP route hijacks have redirected large volumes of internet traffic through attacker-controlled networks, and control-plane floods have taken core devices offline. It also affects our adherence to regulations like <Regulation>.",
        "cut": "2.2%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-RTSW-CP-03",
        "heading": "A2 Rule-base edit",
        "sentence": "A high business risk. Unauthenticated routing and an unprotected control plane let an attacker hijack or flood the forwarding path. This has been seen in the real world - BGP route hijacks have redirected large volumes of internet traffic through attacker-controlled networks, and control-plane floods have taken core devices offline. It also affects our adherence to regulations like <Regulation>.",
        "cut": "2.5%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-RTSW-CP-04",
        "heading": "A2 Rule-base edit",
        "sentence": "A high business risk. Unauthenticated routing and an unprotected control plane let an attacker hijack or flood the forwarding path. This has been seen in the real world - BGP route hijacks have redirected large volumes of internet traffic through attacker-controlled networks, and control-plane floods have taken core devices offline. It also affects our adherence to regulations like <Regulation>.",
        "cut": "2.8%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-RTSW-L2-01",
        "heading": "A2 Rule-base edit",
        "sentence": "A high business risk. Without Layer-2 controls an attacker on one port can spoof, poison ARP, or hop VLANs to reach other segments. This has been seen in the real world - VLAN-hopping and ARP/DHCP spoofing are standard techniques for pivoting laterally across a flat switched network. It also affects our adherence to regulations like <Regulation>.",
        "cut": "3.1%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-RTSW-L2-02",
        "heading": "A2 Rule-base edit",
        "sentence": "A high business risk. Without Layer-2 controls an attacker on one port can spoof, poison ARP, or hop VLANs to reach other segments. This has been seen in the real world - VLAN-hopping and ARP/DHCP spoofing are standard techniques for pivoting laterally across a flat switched network. It also affects our adherence to regulations like <Regulation>.",
        "cut": "1.0%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-RTSW-L2-03",
        "heading": "A2 Rule-base edit",
        "sentence": "A high business risk. Without Layer-2 controls an attacker on one port can spoof, poison ARP, or hop VLANs to reach other segments. This has been seen in the real world - VLAN-hopping and ARP/DHCP spoofing are standard techniques for pivoting laterally across a flat switched network. It also affects our adherence to regulations like <Regulation>.",
        "cut": "1.3%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-RTSW-L2-04",
        "heading": "A2 Rule-base edit",
        "sentence": "A high business risk. Without Layer-2 controls an attacker on one port can spoof, poison ARP, or hop VLANs to reach other segments. This has been seen in the real world - VLAN-hopping and ARP/DHCP spoofing are standard techniques for pivoting laterally across a flat switched network. It also affects our adherence to regulations like <Regulation>.",
        "cut": "1.6%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-RTSW-L2-06",
        "heading": "A2 Rule-base edit",
        "sentence": "A high business risk. Without Layer-2 controls an attacker on one port can spoof, poison ARP, or hop VLANs to reach other segments. This has been seen in the real world - VLAN-hopping and ARP/DHCP spoofing are standard techniques for pivoting laterally across a flat switched network. It also affects our adherence to regulations like <Regulation>.",
        "cut": "1.9%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-RTSW-SYS-02",
        "heading": "A6 Platform hardening",
        "sentence": "A high business risk. Devices left on end-of-life or unpatched firmware are exploited soon after a flaw becomes public. This has been seen in the real world - state actors have mass-exploited unpatched edge routers and switches to establish footholds in enterprise networks. It also affects our adherence to regulations like <Regulation>.",
        "cut": "2.2%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-RTSW-SYS-04",
        "heading": "A6 Platform hardening",
        "sentence": "A high business risk. Cleartext or exposed management protocols and unhardened services hand attackers the device itself. This has been seen in the real world - the Mirai botnet hijacked network devices left on open management protocols with default credentials, and Cisco Smart Install has been abused to pull configs and run code on switches left exposed. It also affects our adherence to regulations like <Regulation>.",
        "cut": "2.5%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-RTSW-RES-01",
        "heading": "A2 Rule-base edit",
        "sentence": "A high business risk. With no resilient, restore-tested backups an outage or wipe of a core device leaves the network down and slow to recover. This has been seen in the real world - NotPetya destroyed Maersk's network, which recovered only because one domain controller backup survived by chance. It also affects our adherence to regulations like <Regulation>.",
        "cut": "2.8%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-RTSW-RES-02",
        "heading": "A2 Rule-base edit",
        "sentence": "A high business risk. With no resilient, restore-tested backups an outage or wipe of a core device leaves the network down and slow to recover. This has been seen in the real world - NotPetya destroyed Maersk's network, which recovered only because one domain controller backup survived by chance. It also affects our adherence to regulations like <Regulation>.",
        "cut": "3.1%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-RTSW-RES-03",
        "heading": "A2 Rule-base edit",
        "sentence": "A high business risk. With no resilient, restore-tested backups an outage or wipe of a core device leaves the network down and slow to recover. This has been seen in the real world - NotPetya destroyed Maersk's network, which recovered only because one domain controller backup survived by chance. It also affects our adherence to regulations like <Regulation>.",
        "cut": "1.0%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-RTSW-VPN-01",
        "heading": "A2 Rule-base edit",
        "sentence": "A high business risk. A VPN headend using weak crypto or no MFA is a direct remote entry point into the internal network. This has been seen in the real world - the Colonial Pipeline intrusion began through a remote-access account that had no MFA. It also affects our adherence to regulations like <Regulation>.",
        "cut": "1.3%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-RTSW-VPN-02",
        "heading": "A2 Rule-base edit",
        "sentence": "A high business risk. A VPN headend using weak crypto or no MFA is a direct remote entry point into the internal network. This has been seen in the real world - the Colonial Pipeline intrusion began through a remote-access account that had no MFA. It also affects our adherence to regulations like <Regulation>.",
        "cut": "1.6%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-RTSW-VPN-04",
        "heading": "A2 Rule-base edit",
        "sentence": "A high business risk. A VPN headend using weak crypto or no MFA is a direct remote entry point into the internal network. This has been seen in the real world - the Colonial Pipeline intrusion began through a remote-access account that had no MFA. It also affects our adherence to regulations like <Regulation>.",
        "cut": "1.9%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-RTSW-SOC-01",
        "heading": "A2 Rule-base edit",
        "sentence": "A high business risk. Without logging, flow visibility and alerting, an intrusion in the network core runs undetected for months. This has been seen in the real world - Salt Typhoon actors lurked inside telecom provider networks for an extended period before discovery. It also affects our adherence to regulations like <Regulation>.",
        "cut": "2.2%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-RTSW-SOC-03",
        "heading": "A2 Rule-base edit",
        "sentence": "A high business risk. Without logging, flow visibility and alerting, an intrusion in the network core runs undetected for months. This has been seen in the real world - Salt Typhoon actors lurked inside telecom provider networks for an extended period before discovery. It also affects our adherence to regulations like <Regulation>.",
        "cut": "2.5%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-RTSW-SOC-05",
        "heading": "A2 Rule-base edit",
        "sentence": "A high business risk. Without logging, flow visibility and alerting, an intrusion in the network core runs undetected for months. This has been seen in the real world - Salt Typhoon actors lurked inside telecom provider networks for an extended period before discovery. It also affects our adherence to regulations like <Regulation>.",
        "cut": "2.8%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-RTSW-SOC-06",
        "heading": "A2 Rule-base edit",
        "sentence": "A high business risk. Without logging, flow visibility and alerting, an intrusion in the network core runs undetected for months. This has been seen in the real world - Salt Typhoon actors lurked inside telecom provider networks for an extended period before discovery. It also affects our adherence to regulations like <Regulation>.",
        "cut": "3.1%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-RTSW-NAC-02",
        "heading": "A2 Rule-base edit",
        "sentence": "A high business risk. Without dynamic VLAN/dACL assignment, authenticated users all land in the same broad segment.",
        "cut": "1.0%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-RTSW-NAC-03",
        "heading": "A2 Rule-base edit",
        "sentence": "A high business risk. Unencrypted switch links let an attacker with tap or physical access read or alter traffic in transit.",
        "cut": "1.3%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-RTSW-NAC-04",
        "heading": "A2 Rule-base edit",
        "sentence": "A high business risk. Without group-based (SGT) policy, east-west traffic between endpoints is unrestricted, enabling lateral movement.",
        "cut": "1.6%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-RTSW-CP-06",
        "heading": "A2 Rule-base edit",
        "sentence": "A high business risk. Without RPKI origin validation, a hijacked or leaked BGP prefix can blackhole or intercept traffic.",
        "cut": "1.9%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-RTSW-SDN-01",
        "heading": "A2 Rule-base edit",
        "sentence": "A high business risk. A compromised SDN/fabric controller reconfigures the entire network at once.",
        "cut": "2.2%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-RTSW-SDN-02",
        "heading": "A2 Rule-base edit",
        "sentence": "A high business risk. Unauthenticated or cleartext controller APIs let an attacker push malicious network config.",
        "cut": "2.5%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-RTSW-SDN-03",
        "heading": "A2 Rule-base edit",
        "sentence": "A high business risk. An unsecured VXLAN/EVPN control plane lets an attacker inject routes or cross tenant boundaries.",
        "cut": "2.8%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-RTSW-SDN-04",
        "heading": "A2 Rule-base edit",
        "sentence": "A high business risk. Weak SD-WAN control-plane trust or tunnel crypto lets an attacker join the fabric or intercept WAN traffic.",
        "cut": "3.1%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-RTSW-AUTO-01",
        "heading": "A2 Rule-base edit",
        "sentence": "A high business risk. Cleartext or unauthenticated NETCONF/RESTCONF/gNMI access hands an attacker programmatic control of the device.",
        "cut": "1.0%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-RTSW-AUTO-02",
        "heading": "A2 Rule-base edit",
        "sentence": "A high business risk. Plaintext automation credentials in scripts or repos are a direct path to mass device compromise.",
        "cut": "1.3%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-RTSW-INT-01",
        "heading": "A2 Rule-base edit",
        "sentence": "A high business risk. Without secure boot, tampered or implanted firmware can run undetected on the device.",
        "cut": "1.6%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-RTSW-L2-08",
        "heading": "A2 Rule-base edit",
        "sentence": "A high business risk. Leaving this control unaddressed weakens the network infrastructure and widens exposure.",
        "cut": "1.9%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-RTSW-MGMT-14",
        "heading": "A2 Rule-base edit",
        "sentence": "A high business risk. Cleartext or exposed management protocols and unhardened services hand attackers the device itself. This has been seen in the real world - the Mirai botnet hijacked network devices left on open management protocols with default credentials, and Cisco Smart Install has been abused to pull configs and run code on switches left exposed. It also affects our adherence to regulations like <Regulation>.",
        "cut": "2.2%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-RTSW-MGMT-15",
        "heading": "A2 Rule-base edit",
        "sentence": "A medium business risk. Cleartext or exposed management protocols and unhardened services hand attackers the device itself. This has been seen in the real world - the Mirai botnet hijacked network devices left on open management protocols with default credentials, and Cisco Smart Install has been abused to pull configs and run code on switches left exposed. It also affects our adherence to regulations like <Regulation>.",
        "cut": "2.5%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-RTSW-MGMT-17",
        "heading": "A2 Rule-base edit",
        "sentence": "A high business risk. Cleartext or exposed management protocols and unhardened services hand attackers the device itself. This has been seen in the real world - the Mirai botnet hijacked network devices left on open management protocols with default credentials, and Cisco Smart Install has been abused to pull configs and run code on switches left exposed. It also affects our adherence to regulations like <Regulation>.",
        "cut": "2.8%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-RTSW-MGMT-18",
        "heading": "A2 Rule-base edit",
        "sentence": "A high business risk. Cleartext or exposed management protocols and unhardened services hand attackers the device itself. This has been seen in the real world - the Mirai botnet hijacked network devices left on open management protocols with default credentials, and Cisco Smart Install has been abused to pull configs and run code on switches left exposed. It also affects our adherence to regulations like <Regulation>.",
        "cut": "3.1%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-RTSW-MGMT-19",
        "heading": "A2 Rule-base edit",
        "sentence": "A high business risk. Cleartext or exposed management protocols and unhardened services hand attackers the device itself. This has been seen in the real world - the Mirai botnet hijacked network devices left on open management protocols with default credentials, and Cisco Smart Install has been abused to pull configs and run code on switches left exposed. It also affects our adherence to regulations like <Regulation>.",
        "cut": "1.0%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-RTSW-CP-07",
        "heading": "A2 Rule-base edit",
        "sentence": "A high business risk. Unauthenticated routing and an unprotected control plane let an attacker hijack or flood the forwarding path. This has been seen in the real world - BGP route hijacks have redirected large volumes of internet traffic through attacker-controlled networks, and control-plane floods have taken core devices offline. It also affects our adherence to regulations like <Regulation>.",
        "cut": "1.3%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-RTSW-CP-08",
        "heading": "A2 Rule-base edit",
        "sentence": "A medium business risk. Unauthenticated routing and an unprotected control plane let an attacker hijack or flood the forwarding path. This has been seen in the real world - BGP route hijacks have redirected large volumes of internet traffic through attacker-controlled networks, and control-plane floods have taken core devices offline. It also affects our adherence to regulations like <Regulation>.",
        "cut": "1.6%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-RTSW-CP-09",
        "heading": "A2 Rule-base edit",
        "sentence": "A high business risk. Unauthenticated routing and an unprotected control plane let an attacker hijack or flood the forwarding path. This has been seen in the real world - BGP route hijacks have redirected large volumes of internet traffic through attacker-controlled networks, and control-plane floods have taken core devices offline. It also affects our adherence to regulations like <Regulation>.",
        "cut": "1.9%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-RTSW-L2-09",
        "heading": "A2 Rule-base edit",
        "sentence": "A high business risk. Without Layer-2 controls an attacker on one port can spoof, poison ARP, or hop VLANs to reach other segments. This has been seen in the real world - VLAN-hopping and ARP/DHCP spoofing are standard techniques for pivoting laterally across a flat switched network. It also affects our adherence to regulations like <Regulation>.",
        "cut": "2.2%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-RTSW-MGMT-20",
        "heading": "A2 Rule-base edit",
        "sentence": "A high business risk. Cleartext or exposed management protocols and unhardened services hand attackers the device itself. This has been seen in the real world - the Mirai botnet hijacked network devices left on open management protocols with default credentials, and Cisco Smart Install has been abused to pull configs and run code on switches left exposed. It also affects our adherence to regulations like <Regulation>.",
        "cut": "2.5%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-SDWAN-ARCH-01",
        "heading": "B2 Placement & topology",
        "sentence": "A high business risk. A control-plane outage without HA can drop or freeze the entire overlay fabric.",
        "cut": "2.8%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-SDWAN-ARCH-02",
        "heading": "B1 Segmentation & zoning",
        "sentence": "A high business risk. An internet-exposed controller is a high-value, heavily-targeted single point of compromise for the whole fabric.",
        "cut": "3.1%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-SDWAN-ARCH-03",
        "heading": "B2 Placement & topology",
        "sentence": "A high business risk. Exposed underlay reachability lets an attacker bypass the overlay and reach edges directly.",
        "cut": "1.0%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-SDWAN-TRUST-01",
        "heading": "A2 Rule-base edit",
        "sentence": "A high business risk. Without certificate-based mutual auth, a rogue device can join the fabric and receive policy/routes.",
        "cut": "1.3%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-SDWAN-TRUST-02",
        "heading": "A2 Rule-base edit",
        "sentence": "A high business risk. Unsecured ZTP lets an attacker onboard a rogue or tampered edge and inject it into the fabric.",
        "cut": "1.6%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-SDWAN-CRYPTO-01",
        "heading": "A2 Rule-base edit",
        "sentence": "A high business risk. Weak or absent tunnel encryption lets an attacker intercept or alter WAN traffic in transit.",
        "cut": "1.9%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-SDWAN-CRYPTO-02",
        "heading": "A2 Rule-base edit",
        "sentence": "A high business risk. Legacy IKEv1 or weak DH groups let an attacker downgrade or crack tunnel keys.",
        "cut": "2.2%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-SDWAN-CRYPTO-04",
        "heading": "A2 Rule-base edit",
        "sentence": "A high business risk. Unprotected control-plane traffic exposes routes, keys and policy to interception or tampering.",
        "cut": "2.5%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-SDWAN-SEG-01",
        "heading": "A2 Rule-base edit",
        "sentence": "A high business risk. A flat overlay lets a compromise in one site or segment reach the whole WAN.",
        "cut": "2.8%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-SDWAN-SEG-02",
        "heading": "A2 Rule-base edit",
        "sentence": "A high business risk. Untrusted segments sharing the fabric with corporate give attackers a lateral path.",
        "cut": "3.1%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-SDWAN-SEG-03",
        "heading": "A2 Rule-base edit",
        "sentence": "A high business risk. Without default-deny, unlisted inter-segment flows are allowed, defeating segmentation.",
        "cut": "1.0%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-SDWAN-BREAK-01",
        "heading": "A2 Rule-base edit",
        "sentence": "A high business risk. Local internet breakout without inspection sends branch traffic straight to the internet unprotected.",
        "cut": "1.3%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-SDWAN-BREAK-03",
        "heading": "A2 Rule-base edit",
        "sentence": "A high business risk. Unsecured cloud on-ramps become an uninspected data-exfiltration and entry path.",
        "cut": "1.6%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-SDWAN-SYS-03",
        "heading": "A6 Platform hardening",
        "sentence": "A high business risk. Left-on services and default settings are easy footholds on the SD-WAN platform.",
        "cut": "1.9%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-SDWAN-ADMIN-01",
        "heading": "A2 Rule-base edit",
        "sentence": "A high business risk. A stolen controller admin credential without MFA reconfigures the entire fabric.",
        "cut": "2.2%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-SDWAN-ADMIN-02",
        "heading": "A2 Rule-base edit",
        "sentence": "A high business risk. Over-broad admin roles let any operator (or breached tenant) alter the whole fabric.",
        "cut": "2.5%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-SDWAN-ADMIN-03",
        "heading": "A2 Rule-base edit",
        "sentence": "A high business risk. Cleartext or open management exposes controller credentials and widens the attack surface.",
        "cut": "2.8%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-SDWAN-ADMIN-04",
        "heading": "A2 Rule-base edit",
        "sentence": "A high business risk. Default SD-WAN accounts (e.g. elem-admin) are the first thing attackers try.",
        "cut": "3.1%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-SDWAN-ADMIN-05",
        "heading": "A2 Rule-base edit",
        "sentence": "A high business risk. An unsecured controller API hands an attacker programmatic control of the fabric.",
        "cut": "1.0%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-SDWAN-ADMIN-06",
        "heading": "A2 Rule-base edit",
        "sentence": "A high business risk. A weakly-secured cloud SD-WAN tenant is an internet-reachable path to the whole fabric.",
        "cut": "1.3%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-SDWAN-SOC-01",
        "heading": "A2 Rule-base edit",
        "sentence": "A high business risk. Without fabric logs, rogue onboarding, tunnel abuse and policy tampering run undetected.",
        "cut": "1.6%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-SDWAN-SOC-03",
        "heading": "A2 Rule-base edit",
        "sentence": "A high business risk. Fabric alerts that stay on the controller are invisible to the SOC.",
        "cut": "1.9%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-SDWAN-SOC-04",
        "heading": "A2 Rule-base edit",
        "sentence": "A high business risk. Raw fabric logs are never turned into detections for rogue onboarding or tampering.",
        "cut": "2.2%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-SDWAN-SOC-05",
        "heading": "A2 Rule-base edit",
        "sentence": "A high business risk. Response stays manual while an attacker uses a compromised edge.",
        "cut": "2.5%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-SDWAN-PROC-02",
        "heading": "A2 Rule-base edit",
        "sentence": "A high business risk. A failure loses the fabric configuration with no quick restore.",
        "cut": "2.8%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-SDWAN-PROC-03",
        "heading": "A2 Rule-base edit",
        "sentence": "A high business risk. An untested backup may not restore the fabric when it is needed most.",
        "cut": "3.1%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-SDWAN-BREAK-05",
        "heading": "A2 Rule-base edit",
        "sentence": "A high business risk. Without TLS/SSL decryption, threats hidden inside encrypted sessions pass the on-box engines uninspected.",
        "cut": "1.0%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-SDWAN-BREAK-06",
        "heading": "A2 Rule-base edit",
        "sentence": "A high business risk. Without file-reputation and sandboxing, malware in transiting files reaches branch hosts undetected.",
        "cut": "1.3%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-SDWAN-SYS-06",
        "heading": "A6 Platform hardening",
        "sentence": "A high business risk. Stale IPS signatures leave the sensor blind to recently disclosed CVEs even on a patched box.",
        "cut": "1.6%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-SDWAN-CRYPTO-05",
        "heading": "A2 Rule-base edit",
        "sentence": "A medium business risk. A single shared group key means one captured key exposes every overlay tunnel at once.",
        "cut": "1.9%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-SDWAN-POLICY-03",
        "heading": "A1 Feature enablement",
        "sentence": "A medium business risk. IP-based policy follows network position, not the user, so it fails open for roaming users and reassigned addresses.",
        "cut": "2.2%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-SDWAN-SYS-07",
        "heading": "A6 Platform hardening",
        "sentence": "A high business risk. Deprecated SSH/TLS algorithms on the management plane let an attacker downgrade or MITM admin sessions.",
        "cut": "2.5%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-SDWAN-SEG-04",
        "heading": "A2 Rule-base edit",
        "sentence": "A high business risk. Flat overlay reachability lets any on-net host reach private applications directly, without per-app authorization.",
        "cut": "2.8%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-SWG-ARCH-02",
        "heading": "B1 Segmentation & zoning",
        "sentence": "A high business risk. An outage or attack on the gateway leaves users unprotected or offline with slow recovery. This has been exploited in the real world \u2014 NotPetya destroyed Maersk's systems, which recovered only because one backup survived by chance. It also affects our adherence to regulations like <Regulation>.",
        "cut": "3.1%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-SWG-ARCH-03",
        "heading": "B2 Placement & topology",
        "sentence": "A high business risk. An outage or attack on the gateway leaves users unprotected or offline with slow recovery. This has been exploited in the real world \u2014 NotPetya destroyed Maersk's systems, which recovered only because one backup survived by chance. It also affects our adherence to regulations like <Regulation>.",
        "cut": "1.0%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-SWG-SYS-02",
        "heading": "A6 Platform hardening",
        "sentence": "A high business risk. Leaving this control unaddressed weakens web protection and widens exposure. Left unaddressed it is a directly exploitable weakness. It also affects our adherence to regulations like <Regulation>.",
        "cut": "1.3%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-SWG-SYS-03",
        "heading": "A6 Platform hardening",
        "sentence": "A high business risk. Users reach malicious and compromised sites that push malware straight to the endpoint. This has been exploited in the real world \u2014 SocGholish and drive-by campaigns deliver malware through compromised and malicious websites. It also affects our adherence to regulations like <Regulation>.",
        "cut": "1.6%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-SWG-SYS-05",
        "heading": "A6 Platform hardening",
        "sentence": "A high business risk. Leaving this control unaddressed weakens web protection and widens exposure. Left unaddressed it is a directly exploitable weakness. It also affects our adherence to regulations like <Regulation>.",
        "cut": "1.9%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-SWG-URL-06",
        "heading": "A2 Rule-base edit",
        "sentence": "A high business risk. Compromised hosts beacon out to command-and-control hidden in ordinary web traffic. This has been exploited in the real world \u2014 the SolarWinds Sunburst backdoor reached thousands of networks over covert web command-and-control. It also affects our adherence to regulations like <Regulation>.",
        "cut": "2.2%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-SWG-URL-07",
        "heading": "A2 Rule-base edit",
        "sentence": "A high business risk. Compromised hosts beacon out to command-and-control hidden in ordinary web traffic. This has been exploited in the real world \u2014 the SolarWinds Sunburst backdoor reached thousands of networks over covert web command-and-control. It also affects our adherence to regulations like <Regulation>.",
        "cut": "2.5%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-SWG-URL-09",
        "heading": "A2 Rule-base edit",
        "sentence": "A high business risk. Users reach malicious and compromised sites that push malware straight to the endpoint. This has been exploited in the real world \u2014 SocGholish and drive-by campaigns deliver malware through compromised and malicious websites. It also affects our adherence to regulations like <Regulation>.",
        "cut": "2.8%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-SWG-URL-10",
        "heading": "A2 Rule-base edit",
        "sentence": "A high business risk. Users reach malicious and compromised sites that push malware straight to the endpoint. This has been exploited in the real world \u2014 SocGholish and drive-by campaigns deliver malware through compromised and malicious websites. It also affects our adherence to regulations like <Regulation>.",
        "cut": "3.1%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-SWG-APP-02",
        "heading": "A2 Rule-base edit",
        "sentence": "A high business risk. Users reach malicious and compromised sites that push malware straight to the endpoint. This has been exploited in the real world \u2014 SocGholish and drive-by campaigns deliver malware through compromised and malicious websites. It also affects our adherence to regulations like <Regulation>.",
        "cut": "1.0%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-SWG-APP-03",
        "heading": "A2 Rule-base edit",
        "sentence": "A high business risk. Compromised hosts beacon out to command-and-control hidden in ordinary web traffic. This has been exploited in the real world \u2014 the SolarWinds Sunburst backdoor reached thousands of networks over covert web command-and-control. It also affects our adherence to regulations like <Regulation>.",
        "cut": "1.3%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-SWG-APP-08",
        "heading": "A2 Rule-base edit",
        "sentence": "A high business risk. Users reach malicious and compromised sites that push malware straight to the endpoint. This has been exploited in the real world \u2014 SocGholish and drive-by campaigns deliver malware through compromised and malicious websites. It also affects our adherence to regulations like <Regulation>.",
        "cut": "1.6%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-SWG-CRED-01",
        "heading": "A2 Rule-base edit",
        "sentence": "A high business risk. Employees submit corporate logins to fake pages, handing attackers an easy way in. This has been exploited in the real world \u2014 the 0ktapus phishing wave harvested employee credentials through look-alike login sites across 130+ companies. It also affects our adherence to regulations like <Regulation>.",
        "cut": "1.9%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-SWG-CRED-02",
        "heading": "A2 Rule-base edit",
        "sentence": "A high business risk. Employees submit corporate logins to fake pages, handing attackers an easy way in. This has been exploited in the real world \u2014 the 0ktapus phishing wave harvested employee credentials through look-alike login sites across 130+ companies. It also affects our adherence to regulations like <Regulation>.",
        "cut": "2.2%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-SWG-IDN-01",
        "heading": "A5 Identity integration",
        "sentence": "A high business risk. Leaving this control unaddressed weakens web protection and widens exposure. Left unaddressed it is a directly exploitable weakness. It also affects our adherence to regulations like <Regulation>.",
        "cut": "2.5%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-SWG-IDN-02",
        "heading": "A5 Identity integration",
        "sentence": "A high business risk. Leaving this control unaddressed weakens web protection and widens exposure. Left unaddressed it is a directly exploitable weakness. It also affects our adherence to regulations like <Regulation>.",
        "cut": "2.8%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-SWG-IDN-04",
        "heading": "A5 Identity integration",
        "sentence": "A high business risk. Weak admin access lets an attacker seize the web gateway and disable protection for everyone. This has been exploited in the real world \u2014 the Colonial Pipeline attack began with a single account that had no MFA. It also affects our adherence to regulations like <Regulation>.",
        "cut": "3.1%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-SWG-PROC-03",
        "heading": "A2 Rule-base edit",
        "sentence": "A high business risk. An outage or attack on the gateway leaves users unprotected or offline with slow recovery. This has been exploited in the real world \u2014 NotPetya destroyed Maersk's systems, which recovered only because one backup survived by chance. It also affects our adherence to regulations like <Regulation>.",
        "cut": "1.0%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-SWG-PROC-04",
        "heading": "A2 Rule-base edit",
        "sentence": "A high business risk. An outage or attack on the gateway leaves users unprotected or offline with slow recovery. This has been exploited in the real world \u2014 NotPetya destroyed Maersk's systems, which recovered only because one backup survived by chance. It also affects our adherence to regulations like <Regulation>.",
        "cut": "1.3%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-SWG-ACC-01",
        "heading": "A2 Rule-base edit",
        "sentence": "A high business risk. Weak admin access lets an attacker seize the web gateway and disable protection for everyone. This has been exploited in the real world \u2014 the Colonial Pipeline attack began with a single account that had no MFA. It also affects our adherence to regulations like <Regulation>.",
        "cut": "1.6%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-SWG-ACC-02",
        "heading": "A2 Rule-base edit",
        "sentence": "A high business risk. Weak admin access lets an attacker seize the web gateway and disable protection for everyone. This has been exploited in the real world \u2014 the Colonial Pipeline attack began with a single account that had no MFA. It also affects our adherence to regulations like <Regulation>.",
        "cut": "1.9%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-SWG-ACC-03",
        "heading": "A2 Rule-base edit",
        "sentence": "A high business risk. Weak admin access lets an attacker seize the web gateway and disable protection for everyone. This has been exploited in the real world \u2014 the Colonial Pipeline attack began with a single account that had no MFA. It also affects our adherence to regulations like <Regulation>.",
        "cut": "2.2%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-SWG-ACC-06",
        "heading": "A2 Rule-base edit",
        "sentence": "A high business risk. Weak admin access lets an attacker seize the web gateway and disable protection for everyone. This has been exploited in the real world \u2014 the Colonial Pipeline attack began with a single account that had no MFA. It also affects our adherence to regulations like <Regulation>.",
        "cut": "2.5%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-SWG-ACC-07",
        "heading": "A2 Rule-base edit",
        "sentence": "A high business risk. Weak admin access lets an attacker seize the web gateway and disable protection for everyone. This has been exploited in the real world \u2014 the Colonial Pipeline attack began with a single account that had no MFA. It also affects our adherence to regulations like <Regulation>.",
        "cut": "2.8%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-SWG-ACC-13",
        "heading": "A2 Rule-base edit",
        "sentence": "A high business risk. Weak admin access lets an attacker seize the web gateway and disable protection for everyone. This has been exploited in the real world \u2014 the Colonial Pipeline attack began with a single account that had no MFA. It also affects our adherence to regulations like <Regulation>.",
        "cut": "3.1%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-SWG-SOC-01",
        "heading": "A2 Rule-base edit",
        "sentence": "A high business risk. Users reach malicious and compromised sites that push malware straight to the endpoint. This has been exploited in the real world \u2014 SocGholish and drive-by campaigns deliver malware through compromised and malicious websites. It also affects our adherence to regulations like <Regulation>.",
        "cut": "1.0%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-SWG-SOC-06",
        "heading": "A2 Rule-base edit",
        "sentence": "A high business risk. Users reach malicious and compromised sites that push malware straight to the endpoint. This has been exploited in the real world \u2014 SocGholish and drive-by campaigns deliver malware through compromised and malicious websites. It also affects our adherence to regulations like <Regulation>.",
        "cut": "1.3%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-SWG-SOC-07",
        "heading": "A2 Rule-base edit",
        "sentence": "A high business risk. Users reach malicious and compromised sites that push malware straight to the endpoint. This has been exploited in the real world \u2014 SocGholish and drive-by campaigns deliver malware through compromised and malicious websites. It also affects our adherence to regulations like <Regulation>.",
        "cut": "1.6%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-SWG-SOC-08",
        "heading": "A2 Rule-base edit",
        "sentence": "A high business risk. Users reach malicious and compromised sites that push malware straight to the endpoint. This has been exploited in the real world \u2014 SocGholish and drive-by campaigns deliver malware through compromised and malicious websites. It also affects our adherence to regulations like <Regulation>.",
        "cut": "1.9%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-SWG-SASE-02",
        "heading": "A2 Rule-base edit",
        "sentence": "A high business risk. A single tunnel or PoP failure leaves a whole site unprotected or offline. Left unaddressed it is a directly exploitable weakness. It also affects our adherence to regulations like <Regulation>.",
        "cut": "2.2%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-SWG-SASE-05",
        "heading": "A2 Rule-base edit",
        "sentence": "A high business risk. Unfederated tenant logins dodge central MFA and conditional access. This has been exploited in the real world \u2014 the 0ktapus phishing wave harvested SSO credentials across 130+ companies. It also affects our adherence to regulations like <Regulation>.",
        "cut": "2.5%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-SWG-SASE-06",
        "heading": "A2 Rule-base edit",
        "sentence": "A high business risk. Orphaned accounts after staff leave are a well-known standing backdoor. Left unaddressed it is a directly exploitable weakness. It also affects our adherence to regulations like <Regulation>.",
        "cut": "2.8%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-SWG-SASE-07",
        "heading": "A2 Rule-base edit",
        "sentence": "A high business risk. A stolen console password alone can take over the SASE tenant. This has been exploited in the real world \u2014 the Colonial Pipeline attack began with a single account that had no MFA. It also affects our adherence to regulations like <Regulation>.",
        "cut": "3.1%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-SWG-SASE-09",
        "heading": "A2 Rule-base edit",
        "sentence": "A high business risk. Unsanctioned SaaS and shadow IT leak corporate data. This has been exploited in the real world \u2014 attackers abused OAuth app consent to reach mailboxes in the Midnight Blizzard breach. It also affects our adherence to regulations like <Regulation>.",
        "cut": "1.0%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-SWG-SASE-10",
        "heading": "A2 Rule-base edit",
        "sentence": "A high business risk. Sensitive data over-shared in sanctioned SaaS goes unseen without API scanning. Left unaddressed it is a directly exploitable weakness. It also affects our adherence to regulations like <Regulation>.",
        "cut": "1.3%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-SWG-SASE-11",
        "heading": "A2 Rule-base edit",
        "sentence": "A high business risk. Data exfiltration over the web is a leading breach outcome. This has been exploited in the real world \u2014 the MOVEit / Cl0p campaign exfiltrated data on tens of millions of people. It also affects our adherence to regulations like <Regulation>.",
        "cut": "1.6%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-SWG-SASE-12",
        "heading": "A2 Rule-base edit",
        "sentence": "A high business risk. Most malware now hides in encrypted traffic; a broad decryption bypass blinds the gateway. Left unaddressed it is a directly exploitable weakness. It also affects our adherence to regulations like <Regulation>.",
        "cut": "1.9%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-SWG-URL-15",
        "heading": "A2 Rule-base edit",
        "sentence": "A high business risk. Compromised hosts beacon out to command-and-control hidden in ordinary web traffic. This has been exploited in the real world \u2014 the SolarWinds Sunburst backdoor reached thousands of networks over covert web command-and-control. It also affects our adherence to regulations like <Regulation>.",
        "cut": "2.2%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-SWG-SYS-09",
        "heading": "A6 Platform hardening",
        "sentence": "A high business risk. Most malware now hides in encrypted traffic; a broad decryption bypass blinds the gateway. Left unaddressed it is a directly exploitable weakness. It also affects our adherence to regulations like <Regulation>.",
        "cut": "2.5%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-SWG-SYS-10",
        "heading": "A6 Platform hardening",
        "sentence": "A high business risk. Most malware now hides in encrypted traffic; a broad decryption bypass blinds the gateway. Left unaddressed it is a directly exploitable weakness. It also affects our adherence to regulations like <Regulation>.",
        "cut": "2.8%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-SWG-IDN-06",
        "heading": "A5 Identity integration",
        "sentence": "A high business risk. Leaving this control unaddressed weakens web protection and widens exposure. Left unaddressed it is a directly exploitable weakness. It also affects our adherence to regulations like <Regulation>.",
        "cut": "3.1%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-SWG-APP-10",
        "heading": "A2 Rule-base edit",
        "sentence": "A high business risk. Users reach malicious and compromised sites that push malware straight to the endpoint. This has been exploited in the real world \u2014 SocGholish and drive-by campaigns deliver malware through compromised and malicious websites. It also affects our adherence to regulations like <Regulation>.",
        "cut": "1.0%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-SWG-APP-11",
        "heading": "A2 Rule-base edit",
        "sentence": "A high business risk. Compromised hosts beacon out to command-and-control hidden in ordinary web traffic. This has been exploited in the real world \u2014 the SolarWinds Sunburst backdoor reached thousands of networks over covert web command-and-control. It also affects our adherence to regulations like <Regulation>.",
        "cut": "1.3%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-SWG-MAL-02",
        "heading": "A2 Rule-base edit",
        "sentence": "A high business risk. Users reach malicious and compromised sites that push malware straight to the endpoint. This has been exploited in the real world \u2014 SocGholish and drive-by campaigns deliver malware through compromised and malicious websites. It also affects our adherence to regulations like <Regulation>.",
        "cut": "1.6%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-SWG-FTC-01",
        "heading": "A2 Rule-base edit",
        "sentence": "A high business risk. Users reach malicious and compromised sites that push malware straight to the endpoint. This has been exploited in the real world \u2014 SocGholish and drive-by campaigns deliver malware through compromised and malicious websites. It also affects our adherence to regulations like <Regulation>.",
        "cut": "1.9%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-SWG-SASE-16",
        "heading": "A2 Rule-base edit",
        "sentence": "A high business risk. Unsanctioned SaaS and shadow IT leak corporate data. This has been exploited in the real world \u2014 attackers abused OAuth app consent to reach mailboxes in the Midnight Blizzard breach. It also affects our adherence to regulations like <Regulation>.",
        "cut": "2.2%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-SWG-ARCH-05",
        "heading": "B1 Segmentation & zoning",
        "sentence": "A high business risk. Users reach malicious and compromised sites that push malware straight to the endpoint. This has been exploited in the real world \u2014 SocGholish and drive-by campaigns deliver malware through compromised and malicious websites. It also affects our adherence to regulations like <Regulation>.",
        "cut": "2.5%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-VPN-ARCH-02",
        "heading": "B1 Segmentation & zoning",
        "sentence": "A high business risk. Internet-facing VPN gateways are prime targets \u2014 a single unpatched or misconfigured edge appliance becomes the way in. This has been exploited in the real world \u2014 state-linked and criminal actors have mass-exploited internet-facing enterprise VPN gateways to gain initial access and move laterally. It also affects our adherence to regulations like <Regulation>.",
        "cut": "2.8%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-VPN-ARCH-03",
        "heading": "B2 Placement & topology",
        "sentence": "A high business risk. Remote-access without strong authentication is exactly how attackers walk straight into the network. This has been exploited in the real world \u2014 the Colonial Pipeline intrusion began through a remote-access VPN account that had no multi-factor authentication. It also affects our adherence to regulations like <Regulation>.",
        "cut": "3.1%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-VPN-ARCH-04",
        "heading": "B1 Segmentation & zoning",
        "sentence": "A high business risk. Internet-facing VPN gateways are prime targets \u2014 a single unpatched or misconfigured edge appliance becomes the way in. This has been exploited in the real world \u2014 state-linked and criminal actors have mass-exploited internet-facing enterprise VPN gateways to gain initial access and move laterally. It also affects our adherence to regulations like <Regulation>.",
        "cut": "1.0%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-VPN-SYS-05",
        "heading": "A6 Platform hardening",
        "sentence": "A high business risk. Internet-facing VPN gateways are prime targets \u2014 a single unpatched or misconfigured edge appliance becomes the way in. This has been exploited in the real world \u2014 state-linked and criminal actors have mass-exploited internet-facing enterprise VPN gateways to gain initial access and move laterally. It also affects our adherence to regulations like <Regulation>.",
        "cut": "1.3%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-VPN-CRYPTO-01",
        "heading": "A2 Rule-base edit",
        "sentence": "A high business risk. Weak or downgraded tunnel crypto lets an attacker on the path intercept or tamper with remote-access traffic. Left unaddressed it is a directly exploitable weakness. It also affects our adherence to regulations like <Regulation>.",
        "cut": "1.6%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-VPN-CRYPTO-02",
        "heading": "A2 Rule-base edit",
        "sentence": "A high business risk. Internet-facing VPN gateways are prime targets \u2014 a single unpatched or misconfigured edge appliance becomes the way in. This has been exploited in the real world \u2014 state-linked and criminal actors have mass-exploited internet-facing enterprise VPN gateways to gain initial access and move laterally. It also affects our adherence to regulations like <Regulation>.",
        "cut": "1.9%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-VPN-CRYPTO-04",
        "heading": "A2 Rule-base edit",
        "sentence": "A high business risk. Weak or downgraded tunnel crypto lets an attacker on the path intercept or tamper with remote-access traffic. Left unaddressed it is a directly exploitable weakness. It also affects our adherence to regulations like <Regulation>.",
        "cut": "2.2%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-VPN-CRYPTO-05",
        "heading": "A2 Rule-base edit",
        "sentence": "A high business risk. Weak or downgraded tunnel crypto lets an attacker on the path intercept or tamper with remote-access traffic. Left unaddressed it is a directly exploitable weakness. It also affects our adherence to regulations like <Regulation>.",
        "cut": "2.5%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-VPN-AUTH-02",
        "heading": "A2 Rule-base edit",
        "sentence": "A high business risk. Remote-access without strong authentication is exactly how attackers walk straight into the network. This has been exploited in the real world \u2014 the Colonial Pipeline intrusion began through a remote-access VPN account that had no multi-factor authentication. It also affects our adherence to regulations like <Regulation>.",
        "cut": "2.8%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-VPN-AUTH-04",
        "heading": "A2 Rule-base edit",
        "sentence": "A high business risk. Remote-access without strong authentication is exactly how attackers walk straight into the network. This has been exploited in the real world \u2014 the Colonial Pipeline intrusion began through a remote-access VPN account that had no multi-factor authentication. It also affects our adherence to regulations like <Regulation>.",
        "cut": "3.1%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-VPN-ACCESS-01",
        "heading": "A2 Rule-base edit",
        "sentence": "A high business risk. Internet-facing VPN gateways are prime targets \u2014 a single unpatched or misconfigured edge appliance becomes the way in. This has been exploited in the real world \u2014 state-linked and criminal actors have mass-exploited internet-facing enterprise VPN gateways to gain initial access and move laterally. It also affects our adherence to regulations like <Regulation>.",
        "cut": "1.0%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-VPN-ACCESS-02",
        "heading": "A2 Rule-base edit",
        "sentence": "A high business risk. Remote-access without strong authentication is exactly how attackers walk straight into the network. This has been exploited in the real world \u2014 the Colonial Pipeline intrusion began through a remote-access VPN account that had no multi-factor authentication. It also affects our adherence to regulations like <Regulation>.",
        "cut": "1.3%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-VPN-PROC-02",
        "heading": "A2 Rule-base edit",
        "sentence": "A high business risk. Without resilient backups, an outage or attack on the concentrator leaves remote workers cut off and recovery slow. This has been exploited in the real world \u2014 the NotPetya wiper destroyed systems and organisations recovered only where a backup happened to survive. It also affects our adherence to regulations like <Regulation>.",
        "cut": "1.6%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-VPN-PROC-03",
        "heading": "A2 Rule-base edit",
        "sentence": "A high business risk. Without resilient backups, an outage or attack on the concentrator leaves remote workers cut off and recovery slow. This has been exploited in the real world \u2014 the NotPetya wiper destroyed systems and organisations recovered only where a backup happened to survive. It also affects our adherence to regulations like <Regulation>.",
        "cut": "1.9%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-VPN-ACC-01",
        "heading": "A2 Rule-base edit",
        "sentence": "A high business risk. Weak, shared or default administrator access lets an attacker seize the VPN gateway itself and every session on it. This has been exploited in the real world \u2014 the Colonial Pipeline attack began with a single remote-access account that had no MFA. It also affects our adherence to regulations like <Regulation>.",
        "cut": "2.2%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-VPN-ACC-02",
        "heading": "A2 Rule-base edit",
        "sentence": "A high business risk. Weak, shared or default administrator access lets an attacker seize the VPN gateway itself and every session on it. This has been exploited in the real world \u2014 the Colonial Pipeline attack began with a single remote-access account that had no MFA. It also affects our adherence to regulations like <Regulation>.",
        "cut": "2.5%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-VPN-ACC-03",
        "heading": "A2 Rule-base edit",
        "sentence": "A high business risk. Weak, shared or default administrator access lets an attacker seize the VPN gateway itself and every session on it. This has been exploited in the real world \u2014 the Colonial Pipeline attack began with a single remote-access account that had no MFA. It also affects our adherence to regulations like <Regulation>.",
        "cut": "2.8%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-VPN-ACC-04",
        "heading": "A2 Rule-base edit",
        "sentence": "A high business risk. Weak, shared or default administrator access lets an attacker seize the VPN gateway itself and every session on it. This has been exploited in the real world \u2014 the Colonial Pipeline attack began with a single remote-access account that had no MFA. It also affects our adherence to regulations like <Regulation>.",
        "cut": "3.1%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-VPN-ACC-07",
        "heading": "A2 Rule-base edit",
        "sentence": "A high business risk. Weak, shared or default administrator access lets an attacker seize the VPN gateway itself and every session on it. This has been exploited in the real world \u2014 the Colonial Pipeline attack began with a single remote-access account that had no MFA. It also affects our adherence to regulations like <Regulation>.",
        "cut": "1.0%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-VPN-ACC-08",
        "heading": "A2 Rule-base edit",
        "sentence": "A high business risk. Remote-access without strong authentication is exactly how attackers walk straight into the network. This has been exploited in the real world \u2014 the Colonial Pipeline intrusion began through a remote-access VPN account that had no multi-factor authentication. It also affects our adherence to regulations like <Regulation>.",
        "cut": "1.3%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-VPN-SOC-01",
        "heading": "A2 Rule-base edit",
        "sentence": "A high business risk. Without logs, alerting and response, an attacker abusing remote access runs undetected for weeks and the team is blind. This has been exploited in the real world \u2014 intruders lived inside compromised networks for extended periods before defenders noticed. It also affects our adherence to regulations like <Regulation>.",
        "cut": "1.6%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-VPN-SOC-03",
        "heading": "A2 Rule-base edit",
        "sentence": "A high business risk. Without logs, alerting and response, an attacker abusing remote access runs undetected for weeks and the team is blind. This has been exploited in the real world \u2014 intruders lived inside compromised networks for extended periods before defenders noticed. It also affects our adherence to regulations like <Regulation>.",
        "cut": "1.9%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-VPN-SOC-04",
        "heading": "A2 Rule-base edit",
        "sentence": "A high business risk. Without logs, alerting and response, an attacker abusing remote access runs undetected for weeks and the team is blind. This has been exploited in the real world \u2014 intruders lived inside compromised networks for extended periods before defenders noticed. It also affects our adherence to regulations like <Regulation>.",
        "cut": "2.2%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-VPN-SOC-05",
        "heading": "A2 Rule-base edit",
        "sentence": "A high business risk. Without logs, alerting and response, an attacker abusing remote access runs undetected for weeks and the team is blind. This has been exploited in the real world \u2014 intruders lived inside compromised networks for extended periods before defenders noticed. It also affects our adherence to regulations like <Regulation>.",
        "cut": "2.5%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-VPN-SYS-06",
        "heading": "A6 Platform hardening",
        "sentence": "A medium business risk. Weak, shared or default administrator access lets an attacker seize the VPN gateway itself and every session on it. This has been exploited in the real world \u2014 the Colonial Pipeline attack began with a single remote-access account that had no MFA. It also affects our adherence to regulations like <Regulation>.",
        "cut": "2.8%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-VPN-ACC-11",
        "heading": "A2 Rule-base edit",
        "sentence": "A high business risk. Weak, shared or default administrator access lets an attacker seize the VPN gateway itself and every session on it. This has been exploited in the real world \u2014 the Colonial Pipeline attack began with a single remote-access account that had no MFA. It also affects our adherence to regulations like <Regulation>.",
        "cut": "3.1%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-VPN-SYS-07",
        "heading": "A6 Platform hardening",
        "sentence": "A high business risk. Internet-facing VPN gateways are prime targets \u2014 a single unpatched or misconfigured edge appliance becomes the way in. This has been exploited in the real world \u2014 state-linked and criminal actors have mass-exploited internet-facing enterprise VPN gateways to gain initial access and move laterally. It also affects our adherence to regulations like <Regulation>.",
        "cut": "1.0%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-VPN-SYS-08",
        "heading": "A6 Platform hardening",
        "sentence": "A high business risk. Internet-facing VPN gateways are prime targets \u2014 a single unpatched or misconfigured edge appliance becomes the way in. This has been exploited in the real world \u2014 state-linked and criminal actors have mass-exploited internet-facing enterprise VPN gateways to gain initial access and move laterally. It also affects our adherence to regulations like <Regulation>.",
        "cut": "1.3%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-VPN-CRYPTO-07",
        "heading": "A2 Rule-base edit",
        "sentence": "A high business risk. Weak or downgraded tunnel crypto lets an attacker on the path intercept or tamper with remote-access traffic. Left unaddressed it is a directly exploitable weakness. It also affects our adherence to regulations like <Regulation>.",
        "cut": "1.6%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-VPN-SYS-10",
        "heading": "A6 Platform hardening",
        "sentence": "A high business risk. Internet-facing VPN gateways are prime targets \u2014 a single unpatched or misconfigured edge appliance becomes the way in. This has been exploited in the real world \u2014 state-linked and criminal actors have mass-exploited internet-facing enterprise VPN gateways to gain initial access and move laterally. It also affects our adherence to regulations like <Regulation>.",
        "cut": "1.9%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-VPN-ARCH-05",
        "heading": "B1 Segmentation & zoning",
        "sentence": "A high business risk. Internet-facing VPN gateways are prime targets \u2014 a single unpatched or misconfigured edge appliance becomes the way in. This has been exploited in the real world \u2014 state-linked and criminal actors have mass-exploited internet-facing enterprise VPN gateways to gain initial access and move laterally. It also affects our adherence to regulations like <Regulation>.",
        "cut": "2.2%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-VPN-ARCH-06",
        "heading": "B1 Segmentation & zoning",
        "sentence": "A high business risk. Internet-facing VPN gateways are prime targets \u2014 a single unpatched or misconfigured edge appliance becomes the way in. This has been exploited in the real world \u2014 state-linked and criminal actors have mass-exploited internet-facing enterprise VPN gateways to gain initial access and move laterally. It also affects our adherence to regulations like <Regulation>.",
        "cut": "2.5%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-VPN-ACCESS-03",
        "heading": "A2 Rule-base edit",
        "sentence": "A high business risk. Remote-access without strong authentication is exactly how attackers walk straight into the network. This has been exploited in the real world \u2014 the Colonial Pipeline intrusion began through a remote-access VPN account that had no multi-factor authentication. It also affects our adherence to regulations like <Regulation>.",
        "cut": "2.8%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-VPN-AUTH-05",
        "heading": "A2 Rule-base edit",
        "sentence": "A medium business risk. Remote-access without strong authentication is exactly how attackers walk straight into the network. This has been exploited in the real world \u2014 the Colonial Pipeline intrusion began through a remote-access VPN account that had no multi-factor authentication. It also affects our adherence to regulations like <Regulation>.",
        "cut": "3.1%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-VPN-ACC-13",
        "heading": "A2 Rule-base edit",
        "sentence": "A high business risk. Weak, shared or default administrator access lets an attacker seize the VPN gateway itself and every session on it. This has been exploited in the real world \u2014 the Colonial Pipeline attack began with a single remote-access account that had no MFA. It also affects our adherence to regulations like <Regulation>.",
        "cut": "1.0%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-VPN-CRYPTO-08",
        "heading": "A2 Rule-base edit",
        "sentence": "A high business risk. Weak or downgraded tunnel crypto lets an attacker on the path intercept or tamper with remote-access traffic. Left unaddressed it is a directly exploitable weakness. It also affects our adherence to regulations like <Regulation>.",
        "cut": "1.3%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-VPN-PROC-06",
        "heading": "A2 Rule-base edit",
        "sentence": "A high business risk. Without resilient backups, an outage or attack on the concentrator leaves remote workers cut off and recovery slow. This has been exploited in the real world \u2014 the NotPetya wiper destroyed systems and organisations recovered only where a backup happened to survive. It also affects our adherence to regulations like <Regulation>.",
        "cut": "1.6%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-VPN-AUTH-06",
        "heading": "A2 Rule-base edit",
        "sentence": "A high business risk. Remote-access without strong authentication is exactly how attackers walk straight into the network. This has been exploited in the real world \u2014 the Colonial Pipeline intrusion began through a remote-access VPN account that had no multi-factor authentication. It also affects our adherence to regulations like <Regulation>.",
        "cut": "1.9%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-VPN-CRYPTO-09",
        "heading": "A2 Rule-base edit",
        "sentence": "A high business risk. Weak or downgraded tunnel crypto lets an attacker on the path intercept or tamper with remote-access traffic. Left unaddressed it is a directly exploitable weakness. It also affects our adherence to regulations like <Regulation>.",
        "cut": "2.2%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-VPN-AUTH-07",
        "heading": "A2 Rule-base edit",
        "sentence": "A high business risk. Remote-access without strong authentication is exactly how attackers walk straight into the network. This has been exploited in the real world \u2014 the Colonial Pipeline intrusion began through a remote-access VPN account that had no multi-factor authentication. It also affects our adherence to regulations like <Regulation>.",
        "cut": "2.5%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-VPN-ACC-14",
        "heading": "A2 Rule-base edit",
        "sentence": "A high business risk. Weak, shared or default administrator access lets an attacker seize the VPN gateway itself and every session on it. This has been exploited in the real world \u2014 the Colonial Pipeline attack began with a single remote-access account that had no MFA. It also affects our adherence to regulations like <Regulation>.",
        "cut": "2.8%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-VPN-AUTH-08",
        "heading": "A2 Rule-base edit",
        "sentence": "A high business risk. Weak or downgraded tunnel crypto lets an attacker on the path intercept or tamper with remote-access traffic. Left unaddressed it is a directly exploitable weakness. It also affects our adherence to regulations like <Regulation>.",
        "cut": "3.1%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-VPN-PROC-07",
        "heading": "A2 Rule-base edit",
        "sentence": "A high business risk. Without resilient backups, an outage or attack on the concentrator leaves remote workers cut off and recovery slow. This has been exploited in the real world \u2014 the NotPetya wiper destroyed systems and organisations recovered only where a backup happened to survive. It also affects our adherence to regulations like <Regulation>.",
        "cut": "1.0%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-VPN-ACC-16",
        "heading": "A2 Rule-base edit",
        "sentence": "A medium business risk. Weak, shared or default administrator access lets an attacker seize the VPN gateway itself and every session on it. This has been exploited in the real world \u2014 the Colonial Pipeline attack began with a single remote-access account that had no MFA. It also affects our adherence to regulations like <Regulation>.",
        "cut": "1.3%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-WL-ARCH-06",
        "heading": "B1 Segmentation & zoning",
        "sentence": "A high business risk. Ungoverned or unhardened wireless management leaves gaps an attacker can use and makes any incident hard to investigate. Left unaddressed it is a directly exploitable weakness. It also affects our adherence to regulations like <Regulation>.",
        "cut": "1.6%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-WL-ARCH-07",
        "heading": "B2 Placement & topology",
        "sentence": "A high business risk. Without redundant, patched controllers, a failure or a jamming/exploit attack knocks wireless offline or leaves a known flaw open. Left unaddressed it is a directly exploitable weakness. It also affects our adherence to regulations like <Regulation>.",
        "cut": "1.9%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-WL-ENC-02",
        "heading": "A2 Rule-base edit",
        "sentence": "A high business risk. Weak or missing wireless encryption lets an attacker within radio range capture and decrypt traffic, and crack a shared key offline. This has happened in the real world \u2014 attackers cracked weak Wi-Fi encryption in the TJX/TJ Maxx retail breach to steal tens of millions of payment-card records, and the KRACK weakness showed WPA2 handshakes could be replayed to decrypt traffic. It also affects our adherence to regulations like <Regulation>.",
        "cut": "2.2%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-WL-ENC-03",
        "heading": "A2 Rule-base edit",
        "sentence": "A high business risk. Weak or missing wireless encryption lets an attacker within radio range capture and decrypt traffic, and crack a shared key offline. This has happened in the real world \u2014 attackers cracked weak Wi-Fi encryption in the TJX/TJ Maxx retail breach to steal tens of millions of payment-card records, and the KRACK weakness showed WPA2 handshakes could be replayed to decrypt traffic. It also affects our adherence to regulations like <Regulation>.",
        "cut": "2.5%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-WL-ENC-06",
        "heading": "A2 Rule-base edit",
        "sentence": "A high business risk. Ungoverned or unhardened wireless management leaves gaps an attacker can use and makes any incident hard to investigate. Left unaddressed it is a directly exploitable weakness. It also affects our adherence to regulations like <Regulation>.",
        "cut": "2.8%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-WL-ENC-07",
        "heading": "A2 Rule-base edit",
        "sentence": "A high business risk. Weak or missing wireless encryption lets an attacker within radio range capture and decrypt traffic, and crack a shared key offline. This has happened in the real world \u2014 attackers cracked weak Wi-Fi encryption in the TJX/TJ Maxx retail breach to steal tens of millions of payment-card records, and the KRACK weakness showed WPA2 handshakes could be replayed to decrypt traffic. It also affects our adherence to regulations like <Regulation>.",
        "cut": "3.1%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-WL-SEG-01",
        "heading": "A2 Rule-base edit",
        "sentence": "A high business risk. A flat wireless network lets anyone who joins Wi-Fi reach servers and other clients, so one weak device becomes a path deeper into the estate. This has happened in the real world \u2014 the TJX/TJ Maxx intruders pivoted from an insecure wireless network into core payment systems because guest and corporate traffic were not separated. It also affects our adherence to regulations like <Regulation>.",
        "cut": "1.0%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-WL-SEG-02",
        "heading": "A2 Rule-base edit",
        "sentence": "A high business risk. A flat wireless network lets anyone who joins Wi-Fi reach servers and other clients, so one weak device becomes a path deeper into the estate. This has happened in the real world \u2014 the TJX/TJ Maxx intruders pivoted from an insecure wireless network into core payment systems because guest and corporate traffic were not separated. It also affects our adherence to regulations like <Regulation>.",
        "cut": "1.3%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-WL-SEG-03",
        "heading": "A2 Rule-base edit",
        "sentence": "A high business risk. A flat wireless network lets anyone who joins Wi-Fi reach servers and other clients, so one weak device becomes a path deeper into the estate. This has happened in the real world \u2014 the TJX/TJ Maxx intruders pivoted from an insecure wireless network into core payment systems because guest and corporate traffic were not separated. It also affects our adherence to regulations like <Regulation>.",
        "cut": "1.6%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-WL-WIPS-01",
        "heading": "A3 Security-profile tuning",
        "sentence": "A high business risk. An unmanaged rogue AP or evil-twin hotspot impersonates the corporate SSID and harvests credentials and traffic from users who connect. This has happened in the real world \u2014 evil-twin and rogue access points have repeatedly been used to capture corporate logins at conferences, airports and offices. It also affects our adherence to regulations like <Regulation>.",
        "cut": "1.9%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-WL-WIPS-02",
        "heading": "A3 Security-profile tuning",
        "sentence": "A high business risk. An unmanaged rogue AP or evil-twin hotspot impersonates the corporate SSID and harvests credentials and traffic from users who connect. This has happened in the real world \u2014 evil-twin and rogue access points have repeatedly been used to capture corporate logins at conferences, airports and offices. It also affects our adherence to regulations like <Regulation>.",
        "cut": "2.2%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-WL-SYS-02",
        "heading": "A6 Platform hardening",
        "sentence": "A high business risk. Without redundant, patched controllers, a failure or a jamming/exploit attack knocks wireless offline or leaves a known flaw open. Left unaddressed it is a directly exploitable weakness. It also affects our adherence to regulations like <Regulation>.",
        "cut": "2.5%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-WL-SYS-04",
        "heading": "A6 Platform hardening",
        "sentence": "A high business risk. Ungoverned or unhardened wireless management leaves gaps an attacker can use and makes any incident hard to investigate. Left unaddressed it is a directly exploitable weakness. It also affects our adherence to regulations like <Regulation>.",
        "cut": "2.8%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-WL-ACC-01",
        "heading": "A2 Rule-base edit",
        "sentence": "A high business risk. Weak wireless authentication or admin access lets an attacker join the network or seize the controller itself. This has happened in the real world \u2014 the TJX/TJ Maxx breach began over an insecure store wireless network that gave intruders a foothold into the payment environment. It also affects our adherence to regulations like <Regulation>.",
        "cut": "3.1%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-WL-ACC-02",
        "heading": "A2 Rule-base edit",
        "sentence": "A high business risk. Weak wireless authentication or admin access lets an attacker join the network or seize the controller itself. This has happened in the real world \u2014 the TJX/TJ Maxx breach began over an insecure store wireless network that gave intruders a foothold into the payment environment. It also affects our adherence to regulations like <Regulation>.",
        "cut": "1.0%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-WL-ACC-03",
        "heading": "A2 Rule-base edit",
        "sentence": "A high business risk. Weak wireless authentication or admin access lets an attacker join the network or seize the controller itself. This has happened in the real world \u2014 the TJX/TJ Maxx breach began over an insecure store wireless network that gave intruders a foothold into the payment environment. It also affects our adherence to regulations like <Regulation>.",
        "cut": "1.3%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-WL-ACC-04",
        "heading": "A2 Rule-base edit",
        "sentence": "A high business risk. Weak wireless authentication or admin access lets an attacker join the network or seize the controller itself. This has happened in the real world \u2014 the TJX/TJ Maxx breach began over an insecure store wireless network that gave intruders a foothold into the payment environment. It also affects our adherence to regulations like <Regulation>.",
        "cut": "1.6%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-WL-ACC-07",
        "heading": "A2 Rule-base edit",
        "sentence": "A high business risk. Weak wireless authentication or admin access lets an attacker join the network or seize the controller itself. This has happened in the real world \u2014 the TJX/TJ Maxx breach began over an insecure store wireless network that gave intruders a foothold into the payment environment. It also affects our adherence to regulations like <Regulation>.",
        "cut": "1.9%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-WL-ACC-08",
        "heading": "A2 Rule-base edit",
        "sentence": "A high business risk. Weak wireless authentication or admin access lets an attacker join the network or seize the controller itself. This has happened in the real world \u2014 the TJX/TJ Maxx breach began over an insecure store wireless network that gave intruders a foothold into the payment environment. It also affects our adherence to regulations like <Regulation>.",
        "cut": "2.2%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-WL-SOC-01",
        "heading": "A2 Rule-base edit",
        "sentence": "A high business risk. An unmanaged rogue AP or evil-twin hotspot impersonates the corporate SSID and harvests credentials and traffic from users who connect. This has happened in the real world \u2014 evil-twin and rogue access points have repeatedly been used to capture corporate logins at conferences, airports and offices. It also affects our adherence to regulations like <Regulation>.",
        "cut": "2.5%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-WL-SOC-03",
        "heading": "A2 Rule-base edit",
        "sentence": "A high business risk. An unmanaged rogue AP or evil-twin hotspot impersonates the corporate SSID and harvests credentials and traffic from users who connect. This has happened in the real world \u2014 evil-twin and rogue access points have repeatedly been used to capture corporate logins at conferences, airports and offices. It also affects our adherence to regulations like <Regulation>.",
        "cut": "2.8%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-WL-SOC-04",
        "heading": "A2 Rule-base edit",
        "sentence": "A high business risk. An unmanaged rogue AP or evil-twin hotspot impersonates the corporate SSID and harvests credentials and traffic from users who connect. This has happened in the real world \u2014 evil-twin and rogue access points have repeatedly been used to capture corporate logins at conferences, airports and offices. It also affects our adherence to regulations like <Regulation>.",
        "cut": "3.1%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-WL-SOC-05",
        "heading": "A2 Rule-base edit",
        "sentence": "A high business risk. Without wireless logs, alerting and monitoring, a rogue AP or intrusion over Wi-Fi runs undetected and the team is blind to it. This has happened in the real world \u2014 intruders have dwelled inside networks for extended periods before wireless and network monitoring caught them. It also affects our adherence to regulations like <Regulation>.",
        "cut": "1.0%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-WL-ENC-09",
        "heading": "A2 Rule-base edit",
        "sentence": "A high business risk. Without WPA3-Enterprise's stronger suite, sensitive wireless traffic uses weaker crypto more exposed to capture.",
        "cut": "1.3%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-WL-ENC-10",
        "heading": "A2 Rule-base edit",
        "sentence": "A high business risk. Password-based EAP exposes credentials to cracking and relay; certificate-based EAP-TLS removes the shared-secret weakness.",
        "cut": "1.6%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-WL-ENC-11",
        "heading": "A2 Rule-base edit",
        "sentence": "A high business risk. Without client server-certificate validation, an evil-twin AP harvests user credentials by impersonating the corporate SSID.",
        "cut": "1.9%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-WL-BYOD-01",
        "heading": "A2 Rule-base edit",
        "sentence": "A high business risk. A single shared PSK for all BYOD/IoT devices cannot be revoked per device and lets one leaked key expose the SSID.",
        "cut": "2.2%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-WL-IOT-01",
        "heading": "A2 Rule-base edit",
        "sentence": "A high business risk. Unsegmented IoT devices are weakly secured and give an attacker a foothold that reaches corporate systems.",
        "cut": "2.5%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-WL-CLOUD-01",
        "heading": "A2 Rule-base edit",
        "sentence": "A high business risk. A compromised cloud WLAN dashboard reconfigures every AP and SSID in the estate at once.",
        "cut": "2.8%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-WL-SYS-06",
        "heading": "A6 Platform hardening",
        "sentence": "A medium business risk. Wi-Fi that bleeds beyond the building, or an AP left physically exposed, lets an attacker attack the network from the car park without ever entering. This has happened in the real world \u2014 the TJX/TJ Maxx breach was carried out from outside a store, over its wireless signal. It also affects our adherence to regulations like <Regulation>.",
        "cut": "3.1%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-WL-ACC-10",
        "heading": "A2 Rule-base edit",
        "sentence": "A high business risk. Weak wireless authentication or admin access lets an attacker join the network or seize the controller itself. This has happened in the real world \u2014 the TJX/TJ Maxx breach began over an insecure store wireless network that gave intruders a foothold into the payment environment. It also affects our adherence to regulations like <Regulation>.",
        "cut": "1.0%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-WL-ACC-11",
        "heading": "A2 Rule-base edit",
        "sentence": "A high business risk. Weak wireless authentication or admin access lets an attacker join the network or seize the controller itself. This has happened in the real world \u2014 the TJX/TJ Maxx breach began over an insecure store wireless network that gave intruders a foothold into the payment environment. It also affects our adherence to regulations like <Regulation>.",
        "cut": "1.3%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-WL-ACC-12",
        "heading": "A2 Rule-base edit",
        "sentence": "A high business risk. Weak wireless authentication or admin access lets an attacker join the network or seize the controller itself. This has happened in the real world \u2014 the TJX/TJ Maxx breach began over an insecure store wireless network that gave intruders a foothold into the payment environment. It also affects our adherence to regulations like <Regulation>.",
        "cut": "1.6%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-WL-SYS-08",
        "heading": "A6 Platform hardening",
        "sentence": "A high business risk. Without redundant, patched controllers, a failure or a jamming/exploit attack knocks wireless offline or leaves a known flaw open. Left unaddressed it is a directly exploitable weakness. It also affects our adherence to regulations like <Regulation>.",
        "cut": "1.9%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-WL-SYS-09",
        "heading": "A6 Platform hardening",
        "sentence": "A high business risk. Ungoverned or unhardened wireless management leaves gaps an attacker can use and makes any incident hard to investigate. Left unaddressed it is a directly exploitable weakness. It also affects our adherence to regulations like <Regulation>.",
        "cut": "2.2%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-WL-SYS-10",
        "heading": "A6 Platform hardening",
        "sentence": "A medium business risk. Ungoverned or unhardened wireless management leaves gaps an attacker can use and makes any incident hard to investigate. Left unaddressed it is a directly exploitable weakness. It also affects our adherence to regulations like <Regulation>.",
        "cut": "2.5%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-WL-SYS-11",
        "heading": "A6 Platform hardening",
        "sentence": "A high business risk. Ungoverned or unhardened wireless management leaves gaps an attacker can use and makes any incident hard to investigate. Left unaddressed it is a directly exploitable weakness. It also affects our adherence to regulations like <Regulation>.",
        "cut": "2.8%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-WL-SEG-05",
        "heading": "A2 Rule-base edit",
        "sentence": "A medium business risk. A flat wireless network lets anyone who joins Wi-Fi reach servers and other clients, so one weak device becomes a path deeper into the estate. This has happened in the real world \u2014 the TJX/TJ Maxx intruders pivoted from an insecure wireless network into core payment systems because guest and corporate traffic were not separated. It also affects our adherence to regulations like <Regulation>.",
        "cut": "3.1%",
        "age": "Fresh",
        "expanded": false
      }
    ],
    "engines": [
      {
        "name": "RoutersSwitches",
        "count": 51
      },
      {
        "name": "SWG",
        "count": 47
      },
      {
        "name": "VPN",
        "count": 44
      },
      {
        "name": "Wireless",
        "count": 38
      },
      {
        "name": "IPS",
        "count": 35
      },
      {
        "name": "SDWAN",
        "count": 33
      },
      {
        "name": "Microsegmentation",
        "count": 30
      },
      {
        "name": "AntiMalware",
        "count": 28
      },
      {
        "name": "NAC",
        "count": 28
      },
      {
        "name": "NGFW",
        "count": 18
      }
    ],
    "threats": [
      "AntiMalware",
      "AntiMalware",
      "AntiMalware",
      "AntiMalware",
      "AntiMalware",
      "AntiMalware"
    ],
    "effort": 1066,
    "opex": 480,
    "capex": 360
  },
  {
    "id": 4,
    "gaps": 148,
    "impact": 2,
    "likelihood": 2,
    "riskWeight": 7104,
    "meaning": "Medium probability, medium damage \u2014 resolve in planned maintenance.",
    "chronic": 0,
    "recurring": 0,
    "fresh": 148,
    "gapItems": [
      {
        "controlId": "CyQ-AM-SEC-05",
        "heading": "A3 Security-profile tuning",
        "sentence": "A medium business risk. Malware reaches endpoints when the appliance isn't scanning the right traffic with current detection content. This has been seen in the real world \u2014 WannaCry ransomware spread through networks in hours by exploiting unpatched systems that inline malware inspection would have flagged. It also affects our adherence to regulations like <Regulation>.",
        "cut": "1.0%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-AM-LOG-05",
        "heading": "A7 Logging & telemetry",
        "sentence": "A medium business risk. Without logs, alerting and response, a malware intrusion runs undetected for months and the SOC is blind. This has been seen in the real world \u2014 the SolarWinds Sunburst campaign dwelled undetected in thousands of networks for months before discovery. It also affects our adherence to regulations like <Regulation>.",
        "cut": "1.3%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-IPS-SYS-03",
        "heading": "A3 Security-profile tuning",
        "sentence": "A medium business risk. Unpatched, exploitable services are attacked within days of a flaw going public \u2014 this is exactly what IPS signatures stop. This has been exploited in the real world \u2014 worms like WannaCry spread via the EternalBlue exploit, and Log4Shell was mass-exploited within days of disclosure. It also affects our adherence to regulations like <Regulation>.",
        "cut": "1.6%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-IPS-SEC-03",
        "heading": "A3 Security-profile tuning",
        "sentence": "A medium business risk. Unpatched, exploitable services are attacked within days of a flaw going public \u2014 this is exactly what IPS signatures stop. This has been exploited in the real world \u2014 worms like WannaCry spread via the EternalBlue exploit, and Log4Shell was mass-exploited within days of disclosure. It also affects our adherence to regulations like <Regulation>.",
        "cut": "1.9%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-IPS-SEC-13",
        "heading": "A3 Security-profile tuning",
        "sentence": "A medium business risk. Compromised hosts beacon out to command-and-control when malicious destinations aren't blocked. This has been exploited in the real world \u2014 the SolarWinds Sunburst backdoor used covert command-and-control to reach thousands of networks. It also affects our adherence to regulations like <Regulation>.",
        "cut": "2.2%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-IPS-PROC-01",
        "heading": "A3 Security-profile tuning",
        "sentence": "A medium business risk. Leaving this control unaddressed weakens the network's protection and widens exposure. Left unaddressed it is a directly exploitable weakness. It also affects our adherence to regulations like <Regulation>.",
        "cut": "2.5%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-IPS-PROC-02",
        "heading": "A3 Security-profile tuning",
        "sentence": "A medium business risk. Volumetric and protocol floods knock services offline when the sensor can't absorb or filter them. This has been exploited in the real world \u2014 the Mirai botnet's DDoS knocked Dyn \u2014 and with it Twitter, Netflix and Reddit \u2014 offline. It also affects our adherence to regulations like <Regulation>.",
        "cut": "2.8%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-IPS-PROC-03",
        "heading": "A3 Security-profile tuning",
        "sentence": "A medium business risk. Volumetric and protocol floods knock services offline when the sensor can't absorb or filter them. This has been exploited in the real world \u2014 the Mirai botnet's DDoS knocked Dyn \u2014 and with it Twitter, Netflix and Reddit \u2014 offline. It also affects our adherence to regulations like <Regulation>.",
        "cut": "3.1%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-IPS-PROC-04",
        "heading": "A3 Security-profile tuning",
        "sentence": "A medium business risk. Volumetric and protocol floods knock services offline when the sensor can't absorb or filter them. This has been exploited in the real world \u2014 the Mirai botnet's DDoS knocked Dyn \u2014 and with it Twitter, Netflix and Reddit \u2014 offline. It also affects our adherence to regulations like <Regulation>.",
        "cut": "1.0%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-IPS-ACC-07",
        "heading": "A3 Security-profile tuning",
        "sentence": "A medium business risk. Weak or shared admin access lets an attacker seize the security control itself. This has been exploited in the real world \u2014 the Colonial Pipeline attack began with a single account that had no MFA. It also affects our adherence to regulations like <Regulation>.",
        "cut": "1.3%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-IPS-LOG-01",
        "heading": "A3 Security-profile tuning",
        "sentence": "A medium business risk. Unpatched, exploitable services are attacked within days of a flaw going public \u2014 this is exactly what IPS signatures stop. This has been exploited in the real world \u2014 worms like WannaCry spread via the EternalBlue exploit, and Log4Shell was mass-exploited within days of disclosure. It also affects our adherence to regulations like <Regulation>.",
        "cut": "1.6%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-IPS-LOG-02",
        "heading": "A3 Security-profile tuning",
        "sentence": "A medium business risk. Without logs, alerting and response, an intrusion runs undetected for months and the team is blind. This has been exploited in the real world \u2014 Salt Typhoon lurked inside US telecom networks for an extended period before discovery. It also affects our adherence to regulations like <Regulation>.",
        "cut": "1.9%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-IPS-LOG-04",
        "heading": "A3 Security-profile tuning",
        "sentence": "A medium business risk. Volumetric and protocol floods knock services offline when the sensor can't absorb or filter them. This has been exploited in the real world \u2014 the Mirai botnet's DDoS knocked Dyn \u2014 and with it Twitter, Netflix and Reddit \u2014 offline. It also affects our adherence to regulations like <Regulation>.",
        "cut": "2.2%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-IPS-LOG-06",
        "heading": "A3 Security-profile tuning",
        "sentence": "A medium business risk. Without logs, alerting and response, an intrusion runs undetected for months and the team is blind. This has been exploited in the real world \u2014 Salt Typhoon lurked inside US telecom networks for an extended period before discovery. It also affects our adherence to regulations like <Regulation>.",
        "cut": "2.5%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-IPS-LOG-07",
        "heading": "A3 Security-profile tuning",
        "sentence": "A medium business risk. Without logs, alerting and response, an intrusion runs undetected for months and the team is blind. This has been exploited in the real world \u2014 Salt Typhoon lurked inside US telecom networks for an extended period before discovery. It also affects our adherence to regulations like <Regulation>.",
        "cut": "2.8%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-IPS-SOC-01",
        "heading": "A3 Security-profile tuning",
        "sentence": "A medium business risk. Without logs, alerting and response, an intrusion runs undetected for months and the team is blind. This has been exploited in the real world \u2014 Salt Typhoon lurked inside US telecom networks for an extended period before discovery. It also affects our adherence to regulations like <Regulation>.",
        "cut": "3.1%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-IPS-SYS-05",
        "heading": "A3 Security-profile tuning",
        "sentence": "A medium business risk. Unpatched, exploitable services are attacked within days of a flaw going public \u2014 this is exactly what IPS signatures stop. This has been exploited in the real world \u2014 worms like WannaCry spread via the EternalBlue exploit, and Log4Shell was mass-exploited within days of disclosure. It also affects our adherence to regulations like <Regulation>.",
        "cut": "1.0%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-IPS-SYS-06",
        "heading": "A3 Security-profile tuning",
        "sentence": "A medium business risk. Unpatched, exploitable services are attacked within days of a flaw going public \u2014 this is exactly what IPS signatures stop. This has been exploited in the real world \u2014 worms like WannaCry spread via the EternalBlue exploit, and Log4Shell was mass-exploited within days of disclosure. It also affects our adherence to regulations like <Regulation>.",
        "cut": "1.3%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-IPS-URL-02",
        "heading": "A3 Security-profile tuning",
        "sentence": "A medium business risk. Unpatched, exploitable services are attacked within days of a flaw going public \u2014 this is exactly what IPS signatures stop. This has been exploited in the real world \u2014 worms like WannaCry spread via the EternalBlue exploit, and Log4Shell was mass-exploited within days of disclosure. It also affects our adherence to regulations like <Regulation>.",
        "cut": "1.6%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-IPS-PROC-07",
        "heading": "A3 Security-profile tuning",
        "sentence": "A medium business risk. Leaving this control unaddressed weakens the network's protection and widens exposure. Left unaddressed it is a directly exploitable weakness. It also affects our adherence to regulations like <Regulation>.",
        "cut": "1.9%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-IPS-PROC-08",
        "heading": "A3 Security-profile tuning",
        "sentence": "A medium business risk. Leaving this control unaddressed weakens the network's protection and widens exposure. Left unaddressed it is a directly exploitable weakness. It also affects our adherence to regulations like <Regulation>.",
        "cut": "2.2%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-IPS-LOG-08",
        "heading": "A3 Security-profile tuning",
        "sentence": "A medium business risk. Without logs, alerting and response, an intrusion runs undetected for months and the team is blind. This has been exploited in the real world \u2014 Salt Typhoon lurked inside US telecom networks for an extended period before discovery. It also affects our adherence to regulations like <Regulation>.",
        "cut": "2.5%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-MSEG-POL-06",
        "heading": "B1 Segmentation & zoning",
        "sentence": "A medium business risk. Without enforced east-west segmentation, an attacker who lands on one workload can pivot freely across a flat internal network to reach crown-jewel systems. This has been seen in the real world - the Target breach began at an HVAC vendor and pivoted across a flat network to the payment systems; NotPetya spread laterally across entire enterprises in minutes. It also affects our adherence to regulations like <Regulation>.",
        "cut": "2.8%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-MSEG-IDN-02",
        "heading": "B1 Segmentation & zoning",
        "sentence": "A medium business risk. Weak or shared access to the segmentation control plane lets an attacker seize the policy engine itself and switch off the segmentation. This has been seen in the real world - the Colonial Pipeline intrusion began with a single account that had no MFA. It also affects our adherence to regulations like <Regulation>.",
        "cut": "3.1%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-MSEG-SYS-02",
        "heading": "B1 Segmentation & zoning",
        "sentence": "A medium business risk. Ungoverned or stale segmentation rules quietly drift into permissive 'any-any' gaps that reopen the lateral-movement paths the control was meant to close. Left unaddressed it is a directly exploitable weakness. It also affects our adherence to regulations like <Regulation>.",
        "cut": "1.0%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-MSEG-SOC-02",
        "heading": "B1 Segmentation & zoning",
        "sentence": "A medium business risk. Without east-west flow logs and alerting, lateral movement runs undetected for months and the team is blind to the spread. This has been seen in the real world - Salt Typhoon lurked inside US telecom networks for an extended period before discovery. It also affects our adherence to regulations like <Regulation>.",
        "cut": "1.3%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-MSEG-SOC-09",
        "heading": "B1 Segmentation & zoning",
        "sentence": "A high business risk. Without east-west flow logs and alerting, lateral movement runs undetected for months and the team is blind to the spread. This has been seen in the real world - Salt Typhoon lurked inside US telecom networks for an extended period before discovery. It also affects our adherence to regulations like <Regulation>.",
        "cut": "1.6%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-NAC-ARCH-02",
        "heading": "B1 Segmentation & zoning",
        "sentence": "A medium business risk. An undersized NAC drops or delays authentications under peak load, forcing bypass.",
        "cut": "1.9%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-NAC-AUTH-05",
        "heading": "A2 Rule-base edit",
        "sentence": "A medium business risk. Without a central identity source, access can't be tied to real users or revoked centrally.",
        "cut": "2.2%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-NAC-POSTURE-02",
        "heading": "A2 Rule-base edit",
        "sentence": "A medium business risk. A single local agent is easily bypassed; authoritative MDM/EDR compliance is harder to spoof.",
        "cut": "2.5%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-NAC-GUEST-01",
        "heading": "A2 Rule-base edit",
        "sentence": "A medium business risk. Unmanaged guest access (shared static password, no isolation) becomes an open door to the LAN.",
        "cut": "2.8%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-NAC-GUEST-02",
        "heading": "A2 Rule-base edit",
        "sentence": "A medium business risk. Manual BYOD with shared keys can't be revoked per device and spreads uncontrolled access.",
        "cut": "3.1%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-NAC-SYS-05",
        "heading": "A6 Platform hardening",
        "sentence": "A medium business risk. An expired licence can drop posture, profiling feeds or enforcement capacity.",
        "cut": "1.0%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-NAC-SOC-02",
        "heading": "A2 Rule-base edit",
        "sentence": "A medium business risk. Unrecorded policy changes hide tampering with who can access the network.",
        "cut": "1.3%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-NGFW-ARCH-05",
        "heading": "B1 Segmentation & zoning",
        "sentence": "A Medium business risk. A flat or poorly-isolated network lets an attacker who lands on one host move freely to critical systems (ATT&CK T1021). This has been exploited in the real world \u2014 In the Target breach, attackers crossed a flat network from a vendor link straight into payment systems. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
        "cut": "1.6%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-NGFW-ARCH-06",
        "heading": "B1 Segmentation & zoning",
        "sentence": "A Medium business risk. A flat or poorly-isolated network lets an attacker who lands on one host move freely to critical systems (ATT&CK T1021). This has been exploited in the real world \u2014 In the Target breach, attackers crossed a flat network from a vendor link straight into payment systems. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
        "cut": "1.9%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-NGFW-ARCH-07",
        "heading": "B2 Placement & topology",
        "sentence": "A Medium business risk. A flat or poorly-isolated network lets an attacker who lands on one host move freely to critical systems (ATT&CK T1021). This has been exploited in the real world \u2014 In the Target breach, attackers crossed a flat network from a vendor link straight into payment systems. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
        "cut": "2.2%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-NGFW-ARCH-08",
        "heading": "B2 Placement & topology",
        "sentence": "A Medium business risk. A flat or poorly-isolated network lets an attacker who lands on one host move freely to critical systems (ATT&CK T1021). This has been exploited in the real world \u2014 In the Target breach, attackers crossed a flat network from a vendor link straight into payment systems. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
        "cut": "2.5%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-NGFW-ARCH-09",
        "heading": "B1 Segmentation & zoning",
        "sentence": "A Medium business risk. A flat or poorly-isolated network lets an attacker who lands on one host move freely to critical systems (ATT&CK T1021). This has been exploited in the real world \u2014 In the Target breach, attackers crossed a flat network from a vendor link straight into payment systems. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
        "cut": "2.8%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-NGFW-ARCH-12",
        "heading": "B1 Segmentation & zoning",
        "sentence": "A Medium business risk. A flat or poorly-isolated network lets an attacker who lands on one host move freely to critical systems (ATT&CK T1021). This has been exploited in the real world \u2014 In the Target breach, attackers crossed a flat network from a vendor link straight into payment systems. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
        "cut": "3.1%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-NGFW-POL-01",
        "heading": "A2 Rule-base edit",
        "sentence": "A Medium business risk. A gap here weakens the firewall's protection and gives attackers an opening. This has been exploited in the real world \u2014 In 2023\u201324, state-linked actors mass-exploited unpatched Ivanti, Fortinet and Cisco edge appliances to break into government and enterprise networks. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
        "cut": "1.0%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-NGFW-IDN-03",
        "heading": "A5 Identity integration",
        "sentence": "A Medium business risk. Weak or never-locked passwords fall to brute-force and password-spraying (ATT&CK T1110). This has been exploited in the real world \u2014 In 2024, the Russian state group Midnight Blizzard (APT29) used password spraying to breach Microsoft's corporate email. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
        "cut": "1.3%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-NGFW-IDN-04",
        "heading": "A5 Identity integration",
        "sentence": "A Medium business risk. Weak or never-locked passwords fall to brute-force and password-spraying (ATT&CK T1110). This has been exploited in the real world \u2014 In 2024, the Russian state group Midnight Blizzard (APT29) used password spraying to breach Microsoft's corporate email. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
        "cut": "1.6%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-NGFW-IDN-05",
        "heading": "A5 Identity integration",
        "sentence": "A Medium business risk. Weak or never-locked passwords fall to brute-force and password-spraying (ATT&CK T1110). This has been exploited in the real world \u2014 In 2024, the Russian state group Midnight Blizzard (APT29) used password spraying to breach Microsoft's corporate email. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
        "cut": "1.9%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-NGFW-IDN-06",
        "heading": "A5 Identity integration",
        "sentence": "A Medium business risk. Weak or never-locked passwords fall to brute-force and password-spraying (ATT&CK T1110). This has been exploited in the real world \u2014 In 2024, the Russian state group Midnight Blizzard (APT29) used password spraying to breach Microsoft's corporate email. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
        "cut": "2.2%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-NGFW-IDN-13",
        "heading": "A5 Identity integration",
        "sentence": "A Medium business risk. Weak or never-locked passwords fall to brute-force and password-spraying (ATT&CK T1110). This has been exploited in the real world \u2014 In 2024, the Russian state group Midnight Blizzard (APT29) used password spraying to breach Microsoft's corporate email. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
        "cut": "2.5%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-NGFW-IDN-16",
        "heading": "A5 Identity integration",
        "sentence": "A Medium business risk. Weak or never-locked passwords fall to brute-force and password-spraying (ATT&CK T1110). This has been exploited in the real world \u2014 In 2024, the Russian state group Midnight Blizzard (APT29) used password spraying to breach Microsoft's corporate email. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
        "cut": "2.8%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-NGFW-IDN-20",
        "heading": "A5 Identity integration",
        "sentence": "A Medium business risk. Weak or never-locked passwords fall to brute-force and password-spraying (ATT&CK T1110). This has been exploited in the real world \u2014 In 2024, the Russian state group Midnight Blizzard (APT29) used password spraying to breach Microsoft's corporate email. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
        "cut": "3.1%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-NGFW-IDN-21",
        "heading": "A5 Identity integration",
        "sentence": "A Medium business risk. Weak or never-locked passwords fall to brute-force and password-spraying (ATT&CK T1110). This has been exploited in the real world \u2014 In 2024, the Russian state group Midnight Blizzard (APT29) used password spraying to breach Microsoft's corporate email. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
        "cut": "1.0%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-NGFW-IDN-24",
        "heading": "A5 Identity integration",
        "sentence": "A Medium business risk. Weak or never-locked passwords fall to brute-force and password-spraying (ATT&CK T1110). This has been exploited in the real world \u2014 In 2024, the Russian state group Midnight Blizzard (APT29) used password spraying to breach Microsoft's corporate email. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
        "cut": "1.3%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-NGFW-IDN-25",
        "heading": "A5 Identity integration",
        "sentence": "A Medium business risk. Weak or never-locked passwords fall to brute-force and password-spraying (ATT&CK T1110). This has been exploited in the real world \u2014 In 2024, the Russian state group Midnight Blizzard (APT29) used password spraying to breach Microsoft's corporate email. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
        "cut": "1.6%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-NGFW-IDN-26",
        "heading": "A5 Identity integration",
        "sentence": "A Medium business risk. Over-privileged admin accounts mean one compromised login controls the entire firewall. This has been exploited in the real world \u2014 Scattered Spider abused valid, over-privileged accounts to breach MGM Resorts and Caesars. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
        "cut": "1.9%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-NGFW-IDN-27",
        "heading": "A5 Identity integration",
        "sentence": "A Medium business risk. Weak or never-locked passwords fall to brute-force and password-spraying (ATT&CK T1110). This has been exploited in the real world \u2014 In 2024, the Russian state group Midnight Blizzard (APT29) used password spraying to breach Microsoft's corporate email. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
        "cut": "2.2%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-NGFW-POL-08",
        "heading": "A2 Rule-base edit",
        "sentence": "A Medium business risk. Malware reaches its command server and data is smuggled out over DNS, unseen by other controls (ATT&CK T1071.004 / T1048). This has been exploited in the real world \u2014 The SolarWinds Sunburst backdoor used DNS-based command-and-control to reach thousands of networks. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
        "cut": "2.5%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-NGFW-POL-11",
        "heading": "A2 Rule-base edit",
        "sentence": "A Medium business risk. A flood of traffic takes critical services offline. This has been exploited in the real world \u2014 The Mirai botnet's spoofed-traffic DDoS knocked Dyn \u2014 and with it Twitter, Netflix and Reddit \u2014 offline. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
        "cut": "2.8%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-NGFW-POL-19",
        "heading": "A2 Rule-base edit",
        "sentence": "A Medium business risk. If Telnet (or HTTP) is left open for management, admin passwords travel in clear text and anyone on the path can capture them and take over the device \u2014 these legacy protocols have no encryption or integrity protection (ATT&CK T1040). This has been exploited in the real world \u2014 The Mirai botnet hijacked hundreds of thousands of devices left on open Telnet with default credentials. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
        "cut": "3.1%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-NGFW-POL-20",
        "heading": "A2 Rule-base edit",
        "sentence": "A Medium business risk. A gap here weakens the firewall's protection and gives attackers an opening. This has been exploited in the real world \u2014 In 2023\u201324, state-linked actors mass-exploited unpatched Ivanti, Fortinet and Cisco edge appliances to break into government and enterprise networks. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
        "cut": "1.0%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-NGFW-POL-22",
        "heading": "A2 Rule-base edit",
        "sentence": "A Medium business risk. A gap here weakens the firewall's protection and gives attackers an opening. This has been exploited in the real world \u2014 In 2023\u201324, state-linked actors mass-exploited unpatched Ivanti, Fortinet and Cisco edge appliances to break into government and enterprise networks. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
        "cut": "1.3%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-NGFW-POL-24",
        "heading": "A2 Rule-base edit",
        "sentence": "A Medium business risk. A gap here weakens the firewall's protection and gives attackers an opening. This has been exploited in the real world \u2014 In 2023\u201324, state-linked actors mass-exploited unpatched Ivanti, Fortinet and Cisco edge appliances to break into government and enterprise networks. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
        "cut": "1.6%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-NGFW-POL-26",
        "heading": "A2 Rule-base edit",
        "sentence": "A Medium business risk. A gap here weakens the firewall's protection and gives attackers an opening. This has been exploited in the real world \u2014 In 2023\u201324, state-linked actors mass-exploited unpatched Ivanti, Fortinet and Cisco edge appliances to break into government and enterprise networks. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
        "cut": "1.9%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-NGFW-POL-27",
        "heading": "A2 Rule-base edit",
        "sentence": "A Medium business risk. Managing the device over unencrypted protocols exposes credentials and sessions to sniffing and hijack on the network path (ATT&CK T1040). This has been exploited in the real world \u2014 The Mirai botnet hijacked hundreds of thousands of devices left on open Telnet with default credentials. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
        "cut": "2.2%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-NGFW-POL-30",
        "heading": "A2 Rule-base edit",
        "sentence": "A Medium business risk. Managing the device over unencrypted protocols exposes credentials and sessions to sniffing and hijack on the network path (ATT&CK T1040). This has been exploited in the real world \u2014 The Mirai botnet hijacked hundreds of thousands of devices left on open Telnet with default credentials. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
        "cut": "2.5%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-NGFW-POL-34",
        "heading": "A2 Rule-base edit",
        "sentence": "A Medium business risk. A gap here weakens the firewall's protection and gives attackers an opening. This has been exploited in the real world \u2014 In 2023\u201324, state-linked actors mass-exploited unpatched Ivanti, Fortinet and Cisco edge appliances to break into government and enterprise networks. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
        "cut": "2.8%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-NGFW-VFW-01",
        "heading": "A2 Rule-base edit",
        "sentence": "A Medium business risk. A flat or poorly-isolated network lets an attacker who lands on one host move freely to critical systems (ATT&CK T1021). This has been exploited in the real world \u2014 In the Target breach, attackers crossed a flat network from a vendor link straight into payment systems. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
        "cut": "3.1%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-NGFW-VFW-02",
        "heading": "A2 Rule-base edit",
        "sentence": "A Medium business risk. A flat or poorly-isolated network lets an attacker who lands on one host move freely to critical systems (ATT&CK T1021). This has been exploited in the real world \u2014 In the Target breach, attackers crossed a flat network from a vendor link straight into payment systems. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
        "cut": "1.0%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-NGFW-VFW-03",
        "heading": "A2 Rule-base edit",
        "sentence": "A Medium business risk. A flat or poorly-isolated network lets an attacker who lands on one host move freely to critical systems (ATT&CK T1021). This has been exploited in the real world \u2014 In the Target breach, attackers crossed a flat network from a vendor link straight into payment systems. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
        "cut": "1.3%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-NGFW-VFW-04",
        "heading": "A2 Rule-base edit",
        "sentence": "A Medium business risk. A flat or poorly-isolated network lets an attacker who lands on one host move freely to critical systems (ATT&CK T1021). This has been exploited in the real world \u2014 In the Target breach, attackers crossed a flat network from a vendor link straight into payment systems. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
        "cut": "1.6%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-NGFW-VFW-05",
        "heading": "A2 Rule-base edit",
        "sentence": "A Medium business risk. A flat or poorly-isolated network lets an attacker who lands on one host move freely to critical systems (ATT&CK T1021). This has been exploited in the real world \u2014 In the Target breach, attackers crossed a flat network from a vendor link straight into payment systems. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
        "cut": "1.9%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-NGFW-VFW-06",
        "heading": "A2 Rule-base edit",
        "sentence": "A Medium business risk. A flat or poorly-isolated network lets an attacker who lands on one host move freely to critical systems (ATT&CK T1021). This has been exploited in the real world \u2014 In the Target breach, attackers crossed a flat network from a vendor link straight into payment systems. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
        "cut": "2.2%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-NGFW-VFW-08",
        "heading": "A2 Rule-base edit",
        "sentence": "A Medium business risk. A flat or poorly-isolated network lets an attacker who lands on one host move freely to critical systems (ATT&CK T1021). This has been exploited in the real world \u2014 In the Target breach, attackers crossed a flat network from a vendor link straight into payment systems. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
        "cut": "2.5%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-NGFW-VFW-10",
        "heading": "A2 Rule-base edit",
        "sentence": "A Medium business risk. A flat or poorly-isolated network lets an attacker who lands on one host move freely to critical systems (ATT&CK T1021). This has been exploited in the real world \u2014 In the Target breach, attackers crossed a flat network from a vendor link straight into payment systems. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
        "cut": "2.8%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-NGFW-ARCH-25",
        "heading": "A2 Rule-base edit",
        "sentence": "A Medium business risk. A flat or poorly-isolated network lets an attacker who lands on one host move freely to critical systems (ATT&CK T1021). This has been exploited in the real world \u2014 In the Target breach, attackers crossed a flat network from a vendor link straight into payment systems. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
        "cut": "3.1%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-NGFW-ARCH-27",
        "heading": "A2 Rule-base edit",
        "sentence": "A Medium business risk. A flat or poorly-isolated network lets an attacker who lands on one host move freely to critical systems (ATT&CK T1021). This has been exploited in the real world \u2014 In the Target breach, attackers crossed a flat network from a vendor link straight into payment systems. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
        "cut": "1.0%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-NGFW-ARCH-28",
        "heading": "A2 Rule-base edit",
        "sentence": "A Medium business risk. A flat or poorly-isolated network lets an attacker who lands on one host move freely to critical systems (ATT&CK T1021). This has been exploited in the real world \u2014 In the Target breach, attackers crossed a flat network from a vendor link straight into payment systems. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
        "cut": "1.3%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-NGFW-ARCH-29",
        "heading": "A2 Rule-base edit",
        "sentence": "A Medium business risk. A flat or poorly-isolated network lets an attacker who lands on one host move freely to critical systems (ATT&CK T1021). This has been exploited in the real world \u2014 In the Target breach, attackers crossed a flat network from a vendor link straight into payment systems. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
        "cut": "1.6%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-NGFW-INF-01",
        "heading": "A2 Rule-base edit",
        "sentence": "A Medium business risk. A gap here weakens the firewall's protection and gives attackers an opening. This has been exploited in the real world \u2014 In 2023\u201324, state-linked actors mass-exploited unpatched Ivanti, Fortinet and Cisco edge appliances to break into government and enterprise networks. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
        "cut": "1.9%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-NGFW-INF-02",
        "heading": "A2 Rule-base edit",
        "sentence": "A Medium business risk. A gap here weakens the firewall's protection and gives attackers an opening. This has been exploited in the real world \u2014 In 2023\u201324, state-linked actors mass-exploited unpatched Ivanti, Fortinet and Cisco edge appliances to break into government and enterprise networks. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
        "cut": "2.2%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-NGFW-INF-04",
        "heading": "A2 Rule-base edit",
        "sentence": "A Medium business risk. A gap here weakens the firewall's protection and gives attackers an opening. This has been exploited in the real world \u2014 In 2023\u201324, state-linked actors mass-exploited unpatched Ivanti, Fortinet and Cisco edge appliances to break into government and enterprise networks. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
        "cut": "2.5%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-NGFW-INF-05",
        "heading": "A2 Rule-base edit",
        "sentence": "A Medium business risk. A gap here weakens the firewall's protection and gives attackers an opening. This has been exploited in the real world \u2014 In 2023\u201324, state-linked actors mass-exploited unpatched Ivanti, Fortinet and Cisco edge appliances to break into government and enterprise networks. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
        "cut": "2.8%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-NGFW-WEB-29",
        "heading": "A2 Rule-base edit",
        "sentence": "A Medium business risk. Users reach malicious or phishing sites and hand over credentials or download malware (ATT&CK T1566). This has been exploited in the real world \u2014 Scattered Spider phished and social-engineered its way into MGM Resorts and Caesars. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
        "cut": "3.1%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-NGFW-POL-58",
        "heading": "A2 Rule-base edit",
        "sentence": "A Medium risk. Without geo-blocking, your firewall accepts connections from every country on earth \u2014 including regions you never do business with, where much attack and botnet traffic originates.",
        "cut": "1.0%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-NGFW-IDN-42",
        "heading": "A5 Identity integration",
        "sentence": "A Medium business risk. Weak or never-locked passwords fall to brute-force and password-spraying (ATT&CK T1110). This has been exploited in the real world \u2014 In 2024, the Russian state group Midnight Blizzard (APT29) used password spraying to breach Microsoft's corporate email. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
        "cut": "1.3%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-NGFW-IDN-46",
        "heading": "A5 Identity integration",
        "sentence": "A Medium business risk. Weak or never-locked passwords fall to brute-force and password-spraying (ATT&CK T1110). This has been exploited in the real world \u2014 In 2024, the Russian state group Midnight Blizzard (APT29) used password spraying to breach Microsoft's corporate email. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
        "cut": "1.6%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-NGFW-SYS-19",
        "heading": "A6 Platform hardening",
        "sentence": "A Medium business risk. If retired firewalls are not sanitised, their stored configs, keys and credentials can be recovered from disposed or returned hardware. Recovered secrets can compromise systems long after decommissioning. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
        "cut": "1.9%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-NGFW-ACC-58",
        "heading": "A2 Rule-base edit",
        "sentence": "A Medium business risk. Without 802.1X on access interfaces, an attacker who plugs into or spoofs a port can forward traffic through the firewall and bypass link-layer access controls. This is a physical/link-layer access gap on internal interfaces. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
        "cut": "2.2%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-RTSW-MGMT-11",
        "heading": "A2 Rule-base edit",
        "sentence": "A medium business risk. Cleartext or exposed management protocols and unhardened services hand attackers the device itself. This has been seen in the real world - the Mirai botnet hijacked network devices left on open management protocols with default credentials, and Cisco Smart Install has been abused to pull configs and run code on switches left exposed. It also affects our adherence to regulations like <Regulation>.",
        "cut": "2.5%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-RTSW-CP-05",
        "heading": "A2 Rule-base edit",
        "sentence": "A medium business risk. Cleartext or exposed management protocols and unhardened services hand attackers the device itself. This has been seen in the real world - the Mirai botnet hijacked network devices left on open management protocols with default credentials, and Cisco Smart Install has been abused to pull configs and run code on switches left exposed. It also affects our adherence to regulations like <Regulation>.",
        "cut": "2.8%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-RTSW-L2-05",
        "heading": "A2 Rule-base edit",
        "sentence": "A medium business risk. Cleartext or exposed management protocols and unhardened services hand attackers the device itself. This has been seen in the real world - the Mirai botnet hijacked network devices left on open management protocols with default credentials, and Cisco Smart Install has been abused to pull configs and run code on switches left exposed. It also affects our adherence to regulations like <Regulation>.",
        "cut": "3.1%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-RTSW-SYS-05",
        "heading": "A6 Platform hardening",
        "sentence": "A medium business risk. Devices left on end-of-life or unpatched firmware are exploited soon after a flaw becomes public. This has been seen in the real world - state actors have mass-exploited unpatched edge routers and switches to establish footholds in enterprise networks. It also affects our adherence to regulations like <Regulation>.",
        "cut": "1.0%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-RTSW-VPN-03",
        "heading": "A2 Rule-base edit",
        "sentence": "A medium business risk. A VPN headend using weak crypto or no MFA is a direct remote entry point into the internal network. This has been seen in the real world - the Colonial Pipeline intrusion began through a remote-access account that had no MFA. It also affects our adherence to regulations like <Regulation>.",
        "cut": "1.3%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-RTSW-SOC-02",
        "heading": "A2 Rule-base edit",
        "sentence": "A medium business risk. Without logging, flow visibility and alerting, an intrusion in the network core runs undetected for months. This has been seen in the real world - Salt Typhoon actors lurked inside telecom provider networks for an extended period before discovery. It also affects our adherence to regulations like <Regulation>.",
        "cut": "1.6%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-RTSW-SOC-04",
        "heading": "A2 Rule-base edit",
        "sentence": "A medium business risk. Without logging, flow visibility and alerting, an intrusion in the network core runs undetected for months. This has been seen in the real world - Salt Typhoon actors lurked inside telecom provider networks for an extended period before discovery. It also affects our adherence to regulations like <Regulation>.",
        "cut": "1.9%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-RTSW-CP-10",
        "heading": "A2 Rule-base edit",
        "sentence": "A medium business risk. Unauthenticated routing and an unprotected control plane let an attacker hijack or flood the forwarding path. This has been seen in the real world - BGP route hijacks have redirected large volumes of internet traffic through attacker-controlled networks, and control-plane floods have taken core devices offline. It also affects our adherence to regulations like <Regulation>.",
        "cut": "2.2%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-SDWAN-ARCH-04",
        "heading": "B1 Segmentation & zoning",
        "sentence": "A medium business risk. An undersized fabric drops tunnels or degrades under peak encrypted load.",
        "cut": "2.5%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-SDWAN-BREAK-02",
        "heading": "A2 Rule-base edit",
        "sentence": "A medium business risk. Without DNS filtering at breakout, branch hosts reach malware and C2 domains directly.",
        "cut": "2.8%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-SDWAN-BREAK-04",
        "heading": "A2 Rule-base edit",
        "sentence": "A medium business risk. Permissive egress lets malware and exfiltration leave the branch unchecked.",
        "cut": "3.1%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-SDWAN-SYS-05",
        "heading": "A6 Platform hardening",
        "sentence": "A medium business risk. An expired subscription can drop threat updates, features or capacity across the fabric.",
        "cut": "1.0%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-SDWAN-SOC-02",
        "heading": "A2 Rule-base edit",
        "sentence": "A medium business risk. Unrecorded config changes hide tampering with the fabric.",
        "cut": "1.3%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-SDWAN-BREAK-07",
        "heading": "A2 Rule-base edit",
        "sentence": "A medium business risk. Without URL filtering, branch users reach malicious or risky web destinations that DNS filtering misses.",
        "cut": "1.6%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-SDWAN-BREAK-08",
        "heading": "A2 Rule-base edit",
        "sentence": "A medium business risk. Without geo-based rules, the edge accepts and initiates traffic to high-risk countries with no business need.",
        "cut": "1.9%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-SDWAN-SYS-08",
        "heading": "A6 Platform hardening",
        "sentence": "A medium business risk. Open access ports let an attacker attach a rogue device or flood the CAM table at the branch LAN edge.",
        "cut": "2.2%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-SWG-URL-05",
        "heading": "A2 Rule-base edit",
        "sentence": "A medium business risk. Users reach malicious and compromised sites that push malware straight to the endpoint. This has been exploited in the real world \u2014 SocGholish and drive-by campaigns deliver malware through compromised and malicious websites. It also affects our adherence to regulations like <Regulation>.",
        "cut": "2.5%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-SWG-URL-08",
        "heading": "A2 Rule-base edit",
        "sentence": "A medium business risk. Compromised hosts beacon out to command-and-control hidden in ordinary web traffic. This has been exploited in the real world \u2014 the SolarWinds Sunburst backdoor reached thousands of networks over covert web command-and-control. It also affects our adherence to regulations like <Regulation>.",
        "cut": "2.8%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-SWG-APP-01",
        "heading": "A2 Rule-base edit",
        "sentence": "A medium business risk. Unsanctioned apps and shadow-IT SaaS move corporate data outside any control. This has been exploited in the real world \u2014 attackers abused OAuth app consent to reach Microsoft corporate mailboxes in the Midnight Blizzard breach. It also affects our adherence to regulations like <Regulation>.",
        "cut": "3.1%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-SWG-APP-04",
        "heading": "A2 Rule-base edit",
        "sentence": "A medium business risk. Unsanctioned apps and shadow-IT SaaS move corporate data outside any control. This has been exploited in the real world \u2014 attackers abused OAuth app consent to reach Microsoft corporate mailboxes in the Midnight Blizzard breach. It also affects our adherence to regulations like <Regulation>.",
        "cut": "1.0%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-SWG-APP-05",
        "heading": "A2 Rule-base edit",
        "sentence": "A medium business risk. Unsanctioned apps and shadow-IT SaaS move corporate data outside any control. This has been exploited in the real world \u2014 attackers abused OAuth app consent to reach Microsoft corporate mailboxes in the Midnight Blizzard breach. It also affects our adherence to regulations like <Regulation>.",
        "cut": "1.3%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-SWG-APP-06",
        "heading": "A2 Rule-base edit",
        "sentence": "A medium business risk. Unsanctioned apps and shadow-IT SaaS move corporate data outside any control. This has been exploited in the real world \u2014 attackers abused OAuth app consent to reach Microsoft corporate mailboxes in the Midnight Blizzard breach. It also affects our adherence to regulations like <Regulation>.",
        "cut": "1.6%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-SWG-APP-07",
        "heading": "A2 Rule-base edit",
        "sentence": "A medium business risk. Unsanctioned apps and shadow-IT SaaS move corporate data outside any control. This has been exploited in the real world \u2014 attackers abused OAuth app consent to reach Microsoft corporate mailboxes in the Midnight Blizzard breach. It also affects our adherence to regulations like <Regulation>.",
        "cut": "1.9%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-SWG-IDN-03",
        "heading": "A5 Identity integration",
        "sentence": "A medium business risk. Leaving this control unaddressed weakens web protection and widens exposure. Left unaddressed it is a directly exploitable weakness. It also affects our adherence to regulations like <Regulation>.",
        "cut": "2.2%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-SWG-IDN-05",
        "heading": "A5 Identity integration",
        "sentence": "A medium business risk. Leaving this control unaddressed weakens web protection and widens exposure. Left unaddressed it is a directly exploitable weakness. It also affects our adherence to regulations like <Regulation>.",
        "cut": "2.5%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-SWG-ACC-05",
        "heading": "A2 Rule-base edit",
        "sentence": "A medium business risk. Weak admin access lets an attacker seize the web gateway and disable protection for everyone. This has been exploited in the real world \u2014 the Colonial Pipeline attack began with a single account that had no MFA. It also affects our adherence to regulations like <Regulation>.",
        "cut": "2.8%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-SWG-SOC-02",
        "heading": "A2 Rule-base edit",
        "sentence": "A medium business risk. Users reach malicious and compromised sites that push malware straight to the endpoint. This has been exploited in the real world \u2014 SocGholish and drive-by campaigns deliver malware through compromised and malicious websites. It also affects our adherence to regulations like <Regulation>.",
        "cut": "3.1%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-SWG-SOC-03",
        "heading": "A2 Rule-base edit",
        "sentence": "A medium business risk. Web activity goes unlogged, so an intrusion runs undetected and cannot be investigated. This has been exploited in the real world \u2014 Salt Typhoon lurked inside US telecom networks for an extended period before discovery. It also affects our adherence to regulations like <Regulation>.",
        "cut": "1.0%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-SWG-SOC-04",
        "heading": "A2 Rule-base edit",
        "sentence": "A medium business risk. Sensitive data walks out over the web with nothing inspecting the upload. This has been exploited in the real world \u2014 the MOVEit / Cl0p campaign exfiltrated data on tens of millions of people from thousands of organisations. It also affects our adherence to regulations like <Regulation>.",
        "cut": "1.3%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-SWG-SOC-05",
        "heading": "A2 Rule-base edit",
        "sentence": "A medium business risk. Web activity goes unlogged, so an intrusion runs undetected and cannot be investigated. This has been exploited in the real world \u2014 Salt Typhoon lurked inside US telecom networks for an extended period before discovery. It also affects our adherence to regulations like <Regulation>.",
        "cut": "1.6%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-SWG-SOC-09",
        "heading": "A2 Rule-base edit",
        "sentence": "A medium business risk. Users reach malicious and compromised sites that push malware straight to the endpoint. This has been exploited in the real world \u2014 SocGholish and drive-by campaigns deliver malware through compromised and malicious websites. It also affects our adherence to regulations like <Regulation>.",
        "cut": "1.9%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-SWG-SASE-08",
        "heading": "A2 Rule-base edit",
        "sentence": "A medium business risk. Leaked long-lived API tokens hand attackers programmatic control of the tenant. Left unaddressed it is a directly exploitable weakness. It also affects our adherence to regulations like <Regulation>.",
        "cut": "2.2%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-SWG-SASE-13",
        "heading": "A2 Rule-base edit",
        "sentence": "A medium business risk. Without CA trust, decryption fails open or trains users to ignore certificate warnings. Left unaddressed it is a directly exploitable weakness. It also affects our adherence to regulations like <Regulation>.",
        "cut": "2.5%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-SWG-SASE-15",
        "heading": "A2 Rule-base edit",
        "sentence": "A medium business risk. An undefined cloud-outage failure mode can silently drop protection or black-hole all traffic. Left unaddressed it is a directly exploitable weakness. It also affects our adherence to regulations like <Regulation>.",
        "cut": "2.8%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-SWG-URL-14",
        "heading": "A2 Rule-base edit",
        "sentence": "A medium business risk. Users reach malicious and compromised sites that push malware straight to the endpoint. This has been exploited in the real world \u2014 SocGholish and drive-by campaigns deliver malware through compromised and malicious websites. It also affects our adherence to regulations like <Regulation>.",
        "cut": "3.1%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-SWG-URL-16",
        "heading": "A2 Rule-base edit",
        "sentence": "A medium business risk. Users reach malicious and compromised sites that push malware straight to the endpoint. This has been exploited in the real world \u2014 SocGholish and drive-by campaigns deliver malware through compromised and malicious websites. It also affects our adherence to regulations like <Regulation>.",
        "cut": "1.0%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-SWG-APP-09",
        "heading": "A2 Rule-base edit",
        "sentence": "A medium business risk. Users reach malicious and compromised sites that push malware straight to the endpoint. This has been exploited in the real world \u2014 SocGholish and drive-by campaigns deliver malware through compromised and malicious websites. It also affects our adherence to regulations like <Regulation>.",
        "cut": "1.3%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-SWG-SYS-06",
        "heading": "A6 Platform hardening",
        "sentence": "A high business risk. Most malware now hides in encrypted traffic; a broad decryption bypass blinds the gateway. Left unaddressed it is a directly exploitable weakness. It also affects our adherence to regulations like <Regulation>.",
        "cut": "1.6%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-SWG-SYS-07",
        "heading": "A6 Platform hardening",
        "sentence": "A high business risk. Most malware now hides in encrypted traffic; a broad decryption bypass blinds the gateway. Left unaddressed it is a directly exploitable weakness. It also affects our adherence to regulations like <Regulation>.",
        "cut": "1.9%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-SWG-SYS-08",
        "heading": "A6 Platform hardening",
        "sentence": "A high business risk. Most malware now hides in encrypted traffic; a broad decryption bypass blinds the gateway. Left unaddressed it is a directly exploitable weakness. It also affects our adherence to regulations like <Regulation>.",
        "cut": "2.2%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-SWG-URL-18",
        "heading": "A2 Rule-base edit",
        "sentence": "A medium business risk. Users reach malicious and compromised sites that push malware straight to the endpoint. This has been exploited in the real world \u2014 SocGholish and drive-by campaigns deliver malware through compromised and malicious websites. It also affects our adherence to regulations like <Regulation>.",
        "cut": "2.5%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-SWG-URL-19",
        "heading": "A2 Rule-base edit",
        "sentence": "A medium business risk. Users reach malicious and compromised sites that push malware straight to the endpoint. This has been exploited in the real world \u2014 SocGholish and drive-by campaigns deliver malware through compromised and malicious websites. It also affects our adherence to regulations like <Regulation>.",
        "cut": "2.8%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-VPN-SYS-03",
        "heading": "A6 Platform hardening",
        "sentence": "A medium business risk. Ungoverned change and licensing gaps quietly erode the remote-access controls the business relies on. Left unaddressed it is a directly exploitable weakness. It also affects our adherence to regulations like <Regulation>.",
        "cut": "3.1%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-VPN-CRYPTO-03",
        "heading": "A2 Rule-base edit",
        "sentence": "A medium business risk. Internet-facing VPN gateways are prime targets \u2014 a single unpatched or misconfigured edge appliance becomes the way in. This has been exploited in the real world \u2014 state-linked and criminal actors have mass-exploited internet-facing enterprise VPN gateways to gain initial access and move laterally. It also affects our adherence to regulations like <Regulation>.",
        "cut": "1.0%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-VPN-ACC-06",
        "heading": "A2 Rule-base edit",
        "sentence": "A medium business risk. Weak, shared or default administrator access lets an attacker seize the VPN gateway itself and every session on it. This has been exploited in the real world \u2014 the Colonial Pipeline attack began with a single remote-access account that had no MFA. It also affects our adherence to regulations like <Regulation>.",
        "cut": "1.3%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-VPN-SOC-02",
        "heading": "A2 Rule-base edit",
        "sentence": "A medium business risk. Without logs, alerting and response, an attacker abusing remote access runs undetected for weeks and the team is blind. This has been exploited in the real world \u2014 intruders lived inside compromised networks for extended periods before defenders noticed. It also affects our adherence to regulations like <Regulation>.",
        "cut": "1.6%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-VPN-ARCH-07",
        "heading": "B2 Placement & topology",
        "sentence": "A high business risk. Internet-facing VPN gateways are prime targets \u2014 a single unpatched or misconfigured edge appliance becomes the way in. This has been exploited in the real world \u2014 state-linked and criminal actors have mass-exploited internet-facing enterprise VPN gateways to gain initial access and move laterally. It also affects our adherence to regulations like <Regulation>.",
        "cut": "1.9%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-VPN-SOC-08",
        "heading": "A2 Rule-base edit",
        "sentence": "A high business risk. Without logs, alerting and response, an attacker abusing remote access runs undetected for weeks and the team is blind. This has been exploited in the real world \u2014 intruders lived inside compromised networks for extended periods before defenders noticed. It also affects our adherence to regulations like <Regulation>.",
        "cut": "2.2%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-VPN-CRYPTO-10",
        "heading": "A2 Rule-base edit",
        "sentence": "A high business risk. Weak or downgraded tunnel crypto lets an attacker on the path intercept or tamper with remote-access traffic. Left unaddressed it is a directly exploitable weakness. It also affects our adherence to regulations like <Regulation>.",
        "cut": "2.5%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-WL-ARCH-03",
        "heading": "B2 Placement & topology",
        "sentence": "A medium business risk. Wi-Fi that bleeds beyond the building, or an AP left physically exposed, lets an attacker attack the network from the car park without ever entering. This has happened in the real world \u2014 the TJX/TJ Maxx breach was carried out from outside a store, over its wireless signal. It also affects our adherence to regulations like <Regulation>.",
        "cut": "2.8%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-WL-ARCH-04",
        "heading": "B1 Segmentation & zoning",
        "sentence": "A medium business risk. Wi-Fi that bleeds beyond the building, or an AP left physically exposed, lets an attacker attack the network from the car park without ever entering. This has happened in the real world \u2014 the TJX/TJ Maxx breach was carried out from outside a store, over its wireless signal. It also affects our adherence to regulations like <Regulation>.",
        "cut": "3.1%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-WL-ARCH-05",
        "heading": "B1 Segmentation & zoning",
        "sentence": "A medium business risk. Weak or missing wireless encryption lets an attacker within radio range capture and decrypt traffic, and crack a shared key offline. This has happened in the real world \u2014 attackers cracked weak Wi-Fi encryption in the TJX/TJ Maxx retail breach to steal tens of millions of payment-card records, and the KRACK weakness showed WPA2 handshakes could be replayed to decrypt traffic. It also affects our adherence to regulations like <Regulation>.",
        "cut": "1.0%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-WL-ENC-08",
        "heading": "A2 Rule-base edit",
        "sentence": "A medium business risk. Weak or missing wireless encryption lets an attacker within radio range capture and decrypt traffic, and crack a shared key offline. This has happened in the real world \u2014 attackers cracked weak Wi-Fi encryption in the TJX/TJ Maxx retail breach to steal tens of millions of payment-card records, and the KRACK weakness showed WPA2 handshakes could be replayed to decrypt traffic. It also affects our adherence to regulations like <Regulation>.",
        "cut": "1.3%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-WL-SEG-04",
        "heading": "A2 Rule-base edit",
        "sentence": "A medium business risk. A flat wireless network lets anyone who joins Wi-Fi reach servers and other clients, so one weak device becomes a path deeper into the estate. This has happened in the real world \u2014 the TJX/TJ Maxx intruders pivoted from an insecure wireless network into core payment systems because guest and corporate traffic were not separated. It also affects our adherence to regulations like <Regulation>.",
        "cut": "1.6%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-WL-SYS-05",
        "heading": "A6 Platform hardening",
        "sentence": "A medium business risk. Ungoverned or unhardened wireless management leaves gaps an attacker can use and makes any incident hard to investigate. Left unaddressed it is a directly exploitable weakness. It also affects our adherence to regulations like <Regulation>.",
        "cut": "1.9%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-WL-ACC-06",
        "heading": "A2 Rule-base edit",
        "sentence": "A medium business risk. Weak wireless authentication or admin access lets an attacker join the network or seize the controller itself. This has happened in the real world \u2014 the TJX/TJ Maxx breach began over an insecure store wireless network that gave intruders a foothold into the payment environment. It also affects our adherence to regulations like <Regulation>.",
        "cut": "2.2%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-WL-SOC-02",
        "heading": "A2 Rule-base edit",
        "sentence": "A medium business risk. Without wireless logs, alerting and monitoring, a rogue AP or intrusion over Wi-Fi runs undetected and the team is blind to it. This has happened in the real world \u2014 intruders have dwelled inside networks for extended periods before wireless and network monitoring caught them. It also affects our adherence to regulations like <Regulation>.",
        "cut": "2.5%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-WL-GUEST-01",
        "heading": "A2 Rule-base edit",
        "sentence": "A medium business risk. A captive portal without valid HTTPS lets attackers spoof the login page or intercept guest submissions.",
        "cut": "2.8%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-WL-GUEST-02",
        "heading": "A2 Rule-base edit",
        "sentence": "A medium business risk. A shared, never-expiring guest password spreads freely and gives long-lived unmanaged access.",
        "cut": "3.1%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-WL-GUEST-03",
        "heading": "A2 Rule-base edit",
        "sentence": "A medium business risk. A fully open guest SSID lets anyone nearby passively snoop guest traffic; OWE encrypts it without a password.",
        "cut": "1.0%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-WL-ACC-15",
        "heading": "A2 Rule-base edit",
        "sentence": "A medium business risk. Weak wireless authentication or admin access lets an attacker join the network or seize the controller itself. This has happened in the real world \u2014 the TJX/TJ Maxx breach began over an insecure store wireless network that gave intruders a foothold into the payment environment. It also affects our adherence to regulations like <Regulation>.",
        "cut": "1.3%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-WL-SEG-06",
        "heading": "A2 Rule-base edit",
        "sentence": "A medium business risk. A flat wireless network lets anyone who joins Wi-Fi reach servers and other clients, so one weak device becomes a path deeper into the estate. This has happened in the real world \u2014 the TJX/TJ Maxx intruders pivoted from an insecure wireless network into core payment systems because guest and corporate traffic were not separated. It also affects our adherence to regulations like <Regulation>.",
        "cut": "1.6%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-WL-SEG-07",
        "heading": "A2 Rule-base edit",
        "sentence": "A medium business risk. A flat wireless network lets anyone who joins Wi-Fi reach servers and other clients, so one weak device becomes a path deeper into the estate. This has happened in the real world \u2014 the TJX/TJ Maxx intruders pivoted from an insecure wireless network into core payment systems because guest and corporate traffic were not separated. It also affects our adherence to regulations like <Regulation>.",
        "cut": "1.9%",
        "age": "Fresh",
        "expanded": false
      }
    ],
    "engines": [
      {
        "name": "NGFW",
        "count": 51
      },
      {
        "name": "SWG",
        "count": 26
      },
      {
        "name": "IPS",
        "count": 20
      },
      {
        "name": "Wireless",
        "count": 14
      },
      {
        "name": "RoutersSwitches",
        "count": 8
      },
      {
        "name": "SDWAN",
        "count": 8
      },
      {
        "name": "NAC",
        "count": 7
      },
      {
        "name": "VPN",
        "count": 7
      },
      {
        "name": "Microsegmentation",
        "count": 5
      },
      {
        "name": "AntiMalware",
        "count": 2
      }
    ],
    "threats": [
      "AntiMalware",
      "AntiMalware",
      "IPS",
      "IPS",
      "IPS",
      "IPS"
    ],
    "effort": 429,
    "opex": 193,
    "capex": 152
  },
  {
    "id": 5,
    "gaps": 24,
    "impact": 1,
    "likelihood": 3,
    "riskWeight": 864,
    "meaning": "Frequent attempts, low potential damage \u2014 automate and harden.",
    "chronic": 0,
    "recurring": 0,
    "fresh": 24,
    "gapItems": [
      {
        "controlId": "CyQ-NGFW-ARCH-04",
        "heading": "B1 Segmentation & zoning",
        "sentence": "A Medium business risk. A flat or poorly-isolated network lets an attacker who lands on one host move freely to critical systems (ATT&CK T1021). This has been exploited in the real world \u2014 In the Target breach, attackers crossed a flat network from a vendor link straight into payment systems. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
        "cut": "1.0%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-NGFW-POL-06",
        "heading": "A2 Rule-base edit",
        "sentence": "A Medium business risk. A gap here weakens the firewall's protection and gives attackers an opening. This has been exploited in the real world \u2014 In 2023\u201324, state-linked actors mass-exploited unpatched Ivanti, Fortinet and Cisco edge appliances to break into government and enterprise networks. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
        "cut": "1.3%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-NGFW-POL-12",
        "heading": "A2 Rule-base edit",
        "sentence": "A Medium business risk. A flood of traffic takes critical services offline. This has been exploited in the real world \u2014 The Mirai botnet's spoofed-traffic DDoS knocked Dyn \u2014 and with it Twitter, Netflix and Reddit \u2014 offline. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
        "cut": "1.6%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-NGFW-POL-14",
        "heading": "A2 Rule-base edit",
        "sentence": "A Medium business risk. A gap here weakens the firewall's protection and gives attackers an opening. This has been exploited in the real world \u2014 In 2023\u201324, state-linked actors mass-exploited unpatched Ivanti, Fortinet and Cisco edge appliances to break into government and enterprise networks. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
        "cut": "1.9%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-NGFW-SSL-04",
        "heading": "A4 Decryption / TLS inspection",
        "sentence": "A Medium business risk. Threats hidden inside encrypted traffic pass through uninspected \u2014 most web traffic and malware now use TLS. Left unaddressed it is a directly exploitable weakness. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
        "cut": "2.2%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-NGFW-SSL-05",
        "heading": "A4 Decryption / TLS inspection",
        "sentence": "A Medium business risk. Threats hidden inside encrypted traffic pass through uninspected \u2014 most web traffic and malware now use TLS. Left unaddressed it is a directly exploitable weakness. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
        "cut": "2.5%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-NGFW-VPN-01",
        "heading": "A2 Rule-base edit",
        "sentence": "A Medium business risk. A weakly-secured VPN is an open door for remote attackers \u2014 weak crypto, missing MFA or unpatched gateways are routinely abused. This has been exploited in the real world \u2014 The Colonial Pipeline attack began with a single VPN account that had no MFA. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
        "cut": "2.8%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-NGFW-VPN-09",
        "heading": "A2 Rule-base edit",
        "sentence": "A Medium business risk. A weakly-secured VPN is an open door for remote attackers \u2014 weak crypto, missing MFA or unpatched gateways are routinely abused. This has been exploited in the real world \u2014 The Colonial Pipeline attack began with a single VPN account that had no MFA. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
        "cut": "3.1%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-NGFW-VPN-11",
        "heading": "A2 Rule-base edit",
        "sentence": "A Medium business risk. A weakly-secured VPN is an open door for remote attackers \u2014 weak crypto, missing MFA or unpatched gateways are routinely abused. This has been exploited in the real world \u2014 The Colonial Pipeline attack began with a single VPN account that had no MFA. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
        "cut": "1.0%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-NGFW-AM-09",
        "heading": "A2 Rule-base edit",
        "sentence": "A Medium business risk. Malware and ransomware are delivered and execute instead of being stopped at the gateway. This has been exploited in the real world \u2014 The Change Healthcare ransomware attack disrupted US healthcare payments for weeks. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
        "cut": "1.3%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-NGFW-AM-12",
        "heading": "A2 Rule-base edit",
        "sentence": "A Medium business risk. Malware and ransomware are delivered and execute instead of being stopped at the gateway. This has been exploited in the real world \u2014 The Change Healthcare ransomware attack disrupted US healthcare payments for weeks. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
        "cut": "1.6%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-NGFW-SBX-04",
        "heading": "A2 Rule-base edit",
        "sentence": "A Medium business risk. Never-seen-before (zero-day) malware slips past signature checks and detonates inside the network. Left unaddressed it is a directly exploitable weakness. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
        "cut": "1.9%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-NGFW-SBX-07",
        "heading": "A2 Rule-base edit",
        "sentence": "A Medium business risk. Never-seen-before (zero-day) malware slips past signature checks and detonates inside the network. Left unaddressed it is a directly exploitable weakness. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
        "cut": "2.2%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-NGFW-SBX-08",
        "heading": "A2 Rule-base edit",
        "sentence": "A Medium business risk. Never-seen-before (zero-day) malware slips past signature checks and detonates inside the network. Left unaddressed it is a directly exploitable weakness. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
        "cut": "2.5%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-NGFW-SBX-09",
        "heading": "A2 Rule-base edit",
        "sentence": "A Medium business risk. Never-seen-before (zero-day) malware slips past signature checks and detonates inside the network. Left unaddressed it is a directly exploitable weakness. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
        "cut": "2.8%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-NGFW-SBX-10",
        "heading": "A2 Rule-base edit",
        "sentence": "A Medium business risk. Never-seen-before (zero-day) malware slips past signature checks and detonates inside the network. Left unaddressed it is a directly exploitable weakness. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
        "cut": "3.1%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-NGFW-IPS-13",
        "heading": "A3 Security-profile tuning",
        "sentence": "A Medium business risk. Without intrusion prevention, known exploits reach unpatched systems and are weaponised within days. This has been exploited in the real world \u2014 Worms like WannaCry spread via the EternalBlue exploit, and Log4Shell was mass-exploited within days of disclosure. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
        "cut": "1.0%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-NGFW-WEB-07",
        "heading": "A2 Rule-base edit",
        "sentence": "A Medium business risk. Users reach malicious or phishing sites and hand over credentials or download malware (ATT&CK T1566). This has been exploited in the real world \u2014 Scattered Spider phished and social-engineered its way into MGM Resorts and Caesars. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
        "cut": "1.3%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-NGFW-POL-54",
        "heading": "A2 Rule-base edit",
        "sentence": "A Medium business risk. Users reach malicious or phishing sites and hand over credentials or download malware (ATT&CK T1566). This has been exploited in the real world \u2014 Scattered Spider phished and social-engineered its way into MGM Resorts and Caesars. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
        "cut": "1.6%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-NGFW-POL-55",
        "heading": "A2 Rule-base edit",
        "sentence": "A Medium business risk. Users reach malicious or phishing sites and hand over credentials or download malware (ATT&CK T1566). This has been exploited in the real world \u2014 Scattered Spider phished and social-engineered its way into MGM Resorts and Caesars. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
        "cut": "1.9%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-NGFW-WEB-30",
        "heading": "A2 Rule-base edit",
        "sentence": "A Medium business risk. Users reach malicious or phishing sites and hand over credentials or download malware (ATT&CK T1566). This has been exploited in the real world \u2014 Scattered Spider phished and social-engineered its way into MGM Resorts and Caesars. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
        "cut": "2.2%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-NGFW-POL-62",
        "heading": "A2 Rule-base edit",
        "sentence": "A Medium business risk. Without Packet Buffer Protection, a single-source or single-session flood can exhaust the firewall's packet buffers and degrade or drop traffic for all users. One abusive session can stall the whole estate. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
        "cut": "2.5%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-NGFW-POL-63",
        "heading": "A2 Rule-base edit",
        "sentence": "A Medium business risk. Without per-resource DoS policies, a flood aimed at one critical server can exhaust shared zone limits and take down multiple services at once. A single target then drags down everything sharing the zone. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
        "cut": "2.8%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-NGFW-POL-68",
        "heading": "A2 Rule-base edit",
        "sentence": "A Medium business risk. Without TCP initial sequence number randomization, attackers can predict sequence numbers and hijack established TCP sessions traversing the firewall. This exposes transit sessions to hijacking. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
        "cut": "3.1%",
        "age": "Fresh",
        "expanded": false
      }
    ],
    "engines": [
      {
        "name": "NGFW",
        "count": 24
      }
    ],
    "threats": [
      "NGFW",
      "NGFW",
      "NGFW",
      "NGFW",
      "NGFW",
      "NGFW"
    ],
    "effort": 81,
    "opex": 36,
    "capex": 28
  },
  {
    "id": 6,
    "gaps": 174,
    "impact": 2,
    "likelihood": 1,
    "riskWeight": 4176,
    "meaning": "Moderate damage, low likelihood \u2014 monitor and address opportunistically.",
    "chronic": 0,
    "recurring": 0,
    "fresh": 174,
    "gapItems": [
      {
        "controlId": "CyQ-AM-SYS-05",
        "heading": "A6 Platform hardening",
        "sentence": "A low business risk. Wrong clocks make malware alerts impossible to correlate across systems during an incident. Left unaddressed it is a directly exploitable weakness. It also affects our adherence to regulations like <Regulation>.",
        "cut": "1.0%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-AM-PROC-01",
        "heading": "A2 Rule-base edit",
        "sentence": "A low business risk. Ungoverned changes and stale tuning quietly erode malware coverage until an incident exposes the gap. Left unaddressed it is a directly exploitable weakness. It also affects our adherence to regulations like <Regulation>.",
        "cut": "1.3%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-AM-PROC-02",
        "heading": "A2 Rule-base edit",
        "sentence": "A low business risk. Ungoverned changes and stale tuning quietly erode malware coverage until an incident exposes the gap. Left unaddressed it is a directly exploitable weakness. It also affects our adherence to regulations like <Regulation>.",
        "cut": "1.6%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-AM-PROC-03",
        "heading": "A2 Rule-base edit",
        "sentence": "A low business risk. Ungoverned changes and stale tuning quietly erode malware coverage until an incident exposes the gap. Left unaddressed it is a directly exploitable weakness. It also affects our adherence to regulations like <Regulation>.",
        "cut": "1.9%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-AM-PROC-06",
        "heading": "A2 Rule-base edit",
        "sentence": "A low business risk. Ungoverned changes and stale tuning quietly erode malware coverage until an incident exposes the gap. Left unaddressed it is a directly exploitable weakness. It also affects our adherence to regulations like <Regulation>.",
        "cut": "2.2%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-AM-ACC-04",
        "heading": "A2 Rule-base edit",
        "sentence": "A low business risk. Weak or shared admin access to the appliance lets an attacker disable the very control meant to stop malware. This has been seen in the real world \u2014 the Colonial Pipeline intrusion began with one account that had no MFA. It also affects our adherence to regulations like <Regulation>.",
        "cut": "2.5%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-AM-LOG-03",
        "heading": "A7 Logging & telemetry",
        "sentence": "A low business risk. Without logs, alerting and response, a malware intrusion runs undetected for months and the SOC is blind. This has been seen in the real world \u2014 the SolarWinds Sunburst campaign dwelled undetected in thousands of networks for months before discovery. It also affects our adherence to regulations like <Regulation>.",
        "cut": "2.8%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-AM-LOG-04",
        "heading": "A7 Logging & telemetry",
        "sentence": "A low business risk. Without logs, alerting and response, a malware intrusion runs undetected for months and the SOC is blind. This has been seen in the real world \u2014 the SolarWinds Sunburst campaign dwelled undetected in thousands of networks for months before discovery. It also affects our adherence to regulations like <Regulation>.",
        "cut": "3.1%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-IPS-SYS-04",
        "heading": "A3 Security-profile tuning",
        "sentence": "A low business risk. Leaving this control unaddressed weakens the network's protection and widens exposure. Left unaddressed it is a directly exploitable weakness. It also affects our adherence to regulations like <Regulation>.",
        "cut": "1.0%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-IPS-PROC-05",
        "heading": "A3 Security-profile tuning",
        "sentence": "A low business risk. Volumetric and protocol floods knock services offline when the sensor can't absorb or filter them. This has been exploited in the real world \u2014 the Mirai botnet's DDoS knocked Dyn \u2014 and with it Twitter, Netflix and Reddit \u2014 offline. It also affects our adherence to regulations like <Regulation>.",
        "cut": "1.3%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-IPS-PROC-06",
        "heading": "A3 Security-profile tuning",
        "sentence": "A low business risk. Leaving this control unaddressed weakens the network's protection and widens exposure. Left unaddressed it is a directly exploitable weakness. It also affects our adherence to regulations like <Regulation>.",
        "cut": "1.6%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-IPS-LOG-03",
        "heading": "A3 Security-profile tuning",
        "sentence": "A low business risk. Without logs, alerting and response, an intrusion runs undetected for months and the team is blind. This has been exploited in the real world \u2014 Salt Typhoon lurked inside US telecom networks for an extended period before discovery. It also affects our adherence to regulations like <Regulation>.",
        "cut": "1.9%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-IPS-LOG-05",
        "heading": "A3 Security-profile tuning",
        "sentence": "A low business risk. Without logs, alerting and response, an intrusion runs undetected for months and the team is blind. This has been exploited in the real world \u2014 Salt Typhoon lurked inside US telecom networks for an extended period before discovery. It also affects our adherence to regulations like <Regulation>.",
        "cut": "2.2%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-IPS-SYS-07",
        "heading": "A3 Security-profile tuning",
        "sentence": "A low business risk. Leaving this control unaddressed weakens the network's protection and widens exposure. Left unaddressed it is a directly exploitable weakness. It also affects our adherence to regulations like <Regulation>.",
        "cut": "2.5%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-IPS-SYS-08",
        "heading": "A3 Security-profile tuning",
        "sentence": "A low business risk. Leaving this control unaddressed weakens the network's protection and widens exposure. Left unaddressed it is a directly exploitable weakness. It also affects our adherence to regulations like <Regulation>.",
        "cut": "2.8%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-IPS-ACC-15",
        "heading": "A3 Security-profile tuning",
        "sentence": "A high business risk. Weak or shared admin access lets an attacker seize the security control itself. This has been exploited in the real world \u2014 the Colonial Pipeline attack began with a single account that had no MFA. It also affects our adherence to regulations like <Regulation>.",
        "cut": "3.1%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-MSEG-SYS-03",
        "heading": "B1 Segmentation & zoning",
        "sentence": "A low business risk. Ungoverned or stale segmentation rules quietly drift into permissive 'any-any' gaps that reopen the lateral-movement paths the control was meant to close. Left unaddressed it is a directly exploitable weakness. It also affects our adherence to regulations like <Regulation>.",
        "cut": "1.0%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-MSEG-PROC-01",
        "heading": "B1 Segmentation & zoning",
        "sentence": "A low business risk. Ungoverned or stale segmentation rules quietly drift into permissive 'any-any' gaps that reopen the lateral-movement paths the control was meant to close. Left unaddressed it is a directly exploitable weakness. It also affects our adherence to regulations like <Regulation>.",
        "cut": "1.3%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-MSEG-PROC-02",
        "heading": "B1 Segmentation & zoning",
        "sentence": "A low business risk. Ungoverned or stale segmentation rules quietly drift into permissive 'any-any' gaps that reopen the lateral-movement paths the control was meant to close. Left unaddressed it is a directly exploitable weakness. It also affects our adherence to regulations like <Regulation>.",
        "cut": "1.6%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-MSEG-PROC-05",
        "heading": "B1 Segmentation & zoning",
        "sentence": "A low business risk. Ungoverned or stale segmentation rules quietly drift into permissive 'any-any' gaps that reopen the lateral-movement paths the control was meant to close. Left unaddressed it is a directly exploitable weakness. It also affects our adherence to regulations like <Regulation>.",
        "cut": "1.9%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-MSEG-SOC-06",
        "heading": "B1 Segmentation & zoning",
        "sentence": "A low business risk. Without east-west flow logs and alerting, lateral movement runs undetected for months and the team is blind to the spread. This has been seen in the real world - Salt Typhoon lurked inside US telecom networks for an extended period before discovery. It also affects our adherence to regulations like <Regulation>.",
        "cut": "2.2%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-MSEG-SOC-07",
        "heading": "B1 Segmentation & zoning",
        "sentence": "A low business risk. Without east-west flow logs and alerting, lateral movement runs undetected for months and the team is blind to the spread. This has been seen in the real world - Salt Typhoon lurked inside US telecom networks for an extended period before discovery. It also affects our adherence to regulations like <Regulation>.",
        "cut": "2.5%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-NAC-PROFILE-02",
        "heading": "A2 Rule-base edit",
        "sentence": "A low business risk. Stale profiling data mis-classifies new devices, letting them into the wrong segment.",
        "cut": "2.8%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-NAC-POSTURE-04",
        "heading": "A2 Rule-base edit",
        "sentence": "A low business risk. A device compliant at connect can drift or be compromised mid-session without re-checks.",
        "cut": "3.1%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-NAC-POLICY-03",
        "heading": "A1 Feature enablement",
        "sentence": "A low business risk. Stale, over-broad NAC rules accumulate and quietly widen who can reach what.",
        "cut": "1.0%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-NAC-GUEST-03",
        "heading": "A2 Rule-base edit",
        "sentence": "A low business risk. Credentials that never expire or can't be revoked leave standing access after a user leaves.",
        "cut": "1.3%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-NAC-INTEG-01",
        "heading": "A2 Rule-base edit",
        "sentence": "A low business risk. Without context sharing, identity/posture context is siloed and other tools can't act on it.",
        "cut": "1.6%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-NAC-SYS-04",
        "heading": "A6 Platform hardening",
        "sentence": "A low business risk. Drifted clocks break certificate validation and make NAC logs impossible to correlate.",
        "cut": "1.9%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-NAC-ACC-04",
        "heading": "A2 Rule-base edit",
        "sentence": "A low business risk. Local-only admin accounts with weak passwords are brute-forceable and unmanaged.",
        "cut": "2.2%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-NAC-SOC-04",
        "heading": "A2 Rule-base edit",
        "sentence": "A low business risk. A failed policy node goes unnoticed, silently dropping enforcement or connectivity.",
        "cut": "2.5%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-NAC-SOC-05",
        "heading": "A2 Rule-base edit",
        "sentence": "A low business risk. Short retention erases the auth evidence needed to investigate account or device compromise.",
        "cut": "2.8%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-NAC-PROC-01",
        "heading": "A2 Rule-base edit",
        "sentence": "A low business risk. Unmanaged NAC policy changes cause outages or silently open access.",
        "cut": "3.1%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-NAC-PROC-03",
        "heading": "A2 Rule-base edit",
        "sentence": "A low business risk. With no owner or cadence, NAC policy drifts out of a known-good, least-privilege state.",
        "cut": "1.0%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-NAC-ACC-06",
        "heading": "A2 Rule-base edit",
        "sentence": "A low business risk. Without a pre-login banner there is no legal notice or deterrent, weakening enforcement against unauthorised access.",
        "cut": "1.3%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-NAC-ACC-07",
        "heading": "A2 Rule-base edit",
        "sentence": "A medium business risk. Dormant internal accounts stay valid and unwatched, giving attackers standing credentials to abuse.",
        "cut": "1.6%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-NAC-AUTH-06",
        "heading": "A2 Rule-base edit",
        "sentence": "A low business risk. Disclosing valid usernames on failure hands an attacker a confirmed account list for credential attacks.",
        "cut": "1.9%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-NAC-ACC-08",
        "heading": "A2 Rule-base edit",
        "sentence": "A medium business risk. Without lockout, admin and internal accounts can be brute-forced with unlimited guesses.",
        "cut": "2.2%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-NGFW-FW-03",
        "heading": "A2 Rule-base edit",
        "sentence": "A Low business risk. Unpatched firewalls and systems are exploited within days of a flaw becoming public. This has been exploited in the real world \u2014 Log4Shell was mass-exploited within days of disclosure; unpatched edge devices remain a leading breach entry point. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
        "cut": "2.5%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-NGFW-SYS-08",
        "heading": "A6 Platform hardening",
        "sentence": "A Low business risk. Malware reaches its command server and data is smuggled out over DNS, unseen by other controls (ATT&CK T1071.004 / T1048). This has been exploited in the real world \u2014 The SolarWinds Sunburst backdoor used DNS-based command-and-control to reach thousands of networks. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
        "cut": "2.8%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-NGFW-SYS-10",
        "heading": "A6 Platform hardening",
        "sentence": "A Low business risk. Malware reaches its command server and data is smuggled out over DNS, unseen by other controls (ATT&CK T1071.004 / T1048). This has been exploited in the real world \u2014 The SolarWinds Sunburst backdoor used DNS-based command-and-control to reach thousands of networks. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
        "cut": "3.1%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-NGFW-ACC-01",
        "heading": "A2 Rule-base edit",
        "sentence": "A Low business risk. Threats hidden inside encrypted traffic pass through uninspected \u2014 most web traffic and malware now use TLS. Left unaddressed it is a directly exploitable weakness. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
        "cut": "1.0%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-NGFW-ACC-02",
        "heading": "A2 Rule-base edit",
        "sentence": "A Low business risk. A gap here weakens the firewall's protection and gives attackers an opening. This has been exploited in the real world \u2014 In 2023\u201324, state-linked actors mass-exploited unpatched Ivanti, Fortinet and Cisco edge appliances to break into government and enterprise networks. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
        "cut": "1.3%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-NGFW-ARCH-13",
        "heading": "A2 Rule-base edit",
        "sentence": "A Low business risk. A flat or poorly-isolated network lets an attacker who lands on one host move freely to critical systems (ATT&CK T1021). This has been exploited in the real world \u2014 In the Target breach, attackers crossed a flat network from a vendor link straight into payment systems. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
        "cut": "1.6%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-NGFW-ARCH-14",
        "heading": "A2 Rule-base edit",
        "sentence": "A Low business risk. A flat or poorly-isolated network lets an attacker who lands on one host move freely to critical systems (ATT&CK T1021). This has been exploited in the real world \u2014 In the Target breach, attackers crossed a flat network from a vendor link straight into payment systems. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
        "cut": "1.9%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-NGFW-ARCH-16",
        "heading": "A2 Rule-base edit",
        "sentence": "A Low business risk. A flat or poorly-isolated network lets an attacker who lands on one host move freely to critical systems (ATT&CK T1021). This has been exploited in the real world \u2014 In the Target breach, attackers crossed a flat network from a vendor link straight into payment systems. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
        "cut": "2.2%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-NGFW-ACC-04",
        "heading": "A2 Rule-base edit",
        "sentence": "A Low business risk. If Telnet (or HTTP) is left open for management, admin passwords travel in clear text and anyone on the path can capture them and take over the device \u2014 these legacy protocols have no encryption or integrity protection (ATT&CK T1040). This has been exploited in the real world \u2014 The Mirai botnet hijacked hundreds of thousands of devices left on open Telnet with default credentials. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
        "cut": "2.5%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-NGFW-ACC-05",
        "heading": "A2 Rule-base edit",
        "sentence": "A Low business risk. If Telnet (or HTTP) is left open for management, admin passwords travel in clear text and anyone on the path can capture them and take over the device \u2014 these legacy protocols have no encryption or integrity protection (ATT&CK T1040). This has been exploited in the real world \u2014 The Mirai botnet hijacked hundreds of thousands of devices left on open Telnet with default credentials. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
        "cut": "2.8%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-NGFW-ARCH-17",
        "heading": "A2 Rule-base edit",
        "sentence": "A Low business risk. A flat or poorly-isolated network lets an attacker who lands on one host move freely to critical systems (ATT&CK T1021). This has been exploited in the real world \u2014 In the Target breach, attackers crossed a flat network from a vendor link straight into payment systems. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
        "cut": "3.1%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-NGFW-BAK-02",
        "heading": "A2 Rule-base edit",
        "sentence": "A Low business risk. After ransomware or a wiper there is no clean, tested copy to recover from. This has been exploited in the real world \u2014 NotPetya destroyed Maersk's systems, which recovered only because one backup domain controller survived by chance. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
        "cut": "1.0%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-NGFW-BAK-03",
        "heading": "A2 Rule-base edit",
        "sentence": "A Low business risk. After ransomware or a wiper there is no clean, tested copy to recover from. This has been exploited in the real world \u2014 NotPetya destroyed Maersk's systems, which recovered only because one backup domain controller survived by chance. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
        "cut": "1.3%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-NGFW-BAK-04",
        "heading": "A2 Rule-base edit",
        "sentence": "A Low business risk. After ransomware or a wiper there is no clean, tested copy to recover from. This has been exploited in the real world \u2014 NotPetya destroyed Maersk's systems, which recovered only because one backup domain controller survived by chance. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
        "cut": "1.6%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-NGFW-BAK-05",
        "heading": "A2 Rule-base edit",
        "sentence": "A Low business risk. After ransomware or a wiper there is no clean, tested copy to recover from. This has been exploited in the real world \u2014 NotPetya destroyed Maersk's systems, which recovered only because one backup domain controller survived by chance. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
        "cut": "1.9%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-NGFW-BAK-06",
        "heading": "A2 Rule-base edit",
        "sentence": "A Low business risk. After ransomware or a wiper there is no clean, tested copy to recover from. This has been exploited in the real world \u2014 NotPetya destroyed Maersk's systems, which recovered only because one backup domain controller survived by chance. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
        "cut": "2.2%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-NGFW-BAK-07",
        "heading": "A2 Rule-base edit",
        "sentence": "A Low business risk. After ransomware or a wiper there is no clean, tested copy to recover from. This has been exploited in the real world \u2014 NotPetya destroyed Maersk's systems, which recovered only because one backup domain controller survived by chance. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
        "cut": "2.5%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-NGFW-BAK-08",
        "heading": "A2 Rule-base edit",
        "sentence": "A Low business risk. After ransomware or a wiper there is no clean, tested copy to recover from. This has been exploited in the real world \u2014 NotPetya destroyed Maersk's systems, which recovered only because one backup domain controller survived by chance. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
        "cut": "2.8%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-NGFW-ACC-10",
        "heading": "A2 Rule-base edit",
        "sentence": "A Low business risk. Threats hidden inside encrypted traffic pass through uninspected \u2014 most web traffic and malware now use TLS. Left unaddressed it is a directly exploitable weakness. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
        "cut": "3.1%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-NGFW-ACC-11",
        "heading": "A2 Rule-base edit",
        "sentence": "A Low business risk. A gap here weakens the firewall's protection and gives attackers an opening. This has been exploited in the real world \u2014 In 2023\u201324, state-linked actors mass-exploited unpatched Ivanti, Fortinet and Cisco edge appliances to break into government and enterprise networks. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
        "cut": "1.0%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-NGFW-ACC-12",
        "heading": "A2 Rule-base edit",
        "sentence": "A Low business risk. Without intrusion prevention, known exploits reach unpatched systems and are weaponised within days. This has been exploited in the real world \u2014 Worms like WannaCry spread via the EternalBlue exploit, and Log4Shell was mass-exploited within days of disclosure. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
        "cut": "1.3%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-NGFW-IDN-29",
        "heading": "A5 Identity integration",
        "sentence": "A Low business risk. Weak identity controls let stolen or weak credentials give attackers direct, often privileged, access (ATT&CK T1078). This has been exploited in the real world \u2014 The Snowflake breaches (~165 organisations) succeeded purely because accounts lacked MFA. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
        "cut": "1.6%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-NGFW-IDN-30",
        "heading": "A5 Identity integration",
        "sentence": "A Low business risk. Weak identity controls let stolen or weak credentials give attackers direct, often privileged, access (ATT&CK T1078). This has been exploited in the real world \u2014 The Snowflake breaches (~165 organisations) succeeded purely because accounts lacked MFA. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
        "cut": "1.9%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-NGFW-LOG-01",
        "heading": "A7 Logging & telemetry",
        "sentence": "A Low business risk. Without logs, alerting and response an intrusion runs undetected for months and the team is blind. This has been exploited in the real world \u2014 Salt Typhoon lurked inside US telecom networks for an extended period before being discovered. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
        "cut": "2.2%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-NGFW-IDN-31",
        "heading": "A5 Identity integration",
        "sentence": "A Low business risk. Over-privileged admin accounts mean one compromised login controls the entire firewall. This has been exploited in the real world \u2014 Scattered Spider abused valid, over-privileged accounts to breach MGM Resorts and Caesars. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
        "cut": "2.5%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-NGFW-IDN-32",
        "heading": "A5 Identity integration",
        "sentence": "A Low business risk. Over-privileged admin accounts mean one compromised login controls the entire firewall. This has been exploited in the real world \u2014 Scattered Spider abused valid, over-privileged accounts to breach MGM Resorts and Caesars. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
        "cut": "2.8%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-NGFW-ARCH-18",
        "heading": "A2 Rule-base edit",
        "sentence": "A Low business risk. SNMP v1/v2c carries its community string in clear text and often ships with defaults like 'public'/'private', so an attacker can read or alter device configuration \u2014 use SNMPv3 with authentication and privacy (ATT&CK T1602). Left unaddressed it is a directly exploitable weakness. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
        "cut": "3.1%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-NGFW-MON-04",
        "heading": "A2 Rule-base edit",
        "sentence": "A Low business risk. SNMP v1/v2c carries its community string in clear text and often ships with defaults like 'public'/'private', so an attacker can read or alter device configuration \u2014 use SNMPv3 with authentication and privacy (ATT&CK T1602). Left unaddressed it is a directly exploitable weakness. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
        "cut": "1.0%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-NGFW-ACC-14",
        "heading": "A2 Rule-base edit",
        "sentence": "A Low business risk. A gap here weakens the firewall's protection and gives attackers an opening. This has been exploited in the real world \u2014 In 2023\u201324, state-linked actors mass-exploited unpatched Ivanti, Fortinet and Cisco edge appliances to break into government and enterprise networks. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
        "cut": "1.3%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-NGFW-ACC-15",
        "heading": "A2 Rule-base edit",
        "sentence": "A Low business risk. A gap here weakens the firewall's protection and gives attackers an opening. This has been exploited in the real world \u2014 In 2023\u201324, state-linked actors mass-exploited unpatched Ivanti, Fortinet and Cisco edge appliances to break into government and enterprise networks. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
        "cut": "1.6%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-NGFW-ARCH-20",
        "heading": "A2 Rule-base edit",
        "sentence": "A Low business risk. A flat or poorly-isolated network lets an attacker who lands on one host move freely to critical systems (ATT&CK T1021). This has been exploited in the real world \u2014 In the Target breach, attackers crossed a flat network from a vendor link straight into payment systems. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
        "cut": "1.9%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-NGFW-ARCH-22",
        "heading": "A2 Rule-base edit",
        "sentence": "A Low business risk. A flat or poorly-isolated network lets an attacker who lands on one host move freely to critical systems (ATT&CK T1021). This has been exploited in the real world \u2014 In the Target breach, attackers crossed a flat network from a vendor link straight into payment systems. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
        "cut": "2.2%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-NGFW-LOG-02",
        "heading": "A7 Logging & telemetry",
        "sentence": "A Low business risk. Without logs, alerting and response an intrusion runs undetected for months and the team is blind. This has been exploited in the real world \u2014 Salt Typhoon lurked inside US telecom networks for an extended period before being discovered. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
        "cut": "2.5%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-NGFW-LOG-03",
        "heading": "A7 Logging & telemetry",
        "sentence": "A Low business risk. Without logs, alerting and response an intrusion runs undetected for months and the team is blind. This has been exploited in the real world \u2014 Salt Typhoon lurked inside US telecom networks for an extended period before being discovered. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
        "cut": "2.8%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-NGFW-LOG-04",
        "heading": "A7 Logging & telemetry",
        "sentence": "A Low business risk. Without logs, alerting and response an intrusion runs undetected for months and the team is blind. This has been exploited in the real world \u2014 Salt Typhoon lurked inside US telecom networks for an extended period before being discovered. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
        "cut": "3.1%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-NGFW-LOG-08",
        "heading": "A7 Logging & telemetry",
        "sentence": "A Low business risk. Without logs, alerting and response an intrusion runs undetected for months and the team is blind. This has been exploited in the real world \u2014 Salt Typhoon lurked inside US telecom networks for an extended period before being discovered. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
        "cut": "1.0%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-NGFW-LOG-10",
        "heading": "A7 Logging & telemetry",
        "sentence": "A Low business risk. Without logs, alerting and response an intrusion runs undetected for months and the team is blind. This has been exploited in the real world \u2014 Salt Typhoon lurked inside US telecom networks for an extended period before being discovered. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
        "cut": "1.3%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-NGFW-LOG-11",
        "heading": "A7 Logging & telemetry",
        "sentence": "A Low business risk. Without logs, alerting and response an intrusion runs undetected for months and the team is blind. This has been exploited in the real world \u2014 Salt Typhoon lurked inside US telecom networks for an extended period before being discovered. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
        "cut": "1.6%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-NGFW-LOG-12",
        "heading": "A7 Logging & telemetry",
        "sentence": "A Low business risk. Without logs, alerting and response an intrusion runs undetected for months and the team is blind. This has been exploited in the real world \u2014 Salt Typhoon lurked inside US telecom networks for an extended period before being discovered. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
        "cut": "1.9%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-NGFW-IDN-33",
        "heading": "A5 Identity integration",
        "sentence": "A Low business risk. Weak identity controls let stolen or weak credentials give attackers direct, often privileged, access (ATT&CK T1078). This has been exploited in the real world \u2014 The Snowflake breaches (~165 organisations) succeeded purely because accounts lacked MFA. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
        "cut": "2.2%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-NGFW-IDN-34",
        "heading": "A5 Identity integration",
        "sentence": "A Low business risk. Weak identity controls let stolen or weak credentials give attackers direct, often privileged, access (ATT&CK T1078). This has been exploited in the real world \u2014 The Snowflake breaches (~165 organisations) succeeded purely because accounts lacked MFA. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
        "cut": "2.5%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-NGFW-IDN-36",
        "heading": "A5 Identity integration",
        "sentence": "A Low business risk. Weak identity controls let stolen or weak credentials give attackers direct, often privileged, access (ATT&CK T1078). This has been exploited in the real world \u2014 The Snowflake breaches (~165 organisations) succeeded purely because accounts lacked MFA. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
        "cut": "2.8%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-NGFW-IDN-37",
        "heading": "A5 Identity integration",
        "sentence": "A Low business risk. Weak identity controls let stolen or weak credentials give attackers direct, often privileged, access (ATT&CK T1078). This has been exploited in the real world \u2014 The Snowflake breaches (~165 organisations) succeeded purely because accounts lacked MFA. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
        "cut": "3.1%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-NGFW-IDN-38",
        "heading": "A5 Identity integration",
        "sentence": "A Low business risk. Weak identity controls let stolen or weak credentials give attackers direct, often privileged, access (ATT&CK T1078). This has been exploited in the real world \u2014 The Snowflake breaches (~165 organisations) succeeded purely because accounts lacked MFA. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
        "cut": "1.0%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-NGFW-IDN-39",
        "heading": "A5 Identity integration",
        "sentence": "A Low business risk. Weak identity controls let stolen or weak credentials give attackers direct, often privileged, access (ATT&CK T1078). This has been exploited in the real world \u2014 The Snowflake breaches (~165 organisations) succeeded purely because accounts lacked MFA. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
        "cut": "1.3%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-NGFW-POL-37",
        "heading": "A2 Rule-base edit",
        "sentence": "A Low business risk. Loose, unused or mis-ordered rules silently open paths that attackers find by scanning. Left unaddressed it is a directly exploitable weakness. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
        "cut": "1.6%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-NGFW-POL-44",
        "heading": "A2 Rule-base edit",
        "sentence": "A Low business risk. Loose, unused or mis-ordered rules silently open paths that attackers find by scanning. Left unaddressed it is a directly exploitable weakness. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
        "cut": "1.9%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-NGFW-POL-45",
        "heading": "A2 Rule-base edit",
        "sentence": "A Low business risk. Loose, unused or mis-ordered rules silently open paths that attackers find by scanning. Left unaddressed it is a directly exploitable weakness. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
        "cut": "2.2%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-NGFW-POL-48",
        "heading": "A2 Rule-base edit",
        "sentence": "A Low business risk. Loose, unused or mis-ordered rules silently open paths that attackers find by scanning. Left unaddressed it is a directly exploitable weakness. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
        "cut": "2.5%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-NGFW-POL-49",
        "heading": "A2 Rule-base edit",
        "sentence": "A Low business risk. Loose, unused or mis-ordered rules silently open paths that attackers find by scanning. Left unaddressed it is a directly exploitable weakness. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
        "cut": "2.8%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-NGFW-POL-51",
        "heading": "A2 Rule-base edit",
        "sentence": "A Low business risk. Loose, unused or mis-ordered rules silently open paths that attackers find by scanning. Left unaddressed it is a directly exploitable weakness. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
        "cut": "3.1%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-NGFW-POL-52",
        "heading": "A2 Rule-base edit",
        "sentence": "A Low business risk. Loose, unused or mis-ordered rules silently open paths that attackers find by scanning. Left unaddressed it is a directly exploitable weakness. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
        "cut": "1.0%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-NGFW-LOG-13",
        "heading": "A7 Logging & telemetry",
        "sentence": "A Low business risk. Without logs, alerting and response an intrusion runs undetected for months and the team is blind. This has been exploited in the real world \u2014 Salt Typhoon lurked inside US telecom networks for an extended period before being discovered. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
        "cut": "1.3%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-NGFW-LOG-14",
        "heading": "A7 Logging & telemetry",
        "sentence": "A Low business risk. Without logs, alerting and response an intrusion runs undetected for months and the team is blind. This has been exploited in the real world \u2014 Salt Typhoon lurked inside US telecom networks for an extended period before being discovered. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
        "cut": "1.6%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-NGFW-ACC-48",
        "heading": "A2 Rule-base edit",
        "sentence": "A Low business risk. Threats hidden inside encrypted traffic pass through uninspected \u2014 most web traffic and malware now use TLS. Left unaddressed it is a directly exploitable weakness. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
        "cut": "1.9%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-NGFW-ACC-49",
        "heading": "A2 Rule-base edit",
        "sentence": "A Low business risk. If the device hostname is displayed on the login page, unauthenticated attackers can fingerprint the device and tailor reconnaissance before ever authenticating. This hands attackers a head start on targeting the firewall. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
        "cut": "2.2%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-NGFW-ACC-50",
        "heading": "A2 Rule-base edit",
        "sentence": "A Low business risk. Without IPS/virtual patching on the management plane, exploits against the device's GUI/SSH admin services can compromise the firewall itself during the gap between vulnerability disclosure and patching. A compromised firewall undermines every control it enforces. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
        "cut": "2.5%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-NGFW-IDN-50",
        "heading": "A5 Identity integration",
        "sentence": "A Low business risk. Without a break-glass local admin account, an outage of centralised AAA (TACACS+/RADIUS/LDAP) can lock all administrators out, blocking incident response and recovery. Losing access during an incident magnifies its impact. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
        "cut": "2.8%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-NGFW-ACC-51",
        "heading": "A2 Rule-base edit",
        "sentence": "A Low business risk. If legacy SSHv1 remains enabled, administrators can negotiate a cryptographically weak session vulnerable to man-in-the-middle interception of management credentials. Captured admin credentials hand an attacker the keys to the firewall. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
        "cut": "3.1%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-NGFW-ACC-52",
        "heading": "A2 Rule-base edit",
        "sentence": "A Low business risk. Short or weak host/RSA keys let an attacker feasibly decrypt or man-in-the-middle encrypted administrative sessions, exposing credentials and configuration. Compromised admin sessions expose the device's crown jewels. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
        "cut": "1.0%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-NGFW-IDN-51",
        "heading": "A5 Identity integration",
        "sentence": "A Low business risk. Without dedicated least-privilege API service accounts, shared or over-privileged automation credentials expand the blast radius of a leak and destroy per-actor accountability. A single leaked key then compromises far more than it should. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
        "cut": "1.3%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-NGFW-LOG-15",
        "heading": "A7 Logging & telemetry",
        "sentence": "A Low business risk. If critical system and security events are only written to logs and not pushed to administrators, serious incidents may go unseen until damage is done. Delayed awareness lengthens attacker dwell time. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
        "cut": "1.6%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-NGFW-ACC-53",
        "heading": "A2 Rule-base edit",
        "sentence": "A Low business risk. Without restricting SSH to strong ciphers and MACs, weak/legacy algorithms allow downgrade or interception of the management session. A downgraded session can leak administrative credentials. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
        "cut": "1.9%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-NGFW-ACC-54",
        "heading": "A2 Rule-base edit",
        "sentence": "A Low business risk. Allowing direct root/super-user SSH login removes individual accountability and gives attackers a single high-value target for brute force. A cracked root login yields unaccountable full control. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
        "cut": "2.2%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-NGFW-MON-11",
        "heading": "A2 Rule-base edit",
        "sentence": "A Low business risk. Without strong SNMPv3 authentication and privacy, monitoring traffic can be intercepted or spoofed, exposing device configuration and enabling reconnaissance. Leaked MIB data hands attackers a map of the device. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
        "cut": "2.5%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-NGFW-ACC-55",
        "heading": "A2 Rule-base edit",
        "sentence": "A Low business risk. Unused or unhardened auxiliary/console ports give anyone with physical access an avenue to a live session, and no logout-on-disconnect can leave sessions open. Physical-access abuse can bypass network controls entirely. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
        "cut": "2.8%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-NGFW-ACC-56",
        "heading": "A2 Rule-base edit",
        "sentence": "A Low business risk. Leaving insecure daemons like FTP, finger and reverse-telnet running expands the device attack surface with cleartext and information-leaking services. Each extra service is another way onto the firewall. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
        "cut": "3.1%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-NGFW-IDN-54",
        "heading": "A5 Identity integration",
        "sentence": "A Low business risk. A weak, reused or default root/enable secret gives an attacker who obtains it full super-user control independent of named admin accounts. That single secret can bypass every named-account safeguard. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
        "cut": "1.0%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-NGFW-SSL-06",
        "heading": "A4 Decryption / TLS inspection",
        "sentence": "A Low business risk. If decryption profiles do not block expired certificates, untrusted issuers and weak TLS, malware and C2 can hide inside sessions that quietly fail validation. An encrypted evasion channel defeats inspection. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
        "cut": "1.3%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-NGFW-IDN-55",
        "heading": "A5 Identity integration",
        "sentence": "A Low business risk. If directory and RADIUS authentication connections are unencrypted, admin and user credentials exchanged with LDAP/RADIUS servers can be intercepted on the network. This exposes AAA credentials to sniffing on the management network. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
        "cut": "1.6%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-NGFW-ACC-60",
        "heading": "A2 Rule-base edit",
        "sentence": "A Low business risk. If the management REST API is left enabled when unused or open to any client, it presents an extra attack surface for configuration tampering by unauthorised clients. This widens the management attack surface unnecessarily. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
        "cut": "1.9%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-NGFW-POL-69",
        "heading": "A2 Rule-base edit",
        "sentence": "A Low business risk. Without threat detection and automatic shunning, hosts scanning or probing the device can map the environment unimpeded before launching attacks. This is an early-stage reconnaissance gap. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
        "cut": "2.2%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-NGFW-ACC-62",
        "heading": "A2 Rule-base edit",
        "sentence": "A Low business risk. Allowing SSHv1 or weak host keys and key-exchange groups lets attackers decrypt or man-in-the-middle administrative SSH sessions. This weakens protection of the admin channel. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
        "cut": "2.5%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-NGFW-ACC-64",
        "heading": "A2 Rule-base edit",
        "sentence": "A Low business risk. If admin, SSL VPN, VPN portal and user-portal services share a port-protocol combination, enabling zone access for one inadvertently exposes the others, widening the attack surface. This risks unintentionally exposing management services. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
        "cut": "2.8%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-NGFW-ACC-65",
        "heading": "A2 Rule-base edit",
        "sentence": "A Low business risk. Permitting direct root login over SSH removes individual accountability and gives brute-force attackers a single high-value control-plane target. This weakens accountability and concentrates risk on one account. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
        "cut": "3.1%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-NGFW-SSL-08",
        "heading": "A4 Decryption / TLS inspection",
        "sentence": "Without certificate and cipher policy enforced at the handshake, sessions using weak/export ciphers or self-signed/untrusted certificates are allowed even where full decryption is not performed. This leaves risky TLS sessions unchecked.",
        "cut": "1.0%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-RTSW-MGMT-07",
        "heading": "A2 Rule-base edit",
        "sentence": "A low business risk. Shared, default, or over-privileged admin access lets an intruder seize the switching and routing fabric. This has been seen in the real world - state-linked Salt Typhoon actors moved through telecom provider routers using compromised administrative access. It also affects our adherence to regulations like <Regulation>.",
        "cut": "1.3%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-RTSW-L2-07",
        "heading": "A2 Rule-base edit",
        "sentence": "A low business risk. Broadcast and multicast storms saturate the switch fabric and take the segment offline. This has been seen in the real world - Layer-2 loops and storms have repeatedly caused campus-wide outages where storm control was absent. It also affects our adherence to regulations like <Regulation>.",
        "cut": "1.6%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-RTSW-SYS-03",
        "heading": "A6 Platform hardening",
        "sentence": "A low business risk. Without synchronised time, logs cannot be correlated and an intrusion timeline cannot be reconstructed. Left unaddressed it is a directly exploitable weakness. It also affects our adherence to regulations like <Regulation>.",
        "cut": "1.9%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-RTSW-SOC-07",
        "heading": "A2 Rule-base edit",
        "sentence": "A low business risk. Without logging, flow visibility and alerting, an intrusion in the network core runs undetected for months. This has been seen in the real world - Salt Typhoon actors lurked inside telecom provider networks for an extended period before discovery. It also affects our adherence to regulations like <Regulation>.",
        "cut": "2.2%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-RTSW-SOC-08",
        "heading": "A2 Rule-base edit",
        "sentence": "A low business risk. Without logging, flow visibility and alerting, an intrusion in the network core runs undetected for months. This has been seen in the real world - Salt Typhoon actors lurked inside telecom provider networks for an extended period before discovery. It also affects our adherence to regulations like <Regulation>.",
        "cut": "2.5%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-RTSW-SYS-07",
        "heading": "A6 Platform hardening",
        "sentence": "A medium business risk. Cleartext or exposed management protocols and unhardened services hand attackers the device itself. This has been seen in the real world - the Mirai botnet hijacked network devices left on open management protocols with default credentials, and Cisco Smart Install has been abused to pull configs and run code on switches left exposed. It also affects our adherence to regulations like <Regulation>.",
        "cut": "2.8%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-RTSW-SYS-08",
        "heading": "A6 Platform hardening",
        "sentence": "A medium business risk. Cleartext or exposed management protocols and unhardened services hand attackers the device itself. This has been seen in the real world - the Mirai botnet hijacked network devices left on open management protocols with default credentials, and Cisco Smart Install has been abused to pull configs and run code on switches left exposed. It also affects our adherence to regulations like <Regulation>.",
        "cut": "3.1%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-RTSW-SOC-09",
        "heading": "A2 Rule-base edit",
        "sentence": "A high business risk. Without logging, flow visibility and alerting, an intrusion in the network core runs undetected for months. This has been seen in the real world - Salt Typhoon actors lurked inside telecom provider networks for an extended period before discovery. It also affects our adherence to regulations like <Regulation>.",
        "cut": "1.0%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-SDWAN-CRYPTO-03",
        "heading": "A2 Rule-base edit",
        "sentence": "A low business risk. Keys that never rotate widen the window for a captured key to decrypt traffic.",
        "cut": "1.3%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-SDWAN-POLICY-01",
        "heading": "A1 Feature enablement",
        "sentence": "A low business risk. Locally-editable or unmanaged routing policy can be tampered to reroute or expose traffic.",
        "cut": "1.6%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-SDWAN-POLICY-02",
        "heading": "A1 Feature enablement",
        "sentence": "A low business risk. Steering rules that skip inspection create an unmonitored path around security controls.",
        "cut": "1.9%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-SDWAN-SYS-04",
        "heading": "A6 Platform hardening",
        "sentence": "A low business risk. Drifted clocks break certificate validation and make fabric logs impossible to correlate.",
        "cut": "2.2%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-SDWAN-SOC-06",
        "heading": "A2 Rule-base edit",
        "sentence": "A low business risk. A failed controller or edge goes unnoticed, dropping connectivity.",
        "cut": "2.5%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-SDWAN-SOC-07",
        "heading": "A2 Rule-base edit",
        "sentence": "A low business risk. Short retention erases the evidence needed to investigate a fabric breach.",
        "cut": "2.8%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-SDWAN-PROC-01",
        "heading": "A2 Rule-base edit",
        "sentence": "A low business risk. Unmanaged fabric changes cause outages or silently open the WAN.",
        "cut": "3.1%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-SDWAN-PROC-04",
        "heading": "A2 Rule-base edit",
        "sentence": "A low business risk. With no owner or cadence, the fabric drifts out of a known-good, secure state.",
        "cut": "1.0%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-SDWAN-CRYPTO-06",
        "heading": "A2 Rule-base edit",
        "sentence": "A medium business risk. Traffic on an untrusted third-party L2 segment is exposed until it is encapsulated into the overlay.",
        "cut": "1.3%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-SWG-SYS-04",
        "heading": "A6 Platform hardening",
        "sentence": "A low business risk. Stale definitions or drifted clocks weaken detection and cripple investigation. Left unaddressed it is a directly exploitable weakness. It also affects our adherence to regulations like <Regulation>.",
        "cut": "1.6%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-SWG-URL-02",
        "heading": "A2 Rule-base edit",
        "sentence": "A low business risk. Users reach malicious and compromised sites that push malware straight to the endpoint. This has been exploited in the real world \u2014 SocGholish and drive-by campaigns deliver malware through compromised and malicious websites. It also affects our adherence to regulations like <Regulation>.",
        "cut": "1.9%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-SWG-PROC-01",
        "heading": "A2 Rule-base edit",
        "sentence": "A low business risk. Leaving this control unaddressed weakens web protection and widens exposure. Left unaddressed it is a directly exploitable weakness. It also affects our adherence to regulations like <Regulation>.",
        "cut": "2.2%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-SWG-PROC-02",
        "heading": "A2 Rule-base edit",
        "sentence": "A low business risk. Leaving this control unaddressed weakens web protection and widens exposure. Left unaddressed it is a directly exploitable weakness. It also affects our adherence to regulations like <Regulation>.",
        "cut": "2.5%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-SWG-PROC-05",
        "heading": "A2 Rule-base edit",
        "sentence": "A low business risk. Leaving this control unaddressed weakens web protection and widens exposure. Left unaddressed it is a directly exploitable weakness. It also affects our adherence to regulations like <Regulation>.",
        "cut": "2.8%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-SWG-ACC-04",
        "heading": "A2 Rule-base edit",
        "sentence": "A low business risk. Weak admin access lets an attacker seize the web gateway and disable protection for everyone. This has been exploited in the real world \u2014 the Colonial Pipeline attack began with a single account that had no MFA. It also affects our adherence to regulations like <Regulation>.",
        "cut": "3.1%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-SWG-ACC-08",
        "heading": "A2 Rule-base edit",
        "sentence": "A low business risk. Weak admin access lets an attacker seize the web gateway and disable protection for everyone. This has been exploited in the real world \u2014 the Colonial Pipeline attack began with a single account that had no MFA. It also affects our adherence to regulations like <Regulation>.",
        "cut": "1.0%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-SWG-ACC-09",
        "heading": "A2 Rule-base edit",
        "sentence": "A low business risk. Weak admin access lets an attacker seize the web gateway and disable protection for everyone. This has been exploited in the real world \u2014 the Colonial Pipeline attack began with a single account that had no MFA. It also affects our adherence to regulations like <Regulation>.",
        "cut": "1.3%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-SWG-ACC-10",
        "heading": "A2 Rule-base edit",
        "sentence": "A low business risk. Weak admin access lets an attacker seize the web gateway and disable protection for everyone. This has been exploited in the real world \u2014 the Colonial Pipeline attack began with a single account that had no MFA. It also affects our adherence to regulations like <Regulation>.",
        "cut": "1.6%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-SWG-ACC-11",
        "heading": "A2 Rule-base edit",
        "sentence": "A low business risk. Weak admin access lets an attacker seize the web gateway and disable protection for everyone. This has been exploited in the real world \u2014 the Colonial Pipeline attack began with a single account that had no MFA. It also affects our adherence to regulations like <Regulation>.",
        "cut": "1.9%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-SWG-ACC-12",
        "heading": "A2 Rule-base edit",
        "sentence": "A low business risk. Weak admin access lets an attacker seize the web gateway and disable protection for everyone. This has been exploited in the real world \u2014 the Colonial Pipeline attack began with a single account that had no MFA. It also affects our adherence to regulations like <Regulation>.",
        "cut": "2.2%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-SWG-ACC-14",
        "heading": "A2 Rule-base edit",
        "sentence": "A low business risk. Weak admin access lets an attacker seize the web gateway and disable protection for everyone. This has been exploited in the real world \u2014 the Colonial Pipeline attack began with a single account that had no MFA. It also affects our adherence to regulations like <Regulation>.",
        "cut": "2.5%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-SWG-SOC-10",
        "heading": "A2 Rule-base edit",
        "sentence": "A low business risk. Web activity goes unlogged, so an intrusion runs undetected and cannot be investigated. This has been exploited in the real world \u2014 Salt Typhoon lurked inside US telecom networks for an extended period before discovery. It also affects our adherence to regulations like <Regulation>.",
        "cut": "2.8%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-SWG-SOC-11",
        "heading": "A2 Rule-base edit",
        "sentence": "A low business risk. Web activity goes unlogged, so an intrusion runs undetected and cannot be investigated. This has been exploited in the real world \u2014 Salt Typhoon lurked inside US telecom networks for an extended period before discovery. It also affects our adherence to regulations like <Regulation>.",
        "cut": "3.1%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-SWG-URL-17",
        "heading": "A2 Rule-base edit",
        "sentence": "A medium business risk. Users reach malicious and compromised sites that push malware straight to the endpoint. This has been exploited in the real world \u2014 SocGholish and drive-by campaigns deliver malware through compromised and malicious websites. It also affects our adherence to regulations like <Regulation>.",
        "cut": "1.0%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-SWG-PROC-06",
        "heading": "A2 Rule-base edit",
        "sentence": "A low business risk. Leaving this control unaddressed weakens web protection and widens exposure. Left unaddressed it is a directly exploitable weakness. It also affects our adherence to regulations like <Regulation>.",
        "cut": "1.3%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-VPN-SYS-04",
        "heading": "A6 Platform hardening",
        "sentence": "A low business risk. Without accurate time, VPN logs and certificate validity cannot be trusted, breaking investigations and auth. Left unaddressed it is a directly exploitable weakness. It also affects our adherence to regulations like <Regulation>.",
        "cut": "1.6%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-VPN-CRYPTO-06",
        "heading": "A2 Rule-base edit",
        "sentence": "A low business risk. Weak or downgraded tunnel crypto lets an attacker on the path intercept or tamper with remote-access traffic. Left unaddressed it is a directly exploitable weakness. It also affects our adherence to regulations like <Regulation>.",
        "cut": "1.9%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-VPN-AUTH-03",
        "heading": "A2 Rule-base edit",
        "sentence": "A low business risk. Remote-access without strong authentication is exactly how attackers walk straight into the network. This has been exploited in the real world \u2014 the Colonial Pipeline intrusion began through a remote-access VPN account that had no multi-factor authentication. It also affects our adherence to regulations like <Regulation>.",
        "cut": "2.2%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-VPN-PROC-01",
        "heading": "A2 Rule-base edit",
        "sentence": "A low business risk. Ungoverned change and licensing gaps quietly erode the remote-access controls the business relies on. Left unaddressed it is a directly exploitable weakness. It also affects our adherence to regulations like <Regulation>.",
        "cut": "2.5%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-VPN-PROC-04",
        "heading": "A2 Rule-base edit",
        "sentence": "A low business risk. Ungoverned change and licensing gaps quietly erode the remote-access controls the business relies on. Left unaddressed it is a directly exploitable weakness. It also affects our adherence to regulations like <Regulation>.",
        "cut": "2.8%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-VPN-ACC-05",
        "heading": "A2 Rule-base edit",
        "sentence": "A low business risk. Weak, shared or default administrator access lets an attacker seize the VPN gateway itself and every session on it. This has been exploited in the real world \u2014 the Colonial Pipeline attack began with a single remote-access account that had no MFA. It also affects our adherence to regulations like <Regulation>.",
        "cut": "3.1%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-VPN-ACC-09",
        "heading": "A2 Rule-base edit",
        "sentence": "A low business risk. Remote-access without strong authentication is exactly how attackers walk straight into the network. This has been exploited in the real world \u2014 the Colonial Pipeline intrusion began through a remote-access VPN account that had no multi-factor authentication. It also affects our adherence to regulations like <Regulation>.",
        "cut": "1.0%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-VPN-ACC-10",
        "heading": "A2 Rule-base edit",
        "sentence": "A low business risk. Weak, shared or default administrator access lets an attacker seize the VPN gateway itself and every session on it. This has been exploited in the real world \u2014 the Colonial Pipeline attack began with a single remote-access account that had no MFA. It also affects our adherence to regulations like <Regulation>.",
        "cut": "1.3%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-VPN-SOC-06",
        "heading": "A2 Rule-base edit",
        "sentence": "A low business risk. Without logs, alerting and response, an attacker abusing remote access runs undetected for weeks and the team is blind. This has been exploited in the real world \u2014 intruders lived inside compromised networks for extended periods before defenders noticed. It also affects our adherence to regulations like <Regulation>.",
        "cut": "1.6%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-VPN-SOC-07",
        "heading": "A2 Rule-base edit",
        "sentence": "A low business risk. Without logs, alerting and response, an attacker abusing remote access runs undetected for weeks and the team is blind. This has been exploited in the real world \u2014 intruders lived inside compromised networks for extended periods before defenders noticed. It also affects our adherence to regulations like <Regulation>.",
        "cut": "1.9%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-VPN-ACC-12",
        "heading": "A2 Rule-base edit",
        "sentence": "A low business risk. Weak, shared or default administrator access lets an attacker seize the VPN gateway itself and every session on it. This has been exploited in the real world \u2014 the Colonial Pipeline attack began with a single remote-access account that had no MFA. It also affects our adherence to regulations like <Regulation>.",
        "cut": "2.2%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-VPN-SYS-09",
        "heading": "A6 Platform hardening",
        "sentence": "A low business risk. Without accurate time, VPN logs and certificate validity cannot be trusted, breaking investigations and auth. Left unaddressed it is a directly exploitable weakness. It also affects our adherence to regulations like <Regulation>.",
        "cut": "2.5%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-VPN-PROC-05",
        "heading": "A2 Rule-base edit",
        "sentence": "A medium business risk. Ungoverned change and licensing gaps quietly erode the remote-access controls the business relies on. Left unaddressed it is a directly exploitable weakness. It also affects our adherence to regulations like <Regulation>.",
        "cut": "2.8%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-VPN-SYS-11",
        "heading": "A6 Platform hardening",
        "sentence": "A medium business risk. Internet-facing VPN gateways are prime targets \u2014 a single unpatched or misconfigured edge appliance becomes the way in. This has been exploited in the real world \u2014 state-linked and criminal actors have mass-exploited internet-facing enterprise VPN gateways to gain initial access and move laterally. It also affects our adherence to regulations like <Regulation>.",
        "cut": "3.1%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-VPN-ACC-15",
        "heading": "A2 Rule-base edit",
        "sentence": "A low business risk. Weak, shared or default administrator access lets an attacker seize the VPN gateway itself and every session on it. This has been exploited in the real world \u2014 the Colonial Pipeline attack began with a single remote-access account that had no MFA. It also affects our adherence to regulations like <Regulation>.",
        "cut": "1.0%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-VPN-CRYPTO-11",
        "heading": "A2 Rule-base edit",
        "sentence": "A medium business risk. Weak or downgraded tunnel crypto lets an attacker on the path intercept or tamper with remote-access traffic. Left unaddressed it is a directly exploitable weakness. It also affects our adherence to regulations like <Regulation>.",
        "cut": "1.3%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-WL-ARCH-01",
        "heading": "B2 Placement & topology",
        "sentence": "A low business risk. Ungoverned or unhardened wireless management leaves gaps an attacker can use and makes any incident hard to investigate. Left unaddressed it is a directly exploitable weakness. It also affects our adherence to regulations like <Regulation>.",
        "cut": "1.6%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-WL-ARCH-02",
        "heading": "B1 Segmentation & zoning",
        "sentence": "A low business risk. Ungoverned or unhardened wireless management leaves gaps an attacker can use and makes any incident hard to investigate. Left unaddressed it is a directly exploitable weakness. It also affects our adherence to regulations like <Regulation>.",
        "cut": "1.9%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-WL-SYS-03",
        "heading": "A6 Platform hardening",
        "sentence": "A low business risk. Ungoverned or unhardened wireless management leaves gaps an attacker can use and makes any incident hard to investigate. Left unaddressed it is a directly exploitable weakness. It also affects our adherence to regulations like <Regulation>.",
        "cut": "2.2%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-WL-ACC-05",
        "heading": "A2 Rule-base edit",
        "sentence": "A low business risk. Weak wireless authentication or admin access lets an attacker join the network or seize the controller itself. This has happened in the real world \u2014 the TJX/TJ Maxx breach began over an insecure store wireless network that gave intruders a foothold into the payment environment. It also affects our adherence to regulations like <Regulation>.",
        "cut": "2.5%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-WL-SOC-06",
        "heading": "A2 Rule-base edit",
        "sentence": "A low business risk. Without wireless logs, alerting and monitoring, a rogue AP or intrusion over Wi-Fi runs undetected and the team is blind to it. This has happened in the real world \u2014 intruders have dwelled inside networks for extended periods before wireless and network monitoring caught them. It also affects our adherence to regulations like <Regulation>.",
        "cut": "2.8%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-WL-SOC-07",
        "heading": "A2 Rule-base edit",
        "sentence": "A low business risk. Without wireless logs, alerting and monitoring, a rogue AP or intrusion over Wi-Fi runs undetected and the team is blind to it. This has happened in the real world \u2014 intruders have dwelled inside networks for extended periods before wireless and network monitoring caught them. It also affects our adherence to regulations like <Regulation>.",
        "cut": "3.1%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-WL-ENC-12",
        "heading": "A2 Rule-base edit",
        "sentence": "A low business risk. Unprotected RADIUS traffic can expose authentication attributes and shared secrets to interception.",
        "cut": "1.0%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-WL-ACC-09",
        "heading": "A2 Rule-base edit",
        "sentence": "A low business risk. Ungoverned or unhardened wireless management leaves gaps an attacker can use and makes any incident hard to investigate. Left unaddressed it is a directly exploitable weakness. It also affects our adherence to regulations like <Regulation>.",
        "cut": "1.3%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-WL-ACC-13",
        "heading": "A2 Rule-base edit",
        "sentence": "A medium business risk. Weak wireless authentication or admin access lets an attacker join the network or seize the controller itself. This has happened in the real world \u2014 the TJX/TJ Maxx breach began over an insecure store wireless network that gave intruders a foothold into the payment environment. It also affects our adherence to regulations like <Regulation>.",
        "cut": "1.6%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-WL-SOC-08",
        "heading": "A2 Rule-base edit",
        "sentence": "A medium business risk. An unmanaged rogue AP or evil-twin hotspot impersonates the corporate SSID and harvests credentials and traffic from users who connect. This has happened in the real world \u2014 evil-twin and rogue access points have repeatedly been used to capture corporate logins at conferences, airports and offices. It also affects our adherence to regulations like <Regulation>.",
        "cut": "1.9%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-WL-SYS-07",
        "heading": "A6 Platform hardening",
        "sentence": "A low business risk. Ungoverned or unhardened wireless management leaves gaps an attacker can use and makes any incident hard to investigate. Left unaddressed it is a directly exploitable weakness. It also affects our adherence to regulations like <Regulation>.",
        "cut": "2.2%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-WL-ARCH-08",
        "heading": "B2 Placement & topology",
        "sentence": "A low business risk. Ungoverned or unhardened wireless management leaves gaps an attacker can use and makes any incident hard to investigate. Left unaddressed it is a directly exploitable weakness. It also affects our adherence to regulations like <Regulation>.",
        "cut": "2.5%",
        "age": "Fresh",
        "expanded": false
      }
    ],
    "engines": [
      {
        "name": "NGFW",
        "count": 76
      },
      {
        "name": "SWG",
        "count": 16
      },
      {
        "name": "VPN",
        "count": 16
      },
      {
        "name": "NAC",
        "count": 15
      },
      {
        "name": "Wireless",
        "count": 12
      },
      {
        "name": "SDWAN",
        "count": 9
      },
      {
        "name": "AntiMalware",
        "count": 8
      },
      {
        "name": "IPS",
        "count": 8
      },
      {
        "name": "RoutersSwitches",
        "count": 8
      },
      {
        "name": "Microsegmentation",
        "count": 6
      }
    ],
    "threats": [
      "AntiMalware",
      "AntiMalware",
      "AntiMalware",
      "AntiMalware",
      "AntiMalware",
      "AntiMalware"
    ],
    "effort": 368,
    "opex": 166,
    "capex": 95
  },
  {
    "id": 7,
    "gaps": 26,
    "impact": 3,
    "likelihood": 1,
    "riskWeight": 936,
    "meaning": "High damage, rare likelihood \u2014 review controls and prepare runbooks.",
    "chronic": 0,
    "recurring": 0,
    "fresh": 26,
    "gapItems": [
      {
        "controlId": "CyQ-AM-ARCH-05",
        "heading": "B1 Segmentation & zoning",
        "sentence": "A medium business risk. An appliance in the wrong position or mode sees the wrong traffic and misses malware it should catch. This has been seen in the real world \u2014 ransomware crews routinely enter through paths that were never routed through malware inspection. It also affects our adherence to regulations like <Regulation>.",
        "cut": "1.0%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-NAC-AUTH-04",
        "heading": "A2 Rule-base edit",
        "sentence": "A medium business risk. Weak or cleartext RADIUS exposes shared secrets and auth attributes to interception.",
        "cut": "1.3%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-NAC-CERT-01",
        "heading": "A2 Rule-base edit",
        "sentence": "A medium business risk. Unmanaged NAC PKI leaves expired or un-revocable certs that break auth or stay trusted after compromise.",
        "cut": "1.6%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-NAC-SYS-07",
        "heading": "A6 Platform hardening",
        "sentence": "A medium business risk. Without FIPS mode the platform may negotiate weak, non-approved algorithms that fail to protect authentication traffic.",
        "cut": "1.9%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-NAC-PROC-04",
        "heading": "A2 Rule-base edit",
        "sentence": "A medium business risk. Unencrypted backups and support bundles leak secrets and policy data if the store is stolen.",
        "cut": "2.2%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-NAC-SYS-08",
        "heading": "A6 Platform hardening",
        "sentence": "A medium business risk. Legacy TLS and weak ciphers let an interceptor downgrade and read portal, admin and API traffic.",
        "cut": "2.5%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-NAC-CERT-03",
        "heading": "A2 Rule-base edit",
        "sentence": "A high business risk. A shared wildcard key means one node compromise exposes every NAC node's identity.",
        "cut": "2.8%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-NGFW-FW-01",
        "heading": "A2 Rule-base edit",
        "sentence": "A Medium business risk. Unpatched firewalls and systems are exploited within days of a flaw becoming public. This has been exploited in the real world \u2014 Log4Shell was mass-exploited within days of disclosure; unpatched edge devices remain a leading breach entry point. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
        "cut": "3.1%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-NGFW-FW-02",
        "heading": "A2 Rule-base edit",
        "sentence": "A Medium business risk. Unpatched firewalls and systems are exploited within days of a flaw becoming public. This has been exploited in the real world \u2014 Log4Shell was mass-exploited within days of disclosure; unpatched edge devices remain a leading breach entry point. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
        "cut": "1.0%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-NGFW-FW-04",
        "heading": "A2 Rule-base edit",
        "sentence": "A Medium business risk. Unpatched firewalls and systems are exploited within days of a flaw becoming public. This has been exploited in the real world \u2014 Log4Shell was mass-exploited within days of disclosure; unpatched edge devices remain a leading breach entry point. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
        "cut": "1.3%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-NGFW-FW-05",
        "heading": "A2 Rule-base edit",
        "sentence": "A Medium business risk. Unpatched firewalls and systems are exploited within days of a flaw becoming public. This has been exploited in the real world \u2014 Log4Shell was mass-exploited within days of disclosure; unpatched edge devices remain a leading breach entry point. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
        "cut": "1.6%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-NGFW-ARCH-15",
        "heading": "A2 Rule-base edit",
        "sentence": "A Medium business risk. A flat or poorly-isolated network lets an attacker who lands on one host move freely to critical systems (ATT&CK T1021). This has been exploited in the real world \u2014 In the Target breach, attackers crossed a flat network from a vendor link straight into payment systems. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
        "cut": "1.9%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-NGFW-ARCH-19",
        "heading": "A2 Rule-base edit",
        "sentence": "A Medium business risk. A flat or poorly-isolated network lets an attacker who lands on one host move freely to critical systems (ATT&CK T1021). This has been exploited in the real world \u2014 In the Target breach, attackers crossed a flat network from a vendor link straight into payment systems. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
        "cut": "2.2%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-NGFW-ACC-17",
        "heading": "A2 Rule-base edit",
        "sentence": "A Medium business risk. A gap here weakens the firewall's protection and gives attackers an opening. This has been exploited in the real world \u2014 In 2023\u201324, state-linked actors mass-exploited unpatched Ivanti, Fortinet and Cisco edge appliances to break into government and enterprise networks. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
        "cut": "2.5%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-NGFW-UPD-01",
        "heading": "A2 Rule-base edit",
        "sentence": "A Medium business risk. Unpatched firewalls and systems are exploited within days of a flaw becoming public. This has been exploited in the real world \u2014 Log4Shell was mass-exploited within days of disclosure; unpatched edge devices remain a leading breach entry point. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
        "cut": "2.8%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-NGFW-ACC-20",
        "heading": "A2 Rule-base edit",
        "sentence": "A Medium risk. If password recovery is left on, someone who can reach the console can wipe the admin password and take over the firewall completely.",
        "cut": "3.1%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-NGFW-IDN-52",
        "heading": "A5 Identity integration",
        "sentence": "A Medium business risk. If the AD/LDAP channel is cleartext, an attacker on-path can capture directory bind credentials and user authentication traffic. Stolen directory credentials open the door to wider domain access. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
        "cut": "1.0%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-NGFW-SYS-21",
        "heading": "A6 Platform hardening",
        "sentence": "A Medium business risk. Without a process to track the vendor's PSIRT advisories, critical firewall CVEs and zero-days can go unnoticed and unmitigated between scheduled firmware releases. This lengthens exposure to known but unassessed vulnerabilities. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
        "cut": "1.3%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-NGFW-ACC-63",
        "heading": "A2 Rule-base edit",
        "sentence": "A Medium business risk. Relying on passwords alone for SSH admin access leaves the CLI exposed to brute-force and credential-guessing attacks. This weakens authentication on the admin CLI. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
        "cut": "1.6%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-NGFW-ACC-67",
        "heading": "A2 Rule-base edit",
        "sentence": "A Medium business risk. If SSH TCP/port forwarding is enabled, the management SSH service can be abused to tunnel traffic and pivot past firewall filters or ACLs. This turns the management SSH service into a bypass channel. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
        "cut": "1.9%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-RTSW-INT-02",
        "heading": "A2 Rule-base edit",
        "sentence": "A medium business risk. Without a hardware trust anchor and integrity verification, firmware implants persist unseen \u2014 a known nation-state technique.",
        "cut": "2.2%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-RTSW-SYS-06",
        "heading": "A6 Platform hardening",
        "sentence": "A high business risk. An unprotected bootloader / ROMMON lets anyone with brief console or physical access bypass authentication, reset the password and take over the device.",
        "cut": "2.5%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-SDWAN-TRUST-03",
        "heading": "A2 Rule-base edit",
        "sentence": "A medium business risk. Expired or un-revocable certificates break the fabric or leave compromised devices trusted.",
        "cut": "2.8%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-SDWAN-TRUST-04",
        "heading": "A2 Rule-base edit",
        "sentence": "A medium business risk. A compromised root CA lets an attacker mint trusted identities for the entire fabric.",
        "cut": "3.1%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-SWG-SASE-14",
        "heading": "A2 Rule-base edit",
        "sentence": "A medium business risk. Processing regulated data in the wrong region is a direct compliance and legal exposure. Left unaddressed it is a directly exploitable weakness. It also affects our adherence to regulations like <Regulation>.",
        "cut": "1.0%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-WL-ACC-16",
        "heading": "A2 Rule-base edit",
        "sentence": "A medium business risk. Wi-Fi that bleeds beyond the building, or an AP left physically exposed, lets an attacker attack the network from the car park without ever entering. This has happened in the real world \u2014 the TJX/TJ Maxx breach was carried out from outside a store, over its wireless signal. It also affects our adherence to regulations like <Regulation>.",
        "cut": "1.3%",
        "age": "Fresh",
        "expanded": false
      }
    ],
    "engines": [
      {
        "name": "NGFW",
        "count": 13
      },
      {
        "name": "NAC",
        "count": 6
      },
      {
        "name": "RoutersSwitches",
        "count": 2
      },
      {
        "name": "SDWAN",
        "count": 2
      },
      {
        "name": "AntiMalware",
        "count": 1
      },
      {
        "name": "SWG",
        "count": 1
      },
      {
        "name": "Wireless",
        "count": 1
      }
    ],
    "threats": [
      "AntiMalware",
      "NAC",
      "NAC",
      "NAC",
      "NAC",
      "NAC"
    ],
    "effort": 60,
    "opex": 27,
    "capex": 14
  },
  {
    "id": 8,
    "gaps": 40,
    "impact": 1,
    "likelihood": 2,
    "riskWeight": 960,
    "meaning": "Low impact, medium likelihood \u2014 baseline security hygiene.",
    "chronic": 0,
    "recurring": 0,
    "fresh": 40,
    "gapItems": [
      {
        "controlId": "CyQ-NGFW-ARCH-10",
        "heading": "B2 Placement & topology",
        "sentence": "A Low business risk. A flat or poorly-isolated network lets an attacker who lands on one host move freely to critical systems (ATT&CK T1021). This has been exploited in the real world \u2014 In the Target breach, attackers crossed a flat network from a vendor link straight into payment systems. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
        "cut": "1.0%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-NGFW-ARCH-11",
        "heading": "B1 Segmentation & zoning",
        "sentence": "A Low business risk. A flat or poorly-isolated network lets an attacker who lands on one host move freely to critical systems (ATT&CK T1021). This has been exploited in the real world \u2014 In the Target breach, attackers crossed a flat network from a vendor link straight into payment systems. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
        "cut": "1.3%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-NGFW-IDN-07",
        "heading": "A5 Identity integration",
        "sentence": "A Low business risk. Weak or never-locked passwords fall to brute-force and password-spraying (ATT&CK T1110). This has been exploited in the real world \u2014 In 2024, the Russian state group Midnight Blizzard (APT29) used password spraying to breach Microsoft's corporate email. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
        "cut": "1.6%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-NGFW-IDN-08",
        "heading": "A5 Identity integration",
        "sentence": "A Low business risk. Weak or never-locked passwords fall to brute-force and password-spraying (ATT&CK T1110). This has been exploited in the real world \u2014 In 2024, the Russian state group Midnight Blizzard (APT29) used password spraying to breach Microsoft's corporate email. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
        "cut": "1.9%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-NGFW-IDN-09",
        "heading": "A5 Identity integration",
        "sentence": "A Low business risk. Weak or never-locked passwords fall to brute-force and password-spraying (ATT&CK T1110). This has been exploited in the real world \u2014 In 2024, the Russian state group Midnight Blizzard (APT29) used password spraying to breach Microsoft's corporate email. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
        "cut": "2.2%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-NGFW-IDN-10",
        "heading": "A5 Identity integration",
        "sentence": "A Low business risk. Weak or never-locked passwords fall to brute-force and password-spraying (ATT&CK T1110). This has been exploited in the real world \u2014 In 2024, the Russian state group Midnight Blizzard (APT29) used password spraying to breach Microsoft's corporate email. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
        "cut": "2.5%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-NGFW-IDN-11",
        "heading": "A5 Identity integration",
        "sentence": "A Low business risk. Weak or never-locked passwords fall to brute-force and password-spraying (ATT&CK T1110). This has been exploited in the real world \u2014 In 2024, the Russian state group Midnight Blizzard (APT29) used password spraying to breach Microsoft's corporate email. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
        "cut": "2.8%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-NGFW-IDN-12",
        "heading": "A5 Identity integration",
        "sentence": "A Low business risk. Weak or never-locked passwords fall to brute-force and password-spraying (ATT&CK T1110). This has been exploited in the real world \u2014 In 2024, the Russian state group Midnight Blizzard (APT29) used password spraying to breach Microsoft's corporate email. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
        "cut": "3.1%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-NGFW-IDN-14",
        "heading": "A5 Identity integration",
        "sentence": "A Low business risk. Weak or never-locked passwords fall to brute-force and password-spraying (ATT&CK T1110). This has been exploited in the real world \u2014 In 2024, the Russian state group Midnight Blizzard (APT29) used password spraying to breach Microsoft's corporate email. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
        "cut": "1.0%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-NGFW-IDN-15",
        "heading": "A5 Identity integration",
        "sentence": "A Low business risk. Weak or never-locked passwords fall to brute-force and password-spraying (ATT&CK T1110). This has been exploited in the real world \u2014 In 2024, the Russian state group Midnight Blizzard (APT29) used password spraying to breach Microsoft's corporate email. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
        "cut": "1.3%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-NGFW-IDN-17",
        "heading": "A5 Identity integration",
        "sentence": "A Low business risk. Weak or never-locked passwords fall to brute-force and password-spraying (ATT&CK T1110). This has been exploited in the real world \u2014 In 2024, the Russian state group Midnight Blizzard (APT29) used password spraying to breach Microsoft's corporate email. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
        "cut": "1.6%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-NGFW-IDN-18",
        "heading": "A5 Identity integration",
        "sentence": "A Low business risk. Weak or never-locked passwords fall to brute-force and password-spraying (ATT&CK T1110). This has been exploited in the real world \u2014 In 2024, the Russian state group Midnight Blizzard (APT29) used password spraying to breach Microsoft's corporate email. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
        "cut": "1.9%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-NGFW-IDN-19",
        "heading": "A5 Identity integration",
        "sentence": "A Low business risk. Weak or never-locked passwords fall to brute-force and password-spraying (ATT&CK T1110). This has been exploited in the real world \u2014 In 2024, the Russian state group Midnight Blizzard (APT29) used password spraying to breach Microsoft's corporate email. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
        "cut": "2.2%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-NGFW-IDN-22",
        "heading": "A5 Identity integration",
        "sentence": "A Low business risk. Weak or never-locked passwords fall to brute-force and password-spraying (ATT&CK T1110). This has been exploited in the real world \u2014 In 2024, the Russian state group Midnight Blizzard (APT29) used password spraying to breach Microsoft's corporate email. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
        "cut": "2.5%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-NGFW-IDN-23",
        "heading": "A5 Identity integration",
        "sentence": "A Low business risk. Weak or never-locked passwords fall to brute-force and password-spraying (ATT&CK T1110). This has been exploited in the real world \u2014 In 2024, the Russian state group Midnight Blizzard (APT29) used password spraying to breach Microsoft's corporate email. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
        "cut": "2.8%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-NGFW-ACC-09",
        "heading": "A2 Rule-base edit",
        "sentence": "A Low business risk. A gap here weakens the firewall's protection and gives attackers an opening. This has been exploited in the real world \u2014 In 2023\u201324, state-linked actors mass-exploited unpatched Ivanti, Fortinet and Cisco edge appliances to break into government and enterprise networks. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
        "cut": "3.1%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-NGFW-POL-07",
        "heading": "A2 Rule-base edit",
        "sentence": "A Low business risk. A gap here weakens the firewall's protection and gives attackers an opening. This has been exploited in the real world \u2014 In 2023\u201324, state-linked actors mass-exploited unpatched Ivanti, Fortinet and Cisco edge appliances to break into government and enterprise networks. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
        "cut": "1.0%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-NGFW-POL-09",
        "heading": "A2 Rule-base edit",
        "sentence": "A Low business risk. Malware reaches its command server and data is smuggled out over DNS, unseen by other controls (ATT&CK T1071.004 / T1048). This has been exploited in the real world \u2014 The SolarWinds Sunburst backdoor used DNS-based command-and-control to reach thousands of networks. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
        "cut": "1.3%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-NGFW-POL-10",
        "heading": "A2 Rule-base edit",
        "sentence": "A Low business risk. A gap here weakens the firewall's protection and gives attackers an opening. This has been exploited in the real world \u2014 In 2023\u201324, state-linked actors mass-exploited unpatched Ivanti, Fortinet and Cisco edge appliances to break into government and enterprise networks. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
        "cut": "1.6%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-NGFW-DEV-01",
        "heading": "A2 Rule-base edit",
        "sentence": "A Low business risk. A gap here weakens the firewall's protection and gives attackers an opening. This has been exploited in the real world \u2014 In 2023\u201324, state-linked actors mass-exploited unpatched Ivanti, Fortinet and Cisco edge appliances to break into government and enterprise networks. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
        "cut": "1.9%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-NGFW-DEV-02",
        "heading": "A2 Rule-base edit",
        "sentence": "A Low business risk. A gap here weakens the firewall's protection and gives attackers an opening. This has been exploited in the real world \u2014 In 2023\u201324, state-linked actors mass-exploited unpatched Ivanti, Fortinet and Cisco edge appliances to break into government and enterprise networks. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
        "cut": "2.2%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-NGFW-POL-21",
        "heading": "A2 Rule-base edit",
        "sentence": "A Low business risk. A gap here weakens the firewall's protection and gives attackers an opening. This has been exploited in the real world \u2014 In 2023\u201324, state-linked actors mass-exploited unpatched Ivanti, Fortinet and Cisco edge appliances to break into government and enterprise networks. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
        "cut": "2.5%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-NGFW-POL-31",
        "heading": "A2 Rule-base edit",
        "sentence": "A Low business risk. Without intrusion prevention, known exploits reach unpatched systems and are weaponised within days. This has been exploited in the real world \u2014 Worms like WannaCry spread via the EternalBlue exploit, and Log4Shell was mass-exploited within days of disclosure. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
        "cut": "2.8%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-NGFW-POL-32",
        "heading": "A2 Rule-base edit",
        "sentence": "A Low business risk. Loose, unused or mis-ordered rules silently open paths that attackers find by scanning. Left unaddressed it is a directly exploitable weakness. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
        "cut": "3.1%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-NGFW-POL-33",
        "heading": "A2 Rule-base edit",
        "sentence": "A Low business risk. Loose, unused or mis-ordered rules silently open paths that attackers find by scanning. Left unaddressed it is a directly exploitable weakness. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
        "cut": "1.0%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-NGFW-POL-35",
        "heading": "A2 Rule-base edit",
        "sentence": "A Low business risk. Loose, unused or mis-ordered rules silently open paths that attackers find by scanning. Left unaddressed it is a directly exploitable weakness. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
        "cut": "1.3%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-NGFW-VFW-09",
        "heading": "A2 Rule-base edit",
        "sentence": "A Low business risk. A flat or poorly-isolated network lets an attacker who lands on one host move freely to critical systems (ATT&CK T1021). This has been exploited in the real world \u2014 In the Target breach, attackers crossed a flat network from a vendor link straight into payment systems. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
        "cut": "1.6%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-NGFW-DNS-02",
        "heading": "A2 Rule-base edit",
        "sentence": "A Low business risk. Malware reaches its command server and data is smuggled out over DNS, unseen by other controls (ATT&CK T1071.004 / T1048). This has been exploited in the real world \u2014 The SolarWinds Sunburst backdoor used DNS-based command-and-control to reach thousands of networks. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
        "cut": "1.9%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-NGFW-WEB-05",
        "heading": "A2 Rule-base edit",
        "sentence": "A Low business risk. Users reach malicious or phishing sites and hand over credentials or download malware (ATT&CK T1566). This has been exploited in the real world \u2014 Scattered Spider phished and social-engineered its way into MGM Resorts and Caesars. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
        "cut": "2.2%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-NGFW-WEB-12",
        "heading": "A2 Rule-base edit",
        "sentence": "A Low business risk. Users reach malicious or phishing sites and hand over credentials or download malware (ATT&CK T1566). This has been exploited in the real world \u2014 Scattered Spider phished and social-engineered its way into MGM Resorts and Caesars. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
        "cut": "2.5%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-NGFW-WEB-13",
        "heading": "A2 Rule-base edit",
        "sentence": "A Low business risk. Users reach malicious or phishing sites and hand over credentials or download malware (ATT&CK T1566). This has been exploited in the real world \u2014 Scattered Spider phished and social-engineered its way into MGM Resorts and Caesars. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
        "cut": "2.8%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-NGFW-IDN-43",
        "heading": "A5 Identity integration",
        "sentence": "A Low business risk. Weak or never-locked passwords fall to brute-force and password-spraying (ATT&CK T1110). This has been exploited in the real world \u2014 In 2024, the Russian state group Midnight Blizzard (APT29) used password spraying to breach Microsoft's corporate email. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
        "cut": "3.1%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-NGFW-IDN-44",
        "heading": "A5 Identity integration",
        "sentence": "A Low business risk. Weak or never-locked passwords fall to brute-force and password-spraying (ATT&CK T1110). This has been exploited in the real world \u2014 In 2024, the Russian state group Midnight Blizzard (APT29) used password spraying to breach Microsoft's corporate email. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
        "cut": "1.0%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-NGFW-IDN-45",
        "heading": "A5 Identity integration",
        "sentence": "A Low business risk. Weak or never-locked passwords fall to brute-force and password-spraying (ATT&CK T1110). This has been exploited in the real world \u2014 In 2024, the Russian state group Midnight Blizzard (APT29) used password spraying to breach Microsoft's corporate email. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
        "cut": "1.3%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-NGFW-IDN-47",
        "heading": "A5 Identity integration",
        "sentence": "A Low business risk. Weak or never-locked passwords fall to brute-force and password-spraying (ATT&CK T1110). This has been exploited in the real world \u2014 In 2024, the Russian state group Midnight Blizzard (APT29) used password spraying to breach Microsoft's corporate email. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
        "cut": "1.6%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-NGFW-IDN-48",
        "heading": "A5 Identity integration",
        "sentence": "A Low business risk. Weak or never-locked passwords fall to brute-force and password-spraying (ATT&CK T1110). This has been exploited in the real world \u2014 In 2024, the Russian state group Midnight Blizzard (APT29) used password spraying to breach Microsoft's corporate email. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
        "cut": "1.9%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-NGFW-ACC-46",
        "heading": "A2 Rule-base edit",
        "sentence": "A Low business risk. A gap here weakens the firewall's protection and gives attackers an opening. This has been exploited in the real world \u2014 In 2023\u201324, state-linked actors mass-exploited unpatched Ivanti, Fortinet and Cisco edge appliances to break into government and enterprise networks. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
        "cut": "2.2%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-NGFW-ACC-47",
        "heading": "A2 Rule-base edit",
        "sentence": "A Low business risk. A gap here weakens the firewall's protection and gives attackers an opening. This has been exploited in the real world \u2014 In 2023\u201324, state-linked actors mass-exploited unpatched Ivanti, Fortinet and Cisco edge appliances to break into government and enterprise networks. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
        "cut": "2.5%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-NGFW-ACC-66",
        "heading": "A2 Rule-base edit",
        "sentence": "Without SSH connection and rate limits, attackers can flood the management service to exhaust the control plane or drive high-volume password brute-force. This exposes the control plane to exhaustion and brute-force.",
        "cut": "2.8%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-NGFW-POL-72",
        "heading": "A2 Rule-base edit",
        "sentence": "A Low business risk. Without Stealth Mode, the firewall replies to blocked probes with RST/ICMP, giving port scanners the open/closed feedback they need to map and target it. This makes the appliance visible to scanners. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
        "cut": "3.1%",
        "age": "Fresh",
        "expanded": false
      }
    ],
    "engines": [
      {
        "name": "NGFW",
        "count": 40
      }
    ],
    "threats": [
      "NGFW",
      "NGFW",
      "NGFW",
      "NGFW",
      "NGFW",
      "NGFW"
    ],
    "effort": 104,
    "opex": 47,
    "capex": 26
  },
  {
    "id": 9,
    "gaps": 69,
    "impact": 1,
    "likelihood": 1,
    "riskWeight": 828,
    "meaning": "Low impact, low likelihood \u2014 accept or address during routine audits.",
    "chronic": 0,
    "recurring": 0,
    "fresh": 69,
    "gapItems": [
      {
        "controlId": "CyQ-NGFW-SYS-01",
        "heading": "A6 Platform hardening",
        "sentence": "A Low business risk. Without accurate, synchronised time, logs from different systems can't be lined up, crippling investigation. Left unaddressed it is a directly exploitable weakness. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
        "cut": "1.0%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-NGFW-SYS-02",
        "heading": "A6 Platform hardening",
        "sentence": "A Low business risk. Without accurate, synchronised time, logs from different systems can't be lined up, crippling investigation. Left unaddressed it is a directly exploitable weakness. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
        "cut": "1.3%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-NGFW-SYS-03",
        "heading": "A6 Platform hardening",
        "sentence": "A Low business risk. Without accurate, synchronised time, logs from different systems can't be lined up, crippling investigation. Left unaddressed it is a directly exploitable weakness. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
        "cut": "1.6%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-NGFW-SYS-04",
        "heading": "A6 Platform hardening",
        "sentence": "A Low business risk. Without accurate, synchronised time, logs from different systems can't be lined up, crippling investigation. Left unaddressed it is a directly exploitable weakness. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
        "cut": "1.9%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-NGFW-SYS-05",
        "heading": "A6 Platform hardening",
        "sentence": "A Low business risk. Without accurate, synchronised time, logs from different systems can't be lined up, crippling investigation. Left unaddressed it is a directly exploitable weakness. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
        "cut": "2.2%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-NGFW-SYS-06",
        "heading": "A6 Platform hardening",
        "sentence": "A Low business risk. Without accurate, synchronised time, logs from different systems can't be lined up, crippling investigation. Left unaddressed it is a directly exploitable weakness. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
        "cut": "2.5%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-NGFW-SYS-07",
        "heading": "A6 Platform hardening",
        "sentence": "A Low business risk. Without accurate, synchronised time, logs from different systems can't be lined up, crippling investigation. Left unaddressed it is a directly exploitable weakness. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
        "cut": "2.8%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-NGFW-SYS-09",
        "heading": "A6 Platform hardening",
        "sentence": "A Low business risk. Malware reaches its command server and data is smuggled out over DNS, unseen by other controls (ATT&CK T1071.004 / T1048). This has been exploited in the real world \u2014 The SolarWinds Sunburst backdoor used DNS-based command-and-control to reach thousands of networks. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
        "cut": "3.1%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-NGFW-SYS-11",
        "heading": "A6 Platform hardening",
        "sentence": "A Low business risk. A login banner underpins legal action against unauthorised access; without it, prosecution can be undermined. Left unaddressed it is a directly exploitable weakness. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
        "cut": "1.0%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-NGFW-SYS-12",
        "heading": "A6 Platform hardening",
        "sentence": "A Low business risk. A login banner underpins legal action against unauthorised access; without it, prosecution can be undermined. Left unaddressed it is a directly exploitable weakness. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
        "cut": "1.3%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-NGFW-SYS-13",
        "heading": "A6 Platform hardening",
        "sentence": "A Low business risk. A login banner underpins legal action against unauthorised access; without it, prosecution can be undermined. Left unaddressed it is a directly exploitable weakness. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
        "cut": "1.6%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-NGFW-SYS-14",
        "heading": "A6 Platform hardening",
        "sentence": "A Low business risk. A login banner underpins legal action against unauthorised access; without it, prosecution can be undermined. Left unaddressed it is a directly exploitable weakness. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
        "cut": "1.9%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-NGFW-SYS-15",
        "heading": "A6 Platform hardening",
        "sentence": "A Low business risk. Without logs, alerting and response an intrusion runs undetected for months and the team is blind. This has been exploited in the real world \u2014 Salt Typhoon lurked inside US telecom networks for an extended period before being discovered. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
        "cut": "2.2%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-NGFW-SYS-16",
        "heading": "A6 Platform hardening",
        "sentence": "A Low business risk. Weak identity controls let stolen or weak credentials give attackers direct, often privileged, access (ATT&CK T1078). This has been exploited in the real world \u2014 The Snowflake breaches (~165 organisations) succeeded purely because accounts lacked MFA. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
        "cut": "2.5%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-NGFW-SYS-17",
        "heading": "A6 Platform hardening",
        "sentence": "A Low business risk. A gap here weakens the firewall's protection and gives attackers an opening. This has been exploited in the real world \u2014 In 2023\u201324, state-linked actors mass-exploited unpatched Ivanti, Fortinet and Cisco edge appliances to break into government and enterprise networks. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
        "cut": "2.8%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-NGFW-BAK-01",
        "heading": "A2 Rule-base edit",
        "sentence": "A Low business risk. After ransomware or a wiper there is no clean, tested copy to recover from. This has been exploited in the real world \u2014 NotPetya destroyed Maersk's systems, which recovered only because one backup domain controller survived by chance. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
        "cut": "3.1%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-NGFW-ACC-03",
        "heading": "A2 Rule-base edit",
        "sentence": "A Low business risk. Loose, unused or mis-ordered rules silently open paths that attackers find by scanning. Left unaddressed it is a directly exploitable weakness. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
        "cut": "1.0%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-NGFW-ACC-06",
        "heading": "A2 Rule-base edit",
        "sentence": "A Low business risk. Loose, unused or mis-ordered rules silently open paths that attackers find by scanning. Left unaddressed it is a directly exploitable weakness. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
        "cut": "1.3%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-NGFW-ACC-07",
        "heading": "A2 Rule-base edit",
        "sentence": "A Low business risk. A gap here weakens the firewall's protection and gives attackers an opening. This has been exploited in the real world \u2014 In 2023\u201324, state-linked actors mass-exploited unpatched Ivanti, Fortinet and Cisco edge appliances to break into government and enterprise networks. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
        "cut": "1.6%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-NGFW-ACC-08",
        "heading": "A2 Rule-base edit",
        "sentence": "A Low business risk. A gap here weakens the firewall's protection and gives attackers an opening. This has been exploited in the real world \u2014 In 2023\u201324, state-linked actors mass-exploited unpatched Ivanti, Fortinet and Cisco edge appliances to break into government and enterprise networks. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
        "cut": "1.9%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-NGFW-MON-01",
        "heading": "A2 Rule-base edit",
        "sentence": "A Low business risk. Without logs, alerting and response an intrusion runs undetected for months and the team is blind. This has been exploited in the real world \u2014 Salt Typhoon lurked inside US telecom networks for an extended period before being discovered. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
        "cut": "2.2%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-NGFW-ACC-13",
        "heading": "A2 Rule-base edit",
        "sentence": "A Low business risk. A gap here weakens the firewall's protection and gives attackers an opening. This has been exploited in the real world \u2014 In 2023\u201324, state-linked actors mass-exploited unpatched Ivanti, Fortinet and Cisco edge appliances to break into government and enterprise networks. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
        "cut": "2.5%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-NGFW-MON-02",
        "heading": "A2 Rule-base edit",
        "sentence": "A Low business risk. SNMP v1/v2c carries its community string in clear text and often ships with defaults like 'public'/'private', so an attacker can read or alter device configuration \u2014 use SNMPv3 with authentication and privacy (ATT&CK T1602). Left unaddressed it is a directly exploitable weakness. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
        "cut": "2.8%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-NGFW-MON-03",
        "heading": "A2 Rule-base edit",
        "sentence": "A Low business risk. SNMP v1/v2c carries its community string in clear text and often ships with defaults like 'public'/'private', so an attacker can read or alter device configuration \u2014 use SNMPv3 with authentication and privacy (ATT&CK T1602). Left unaddressed it is a directly exploitable weakness. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
        "cut": "3.1%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-NGFW-MON-05",
        "heading": "A2 Rule-base edit",
        "sentence": "A Low business risk. SNMP v1/v2c carries its community string in clear text and often ships with defaults like 'public'/'private', so an attacker can read or alter device configuration \u2014 use SNMPv3 with authentication and privacy (ATT&CK T1602). Left unaddressed it is a directly exploitable weakness. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
        "cut": "1.0%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-NGFW-MON-06",
        "heading": "A2 Rule-base edit",
        "sentence": "A Low business risk. SNMP v1/v2c carries its community string in clear text and often ships with defaults like 'public'/'private', so an attacker can read or alter device configuration \u2014 use SNMPv3 with authentication and privacy (ATT&CK T1602). Left unaddressed it is a directly exploitable weakness. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
        "cut": "1.3%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-NGFW-MON-07",
        "heading": "A2 Rule-base edit",
        "sentence": "A Low business risk. SNMP v1/v2c carries its community string in clear text and often ships with defaults like 'public'/'private', so an attacker can read or alter device configuration \u2014 use SNMPv3 with authentication and privacy (ATT&CK T1602). Left unaddressed it is a directly exploitable weakness. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
        "cut": "1.6%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-NGFW-MON-08",
        "heading": "A2 Rule-base edit",
        "sentence": "A Low business risk. SNMP v1/v2c carries its community string in clear text and often ships with defaults like 'public'/'private', so an attacker can read or alter device configuration \u2014 use SNMPv3 with authentication and privacy (ATT&CK T1602). Left unaddressed it is a directly exploitable weakness. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
        "cut": "1.9%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-NGFW-SYS-18",
        "heading": "A6 Platform hardening",
        "sentence": "A Low business risk. A gap here weakens the firewall's protection and gives attackers an opening. This has been exploited in the real world \u2014 In 2023\u201324, state-linked actors mass-exploited unpatched Ivanti, Fortinet and Cisco edge appliances to break into government and enterprise networks. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
        "cut": "2.2%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-NGFW-ACC-16",
        "heading": "A2 Rule-base edit",
        "sentence": "A Low business risk. A default or built-in account is publicly documented, so an attacker can log straight in and take full control. This has been exploited in the real world \u2014 The Mirai botnet hijacked hundreds of thousands of devices left on open Telnet with default credentials. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
        "cut": "2.5%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-NGFW-ARCH-21",
        "heading": "A2 Rule-base edit",
        "sentence": "A Low business risk. A flat or poorly-isolated network lets an attacker who lands on one host move freely to critical systems (ATT&CK T1021). This has been exploited in the real world \u2014 In the Target breach, attackers crossed a flat network from a vendor link straight into payment systems. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
        "cut": "2.8%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-NGFW-ACC-18",
        "heading": "A2 Rule-base edit",
        "sentence": "A Low business risk. Loose, unused or mis-ordered rules silently open paths that attackers find by scanning. Left unaddressed it is a directly exploitable weakness. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
        "cut": "3.1%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-NGFW-ARCH-23",
        "heading": "A2 Rule-base edit",
        "sentence": "A Low business risk. A flat or poorly-isolated network lets an attacker who lands on one host move freely to critical systems (ATT&CK T1021). This has been exploited in the real world \u2014 In the Target breach, attackers crossed a flat network from a vendor link straight into payment systems. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
        "cut": "1.0%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-NGFW-ARCH-24",
        "heading": "A2 Rule-base edit",
        "sentence": "A Low business risk. A flat or poorly-isolated network lets an attacker who lands on one host move freely to critical systems (ATT&CK T1021). This has been exploited in the real world \u2014 In the Target breach, attackers crossed a flat network from a vendor link straight into payment systems. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
        "cut": "1.3%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-NGFW-LOG-05",
        "heading": "A7 Logging & telemetry",
        "sentence": "A Low business risk. Without logs, alerting and response an intrusion runs undetected for months and the team is blind. This has been exploited in the real world \u2014 Salt Typhoon lurked inside US telecom networks for an extended period before being discovered. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
        "cut": "1.6%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-NGFW-LOG-06",
        "heading": "A7 Logging & telemetry",
        "sentence": "A Low business risk. Without logs, alerting and response an intrusion runs undetected for months and the team is blind. This has been exploited in the real world \u2014 Salt Typhoon lurked inside US telecom networks for an extended period before being discovered. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
        "cut": "1.9%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-NGFW-LOG-07",
        "heading": "A7 Logging & telemetry",
        "sentence": "A Low business risk. Without logs, alerting and response an intrusion runs undetected for months and the team is blind. This has been exploited in the real world \u2014 Salt Typhoon lurked inside US telecom networks for an extended period before being discovered. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
        "cut": "2.2%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-NGFW-LOG-09",
        "heading": "A7 Logging & telemetry",
        "sentence": "A Low business risk. Without logs, alerting and response an intrusion runs undetected for months and the team is blind. This has been exploited in the real world \u2014 Salt Typhoon lurked inside US telecom networks for an extended period before being discovered. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
        "cut": "2.5%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-NGFW-IDN-35",
        "heading": "A5 Identity integration",
        "sentence": "A Low business risk. Weak identity controls let stolen or weak credentials give attackers direct, often privileged, access (ATT&CK T1078). This has been exploited in the real world \u2014 The Snowflake breaches (~165 organisations) succeeded purely because accounts lacked MFA. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
        "cut": "2.8%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-NGFW-POL-38",
        "heading": "A2 Rule-base edit",
        "sentence": "A Low business risk. Loose, unused or mis-ordered rules silently open paths that attackers find by scanning. Left unaddressed it is a directly exploitable weakness. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
        "cut": "3.1%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-NGFW-POL-39",
        "heading": "A2 Rule-base edit",
        "sentence": "A Low business risk. Loose, unused or mis-ordered rules silently open paths that attackers find by scanning. Left unaddressed it is a directly exploitable weakness. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
        "cut": "1.0%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-NGFW-POL-40",
        "heading": "A2 Rule-base edit",
        "sentence": "A Low business risk. Loose, unused or mis-ordered rules silently open paths that attackers find by scanning. Left unaddressed it is a directly exploitable weakness. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
        "cut": "1.3%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-NGFW-POL-41",
        "heading": "A2 Rule-base edit",
        "sentence": "A Low business risk. Loose, unused or mis-ordered rules silently open paths that attackers find by scanning. Left unaddressed it is a directly exploitable weakness. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
        "cut": "1.6%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-NGFW-POL-42",
        "heading": "A2 Rule-base edit",
        "sentence": "A Low business risk. Loose, unused or mis-ordered rules silently open paths that attackers find by scanning. Left unaddressed it is a directly exploitable weakness. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
        "cut": "1.9%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-NGFW-POL-43",
        "heading": "A2 Rule-base edit",
        "sentence": "A Low business risk. Loose, unused or mis-ordered rules silently open paths that attackers find by scanning. Left unaddressed it is a directly exploitable weakness. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
        "cut": "2.2%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-NGFW-POL-46",
        "heading": "A2 Rule-base edit",
        "sentence": "A Low business risk. Loose, unused or mis-ordered rules silently open paths that attackers find by scanning. Left unaddressed it is a directly exploitable weakness. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
        "cut": "2.5%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-NGFW-POL-47",
        "heading": "A2 Rule-base edit",
        "sentence": "A Low business risk. Loose, unused or mis-ordered rules silently open paths that attackers find by scanning. Left unaddressed it is a directly exploitable weakness. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
        "cut": "2.8%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-NGFW-POL-50",
        "heading": "A2 Rule-base edit",
        "sentence": "A Low business risk. Loose, unused or mis-ordered rules silently open paths that attackers find by scanning. Left unaddressed it is a directly exploitable weakness. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
        "cut": "3.1%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-NGFW-POL-53",
        "heading": "A2 Rule-base edit",
        "sentence": "A Low business risk. Loose, unused or mis-ordered rules silently open paths that attackers find by scanning. Left unaddressed it is a directly exploitable weakness. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
        "cut": "1.0%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-NGFW-ACC-42",
        "heading": "A2 Rule-base edit",
        "sentence": "A Low business risk. A gap here weakens the firewall's protection and gives attackers an opening. This has been exploited in the real world \u2014 In 2023\u201324, state-linked actors mass-exploited unpatched Ivanti, Fortinet and Cisco edge appliances to break into government and enterprise networks. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
        "cut": "1.3%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-NGFW-ACC-43",
        "heading": "A2 Rule-base edit",
        "sentence": "A Low business risk. A gap here weakens the firewall's protection and gives attackers an opening. This has been exploited in the real world \u2014 In 2023\u201324, state-linked actors mass-exploited unpatched Ivanti, Fortinet and Cisco edge appliances to break into government and enterprise networks. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
        "cut": "1.6%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-NGFW-ACC-44",
        "heading": "A2 Rule-base edit",
        "sentence": "A Low business risk. A gap here weakens the firewall's protection and gives attackers an opening. This has been exploited in the real world \u2014 In 2023\u201324, state-linked actors mass-exploited unpatched Ivanti, Fortinet and Cisco edge appliances to break into government and enterprise networks. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
        "cut": "1.9%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-NGFW-ACC-45",
        "heading": "A2 Rule-base edit",
        "sentence": "A Low business risk. A gap here weakens the firewall's protection and gives attackers an opening. This has been exploited in the real world \u2014 In 2023\u201324, state-linked actors mass-exploited unpatched Ivanti, Fortinet and Cisco edge appliances to break into government and enterprise networks. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
        "cut": "2.2%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-NGFW-IDN-49",
        "heading": "A5 Identity integration",
        "sentence": "A Low business risk. If the well-known default administrator username remains in place, attackers already know half the credential and can concentrate brute-force or credential-stuffing on the password alone. This raises the odds of an administrative account takeover. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
        "cut": "2.5%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-NGFW-MON-10",
        "heading": "A2 Rule-base edit",
        "sentence": "A Low business risk. If SNMP write/set access is enabled, an attacker who learns the community or credentials could reconfigure the firewall over SNMP. Remote reconfiguration can silently weaken every defence. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
        "cut": "2.8%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-NGFW-POL-61",
        "heading": "A2 Rule-base edit",
        "sentence": "A Low business risk. If the device honours or sends ICMP redirects, an attacker can inject redirect messages to alter routing and reroute traffic for interception. Rerouted traffic can be silently captured or manipulated. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
        "cut": "3.1%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-NGFW-ACC-57",
        "heading": "A2 Rule-base edit",
        "sentence": "A Low business risk. Without hardening the management/automation API, an exposed REST/NETCONF/XML endpoint becomes an unauthenticated or brute-forceable path to reconfigure the firewall. Direct API access can rewrite policy at will. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
        "cut": "1.0%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-NGFW-SYS-20",
        "heading": "A6 Platform hardening",
        "sentence": "If content and signature updates are pushed immediately to every device without staging, a bad signature can abruptly change policy enforcement and trigger outages or silent bypasses before anyone validates it.",
        "cut": "1.3%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-NGFW-POL-64",
        "heading": "A2 Rule-base edit",
        "sentence": "A Low business risk. If application allow rules are not set to 'application-default', permitted apps can run on any port, letting attackers tunnel prohibited traffic through legitimate application rules. On its own it is a rulebase-hygiene gap rather than a direct breach. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
        "cut": "1.6%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-NGFW-SYS-22",
        "heading": "A6 Platform hardening",
        "sentence": "A Low business risk. Without interim virtual patching when a firmware fix is delayed, the firewall stays exposed to a known, publicly disclosed vulnerability until the patch is finally applied. This leaves an avoidable exposure window on the device itself. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
        "cut": "1.9%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-NGFW-SYS-23",
        "heading": "A6 Platform hardening",
        "sentence": "A Low business risk. Without a certified compliance mode (Common Criteria or UCAPL), the device may run with weaker default crypto, authentication and audit settings than its validated hardened baseline. This is a baseline-assurance gap rather than a direct breach. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
        "cut": "2.2%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-NGFW-ACC-59",
        "heading": "A2 Rule-base edit",
        "sentence": "A Low business risk. If direct access to the underlying Linux/expert shell is unrestricted, an administrator or attacker can escalate to root and bypass CLI command authorisation and auditing. This undermines command accountability on the device. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
        "cut": "2.5%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-NGFW-ACC-61",
        "heading": "A2 Rule-base edit",
        "sentence": "A Low business risk. If LLDP transmits freely on firewall interfaces, the device advertises its identity and details to peers, handing attackers useful network-reconnaissance data. This aids an attacker's mapping of the environment. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
        "cut": "2.8%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-NGFW-IDN-57",
        "heading": "A5 Identity integration",
        "sentence": "A Low business risk. Without CAPTCHA on admin and user/VPN sign-in pages, automated brute-force and credential-stuffing tools can hammer the login endpoints unimpeded. This eases automated attacks on exposed portals. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
        "cut": "3.1%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-NGFW-POL-70",
        "heading": "A2 Rule-base edit",
        "sentence": "A Low business risk. If outbound rules do not require known or authenticated users, anonymous hosts can reach external resources and their traffic cannot be attributed to a user. This undermines egress attribution and control. It also affects our adherence to the compliance frameworks mapped for this control (see the Compliance tab).",
        "cut": "1.0%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-RTSW-MGMT-10",
        "heading": "A2 Rule-base edit",
        "sentence": "A low business risk. Cleartext or exposed management protocols and unhardened services hand attackers the device itself. This has been seen in the real world - the Mirai botnet hijacked network devices left on open management protocols with default credentials, and Cisco Smart Install has been abused to pull configs and run code on switches left exposed. It also affects our adherence to regulations like <Regulation>.",
        "cut": "1.3%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-WL-ENC-05",
        "heading": "A2 Rule-base edit",
        "sentence": "A low business risk. Weak wireless authentication or admin access lets an attacker join the network or seize the controller itself. This has happened in the real world \u2014 the TJX/TJ Maxx breach began over an insecure store wireless network that gave intruders a foothold into the payment environment. It also affects our adherence to regulations like <Regulation>.",
        "cut": "1.6%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-WL-WIPS-03",
        "heading": "A3 Security-profile tuning",
        "sentence": "A low business risk. An unmanaged rogue AP or evil-twin hotspot impersonates the corporate SSID and harvests credentials and traffic from users who connect. This has happened in the real world \u2014 evil-twin and rogue access points have repeatedly been used to capture corporate logins at conferences, airports and offices. It also affects our adherence to regulations like <Regulation>.",
        "cut": "1.9%",
        "age": "Fresh",
        "expanded": false
      },
      {
        "controlId": "CyQ-WL-ACC-14",
        "heading": "A2 Rule-base edit",
        "sentence": "A low business risk. Weak wireless authentication or admin access lets an attacker join the network or seize the controller itself. This has happened in the real world \u2014 the TJX/TJ Maxx breach began over an insecure store wireless network that gave intruders a foothold into the payment environment. It also affects our adherence to regulations like <Regulation>.",
        "cut": "2.2%",
        "age": "Fresh",
        "expanded": false
      }
    ],
    "engines": [
      {
        "name": "NGFW",
        "count": 65
      },
      {
        "name": "Wireless",
        "count": 3
      },
      {
        "name": "RoutersSwitches",
        "count": 1
      }
    ],
    "threats": [
      "NGFW",
      "NGFW",
      "NGFW",
      "NGFW",
      "NGFW",
      "NGFW"
    ],
    "effort": 217,
    "opex": 98,
    "capex": 83
  }
];

    @Input() userRole: 'ciso' | 'executive' = 'executive';
  protected selectedGapCategory: string | null = null;

  protected onGapRowClick(heading: string, event?: Event): void {
    if (event) {
      event.preventDefault();
      event.stopPropagation();
    }
    if (this.selectedGapCategory === heading) {
      this.selectedGapCategory = null;
    } else {
      this.selectedGapCategory = heading;
    }
  }

  protected getSelectedGroup(b: ImpactBubble): GroupedGapCategory | null {
    if (!this.selectedGapCategory) return null;
    const groups = this.getGroupedGaps(b);
    return groups.find(g => g.heading === this.selectedGapCategory) || null;
  }

  protected getDisplayEffort(b: ImpactBubble): number {
    const group = this.getSelectedGroup(b);
    if (!group || !b.gaps) return b.effort;
    return Math.max(1, Math.round(b.effort * (group.count / b.gaps)));
  }

  protected getDisplayOpex(b: ImpactBubble): number {
    const group = this.getSelectedGroup(b);
    if (!group || !b.gaps) return b.opex;
    return Math.max(1, Math.round(b.opex * (group.count / b.gaps)));
  }

  protected getDisplayCapex(b: ImpactBubble): number {
    const group = this.getSelectedGroup(b);
    if (!group || !b.gaps) return b.capex;
    return Math.max(1, Math.round(b.capex * (group.count / b.gaps)));
  }

  protected selectedBubble: ImpactBubble | null = null;
  protected showAllGaps = false;
  protected showAllEngines = false;
  protected activeExecVoiceModalCategory: string | null = null;
  protected execVoiceSearchQuery: string = '';
  protected copiedRowId: string | null = null;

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

  protected selectBubble(b: ImpactBubble): void {
    if (this.selectedBubble?.id === b.id) {
      this.selectedBubble = null;
    } else {
      this.selectedBubble = b;
    }
    this.showAllGaps = false;
    this.showAllEngines = false;
    this.activeExecVoiceModalCategory = null;
    this.selectedGapCategory = null;
    this.execModalPage = 1;
  }

  protected openExecVoiceModal(heading: string, event?: Event): void {
    if (event) {
      event.preventDefault();
      event.stopPropagation();
    }
    this.activeExecVoiceModalCategory = heading;
    this.execVoiceSearchQuery = '';
    this.execModalPage = 1;
  }

  protected get totalRiskWeight(): number {
    return this.bubbles.reduce((sum, b) => sum + b.riskWeight, 0) || 1;
  }

  protected getRiskWeightPercent(b: ImpactBubble): string {
    return ((b.riskWeight / this.totalRiskWeight) * 100).toFixed(1);
  }

  protected closeExecVoiceModal(event?: Event): void {
    if (event) {
      event.preventDefault();
      event.stopPropagation();
    }
    this.activeExecVoiceModalCategory = null;
    this.selectedGapCategory = null;
    this.execVoiceSearchQuery = '';
    this.execModalPage = 1;
  }

  protected onSearchInput(event: Event): void {
    const target = event.target as HTMLInputElement;
    this.execVoiceSearchQuery = target ? target.value : '';
    this.execModalPage = 1;
  }

  protected copiedFeedback = false;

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

  protected getModalControls(): ExcelControlVoice[] {
    if (!this.activeExecVoiceModalCategory) return [];
    const cat = this.activeExecVoiceModalCategory.toLowerCase().trim();

    let list: ExcelControlVoice[] = [];

    // 1. If bubble is active, get exact controls sitting in this bubble for this category
    if (this.selectedBubble && this.selectedBubble.gapItems && this.selectedBubble.gapItems.length) {
      const bubbleMatches = this.selectedBubble.gapItems.filter(item => {
        const itemCat = (item.heading || '').toLowerCase().trim();
        return itemCat === cat || itemCat.includes(cat) || cat.includes(itemCat);
      });
      if (bubbleMatches.length) {
        list = bubbleMatches.map(item => ({
          controlId: item.controlId || 'CyQ-CTRL',
          tech: this.extractTechFromControlId(item.controlId),
          sentence: item.sentence,
          category: item.heading
        }));
      }
    }

    // 2. Fallback to master category database
    if (!list.length) {
      for (const [key, val] of Object.entries(EXCEL_EXEC_VOICES_BY_CATEGORY)) {
        const keyLower = key.toLowerCase().trim();
        if (keyLower === cat || keyLower.includes(cat) || cat.includes(keyLower)) {
          list.push(...val);
        }
      }
    }

    // 3. Fallback to full database if still empty
    if (!list.length) {
      list = Object.values(EXCEL_EXEC_VOICES_BY_CATEGORY).flat();
    }

    // Deduplicate by controlId
    const seen = new Set<string>();
    list = list.filter(c => {
      if (seen.has(c.controlId)) return false;
      seen.add(c.controlId);
      return true;
    });

    // Search query filter
    if (this.execVoiceSearchQuery.trim()) {
      const q = this.execVoiceSearchQuery.toLowerCase();
      return list.filter(item => 
        item.controlId.toLowerCase().includes(q) || 
        item.sentence.toLowerCase().includes(q) ||
        item.tech.toLowerCase().includes(q) ||
        (item.category && item.category.toLowerCase().includes(q))
      );
    }
    return list;
  }


  protected expandedCategory: string | null = null;

  protected toggleCategoryDropdown(heading: string, event?: Event): void {
    if (event) {
      event.preventDefault();
      event.stopPropagation();
    }
    if (this.expandedCategory === heading) {
      this.expandedCategory = null;
    } else {
      this.expandedCategory = heading;
    }
  }

  protected getControlsForCategory(b: ImpactBubble, heading: string): any[] {
    if (!b || !b.gapItems) return [];
    const items = b.gapItems.filter(item => item.heading.toLowerCase().trim() === heading.toLowerCase().trim());
    if (items.length) {
      return items.map(item => ({
        controlId: item.controlId || this.deriveControlId(item.heading, 0),
        tech: this.extractTechFromControlId(item.controlId),
        sentence: item.sentence,
        cut: item.cut,
        age: item.age
      }));
    }
    const masterControls = EXCEL_EXEC_VOICES_BY_CATEGORY[heading] || [];
    return masterControls.map(c => ({
      controlId: c.controlId,
      tech: c.tech,
      sentence: c.sentence,
      cut: '1.3%',
      age: 'Fresh'
    }));
  }

  private extractTechFromControlId(controlId?: string): string {
    if (!controlId) return 'Security';
    if (controlId.includes('AM')) return 'AntiMalware';
    if (controlId.includes('IPS')) return 'IPS';
    if (controlId.includes('MSEG')) return 'Microseg';
    if (controlId.includes('NAC')) return 'NAC';
    if (controlId.includes('NGFW')) return 'NGFW';
    if (controlId.includes('RTSW')) return 'Routers & Switches';
    if (controlId.includes('SDWAN')) return 'SD-WAN';
    if (controlId.includes('SWG')) return 'SWG';
    if (controlId.includes('VPN')) return 'VPN';
    if (controlId.includes('WL')) return 'Wireless';
    return 'Security';
  }

  protected getGroupedGaps(b: ImpactBubble): GroupedGapCategory[] {
    if (!b || !b.gapItems) return [];
    const map = new Map<string, GroupedGapCategory>();
    for (let idx = 0; idx < b.gapItems.length; idx++) {
      const item = b.gapItems[idx];
      const ctrlId = item.controlId || this.deriveControlId(item.heading, idx);
      if (!map.has(item.heading)) {
        map.set(item.heading, {
          heading: item.heading,
          count: 0,
          maxCut: item.cut,
          age: item.age,
          items: [],
          expanded: false
        });
      }
      const cat = map.get(item.heading)!;
      cat.count += 1;
      cat.items.push({
        controlId: ctrlId,
        sentence: item.sentence,
        cut: item.cut,
        age: item.age
      });
    }
    return Array.from(map.values());
  }

  private deriveControlId(heading: string, idx: number): string {
    if (heading === 'Capacity & Licensing') {
      return 'CyQ-NGFW-LIC-01';
    }
    const prefixMap: Record<string, string> = {
      'Threat Prevention & Detection': 'CyQ-TPD',
      'Capacity & Licensing': 'CyQ-NGFW-LIC',
      'Access & Identity': 'CyQ-IAM',
      'Logging & SOC': 'CyQ-LOG',
      'Hardening & Currency': 'CyQ-HARD',
      'Policy & Rulebase': 'CyQ-POL',
      'SASE / Cloud Delivery': 'CyQ-SASE',
      'Backup & Resilience': 'CyQ-BKUP',
      'Cryptography': 'CyQ-CRYPTO'
    };
    const prefix = prefixMap[heading] || 'CyQ-CTRL';
    const num = (idx % 12) + 1;
    return `${prefix}-${num < 10 ? '0' + num : num}`;
  }

  protected getVisibleGroupedGaps(b: ImpactBubble): GroupedGapCategory[] {
    const groups = this.getGroupedGaps(b);
    return this.showAllGaps ? groups : groups.slice(0, 5);
  }

  protected getVisibleEngines(b: ImpactBubble): Array<{ name: string; count: number }> {
    return this.showAllEngines ? b.engines : b.engines.slice(0, 5);
  }

  protected xPercent(likelihood: number): number {
    return 18 + (likelihood - 1) * 32;
  }

  protected yPercent(impact: number): number {
    return 18 + (impact - 1) * 32;
  }

  protected getBubbleSize(gaps: number): number {
    if (gaps <= 22) return 22;
    const minSize = 22;
    const maxSize = 100;
    const maxGaps = 352;
    const minGaps = 22;
    const pct = (gaps - minGaps) / (maxGaps - minGaps);
    return Math.round(minSize + pct * (maxSize - minSize));
  }

  protected getImpactLabel(val: number): string {
    return val === 3 ? 'High' : val === 2 ? 'Medium' : 'Low';
  }

  protected getRiskLevel(impact: number, likelihood: number): 'Critical' | 'High' | 'Medium' | 'Low' {
    if (impact === 3 && likelihood === 3) return 'Critical';
    if ((impact === 2 && likelihood === 3) || (impact === 3 && likelihood === 2)) return 'High';
    if ((impact === 1 && likelihood === 3) || (impact === 2 && likelihood === 2) || (impact === 3 && likelihood === 1)) return 'Medium';
    return 'Low';
  }

  protected getRiskTitle(b: ImpactBubble): string {
    const risk = this.getRiskLevel(b.impact, b.likelihood);
    return `${risk} risk`;
  }

  protected getRiskColor(b: ImpactBubble): string {
    const risk = this.getRiskLevel(b.impact, b.likelihood);
    switch (risk) {
      case 'Critical': return '#C0392B';
      case 'High': return '#E59866';
      case 'Medium': return '#E1B12C';
      case 'Low': return '#82C46B';
    }
  }

  protected getRiskTint(b: ImpactBubble): string {
    const risk = this.getRiskLevel(b.impact, b.likelihood);
    switch (risk) {
      case 'Critical': return 'rgba(192, 57, 43, 0.18)';
      case 'High': return 'rgba(229, 152, 102, 0.18)';
      case 'Medium': return 'rgba(225, 177, 44, 0.18)';
      case 'Low': return 'rgba(130, 196, 107, 0.18)';
    }
  }

  protected getRiskBorder(b: ImpactBubble): string {
    const risk = this.getRiskLevel(b.impact, b.likelihood);
    switch (risk) {
      case 'Critical': return 'rgba(192, 57, 43, 0.4)';
      case 'High': return 'rgba(229, 152, 102, 0.4)';
      case 'Medium': return 'rgba(225, 177, 44, 0.4)';
      case 'Low': return 'rgba(130, 196, 107, 0.4)';
    }
  }
}
