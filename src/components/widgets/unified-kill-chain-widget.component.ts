import { CommonModule } from '@angular/common';
import { HttpClient } from '@angular/common/http';
import { Component, OnInit, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { BASE_URL } from '../../constants';

export interface UKCPhase {
  id: string;
  name: string;
  order: number;
  cycle_id: string;
  cycle_name: string;
  color: string;
  is_track: boolean;
  description: string;
  total: number;
  yes: number;
  no: number;
  coverage_pct: number;
  risk_pct: number;
  controls?: Array<{
    operational_voice: string;
    status: 'GAP';
    domain: string;
    tech: string;
    skill: string;
    mandays: number;
  }>;
}

export interface UKCCycle {
  id: string;
  name: string;
  subtitle: string;
  cycle_code: string;
  color: string;
  bg_gradient: string;
  border_color: string;
  total: number;
  yes: number;
  no: number;
  coverage_pct: number;
  risk_pct: number;
  phase_ids: string[];
}

export interface UKCOverall {
  total: number;
  yes: number;
  no: number;
  coverage_pct: number;
  risk_pct: number;
}

@Component({
  selector: 'app-unified-kill-chain-widget',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <section class="ukc-widget-shell">
      <article class="ukc-main-card">
        <!-- HEADER -->
        <header class="ukc-header">
          <div class="ukc-header-left">
            <div class="ukc-badge-row">
              <span class="pulse-indicator"></span>
              <span class="ukc-sub-badge">Unified Framework &middot; 18-Phase Attack Progression</span>
            </div>
            <h1 class="widget-title">Unified Kill Chain</h1>
          </div>

          <div class="ukc-header-right">
            <!-- Domain Scope Selector -->
            <div class="scope-selector-wrap">
              <label class="scope-lbl">Domain Scope:</label>
              <select
                class="scope-select"
                [(ngModel)]="selectedDomain"
                (change)="onDomainChange()"
              >
                <option value="All Domains">All Domains (Enterprise)</option>
                <option *ngFor="let dom of availableDomains" [value]="dom">{{ dom }}</option>
              </select>
            </div>
          </div>
        </header>

        <!-- =============================================================== -->
        <!-- VISUAL DIAGRAM: 3 JOINED LOOPS & CONNECTED CHEVRON ARROW TRACK -->
        <!-- =============================================================== -->
        <div class="ukc-diagram-container">
          <div class="diagram-canvas-wrap">
            <svg
              viewBox="0 0 1280 360"
              class="ukc-svg-canvas"
              preserveAspectRatio="xMidYMid meet"
            >
              <defs>
                <filter id="glow-green" x="-20%" y="-20%" width="140%" height="140%">
                  <feGaussianBlur stdDeviation="4" result="blur" />
                  <feComposite in="SourceGraphic" in2="blur" operator="over" />
                </filter>
                <filter id="glow-amber" x="-20%" y="-20%" width="140%" height="140%">
                  <feGaussianBlur stdDeviation="4" result="blur" />
                  <feComposite in="SourceGraphic" in2="blur" operator="over" />
                </filter>
                <filter id="glow-red" x="-20%" y="-20%" width="140%" height="140%">
                  <feGaussianBlur stdDeviation="4" result="blur" />
                  <feComposite in="SourceGraphic" in2="blur" operator="over" />
                </filter>

                <!-- Curved text guide paths -->
                <path id="g-deliv" d="M 385.5 160.5 A 121.0 121.0 0 0 1 342.8 242.7" fill="none" />
                <path id="g-soceng" d="M 357.7 72.2 A 121.0 121.0 0 0 1 385.5 160.5" fill="none" />
                <path id="g-exploit" d="M 275.5 29.5 A 121.0 121.0 0 0 1 357.7 72.2" fill="none" />
                <path id="g-persist" d="M 179.4 64.4 A 121.0 121.0 0 0 1 275.5 29.5" fill="none" />
                <path id="g-defevas" d="M 144.0 150.0 A 121.0 121.0 0 0 1 179.4 64.4" fill="none" />
                <path id="g-c2" d="M 144.0 150.0 A 121.0 121.0 0 0 0 195.6 249.1" fill="none" />

                <path id="g-privesc" d="M 714.2 129.0 A 121.0 121.0 0 0 1 672.8 242.7" fill="none" />
                <path id="g-exec" d="M 626.3 33.1 A 121.0 121.0 0 0 1 714.2 129.0" fill="none" />
                <path id="g-cred" d="M 495.9 80.6 A 121.0 121.0 0 0 1 626.3 33.1" fill="none" />
                <path id="g-latmove" d="M 495.9 80.6 A 121.0 121.0 0 0 0 525.6 249.1" fill="none" />

                <path id="g-exfil" d="M 825.9 80.6 A 121.0 121.0 0 1 1 1002.8 242.7" fill="none" />
                <path id="g-impact" d="M 825.9 80.6 A 121.0 121.0 0 0 0 855.6 249.1" fill="none" />
              </defs>

              <!-- BACKDROP AMBIENT GLOWS -->
              <circle cx="265" cy="150" r="150" fill="#10b981" opacity="0.04" />
              <circle cx="595" cy="150" r="150" fill="#f59e0b" opacity="0.04" />
              <circle cx="925" cy="150" r="150" fill="#ef4444" opacity="0.04" />

              <!-- ========================================================= -->
              <!-- CYCLE 1: INITIAL FOOTHOLD (GREEN)                         -->
              <!-- ========================================================= -->
              <g class="cycle-group cycle-green">
                <!-- 1. Arc loop phases rendered first -->
                <!-- Phase 3: Delivery -->
                <path
                  d="M 333.5 228.3 L 356.0 229.7 L 355.9 253.8 A 138 138 0 0 0 402.2 164.9 L 386.0 147.1 L 368.4 161.2 A 104 104 0 0 1 333.5 228.3 Z"
                  [attr.fill]="getPhaseFill('delivery', '#22c55e')"
                  class="chevron-arc"
                  (click)="selectPhase('delivery', $event)"
                />
                <text class="curved-txt" (click)="selectPhase('delivery', $event)"><textPath href="#g-deliv" startOffset="50%">Delivery {{ getPhaseScore('delivery') }}</textPath></text>

                <!-- Phase 4: Social Engineering -->
                <path
                  d="M 368.8 156.9 L 385.7 142.0 L 402.7 159.1 A 138 138 0 0 0 372.5 63.5 L 348.5 62.4 L 346.1 84.8 A 104 104 0 0 1 368.8 156.9 Z"
                  [attr.fill]="getPhaseFill('social_engineering', '#16a34a')"
                  class="chevron-arc"
                  (click)="selectPhase('social_engineering', $event)"
                />
                <text class="curved-txt" (click)="selectPhase('social_engineering', $event)"><textPath href="#g-soceng" startOffset="50%">Social Eng. {{ getPhaseScore('social_engineering') }}</textPath></text>

                <!-- Phase 5: Exploitation -->
                <path
                  d="M 343.3 81.5 L 344.7 59.0 L 368.8 59.1 A 138 138 0 0 0 279.9 12.8 L 262.1 29.0 L 276.2 46.6 A 104 104 0 0 1 343.3 81.5 Z"
                  [attr.fill]="getPhaseFill('exploitation', '#15803d')"
                  class="chevron-arc"
                  (click)="selectPhase('exploitation', $event)"
                />
                <text class="curved-txt" (click)="selectPhase('exploitation', $event)"><textPath href="#g-exploit" startOffset="50%">Exploitation {{ getPhaseScore('exploitation') }}</textPath></text>

                <!-- Phase 6: Persistence -->
                <path
                  d="M 271.9 46.2 L 257.0 29.3 L 274.1 12.3 A 138 138 0 0 0 169.5 50.4 L 170.5 74.5 L 193.0 74.9 A 104 104 0 0 1 271.9 46.2 Z"
                  [attr.fill]="getPhaseFill('persistence', '#16a34a')"
                  class="chevron-arc"
                  (click)="selectPhase('persistence', $event)"
                />
                <text class="curved-txt" (click)="selectPhase('persistence', $event)"><textPath href="#g-persist" startOffset="50%">Persistence {{ getPhaseScore('persistence') }}</textPath></text>

                <!-- Phase 7: Defense Evasion -->
                <path
                  d="M 189.9 78.0 L 167.4 78.5 L 165.4 54.5 A 138 138 0 0 0 127.3 159.1 L 146.4 173.9 L 161.2 156.9 A 104 104 0 0 1 189.9 78.0 Z"
                  [attr.fill]="getPhaseFill('defense_evasion', '#22c55e')"
                  class="chevron-arc"
                  (click)="selectPhase('defense_evasion', $event)"
                />
                <text class="curved-txt" (click)="selectPhase('defense_evasion', $event)"><textPath href="#g-defevas" startOffset="50%">Def. Evasion {{ getPhaseScore('defense_evasion') }}</textPath></text>

                <!-- Phase 8: Command & Control (Rendered before Weaponization) -->
                <path
                  d="M 161.4 159.1 L 146.9 176.3 L 127.5 162.0 A 138 138 0 0 0 191.9 267.0 L 200.05 260 L 198.2 229.7 A 104 104 0 0 1 161.4 159.1 Z"
                  [attr.fill]="getPhaseFill('c2', '#15803d')"
                  class="chevron-arc"
                  (click)="selectPhase('c2', $event)"
                />
                <text class="curved-txt" (click)="selectPhase('c2', $event)"><textPath href="#g-c2" startOffset="50%">C2 {{ getPhaseScore('c2') }}</textPath></text>

                <!-- 2. Weaponization & Reconnaissance rendered ON TOP of C2 -->
                <!-- Phase 1: Reconnaissance -->
                <path
                  d="M 30 254 L 140 254 L 155 271.0 L 140 288 L 30 288 L 45 271.0 Z"
                  [attr.fill]="getPhaseFill('reconnaissance', '#10b981')"
                  class="chevron-poly"
                  (click)="selectPhase('reconnaissance', $event)"
                />
                <text x="88" y="266.0" class="phase-text" (click)="selectPhase('reconnaissance', $event)">Reconnaissance</text>
                <text x="88" y="278.0" class="phase-score text-green" (click)="selectPhase('reconnaissance', $event)">{{ getPhaseScore('reconnaissance') }}</text>

                <!-- Phase 2: Weaponization -->
                <path
                  d="M 145 254 L 265 254 A 104 104 0 0 0 331.8 229.7 L 354.3 231.6 L 353.7 255.7 A 138 138 0 0 1 265 288 L 145 288 L 160 271.0 Z"
                  [attr.fill]="getPhaseFill('weaponization', '#059669')"
                  class="chevron-poly"
                  (click)="selectPhase('weaponization', $event)"
                />
                <text x="210" y="266.0" class="phase-text" (click)="selectPhase('weaponization', $event)">Weaponization</text>
                <text x="210" y="278.0" class="phase-score text-green" (click)="selectPhase('weaponization', $event)">{{ getPhaseScore('weaponization') }}</text>

                <!-- 3. Center Circle 1 Badge (Bigger r=54, White %) -->
                <g class="center-badge" (click)="selectCycle('initial_foothold')">
                  <circle cx="265" cy="150" r="54" fill="#042f2e" stroke="#10b981" stroke-width="2" filter="url(#glow-green)" />
                  <text x="265" y="132" class="center-code text-green-glow" text-anchor="middle">{{ getCycle('initial_foothold')?.cycle_code || 'In' }}</text>
                  <text x="265" y="148" class="center-title" text-anchor="middle">{{ getCycle('initial_foothold')?.name || 'Initial Foothold' }}</text>
                  <text x="265" y="170" class="center-pct" text-anchor="middle">{{ getCycle('initial_foothold')?.coverage_pct }}%</text>
                </g>
              </g>

              <!-- ========================================================= -->
              <!-- CYCLE 2: NETWORK PROPAGATION (AMBER / ORANGE)             -->
              <!-- ========================================================= -->
              <g class="cycle-group cycle-amber">
                <!-- 1. Arc loop phases rendered first -->
                <!-- Phase 11: Privilege Escalation -->
                <path
                  d="M 663.5 228.3 L 686.0 229.7 L 685.9 253.8 A 138 138 0 0 0 731.4 128.9 L 711.1 115.9 L 697.8 134.1 A 104 104 0 0 1 663.5 228.3 Z"
                  [attr.fill]="getPhaseFill('privilege_escalation', '#f59e0b')"
                  class="chevron-arc"
                  (click)="selectPhase('privilege_escalation', $event)"
                />
                <text class="curved-txt" (click)="selectPhase('privilege_escalation', $event)"><textPath href="#g-privesc" startOffset="50%">Priv. Escalation {{ getPhaseScore('privilege_escalation') }}</textPath></text>

                <!-- Phase 12: Execution -->
                <path
                  d="M 697.0 129.8 L 709.6 111.1 L 730.4 123.2 A 138 138 0 0 0 633.5 17.5 L 613.1 30.4 L 624.0 50.1 A 104 104 0 0 1 697.0 129.8 Z"
                  [attr.fill]="getPhaseFill('execution', '#d97706')"
                  class="chevron-arc"
                  (click)="selectPhase('execution', $event)"
                />
                <text class="curved-txt" (click)="selectPhase('execution', $event)"><textPath href="#g-exec" startOffset="50%">Execution {{ getPhaseScore('execution') }}</textPath></text>

                <!-- Phase 13: Credential Access -->
                <path
                  d="M 619.8 49.0 L 608.1 29.7 L 627.9 16.0 A 138 138 0 0 0 483.6 68.5 L 488.8 92.0 L 511.1 88.6 A 104 104 0 0 1 619.8 49.0 Z"
                  [attr.fill]="getPhaseFill('credential_access', '#b45309')"
                  class="chevron-arc"
                  (click)="selectPhase('credential_access', $event)"
                />
                <text class="curved-txt" (click)="selectPhase('credential_access', $event)"><textPath href="#g-cred" startOffset="50%">Credential Access {{ getPhaseScore('credential_access') }}</textPath></text>

                <!-- Phase 14: Lateral Movement (Rendered before Discovery) -->
                <path
                  d="M 509.8 90.3 L 487.6 94.3 L 482.0 70.8 A 138 138 0 0 0 521.9 267.0 L 530.05 260 L 528.2 229.7 A 104 104 0 0 1 509.8 90.3 Z"
                  [attr.fill]="getPhaseFill('lateral_movement', '#d97706')"
                  class="chevron-arc"
                  (click)="selectPhase('lateral_movement', $event)"
                />
                <text class="curved-txt" (click)="selectPhase('lateral_movement', $event)"><textPath href="#g-latmove" startOffset="50%">Lateral Move {{ getPhaseScore('lateral_movement') }}</textPath></text>

                <!-- 2. Pivoting & Discovery rendered ON TOP of Lateral Movement -->
                <!-- Phase 9: Pivoting -->
                <path
                  d="M 330 254 L 475 254 L 490 271.0 L 475 288 L 320 288 L 330 254 Z"
                  [attr.fill]="getPhaseFill('pivoting', '#f59e0b')"
                  class="chevron-poly"
                  (click)="selectPhase('pivoting', $event)"
                />
                <text x="405" y="266.0" class="phase-text" (click)="selectPhase('pivoting', $event)">Pivoting</text>
                <text x="405" y="278.0" class="phase-score text-amber" (click)="selectPhase('pivoting', $event)">{{ getPhaseScore('pivoting') }}</text>

                <!-- Phase 10: Discovery -->
                <path
                  d="M 480 254 L 595 254 A 104 104 0 0 0 661.8 229.7 L 684.3 231.6 L 683.7 255.7 A 138 138 0 0 1 595 288 L 480 288 L 495 271.0 Z"
                  [attr.fill]="getPhaseFill('discovery', '#d97706')"
                  class="chevron-poly"
                  (click)="selectPhase('discovery', $event)"
                />
                <text x="540" y="266.0" class="phase-text" (click)="selectPhase('discovery', $event)">Discovery</text>
                <text x="540" y="278.0" class="phase-score text-amber" (click)="selectPhase('discovery', $event)">{{ getPhaseScore('discovery') }}</text>

                <!-- 3. Center Circle 2 Badge (Bigger r=54, White %) -->
                <g class="center-badge" (click)="selectCycle('network_propagation')">
                  <circle cx="595" cy="150" r="54" fill="#451a03" stroke="#f59e0b" stroke-width="2" filter="url(#glow-amber)" />
                  <text x="595" y="132" class="center-code text-amber-glow" text-anchor="middle">{{ getCycle('network_propagation')?.cycle_code || 'Through' }}</text>
                  <text x="595" y="148" class="center-title" text-anchor="middle">{{ getCycle('network_propagation')?.name || 'Network Propagation' }}</text>
                  <text x="595" y="170" class="center-pct" text-anchor="middle">{{ getCycle('network_propagation')?.coverage_pct }}%</text>
                </g>
              </g>

              <!-- ========================================================= -->
              <!-- CYCLE 3: ACTION ON OBJECTIVES (RED / CRIMSON)             -->
              <!-- ========================================================= -->
              <g class="cycle-group cycle-red">
                <!-- 1. Arc loop phases rendered first -->
                <!-- Phase 17: Exfiltration -->
                <path
                  d="M 993.5 228.3 L 1016.0 229.7 L 1015.9 253.8 A 138 138 0 1 0 813.6 68.5 L 818.8 92.0 L 841.1 88.6 A 104 104 0 1 1 993.5 228.3 Z"
                  [attr.fill]="getPhaseFill('exfiltration', '#ef4444')"
                  class="chevron-arc"
                  (click)="selectPhase('exfiltration', $event)"
                />
                <text class="curved-txt" (click)="selectPhase('exfiltration', $event)"><textPath href="#g-exfil" startOffset="50%">Exfiltration {{ getPhaseScore('exfiltration') }}</textPath></text>

                <!-- Phase 18: Impact (Rendered before Collection) -->
                <path
                  d="M 839.8 90.3 L 817.6 94.3 L 812.0 70.8 A 138 138 0 0 0 851.9 267.0 L 860.05 260 L 858.2 229.7 A 104 104 0 0 1 839.8 90.3 Z"
                  [attr.fill]="getPhaseFill('impact', '#b91c1c')"
                  class="chevron-arc"
                  (click)="selectPhase('impact', $event)"
                />
                <text class="curved-txt" (click)="selectPhase('impact', $event)"><textPath href="#g-impact" startOffset="50%">Impact {{ getPhaseScore('impact') }}</textPath></text>

                <!-- 2. Access & Collection rendered ON TOP of Impact -->
                <!-- Phase 15: Access -->
                <path
                  d="M 660 254 L 805 254 L 820 271.0 L 805 288 L 650 288 L 660 254 Z"
                  [attr.fill]="getPhaseFill('access', '#ef4444')"
                  class="chevron-poly"
                  (click)="selectPhase('access', $event)"
                />
                <text x="735" y="266.0" class="phase-text" (click)="selectPhase('access', $event)">Access</text>
                <text x="735" y="278.0" class="phase-score text-red" (click)="selectPhase('access', $event)">{{ getPhaseScore('access') }}</text>

                <!-- Phase 16: Collection -->
                <path
                  d="M 810 254 L 925 254 A 104 104 0 0 0 991.8 229.7 L 1014.3 231.6 L 1013.7 255.7 A 138 138 0 0 1 925 288 L 810 288 L 825 271.0 Z"
                  [attr.fill]="getPhaseFill('collection', '#dc2626')"
                  class="chevron-poly"
                  (click)="selectPhase('collection', $event)"
                />
                <text x="870" y="266.0" class="phase-text" (click)="selectPhase('collection', $event)">Collection</text>
                <text x="870" y="278.0" class="phase-score text-red" (click)="selectPhase('collection', $event)">{{ getPhaseScore('collection') }}</text>

                <!-- Terminal Objectives Arrow -->
                <path
                  d="M 990 254 L 1215 254 L 1240 271.0 L 1215 288 L 980 288 L 990 254 Z"
                  [attr.fill]="getPhaseFill('objectives', '#7f1d1d')"
                  class="chevron-poly"
                  (click)="selectPhase('objectives', $event)"
                />
                <text x="1100" y="266.0" class="phase-text" (click)="selectPhase('objectives', $event)">Objectives</text>
                <text x="1100" y="278.0" class="phase-score text-red" (click)="selectPhase('objectives', $event)">{{ getPhaseScore('objectives') }}</text>

                <!-- 3. Center Circle 3 Badge (Bigger r=54, White %) -->
                <g class="center-badge" (click)="selectCycle('action_on_objectives')">
                  <circle cx="925" cy="150" r="54" fill="#450a0a" stroke="#ef4444" stroke-width="2" filter="url(#glow-red)" />
                  <text x="925" y="132" class="center-code text-red-glow" text-anchor="middle">{{ getCycle('action_on_objectives')?.cycle_code || 'Out' }}</text>
                  <text x="925" y="148" class="center-title" text-anchor="middle">{{ getCycle('action_on_objectives')?.name || 'Action on Objectives' }}</text>
                  <text x="925" y="170" class="center-pct" text-anchor="middle">{{ getCycle('action_on_objectives')?.coverage_pct }}%</text>
                </g>
              </g>
          </svg>
          </div>

          <!-- Interactive Legend & Status Hint -->
          <div class="diagram-footer-hint">
            <span class="dfh-item"><span class="dfh-dot dot-green"></span> In: Initial Foothold (Phases 1-8)</span>
            <span class="dfh-item"><span class="dfh-dot dot-amber"></span> Through: Network Propagation (Phases 9-14)</span>
            <span class="dfh-item"><span class="dfh-dot dot-red"></span> Out: Action on Objectives (Phases 15-18)</span>
            <span class="dfh-note">Click any phase or cycle to view details</span>
          </div>
        </div>

        <!-- POPUP MODAL FOR SELECTED PHASE / DRILLDOWN -->
        <div class="ukc-modal-overlay" *ngIf="selectedPhase" (click)="clearSelection()">
          <div class="ukc-modal-card" (click)="$event.stopPropagation()">
            <div class="ukc-modal-header">
              <div>
                <span class="ukc-modal-tag" [style.color]="selectedPhase.color">{{ selectedPhase.cycle_name }} &middot; Phase {{ selectedPhase.order }}</span>
                <h3 class="ukc-modal-title">{{ selectedPhase.name }}</h3>
                <p class="ukc-modal-desc">{{ selectedPhase.description }}</p>
              </div>
              <button type="button" class="ukc-modal-close" (click)="clearSelection()">&times;</button>
            </div>

            <div class="ukc-modal-stats">
              <div class="stat-pill">
                <span class="lbl">Score</span>
                <span class="val" [style.color]="selectedPhase.color">{{ selectedPhase.coverage_pct }}%</span>
              </div>
              <div class="stat-pill">
                <span class="lbl">Passed</span>
                <span class="val text-green">{{ selectedPhase.yes }}</span>
              </div>
              <div class="stat-pill">
                <span class="lbl">Open Gaps</span>
                <span class="val text-red">{{ selectedPhase.no }}</span>
              </div>
              <div class="stat-pill">
                <span class="lbl">Total</span>
                <span class="val">{{ selectedPhase.total }}</span>
              </div>
            </div>

            <!-- Actionable Open Gaps List in Modal (Only Gaps, No Passed, No Control ID, Operational Voice) -->
            <div class="ukc-modal-body" *ngIf="selectedPhase.controls?.length">
              <div class="mch-bar">
                <span class="mch-title">Actionable Open Gaps ({{ selectedPhase.controls?.length || 0 }})</span>
                <span class="mch-sub">Remediation actions in operational voice</span>
              </div>
              <div
                *ngFor="let ctrl of selectedPhase.controls"
                class="modal-ctrl-row ctrl-gap"
              >
                <div class="mcr-top">
                  <span class="mcr-meta-tag">{{ ctrl.domain }} &middot; {{ ctrl.tech }}</span>
                </div>
                <div class="mcr-op-voice">{{ ctrl.operational_voice }}</div>
                <div class="mcr-meta">
                  <span class="mcr-pill">{{ ctrl.skill }} Resource</span>
                  <span class="mcr-pill">{{ ctrl.mandays }} man-days effort</span>
                </div>
              </div>
            </div>

            <!-- Empty state when zero gaps exist -->
            <div class="ukc-modal-empty" *ngIf="!selectedPhase.controls?.length">
              <div class="empty-badge">✓ 0 GAPS</div>
              <p class="empty-title">All Controls Passed</p>
              <p class="empty-sub">No open security gaps detected for this phase in the selected scope.</p>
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

    .ukc-widget-shell {
      padding: 0;
      background: transparent;
    }

    .ukc-main-card {
      background: #050505;
      border: 1px solid rgba(255, 255, 255, 0.08);
      border-radius: 24px;
      box-shadow: inset 0 0 0 1px rgba(255, 255, 255, 0.04), 0 20px 48px rgba(0, 0, 0, 0.4);
      padding: 24px 28px 20px;
    }

    /* HEADER */
    .ukc-header {
      display: flex;
      justify-content: space-between;
      align-items: flex-start;
      gap: 20px;
      margin-bottom: 18px;
      flex-wrap: wrap;
    }

    .ukc-header-left {
      flex: 1;
      min-width: 280px;
    }

    .ukc-badge-row {
      display: inline-flex;
      align-items: center;
      gap: 8px;
      background: rgba(56, 189, 248, 0.08);
      border: 1px solid rgba(56, 189, 248, 0.2);
      border-radius: 999px;
      padding: 4px 12px;
      margin-bottom: 8px;
    }

    .pulse-indicator {
      width: 7px;
      height: 7px;
      border-radius: 50%;
      background: #38bdf8;
      box-shadow: 0 0 8px #38bdf8;
      animation: pulse 2s infinite ease-in-out;
    }

    @keyframes pulse {
      0%, 100% { opacity: 1; transform: scale(1); }
      50% { opacity: 0.4; transform: scale(0.85); }
    }

    .ukc-sub-badge {
      font-size: 11px;
      font-weight: 800;
      color: #7dd3fc;
      text-transform: uppercase;
      letter-spacing: 0.06em;
    }

    .widget-title {
      margin: 0;
      font-size: 24px;
      font-weight: 900;
      color: #ffffff;
      letter-spacing: -0.02em;
    }

    .scope-selector-wrap {
      display: flex;
      align-items: center;
      gap: 10px;
      background: #08111d;
      border: 1px solid rgba(255, 255, 255, 0.12);
      border-radius: 12px;
      padding: 6px 12px;
    }

    .scope-lbl {
      font-size: 12px;
      font-weight: 700;
      color: #94a3b8;
    }

    .scope-select {
      background: transparent;
      border: none;
      color: #38bdf8;
      font-weight: 800;
      font-size: 13px;
      outline: none;
      cursor: pointer;
    }

    .scope-select option {
      background: #0b1320;
      color: #f1f5f9;
    }

    /* DIAGRAM CONTAINER */
    .ukc-diagram-container {
      background: #02060d;
      border: 1px solid rgba(255, 255, 255, 0.06);
      border-radius: 20px;
      padding: 16px 20px 14px;
      position: relative;
    }

    .diagram-canvas-wrap {
      width: 100%;
      overflow-x: auto;
    }

    .ukc-svg-canvas {
      width: 100%;
      height: auto;
      min-width: 950px;
      display: block;
    }

    /* SVG STYLES */
    .phase-text {
      font-size: 10.5px;
      font-weight: 800;
      fill: #ffffff;
      text-anchor: middle;
      dominant-baseline: middle;
      cursor: pointer;
      text-shadow: 0 1px 3px rgba(0, 0, 0, 0.95);
      pointer-events: all;
      user-select: none;
    }

    .phase-score {
      font-size: 9.5px;
      font-weight: 700;
      text-anchor: middle;
      dominant-baseline: middle;
      cursor: pointer;
      text-shadow: 0 1px 3px rgba(0, 0, 0, 0.95);
      pointer-events: all;
      user-select: none;
    }

    .center-badge {
      cursor: pointer;
      transition: transform 0.2s cubic-bezier(0.4, 0, 0.2, 1);
      transform-origin: center;
    }

    .center-badge:hover {
      transform: scale(1.05);
    }

    .center-pct {
      font-size: 16px;
      font-weight: 900;
      fill: #ffffff;
      text-shadow: 0 1px 4px rgba(0, 0, 0, 0.9);
      user-select: none;
    }

    
    .curved-txt {
      font-size: 10px;
      font-weight: 800;
      fill: #ffffff;
      dominant-baseline: central;
      text-anchor: middle;
      pointer-events: none;
      text-shadow: 0 1px 3px rgba(0, 0, 0, 0.95);
      user-select: none;
    }

    .chevron-arc {
      cursor: pointer;
      transition: filter 0.18s ease, transform 0.18s ease, opacity 0.18s ease;
      stroke: #02060d;
      stroke-width: 2.5;
    }

    .chevron-arc:hover {
      filter: brightness(1.25);
      stroke: #ffffff;
      stroke-width: 3;
    }

    .chevron-poly {
      cursor: pointer;
      transition: filter 0.18s ease, transform 0.18s ease;
      stroke: #02060d;
      stroke-width: 2;
    }

    .chevron-poly:hover {
      filter: brightness(1.25);
      stroke: #ffffff;
      stroke-width: 2.5;
    }

    .arc-label-group {
      cursor: pointer;
    }

    .arc-label {
      font-size: 11px;
      font-weight: 800;
      fill: #e2e8f0;
      text-shadow: 0 1px 4px rgba(0, 0, 0, 0.9);
      pointer-events: none;
    }

    .arc-score {
      font-size: 10.5px;
      font-weight: 900;
      fill: #ffffff;
      text-shadow: 0 1px 4px rgba(0, 0, 0, 0.9);
      pointer-events: none;
    }

    .ring-label {
      font-size: 10px;
      font-weight: 800;
      fill: #ffffff;
      text-shadow: 0 1px 3px rgba(0, 0, 0, 0.95);
      pointer-events: none;
      letter-spacing: -0.01em;
    }

    .ring-score {
      font-size: 11px;
      font-weight: 900;
      text-shadow: 0 1px 3px rgba(0, 0, 0, 0.95);
      pointer-events: none;
    }

    .center-code {
      font-size: 11px;
      font-weight: 900;
      text-transform: uppercase;
      letter-spacing: 0.08em;
      pointer-events: none;
    }

    .center-title {
      font-size: 11px;
      font-weight: 800;
      fill: #ffffff;
      letter-spacing: -0.01em;
      pointer-events: none;
    }

    .center-sub {
      font-size: 9.5px;
      font-weight: 700;
      fill: #94a3b8;
      text-transform: uppercase;
      letter-spacing: 0.04em;
    }

    .center-stat {
      font-size: 16px;
      font-weight: 900;
      fill: #ffffff;
      text-shadow: 0 1px 4px rgba(0, 0, 0, 0.85);
    }

    .text-green-glow { fill: #4ade80; }
    .text-amber-glow { fill: #fbbf24; }
    .text-red-glow   { fill: #f87171; }

    .track-label {
      font-size: 10.5px;
      font-weight: 800;
      fill: #ffffff;
      text-shadow: 0 1px 3px rgba(0, 0, 0, 0.9);
      pointer-events: none;
    }

    .track-score {
      font-size: 10px;
      font-weight: 900;
      fill: #ffffff;
      opacity: 0.92;
      text-shadow: 0 1px 3px rgba(0, 0, 0, 0.9);
      pointer-events: none;
    }

    .diagram-footer-hint {
      display: flex;
      justify-content: space-between;
      align-items: center;
      padding-top: 12px;
      border-top: 1px solid rgba(255, 255, 255, 0.06);
      margin-top: 10px;
      flex-wrap: wrap;
      gap: 12px;
      font-size: 12px;
    }

    .dfh-item {
      display: flex;
      align-items: center;
      gap: 7px;
      color: #cbd5e1;
      font-weight: 700;
    }

    .dfh-dot {
      width: 9px;
      height: 9px;
      border-radius: 50%;
    }

    .dot-green { background: #10b981; box-shadow: 0 0 6px #10b981; }
    .dot-amber { background: #f59e0b; box-shadow: 0 0 6px #f59e0b; }
    .dot-red   { background: #ef4444; box-shadow: 0 0 6px #ef4444; }

    .dfh-note {
      color: #64748b;
      font-style: italic;
    }

    /* MODAL POPUP */
    .ukc-modal-overlay {
      position: fixed;
      inset: 0;
      background: rgba(0, 0, 0, 0.75);
      backdrop-filter: blur(5px);
      z-index: 999;
      display: flex;
      align-items: center;
      justify-content: center;
      padding: 20px;
    }

    .ukc-modal-card {
      background: #08111d;
      border: 1px solid rgba(56, 189, 248, 0.3);
      border-radius: 20px;
      max-width: 680px;
      width: 100%;
      max-height: 85vh;
      overflow-y: auto;
      padding: 24px;
      box-shadow: 0 24px 60px rgba(0, 0, 0, 0.7);
    }

    .ukc-modal-header {
      display: flex;
      justify-content: space-between;
      align-items: flex-start;
      margin-bottom: 16px;
    }

    .ukc-modal-tag {
      font-size: 11px;
      font-weight: 800;
      text-transform: uppercase;
      letter-spacing: 0.06em;
    }

    .ukc-modal-title {
      margin: 4px 0 2px;
      font-size: 20px;
      font-weight: 800;
      color: #ffffff;
    }

    .ukc-modal-desc {
      margin: 0;
      font-size: 12.5px;
      color: #94a3b8;
    }

    .ukc-modal-close {
      background: rgba(255, 255, 255, 0.08);
      border: none;
      color: #94a3b8;
      font-size: 22px;
      width: 32px;
      height: 32px;
      border-radius: 8px;
      cursor: pointer;
      display: flex;
      align-items: center;
      justify-content: center;
      transition: all 0.15s ease;
    }

    .ukc-modal-close:hover {
      background: #ef4444;
      color: #ffffff;
    }

    .ukc-modal-stats {
      display: flex;
      gap: 10px;
      margin-bottom: 18px;
      flex-wrap: wrap;
    }

    .stat-pill {
      flex: 1;
      min-width: 90px;
      background: rgba(255, 255, 255, 0.03);
      border: 1px solid rgba(255, 255, 255, 0.08);
      border-radius: 10px;
      padding: 8px 12px;
      display: flex;
      flex-direction: column;
      gap: 2px;
    }

    .stat-pill .lbl {
      font-size: 10px;
      font-weight: 700;
      color: #64748b;
      text-transform: uppercase;
    }

    .stat-pill .val {
      font-size: 18px;
      font-weight: 900;
      color: #ffffff;
    }

    .ukc-modal-body {
      display: flex;
      flex-direction: column;
      gap: 10px;
    }

    .mch-bar {
      display: flex;
      justify-content: space-between;
      align-items: center;
      padding-bottom: 8px;
      margin-bottom: 4px;
      border-bottom: 1px solid rgba(255, 255, 255, 0.08);
    }

    .mch-title {
      font-size: 12px;
      font-weight: 800;
      color: #f87171;
      text-transform: uppercase;
      letter-spacing: 0.04em;
    }

    .mch-sub {
      font-size: 11px;
      color: #64748b;
      font-weight: 600;
    }

    .modal-ctrl-row {
      background: #040912;
      border: 1px solid rgba(255, 255, 255, 0.06);
      border-left: 3.5px solid #ef4444;
      border-radius: 10px;
      padding: 12px 14px;
      display: flex;
      flex-direction: column;
      gap: 8px;
      transition: background 0.15s ease, border-color 0.15s ease;
    }

    .modal-ctrl-row:hover {
      background: rgba(255, 255, 255, 0.02);
      border-color: rgba(239, 68, 68, 0.4);
    }

    .mcr-top {
      display: flex;
      justify-content: space-between;
      align-items: center;
    }

    .mcr-badge {
      font-size: 9.5px;
      font-weight: 800;
      padding: 3px 7px;
      border-radius: 4px;
      text-transform: uppercase;
      letter-spacing: 0.03em;
    }

    .badge-gap {
      color: #f87171;
      background: rgba(239, 68, 68, 0.15);
      border: 1px solid rgba(239, 68, 68, 0.3);
    }

    .mcr-meta-tag {
      font-size: 11px;
      font-weight: 700;
      color: #94a3b8;
    }

    .mcr-op-voice {
      font-size: 12.5px;
      color: #f1f5f9;
      line-height: 1.45;
      font-weight: 500;
    }

    .mcr-meta {
      display: flex;
      gap: 8px;
      align-items: center;
    }

    .mcr-pill {
      font-size: 10.5px;
      color: #cbd5e1;
      background: rgba(255, 255, 255, 0.05);
      border: 1px solid rgba(255, 255, 255, 0.08);
      border-radius: 6px;
      padding: 2px 8px;
      font-weight: 600;
    }

    .ukc-modal-empty {
      padding: 28px 16px;
      text-align: center;
      background: rgba(16, 185, 129, 0.04);
      border: 1px dashed rgba(16, 185, 129, 0.3);
      border-radius: 12px;
      margin-top: 6px;
    }

    .empty-badge {
      display: inline-block;
      font-size: 11px;
      font-weight: 800;
      color: #34d399;
      background: rgba(16, 185, 129, 0.15);
      padding: 3px 10px;
      border-radius: 999px;
      margin-bottom: 6px;
    }

    .empty-title {
      margin: 0;
      font-size: 14px;
      font-weight: 800;
      color: #ffffff;
    }

    .empty-sub {
      margin: 4px 0 0;
      font-size: 12px;
      color: #94a3b8;
    }

    /* UTILITIES */
    .text-green { color: #34d399 !important; }
    .text-amber { color: #fbbf24 !important; }
    .text-red   { color: #f87171 !important; }
  `]
})
export class UnifiedKillChainWidgetComponent implements OnInit {
  private http = inject(HttpClient);

  protected selectedDomain: string = 'All Domains';
  protected availableDomains: string[] = [];

  protected overall: UKCOverall = {
    total: 2794,
    yes: 1625,
    no: 1169,
    coverage_pct: 58.2,
    risk_pct: 41.8
  };

  protected cycles: UKCCycle[] = [];
  protected phases: UKCPhase[] = [];

  protected selectedCycleId: string | null = null;
  protected selectedPhaseId: string | null = null;

  ngOnInit(): void {
    this.fetchData();
  }

  protected fetchData(): void {
    let url = `${BASE_URL}/executive-dashboard/unified-kill-chain`;
    if (this.selectedDomain && this.selectedDomain !== 'All Domains') {
      url += `?domain=${encodeURIComponent(this.selectedDomain)}`;
    }

    this.http.get<any>(url).subscribe({
      next: (res) => {
        if (res && res.overall) {
          this.overall = res.overall;
          this.cycles = res.cycles || [];
          this.phases = res.phases || [];
          if (res.filters && res.filters.available_domains) {
            this.availableDomains = res.filters.available_domains;
          }
        }
      },
      error: (err) => {
        console.error('Failed to load Unified Kill Chain data:', err);
      }
    });
  }

  protected onDomainChange(): void {
    this.clearSelection();
    this.fetchData();
  }

  protected getCycle(id: string): UKCCycle | undefined {
    return this.cycles.find(c => c.id === id);
  }

  protected getPhase(id: string): UKCPhase | undefined {
    return this.phases.find(p => p.id === id);
  }

  protected getPhaseScore(phaseId: string): string {
    const p = this.getPhase(phaseId);
    if (!p || p.total === 0) return '0%';
    return `${p.coverage_pct}%`;
  }

  protected get selectedPhase(): UKCPhase | null {
    if (!this.selectedPhaseId) return null;
    return this.phases.find(p => p.id === this.selectedPhaseId) ?? null;
  }

  protected selectPhase(phaseId: string, event?: Event): void {
    if (event) event.stopPropagation();
    if (this.selectedPhaseId === phaseId) {
      this.selectedPhaseId = null;
    } else {
      this.selectedPhaseId = phaseId;
      const phase = this.getPhase(phaseId);
      if (phase) {
        this.selectedCycleId = phase.cycle_id;
      }
    }
  }

  protected selectCycle(cycleId: string): void {
    if (this.selectedCycleId === cycleId && !this.selectedPhaseId) {
      this.selectedCycleId = null;
    } else {
      this.selectedCycleId = cycleId;
      this.selectedPhaseId = null;
    }
  }

  protected clearSelection(): void {
    this.selectedCycleId = null;
    this.selectedPhaseId = null;
  }

  protected getPhaseFill(phaseId: string, defaultColor: string): string {
    if (this.selectedPhaseId) {
      return this.selectedPhaseId === phaseId ? defaultColor : 'rgba(255, 255, 255, 0.15)';
    }
    if (this.selectedCycleId) {
      const p = this.getPhase(phaseId);
      return p?.cycle_id === this.selectedCycleId ? defaultColor : 'rgba(255, 255, 255, 0.15)';
    }
    return defaultColor;
  }
}
