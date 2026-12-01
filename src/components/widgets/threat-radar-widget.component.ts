import { CommonModule } from '@angular/common';
import { HttpClient } from '@angular/common/http';
import { Component, HostListener, OnInit, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { DomSanitizer, SafeHtml } from '@angular/platform-browser';
import * as XLSX from 'xlsx';
import { BASE_URL } from '../../constants';
import {
  DEFAULT_HITLIST_DATA,
  HitListItem,
  HitListPayload,
  BlockSourceItem,
  ActorCountry
} from './hitlist-data';
import { CyqScopeDropdownComponent } from './cyq-scope-dropdown.component';

export interface ThreatChip {
  n: string;
  label: string;
  src: 'audit' | 'cmdb' | 'kev' | 'closure';
}

export interface RelatedThreat {
  t: string;
  m: string;
}

export interface RemediationPlan {
  patch: [string, string, string]; // [description, ctaText, styleClass]
  virtual: [string, string, string];
  block: [string, string, number | string];
}

export interface ThreatItem {
  id: string;
  tech: string;
  tech_label?: string;
  domain?: string;
  cve_id: string;
  r: number;
  ang: number;
  color: string;
  pulse: boolean;
  sev: string;
  verdict: 'ACT' | 'ATTEND' | 'WATCH' | 'MONITOR' | 'TRACK';
  category: string;
  match: string;
  title: string;
  source: string;
  happening: string;
  exposure: string;
  cta: string;
  score?: number;
  cvss?: number | string;
  epss?: number | string;
  desc?: string;
  how_exploited?: string;
  how_its_happening?: string;
  campaign?: string;
  campaigns?: string[];
  actors?: string[];
  threat_actors?: string[];
  malware?: string[];
  malware_families?: string[];
  exploit_type?: string;
  exploit_class?: string;
  vulncheck_exploit_type?: string;
  in_kev?: boolean;
  cisa_kev?: boolean;
  attack?: [string, string, string][]; // [Tactic, TechniqueID, TechniqueName]
  match_level?: 'Confirmed' | 'Probable' | 'Possible';
  match_evidence?: [string, string][]; // [EvidenceText, State: 'r' | 'w' | 'g' | 'on' | 'off']
  exposure_level?: 'Exposed' | 'Partial' | 'Contained';
  exposure_evidence?: [string, string][]; // [EvidenceText, State: 'r' | 'w' | 'g' | 'on' | 'off']
  remediation?: RemediationPlan;
  related: RelatedThreat[];
  matched: ThreatChip[];
  recommendation: string[];
  open_gaps_count?: number;
  critical_gaps_count?: number;
  devices_count?: number;
  device_label?: string;
  tenable_telemetry?: ThreatTelemetry;
}

export interface ThreatTelemetry {
  cve_id?: string;
  instances_count?: number;
  total_hosts_count?: number;
  affected_hosts?: string[];
  sample_ips?: string[];
  open_ports?: string[];
  max_vpr_score?: number | string;
  scanner_source?: string;
}

export interface IntelFeed {
  name: string;
  url: string;
  type?: string;
}

export interface ThreatRadarResponse {
  tech: string;
  available_techs: string[];
  domains_summary?: Record<string, string[]>;
  total_devices?: number;
  total_open_gaps: number;
  total_critical_gaps: number;
  threats_count: number;
  threats: ThreatItem[];
  funnel_steps?: { num: string; label: string; count: number; desc: string }[];
  intelligence_feeds?: IntelFeed[];
  metadata?: {
    funnel_summary?: {
      global_cve_pool?: number;
      customer_total_controls?: number;
      customer_open_audit_gaps?: number;
      customer_critical_gaps?: number;
      customer_monitored_devices?: number;
      kev_or_ssvc_active_pool?: number;
      epss_and_cvss_filtered_pool?: number;
      global_criticality_total?: number;
      step6_vulnerability_assessment?: {
        total_prioritized_cves_count?: number;
        total_scanned_cves?: number;
      };
    };
    thresholds?: {
      epss_threshold?: number;
      cvss_threshold?: number;
    };
  };
}

export interface DomainItem {
  name: string;
  icon: string;
  techKeys: string[];
}

export interface TechItem {
  key: string;
  label: string;
  domain: string;
  icon: string;
}

export interface FunnelStep {
  title: string;
  count: number;
  percentKept: string;
  color: string;
  poly: string;
  tag: string;
}

@Component({
  selector: 'app-threat-radar-widget',
  standalone: true,
  imports: [CommonModule, FormsModule, CyqScopeDropdownComponent],
  template: `
    <div class="threat-radar-container">
      <!-- TOP BAR -->
      <div class="tr-top-bar">
        <div class="tr-title-group">
          <div class="tr-badge-live">
            <span class="live-indicator"></span>
            LIVE THREAT RADAR
          </div>
          <h2 class="tr-main-title">Threat Exposure & Live Gap Match</h2>
        </div>

        <div class="tr-top-right-group">
          <app-cyq-scope-dropdown
            [domain]="selectedDomain"
            [tech]="selectedTech"
            (scopeChanged)="onScopeChanged($event)"
          ></app-cyq-scope-dropdown>
          <div class="tr-top-metrics">
            <div class="top-metric-chip">
              <span class="metric-val text-red">{{ displayedRadarThreats.length }}</span>
              <span class="metric-lbl">Active Targets</span>
            </div>
            <div class="top-metric-chip">
              <span class="metric-val text-cyan">{{ domainList.length }}</span>
              <span class="metric-lbl">Defense Domains</span>
            </div>
            <div class="top-metric-chip">
              <span class="metric-val text-amber">{{ totalCriticalGaps }}</span>
              <span class="metric-lbl">Critical Audit Gaps</span>
            </div>
          </div>
        </div>
      </div>

      <!-- TOP VIEW SWITCHER TOGGLE (Threat Board / Hit List) -->
      <div class="tr-view-toggle-bar" role="tablist">
        <div class="tr-toggle-pill-track">
          <button
            type="button"
            role="tab"
            class="tr-toggle-btn"
            [class.active]="activeMainView === 'board'"
            [attr.aria-selected]="activeMainView === 'board'"
            (click)="setMainView('board')"
          >
            <svg class="toggle-btn-icon" viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
              <circle cx="12" cy="12" r="9"></circle>
              <path d="M12 3v18"></path>
              <path d="M3 12h18"></path>
              <circle cx="12" cy="12" r="4"></circle>
            </svg>
            <span>Threat Board</span>
          </button>
          <button
            type="button"
            role="tab"
            class="tr-toggle-btn"
            [class.active]="activeMainView === 'hitlist'"
            [attr.aria-selected]="activeMainView === 'hitlist'"
            (click)="setMainView('hitlist')"
          >
            <svg class="toggle-btn-icon" viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
              <line x1="8" y1="6" x2="21" y2="6"></line>
              <line x1="8" y1="12" x2="21" y2="12"></line>
              <line x1="8" y1="18" x2="21" y2="18"></line>
              <line x1="3" y1="6" x2="3.01" y2="6"></line>
              <line x1="3" y1="12" x2="3.01" y2="12"></line>
              <line x1="3" y1="18" x2="3.01" y2="18"></line>
            </svg>
            <span>Hit List</span>
            <span class="toggle-btn-badge">{{ hitlistData.items.length || 7 }}</span>
          </button>
        </div>
      </div>

      <!-- 1. THREAT BOARD VIEW (Funnel + Matrix + Radar + Queue + Selected Detail) -->
      <div *ngIf="activeMainView === 'board'" class="tr-view-board-content">

      <!-- ROW 1: TOP DUO ROW (FILTRATION FUNNEL LEFT + CATEGORIZATION MATCH x EXPOSURE RIGHT) -->
      <div class="tr-top-duo-row">
        
        <!-- 1. FILTRATION FUNNEL SECTION (LEFT-ALIGNED) -->
        <div class="funnel-container-card">
          <div class="funnel-card-header">
            <div class="funnel-header-left">
              <span class="funnel-step-badge">1</span>
              <div class="funnel-title-group">
                <h3 class="funnel-title">Filtration Funnel</h3>
                <span class="funnel-subtitle">Counts only — how the global threat universe narrows to your actionable estate list</span>
              </div>
            </div>
            
          </div>

          <div class="funnel-flow-wrapper">
            <div
              *ngFor="let step of funnelSteps; let idx = index"
              class="funnel-step-item"
              [ngClass]="'f-step-' + (idx + 1)"
            >
              <!-- Step Label -->
              <div class="f-info-col">
                <div class="f-step-num">STAGE 0{{ idx + 1 }} · {{ step.tag }}</div>
                <div class="f-step-title">{{ step.title }}</div>
              </div>

              <!-- Funnel Trapezoid Geometry Bar (Centered) -->
              <div class="f-shape-col">
                <div
                  class="f-shape-poly"
                  [style.background]="step.color"
                  [style.clip-path]="step.poly"
                  [style.-webkit-clip-path]="step.poly"
                ></div>
                <div class="f-shape-count">{{ step.count | number }}</div>
              </div>

              <!-- Step Percent / Ratio Badge -->
              <div class="f-badge-col">
                <span class="f-percent-badge" [class.f-baseline]="idx === 0">
                  {{ step.percentKept }}
                </span>
              </div>
            </div>
          </div>
        </div>

        <!-- 2. CATEGORIZATION — MATCH × EXPOSURE SECTION (PLACED NEXT TO FUNNEL ON RIGHT) -->
        <div class="matrix-container-card">
          <div class="matrix-card-header">
            <div class="matrix-header-left">
              <span class="matrix-badge">2</span>
              <div class="matrix-title-group">
                <h3 class="matrix-title">Categorization — Match × Exposure</h3>
                <span class="matrix-subtitle">Verdict & count per cell · Estate breakdown</span>
              </div>
            </div>
          </div>

          <!-- HIGH-TECH SVG MATRIX VIZ -->
          <div class="matrix-svg-wrapper">
            <svg viewBox="0 0 540 285" class="matrix-svg">
              <!-- MATRIX REGIONS BACKGROUNDS -->
              <!-- WATCH REGION: Contained Col (c0 to c1, r0 to r3) -->
              <path
                d="M 100 20 L 233 20 L 233 185 L 100 185 Z"
                fill="rgba(0, 229, 255, 0.22)"
                stroke="#040810"
                stroke-width="2.5"
                stroke-linejoin="round"
              />
              <path d="M 100 20 L 233 20 L 233 185 L 100 185 Z" fill="none" stroke="rgba(0, 229, 255, 0.45)" stroke-width="1" />
              <text x="166" y="94" fill="#00e5ff" font-family="'Manrope', sans-serif" font-weight="800" font-size="13" text-anchor="middle" class="mx-reg-lbl">WATCH</text>
              <text x="166" y="122" fill="#ffffff" font-family="'Manrope', sans-serif" font-weight="800" font-size="24" text-anchor="middle" class="mx-reg-count">{{ getMatrixZoneCount('WATCH') }}</text>

              <!-- ATTEND REGION: ConfirmedxPartial, ProbablexPartial, ProbablexExposed -->
              <path
                d="M 233 20 L 366 20 L 366 75 L 500 75 L 500 130 L 233 130 Z"
                fill="rgba(245, 158, 11, 0.25)"
                stroke="#040810"
                stroke-width="2.5"
                stroke-linejoin="round"
              />
              <path d="M 233 20 L 366 20 L 366 75 L 500 75 L 500 130 L 233 130 Z" fill="none" stroke="rgba(245, 158, 11, 0.45)" stroke-width="1" />
              <text x="325" y="65" fill="#f59e0b" font-family="'Manrope', sans-serif" font-weight="800" font-size="13" text-anchor="middle" class="mx-reg-lbl">ATTEND</text>
              <text x="325" y="93" fill="#ffffff" font-family="'Manrope', sans-serif" font-weight="800" font-size="24" text-anchor="middle" class="mx-reg-count">{{ getMatrixZoneCount('ATTEND') }}</text>

              <!-- ACT REGION: ConfirmedxExposed (c2 to c3, r0 to r1) -->
              <path
                d="M 366 20 L 500 20 L 500 75 L 366 75 Z"
                fill="rgba(239, 68, 68, 0.32)"
                stroke="#040810"
                stroke-width="2.5"
                stroke-linejoin="round"
              />
              <path d="M 366 20 L 500 20 L 500 75 L 366 75 Z" fill="none" stroke="rgba(239, 68, 68, 0.55)" stroke-width="1" />
              <text x="433" y="44" fill="#ff6b6b" font-family="'Manrope', sans-serif" font-weight="800" font-size="13" text-anchor="middle" class="mx-reg-lbl">ACT</text>
              <text x="433" y="68" fill="#ffffff" font-family="'Manrope', sans-serif" font-weight="800" font-size="24" text-anchor="middle" class="mx-reg-count">{{ getMatrixZoneCount('ACT') }}</text>

              <!-- MONITOR REGION: PossiblexPartial, PossiblexExposed -->
              <path
                d="M 233 130 L 500 130 L 500 185 L 233 185 Z"
                fill="rgba(148, 163, 184, 0.22)"
                stroke="#040810"
                stroke-width="2.5"
                stroke-linejoin="round"
              />
              <path d="M 233 130 L 500 130 L 500 185 L 233 185 Z" fill="none" stroke="rgba(148, 163, 184, 0.4)" stroke-width="1" />
              <text x="366" y="152" fill="#cbd5e1" font-family="'Manrope', sans-serif" font-weight="800" font-size="13" text-anchor="middle" class="mx-reg-lbl">MONITOR</text>
              <text x="366" y="176" fill="#ffffff" font-family="'Manrope', sans-serif" font-weight="800" font-size="24" text-anchor="middle" class="mx-reg-count">{{ getMatrixZoneCount('MONITOR') }}</text>

              <!-- FAINT INNER GRID LINES -->
              <line x1="233" y1="20" x2="233" y2="185" stroke="rgba(255,255,255,0.12)" stroke-width="1" />
              <line x1="366" y1="20" x2="366" y2="185" stroke="rgba(255,255,255,0.12)" stroke-width="1" />
              <line x1="100" y1="75" x2="500" y2="75" stroke="rgba(255,255,255,0.12)" stroke-width="1" />
              <line x1="100" y1="130" x2="500" y2="130" stroke="rgba(255,255,255,0.12)" stroke-width="1" />

              <!-- TRACK STRIP (OFF-MATRIX: NOT MATCHED · EXPOSURE N/A) -->
              <rect
                x="100"
                y="196"
                width="400"
                height="42"
                rx="6"
                fill="rgba(100, 116, 139, 0.16)"
                stroke="rgba(148, 163, 184, 0.35)"
                stroke-width="1.2"
                stroke-dasharray="5,4"
              />
              <text x="200" y="222" fill="#cbd5e1" font-family="'Manrope', sans-serif" font-weight="800" font-size="13" text-anchor="middle">TRACK</text>
              <text x="280" y="223" fill="#00e5ff" font-family="'Manrope', sans-serif" font-weight="800" font-size="14" text-anchor="middle">{{ getMatrixZoneCount('TRACK') }}</text>
              <text x="380" y="222" fill="#64748b" font-family="'Manrope', sans-serif" font-size="10.5" text-anchor="middle">not matched · exp N/A</text>

              <!-- AXES LABELS -->
              <!-- Exposure (X-Axis) -->
              <text x="166" y="255" fill="#94a3b8" font-family="'Manrope', sans-serif" font-size="10" font-weight="700" text-anchor="middle">Contained</text>
              <text x="300" y="255" fill="#94a3b8" font-family="'Manrope', sans-serif" font-size="10" font-weight="700" text-anchor="middle">Partial</text>
              <text x="433" y="255" fill="#94a3b8" font-family="'Manrope', sans-serif" font-size="10" font-weight="700" text-anchor="middle">Exposed</text>
              <text x="300" y="274" fill="#00e5ff" font-family="'Manrope', sans-serif" font-size="10.5" font-weight="800" text-anchor="middle" letter-spacing="1.5">EXPOSURE →</text>

              <!-- Match (Y-Axis) -->
              <text x="88" y="48" fill="#94a3b8" font-family="'Manrope', sans-serif" font-size="9.5" font-weight="700" text-anchor="end">Confirmed</text>
              <text x="88" y="103" fill="#94a3b8" font-family="'Manrope', sans-serif" font-size="9.5" font-weight="700" text-anchor="end">Probable</text>
              <text x="88" y="158" fill="#94a3b8" font-family="'Manrope', sans-serif" font-size="9.5" font-weight="700" text-anchor="end">Possible</text>
              <text x="88" y="222" fill="#64748b" font-family="'Manrope', sans-serif" font-size="9.5" font-weight="700" text-anchor="end">Not matched</text>
              <text x="16" y="110" fill="#00e5ff" font-family="'Manrope', sans-serif" font-size="10.5" font-weight="800" text-anchor="middle" letter-spacing="1.5" transform="rotate(-90 16 110)">MATCH ↑</text>
            </svg>
          </div>

          
        </div>
      </div>

      <!-- ROW 2: MAIN SPLIT WORKSPACE: RADAR SCOPE (LEFT) + PRIORITY QUEUE CATALOG (RIGHT) -->
      <div class="tr-split-workspace">
        
        <!-- LEFT: RADAR SCOPE (360° DEFENSE SCOPE) -->
        <div class="tr-radar-col">
          <div class="radar-card-inner">
            <div class="radar-hud-header">
              <div class="hud-status">
                <span class="hud-dot"></span>
                <span>SWEEP: ACTIVE · 360° DEFENSE SCOPE</span>
              </div>
              <div class="hud-targets">{{ displayedRadarThreats.length }} TARGETS TRACKED</div>
            </div>

            <!-- SVG RADAR SCOPE -->
            <div class="radar-svg-wrapper">
              <svg viewBox="0 0 280 280" class="radar-svg">
                <defs>
                  <!-- Background Radial Glow -->
                  <radialGradient id="radar-bg-grad" cx="50%" cy="50%" r="50%">
                    <stop offset="0%" stop-color="#142136" />
                    <stop offset="60%" stop-color="#09111e" />
                    <stop offset="100%" stop-color="#04070c" />
                  </radialGradient>

                  <!-- Sweep Gradient -->
                  <linearGradient id="sweep-beam-grad" x1="0%" y1="0%" x2="100%" y2="100%">
                    <stop offset="0%" stop-color="#00e5ff" stop-opacity="0.35" />
                    <stop offset="50%" stop-color="#0070B9" stop-opacity="0.12" />
                    <stop offset="100%" stop-color="#0070B9" stop-opacity="0" />
                  </linearGradient>

                  <!-- Filter Glow -->
                  <filter id="glow-effect" x="-20%" y="-20%" width="140%" height="140%">
                    <feGaussianBlur stdDeviation="2.5" result="blur" />
                    <feComposite in="SourceGraphic" in2="blur" operator="over" />
                  </filter>
                </defs>

                <!-- Outer Bezel & Base Circle -->
                <circle cx="140" cy="140" r="132" fill="#000" fill-opacity="0.85" stroke="rgba(255,255,255,0.06)" stroke-width="1.5" />
                <circle cx="140" cy="140" r="124" fill="url(#radar-bg-grad)" stroke="rgba(0, 229, 255, 0.18)" stroke-width="1.2" />

                <!-- Concentric Range Rings (31, 62, 93, 124) with Severity Accents & Ring Zones -->
                <!-- Ring 1: ACT (0 - 31) -->
                <circle cx="140" cy="140" r="31" fill="rgba(192, 57, 43, 0.05)" stroke="rgba(237, 85, 101, 0.55)" stroke-width="1.2" stroke-dasharray="2,3" />
                <!-- Ring 2: ATTEND (31 - 62) -->
                <circle cx="140" cy="140" r="62" fill="rgba(245, 158, 11, 0.03)" stroke="rgba(245, 158, 11, 0.45)" stroke-width="1.1" />
                <!-- Ring 3: WATCH (62 - 93) -->
                <circle cx="140" cy="140" r="93" fill="none" stroke="rgba(0, 229, 255, 0.3)" stroke-width="1" stroke-dasharray="3,3" />
                <!-- Ring 4: MONITOR (93 - 124) -->
                <circle cx="140" cy="140" r="124" fill="none" stroke="rgba(148, 163, 184, 0.35)" stroke-width="1.3" />

                <!-- Ring Labels along axis for fast cognitive orientation -->
                <text x="143" y="118" class="svg-ring-lbl act-lbl">ACT</text>
                <text x="143" y="87" class="svg-ring-lbl attend-lbl">ATTEND</text>
                <text x="143" y="56" class="svg-ring-lbl watch-lbl">WATCH</text>
                <text x="143" y="26" class="svg-ring-lbl monitor-lbl">MONITOR</text>

                <!-- 8-Axis Crosshairs -->
                <line x1="16" y1="140" x2="264" y2="140" stroke="rgba(0, 229, 255, 0.15)" stroke-width="1" />
                <line x1="140" y1="16" x2="140" y2="264" stroke="rgba(0, 229, 255, 0.15)" stroke-width="1" />
                <line x1="52" y1="52" x2="228" y2="228" stroke="rgba(0, 229, 255, 0.08)" stroke-width="0.8" stroke-dasharray="2,4" />
                <line x1="52" y1="228" x2="228" y2="52" stroke="rgba(0, 229, 255, 0.08)" stroke-width="0.8" stroke-dasharray="2,4" />

                <!-- Rotating Radar Sweep Beam -->
                <g>
                  <path
                    d="M140,140 L264,140 A124,124 0 0,0 227.7,52.3 Z"
                    fill="url(#sweep-beam-grad)"
                  />
                  <line x1="140" y1="140" x2="264" y2="140" stroke="#00e5ff" stroke-opacity="0.8" stroke-width="1.5" />
                  <animateTransform
                    attributeName="transform"
                    attributeType="XML"
                    type="rotate"
                    from="0 140 140"
                    to="360 140 140"
                    dur="5s"
                    repeatCount="indefinite"
                  />
                </g>

                <!-- Atmospheric Background Dots -->
                <g opacity="0.35">
                  <circle cx="85" cy="95" r="1" fill="#7d93b2" />
                  <circle cx="195" cy="115" r="1.2" fill="#7d93b2" />
                  <circle cx="165" cy="205" r="1.5" fill="#7d93b2" />
                  <circle cx="105" cy="185" r="1" fill="#7d93b2" />
                  <circle cx="215" cy="165" r="1.2" fill="#7d93b2" />
                  <circle cx="75" cy="145" r="0.8" fill="#7d93b2" />
                </g>

                <!-- Center Bullseye -->
                <circle cx="140" cy="140" r="3.5" fill="#00e5ff" />
                <circle cx="140" cy="140" r="7" fill="none" stroke="#00e5ff" stroke-opacity="0.4" />

                <!-- DYNAMIC THREAT BLIPS -->
                <g
                  *ngFor="let t of displayedRadarThreats; let i = index"
                  class="blip-group"
                  (click)="openModal(t)"
                  (mouseenter)="hoveredThreat = t"
                  (mouseleave)="hoveredThreat = null"
                >
                  <!-- Outer Pulse Wave (for high severity / zero days) -->
                  <circle
                    *ngIf="t.pulse || t.sev === 'CRITICAL'"
                    [attr.cx]="getBlipX(t)"
                    [attr.cy]="getBlipY(t)"
                    r="8"
                    fill="none"
                    [attr.stroke]="t.color"
                    stroke-width="1.5"
                    opacity="0.75"
                  >
                    <animate attributeName="r" values="7;18" dur="2s" repeatCount="indefinite" />
                    <animate attributeName="opacity" values="0.75;0" dur="2s" repeatCount="indefinite" />
                  </circle>

                  <!-- Inner Glow Backdrop -->
                  <circle
                    [attr.cx]="getBlipX(t)"
                    [attr.cy]="getBlipY(t)"
                    r="9"
                    [attr.fill]="t.color"
                    fill-opacity="0.3"
                  />

                  <!-- Main Blip Dot -->
                  <circle
                    [attr.id]="'blip-' + i"
                    [attr.cx]="getBlipX(t)"
                    [attr.cy]="getBlipY(t)"
                    r="6"
                    [attr.fill]="t.color"
                    stroke="#ffffff"
                    stroke-width="1.4"
                    class="blip-circle"
                  >
                    <title>{{ t.title }} ({{ t.category }}) · Click to open deep-dive dossier</title>
                  </circle>

                  <!-- Hover Tooltip Tag -->
                  <g class="blip-hover-tag">
                    <rect
                      [attr.x]="getBlipX(t) + 7"
                      [attr.y]="getBlipY(t) - 8"
                      [attr.width]="((t.cve_id || t.tech).length * 5.2) + 12"
                      height="15"
                      rx="4"
                      class="blip-tag-bg"
                    />
                    <text
                      [attr.x]="getBlipX(t) + 12"
                      [attr.y]="getBlipY(t) + 2.5"
                      class="blip-tag-text"
                    >
                      {{ t.cve_id || t.tech }}
                    </text>
                  </g>
                </g>
              </svg>
            </div>

            <div class="radar-scope-caption">
              <span class="crosshair-icon">✛</span>
              <strong>Centre = Most Immediate Threat</strong> 
            </div>
          </div>
        </div>

        <!-- RIGHT: COMPREHENSIVE THREAT SUMMARY & PRIORITY QUEUE -->
        <div class="tr-summary-col">
          <div class="summary-card-inner">
            <!-- 4. PRIORITY QUEUE / TOP 10 VULNERABILITIES CATALOG -->
            <div class="catalog-section">
              <div class="catalog-head">
                <div class="catalog-head-left">
                  <div class="section-micro-heading">
                    TOP 10 HIGHEST VULNERABILITIES (PRIORITY QUEUE)
                  </div>
                </div>
                
                <!-- DOWNLOAD BUTTON WITH 2 OPTIONS (VISIBLE TOP 10 vs ALL) -->
                <div class="catalog-export-wrap">
                  <button
                    type="button"
                    class="btn-export-dropdown"
                    (click)="isExportMenuOpen = !isExportMenuOpen; $event.stopPropagation()"
                    title="Export Vulnerabilities to Excel (.xlsx)"
                  >
                    <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                      <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"></path>
                      <polyline points="7 10 12 15 17 10"></polyline>
                      <line x1="12" y1="15" x2="12" y2="3"></line>
                    </svg>
                  </button>

                  <div class="export-dropdown-menu" *ngIf="isExportMenuOpen" (click)="$event.stopPropagation()">
                    <button type="button" class="export-opt-btn" (click)="exportThreats('visible')">
                      <span class="opt-icon">📋</span>
                      <div class="opt-text">
                        <strong>Top 10 (Priority Threats)</strong>
                        <small>Download current Top 10 Executive Vulnerabilities</small>
                      </div>
                    </button>
                    <button type="button" class="export-opt-btn" (click)="exportThreats('all')">
                      <span class="opt-icon">📊</span>
                      <div class="opt-text">
                        <strong>All Threats Catalog ({{ allCandidateThreats.length }})</strong>
                        <small>Download complete multi-domain threat catalog</small>
                      </div>
                    </button>
                  </div>
                </div>
              </div>

              <!-- SCROLLABLE LIST OF VULNERABILITIES (TOP 10 vs EXPANDED) -->
              <div class="catalog-scroll-list">
                <div
                  *ngFor="let t of displayedCatalogThreats"
                  class="catalog-item"
                  [class.catalog-item-active]="selectedModalThreat?.id === t.id || hoveredThreat?.id === t.id"
                  (click)="openModal(t)"
                  (mouseenter)="hoveredThreat = t"
                  (mouseleave)="hoveredThreat = null"
                >
                  <div class="item-left">
                    <div class="item-tag-row">
                      <span
                        class="sev-badge"
                        [ngClass]="'sev-' + t.sev.toLowerCase()"
                      >
                        {{ t.sev }}
                      </span>
                      <span class="verdict-badge" [ngClass]="'v-' + t.verdict.toLowerCase()">
                        {{ t.verdict }}
                      </span>
                    </div>
                    <div class="item-title">{{ formatThreatTitle(t) }}</div>
                  </div>

                  <div class="item-right">
                    <div class="item-stat">
                      <span class="stat-num text-red">{{ getOpenGapCount(t) }}</span>
                      <span class="stat-lbl">Open Gaps</span>
                    </div>
                    <span class="item-chevron">›</span>
                  </div>
                </div>

                <div *ngIf="displayedCatalogThreats.length === 0" class="empty-state">
                  <span>No vulnerabilities available in the catalog.</span>
                </div>
              </div>

              <!-- SEE ALL VULNERABILITIES ACTION BUTTON (MOCKUP STYLE) -->
              <div class="catalog-footer-actions">
                <div
                  class="detbtn btn-see-all-vulnerabilities"
                  (click)="openAllThreatsModal()"
                  [title]="'View and filter all ' + scopedCandidateThreats.length + ' vulnerabilities'"
                >
                  <span>See all {{ scopedCandidateThreats.length }} vulnerabilities</span>
                  <svg viewBox="0 0 24 24" width="12" height="12" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
                    <polyline points="9 6 15 12 9 18"></polyline>
                  </svg>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      <!-- FULL-WIDTH RADAR CONCENTRIC RINGS LEGEND (4 EQUAL COLUMNS AFTER LEGEND TITLE) -->
      <div class="radar-legend-bar full-width-legend">
        <div class="legend-header">
          <span class="legend-title">Legend</span>
        </div>
        <div class="legend-items-row">
          <div class="legend-item ring-act">
            <div class="legend-item-tag-line">
              <span class="legend-dot dot-critical"></span>
              <strong class="legend-name text-red">ACT</strong>
            </div>
            <span class="legend-desc">Immediate action; active zero-day/KEV weaponization</span>
          </div>
          <div class="legend-item ring-attend">
            <div class="legend-item-tag-line">
              <span class="legend-dot dot-attend"></span>
              <strong class="legend-name text-amber">ATTEND</strong>
            </div>
            <span class="legend-desc">High exposure & active PoC; prioritize in patch cycle</span>
          </div>
          <div class="legend-item ring-watch">
            <div class="legend-item-tag-line">
              <span class="legend-dot dot-operational"></span>
              <strong class="legend-name text-cyan">WATCH</strong>
            </div>
            <span class="legend-desc">Emerging threat vector; monitor weaponization & gaps</span>
          </div>
          <div class="legend-item ring-monitor">
            <div class="legend-item-tag-line">
              <span class="legend-dot dot-monitor"></span>
              <strong class="legend-name text-slate">MONITOR</strong>
            </div>
            <span class="legend-desc">Background intelligence; low exploitability / tracked</span>
          </div>
        </div>
      </div>

      <!-- ACTIVE INTELLIGENCE FEEDS (BELOW THE LEGEND) -->
      <div class="intel-feeds-bar-below-legend" *ngIf="intelligenceFeeds && intelligenceFeeds.length">
        <div class="intel-feeds-inner">
          <span class="intel-feeds-title">Active Intelligence Feeds:</span>
          <div class="intel-feeds-links">
            <ng-container *ngFor="let feed of intelligenceFeeds; let isLast = last">
              <a [href]="feed.url" target="_blank" rel="noopener" class="intel-feed-link" [title]="feed.type || feed.name">{{ feed.name }}</a>
              <span *ngIf="!isLast" class="intel-feed-sep">·</span>
            </ng-container>
          </div>
        </div>
      </div>

      <!-- 5. DEEP-DIVE THREAT DOSSIER POPUP MODAL (MOVEit Transfer SQL Injection & Full Dossier) -->
      <div
        class="tr-modal-backdrop"
        *ngIf="selectedModalThreat"
        (click)="closeModal()"
      >
        <div
          class="tr-modal-card"
          (click)="$event.stopPropagation()"
        >
          <!-- MODAL HEADER WITH CVE ID & NAME ON LEFT, ACTIONS ON RIGHT -->
          <div class="modal-header">
            <div class="modal-header-title-group">
              <h3 class="modal-header-title">{{ formatThreatTitle(selectedModalThreat) }}</h3>
            </div>

            <div class="modal-actions-right">
              <button
                type="button"
                class="modal-action-btn btn-excel-download"
                (click)="downloadThreatDossier(selectedModalThreat)"
                title="Download Dossier as Excel (.xlsx)"
              >
                <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                  <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"></path>
                  <polyline points="7 10 12 15 17 10"></polyline>
                  <line x1="12" y1="15" x2="12" y2="3"></line>
                </svg>
              </button>
              <button
                type="button"
                class="modal-close-btn"
                (click)="closeModal()"
                title="Close Dossier (Esc)"
              >
                ✕
              </button>
            </div>
          </div>

          <div class="modal-body-scroll">
            <!-- STATUS & CONTEXTUAL TAGS BAR -->
            <div class="modal-body-tags-bar">
              <!-- RED STATUS / HIGH-PRIORITY TAGS FIRST -->
              <span class="active-status-chip" *ngIf="isActivelyExploited(selectedModalThreat)">
                ● ACTIVELY EXPLOITED
              </span>
              <span
                class="sev-badge"
                [ngClass]="'sev-' + selectedModalThreat.sev.toLowerCase()"
              >
                ● {{ selectedModalThreat.sev }}
              </span>
              <span class="verdict-badge" [ngClass]="'v-' + selectedModalThreat.verdict.toLowerCase()">
                VERDICT: {{ selectedModalThreat.verdict }}
              </span>

              <span class="cvss-chip" *ngIf="selectedModalThreat.cvss">
                CVSS {{ selectedModalThreat.cvss }}
              </span>
              <span class="epss-chip" *ngIf="selectedModalThreat.epss">
                EPSS {{ selectedModalThreat.epss }}
              </span>
              <span class="source-chip" *ngIf="isActivelyExploited(selectedModalThreat)">
                CISA KEV
              </span>
            </div>

            <!-- 3 INTERACTIVE TABS FOR SECTIONS A, B, C (NO SCROLL VIEW SWITCHING) -->
            <div class="modal-tabs-nav">
              <button
                type="button"
                class="modal-tab-btn"
                [class.tab-active]="activeModalTab === 'A'"
                (click)="activeModalTab = 'A'"
              >
                <span class="sub-head-badge">A</span>
                <span>WHAT'S HAPPENING IN THE WILD</span>
              </button>

              <button
                type="button"
                class="modal-tab-btn"
                [class.tab-active]="activeModalTab === 'B'"
                (click)="activeModalTab = 'B'"
              >
                <span class="sub-head-badge">B</span>
                <span>WHY IT MATTERS TO ME</span>
              </button>

              <button
                type="button"
                class="modal-tab-btn"
                [class.tab-active]="activeModalTab === 'C'"
                (click)="activeModalTab = 'C'"
              >
                <span class="sub-head-badge">C</span>
                <span>REMEDIATION PRIORITY LADDER</span>
              </button>
            </div>

            <!-- A. WHAT'S HAPPENING IN THE WILD BOX -->
            <div class="wild-box modal-tab-pane" *ngIf="activeModalTab === 'A'">
              <div class="wild-content-wrapper">
                <!-- Description (NVD verbatim) -->
                <div class="wild-row desc-row">
                  <span class="wild-label">Description:</span>
                  <div
                    class="wild-desc-wrapper"
                    [class.is-clamped]="!isDescExpanded && isDescLong(selectedModalThreat)"
                  >
                    <span
                      class="wild-desc-text"
                      [class.clamped-desc]="!isDescExpanded && isDescLong(selectedModalThreat)"
                    >
                      {{ getThreatDesc(selectedModalThreat) }}
                    </span>
                    <button
                      type="button"
                      class="btn-desc-line3-toggle"
                      *ngIf="isDescLong(selectedModalThreat)"
                      (click)="toggleDescExpanded()"
                      [title]="isDescExpanded ? 'Show less' : 'Show full description'"
                      aria-label="Toggle full description"
                    >
                      <svg *ngIf="!isDescExpanded" viewBox="0 0 24 24" width="10" height="10" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round">
                        <line x1="12" y1="5" x2="12" y2="19"></line>
                        <line x1="5" y1="12" x2="19" y2="12"></line>
                      </svg>
                      <svg *ngIf="isDescExpanded" viewBox="0 0 24 24" width="10" height="10" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round">
                        <line x1="5" y1="12" x2="19" y2="12"></line>
                      </svg>
                    </button>
                  </div>
                </div>

                <!-- How it's exploited (AI Grounded & Cached) -->
                <div class="wild-row how-row">
                  <span class="wild-label">How it's exploited:</span>
                  <div class="ai-grounded-box">
                    <span class="ai-box-text">{{ getThreatHowExploited(selectedModalThreat) }}</span>
                  </div>
                </div>

                <!-- Active campaigns, Threat Actors & Malware -->
                <div class="wild-meta-grid">
                  <!-- Campaigns from OTX -->
                  <div class="meta-item-row">
                    <span class="meta-item-lbl">Campaigns:</span>
                    <div class="pills-container" *ngIf="getThreatCampaigns(selectedModalThreat).length > 0; else noCampaigns">
                      <span *ngFor="let camp of getVisibleCampaigns(selectedModalThreat)" class="cyber-pill campaign-pill">
                        {{ camp }}
                      </span>
                      <button
                        type="button"
                        class="btn-show-more"
                        *ngIf="getThreatCampaigns(selectedModalThreat).length > 3"
                        (click)="toggleCampaignsExpanded()"
                      >
                        {{ isCampaignsExpanded ? 'Show Less' : '+' + (getThreatCampaigns(selectedModalThreat).length - 3) + ' more' }}
                      </button>
                    </div>
                    <ng-template #noCampaigns>
                      <span class="meta-empty-val">None recorded</span>
                    </ng-template>
                  </div>

                  <!-- Threat Actors from wild_* feeds -->
                  <div class="meta-item-row">
                    <span class="meta-item-lbl">Threat Actors:</span>
                    <div class="pills-container" *ngIf="getThreatActors(selectedModalThreat).length > 0; else noActors">
                      <span *ngFor="let actor of getVisibleActors(selectedModalThreat)" class="cyber-pill actor-pill">
                        {{ actor }}
                      </span>
                      <button
                        type="button"
                        class="btn-show-more"
                        *ngIf="getThreatActors(selectedModalThreat).length > 3"
                        (click)="toggleActorsExpanded()"
                      >
                        {{ isActorsExpanded ? 'Show Less' : '+' + (getThreatActors(selectedModalThreat).length - 3) + ' more' }}
                      </button>
                    </div>
                    <ng-template #noActors>
                      <span class="meta-empty-val">None recorded</span>
                    </ng-template>
                  </div>

                  <!-- Malware from wild_* feeds -->
                  <div class="meta-item-row">
                    <span class="meta-item-lbl">Malware:</span>
                    <div class="pills-container" *ngIf="getThreatMalware(selectedModalThreat).length > 0; else noMalware">
                      <span *ngFor="let mw of getVisibleMalware(selectedModalThreat)" class="cyber-pill malware-pill">
                        {{ mw }}
                      </span>
                      <button
                        type="button"
                        class="btn-show-more"
                        *ngIf="getThreatMalware(selectedModalThreat).length > 3"
                        (click)="toggleMalwareExpanded()"
                      >
                        {{ isMalwareExpanded ? 'Show Less' : '+' + (getThreatMalware(selectedModalThreat).length - 3) + ' more' }}
                      </button>
                    </div>
                    <ng-template #noMalware>
                      <span class="meta-empty-val">None recorded</span>
                    </ng-template>
                  </div>
                </div>

                <!-- MITRE ATT&CK Matrix Cards -->
                <div class="mitre-attack-block">
                  <div class="mitre-block-head">MITRE ATT&CK TACTICS & TECHNIQUES</div>
                  <div class="mitre-cards-row">
                    <div *ngFor="let att of getThreatAttack(selectedModalThreat)" class="mitre-card">
                      <div class="mitre-tactic">{{ att[0] }}</div>
                      <div class="mitre-tech-id">{{ att[1] }}</div>
                      <div class="mitre-tech-name">{{ att[2] }}</div>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            <!-- B. WHY IT MATTERS TO ME — ESTATE IMPACT & REACHABILITY -->
            <div class="exposure-box modal-tab-pane" *ngIf="activeModalTab === 'B'">
              <div class="evidence-meters-grid">
                <!-- EXPOSURE AXIS (FORMERLY MATCH) -->
                <div class="evidence-axis-card">
                  <div class="axis-header">
                    <span class="axis-title">Exposure — Is It Really Mine & Exploitable</span>
                    <span class="axis-level" [ngClass]="'lvl-' + getThreatMatchLevel(selectedModalThreat).toLowerCase()">
                      {{ getThreatMatchLevel(selectedModalThreat) }}
                    </span>
                  </div>
                  <div class="axis-meter-bar">
                    <div
                      class="axis-meter-fill fill-match"
                      [style.width]="getMeterWidth(getThreatMatchLevel(selectedModalThreat), 'match')"
                    ></div>
                  </div>
                  <div class="axis-chips-row">
                    <span
                      *ngFor="let ev of getThreatMatchEvidence(selectedModalThreat)"
                      class="evidence-chip"
                      [ngClass]="'ev-state-' + ev[1]"
                    >
                      {{ ev[0] }}
                    </span>
                  </div>
                </div>

                <!-- REACHABILITY AXIS (FORMERLY EXPOSURE) -->
                <div class="evidence-axis-card">
                  <div class="axis-header">
                    <span class="axis-title">Reachability — Am I Actually Open</span>
                    <span class="axis-level" [ngClass]="'lvl-' + getThreatExposureLevel(selectedModalThreat).toLowerCase()">
                      {{ getThreatExposureLevel(selectedModalThreat) }}
                    </span>
                  </div>
                  <div class="axis-meter-bar">
                    <div
                      class="axis-meter-fill fill-exposure"
                      [style.width]="getMeterWidth(getThreatExposureLevel(selectedModalThreat), 'expo')"
                    ></div>
                  </div>
                  <div class="axis-chips-row">
                    <span
                      *ngFor="let ev of getThreatExposureEvidence(selectedModalThreat)"
                      class="evidence-chip"
                      [ngClass]="'ev-state-' + ev[1]"
                    >
                      {{ ev[0] }}
                    </span>
                  </div>
                </div>
              </div>

            </div>

            <!-- C. ACTIONABLE REMEDIATION & PRIORITY LADDER (3 RUNGS) -->
            <div class="remediation-ladder-section modal-tab-pane" *ngIf="activeModalTab === 'C'">
              <div class="ladder-rungs-list">
                <!-- Rung 1: Apply Vendor Patch / Hotfix (VA Scan -> Vendor CERT -> OSV/live_threats_global) -->
                <div class="rung-card rung-p1">
                  <div class="rung-num">1</div>
                  <div class="rung-details">
                    <h4 class="rung-title">Apply the vendor patch / hotfix</h4>
                    <p class="rung-desc">{{ getThreatRemediation(selectedModalThreat).patch[0] }}</p>
                  </div>
                  <div class="rung-action">
                    <span class="action-badge badge-do">{{ getThreatRemediation(selectedModalThreat).patch[1] }}</span>
                  </div>
                </div>

                <!-- Rung 2: Virtual Patch — Existing Control (Security Configuration & Control Remediation for Technique) -->
                <div class="rung-card rung-p2">
                  <div class="rung-num">2</div>
                  <div class="rung-details">
                    <h4 class="rung-title">Virtual patch — existing control</h4>
                    <p class="rung-desc">{{ getThreatRemediation(selectedModalThreat).virtual[0] }}</p>
                  </div>
                  <div class="rung-action">
                    <span class="action-badge badge-flip">{{ getThreatRemediation(selectedModalThreat).virtual[1] }}</span>
                  </div>
                </div>

                <!-- Rung 3: Contain — Block Campaign Indicators (OTX & ThreatFox Active IOCs) -->
                <div class="rung-card rung-p3">
                  <div class="rung-num">3</div>
                  <div class="rung-details">
                    <h4 class="rung-title">Contain — block the campaign's indicators</h4>
                    <p class="rung-desc">{{ getThreatRemediation(selectedModalThreat).block[0] }}</p>
                  </div>
                  <div class="rung-action">
                    <span class="action-badge badge-block">{{ getThreatRemediation(selectedModalThreat).block[1] }}</span>
                  </div>
                </div>
              </div>
            </div>
          </div>

          <!-- MODAL FOOTER WITH INTEL SOURCE FOOTNOTE -->
          <div class="modal-footer modal-footer-footnote">
            <span class="modal-intel-footnote">* Sources: CISA KEV · MITRE ATT&CK · AlienVault OTX · VulnCheck · Vendor CERT · MISP Galaxy  · OSV  · ThreatFox </span>
          </div>
        </div>
      </div>

      <!-- 6. ALL VULNERABILITIES CATALOG POPUP MODAL (WITH ACT / ATTEND / WATCH / MONITOR / TRACK FILTERS) -->
      <div
        class="tr-modal-backdrop tr-all-threats-backdrop"
        *ngIf="isAllThreatsModalOpen"
        (click)="closeAllThreatsModal()"
      >
        <div
          class="tr-modal-card tr-all-threats-card"
          (click)="$event.stopPropagation()"
        >
          <!-- MODAL HEADER -->
          <div class="all-threats-header">
            <div class="all-threats-title-box">
              <div class="all-threats-title-row">
                <span class="all-threats-icon">🛡️</span>
                <h3 class="all-threats-title">All Monitored Vulnerabilities</h3>
                <span class="all-threats-count-badge">
                  {{ filteredModalThreats.length }} of {{ allCandidateThreats.length }}
                </span>
              </div>
              
            </div>

            <div class="all-threats-actions">
              <!-- SEARCH BOX -->
              <div class="all-threats-search-box">
                <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="search-icon">
                  <circle cx="11" cy="11" r="8"></circle>
                  <line x1="21" y1="21" x2="16.65" y2="16.65"></line>
                </svg>
                <input
                  type="text"
                  class="all-threats-search-input"
                  placeholder="Search CVE, title, technology, exploit..."
                  [value]="modalSearchQuery"
                  (input)="modalSearchQuery = $any($event.target).value"
                />
                <button
                  *ngIf="modalSearchQuery"
                  type="button"
                  class="clear-search-btn"
                  (click)="modalSearchQuery = ''"
                  title="Clear search"
                >✕</button>
              </div>

              <!-- EXCEL EXPORT BUTTON -->
              <button
                type="button"
                class="modal-action-btn btn-excel-download"
                (click)="exportThreats('all')"
                title="Download full catalog as Excel (.xlsx)"
              >
                <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                  <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"></path>
                  <polyline points="7 10 12 15 17 10"></polyline>
                  <line x1="12" y1="15" x2="12" y2="3"></line>
                </svg>
              </button>

              <!-- CLOSE BUTTON -->
              <button
                type="button"
                class="modal-close-btn"
                (click)="closeAllThreatsModal()"
                title="Close Catalog (Esc)"
              >
                ✕
              </button>
            </div>
          </div>

          <!-- VERDICT FILTER TABS (ACT, ATTEND, WATCH, MONITOR, TRACK) -->
          <div class="all-threats-filters-bar">
            <div class="verdict-filter-tabs">
              <button
                type="button"
                class="verdict-filter-pill pill-all"
                [class.pill-active]="modalVerdictFilter === 'ALL'"
                (click)="setModalVerdictFilter('ALL')"
              >
                <span class="pill-dot dot-all"></span>
                <span class="pill-name">ALL</span>
                <span class="pill-count">{{ allCandidateThreats.length }}</span>
              </button>

              <button
                type="button"
                class="verdict-filter-pill pill-act"
                [class.pill-active]="modalVerdictFilter === 'ACT'"
                (click)="setModalVerdictFilter('ACT')"
              >
                <span class="pill-dot dot-act"></span>
                <span class="pill-name">ACT</span>
                <span class="pill-count">{{ getVerdictCountInAll('ACT') }}</span>
              </button>

              <button
                type="button"
                class="verdict-filter-pill pill-attend"
                [class.pill-active]="modalVerdictFilter === 'ATTEND'"
                (click)="setModalVerdictFilter('ATTEND')"
              >
                <span class="pill-dot dot-attend"></span>
                <span class="pill-name">ATTEND</span>
                <span class="pill-count">{{ getVerdictCountInAll('ATTEND') }}</span>
              </button>

              <button
                type="button"
                class="verdict-filter-pill pill-watch"
                [class.pill-active]="modalVerdictFilter === 'WATCH'"
                (click)="setModalVerdictFilter('WATCH')"
              >
                <span class="pill-dot dot-watch"></span>
                <span class="pill-name">WATCH</span>
                <span class="pill-count">{{ getVerdictCountInAll('WATCH') }}</span>
              </button>

              <button
                type="button"
                class="verdict-filter-pill pill-monitor"
                [class.pill-active]="modalVerdictFilter === 'MONITOR'"
                (click)="setModalVerdictFilter('MONITOR')"
              >
                <span class="pill-dot dot-monitor"></span>
                <span class="pill-name">MONITOR</span>
                <span class="pill-count">{{ getVerdictCountInAll('MONITOR') }}</span>
              </button>
            </div>
          </div>

          <!-- TABLE / CARDS CONTAINER -->
          <div class="all-threats-scroll-area">
            <div class="all-threats-table">
              <div class="threat-table-head">
                <div class="th-col th-vulnerability">Vulnerabilities</div>
                <div class="th-col th-verdict">Verdict and Risk Band</div>
                <div class="th-col th-metrics">Scores</div>
                <div class="th-col th-gaps">Gaps</div>
              </div>

              <div class="threat-table-body">
                <div
                  *ngFor="let t of filteredModalThreats; let idx = index"
                  class="threat-row-card"
                  (click)="openModal(t)"
                >
                  <!-- VULNERABILITIES -->
                  <div class="tb-col tb-vulnerability">
                    <div class="cve-top-line">
                      <span class="cve-id-tag">{{ t.cve_id || t.tech }}</span>
                      <span class="kev-badge" *ngIf="isActivelyExploited(t)">CISA KEV</span>
                      <span class="zero-day-badge" *ngIf="t.pulse">ZERO-DAY</span>
                    </div>
                    <div class="cve-main-title">{{ t.title }}</div>
                    <div class="cve-sub-exploit" *ngIf="getExploitType(t)">
                      <span class="exploit-dot">⚡</span> {{ getExploitType(t) }}
                    </div>
                  </div>

                  <!-- VERDICT AND RISK BAND -->
                  <div class="tb-col tb-verdict">
                    <span class="verdict-badge" [ngClass]="'v-' + t.verdict.toLowerCase()">
                      {{ t.verdict }}
                    </span>
                    <span class="sev-badge" [ngClass]="'sev-' + t.sev.toLowerCase()">
                      {{ t.sev }}
                    </span>
                  </div>

                  <!-- SCORES -->
                  <div class="tb-col tb-metrics">
                    <div class="metric-tag-item" *ngIf="t.cvss">
                      <span class="metric-lbl">CVSS:</span>
                      <strong class="metric-val text-red">{{ t.cvss }}</strong>
                    </div>
                    <div class="metric-tag-item" *ngIf="t.epss">
                      <span class="metric-lbl">EPSS:</span>
                      <strong class="metric-val text-cyan">{{ t.epss }}</strong>
                    </div>
                  </div>

                  <!-- GAPS -->
                  <div class="tb-col tb-gaps">
                    <div class="gap-stat-block">
                      <span class="gap-count text-red">{{ getOpenGapCount(t) }}</span>
                      <span class="gap-sub">Open Gaps</span>
                    </div>
                  </div>
                </div>

                <!-- EMPTY STATE -->
                <div *ngIf="filteredModalThreats.length === 0" class="modal-empty-state">
                  <div class="empty-icon">🔍</div>
                  <div class="empty-text">No vulnerabilities match the selected filters or search criteria.</div>
                  <button type="button" class="btn-clear-modal-filters" (click)="modalVerdictFilter = 'ALL'; modalSearchQuery = ''">
                    Reset Filters
                  </button>
                </div>
              </div>
            </div>
          </div>

        </div>
      </div>
      </div> <!-- end tr-view-board-content -->

      <!-- 2. HIT LIST VIEW -->
      <div *ngIf="activeMainView === 'hitlist'" class="tr-view-hitlist-content">
        

        <!-- VERDICT SUMMARY TILES + GLOBAL EXPORTERS -->
        <div class="hl-band">
          <button
            *ngFor="let v of hitlistVerdictOrder"
            type="button"
            class="hl-tile"
            [class.off]="getHitlistGroup(v).length === 0"
            [class.active-tile]="hitlistFilterVerdict === v"
            [style.--rc]="getVerdictColor(v)"
            [title]="getVerdictAction(v)"
            (click)="setHitlistVerdictFilter(hitlistFilterVerdict === v ? 'ALL' : v)"
          >
            <b>{{ getHitlistGroup(v).length }}</b>
            <span>{{ getVerdictLabel(v) }}</span>
          </button>

          <div class="hl-grow"></div>

          <div class="hl-gact-group">
            <!-- Option 1: Copy all IOCs -->
            <button
              type="button"
              class="hl-gbtn hl-btn-action"
              (click)="copyAllIocs()"
              title="Copy all IOCs"
            >
              <svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                <rect x="9" y="9" width="13" height="13" rx="2" ry="2"></rect>
                <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"></path>
              </svg>
              <span>Copy</span>
            </button>

            <!-- Option 2: Automate with dropdown -->
            <div class="hl-btn-menu-rel">
              <button
                type="button"
                class="hl-gbtn hl-btn-action"
                (click)="toggleMenu('global_auto', $event)"
                title="Automate all IOCs to security platform"
              >
                <svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                  <polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"></polygon>
                </svg>
                <span>Automate ▾</span>
              </button>
              <div *ngIf="activeMenuId === 'global_auto'" class="hl-pop">
                <div class="hl-pop-header">Target Platform</div>
                <button *ngFor="let plat of automatePlatforms" type="button" (click)="automatePlatform(plat); toggleMenu('global_auto')">
                  {{ plat }}
                </button>
              </div>
            </div>

            <!-- Option 3: Download with dropdown -->
            <div class="hl-btn-menu-rel">
              <button
                type="button"
                class="hl-gbtn hl-btn-action"
                (click)="toggleMenu('global_dl', $event)"
                title="Download all IOCs"
              >
                <svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                  <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"></path>
                  <polyline points="7 10 12 15 17 10"></polyline>
                  <line x1="12" y1="15" x2="12" y2="3"></line>
                </svg>
                <span>Download ▾</span>
              </button>
              <div *ngIf="activeMenuId === 'global_dl'" class="hl-pop">
                <div class="hl-pop-header">Format</div>
                <button type="button" (click)="downloadIocs('txt'); toggleMenu('global_dl')">Plain text (.txt)</button>
                <button type="button" (click)="downloadIocs('csv'); toggleMenu('global_dl')">CSV (.csv)</button>
                <button type="button" (click)="downloadIocs('stix'); toggleMenu('global_dl')">STIX 2.1 (.json)</button>
              </div>
            </div>
          </div>
        </div>

        <!-- VERDICT FILTER PILLS BAR -->
        <div class="hl-filters-bar">
          <div class="hl-verdict-pills">
            <button
              type="button"
              class="hl-filter-pill pill-all"
              [class.active]="hitlistFilterVerdict === 'ALL'"
              (click)="setHitlistVerdictFilter('ALL')"
            >
              <span class="pill-dot dot-all"></span>
              <span>ALL THREATS</span>
              <span class="pill-count">{{ hitlistData.items.length }}</span>
            </button>
            <button
              *ngFor="let v of hitlistVerdictOrder"
              type="button"
              class="hl-filter-pill"
              [class.active]="hitlistFilterVerdict === v"
              [style.--rc]="getVerdictColor(v)"
              (click)="setHitlistVerdictFilter(v)"
            >
              <span class="pill-dot" [style.background]="getVerdictColor(v)"></span>
              <span>{{ getVerdictLabel(v) }}</span>
              <span class="pill-count">{{ getHitlistGroup(v).length }}</span>
            </button>
          </div>
        </div>

        <!-- SUMMARY LINE & PAGE SIZE SELECTOR -->
        <div class="hl-sumline">
          <div class="hl-sum-stats">
            <b id="hl-targets">{{ getActiveTargetsCount() }}</b> block targets ·
            <b id="hl-iocs">{{ getActiveIocCount(null) }}</b> IOCs ready to push ·
            <span id="hl-donecount">{{ blockedThreatIds.size }} not applicable</span>
          </div>

          <div class="hl-pagesize-wrapper">
            <span>Per page:</span>
            <select class="hl-pagesize-select" [(ngModel)]="hitlistPageSize" (change)="onPageSizeChange()">
              <option [ngValue]="5">5</option>
              <option [ngValue]="10">10</option>
              <option [ngValue]="0">All</option>
            </select>
          </div>
        </div>

        <!-- PAGINATED HIT LIST CARDS -->
        <div class="hl-cards-list" *ngIf="getFilteredHitlistItems().length > 0">
          <div
            *ngFor="let it of getPaginatedHitlistItems()"
            class="hl-card"
            [class.hl-done]="isThreatBlocked(it.id)"
            [style.--rc]="getVerdictColor(getHitlistVerdict(it.rung))"
          >
            <!-- CARD VERDICT HEADER STRIP -->
            <div class="hl-card-verdict-strip" [style.--rc]="getVerdictColor(getHitlistVerdict(it.rung))">
              <span class="hl-vpill">{{ getVerdictLabel(getHitlistVerdict(it.rung)) }}</span>
              <span class="hl-sec-act">{{ getVerdictAction(getHitlistVerdict(it.rung)) }}</span>
            </div>

            <!-- BAND 1: EXPOSURE -->
            <div class="hl-bnd">
              <div class="hl-bl">
                EXPOSURE
                <span class="hl-seg" [class.na]="isThreatBlocked(it.id)" role="group">
                  <button
                    type="button"
                    class="hl-segb app"
                    [class.sel]="!isThreatBlocked(it.id)"
                    (click)="setThreatApplicable(it.id, true)"
                  >
                    Applicable
                  </button>
                  <button
                    type="button"
                    class="hl-segb nab"
                    [class.sel]="isThreatBlocked(it.id)"
                    (click)="setThreatApplicable(it.id, false)"
                  >
                    Not applicable
                  </button>
                </span>
              </div>
              <div class="hl-b1">
                <span class="hl-kind">{{ it.kind === 'CVE' ? 'CVE' : (it.kind === 'Technique' ? 'Technique' : 'Threat actor') }}</span>
                <b class="hl-id">{{ it.id }}</b>
                <span class="hl-title">{{ it.title || '' }}</span>
              </div>
            </div>

            <!-- BAND 2: APPLICABILITY -->
            <div class="hl-bnd">
              <div class="hl-bl">APPLICABILITY</div>
              <div class="hl-b2-stack">
                <div class="hl-b2-item">
                  <span class="hl-b2-lbl">Matching assets:</span>
                  <b>{{ it.assets?.count || 0 }}</b>
                </div>
                <div class="hl-b2-item">
                  <span class="hl-b2-lbl">Active indicators:</span>
                  <b>{{ getActiveIocCount(it) }} IOCs</b>
                </div>
                <div class="hl-b2-item hl-b2-status-row" *ngIf="it.exploited || it.ransom">
                  <span class="hl-b2-lbl">Status:</span>
                  <span *ngIf="it.exploited" class="hl-tag hl-exp">actively exploited</span>
                  <span *ngIf="it.ransom" class="hl-tag hl-rw">ransomware</span>
                </div>
              </div>
              <div class="hl-fix" *ngIf="it.remediate">
                <i>Fix</i> <b>{{ it.remediate.root }}</b>
              </div>
            </div>

            <!-- BAND 3: BLOCK LIST & MALWARE SUB-CARDS -->
            <div class="hl-bnd">
              <div class="hl-bl">
                BLOCK LIST —
                <span class="hl-blcount">
                  {{ getActiveMalwareCount(it) }} {{ getActiveMalwareCount(it) === 1 ? 'target' : 'targets' }} · {{ getActiveIocCount(it) }} IOCs
                </span>

                <span *ngIf="it.block_sources && it.block_sources.length > 0" class="hl-itemacts">
                  <!-- 1. COPY BUTTON -->
                  <button
                    type="button"
                    class="hl-b hl-btn-action-sm"
                    (click)="copyItemIocs(it)"
                    title="Copy IOCs ({{ getActiveIocCount(it) }})"
                  >
                    <svg viewBox="0 0 24 24" width="12" height="12" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                      <rect x="9" y="9" width="13" height="13" rx="2" ry="2"></rect>
                      <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"></path>
                    </svg>
                    <span>Copy</span>
                  </button>

                  <!-- 2. AUTOMATE BUTTON (WITH DROPDOWN) -->
                  <div class="hl-btn-menu-rel">
                    <button
                      type="button"
                      class="hl-b hl-btn-action-sm"
                      (click)="toggleMenu('item_auto_' + it.id, $event)"
                      title="Automate IOCs to defense platform"
                    >
                      <svg viewBox="0 0 24 24" width="12" height="12" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                        <polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"></polygon>
                      </svg>
                      <span>Automate ▾</span>
                    </button>
                    <div *ngIf="activeMenuId === 'item_auto_' + it.id" class="hl-pop">
                      <div class="hl-pop-header">Target Platform</div>
                      <button *ngFor="let plat of automatePlatforms" type="button" (click)="automateItemPlatform(it, plat); toggleMenu('item_auto_' + it.id)">
                        {{ plat }}
                      </button>
                    </div>
                  </div>

                  <!-- 3. DOWNLOAD BUTTON (WITH DROPDOWN) -->
                  <div class="hl-btn-menu-rel">
                    <button
                      type="button"
                      class="hl-b hl-btn-action-sm"
                      (click)="toggleMenu('item_dl_' + it.id, $event)"
                      title="Download IOCs"
                    >
                      <svg viewBox="0 0 24 24" width="12" height="12" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                        <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"></path>
                        <polyline points="7 10 12 15 17 10"></polyline>
                        <line x1="12" y1="15" x2="12" y2="3"></line>
                      </svg>
                      <span>Download ▾</span>
                    </button>
                    <div *ngIf="activeMenuId === 'item_dl_' + it.id" class="hl-pop">
                      <div class="hl-pop-header">Format</div>
                      <button type="button" (click)="downloadItemIocs(it, 'txt'); toggleMenu('item_dl_' + it.id)">Plain text (.txt)</button>
                      <button type="button" (click)="downloadItemIocs(it, 'csv'); toggleMenu('item_dl_' + it.id)">CSV (.csv)</button>
                      <button type="button" (click)="downloadItemIocs(it, 'stix'); toggleMenu('item_dl_' + it.id)">STIX 2.1 (.json)</button>
                    </div>
                  </div>
                </span>
              </div>

              <div class="hl-mcs">
                <ng-container *ngIf="it.block_sources && it.block_sources.length > 0; else noSrcTpl">
                  <div
                    *ngFor="let s of getPaginatedMalware(it)"
                    class="hl-mc"
                    [class.hl-mdone]="isMalwareBlocked(s.name)"
                  >
                    <!-- Row 1: Malware Name, Applicable Toggle -->
                    <div class="hl-mc-row hl-mc-header-row">
                      <div class="hl-mc-title-group">
                        <span class="hl-dot"></span>
                        <b class="hl-mc-name">{{ s.name }}</b>
                      </div>
                      <span class="hl-seg" [class.na]="isMalwareBlocked(s.name)" role="group">
                        <button
                          type="button"
                          class="hl-segb app"
                          [class.sel]="!isMalwareBlocked(s.name)"
                          (click)="setMalwareApplicable(s.name, true)"
                        >
                          Applicable
                        </button>
                        <button
                          type="button"
                          class="hl-segb nab"
                          [class.sel]="isMalwareBlocked(s.name)"
                          (click)="setMalwareApplicable(s.name, false)"
                        >
                          Not applicable
                        </button>
                      </span>
                    </div>

                    <!-- Row 2: Threat Actor -->
                    <div class="hl-mc-row">
                      <span class="hl-mc-lbl">Threat actor:</span>
                      <span class="hl-mc-val">
                        <ng-container *ngIf="s.actors_c && s.actors_c.length > 0; else noActorsTpl">
                          <span *ngFor="let a of s.actors_c; let last = last">
                            {{ a.n }}
                            <span *ngIf="a.cc" [innerHTML]="getFlagSvg(a.cc)"></span>
                            <span *ngIf="a.cc" class="hl-flag-cc"> {{ a.cc }}</span>{{ last ? '' : ', ' }}
                          </span>
                        </ng-container>
                        <ng-template #noActorsTpl>—</ng-template>
                      </span>
                    </div>

                    <!-- Row 3: Target Sector -->
                    <div class="hl-mc-row">
                      <span class="hl-mc-lbl">Target sector:</span>
                      <span class="hl-mc-val">{{ s.sectors && s.sectors.length > 0 ? s.sectors.join(', ') : '—' }}</span>
                    </div>

                    <!-- Row 4: Last Seen Date & Relative Calculation -->
                    <div class="hl-mc-row">
                      <span class="hl-mc-lbl">Last seen:</span>
                      <span class="hl-mc-val">{{ formatLastSeen(s.seen) }}</span>
                    </div>

                    <!-- Row 5: Source Field (shifted from Seen line to its own dedicated line) -->
                    <div class="hl-mc-row" *ngIf="s.summary || s.attribution">
                      <span class="hl-mc-lbl">Source:</span>
                      <span class="hl-mc-val">{{ s.summary || s.attribution }}</span>
                    </div>

                    <!-- Row 6: Indicators Breakdown with full words (Hashes, Domains, IP Addresses) -->
                    <div class="hl-mc-row">
                      <span class="hl-mc-lbl">Indicators:</span>
                      <span class="hl-mccnt">{{ formatIocCounts(s.counts) }}</span>
                    </div>
                  </div>

                  <!-- MALWARE PAGINATION / EXPAND TOGGLE -->
                  <div *ngIf="(it.block_sources || []).length > malwarePageSize" class="hl-malware-pagination">
                    <span class="hl-mal-page-info">
                      Showing {{ isMalwareExpandedForThreat(it.id) ? (it.block_sources || []).length : getPaginatedMalware(it).length }} of {{ (it.block_sources || []).length }} malware families
                    </span>
                    <div class="hl-mal-page-actions">
                      <button
                        type="button"
                        class="hl-mal-toggle-btn"
                        (click)="toggleMalwareExpandedForThreat(it.id)"
                      >
                        {{ isMalwareExpandedForThreat(it.id) ? 'Collapse' : 'Show all (' + (it.block_sources || []).length + ')' }}
                      </button>
                      <div *ngIf="!isMalwareExpandedForThreat(it.id)" class="hl-mal-btn-group">
                        <button
                          type="button"
                          class="hl-mal-nav-btn"
                          [disabled]="getMalwarePage(it.id) === 1"
                          (click)="prevMalwarePage(it)"
                        >
                          ‹
                        </button>
                        <span class="hl-mal-page-num">{{ getMalwarePage(it.id) }} / {{ getTotalMalwarePages(it) }}</span>
                        <button
                          type="button"
                          class="hl-mal-nav-btn"
                          [disabled]="getMalwarePage(it.id) >= getTotalMalwarePages(it)"
                          (click)="nextMalwarePage(it)"
                        >
                          ›
                        </button>
                      </div>
                    </div>
                  </div>
                </ng-container>
                <ng-template #noSrcTpl>
                  <div class="hl-nosrc">No malware-attributed IOCs — remediate / detect only.</div>
                </ng-template>
              </div>
            </div>
          </div>
        </div>

        <!-- EMPTY STATE WHEN FILTER RESULTS IN 0 ITEMS -->
        <div *ngIf="getFilteredHitlistItems().length === 0" class="hl-empty-state">
          <span class="hl-empty-icon">🛡️</span>
          <div class="hl-empty-title">No Threats Match Current Filters</div>
          <div class="hl-empty-desc">There are no threats found in the selected category or all items are marked not applicable.</div>
          <button type="button" class="hl-reset-filter-btn" (click)="setHitlistVerdictFilter('ALL'); hideNotApplicable = false">
            Reset Filters
          </button>
        </div>

        <!-- MASTER BOTTOM PAGINATION BAR -->
        <div *ngIf="getFilteredHitlistItems().length > 0" class="hl-pagination-bar hl-pagination-bar-bottom">
          <span class="hl-page-info">{{ getHitlistGlobalRangeText() }}</span>
          <div class="hl-page-controls">
            <button
              type="button"
              class="hl-page-btn"
              [disabled]="getHitlistGlobalPage() === 1"
              (click)="setHitlistGlobalPage(1)"
              title="First page"
            >
              « First
            </button>
            <button
              type="button"
              class="hl-page-btn"
              [disabled]="getHitlistGlobalPage() === 1"
              (click)="prevHitlistGlobalPage()"
            >
              ‹ Prev
            </button>
            <div class="hl-page-numbers">
              <button
                *ngFor="let p of getHitlistPageNumbers()"
                type="button"
                class="hl-page-num"
                [class.active]="p === getHitlistGlobalPage()"
                (click)="setHitlistGlobalPage(p)"
              >
                {{ p }}
              </button>
            </div>
            <button
              type="button"
              class="hl-page-btn"
              [disabled]="getHitlistGlobalPage() >= getTotalHitlistPages()"
              (click)="nextHitlistGlobalPage()"
            >
              Next ›
            </button>
            <button
              type="button"
              class="hl-page-btn"
              [disabled]="getHitlistGlobalPage() >= getTotalHitlistPages()"
              (click)="setHitlistGlobalPage(getTotalHitlistPages())"
              title="Last page"
            >
              Last »
            </button>
          </div>
        </div>
      </div>

      <!-- TOAST NOTIFICATION -->
      <div id="hl-toast" [class.show]="isToastVisible">{{ toastMessage }}</div>
    </div>
  `,
  styles: [`
    @import url('https://fonts.googleapis.com/css2?family=Manrope:wght@300;400;500;600;700;800&display=swap');

    :host {
      display: block;
      width: 100%;
      color: #f1f5f9;
      font-family: 'Manrope', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
    }

    *, *::before, *::after {
      font-family: 'Manrope', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
    }

    .threat-radar-container {
      background: rgba(0, 0, 0, 0.55);
      border: 1px solid rgba(0, 229, 255, 0.18);
      border-radius: 20px;
      box-shadow: 0 20px 50px rgba(0, 0, 0, 0.5), inset 0 0 0 1px rgba(255, 255, 255, 0.04);
      padding: 22px;
      margin: 0 auto;
      max-width: 1540px;
      position: relative;
    }

    /* TOP BAR */
    .tr-top-bar {
      display: flex;
      justify-content: space-between;
      align-items: center;
      flex-wrap: wrap;
      gap: 16px;
      padding-bottom: 18px;
      border-bottom: 1px solid rgba(255, 255, 255, 0.08);
      margin-bottom: 20px;
    }

    .tr-title-group {
      display: flex;
      flex-direction: column;
      gap: 4px;
    }

    .tr-badge-live {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      font-size: 11px;
      font-weight: 800;
      letter-spacing: 0.08em;
      color: #00e5ff;
      background: rgba(0, 229, 255, 0.1);
      border: 1px solid rgba(0, 229, 255, 0.3);
      border-radius: 999px;
      padding: 3px 10px;
      width: fit-content;
    }

    .live-indicator {
      width: 6px;
      height: 6px;
      border-radius: 50%;
      background: #00e5ff;
      box-shadow: 0 0 8px #00e5ff;
      animation: blink-live 1.5s infinite;
    }

    @keyframes blink-live {
      0%, 100% { opacity: 1; transform: scale(1); }
      50% { opacity: 0.3; transform: scale(0.8); }
    }

    .tr-main-title {
      font-size: 21px;
      font-weight: 800;
      color: #ffffff;
      margin: 0;
      letter-spacing: -0.01em;
    }

    .tr-top-right-group {
      display: flex;
      align-items: center;
      gap: 14px;
      flex-wrap: wrap;
    }

    .tr-top-metrics {
      display: flex;
      align-items: center;
      gap: 12px;
      flex-wrap: wrap;
    }

    .top-metric-chip {
      background: rgba(15, 23, 42, 0.8);
      border: 1px solid rgba(255, 255, 255, 0.1);
      border-radius: 12px;
      padding: 8px 14px;
      display: flex;
      flex-direction: column;
      align-items: center;
      min-width: 90px;
    }

    .metric-val {
      font-size: 16px;
      font-weight: 800;
      line-height: 1.2;
    }

    .metric-lbl {
      font-size: 10px;
      font-weight: 700;
      color: #94a3b8;
      text-transform: uppercase;
      letter-spacing: 0.04em;
    }

    .text-red { color: #ff6b6b; }
    .text-amber { color: #f59e0b; }
    .text-cyan { color: #00e5ff; }
    .text-slate { color: #94a3b8; }

    /* ROW 1: TOP DUO ROW (FUNNEL LEFT + MATCH x EXPOSURE MATRIX RIGHT) */
    .tr-top-duo-row {
      display: grid;
      grid-template-columns: 1.15fr 1fr;
      gap: 20px;
      align-items: stretch;
      margin-bottom: 22px;
    }

    .tr-top-duo-row .funnel-container-card,
    .tr-top-duo-row .matrix-container-card {
      margin-bottom: 0;
      height: 100%;
      display: flex;
      flex-direction: column;
    }

    .tr-top-duo-row .funnel-flow-wrapper,
    .tr-top-duo-row .matrix-svg-wrapper {
      flex: 1;
      display: flex;
      flex-direction: column;
      justify-content: center;
    }

    @media (max-width: 1100px) {
      .tr-top-duo-row {
        grid-template-columns: 1fr;
      }
    }

    /* 1. FILTRATION FUNNEL CONTAINER CARD */
    .funnel-container-card {
      background: rgba(15, 23, 42, 0.75);
      border: 1px solid rgba(0, 229, 255, 0.22);
      border-radius: 16px;
      padding: 16px 20px;
      box-shadow: 0 10px 30px rgba(0, 0, 0, 0.4);
    }

    .funnel-card-header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      flex-wrap: wrap;
      gap: 12px;
      margin-bottom: 12px;
      padding-bottom: 10px;
      border-bottom: 1px solid rgba(255, 255, 255, 0.06);
    }

    .funnel-header-left {
      display: flex;
      align-items: center;
      gap: 10px;
    }

    .funnel-step-badge {
      width: 26px;
      height: 26px;
      border-radius: 8px;
      background: #0b1322;
      border: 1px solid rgba(0, 229, 255, 0.4);
      color: #00e5ff;
      font-weight: 800;
      font-size: 13px;
      display: grid;
      place-items: center;
      box-shadow: 0 0 10px rgba(0, 229, 255, 0.2);
    }

    .funnel-title-group {
      display: flex;
      flex-direction: column;
    }

    .funnel-title {
      font-size: 15px;
      font-weight: 800;
      color: #ffffff;
      margin: 0;
      letter-spacing: 0.02em;
    }

    .funnel-subtitle {
      font-size: 11px;
      color: #94a3b8;
      font-family: monospace;
    }

    .funnel-global-pool-chip {
      font-family: monospace;
      font-size: 11px;
      color: #00e5ff;
      background: rgba(0, 229, 255, 0.08);
      border: 1px solid rgba(0, 229, 255, 0.25);
      border-radius: 20px;
      padding: 3px 10px;
      display: inline-flex;
      align-items: center;
      gap: 6px;
    }

    .dot-indicator {
      width: 6px;
      height: 6px;
      border-radius: 50%;
      background: #00e5ff;
    }

    .funnel-flow-wrapper {
      display: flex;
      flex-direction: column;
      gap: 5px;
      max-width: 500px;
      margin: 0 auto;
      width: 100%;
    }

    .funnel-step-item {
      display: grid;
      grid-template-columns: 1fr 180px 1fr;
      align-items: center;
      min-height: 44px;
      border-radius: 6px;
      transition: background 0.15s ease;
      gap: 10px;
      width: 100%;
    }

    .funnel-step-item:hover {
      background: rgba(255, 255, 255, 0.03);
    }

    .f-info-col {
      display: flex;
      flex-direction: column;
      justify-content: center;
      text-align: right;
      padding-right: 4px;
      min-width: 0;
    }

    .f-step-num {
      font-family: monospace;
      font-size: 8.5px;
      color: #64748b;
      font-weight: 700;
      letter-spacing: 0.05em;
      text-transform: uppercase;
      white-space: nowrap;
    }

    .f-step-title {
      font-size: 11.5px;
      color: #f1f5f9;
      font-weight: 600;
      line-height: 1.2;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }

    .f-badge-col {
      display: flex;
      align-items: center;
      justify-content: flex-start;
      padding-left: 4px;
    }

    .f-percent-badge {
      font-family: monospace;
      font-size: 9.5px;
      color: #00e5ff;
      background: rgba(0, 229, 255, 0.1);
      border: 1px solid rgba(0, 229, 255, 0.25);
      border-radius: 4px;
      padding: 1px 6px;
      font-weight: 700;
      white-space: nowrap;
    }

    .f-percent-badge.f-baseline {
      color: #94a3b8;
      border-color: rgba(148, 163, 184, 0.25);
      background: rgba(148, 163, 184, 0.08);
    }

    .f-shape-col {
      position: relative;
      border-radius: 6px;
      overflow: hidden;
      width: 180px;
      height: 40px;
      margin: 0 auto;
    }

    .f-shape-poly {
      position: absolute;
      inset: 0;
      border-radius: 4px;
      box-shadow: inset 0 0 12px rgba(0, 0, 0, 0.4);
    }

    .f-shape-count {
      position: relative;
      z-index: 2;
      display: grid;
      place-items: center;
      height: 100%;
      font-size: 14.5px;
      font-weight: 800;
      color: #ffffff;
      font-variant-numeric: tabular-nums;
      text-shadow: 0 1px 3px rgba(0,0,0,0.8);
      letter-spacing: 0.02em;
    }

    /* 2. MATCH × EXPOSURE MATRIX CARD */
    .matrix-container-card {
      background: rgba(15, 23, 42, 0.75);
      border: 1px solid rgba(0, 229, 255, 0.25);
      border-radius: 16px;
      padding: 16px 20px;
      box-shadow: 0 10px 30px rgba(0, 0, 0, 0.4);
    }

    .matrix-card-header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      flex-wrap: wrap;
      gap: 10px;
      margin-bottom: 10px;
      padding-bottom: 10px;
      border-bottom: 1px solid rgba(255, 255, 255, 0.06);
    }

    .matrix-header-left {
      display: flex;
      align-items: center;
      gap: 8px;
    }

    .matrix-badge {
      width: 26px;
      height: 26px;
      border-radius: 8px;
      background: #0b1322;
      border: 1px solid rgba(0, 229, 255, 0.4);
      color: #00e5ff;
      font-weight: 800;
      font-size: 13px;
      display: grid;
      place-items: center;
      box-shadow: 0 0 10px rgba(0, 229, 255, 0.2);
    }

    .matrix-title-group {
      display: flex;
      flex-direction: column;
    }

    .matrix-title {
      font-size: 15px;
      font-weight: 800;
      color: #ffffff;
      margin: 0;
      letter-spacing: 0.02em;
    }

    .matrix-subtitle {
      font-size: 11px;
      color: #94a3b8;
      font-family: monospace;
    }

    .active-cell-badge {
      font-family: monospace;
      font-size: 10.5px;
      color: #00e5ff;
      background: rgba(0, 229, 255, 0.1);
      border: 1px solid rgba(0, 229, 255, 0.3);
      border-radius: 6px;
      padding: 2px 8px;
    }

    .matrix-svg-wrapper {
      width: 100%;
      max-width: 540px;
      margin: 0 auto;
    }

    .matrix-svg {
      width: 100%;
      height: auto;
      display: block;
    }

    .mx-reg-lbl {
      letter-spacing: 0.05em;
    }

    .mx-reg-count {
      font-variant-numeric: tabular-nums;
    }

    .matrix-footnote {
      display: flex;
      align-items: center;
      gap: 6px;
      font-size: 10px;
      color: #94a3b8;
      font-family: monospace;
      margin-top: 6px;
      line-height: 1.4;
    }

    .info-icon {
      color: #00e5ff;
    }

    /* ROW 2: MAIN SPLIT WORKSPACE (EQUAL 50/50 WIDTH FOR RADAR & PRIORITY QUEUE) */
    .tr-split-workspace {
      display: grid;
      grid-template-columns: repeat(2, minmax(0, 1fr));
      gap: 22px;
      align-items: stretch;
    }

    @media (max-width: 1180px) {
      .tr-split-workspace {
        grid-template-columns: 1fr;
      }
    }

    /* RADAR SCOPE (LEFT) */
    .tr-radar-col {
      display: flex;
      flex-direction: column;
    }

    .radar-card-inner {
      background: rgba(15, 23, 42, 0.7);
      border: 1px solid rgba(0, 229, 255, 0.25);
      border-radius: 16px;
      padding: 16px;
      box-shadow: 0 10px 30px rgba(0, 0, 0, 0.4);
    }

    .radar-hud-header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      font-family: monospace;
      font-size: 10px;
      letter-spacing: 0.06em;
      color: #94a3b8;
      border-bottom: 1px solid rgba(255, 255, 255, 0.08);
      padding-bottom: 8px;
      margin-bottom: 12px;
    }

    .hud-status {
      display: flex;
      align-items: center;
      gap: 6px;
      color: #00e5ff;
      font-weight: 700;
    }

    .hud-dot {
      width: 6px;
      height: 6px;
      border-radius: 50%;
      background: #00e5ff;
      box-shadow: 0 0 6px #00e5ff;
    }

    .hud-targets {
      color: #ff6b6b;
      font-weight: 800;
    }

    .radar-svg-wrapper {
      position: relative;
      width: 100%;
      max-width: 420px;
      margin: 0 auto;
      aspect-ratio: 1 / 1;
    }

    .radar-svg {
      width: 100%;
      height: 100%;
      display: block;
    }

    .svg-ring-lbl {
      font-family: monospace;
      font-size: 7.5px;
      font-weight: 800;
      letter-spacing: 0.05em;
    }

    .act-lbl { fill: #ff6b6b; }
    .attend-lbl { fill: #f59e0b; }
    .watch-lbl { fill: #00e5ff; }
    .monitor-lbl { fill: #94a3b8; }

    .blip-group {
      cursor: pointer;
      transition: transform 0.15s ease;
    }

    .blip-group:hover .blip-circle {
      stroke: #00e5ff;
      stroke-width: 2.2;
      filter: drop-shadow(0 0 6px #00e5ff);
    }

    .blip-circle {
      transition: all 0.2s ease;
    }

    .blip-hover-tag {
      opacity: 0;
      pointer-events: none;
      transition: opacity 0.15s ease;
    }

    .blip-group:hover .blip-hover-tag {
      opacity: 1;
    }

    .blip-tag-bg {
      fill: #060d19;
      stroke: #00e5ff;
      stroke-width: 0.8;
      filter: drop-shadow(0 2px 6px rgba(0, 0, 0, 0.8));
    }

    .blip-tag-text {
      fill: #00e5ff;
      font-family: monospace;
      font-size: 8px;
      font-weight: 700;
    }

    .radar-scope-caption {
      display: flex;
      align-items: center;
      justify-content: center;
      gap: 6px;
      font-size: 11px;
      color: #94a3b8;
      margin-top: 10px;
      font-family: monospace;
    }

    .crosshair-icon {
      color: #00e5ff;
      font-weight: 800;
    }

    /* SUMMARY COLUMN & PRIORITY QUEUE */
    .tr-summary-col {
      display: flex;
      flex-direction: column;
    }

    .summary-card-inner {
      background: rgba(15, 23, 42, 0.7);
      border: 1px solid rgba(0, 229, 255, 0.25);
      border-radius: 16px;
      padding: 18px;
      box-shadow: 0 10px 30px rgba(0, 0, 0, 0.4);
      display: flex;
      flex-direction: column;
      gap: 16px;
    }

    /* NESTED FILTER CONTROLS BAR WITH FIXED-HEIGHT SCROLLABLE CUSTOM DROPDOWNS */
    .filter-controls-bar {
      display: flex;
      align-items: flex-end;
      gap: 12px;
      background: rgba(15, 23, 42, 0.7);
      border: 1px solid rgba(255, 255, 255, 0.08);
      border-radius: 12px;
      padding: 10px 14px;
      flex-wrap: wrap;
      position: relative;
      z-index: 50;
    }

    .filter-group {
      display: flex;
      flex-direction: column;
      gap: 5px;
      flex: 1;
      min-width: 170px;
    }

    .filter-label {
      font-size: 10.5px;
      font-weight: 800;
      color: #94a3b8;
      text-transform: uppercase;
      letter-spacing: 0.05em;
    }

    .custom-select-wrap {
      position: relative;
      width: 100%;
    }

    .custom-select-trigger {
      width: 100%;
      background: #0b1322;
      border: 1px solid rgba(0, 229, 255, 0.3);
      border-radius: 8px;
      padding: 7px 12px;
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
      cursor: pointer;
      outline: none;
      transition: all 0.18s ease;
      text-align: left;
      min-height: 36px;
      font-family: inherit;
    }

    .custom-select-trigger:hover,
    .custom-select-trigger.active-trigger {
      border-color: #00e5ff;
      background: #0e192c;
      box-shadow: 0 0 10px rgba(0, 229, 255, 0.25);
    }

    .trigger-text {
      font-size: 12.5px;
      font-weight: 600;
      color: #ffffff;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
      display: flex;
      align-items: center;
      gap: 6px;
    }

    .opt-icon-prefix {
      font-size: 13px;
      flex-shrink: 0;
    }

    .trigger-chevron {
      font-size: 9px;
      color: #00e5ff;
      transition: transform 0.2s ease;
      flex-shrink: 0;
    }

    .trigger-chevron.rotated {
      transform: rotate(180deg);
    }

    /* FIXED HEIGHT AND ISOLATED SCROLL PANEL */
    .custom-dropdown-panel {
      position: absolute;
      top: calc(100% + 5px);
      left: 0;
      right: 0;
      min-width: 220px;
      max-height: 220px;
      overflow-y: auto;
      overscroll-behavior: contain;
      background: #060d19;
      border: 1px solid rgba(0, 229, 255, 0.4);
      border-radius: 10px;
      box-shadow: 0 16px 36px rgba(0, 0, 0, 0.9), 0 0 20px rgba(0, 229, 255, 0.18);
      z-index: 1000;
      padding: 5px;
      display: flex;
      flex-direction: column;
      gap: 2px;
      animation: fadeIn 0.15s ease;
      scrollbar-width: thin;
      scrollbar-color: rgba(0, 229, 255, 0.4) rgba(15, 23, 42, 0.8);
    }

    .custom-dropdown-panel::-webkit-scrollbar {
      width: 5px;
    }

    .custom-dropdown-panel::-webkit-scrollbar-track {
      background: rgba(15, 23, 42, 0.8);
      border-radius: 4px;
    }

    .custom-dropdown-panel::-webkit-scrollbar-thumb {
      background: rgba(0, 229, 255, 0.35);
      border-radius: 4px;
      transition: background 0.15s ease;
    }

    .custom-dropdown-panel::-webkit-scrollbar-thumb:hover {
      background: #00e5ff;
      box-shadow: 0 0 6px rgba(0, 229, 255, 0.8);
    }

    .dropdown-option {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
      padding: 8px 10px;
      border-radius: 6px;
      cursor: pointer;
      transition: all 0.12s ease;
    }

    .dropdown-option:hover {
      background: rgba(0, 112, 185, 0.35);
    }

    .dropdown-option.selected-opt {
      background: rgba(0, 229, 255, 0.15);
      border: 1px solid rgba(0, 229, 255, 0.3);
    }

    .dropdown-item-details {
      display: flex;
      flex-direction: column;
      gap: 1px;
    }

    .opt-name {
      font-size: 12px;
      font-weight: 700;
      color: #ffffff;
      display: flex;
      align-items: center;
      gap: 6px;
    }

    .opt-sub {
      font-size: 10px;
      color: #94a3b8;
      padding-left: 20px;
    }

    .opt-check {
      color: #00e5ff;
      font-weight: 800;
      font-size: 12px;
    }

    /* RIGHT-ALIGNED RESET FILTER ICON BUTTON (ICON ONLY) */
    .btn-reset-icon {
      margin-left: auto;
      align-self: flex-end;
      width: 36px;
      height: 36px;
      border-radius: 8px;
      background: rgba(15, 23, 42, 0.9);
      border: 1px solid rgba(255, 255, 255, 0.12);
      color: #94a3b8;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      cursor: pointer;
      transition: all 0.2s cubic-bezier(0.16, 1, 0.3, 1);
      flex-shrink: 0;
    }

    .btn-reset-icon:hover {
      background: rgba(0, 112, 185, 0.3);
      border-color: #00e5ff;
      color: #00e5ff;
      box-shadow: 0 0 12px rgba(0, 229, 255, 0.35);
      transform: rotate(-45deg);
    }

    .btn-reset-icon.has-active-filters {
      border-color: rgba(0, 229, 255, 0.5);
      color: #00e5ff;
      background: rgba(0, 229, 255, 0.1);
    }

    /* CATALOG SECTION */
    .catalog-section {
      display: flex;
      flex-direction: column;
      gap: 10px;
    }

    .catalog-head {
      display: flex;
      justify-content: space-between;
      align-items: center;
      flex-wrap: wrap;
      gap: 8px;
    }

    .catalog-head-left {
      display: flex;
      align-items: center;
      gap: 8px;
      flex-wrap: wrap;
    }

    .section-micro-heading {
      font-size: 10.5px;
      font-weight: 800;
      color: #64748b;
      letter-spacing: 0.06em;
      text-transform: uppercase;
    }

    .active-scope-badge {
      font-size: 10px;
      font-weight: 800;
      padding: 1px 7px;
      border-radius: 4px;
      background: rgba(0, 229, 255, 0.12);
      border: 1px solid rgba(0, 229, 255, 0.3);
      color: #00e5ff;
    }

    .catalog-scroll-list {
      max-height: 380px;
      overflow-y: auto;
      display: flex;
      flex-direction: column;
      gap: 8px;
      padding-right: 4px;
    }

    .catalog-scroll-list::-webkit-scrollbar {
      width: 5px;
    }

    .catalog-scroll-list::-webkit-scrollbar-track {
      background: rgba(15, 23, 42, 0.6);
      border-radius: 4px;
    }

    .catalog-scroll-list::-webkit-scrollbar-thumb {
      background: rgba(0, 229, 255, 0.25);
      border-radius: 4px;
    }

    .catalog-item {
      background: #060b14;
      border: 1px solid rgba(255, 255, 255, 0.08);
      border-radius: 10px;
      padding: 10px 14px;
      display: flex;
      justify-content: space-between;
      align-items: center;
      gap: 12px;
      cursor: pointer;
      transition: all 0.15s ease;
    }

    .catalog-item:hover,
    .catalog-item.catalog-item-active {
      border-color: #00e5ff;
      background: #0c1626;
      box-shadow: 0 4px 16px rgba(0, 229, 255, 0.15);
      transform: translateX(2px);
    }

    .item-left {
      display: flex;
      flex-direction: column;
      gap: 4px;
      min-width: 0;
    }

    .item-tag-row {
      display: flex;
      align-items: center;
      gap: 6px;
      flex-wrap: wrap;
    }

    .sev-badge {
      font-size: 9.5px;
      font-weight: 800;
      padding: 1px 6px;
      border-radius: 4px;
      text-transform: uppercase;
      letter-spacing: 0.04em;
    }

    .sev-critical { background: rgba(220, 38, 38, 0.2); color: #f87171; border: 1px solid rgba(239, 68, 68, 0.4); }
    .sev-high { background: rgba(217, 119, 6, 0.2); color: #fbbf24; border: 1px solid rgba(245, 158, 11, 0.4); }
    .sev-medium { background: rgba(59, 130, 246, 0.2); color: #60a5fa; border: 1px solid rgba(59, 130, 246, 0.4); }
    .sev-low { background: rgba(148, 163, 184, 0.2); color: #cbd5e1; border: 1px solid rgba(148, 163, 184, 0.4); }

    .verdict-badge {
      font-size: 9.5px;
      font-weight: 800;
      padding: 1px 6px;
      border-radius: 4px;
      text-transform: uppercase;
      letter-spacing: 0.04em;
    }

    .v-act { background: rgba(192, 57, 43, 0.2); color: #ff6b6b; border: 1px solid rgba(237, 85, 101, 0.4); }
    .v-attend { background: rgba(181, 115, 30, 0.2); color: #f59e0b; border: 1px solid rgba(245, 158, 11, 0.4); }
    .v-watch { background: rgba(46, 108, 164, 0.2); color: #38bdf8; border: 1px solid rgba(0, 229, 255, 0.4); }
    .domain-badge {
      font-size: 10.5px;
      color: #38bdf8;
      background: rgba(14, 165, 233, 0.12);
      border: 1px solid rgba(14, 165, 233, 0.35);
      border-radius: 4px;
      padding: 2px 7px;
      font-weight: 600;
      display: inline-flex;
      align-items: center;
      gap: 5px;
    }

    .intel-feeds-bar-below-legend {
      margin-top: 10px;
      padding: 9px 16px;
      background: rgba(15, 23, 42, 0.5);
      border: 1px solid rgba(255, 255, 255, 0.05);
      border-radius: 8px;
    }

    .intel-feeds-inner {
      display: flex;
      align-items: center;
      gap: 10px;
      flex-wrap: wrap;
      font-size: 11px;
      font-family: monospace;
    }

    .intel-feeds-title {
      color: #94a3b8;
      font-weight: 700;
      text-transform: uppercase;
      letter-spacing: 0.05em;
    }

    .intel-feeds-links {
      display: flex;
      align-items: center;
      gap: 8px;
      flex-wrap: wrap;
    }

    .intel-feed-link {
      color: #00e5ff;
      text-decoration: none;
      transition: color 0.15s ease;
    }

    .intel-feed-link:hover {
      color: #ffffff;
      text-decoration: underline;
    }

    .intel-feed-sep {
      color: rgba(255, 255, 255, 0.2);
    }

    .cve-pill {
      font-family: monospace;
      font-size: 10px;
      color: #00e5ff;
      background: rgba(0, 229, 255, 0.08);
      border: 1px solid rgba(0, 229, 255, 0.2);
      border-radius: 4px;
      padding: 1px 5px;
    }

    .item-title {
      font-size: 13px;
      font-weight: 700;
      color: #ffffff;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }

    .item-happening {
      font-size: 11px;
      color: #94a3b8;
      line-height: 1.35;
      display: -webkit-box;
      -webkit-line-clamp: 2;
      -webkit-box-orient: vertical;
      overflow: hidden;
    }

    .item-right {
      display: flex;
      align-items: center;
      gap: 12px;
      flex-shrink: 0;
    }

    .item-stat {
      display: flex;
      flex-direction: column;
      align-items: center;
      min-width: 44px;
    }

    .stat-num {
      font-size: 14px;
      font-weight: 800;
    }

    .stat-lbl {
      font-size: 8.5px;
      color: #64748b;
      text-transform: uppercase;
      font-weight: 700;
    }

    .item-chevron {
      color: #00e5ff;
      font-size: 16px;
      font-weight: 700;
    }

    .empty-state {
      padding: 24px;
      text-align: center;
      color: #94a3b8;
      font-size: 12px;
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 8px;
    }

    .catalog-footer-actions {
      padding-top: 10px;
      margin-top: 6px;
      border-top: 1px solid rgba(255, 255, 255, 0.06);
      display: flex;
      align-items: center;
      justify-content: flex-start;
    }

    .detbtn {
      cursor: pointer;
      color: #00e5ff;
      font-size: 11.5px;
      font-weight: 700;
      display: inline-flex;
      align-items: center;
      gap: 6px;
      background: rgba(0, 229, 255, 0.08);
      border: 1px solid rgba(0, 229, 255, 0.25);
      border-radius: 6px;
      padding: 6px 12px;
      transition: all 0.18s ease;
      user-select: none;
    }

    .detbtn:hover {
      background: rgba(0, 229, 255, 0.18);
      border-color: #00e5ff;
      color: #ffffff;
      box-shadow: 0 0 12px rgba(0, 229, 255, 0.3);
    }

    .btn-clear {
      background: rgba(0, 229, 255, 0.1);
      border: 1px solid rgba(0, 229, 255, 0.3);
      color: #00e5ff;
      border-radius: 6px;
      padding: 4px 10px;
      font-size: 11px;
      font-weight: 700;
      cursor: pointer;
    }

    /* EXPORT DROPDOWN */
    .catalog-export-wrap {
      position: relative;
    }

    .btn-export-dropdown {
      background: rgba(0, 112, 185, 0.2);
      border: 1px solid rgba(0, 229, 255, 0.3);
      color: #00e5ff;
      border-radius: 6px;
      padding: 5px 8px;
      cursor: pointer;
      display: flex;
      align-items: center;
      justify-content: center;
      transition: all 0.15s ease;
    }

    .btn-export-dropdown:hover {
      background: #0070B9;
      color: #ffffff;
      box-shadow: 0 0 10px rgba(0, 229, 255, 0.4);
    }

    .export-dropdown-menu {
      position: absolute;
      top: calc(100% + 6px);
      right: 0;
      background: #060d19;
      border: 1px solid rgba(0, 229, 255, 0.4);
      border-radius: 8px;
      box-shadow: 0 10px 30px rgba(0,0,0,0.8);
      z-index: 100;
      min-width: 230px;
      padding: 4px;
      display: flex;
      flex-direction: column;
      gap: 2px;
    }

    .export-opt-btn {
      display: flex;
      align-items: center;
      gap: 10px;
      padding: 8px 12px;
      background: transparent;
      border: none;
      border-radius: 6px;
      color: #cbd5e1;
      cursor: pointer;
      text-align: left;
      transition: all 0.15s ease;
    }

    .export-opt-btn:hover {
      background: rgba(0, 112, 185, 0.25);
      color: #ffffff;
    }

    .opt-icon { font-size: 14px; }
    .opt-text { display: flex; flex-direction: column; }
    .opt-text strong { font-size: 11.5px; color: #ffffff; }
    .opt-text small { font-size: 10px; color: #94a3b8; }

    /* FOOTER & LEGEND */
    .summary-footer-bar {
      margin-top: auto;
      border-top: 1px solid rgba(255, 255, 255, 0.06);
      padding-top: 8px;
    }

    .sources-footnote {
      font-size: 10.5px;
      color: #64748b;
      line-height: 1.5;
    }

    .sources-footnote a {
      color: #00e5ff;
      text-decoration: none;
    }

    .sources-footnote a:hover {
      text-decoration: underline;
    }

    .radar-legend-bar {
      margin-top: 18px;
      background: rgba(15, 23, 42, 0.7);
      border: 1px solid rgba(255, 255, 255, 0.08);
      border-radius: 12px;
      padding: 12px 18px;
      display: flex;
      align-items: flex-start;
      gap: 20px;
    }

    .legend-header {
      flex-shrink: 0;
      padding-top: 2px;
    }

    .legend-header .legend-title {
      font-size: 11px;
      font-weight: 800;
      color: #64748b;
      text-transform: uppercase;
      letter-spacing: 0.08em;
    }

    .legend-items-row {
      display: grid;
      grid-template-columns: repeat(4, minmax(0, 1fr));
      gap: 16px;
      flex: 1;
      width: 100%;
    }

    @media (max-width: 992px) {
      .legend-items-row {
        grid-template-columns: repeat(2, minmax(0, 1fr));
      }
    }

    @media (max-width: 576px) {
      .radar-legend-bar {
        flex-direction: column;
        gap: 10px;
      }
      .legend-items-row {
        grid-template-columns: 1fr;
      }
    }

    .legend-item {
      display: flex;
      flex-direction: column;
      gap: 3px;
      min-width: 0;
    }

    .legend-item-tag-line {
      display: flex;
      align-items: center;
      gap: 6px;
    }

    .legend-name {
      font-size: 11.5px;
      font-weight: 800;
      letter-spacing: 0.04em;
    }

    .legend-dot {
      width: 8px;
      height: 8px;
      border-radius: 50%;
      flex-shrink: 0;
    }

    .dot-critical { background: #ff6b6b; box-shadow: 0 0 6px #ff6b6b; }
    .dot-attend { background: #f59e0b; box-shadow: 0 0 6px #f59e0b; }
    .dot-operational { background: #00e5ff; box-shadow: 0 0 6px #00e5ff; }
    .dot-monitor { background: #94a3b8; }

    .legend-desc {
      color: #94a3b8;
      font-size: 10px;
      line-height: 1.35;
    }

    /* 5. DEEP-DIVE MODAL POPUP */
    .tr-modal-backdrop {
      position: fixed;
      top: 0;
      bottom: 0;
      right: 0;
      left: var(--bs-main-nav-width, 0px);
      width: calc(100vw - var(--bs-main-nav-width, 0px));
      background: rgba(0, 0, 0, 0.8);
      backdrop-filter: blur(8px);
      -webkit-backdrop-filter: blur(8px);
      z-index: 10000;
      display: flex;
      align-items: center;
      justify-content: center;
      padding: 20px;
      box-sizing: border-box;
      animation: fadeIn 0.18s ease;
      transition: left 0.25s cubic-bezier(0.4, 0, 0.2, 1), width 0.25s cubic-bezier(0.4, 0, 0.2, 1);
    }

    @keyframes fadeIn {
      from { opacity: 0; }
      to { opacity: 1; }
    }

    .tr-modal-card {
      background: #060b14;
      border: 1px solid rgba(0, 229, 255, 0.35);
      box-shadow: 0 25px 60px rgba(0, 0, 0, 0.85), 0 0 35px rgba(0, 229, 255, 0.18);
      border-radius: 20px;
      width: 100%;
      max-width: min(880px, calc(100vw - var(--bs-main-nav-width, 0px) - 40px));
      max-height: 90vh;
      display: flex;
      flex-direction: column;
      overflow: hidden;
      animation: scaleUp 0.2s cubic-bezier(0.16, 1, 0.3, 1);
      transition: max-width 0.25s cubic-bezier(0.4, 0, 0.2, 1);
    }

    @keyframes scaleUp {
      from { transform: scale(0.96); opacity: 0; }
      to { transform: scale(1); opacity: 1; }
    }

    .modal-header {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
      padding: 10px 18px;
      border-bottom: 1px solid rgba(255, 255, 255, 0.08);
      background: rgba(15, 23, 42, 0.75);
      flex-shrink: 0;
      width: 100%;
      box-sizing: border-box;
    }

    .modal-header-title-group {
      display: flex;
      align-items: center;
      min-width: 0;
      flex: 1;
      overflow: hidden;
    }

    .modal-header-cve-text {
      font-family: monospace;
      font-size: 14.5px;
      font-weight: 800;
      color: #00e5ff;
      letter-spacing: 0.02em;
    }

    .modal-header-title {
      font-size: 14.5px;
      font-weight: 800;
      color: #ffffff;
      margin: 0;
      line-height: 1.3;
      letter-spacing: -0.01em;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }

    .modal-body-tags-bar {
      display: flex;
      align-items: center;
      gap: 6px;
      flex-wrap: wrap;
      padding-bottom: 6px;
      border-bottom: 1px solid rgba(255, 255, 255, 0.06);
      flex-shrink: 0;
    }

    .modal-tabs-nav {
      display: flex;
      align-items: center;
      gap: 6px;
      border-bottom: 2px solid rgba(255, 255, 255, 0.08);
      padding-bottom: 0;
      margin-top: 0;
      margin-bottom: 2px;
      overflow-x: auto;
      flex-shrink: 0;
    }

    .modal-tab-btn {
      display: flex;
      align-items: center;
      gap: 6px;
      background: transparent;
      border: 1px solid transparent;
      border-radius: 6px 6px 0 0;
      padding: 5px 10px;
      color: #94a3b8;
      font-size: 10px;
      font-weight: 800;
      letter-spacing: 0.04em;
      text-transform: uppercase;
      cursor: pointer;
      transition: all 0.15s ease;
      white-space: nowrap;
    }

    .modal-tab-btn:hover {
      color: #ffffff;
      background: rgba(255, 255, 255, 0.04);
    }

    .modal-tab-btn.tab-active {
      color: #009DFF;
      background: rgba(0, 157, 255, 0.1);
      border: 1px solid rgba(0, 157, 255, 0.35);
      border-bottom-color: transparent;
    }

    .modal-tab-pane {
      animation: fadeIn 0.18s ease;
    }

    .cve-id-badge {
      font-family: monospace;
      font-size: 11.5px;
      font-weight: 700;
      color: #00e5ff;
      background: rgba(0, 229, 255, 0.1);
      border: 1px solid rgba(0, 229, 255, 0.3);
      padding: 2px 8px;
      border-radius: 4px;
    }

    .active-status-chip {
      font-family: monospace;
      font-size: 10.5px;
      font-weight: 800;
      color: #ff6b6b;
      background: rgba(220, 38, 38, 0.18);
      border: 1px solid rgba(239, 68, 68, 0.45);
      padding: 2px 7px;
      border-radius: 4px;
    }

    .cvss-chip, .epss-chip, .source-chip {
      font-family: monospace;
      font-size: 10.5px;
      color: #cbd5e1;
      background: rgba(255, 255, 255, 0.06);
      border: 1px solid rgba(255, 255, 255, 0.12);
      padding: 2px 6px;
      border-radius: 4px;
    }

    .exploit-type-chip {
      font-family: monospace;
      font-size: 10.5px;
      font-weight: 700;
      color: #38bdf8;
      background: rgba(14, 165, 233, 0.15);
      border: 1px solid rgba(14, 165, 233, 0.35);
      padding: 2px 7px;
      border-radius: 4px;
      letter-spacing: 0.03em;
    }

    .modal-actions-right {
      display: flex;
      align-items: center;
      gap: 10px;
    }

    .modal-action-btn.btn-excel-download {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      background: rgba(0, 112, 185, 0.25);
      border: 1px solid rgba(0, 229, 255, 0.4);
      color: #00e5ff;
      font-size: 11.5px;
      font-weight: 700;
      padding: 6px 12px;
      border-radius: 8px;
      cursor: pointer;
      transition: all 0.18s ease;
    }

    .modal-action-btn.btn-excel-download:hover {
      background: #0070B9;
      color: #ffffff;
      border-color: #00e5ff;
      box-shadow: 0 0 14px rgba(0, 229, 255, 0.35);
    }

    .modal-close-btn {
      background: rgba(255, 255, 255, 0.08);
      border: 1px solid rgba(255, 255, 255, 0.12);
      color: #cbd5e1;
      width: 32px;
      height: 32px;
      border-radius: 8px;
      font-size: 14px;
      font-weight: 700;
      display: flex;
      align-items: center;
      justify-content: center;
      cursor: pointer;
      transition: all 0.15s ease;
    }

    .modal-close-btn:hover {
      background: rgba(192, 57, 43, 0.3);
      border-color: #ff6b6b;
      color: #ffffff;
    }

    .modal-body-scroll {
      padding: 10px 18px 12px 18px;
      overflow-y: auto;
      display: flex;
      flex-direction: column;
      gap: 8px;
      scrollbar-width: thin;
      scrollbar-color: rgba(0, 229, 255, 0.4) rgba(15, 23, 42, 0.6);
    }

    .modal-body-scroll::-webkit-scrollbar {
      width: 6px;
    }

    .modal-body-scroll::-webkit-scrollbar-thumb {
      background: rgba(0, 229, 255, 0.25);
      border-radius: 4px;
    }

    .modal-title {
      font-size: 19px;
      font-weight: 800;
      color: #ffffff;
      margin: 0;
      line-height: 1.35;
      letter-spacing: -0.01em;
    }

    /* SUB-HEADINGS */
    .sub-head-badge {
      font-family: monospace;
      font-weight: 800;
      font-size: 9.5px;
      width: 16px;
      height: 16px;
      display: grid;
      place-items: center;
      border-radius: 4px;
      background: rgba(0, 157, 255, 0.12);
      border: 1px solid rgba(0, 157, 255, 0.4);
      color: #009DFF;
    }

    /* MODAL SECTIONS A, B, C */
    .wild-box,
    .exposure-box,
    .remediation-ladder-section {
      background: rgba(15, 23, 42, 0.6);
      border: 1px solid rgba(255, 255, 255, 0.06);
      border-radius: 10px;
      padding: 10px 12px;
    }

    .wild-content-wrapper {
      display: flex;
      flex-direction: column;
      gap: 8px;
    }

    .wild-row {
      display: flex;
      flex-direction: column;
      gap: 4px;
    }

    .wild-label {
      color: #64748b;
      font-weight: 700;
      font-size: 10.5px;
      text-transform: uppercase;
      letter-spacing: 0.05em;
      font-family: monospace;
    }

    .wild-desc-wrapper {
      position: relative;
      display: block;
    }

    .wild-desc-wrapper.is-clamped {
      position: relative;
    }

    .wild-desc-text {
      color: #cbd5e1;
      font-size: 12.5px;
      line-height: 1.5;
      display: block;
    }

    .wild-desc-text.clamped-desc {
      display: -webkit-box;
      -webkit-line-clamp: 3;
      -webkit-box-orient: vertical;
      overflow: hidden;
      text-overflow: ellipsis;
      padding-right: 26px;
    }

    .btn-desc-line3-toggle {
      background: #0b1322;
      border: 1px solid rgba(0, 157, 255, 0.45);
      color: #00e5ff;
      width: 18px;
      height: 18px;
      border-radius: 4px;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      cursor: pointer;
      transition: all 0.15s ease;
      padding: 0;
      margin: 0;
      line-height: 1;
      box-shadow: 0 0 8px rgba(0, 0, 0, 0.6);
    }

    .wild-desc-wrapper.is-clamped .btn-desc-line3-toggle {
      position: absolute;
      right: 0;
      bottom: 0px;
      z-index: 2;
    }

    .wild-desc-wrapper:not(.is-clamped) .btn-desc-line3-toggle {
      display: inline-flex;
      margin-left: 8px;
      vertical-align: middle;
    }

    .btn-desc-line3-toggle:hover {
      background: rgba(0, 157, 255, 0.35);
      border-color: #00e5ff;
      color: #ffffff;
      box-shadow: 0 0 10px rgba(0, 229, 255, 0.5);
      transform: scale(1.08);
    }

    .ai-grounded-box {
      background: #060b14;
      border-left: 3px solid #009DFF;
      border-radius: 0 8px 8px 0;
      padding: 9px 12px;
    }

    .ai-box-text {
      font-size: 12px;
      color: #e2e8f0;
      line-height: 1.5;
    }

    .wild-meta-grid {
      display: flex;
      flex-direction: column;
      gap: 8px;
      background: rgba(15, 23, 42, 0.5);
      border: 1px solid rgba(255, 255, 255, 0.05);
      border-radius: 8px;
      padding: 10px 12px;
    }

    .meta-item-row {
      display: grid;
      grid-template-columns: 110px 1fr;
      align-items: center;
      gap: 10px;
    }

    .meta-item-lbl {
      color: #64748b;
      font-family: monospace;
      font-size: 11px;
      text-transform: uppercase;
    }

    .meta-item-val {
      font-size: 12px;
      color: #cbd5e1;
    }

    .pills-container {
      display: flex;
      flex-wrap: wrap;
      gap: 6px;
    }

    .cyber-pill {
      font-family: monospace;
      font-size: 11px;
      padding: 2px 7px;
      border-radius: 4px;
    }

    .campaign-pill {
      background: rgba(234, 88, 12, 0.18);
      border: 1px solid rgba(249, 115, 22, 0.35);
      color: #fdba74;
    }

    .actor-pill {
      background: rgba(0, 112, 185, 0.2);
      border: 1px solid rgba(0, 229, 255, 0.35);
      color: #a9cdf5;
    }

    .malware-pill {
      background: rgba(147, 51, 234, 0.18);
      border: 1px solid rgba(168, 85, 247, 0.35);
      color: #d8b4fe;
    }

    .btn-show-more {
      background: rgba(255, 255, 255, 0.08);
      border: 1px solid rgba(255, 255, 255, 0.18);
      color: #00e5ff;
      font-family: monospace;
      font-size: 10.5px;
      font-weight: 700;
      padding: 2px 8px;
      border-radius: 4px;
      cursor: pointer;
      transition: all 0.2s ease;
      display: inline-flex;
      align-items: center;
      line-height: 1.4;
    }

    .btn-show-more:hover {
      background: rgba(0, 229, 255, 0.2);
      border-color: #00e5ff;
      color: #ffffff;
    }

    .meta-empty-val {
      font-size: 11px;
      color: #64748b;
      font-style: italic;
      font-family: monospace;
    }

    .mitre-attack-block {
      display: flex;
      flex-direction: column;
      gap: 6px;
    }

    .mitre-block-head {
      font-family: monospace;
      font-size: 10px;
      color: #64748b;
      font-weight: 700;
      letter-spacing: 0.05em;
    }

    .mitre-cards-row {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
      gap: 8px;
    }

    .mitre-card {
      background: #060b14;
      border: 1px solid rgba(255, 255, 255, 0.08);
      border-radius: 8px;
      padding: 8px 10px;
    }

    .mitre-tactic {
      font-family: monospace;
      font-size: 10px;
      color: #64748b;
    }

    .mitre-tech-id {
      font-size: 13px;
      font-weight: 800;
      color: #00e5ff;
      margin-top: 1px;
    }

    .mitre-tech-name {
      font-size: 11px;
      color: #cbd5e1;
      margin-top: 1px;
    }

    /* B. WHY IT MATTERS TO ME */
    .evidence-meters-grid {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 14px;
    }

    @media (max-width: 700px) {
      .evidence-meters-grid {
        grid-template-columns: 1fr;
      }
    }

    .evidence-axis-card {
      background: #060b14;
      border: 1px solid rgba(255, 255, 255, 0.06);
      border-radius: 10px;
      padding: 12px;
      display: flex;
      flex-direction: column;
      gap: 8px;
    }

    .axis-header {
      display: flex;
      justify-content: space-between;
      align-items: center;
    }

    .axis-title {
      font-family: monospace;
      font-size: 10.5px;
      color: #94a3b8;
      text-transform: uppercase;
      letter-spacing: 0.03em;
    }

    .axis-level {
      font-size: 12px;
      font-weight: 800;
      letter-spacing: 0.04em;
    }

    .lvl-confirmed, .lvl-exposed { color: #ff6b6b; }
    .lvl-probable, .lvl-partial { color: #f59e0b; }
    .lvl-possible, .lvl-contained { color: #00e5ff; }

    .axis-meter-bar {
      height: 7px;
      background: rgba(15, 23, 42, 0.8);
      border: 1px solid rgba(255, 255, 255, 0.08);
      border-radius: 4px;
      overflow: hidden;
    }

    .axis-meter-fill {
      height: 100%;
      border-radius: 4px;
      transition: width 0.3s ease;
    }

    .fill-match {
      background: linear-gradient(90deg, #3ecf8e, #ff5c5c);
    }

    .fill-exposure {
      background: linear-gradient(90deg, #3ecf8e, #ff9e45);
    }

    .axis-chips-row {
      display: flex;
      flex-wrap: wrap;
      gap: 6px;
      margin-top: 2px;
    }

    .evidence-chip {
      font-family: monospace;
      font-size: 10px;
      padding: 2px 7px;
      border-radius: 4px;
      border: 1px dashed rgba(255, 255, 255, 0.15);
      color: #64748b;
    }

    .evidence-chip.ev-state-r {
      color: #ff6b6b;
      border-color: rgba(239, 68, 68, 0.4);
      background: rgba(220, 38, 38, 0.12);
      border-style: solid;
    }

    .evidence-chip.ev-state-w {
      color: #f59e0b;
      border-color: rgba(245, 158, 11, 0.4);
      background: rgba(245, 158, 11, 0.12);
      border-style: solid;
    }

    .evidence-chip.ev-state-g {
      color: #3ecf8e;
      border-color: rgba(62, 207, 142, 0.4);
      background: rgba(62, 207, 142, 0.12);
      border-style: solid;
    }

    .evidence-chip.ev-state-on {
      color: #00e5ff;
      border-color: rgba(0, 229, 255, 0.35);
      background: rgba(0, 229, 255, 0.1);
      border-style: solid;
    }

    .evidence-caption {
      display: flex;
      align-items: center;
      gap: 6px;
      font-size: 10.5px;
      color: #94a3b8;
      font-family: monospace;
      margin-top: 10px;
    }

    /* C. REMEDIATION PRIORITY LADDER */
    .ladder-rungs-list {
      display: flex;
      flex-direction: column;
      gap: 8px;
    }

    .rung-card {
      display: grid;
      grid-template-columns: 36px 1fr auto;
      align-items: center;
      gap: 12px;
      background: #060b14;
      border: 1px solid rgba(255, 255, 255, 0.06);
      border-radius: 10px;
      padding: 10px 14px;
    }

    .rung-num {
      width: 34px;
      height: 34px;
      border-radius: 8px;
      display: grid;
      place-items: center;
      font-weight: 800;
      font-size: 15px;
      background: #0b1322;
      border: 1px solid rgba(255, 255, 255, 0.1);
    }

    .rung-p1 .rung-num { color: #4ade80; border-color: rgba(34, 197, 94, 0.4); }
    .rung-p2 .rung-num { color: #f59e0b; border-color: rgba(245, 158, 11, 0.4); }
    .rung-p3 .rung-num { color: #00e5ff; border-color: rgba(0, 229, 255, 0.4); }

    .rung-title {
      font-size: 13px;
      font-weight: 700;
      color: #ffffff;
      margin: 0 0 2px;
    }

    .rung-desc {
      font-size: 11.5px;
      color: #cbd5e1;
      margin: 0 0 2px;
      line-height: 1.4;
    }

    .rung-src {
      font-family: monospace;
      font-size: 9.5px;
      color: #64748b;
    }

    .action-badge {
      font-family: monospace;
      font-size: 10.5px;
      font-weight: 700;
      padding: 5px 10px;
      border-radius: 6px;
      border: 1px solid rgba(255, 255, 255, 0.12);
      white-space: nowrap;
    }

    .badge-do {
      color: #4ade80;
      border-color: rgba(34, 197, 94, 0.4);
      background: rgba(34, 197, 94, 0.12);
    }

    .badge-flip {
      color: #f59e0b;
      border-color: rgba(245, 158, 11, 0.4);
      background: rgba(245, 158, 11, 0.12);
    }

    .badge-block {
      color: #00e5ff;
      border-color: rgba(0, 229, 255, 0.4);
      background: rgba(0, 229, 255, 0.12);
    }

    .modal-footer-footnote {
      padding: 12px 22px;
      border-top: 1px solid rgba(255, 255, 255, 0.08);
      background: rgba(15, 23, 42, 0.95);
      display: flex;
      align-items: center;
    }

    .modal-intel-footnote {
      font-size: 11px;
      color: #94a3b8;
      font-style: italic;
      letter-spacing: 0.02em;
    }

    /* ==========================================================================
       6. ALL VULNERABILITIES CATALOG POPUP MODAL STYLES
       ========================================================================== */
    .tr-all-threats-backdrop {
      position: fixed;
      top: 0;
      bottom: 0;
      right: 0;
      left: var(--bs-main-nav-width, 0px);
      width: calc(100vw - var(--bs-main-nav-width, 0px));
      background: rgba(2, 6, 15, 0.88);
      backdrop-filter: blur(14px);
      -webkit-backdrop-filter: blur(14px);
      z-index: 9000;
      display: flex;
      align-items: center;
      justify-content: center;
      padding: 20px;
      box-sizing: border-box;
      animation: fadeIn 0.18s ease;
      transition: left 0.25s cubic-bezier(0.4, 0, 0.2, 1), width 0.25s cubic-bezier(0.4, 0, 0.2, 1);
    }

    .tr-all-threats-card {
      width: 100%;
      max-width: calc(100vw - var(--bs-main-nav-width, 0px) - 40px);
      max-height: 90vh;
      background: linear-gradient(180deg, #070d1a 0%, #030712 100%);
      border: 1px solid rgba(0, 229, 255, 0.35);
      box-shadow: 0 25px 60px rgba(0, 0, 0, 0.85), 0 0 35px rgba(0, 229, 255, 0.12);
      border-radius: 18px;
      display: flex;
      flex-direction: column;
      overflow: hidden;
      transition: max-width 0.25s cubic-bezier(0.4, 0, 0.2, 1);
    }

    .all-threats-header {
      padding: 18px 24px;
      border-bottom: 1px solid rgba(255, 255, 255, 0.08);
      background: rgba(11, 19, 36, 0.8);
      display: flex;
      justify-content: space-between;
      align-items: center;
      gap: 16px;
      flex-wrap: wrap;
    }

    .all-threats-title-box {
      display: flex;
      flex-direction: column;
      gap: 4px;
    }

    .all-threats-title-row {
      display: flex;
      align-items: center;
      gap: 10px;
    }

    .all-threats-icon {
      font-size: 18px;
    }

    .all-threats-title {
      font-size: 18px;
      font-weight: 800;
      color: #ffffff;
      margin: 0;
      letter-spacing: -0.01em;
    }

    .all-threats-count-badge {
      font-family: monospace;
      font-size: 11px;
      font-weight: 800;
      padding: 2px 9px;
      border-radius: 999px;
      background: rgba(0, 229, 255, 0.12);
      border: 1px solid rgba(0, 229, 255, 0.35);
      color: #00e5ff;
    }

    .all-threats-subtitle {
      font-size: 12px;
      color: #94a3b8;
    }

    .all-threats-actions {
      display: flex;
      align-items: center;
      gap: 10px;
    }

    .all-threats-search-box {
      position: relative;
      display: flex;
      align-items: center;
    }

    .all-threats-search-box .search-icon {
      position: absolute;
      left: 10px;
      color: #64748b;
      pointer-events: none;
    }

    .all-threats-search-input {
      width: 260px;
      padding: 7px 28px 7px 32px;
      background: rgba(15, 23, 42, 0.9);
      border: 1px solid rgba(255, 255, 255, 0.12);
      border-radius: 8px;
      color: #ffffff;
      font-size: 12px;
      font-family: inherit;
      outline: none;
      transition: all 0.2s ease;
    }

    .all-threats-search-input:focus {
      border-color: #00e5ff;
      box-shadow: 0 0 10px rgba(0, 229, 255, 0.2);
      width: 300px;
    }

    .clear-search-btn {
      position: absolute;
      right: 8px;
      background: none;
      border: none;
      color: #94a3b8;
      font-size: 12px;
      cursor: pointer;
      padding: 2px 4px;
    }

    .clear-search-btn:hover {
      color: #ffffff;
    }

    /* FILTERS BAR */
    .all-threats-filters-bar {
      padding: 12px 24px;
      background: rgba(7, 13, 26, 0.95);
      border-bottom: 1px solid rgba(255, 255, 255, 0.06);
      display: flex;
      flex-direction: column;
      gap: 10px;
    }

    .verdict-filter-tabs {
      display: flex;
      align-items: center;
      gap: 8px;
      flex-wrap: wrap;
    }

    .verdict-filter-pill {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      padding: 6px 13px;
      border-radius: 8px;
      background: rgba(15, 23, 42, 0.8);
      border: 1px solid rgba(255, 255, 255, 0.1);
      color: #94a3b8;
      font-family: inherit;
      font-size: 12px;
      font-weight: 700;
      cursor: pointer;
      transition: all 0.2s ease;
    }

    .verdict-filter-pill:hover {
      background: rgba(30, 41, 59, 0.9);
      border-color: rgba(255, 255, 255, 0.25);
      color: #ffffff;
    }

    .verdict-filter-pill .pill-dot {
      width: 7px;
      height: 7px;
      border-radius: 50%;
    }

    .dot-all { background: #94a3b8; }
    .dot-act { background: #ef4444; box-shadow: 0 0 6px #ef4444; }
    .dot-attend { background: #f59e0b; box-shadow: 0 0 6px #f59e0b; }
    .dot-watch { background: #00e5ff; box-shadow: 0 0 6px #00e5ff; }
    .dot-monitor { background: #64748b; }
    .dot-track { background: #3b82f6; }

    .verdict-filter-pill .pill-count {
      font-family: monospace;
      font-size: 11px;
      background: rgba(255, 255, 255, 0.08);
      padding: 1px 6px;
      border-radius: 4px;
      color: #cbd5e1;
    }

    .verdict-filter-pill.pill-active {
      background: rgba(255, 255, 255, 0.12);
      border-color: #00e5ff;
      color: #ffffff;
      box-shadow: 0 0 12px rgba(0, 229, 255, 0.15);
    }

    .pill-act.pill-active {
      border-color: #ef4444;
      background: rgba(239, 68, 68, 0.15);
      color: #ff8080;
    }

    .pill-attend.pill-active {
      border-color: #f59e0b;
      background: rgba(245, 158, 11, 0.15);
      color: #fbbf24;
    }

    .pill-watch.pill-active {
      border-color: #00e5ff;
      background: rgba(0, 229, 255, 0.15);
      color: #00e5ff;
    }

    .pill-monitor.pill-active {
      border-color: #94a3b8;
      background: rgba(148, 163, 184, 0.15);
      color: #e2e8f0;
    }

    .pill-track.pill-active {
      border-color: #3b82f6;
      background: rgba(59, 130, 246, 0.15);
      color: #93c5fd;
    }

    /* SCROLL AREA & TABLE */
    .all-threats-scroll-area {
      flex: 1;
      overflow-y: auto;
      padding: 16px 24px;
      background: #040812;
    }

    .all-threats-table {
      display: flex;
      flex-direction: column;
      gap: 8px;
    }

    .threat-table-head {
      display: grid;
      grid-template-columns: 3.2fr 1.4fr 1.2fr 1fr;
      gap: 14px;
      padding: 8px 14px;
      font-family: monospace;
      font-size: 10.5px;
      font-weight: 700;
      color: #64748b;
      text-transform: uppercase;
      letter-spacing: 0.05em;
      border-bottom: 1px solid rgba(255, 255, 255, 0.06);
    }

    .threat-table-body {
      display: flex;
      flex-direction: column;
      gap: 8px;
    }

    .threat-row-card {
      display: grid;
      grid-template-columns: 3.2fr 1.4fr 1.2fr 1fr;
      gap: 14px;
      align-items: center;
      padding: 12px 14px;
      background: rgba(11, 19, 36, 0.6);
      border: 1px solid rgba(255, 255, 255, 0.06);
      border-radius: 10px;
      cursor: pointer;
      transition: all 0.2s ease;
    }

    .threat-row-card:hover {
      background: rgba(15, 27, 52, 0.85);
      border-color: rgba(0, 229, 255, 0.3);
      transform: translateX(2px);
      box-shadow: 0 4px 16px rgba(0, 0, 0, 0.4);
    }

    .tb-vulnerability {
      display: flex;
      flex-direction: column;
      gap: 3px;
    }

    .cve-top-line {
      display: flex;
      align-items: center;
      gap: 6px;
      flex-wrap: wrap;
    }

    .cve-id-tag {
      font-family: monospace;
      font-size: 12.5px;
      font-weight: 800;
      color: #00e5ff;
      letter-spacing: 0.02em;
    }

    .cve-main-title {
      font-size: 12.5px;
      font-weight: 700;
      color: #f1f5f9;
      line-height: 1.35;
    }

    .cve-sub-exploit {
      font-size: 11px;
      color: #94a3b8;
      display: flex;
      align-items: center;
      gap: 4px;
    }

    .exploit-dot {
      color: #f59e0b;
    }

    .tb-verdict {
      display: flex;
      flex-direction: column;
      gap: 4px;
      align-items: flex-start;
    }

    .tb-metrics {
      display: flex;
      flex-direction: column;
      gap: 2px;
    }

    .metric-tag-item {
      display: flex;
      align-items: center;
      gap: 5px;
      font-size: 11px;
    }

    .tb-gaps {
      display: flex;
      align-items: center;
    }

    .gap-stat-block {
      display: flex;
      flex-direction: column;
      align-items: flex-start;
    }

    .gap-count {
      font-size: 14px;
      font-weight: 800;
      font-family: monospace;
    }

    .gap-sub {
      font-size: 10px;
      color: #64748b;
      font-weight: 600;
    }

    .tb-action {
      display: flex;
      justify-content: flex-end;
    }

    .btn-inspect-dossier {
      display: inline-flex;
      align-items: center;
      gap: 4px;
      padding: 6px 12px;
      border-radius: 6px;
      background: rgba(0, 229, 255, 0.1);
      border: 1px solid rgba(0, 229, 255, 0.3);
      color: #00e5ff;
      font-size: 11px;
      font-weight: 700;
      cursor: pointer;
      transition: all 0.2s ease;
    }

    .btn-inspect-dossier:hover {
      background: #00e5ff;
      color: #040810;
      box-shadow: 0 0 10px rgba(0, 229, 255, 0.4);
    }

    .btn-arrow {
      font-size: 13px;
      font-weight: 800;
      line-height: 1;
    }

    .modal-empty-state {
      padding: 40px 20px;
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 12px;
      text-align: center;
    }

    .modal-empty-state .empty-icon {
      font-size: 32px;
      color: #64748b;
    }

    .modal-empty-state .empty-text {
      font-size: 13px;
      color: #94a3b8;
    }

    .btn-clear-modal-filters {
      padding: 6px 16px;
      border-radius: 6px;
      background: rgba(255, 255, 255, 0.08);
      border: 1px solid rgba(255, 255, 255, 0.18);
      color: #00e5ff;
      font-size: 12px;
      font-weight: 700;
      cursor: pointer;
    }

    .btn-clear-modal-filters:hover {
      background: rgba(0, 229, 255, 0.15);
      border-color: #00e5ff;
    }

    .all-threats-footer {
      padding: 12px 24px;
      background: rgba(11, 19, 36, 0.95);
      border-top: 1px solid rgba(255, 255, 255, 0.08);
      display: flex;
      justify-content: space-between;
      align-items: center;
      gap: 16px;
    }

    .footer-note {
      font-size: 11.5px;
      color: #64748b;
    }

    @media (max-width: 900px) {
      .threat-table-head {
        display: none;
      }
      .threat-row-card {
        grid-template-columns: 1fr;
        gap: 10px;
      }
      .tb-action {
        justify-content: flex-start;
      }
    }

    /* TOP VIEW SWITCHER TOGGLE (Threat Board / Hit List) */
    .tr-view-toggle-bar {
      display: flex;
      align-items: center;
      margin-bottom: 22px;
    }

    .tr-toggle-pill-track {
      display: inline-flex;
      align-items: center;
      background: rgba(15, 23, 42, 0.85);
      border: 1px solid rgba(0, 229, 255, 0.25);
      border-radius: 12px;
      padding: 4px;
      gap: 4px;
      box-shadow: inset 0 2px 6px rgba(0, 0, 0, 0.5), 0 4px 18px rgba(0, 0, 0, 0.35);
      backdrop-filter: blur(10px);
    }

    .tr-toggle-btn {
      position: relative;
      display: inline-flex;
      align-items: center;
      gap: 8px;
      background: transparent;
      border: 1px solid transparent;
      color: #94a3b8;
      padding: 9px 20px;
      font-size: 13.5px;
      font-weight: 700;
      border-radius: 9px;
      cursor: pointer;
      transition: all 0.22s cubic-bezier(0.16, 1, 0.3, 1);
      user-select: none;
      letter-spacing: 0.02em;
    }

    .tr-toggle-btn:hover:not(.active) {
      color: #f1f5f9;
      background: rgba(255, 255, 255, 0.05);
    }

    .tr-toggle-btn.active {
      background: linear-gradient(135deg, #00e5ff 0%, #0099cc 100%);
      color: #040810;
      font-weight: 800;
      border-color: rgba(255, 255, 255, 0.35);
      box-shadow: 0 2px 14px rgba(0, 229, 255, 0.45), inset 0 1px 1px rgba(255, 255, 255, 0.4);
    }

    .toggle-btn-icon {
      flex-shrink: 0;
      stroke: currentColor;
      transition: transform 0.2s ease;
    }

    .tr-toggle-btn.active .toggle-btn-icon {
      stroke: #040810;
    }

    .toggle-btn-badge {
      font-size: 11px;
      font-weight: 800;
      padding: 1px 7px;
      border-radius: 6px;
      background: rgba(0, 229, 255, 0.15);
      border: 1px solid rgba(0, 229, 255, 0.3);
      color: #00e5ff;
      transition: all 0.2s ease;
    }

    .tr-toggle-btn.active .toggle-btn-badge {
      background: rgba(4, 8, 16, 0.22);
      border-color: rgba(4, 8, 16, 0.35);
      color: #040810;
    }

    /* HIT LIST VIEW STYLES - MANROPE FONT FAMILY THROUGHOUT */
    .tr-view-hitlist-content,
    .tr-view-hitlist-content *,
    .tr-view-hitlist-content button,
    .tr-view-hitlist-content input,
    .tr-view-hitlist-content select,
    .tr-view-hitlist-content span,
    .tr-view-hitlist-content div,
    .tr-view-hitlist-content b,
    .tr-view-hitlist-content i {
      font-family: 'Manrope', -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif !important;
    }

    .tr-view-hitlist-content {
      padding: 4px 2px 40px;
      display: flex;
      flex-direction: column;
      gap: 14px;
    }

    .hl-banner {
      background: #0b1322;
      border: 1px solid rgba(0, 229, 255, 0.2);
      border-radius: 12px;
      padding: 16px 20px;
      display: flex;
      justify-content: space-between;
      align-items: center;
      flex-wrap: wrap;
      gap: 16px;
    }

    .hl-banner-left {
      display: flex;
      flex-direction: column;
      gap: 4px;
    }

    .hl-main-h3 {
      margin: 0;
      font-size: 17px;
      font-weight: 800;
      color: #ffffff;
      letter-spacing: -0.01em;
    }

    .hl-sub {
      font-size: 12px;
      color: #7c8794;
    }

    .hl-scope-chips {
      display: flex;
      flex-wrap: wrap;
      gap: 8px;
    }

    .hl-scope-pill {
      font-size: 11px;
      padding: 4px 10px;
      border-radius: 999px;
      background: rgba(15, 23, 42, 0.8);
      border: 1px solid rgba(255, 255, 255, 0.1);
      color: #94a3b8;
    }

    .hl-scope-pill b {
      color: #00e5ff;
    }

    /* VERDICT TILES BAND */
    .hl-band {
      display: flex;
      flex-wrap: wrap;
      align-items: stretch;
      gap: 10px;
    }

    .hl-grow {
      flex: 1;
    }

    .hl-tile {
      display: flex;
      flex-direction: column;
      align-items: flex-start;
      justify-content: center;
      gap: 3px;
      min-width: 110px;
      border: 1px solid var(--rc);
      border-radius: 10px;
      padding: 10px 14px;
      cursor: pointer;
      background: color-mix(in srgb, var(--rc) 14%, transparent);
      color: var(--rc);
      text-align: left;
      transition: all 0.2s ease;
    }

    .hl-tile:hover {
      background: color-mix(in srgb, var(--rc) 24%, transparent);
      transform: translateY(-1px);
      box-shadow: 0 4px 12px rgba(0, 0, 0, 0.3);
    }

    .hl-tile b {
      font-size: 24px;
      line-height: 1;
      font-weight: 800;
    }

    .hl-tile span {
      font-size: 11px;
      letter-spacing: 0.08em;
      font-weight: 700;
    }

    .hl-tile.off {
      opacity: 0.35;
      cursor: default;
    }

    .hl-tile.off:hover {
      transform: none;
      box-shadow: none;
    }

    .hl-gact,
    .hl-gact-group {
      display: flex;
      align-items: center;
      gap: 8px;
      flex-wrap: wrap;
      position: relative;
    }

    .hl-btn-action {
      display: inline-flex;
      align-items: center;
      gap: 6px;
    }

    .hl-btn-action-sm {
      display: inline-flex;
      align-items: center;
      gap: 5px;
    }

    .hl-gbtn {
      font-size: 12px;
      font-weight: 700;
      border: 1px solid rgba(255, 255, 255, 0.15);
      background: #0b1322;
      color: #e8edf3;
      border-radius: 8px;
      padding: 7px 14px;
      cursor: pointer;
      text-align: left;
      transition: all 0.2s ease;
    }

    .hl-gbtn:hover {
      border-color: #00e5ff;
      color: #00e5ff;
      background: rgba(0, 229, 255, 0.08);
    }

    .hl-btn-menu-rel {
      position: relative;
      display: inline-block;
    }

    /* SUMMARY LINE */
    .hl-sumline {
      font-size: 12.5px;
      color: #7c8794;
      margin: 2px 2px 8px;
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: 8px;
    }

    .hl-sumline b {
      color: #c99a2f;
    }

    .hl-sumline #hl-targets {
      color: #00e5ff;
    }

    .hl-sumline #hl-iocs {
      color: #f59e0b;
    }

    .hl-sumline #hl-donecount {
      color: #2f9e8b;
    }

    .hl-hide {
      margin-left: auto;
      display: inline-flex;
      align-items: center;
      gap: 6px;
      cursor: pointer;
      color: #aeb8c4;
      font-size: 12px;
    }

    .hl-hide input {
      accent-color: #2f9e8b;
      cursor: pointer;
    }

    /* SEGMENTED SWITCH */
    .hl-seg {
      margin-left: auto;
      display: inline-flex;
      border: 1px solid rgba(255, 255, 255, 0.15);
      border-radius: 7px;
      overflow: hidden;
      flex: none;
    }

    .hl-segb {
      font-size: 10.5px;
      letter-spacing: 0.03em;
      text-transform: none;
      border: none;
      background: #090e17;
      color: #7c8794;
      padding: 4px 10px;
      cursor: pointer;
      line-height: 1.3;
      transition: all 0.15s ease;
    }

    .hl-segb + .hl-segb {
      border-left: 1px solid rgba(255, 255, 255, 0.15);
    }

    .hl-segb.app.sel {
      background: rgba(47, 158, 139, 0.2);
      color: #2f9e8b;
      font-weight: 700;
    }

    .hl-segb.nab.sel {
      background: rgba(124, 135, 148, 0.25);
      color: #cbd5e1;
      font-weight: 700;
    }

    .hl-segb:hover {
      color: #ffffff;
    }

    /* CARD STATE & HIDE DONE */
    .hl-card.hl-done {
      opacity: 0.45;
    }

    .hl-card.hl-done .hl-id {
      text-decoration: line-through;
    }

    .tr-view-hitlist-content.hidedone .hl-card.hl-done {
      display: none;
    }

    .hl-sec {
      margin-bottom: 20px;
    }

    .hl-sec-h {
      display: flex;
      align-items: center;
      gap: 12px;
      padding: 9px 14px;
      border-radius: 8px;
      margin-bottom: 10px;
      background: color-mix(in srgb, var(--rc) 12%, transparent);
      border-left: 4px solid var(--rc);
    }

    .hl-vpill {
      font-weight: 800;
      font-size: 12px;
      letter-spacing: 0.08em;
      color: #ffffff;
      background: var(--rc);
      border-radius: 6px;
      padding: 3px 10px;
    }

    .hl-sec-act {
      font-size: 13.5px;
      color: #e8edf3;
      font-weight: 500;
    }

    .hl-sec-n {
      margin-left: auto;
      font-size: 14px;
      color: var(--rc);
      font-weight: 800;
    }

    /* 3-BAND CARD */
    .hl-card {
      border: 1px solid rgba(255, 255, 255, 0.09);
      border-left: 4px solid var(--rc);
      border-radius: 10px;
      margin-bottom: 12px;
      background: #0b1322;
      overflow: hidden;
      transition: all 0.2s ease;
    }

    .hl-card:hover {
      border-color: rgba(0, 229, 255, 0.3);
      box-shadow: 0 4px 16px rgba(0, 0, 0, 0.4);
    }

    .hl-bnd {
      padding: 10px 16px;
      border-top: 1px solid rgba(255, 255, 255, 0.06);
    }

    .hl-bnd:first-child {
      border-top: none;
    }

    .hl-bl {
      font-size: 10.5px;
      letter-spacing: 0.12em;
      color: #7c8794;
      margin-bottom: 6px;
      display: flex;
      align-items: center;
      gap: 12px;
      flex-wrap: wrap;
      font-weight: 700;
    }

    .hl-b1 {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: 10px;
    }

    .hl-kind {
      font-size: 10.5px;
      text-transform: uppercase;
      letter-spacing: 0.08em;
      color: #7c8794;
      border: 1px solid rgba(255, 255, 255, 0.15);
      border-radius: 4px;
      padding: 2px 7px;
      font-weight: 700;
    }

    .hl-id {
      font-size: 15px;
      color: #ffffff;
      font-weight: 700;
    }

    .hl-title {
      font-size: 13.5px;
      color: #cbd5e1;
    }

    .hl-b2-stack {
      display: flex;
      flex-direction: column;
      gap: 6px;
      margin-bottom: 6px;
    }

    .hl-b2-item {
      display: flex;
      align-items: center;
      gap: 8px;
      font-size: 13px;
      color: #e8edf3;
    }

    .hl-b2-lbl {
      font-size: 11px;
      color: #7c8794;
      text-transform: uppercase;
      letter-spacing: 0.06em;
      min-width: 140px;
      font-weight: 700;
    }

    .hl-b2-status-row {
      display: flex;
      align-items: center;
      gap: 8px;
      margin-top: 2px;
    }

    .hl-tag {
      font-size: 10px;
      padding: 2px 7px;
      border-radius: 4px;
      font-weight: 700;
      text-transform: uppercase;
      letter-spacing: 0.05em;
    }

    .hl-exp {
      background: rgba(224, 70, 63, 0.18);
      color: #ff6b6b;
      border: 1px solid rgba(224, 70, 63, 0.35);
    }

    .hl-rw {
      background: rgba(201, 154, 47, 0.18);
      color: #f59e0b;
      border: 1px solid rgba(201, 154, 47, 0.35);
    }

    .hl-fix {
      font-size: 12.5px;
      color: #aeb8c4;
      margin-top: 6px;
    }

    .hl-fix i {
      font-style: normal;
      font-size: 10.5px;
      letter-spacing: 0.08em;
      text-transform: uppercase;
      color: #00e5ff;
      margin-right: 6px;
      font-weight: 700;
    }

    .hl-fix b {
      color: #ffffff;
    }

    .hl-comp {
      color: #7c8794;
    }

    .hl-itemacts {
      margin-left: auto;
      display: inline-flex;
      gap: 6px;
      align-items: center;
    }

    .hl-mcs {
      display: flex;
      flex-direction: column;
      gap: 10px;
      margin-top: 8px;
    }

    .hl-mc {
      border: 1px solid rgba(255, 255, 255, 0.08);
      border-radius: 8px;
      padding: 10px 14px;
      background: #0b1322;
      display: flex;
      flex-direction: column;
      gap: 8px;
    }

    .hl-mc-row {
      display: flex;
      align-items: center;
      gap: 8px;
      font-size: 12.5px;
      color: #e8edf3;
      flex-wrap: wrap;
    }

    .hl-mc-header-row {
      justify-content: space-between;
      border-bottom: 1px solid rgba(255, 255, 255, 0.05);
      padding-bottom: 6px;
      margin-bottom: 2px;
    }

    .hl-mc-title-group {
      display: flex;
      align-items: center;
      gap: 8px;
      flex-wrap: wrap;
    }

    .hl-mc-name {
      font-size: 14px;
      color: #ffffff;
      font-weight: 700;
    }

    .hl-source-wrap {
      display: inline-flex;
      align-items: center;
      gap: 4px;
    }

    .hl-source-lbl {
      font-size: 10.5px;
      color: #7c8794;
      text-transform: uppercase;
      letter-spacing: 0.05em;
      font-weight: 700;
    }

    .hl-mc-lbl {
      font-size: 11px;
      color: #7c8794;
      text-transform: uppercase;
      letter-spacing: 0.06em;
      min-width: 110px;
      font-weight: 700;
    }

    .hl-mc-val {
      color: #e8edf3;
      font-size: 12.5px;
    }

    .hl-mc.hl-mdone {
      opacity: 0.45;
    }

    .hl-mc.hl-mdone .hl-mc-name {
      text-decoration: line-through;
    }

    .tr-view-hitlist-content.hidedone .hl-mc.hl-mdone {
      display: none;
    }

    .hl-dot {
      width: 7px;
      height: 7px;
      border-radius: 50%;
      background: #c99a2f;
      flex: none;
    }

    .hl-attr {
      font-size: 10.5px;
      font-weight: 700;
      color: #00e5ff;
      border: 1px solid rgba(0, 229, 255, 0.25);
      background: rgba(0, 229, 255, 0.1);
      border-radius: 4px;
      padding: 1px 6px;
      white-space: nowrap;
    }

    .hl-flag {
      display: inline-block;
      width: 18px;
      height: 12px;
      border-radius: 2px;
      vertical-align: -2px;
      box-shadow: 0 0 0 0.5px rgba(0, 0, 0, 0.35);
      margin: 0 2px 0 4px;
    }

    .hl-flag-cc {
      font-size: 11px;
      color: #94a3b8;
      font-weight: 600;
    }

    .hl-mcsum {
      color: #7c8794;
    }

    .hl-mccnt {
      color: #ffffff;
      font-weight: 700;
      white-space: nowrap;
    }

    .hl-b {
      font-size: 12px;
      font-weight: 700;
      border: 1px solid rgba(255, 255, 255, 0.15);
      background: #0b1322;
      color: #e8edf3;
      border-radius: 6px;
      padding: 4px 9px;
      cursor: pointer;
      line-height: 1.2;
      transition: all 0.2s ease;
    }

    .hl-b:hover {
      border-color: #00e5ff;
      color: #00e5ff;
    }

    .hl-b.wide {
      font-size: 11px;
      padding: 4px 8px;
    }

    .hl-nosrc {
      font-size: 12.5px;
      color: #7c8794;
      font-style: italic;
      padding: 6px 2px;
    }

    .hl-pop {
      position: absolute;
      top: calc(100% + 4px);
      right: 0;
      z-index: 150;
      background: #0b1322;
      border: 1px solid rgba(0, 229, 255, 0.3);
      border-radius: 8px;
      padding: 5px;
      box-shadow: 0 10px 30px rgba(0, 0, 0, 0.6);
      display: flex;
      flex-direction: column;
      min-width: 170px;
    }

    .hl-pop button {
      font-size: 12px;
      font-weight: 600;
      text-align: left;
      background: none;
      border: none;
      color: #e8edf3;
      padding: 8px 12px;
      border-radius: 6px;
      cursor: pointer;
      white-space: nowrap;
      transition: all 0.15s ease;
    }

    .hl-pop button:hover {
      background: rgba(0, 229, 255, 0.12);
      color: #00e5ff;
    }

    .hl-pop-header {
      font-size: 10px;
      font-weight: 800;
      letter-spacing: 0.08em;
      text-transform: uppercase;
      color: #7c8794;
      padding: 6px 10px 2px;
    }

    .hl-pop-divider {
      height: 1px;
      background: rgba(255, 255, 255, 0.08);
      margin: 4px 0;
    }

    .hl-pop-expandable {
      display: flex;
      flex-direction: column;
    }

    .hl-pop-trigger {
      display: flex !important;
      align-items: center;
      justify-content: space-between;
      width: 100%;
    }

    .hl-sub-chevron {
      font-size: 10px;
      color: #7c8794;
      margin-left: 8px;
      transition: transform 0.15s ease;
    }

    .hl-pop-expandable.open .hl-sub-chevron {
      color: #00e5ff;
    }

    .hl-pop-nested {
      display: flex;
      flex-direction: column;
      background: rgba(0, 229, 255, 0.04);
      border-left: 2px solid #00e5ff;
      border-radius: 0 4px 4px 0;
      margin: 2px 0 4px 8px;
      padding: 2px 0;
    }

    .hl-pop-nested button {
      padding: 6px 12px;
      font-size: 11.5px;
      color: #cbd5e1;
    }

    .hl-pop-nested button:hover {
      color: #00e5ff;
      background: rgba(0, 229, 255, 0.1);
    }

    #hl-toast {
      position: fixed;
      left: 50%;
      bottom: 26px;
      transform: translateX(-50%) translateY(20px);
      background: #0b2e59;
      border: 1px solid #00e5ff;
      color: #ffffff;
      font-size: 13.5px;
      font-weight: 600;
      padding: 10px 20px;
      border-radius: 8px;
      box-shadow: 0 8px 28px rgba(0, 0, 0, 0.6);
      opacity: 0;
      pointer-events: none;
      transition: all 0.25s ease;
      z-index: 9999;
      max-width: 90vw;
      text-align: center;
    }

    #hl-toast.show {
      opacity: 1;
      transform: translateX(-50%) translateY(0);
    }

    /* HIT LIST PAGINATION STYLES */
    .hl-pagesize-wrapper {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      margin-left: 8px;
    }

    .hl-pagesize-select {
      background: #0d1527;
      border: 1px solid rgba(0, 229, 255, 0.25);
      color: #00e5ff;
      font-size: 11.5px;
      font-weight: 700;
      border-radius: 6px;
      padding: 4px 8px;
      cursor: pointer;
      outline: none;
      transition: all 0.2s ease;
    }

    .hl-pagesize-select:focus,
    .hl-pagesize-select:hover {
      border-color: #00e5ff;
      box-shadow: 0 0 10px rgba(0, 229, 255, 0.2);
    }

    .hl-pagination-bar {
      display: flex;
      justify-content: space-between;
      align-items: center;
      flex-wrap: wrap;
      gap: 12px;
      margin-top: 20px;
      margin-bottom: 8px;
      padding: 10px 16px;
      background: rgba(13, 21, 39, 0.6);
      border: 1px solid rgba(255, 255, 255, 0.07);
      border-radius: 10px;
    }

    .hl-page-info {
      font-size: 12px;
      color: #94a3b8;
      font-weight: 600;
    }

    .hl-page-controls {
      display: flex;
      align-items: center;
      gap: 6px;
    }

    .hl-page-btn {
      background: #0f1c32;
      border: 1px solid rgba(255, 255, 255, 0.12);
      color: #cbd5e1;
      font-size: 11.5px;
      font-weight: 700;
      border-radius: 6px;
      padding: 5px 12px;
      cursor: pointer;
      transition: all 0.2s ease;
    }

    .hl-page-btn:hover:not(:disabled) {
      background: #1e293b;
      color: #00e5ff;
      border-color: rgba(0, 229, 255, 0.4);
    }

    .hl-page-btn:disabled {
      opacity: 0.35;
      cursor: not-allowed;
    }

    .hl-page-numbers {
      display: flex;
      align-items: center;
      gap: 4px;
    }

    .hl-page-num {
      min-width: 28px;
      height: 28px;
      padding: 0 6px;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      background: #0a1120;
      border: 1px solid rgba(255, 255, 255, 0.08);
      color: #94a3b8;
      font-size: 11.5px;
      font-weight: 700;
      border-radius: 6px;
      cursor: pointer;
      transition: all 0.2s ease;
    }

    .hl-page-num:hover:not(.active) {
      background: #132238;
      color: #ffffff;
      border-color: rgba(255, 255, 255, 0.2);
    }

    .hl-page-num.active {
      background: #00e5ff;
      border-color: #00e5ff;
      color: #040810;
      font-weight: 800;
      box-shadow: 0 0 12px rgba(0, 229, 255, 0.4);
    }

    /* VERDICT FILTER PILLS */
    .hl-filters-bar {
      margin: 12px 0 16px;
      display: flex;
      align-items: center;
      gap: 12px;
      flex-wrap: wrap;
    }

    .hl-verdict-pills {
      display: flex;
      gap: 8px;
      flex-wrap: wrap;
      align-items: center;
    }

    .hl-filter-pill {
      background: #091120;
      border: 1px solid rgba(255, 255, 255, 0.12);
      border-radius: 999px;
      padding: 6px 14px;
      color: #94a3b8;
      font-size: 12px;
      font-weight: 700;
      display: inline-flex;
      align-items: center;
      gap: 8px;
      cursor: pointer;
      transition: all 0.2s ease;
    }

    .hl-filter-pill:hover {
      background: #111d33;
      border-color: rgba(255, 255, 255, 0.25);
      color: #ffffff;
    }

    .hl-filter-pill.active {
      background: rgba(0, 229, 255, 0.12);
      border-color: var(--rc, #00e5ff);
      color: #ffffff;
      box-shadow: 0 0 14px rgba(0, 229, 255, 0.25);
    }

    .hl-filter-pill.pill-all.active {
      background: rgba(0, 229, 255, 0.15);
      border-color: #00e5ff;
      color: #00e5ff;
    }

    .hl-filter-pill .pill-dot {
      width: 7px;
      height: 7px;
      border-radius: 50%;
    }

    .hl-filter-pill .pill-dot.dot-all {
      background: #00e5ff;
    }

    .hl-filter-pill .pill-count {
      background: rgba(255, 255, 255, 0.08);
      border-radius: 999px;
      padding: 1px 7px;
      font-size: 11px;
      color: #cbd5e1;
      font-weight: 700;
    }

    /* CARD VERDICT STRIP */
    .hl-card-verdict-strip {
      display: flex;
      align-items: center;
      gap: 10px;
      padding: 10px 16px;
      background: rgba(13, 21, 39, 0.7);
      border-bottom: 1px solid rgba(255, 255, 255, 0.06);
    }

    .hl-rung-code {
      margin-left: auto;
      font-size: 11px;
      font-weight: 800;
      color: var(--rc, #00e5ff);
      background: rgba(0, 229, 255, 0.08);
      border: 1px solid rgba(0, 229, 255, 0.25);
      border-radius: 4px;
      padding: 2px 8px;
    }

    /* MALWARE SUB-CARD PAGINATION */
    .hl-malware-pagination {
      display: flex;
      justify-content: space-between;
      align-items: center;
      flex-wrap: wrap;
      gap: 8px;
      padding: 8px 12px;
      background: rgba(11, 18, 32, 0.5);
      border: 1px dashed rgba(255, 255, 255, 0.1);
      border-radius: 8px;
      margin-top: 8px;
    }

    .hl-mal-page-info {
      font-size: 11.5px;
      color: #8a99ba;
      font-weight: 600;
    }

    .hl-mal-page-actions {
      display: flex;
      align-items: center;
      gap: 8px;
    }

    .hl-mal-toggle-btn {
      background: #0f1c32;
      border: 1px solid rgba(0, 229, 255, 0.3);
      color: #00e5ff;
      font-size: 11px;
      font-weight: 700;
      border-radius: 4px;
      padding: 3px 8px;
      cursor: pointer;
      transition: all 0.2s ease;
    }

    .hl-mal-toggle-btn:hover {
      background: rgba(0, 229, 255, 0.15);
    }

    .hl-mal-btn-group {
      display: flex;
      align-items: center;
      gap: 4px;
    }

    .hl-mal-nav-btn {
      width: 22px;
      height: 22px;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      background: #0f1c32;
      border: 1px solid rgba(255, 255, 255, 0.15);
      color: #cbd5e1;
      font-size: 12px;
      font-weight: 700;
      border-radius: 4px;
      cursor: pointer;
    }

    .hl-mal-nav-btn:hover:not(:disabled) {
      background: #1e293b;
      color: #00e5ff;
    }

    .hl-mal-nav-btn:disabled {
      opacity: 0.3;
      cursor: not-allowed;
    }

    .hl-mal-page-num {
      font-size: 11px;
      color: #94a3b8;
      padding: 0 4px;
      font-weight: 700;
    }

    /* EMPTY STATE */
    .hl-empty-state {
      text-align: center;
      padding: 40px 20px;
      background: rgba(13, 21, 39, 0.4);
      border: 1px dashed rgba(255, 255, 255, 0.1);
      border-radius: 12px;
      margin: 16px 0;
    }

    .hl-empty-icon {
      font-size: 32px;
      display: block;
      margin-bottom: 8px;
    }

    .hl-empty-title {
      font-size: 16px;
      font-weight: 700;
      color: #ffffff;
      margin-bottom: 4px;
    }

    .hl-empty-desc {
      font-size: 13px;
      color: #94a3b8;
      max-width: 50ch;
      margin: 0 auto 16px;
    }

    .hl-reset-filter-btn {
      background: #0f1c32;
      border: 1px solid #00e5ff;
      color: #00e5ff;
      font-size: 12px;
      font-weight: 700;
      padding: 6px 16px;
      border-radius: 6px;
      cursor: pointer;
      transition: all 0.2s ease;
    }

    .hl-reset-filter-btn:hover {
      background: rgba(0, 229, 255, 0.15);
    }
  `]
})
export class ThreatRadarWidgetComponent implements OnInit {
  private http = inject(HttpClient);
  private sanitizer = inject(DomSanitizer);

  public onScopeChanged(scope: { domain: string; tech: string; label: string }): void {
    this.selectedDomain = scope.domain || 'ALL';
    this.selectedTech = scope.tech || 'ALL';
    this.loadThreatRadarData();
  }

  // Top Main View Tab State ('board' | 'hitlist')
  public activeMainView: 'board' | 'hitlist' = 'board';

  // Hit List Data & State
  public hitlistData: HitListPayload = DEFAULT_HITLIST_DATA;
  public hitlistVerdictOrder: Array<'ACT' | 'ATTEND' | 'MONITOR' | 'WATCH' | 'TRACK'> = ['ACT', 'ATTEND', 'MONITOR', 'WATCH', 'TRACK'];
  public hitlistFilterVerdict: 'ALL' | 'ACT' | 'ATTEND' | 'MONITOR' | 'WATCH' | 'TRACK' = 'ALL';
  public hitlistGlobalPage: number = 1;
  public hitlistPageSize: number = 5;
  public hitlistPageMap: Record<string, number> = {
    ACT: 1,
    ATTEND: 1,
    MONITOR: 1,
    WATCH: 1,
    TRACK: 1
  };
  public malwarePageMap: Record<string, number> = {};
  public malwarePageSize: number = 2;
  public expandedMalwareThreatIds: Set<string> = new Set();
  public blockedThreatIds: Set<string> = new Set();
  public blockedMalwareNames: Set<string> = new Set();
  public hideNotApplicable: boolean = false;
  public activeMenuId: string | null = null;
  public activeSubMenuId: string | null = null;
  public isToastVisible: boolean = false;
  public toastMessage: string = '';
  private toastTimer: any = null;
  public automatePlatforms: string[] = [
    'SOAR (XSOAR / Splunk SOAR)',
    'Firewall / IPS',
    'WAF',
    'EDR / XDR',
    'SIEM',
    'DNS / Secure Web Gateway'
  ];

  public allCandidateThreats: ThreatItem[] = [];
  public top10Threats: ThreatItem[] = [];
  public isAllThreatsExpanded: boolean = false;
  public totalOpenGaps = 0;
  public totalCriticalGaps = 0;
  public totalDevices = 0;
  public isLoading = false;
  public isCampaignsExpanded = false;
  public isActorsExpanded = false;
  public isMalwareExpanded = false;

  // Dynamic Metadata from Funnel
  public globalCvePool = 0;
  public epssThreshold = 0.36;
  public cvssThreshold = 7.0;

  // 1. Filtration Funnel Data Structure (Populated dynamically from Backend / DB)
  public funnelSteps: FunnelStep[] = [
    {
      title: 'All known vulnerabilities',
      count: 385524,
      percentKept: 'baseline',
      color: '#1e293b',
      poly: 'polygon(0% 0%, 100% 0%, 88% 100%, 12% 100%)',
      tag: 'GLOBAL POOL'
    },
    {
      title: 'Found in my environment (VA scan & Version-confirmed)',
      count: 821,
      percentKept: '0.21% kept',
      color: '#1e40af',
      poly: 'polygon(12% 0%, 88% 0%, 76% 100%, 24% 100%)',
      tag: 'VA SCAN & VERSION MATCH'
    },
    {
      title: '…that are exploitable',
      count: 318,
      percentKept: '38.7% kept',
      color: '#b45309',
      poly: 'polygon(24% 0%, 76% 0%, 64% 100%, 36% 100%)',
      tag: 'CISA KEV / EPSS'
    },
    {
      title: '…exposed → your verdict list',
      count: 200,
      percentKept: '62.9% kept',
      color: '#dc2626',
      poly: 'polygon(36% 0%, 64% 0%, 52% 100%, 48% 100%)',
      tag: 'EXPOSED ESTATE'
    }
  ];

  // Dynamic Intelligence Feeds
  public intelligenceFeeds: IntelFeed[] = [
    { name: 'CISA KEV', url: 'https://www.cisa.gov/known-exploited-vulnerabilities-catalog' },
    { name: 'MITRE ATT&CK', url: 'https://attack.mitre.org' },
    { name: 'AlienVault OTX', url: 'https://otx.alienvault.com' },
    { name: 'VulnCheck', url: 'https://vulncheck.com' },
    { name: 'Vendor CERT', url: 'https://security.paloaltonetworks.com' },
    { name: 'MISP Galaxy', url: 'https://galaxy.misp-project.org' },
    { name: 'OSV', url: 'https://osv.dev' },
    { name: 'ThreatFox', url: 'https://threatfox.abuse.ch' }
  ];

  // Selected threat for popup modal
  public selectedModalThreat: ThreatItem | null = null;
  public hoveredThreat: ThreatItem | null = null;
  public isDescExpanded = false;
  public activeModalTab: 'A' | 'B' | 'C' = 'A';

  // All Vulnerabilities Pop-up Modal State
  public isAllThreatsModalOpen = false;
  public modalVerdictFilter: 'ALL' | 'ACT' | 'ATTEND' | 'WATCH' | 'MONITOR' = 'ALL';
  public modalSearchQuery = '';

  // Custom Dropdown Open States
  public isDomainDropdownOpen = false;
  public isTechDropdownOpen = false;
  public isExportMenuOpen = false;

  // Active Filter Selections
  public selectedDomain = 'ALL';
  public selectedTech = 'ALL';

  // Dynamically constructed domains and technologies
  public domainList: DomainItem[] = [];
  public availableTechList: TechItem[] = [];
  private techLabelMap = new Map<string, string>();
  private techDomainMap = new Map<string, string>();

  private domainIconMap: Record<string, string> = {
    'Identity & Access': '👤',
    'Application Security': '🛡️',
    'Endpoint Security': '💻',
    'Network Security': '🌐',
    'Data Security': '🔒',
    'Email Security': '✉️',
    'Security Operations': '📊'
  };

  private techIconMap: Record<string, string> = {
    NGFW: '🔥',
    VPN: '🔑',
    ActiveDirectory: '🗂️',
    IAM: '🪪',
    EndpointSecurity: '💻',
    RoutersSwitches: '🔀',
    AntiMalware: '🦠',
    Microsegmentation: '🧩',
    SWG: '🚪',
    NAC: '🛑',
    IPS: '⚡',
    Wireless: '📡',
    SDWAN: '🌐',
    WAF: '🧱',
    AppSec: '⚙️',
    DataSec: '🗄️',
    EmailSec: '✉️',
    SecMon: '🔭',
    VM: '🔍'
  };

  @HostListener('window:keydown.escape')
  public onEscKey(): void {
    if (this.selectedModalThreat) {
      this.closeModal();
    } else if (this.isAllThreatsModalOpen) {
      this.closeAllThreatsModal();
    }
    this.isDomainDropdownOpen = false;
    this.isTechDropdownOpen = false;
    this.isExportMenuOpen = false;
    this.activeMenuId = null;
    this.activeSubMenuId = null;
  }

  @HostListener('document:click')
  public onDocClick(): void {
    this.isDomainDropdownOpen = false;
    this.isTechDropdownOpen = false;
    this.isExportMenuOpen = false;
    this.activeMenuId = null;
    this.activeSubMenuId = null;
  }

  ngOnInit(): void {
    this.initHitlistState();
    this.loadThreatRadarData();
  }

  /* HIT LIST & BUILD SPEC METHODS */
  private initHitlistState(): void {
    try {
      const storedBlocked = localStorage.getItem('cyq_blocked');
      if (storedBlocked) {
        this.blockedThreatIds = new Set(JSON.parse(storedBlocked));
      }
    } catch (e) {
      this.blockedThreatIds = new Set();
    }

    try {
      const storedMal = localStorage.getItem('cyq_blocked_mal');
      if (storedMal) {
        this.blockedMalwareNames = new Set(JSON.parse(storedMal));
      }
    } catch (e) {
      this.blockedMalwareNames = new Set();
    }
  }

  private persistBlocked(): void {
    try {
      localStorage.setItem('cyq_blocked', JSON.stringify([...this.blockedThreatIds]));
    } catch (e) {}
  }

  private persistMalware(): void {
    try {
      localStorage.setItem('cyq_blocked_mal', JSON.stringify([...this.blockedMalwareNames]));
    } catch (e) {}
  }

  public setMainView(view: 'board' | 'hitlist'): void {
    this.activeMainView = view;
  }

  public getVerdictColor(v: string): string {
    const map: Record<string, string> = {
      ACT: '#e0463f',
      ATTEND: '#e8802f',
      MONITOR: '#c99a2f',
      WATCH: '#2f9e8b',
      TRACK: '#6b7891'
    };
    return map[v] || '#6b7891';
  }

  public getVerdictLabel(v: string): string {
    const map: Record<string, string> = {
      ACT: 'ACT NOW',
      ATTEND: 'ATTEND',
      MONITOR: 'MONITOR',
      WATCH: 'WATCH',
      TRACK: 'TRACK'
    };
    return map[v] || v;
  }

  public getVerdictAction(v: string): string {
    const map: Record<string, string> = {
      ACT: 'Act immediately — patch & block today',
      ATTEND: 'You are exposed — harden the gap & block',
      MONITOR: 'Possible exposure — verify, then act',
      WATCH: 'Relevant to your sector — keep watch',
      TRACK: 'Informational — track only'
    };
    return map[v] || '';
  }

  public getHitlistVerdict(rung: number): 'ACT' | 'ATTEND' | 'MONITOR' | 'WATCH' | 'TRACK' {
    const r2v: Record<number, 'ACT' | 'ATTEND' | 'MONITOR' | 'WATCH' | 'TRACK'> = {
      1: 'ACT',
      2: 'ACT',
      3: 'ATTEND',
      4: 'ATTEND',
      5: 'MONITOR',
      6: 'WATCH',
      7: 'TRACK'
    };
    return r2v[rung] || 'TRACK';
  }

  public getHitlistGroup(v: string): HitListItem[] {
    return this.hitlistData.items.filter((it) => this.getHitlistVerdict(it.rung) === v);
  }

  public getSortedGroupItems(v: string): HitListItem[] {
    const items = this.getHitlistGroup(v);
    return items.slice().sort((a, b) => (this.isThreatBlocked(a.id) ? 1 : 0) - (this.isThreatBlocked(b.id) ? 1 : 0));
  }

  public setHitlistVerdictFilter(v: 'ALL' | 'ACT' | 'ATTEND' | 'MONITOR' | 'WATCH' | 'TRACK'): void {
    this.hitlistFilterVerdict = v;
    this.hitlistGlobalPage = 1;
  }

  public onPageSizeChange(): void {
    this.hitlistGlobalPage = 1;
  }

  public onFilterChange(): void {
    this.hitlistGlobalPage = 1;
  }

  public getFilteredHitlistItems(): HitListItem[] {
    let items = this.hitlistData.items || [];
    if (this.hitlistFilterVerdict !== 'ALL') {
      items = items.filter((it) => this.getHitlistVerdict(it.rung) === this.hitlistFilterVerdict);
    }
    if (this.hideNotApplicable) {
      items = items.filter((it) => !this.isThreatBlocked(it.id));
    }
    return items.slice().sort((a, b) => (this.isThreatBlocked(a.id) ? 1 : 0) - (this.isThreatBlocked(b.id) ? 1 : 0));
  }

  public getPaginatedHitlistItems(): HitListItem[] {
    const items = this.getFilteredHitlistItems();
    if (!this.hitlistPageSize || this.hitlistPageSize <= 0) {
      return items;
    }
    const page = this.getHitlistGlobalPage();
    const start = (page - 1) * this.hitlistPageSize;
    return items.slice(start, start + this.hitlistPageSize);
  }

  public getHitlistGlobalPage(): number {
    const totalPages = this.getTotalHitlistPages();
    if (this.hitlistGlobalPage > totalPages) {
      this.hitlistGlobalPage = totalPages;
    }
    return Math.max(1, this.hitlistGlobalPage);
  }

  public getTotalHitlistPages(): number {
    if (!this.hitlistPageSize || this.hitlistPageSize <= 0) return 1;
    const total = this.getFilteredHitlistItems().length;
    return Math.max(1, Math.ceil(total / this.hitlistPageSize));
  }

  public setHitlistGlobalPage(p: number): void {
    const max = this.getTotalHitlistPages();
    this.hitlistGlobalPage = Math.max(1, Math.min(p, max));
  }

  public prevHitlistGlobalPage(): void {
    this.setHitlistGlobalPage(this.getHitlistGlobalPage() - 1);
  }

  public nextHitlistGlobalPage(): void {
    this.setHitlistGlobalPage(this.getHitlistGlobalPage() + 1);
  }

  public getHitlistPageNumbers(): number[] {
    const total = this.getTotalHitlistPages();
    const nums: number[] = [];
    for (let i = 1; i <= total; i++) {
      nums.push(i);
    }
    return nums;
  }

  public getHitlistGlobalRangeText(): string {
    const total = this.getFilteredHitlistItems().length;
    if (total === 0) return '0 of 0 threats';
    if (!this.hitlistPageSize || this.hitlistPageSize <= 0) return `Showing all ${total} of ${total} threats`;
    const page = this.getHitlistGlobalPage();
    const start = (page - 1) * this.hitlistPageSize + 1;
    const end = Math.min(page * this.hitlistPageSize, total);
    return `Showing ${start}–${end} of ${total} threats (Page ${page} of ${this.getTotalHitlistPages()})`;
  }

  // Malware sub-card pagination per threat
  public getPaginatedMalware(it: HitListItem): BlockSourceItem[] {
    const sources = this.getSortedMalware(it.block_sources || []);
    if (this.expandedMalwareThreatIds.has(it.id)) {
      return sources;
    }
    const page = this.malwarePageMap[it.id] || 1;
    const start = (page - 1) * this.malwarePageSize;
    return sources.slice(start, start + this.malwarePageSize);
  }

  public toggleMalwareExpandedForThreat(threatId: string): void {
    if (this.expandedMalwareThreatIds.has(threatId)) {
      this.expandedMalwareThreatIds.delete(threatId);
    } else {
      this.expandedMalwareThreatIds.add(threatId);
    }
  }

  public isMalwareExpandedForThreat(threatId: string): boolean {
    return this.expandedMalwareThreatIds.has(threatId);
  }

  public getMalwarePage(threatId: string): number {
    return this.malwarePageMap[threatId] || 1;
  }

  public getTotalMalwarePages(it: HitListItem): number {
    const total = (it.block_sources || []).length;
    return Math.max(1, Math.ceil(total / this.malwarePageSize));
  }

  public setMalwarePage(threatId: string, page: number, it: HitListItem): void {
    const max = this.getTotalMalwarePages(it);
    this.malwarePageMap[threatId] = Math.max(1, Math.min(page, max));
  }

  public prevMalwarePage(it: HitListItem): void {
    this.setMalwarePage(it.id, this.getMalwarePage(it.id) - 1, it);
  }

  public nextMalwarePage(it: HitListItem): void {
    this.setMalwarePage(it.id, this.getMalwarePage(it.id) + 1, it);
  }

  public getPaginatedGroupItems(v: string): HitListItem[] {
    const sorted = this.getSortedGroupItems(v);
    if (!this.hitlistPageSize || this.hitlistPageSize <= 0) {
      return sorted;
    }
    const page = this.getGroupPage(v);
    const start = (page - 1) * this.hitlistPageSize;
    return sorted.slice(start, start + this.hitlistPageSize);
  }

  public getGroupPage(v: string): number {
    return this.hitlistPageMap[v] || 1;
  }

  public getTotalGroupPages(v: string): number {
    if (!this.hitlistPageSize || this.hitlistPageSize <= 0) return 1;
    const total = this.getSortedGroupItems(v).length;
    return Math.max(1, Math.ceil(total / this.hitlistPageSize));
  }

  public setGroupPage(v: string, page: number): void {
    const max = this.getTotalGroupPages(v);
    const clamped = Math.max(1, Math.min(page, max));
    this.hitlistPageMap[v] = clamped;
  }

  public prevGroupPage(v: string): void {
    this.setGroupPage(v, this.getGroupPage(v) - 1);
  }

  public nextGroupPage(v: string): void {
    this.setGroupPage(v, this.getGroupPage(v) + 1);
  }

  public getPageNumbers(v: string): number[] {
    const total = this.getTotalGroupPages(v);
    const nums: number[] = [];
    for (let i = 1; i <= total; i++) {
      nums.push(i);
    }
    return nums;
  }

  public getPaginationRangeText(v: string): string {
    const total = this.getSortedGroupItems(v).length;
    if (total === 0) return '0 of 0';
    if (!this.hitlistPageSize || this.hitlistPageSize <= 0) return `Showing 1–${total} of ${total}`;
    const page = this.getGroupPage(v);
    const start = (page - 1) * this.hitlistPageSize + 1;
    const end = Math.min(page * this.hitlistPageSize, total);
    return `Showing ${start}–${end} of ${total}`;
  }

  public getSortedMalware(sources: BlockSourceItem[]): BlockSourceItem[] {
    if (!sources || !sources.length) return [];
    return sources.slice().sort((a, b) => (this.isMalwareBlocked(a.name) ? 1 : 0) - (this.isMalwareBlocked(b.name) ? 1 : 0));
  }

  public isThreatBlocked(id: string): boolean {
    return this.blockedThreatIds.has(id);
  }

  public isMalwareBlocked(name: string): boolean {
    return this.blockedMalwareNames.has(name);
  }

  public setThreatApplicable(id: string, applicable: boolean): void {
    if (applicable) {
      this.blockedThreatIds.delete(id);
      this.showToast(`Marked applicable: ${id}`);
    } else {
      this.blockedThreatIds.add(id);
      this.showToast(`Marked not applicable: ${id}`);
    }
    this.persistBlocked();
  }

  public setMalwareApplicable(name: string, applicable: boolean): void {
    if (applicable) {
      this.blockedMalwareNames.delete(name);
      this.showToast(`Marked applicable: ${name}`);
    } else {
      this.blockedMalwareNames.add(name);
      this.showToast(`Marked not applicable — excluded from exports: ${name}`);
    }
    this.persistMalware();
  }

  public getActiveTargetsCount(): number {
    const targetSet = new Set<string>();
    this.hitlistData.items.forEach((it) => {
      (it.block_sources || []).forEach((s) => {
        if (!this.blockedMalwareNames.has(s.name)) {
          targetSet.add(s.name);
        }
      });
    });
    return targetSet.size;
  }

  public getActiveMalwareCount(it: HitListItem): number {
    return (it.block_sources || []).filter((s) => !this.blockedMalwareNames.has(s.name)).length;
  }

  public getActiveIocCount(itemOrNull: HitListItem | null): number {
    const items = itemOrNull ? [itemOrNull] : this.hitlistData.items;
    let sum = 0;
    items.forEach((it) => {
      if (!itemOrNull && this.blockedThreatIds.has(it.id)) return;
      (it.block_sources || []).forEach((s) => {
        if (!s || this.blockedMalwareNames.has(s.name)) return;
        if (s.counts) {
          sum += (s.counts.hash || 0) + (s.counts.domain || 0) + (s.counts.ip || 0);
        } else {
          sum += (s.hashes?.length || 0) + (s.domains?.length || 0) + (s.ips?.length || 0);
        }
      });
    });
    return sum;
  }

  public getIocRows(itemOrNull?: HitListItem | null, malSourceIndexOrNull?: number | null): Array<{ ioc: string; type: string; mal: string; src: string }> {
    const rows: Array<{ ioc: string; type: string; mal: string; src: string }> = [];
    const items = itemOrNull ? [itemOrNull] : this.hitlistData.items;

    items.forEach((it) => {
      const sources = malSourceIndexOrNull != null && it.block_sources ? [it.block_sources[malSourceIndexOrNull]] : it.block_sources || [];
      sources.forEach((s) => {
        if (!s || this.blockedMalwareNames.has(s.name)) return;
        (s.hashes || []).forEach((x) => rows.push({ ioc: x, type: 'hash', mal: s.name, src: s.attribution }));
        (s.domains || []).forEach((x) => rows.push({ ioc: x, type: 'domain', mal: s.name, src: s.attribution }));
        (s.ips || []).forEach((x) => rows.push({ ioc: x, type: 'ip', mal: s.name, src: s.attribution }));
      });
    });

    const seen = new Set<string>();
    return rows.filter((r) => (seen.has(r.ioc) ? false : (seen.add(r.ioc), true)));
  }

  public scrollToVerdictSec(v: string): void {
    const el = document.getElementById(`sec-${v}`);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }

  public toggleMenu(menuId: string, event?: Event): void {
    if (event) {
      event.stopPropagation();
    }
    if (this.activeMenuId === menuId) {
      this.activeMenuId = null;
      this.activeSubMenuId = null;
    } else {
      this.activeMenuId = menuId;
      this.activeSubMenuId = null;
    }
  }

  public toggleSubMenu(subId: string, event?: Event): void {
    if (event) {
      event.stopPropagation();
    }
    this.activeSubMenuId = this.activeSubMenuId === subId ? null : subId;
  }

  public isSubMenuOpen(subId: string): boolean {
    return this.activeSubMenuId === subId;
  }

  public copyAllIocs(): void {
    const rows = this.getIocRows(null);
    const txt = rows.map((r) => r.ioc).join('\n');
    this.copyToClipboard(txt, `Copied ${rows.length} IOCs to clipboard`);
  }

  public copyItemIocs(it: HitListItem): void {
    const rows = this.getIocRows(it);
    const txt = rows.map((r) => r.ioc).join('\n');
    this.copyToClipboard(txt, `Copied ${rows.length} IOCs for ${it.id} to clipboard`);
  }

  private copyToClipboard(txt: string, successMsg: string): void {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(txt).then(
        () => this.showToast(successMsg),
        () => this.copyFallback(txt, successMsg)
      );
    } else {
      this.copyFallback(txt, successMsg);
    }
  }

  private copyFallback(txt: string, successMsg: string): void {
    const ta = document.createElement('textarea');
    ta.value = txt;
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.focus();
    ta.select();
    try {
      document.execCommand('copy');
      this.showToast(successMsg);
    } catch (e) {
      this.showToast('Copy blocked by browser — use Download instead');
    }
    document.body.removeChild(ta);
  }

  public downloadIocs(fmt: 'txt' | 'csv' | 'stix'): void {
    const rows = this.getIocRows(null);
    this.executeIocDownload(rows, 'all_targets', fmt);
  }

  public downloadItemIocs(it: HitListItem, fmt: 'txt' | 'csv' | 'stix'): void {
    const rows = this.getIocRows(it);
    this.executeIocDownload(rows, it.id, fmt);
  }

  private executeIocDownload(rows: Array<{ ioc: string; type: string; mal: string; src: string }>, scopeName: string, fmt: 'txt' | 'csv' | 'stix'): void {
    this.activeMenuId = null;
    let data = '';
    let ext = 'txt';
    let mime = 'text/plain';

    if (fmt === 'csv') {
      data = 'indicator,type,malware_or_actor,attribution\n' + rows.map((r) => [r.ioc, r.type, r.mal, r.src].join(',')).join('\n');
      ext = 'csv';
      mime = 'text/csv';
    } else if (fmt === 'stix') {
      const now = new Date().toISOString();
      const pat = (r: { ioc: string; type: string }) =>
        r.type === 'hash'
          ? `[file:hashes.'SHA-256' = '${r.ioc}']`
          : r.type === 'ip'
          ? `[ipv4-addr:value = '${String(r.ioc).split(':')[0]}']`
          : `[domain-name:value = '${r.ioc}']`;
      const uid = () => (crypto && crypto.randomUUID ? crypto.randomUUID() : 'x' + Math.random().toString(16).slice(2));
      const objs = rows.map((r) => ({
        type: 'indicator',
        spec_version: '2.1',
        id: 'indicator--' + uid(),
        created: now,
        modified: now,
        name: r.mal + ' indicator',
        pattern: pat(r),
        pattern_type: 'stix',
        valid_from: now,
        labels: ['malicious-activity']
      }));
      data = JSON.stringify({ type: 'bundle', id: 'bundle--cyq-' + uid(), objects: objs }, null, 2);
      ext = 'json';
      mime = 'application/json';
    } else {
      data = rows.map((r) => r.ioc).join('\n');
      ext = 'txt';
      mime = 'text/plain';
    }

    const name = `cyq_iocs_${String(scopeName).replace(/[^A-Za-z0-9._-]+/g, '_')}.${ext}`;
    const blob = new Blob([data], { type: mime });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = name;
    document.body.appendChild(a);
    a.click();
    setTimeout(() => {
      URL.revokeObjectURL(url);
      a.remove();
    }, 150);
    this.showToast(`Downloaded ${rows.length} IOCs (${ext.toUpperCase()})`);
  }

  public automatePlatform(platform: string): void {
    this.activeMenuId = null;
    const rows = this.getIocRows(null);
    this.showToast(`Queued ${rows.length} IOCs → ${platform} · demo: connect ${platform.split(' ')[0]} API to push live`);
  }

  public automateItemPlatform(it: HitListItem, platform: string): void {
    this.activeMenuId = null;
    const rows = this.getIocRows(it);
    this.showToast(`Queued ${rows.length} IOCs for ${it.id} → ${platform} · demo: connect ${platform.split(' ')[0]} API to push live`);
  }

  public getFlagSvg(cc: string): SafeHtml {
    const code = String(cc || '').trim().toUpperCase();
    const star = (cx: number, cy: number, r: number, f: string) => {
      let p = '';
      for (let i = 0; i < 10; i++) {
        const a = (Math.PI / 5) * i - Math.PI / 2;
        const rr = i % 2 ? r * 0.382 : r;
        p += (i ? 'L' : 'M') + (cx + rr * Math.cos(a)).toFixed(3) + ' ' + (cy + rr * Math.sin(a)).toFixed(3);
      }
      return '<path d="' + p + 'Z" fill="' + f + '"/>';
    };
    const cres = (cx: number, cy: number, r: number, f: string, cut: string) => {
      return (
        '<circle cx="' + cx + '" cy="' + cy + '" r="' + r + '" fill="' + f + '"/>' +
        '<circle cx="' + (cx + r * 0.38).toFixed(3) + '" cy="' + cy + '" r="' + (r * 0.82).toFixed(3) + '" fill="' + cut + '"/>'
      );
    };
    const hstripe = (cols: string[]) => {
      return cols
        .map((c, i) => '<rect y="' + ((i * 2) / cols.length).toFixed(3) + '" width="3" height="' + (2 / cols.length).toFixed(3) + '" fill="' + c + '"/>')
        .join('');
    };

    const flags: Record<string, string> = {
      RU: '<rect width="3" height="2" fill="#0039A6"/><rect width="3" height="0.667" fill="#fff"/><rect y="1.333" width="3" height="0.667" fill="#D52B1E"/>',
      VN: '<rect width="3" height="2" fill="#DA251D"/>' + star(1.5, 1, 0.62, '#FF0'),
      CN: '<rect width="3" height="2" fill="#DE2910"/>' + star(0.6, 0.5, 0.32, '#FFDE00') + star(1.15, 0.22, 0.1, '#FFDE00') + star(1.35, 0.45, 0.1, '#FFDE00') + star(1.35, 0.8, 0.1, '#FFDE00') + star(1.15, 1.05, 0.1, '#FFDE00'),
      IR: '<rect width="3" height="2" fill="#fff"/><rect width="3" height="0.667" fill="#239F40"/><rect y="1.333" width="3" height="0.667" fill="#DA0000"/>',
      NG: '<rect width="3" height="2" fill="#fff"/><rect width="1" height="2" fill="#008751"/><rect x="2" width="1" height="2" fill="#008751"/>',
      PK: '<rect width="3" height="2" fill="#01411C"/><rect width="0.75" height="2" fill="#fff"/>' + cres(2.0, 1, 0.4, '#fff', '#01411C') + star(2.42, 0.68, 0.16, '#fff'),
      MY: '<rect width="3" height="2" fill="#CC0001"/><rect y="0.143" width="3" height="0.143" fill="#fff"/><rect y="0.429" width="3" height="0.143" fill="#fff"/><rect y="0.714" width="3" height="0.143" fill="#fff"/><rect y="1.0" width="3" height="0.143" fill="#fff"/><rect y="1.286" width="3" height="0.143" fill="#fff"/><rect y="1.571" width="3" height="0.143" fill="#fff"/><rect y="1.857" width="3" height="0.143" fill="#fff"/><rect width="1.5" height="1" fill="#010066"/>' + cres(0.6, 0.5, 0.28, '#FC0', '#010066') + star(1.02, 0.5, 0.16, '#FC0'),
      US: '<rect width="3" height="2" fill="#B22234"/><rect y="0.154" width="3" height="0.154" fill="#fff"/><rect y="0.462" width="3" height="0.154" fill="#fff"/><rect y="0.769" width="3" height="0.154" fill="#fff"/><rect y="1.077" width="3" height="0.154" fill="#fff"/><rect y="1.385" width="3" height="0.154" fill="#fff"/><rect y="1.692" width="3" height="0.154" fill="#fff"/><rect width="1.2" height="1.077" fill="#3C3B6E"/>' + [0.2, 0.5, 0.8, 1.1].flatMap((x) => [0.25, 0.55, 0.85].map((y) => '<circle cx="' + x + '" cy="' + y + '" r="0.05" fill="#fff"/>')).join(''),
      KP: '<rect width="3" height="2" fill="#024FA2"/><rect y="0.45" width="3" height="1.1" fill="#fff"/><rect y="0.6" width="3" height="0.8" fill="#ED1C27"/><circle cx="0.95" cy="1" r="0.32" fill="#fff"/>' + star(0.95, 1, 0.22, '#ED1C27'),
      IN: '<rect width="3" height="2" fill="#fff"/><rect width="3" height="0.667" fill="#FF9933"/><rect y="1.333" width="3" height="0.667" fill="#138808"/><circle cx="1.5" cy="1" r="0.2" fill="none" stroke="#000080" stroke-width="0.04"/>',
      UA: '<rect width="3" height="2" fill="#FFD500"/><rect width="3" height="1" fill="#005BBB"/>',
      KR: '<rect width="3" height="2" fill="#fff"/><circle cx="1.5" cy="1" r="0.33" fill="#CD2E3A"/><path d="M1.17 1 a0.165 0.165 0 0 1 0.33 0 a0.165 0.165 0 0 0 0.33 0 a0.33 0.33 0 0 1 -0.66 0 z" fill="#0047A0"/>',
      GB: '<rect width="3" height="2" fill="#012169"/><path d="M0 0 L3 2 M3 0 L0 2" stroke="#fff" stroke-width="0.4"/><path d="M1.5 0 V2 M0 1 H3" stroke="#fff" stroke-width="0.5"/><path d="M1.5 0 V2 M0 1 H3" stroke="#C8102E" stroke-width="0.3"/>',
      FR: '<rect width="3" height="2" fill="#fff"/><rect width="1" height="2" fill="#0055A4"/><rect x="2" width="1" height="2" fill="#EF4135"/>',
      DE: hstripe(['#000', '#DD0000', '#FFCE00']),
      SY: hstripe(['#CE1126', '#fff', '#000']) + star(1.2, 1, 0.14, '#007A3D') + star(1.8, 1, 0.14, '#007A3D')
    };

    if (!flags[code]) return '';
    const svgStr = `<svg class="hl-flag" viewBox="0 0 3 2" width="18" height="12" preserveAspectRatio="none">${flags[code]}</svg>`;
    return this.sanitizer.bypassSecurityTrustHtml(svgStr);
  }

  public showToast(message: string): void {
    this.toastMessage = message;
    this.isToastVisible = true;
    if (this.toastTimer) {
      clearTimeout(this.toastTimer);
    }
    this.toastTimer = setTimeout(() => {
      this.isToastVisible = false;
    }, 2500);
  }

  public openAllThreatsModal(): void {
    this.isAllThreatsModalOpen = true;
    this.modalVerdictFilter = 'ALL';
    this.modalSearchQuery = '';
  }

  public closeAllThreatsModal(): void {
    this.isAllThreatsModalOpen = false;
    this.modalSearchQuery = '';
  }

  public setModalVerdictFilter(filter: 'ALL' | 'ACT' | 'ATTEND' | 'WATCH' | 'MONITOR'): void {
    this.modalVerdictFilter = filter;
  }

  public getVerdictCountInAll(verdict: 'ACT' | 'ATTEND' | 'WATCH' | 'MONITOR'): number {
    return this.allCandidateThreats.filter((t) => t.verdict === verdict).length;
  }

  public get filteredModalThreats(): ThreatItem[] {
    let list = this.allCandidateThreats;

    // Verdict filter (ALL, ACT, ATTEND, WATCH, MONITOR, TRACK)
    if (this.modalVerdictFilter !== 'ALL') {
      list = list.filter((t) => t.verdict === this.modalVerdictFilter);
    }

    // Search query
    const q = (this.modalSearchQuery || '').trim().toLowerCase();
    if (q) {
      list = list.filter((t) =>
        (t.cve_id && t.cve_id.toLowerCase().includes(q)) ||
        (t.title && t.title.toLowerCase().includes(q)) ||
        (t.tech && t.tech.toLowerCase().includes(q)) ||
        (t.tech_label && t.tech_label.toLowerCase().includes(q)) ||
        (t.verdict && t.verdict.toLowerCase().includes(q)) ||
        (t.sev && t.sev.toLowerCase().includes(q)) ||
        (t.category && t.category.toLowerCase().includes(q)) ||
        (t.vulncheck_exploit_type && t.vulncheck_exploit_type.toLowerCase().includes(q))
      );
    }

    return list;
  }

  public loadThreatRadarData(): void {
    this.isLoading = true;
    const techParam = this.selectedTech || (this.selectedDomain ? this.selectedDomain : 'All');
    const url = `${BASE_URL}/executive-dashboard/threat-radar?tech=${encodeURIComponent(techParam)}`;

    this.http.get<ThreatRadarResponse>(url).subscribe({
      next: (res) => {
        this.totalOpenGaps = res.total_open_gaps ?? 0;
        this.totalCriticalGaps = res.total_critical_gaps ?? 0;
        this.totalDevices = res.total_devices ?? 0;

        let allThreats = res.threats || [];
        if (allThreats.length > 0) {
          allThreats = allThreats.map(t => this.enrichThreat(t));
        }

        // Dynamic Funnel Metadata - Sourced from VA Scan & Version-Confirmed Asset Telemetry
        if (res.metadata?.funnel_summary) {
          const fs = res.metadata.funnel_summary as any;
          const globalCount = fs.global_cve_pool || 385524;
          this.globalCvePool = globalCount;
          this.funnelSteps[0].count = globalCount;

          // Stage 2: Found in my environment (VA Scan & Version Confirmed) -> 821 unique scanned CVEs
          const stage2Count = fs.va_scan_hits_count || 821;
          this.funnelSteps[1].count = stage2Count;
          this.funnelSteps[1].percentKept = `${((stage2Count / globalCount) * 100).toFixed(2)}% kept`;

          // Stage 3: Exploitable Pool (CISA KEV / EPSS / Exploit Available) -> 318
          const stage3Count = fs.exploitable_pool || 318;
          this.funnelSteps[2].count = stage3Count;
          this.funnelSteps[2].percentKept = `${((stage3Count / stage2Count) * 100).toFixed(1)}% kept`;

          // Stage 4: Exposed estate verdict list across monitored technologies (applied to Stage 3 exploitable pool) -> 200
          const stage4Count = fs.exposed_verdict_count || allThreats.length || 200;
          this.funnelSteps[3].count = stage4Count;
          this.funnelSteps[3].percentKept = `${((stage4Count / stage3Count) * 100).toFixed(1)}% kept`;
        }
        if (res.metadata?.thresholds?.epss_threshold) {
          this.epssThreshold = res.metadata.thresholds.epss_threshold;
        }
        if (res.metadata?.thresholds?.cvss_threshold) {
          this.cvssThreshold = res.metadata.thresholds.cvss_threshold;
        }

        // Dynamic Intelligence Feeds
        if (res.intelligence_feeds && res.intelligence_feeds.length > 0) {
          this.intelligenceFeeds = res.intelligence_feeds;
        } else {
          this.intelligenceFeeds = [
            { name: 'CISA KEV', url: 'https://www.cisa.gov/known-exploited-vulnerabilities-catalog' },
            { name: 'MITRE ATT&CK', url: 'https://attack.mitre.org' },
            { name: 'AlienVault OTX', url: 'https://otx.alienvault.com' },
            { name: 'VulnCheck', url: 'https://vulncheck.com' },
            { name: 'Vendor CERT', url: 'https://security.paloaltonetworks.com' },
            { name: 'MISP Galaxy', url: 'https://galaxy.misp-project.org' },
            { name: 'OSV', url: 'https://osv.dev' },
            { name: 'ThreatFox', url: 'https://threatfox.abuse.ch' },
          ];
        }

        // Build Dynamic Domain and Technology catalogs
        this.buildDynamicDomainsAndTechs(res.domains_summary, allThreats, res.available_techs);

        // Sort all candidate threats by vulnerability ranking:
        // 1. Verdict: ACT (0) > ATTEND (1) > WATCH (2) > MONITOR (3)
        // 2. Smallest radius r (closer to center)
        const verdictWeight: Record<string, number> = { ACT: 0, ATTEND: 1, WATCH: 2, MONITOR: 3, TRACK: 4 };
        const sortedThreats = [...allThreats].sort((a, b) => {
          const vA = verdictWeight[a.verdict] ?? 99;
          const vB = verdictWeight[b.verdict] ?? 99;
          if (vA !== vB) return vA - vB;
          return (a.r || 999) - (b.r || 999);
        });

        this.allCandidateThreats = sortedThreats;
        this.top10Threats = sortedThreats.slice(0, 10);
        this.isLoading = false;
      },
      error: (err) => {
        console.warn('API threat radar failed:', err);
        this.buildDynamicDomainsAndTechs(undefined, [], []);
        this.allCandidateThreats = [];
        this.top10Threats = [];
        this.totalCriticalGaps = 0;
        this.totalOpenGaps = 0;
        this.totalDevices = 0;
        this.isLoading = false;
      }
    });
  }

  /**
   * Build Domain and Technology lists dynamically from API response metadata and threat records.
   */
  private buildDynamicDomainsAndTechs(
    domainsSummary?: Record<string, string[]>,
    threats: ThreatItem[] = [],
    availableTechKeys: string[] = []
  ): void {
    this.techLabelMap.clear();
    this.techDomainMap.clear();

    const domainMap = new Map<string, Set<string>>();

    // 1. Ingest from threats catalog
    threats.forEach((t) => {
      const tech = t.tech;
      const domain = t.domain || this.getDomainForTech(tech);
      const label = t.tech_label || this.formatTechLabel(tech);

      this.techLabelMap.set(tech, label);
      this.techDomainMap.set(tech, domain);

      if (!domainMap.has(domain)) {
        domainMap.set(domain, new Set<string>());
      }
      domainMap.get(domain)?.add(tech);
    });

    // 2. Ingest from domains_summary
    if (domainsSummary) {
      Object.entries(domainsSummary).forEach(([domainName, techKeys]) => {
        if (!domainMap.has(domainName)) {
          domainMap.set(domainName, new Set<string>());
        }
        techKeys.forEach((k) => {
          domainMap.get(domainName)?.add(k);
          if (!this.techDomainMap.has(k)) {
            this.techDomainMap.set(k, domainName);
          }
          if (!this.techLabelMap.has(k)) {
            this.techLabelMap.set(k, this.formatTechLabel(k));
          }
        });
      });
    }

    // 3. Fallback for any remaining availableTechKeys
    availableTechKeys.forEach((k) => {
      if (!this.techLabelMap.has(k)) {
        this.techLabelMap.set(k, this.formatTechLabel(k));
      }
      if (!this.techDomainMap.has(k)) {
        this.techDomainMap.set(k, 'Network Security');
      }
    });

    // Construct structured Domain items
    this.domainList = Array.from(domainMap.entries()).map(([name, keys]) => ({
      name,
      icon: this.domainIconMap[name] || '🔒',
      techKeys: Array.from(keys)
    }));

    // Construct structured Technology items with icons
    const allUniqueTechs = new Set<string>();
    this.domainList.forEach((d) => d.techKeys.forEach((k) => allUniqueTechs.add(k)));

    this.availableTechList = Array.from(allUniqueTechs).map((key) => ({
      key,
      label: this.getTechLabel(key),
      domain: this.getDomainForTech(key),
      icon: this.getTechIcon(key)
    }));
  }

  public getTechIcon(key: string): string {
    return this.techIconMap[key] || '🛡️';
  }

  public getSelectedTechIcon(): string {
    if (this.selectedTech === 'ALL') {
      return '⚡';
    }
    return this.getTechIcon(this.selectedTech);
  }

  private formatTechLabel(key: string): string {
    const defaultLabels: Record<string, string> = {
      ActiveDirectory: 'Active Directory',
      IAM: 'Identity & Access (IAM)',
      WAF: 'Web App Firewall (WAF)',
      AppSec: 'Application Security (SAST/DAST)',
      EndpointSecurity: 'Endpoint Protection / EDR',
      EmailSec: 'Secure Email Gateway',
      DataSec: 'Data Security & DLP',
      SecMon: 'Security Monitoring (SIEM)',
      VM: 'Vulnerability Management',
      NGFW: 'NGFW / Firewall',
      VPN: 'VPN / Remote Access',
      RoutersSwitches: 'Routers & Switches',
      AntiMalware: 'Anti-Malware & EDR',
      Microsegmentation: 'Microsegmentation',
      SWG: 'SWG / ADC Gateway',
      NAC: 'NAC / 802.1X Admission',
      IPS: 'IPS / Threat Prevention',
      Wireless: 'Wireless & Wi-Fi',
      SDWAN: 'SD-WAN & Edge'
    };
    return defaultLabels[key] || key.replace(/([A-Z])/g, ' $1').trim();
  }

  /**
   * The radar diagram ALWAYS displays the enterprise Top 10 most vulnerable threats.
   */
  public get displayedRadarThreats(): ThreatItem[] {
    return this.top10Threats;
  }

  /**
   * Active threat to outline in the Categorization Match x Exposure matrix.
   */
  public get activeThreatForMatrix(): ThreatItem | null {
    if (this.selectedModalThreat) return this.selectedModalThreat;
    if (this.hoveredThreat) return this.hoveredThreat;
    return this.top10Threats[0] || null;
  }

  /**
   * Coordinates in the SVG matrix for the active threat.
   */
  public getActiveCellCoords(): { x: number; y: number; w: number; h: number } | null {
    const t = this.activeThreatForMatrix;
    if (!t) return null;

    if (t.verdict === 'TRACK' || t.match_level === undefined || t.match === 'TRACK') {
      return { x: 100, y: 196, w: 400, h: 42 };
    }

    const mLevel = this.getThreatMatchLevel(t);
    const eLevel = this.getThreatExposureLevel(t);

    const rowIdx = mLevel === 'Confirmed' ? 0 : mLevel === 'Probable' ? 1 : 2;
    const colIdx = eLevel === 'Contained' ? 0 : eLevel === 'Partial' ? 1 : 2;

    const cw = 133.33;
    const rh = 55;
    return {
      x: Math.round(100 + colIdx * cw),
      y: Math.round(20 + rowIdx * rh),
      w: Math.round(cw),
      h: Math.round(rh)
    };
  }

  /**
   * Get dynamic count of threats per zone in the current scope.
   * In executive dashboard methodology, TRACK represents the background global pool of monitored CVEs.
   */
  public getMatrixZoneCount(zone: 'ACT' | 'ATTEND' | 'WATCH' | 'MONITOR' | 'TRACK'): number {
    if (zone === 'TRACK') {
      const explicitTrack = this.scopedCandidateThreats.filter(t => t.verdict === 'TRACK').length;
      if (explicitTrack > 0) return explicitTrack;
      if (this.globalCvePool > 0) {
        const estateMatches = this.funnelSteps[1]?.count || this.scopedCandidateThreats.length;
        return Math.max(0, this.globalCvePool - estateMatches);
      }
      return 385524;
    }
    return this.scopedCandidateThreats.filter(t => t.verdict === zone).length;
  }

  public getDomainIcon(techOrDomain: string): string {
    const domain = this.getDomainForTech(techOrDomain);
    return this.domainIconMap[domain] || this.domainIconMap[techOrDomain] || '🔒';
  }

  public formatThreatTitle(t: ThreatItem | null): string {
    if (!t) return '';
    const cve = (t.cve_id || '').trim();
    let title = (t.title || '').trim();
    if (!cve) return title;
    title = title.replace(/^CVE-\d{4}-\d+\s*[—:\-·]\s*/i, '').trim();
    return `${cve} — ${title}`;
  }

  /**
   * Technologies nested to the selected domain.
   */
  public get availableTechnologiesForDropdown(): TechItem[] {
    if (this.selectedDomain === 'ALL') {
      return this.availableTechList;
    }
    return this.availableTechList.filter((t) => t.domain === this.selectedDomain);
  }

  public toggleDomainDropdown(e: Event): void {
    e.stopPropagation();
    this.isDomainDropdownOpen = !this.isDomainDropdownOpen;
    this.isTechDropdownOpen = false;
    this.isExportMenuOpen = false;
  }

  public toggleTechDropdown(e: Event): void {
    e.stopPropagation();
    this.isTechDropdownOpen = !this.isTechDropdownOpen;
    this.isDomainDropdownOpen = false;
    this.isExportMenuOpen = false;
  }

  public selectDomain(domain: string): void {
    this.selectedDomain = domain;
    this.isDomainDropdownOpen = false;
    if (this.selectedTech !== 'ALL') {
      const techBelongs = this.availableTechList.find(
        (t) => t.key === this.selectedTech && (domain === 'ALL' || t.domain === domain)
      );
      if (!techBelongs) {
        this.selectedTech = 'ALL';
      }
    }
  }

  public selectTech(tech: string): void {
    this.selectedTech = tech;
    this.isTechDropdownOpen = false;
    if (tech !== 'ALL') {
      const techItem = this.availableTechList.find((t) => t.key === tech);
      if (techItem) {
        this.selectedDomain = techItem.domain;
      }
    }
  }

  public getSelectedDomainLabel(): string {
    if (this.selectedDomain === 'ALL') {
      return `🌐 All Domains (${this.domainList.length})`;
    }
    const found = this.domainList.find((d) => d.name === this.selectedDomain);
    return found ? `${found.icon} ${found.name}` : this.selectedDomain;
  }

  public getSelectedTechLabel(): string {
    if (this.selectedTech === 'ALL') {
      return this.selectedDomain === 'ALL'
        ? `All Technologies (${this.availableTechList.length})`
        : `All ${this.selectedDomain} (${this.availableTechnologiesForDropdown.length})`;
    }
    return this.getTechLabel(this.selectedTech);
  }

  public resetFilters(): void {
    this.selectedDomain = 'ALL';
    this.selectedTech = 'ALL';
    this.isDomainDropdownOpen = false;
    this.isTechDropdownOpen = false;
  }

  public get scopedCandidateThreats(): ThreatItem[] {
    let pool = this.allCandidateThreats;

    if (this.selectedTech !== 'ALL') {
      pool = pool.filter((t) => t.tech === this.selectedTech);
    } else if (this.selectedDomain !== 'ALL') {
      pool = pool.filter((t) => this.getDomainForTech(t.tech) === this.selectedDomain);
    }

    return pool;
  }

  public get displayedCatalogThreats(): ThreatItem[] {
    return this.isAllThreatsExpanded ? this.scopedCandidateThreats : this.top10Threats;
  }

  public toggleAllThreats(): void {
    this.isAllThreatsExpanded = !this.isAllThreatsExpanded;
  }

  public get filteredThreats(): ThreatItem[] {
    return this.scopedCandidateThreats.slice(0, 10);
  }

  public openModal(threat: ThreatItem): void {
    this.selectedModalThreat = this.enrichThreat(threat);
    this.activeModalTab = 'A';
    this.isDescExpanded = false;
    this.isCampaignsExpanded = false;
    this.isActorsExpanded = false;
    this.isMalwareExpanded = false;
  }

  public closeModal(): void {
    this.selectedModalThreat = null;
    this.activeModalTab = 'A';
    this.isDescExpanded = false;
    this.isCampaignsExpanded = false;
    this.isActorsExpanded = false;
    this.isMalwareExpanded = false;
  }

  public isActivelyExploited(t: ThreatItem | null): boolean {
    if (!t) return false;
    if (t.in_kev === true || t.cisa_kev === true) return true;
    const src = (t.source || '').toUpperCase();
    if (src.includes('KEV') || src.includes('CISA')) return true;
    return t.pulse === true;
  }

  public getExploitType(t: ThreatItem | null): string {
    if (!t) return '';
    return t.vulncheck_exploit_type || t.exploit_type || t.exploit_class || this.getCategoryTag(t.category);
  }

  public getVerdictCount(verdict: 'ACT' | 'ATTEND' | 'WATCH' | 'MONITOR' | 'TRACK'): number {
    return this.scopedCandidateThreats.filter((t) => t.verdict === verdict).length;
  }

  public getDomainForTech(tech: string): string {
    if (this.techDomainMap.has(tech)) {
      return this.techDomainMap.get(tech)!;
    }
    switch (tech) {
      case 'ActiveDirectory':
      case 'IAM':
        return 'Identity & Access';
      case 'WAF':
      case 'AppSec':
        return 'Application Security';
      case 'EndpointSecurity':
        return 'Endpoint Security';
      case 'DataSec':
        return 'Data Security';
      case 'EmailSec':
        return 'Email Security';
      case 'SecMon':
      case 'VM':
        return 'Security Operations';
      default:
        return 'Network Security';
    }
  }

  public getDeviceCount(threat: ThreatItem | null): string {
    if (!threat) return '0';
    if (threat.devices_count !== undefined) return String(threat.devices_count);
    const chip = threat.matched?.find(c => c.src === 'cmdb' && !c.label.toLowerCase().includes('tenable') && !c.label.toLowerCase().includes('findings'));
    return chip ? chip.n : '0';
  }

  public getDeviceLabel(threat: ThreatItem | null): string {
    if (!threat) return 'monitored devices';
    if (threat.device_label) return threat.device_label;
    const chip = threat.matched?.find(c => c.src === 'cmdb' && !c.label.toLowerCase().includes('tenable') && !c.label.toLowerCase().includes('findings'));
    return chip ? chip.label : 'monitored devices';
  }

  public getCriticalGapCount(threat: ThreatItem | null): string {
    if (!threat) return '0';
    if (threat.critical_gaps_count !== undefined) return String(threat.critical_gaps_count);
    const chip = threat.matched?.find(c => c.label.toLowerCase().includes('critical'));
    return chip ? chip.n : '0';
  }

  public getOpenGapCount(t: ThreatItem): string {
    if (t.open_gaps_count !== undefined) return String(t.open_gaps_count);
    const auditChip = t.matched?.find((c) => c.src === 'audit');
    return auditChip ? auditChip.n : '0';
  }

  public getBlipX(t: ThreatItem): number {
    const cx = 140;
    const maxr = 104;
    const pr = (t.r / 60) * maxr;
    const rad = (t.ang * Math.PI) / 180;
    return Number((cx + pr * Math.cos(rad)).toFixed(1));
  }

  public getBlipY(t: ThreatItem): number {
    const cy = 140;
    const maxr = 104;
    const pr = (t.r / 60) * maxr;
    const rad = (t.ang * Math.PI) / 180;
    return Number((cy + pr * Math.sin(rad)).toFixed(1));
  }

  public getSourceLabel(src: string): string {
    switch (src) {
      case 'audit': return 'live audit';
      case 'cmdb': return 'inventory';
      case 'kev': return 'CISA KEV';
      case 'closure': return 'remediation';
      default: return src;
    }
  }

  public getTechLabel(t: string): string {
    if (this.techLabelMap.has(t)) {
      return this.techLabelMap.get(t)!;
    }
    return this.formatTechLabel(t);
  }

  public getCategoryTag(category?: string): string {
    if (!category) return 'Actively Exploited';
    const lower = category.toLowerCase();
    if (lower.includes('high likelihood')) return 'High Likelihood';
    if (lower.includes('impactful')) return 'Impactful';
    if (lower.includes('actively') || lower.includes('exploited')) return 'Actively Exploited';
    return 'Actively Exploited';
  }

  public getCategoryTagClass(category?: string): string {
    const tag = this.getCategoryTag(category);
    if (tag === 'High Likelihood') return 'tag-high-likelihood';
    if (tag === 'Impactful') return 'tag-impactful';
    return 'tag-actively-exploited';
  }

  public getMeterWidth(level: string, axis: 'match' | 'expo'): string {
    const map: Record<string, number> = {
      Confirmed: 100,
      Probable: 66,
      Possible: 33,
      Exposed: 100,
      Partial: 55,
      Contained: 22
    };
    const pct = map[level] || 35;
    return `${pct}%`;
  }

  /* 5. THREAT GETTERS & DYNAMIC DATA ENRICHMENT */
  public getThreatDesc(t: ThreatItem | null): string {
    if (!t) return '';
    return t.desc || t.happening || 'A remote vulnerability allows unauthenticated attackers to execute unauthorized commands or exfiltrate data.';
  }

  public isDescLong(t: ThreatItem | null): boolean {
    if (!t) return false;
    const desc = this.getThreatDesc(t);
    const nonBlankLines = desc.split('\n').filter(s => s.trim().length > 0);
    if (nonBlankLines.length >= 4) return true;
    return desc.length >= 290;
  }

  public toggleDescExpanded(): void {
    this.isDescExpanded = !this.isDescExpanded;
  }

  public getThreatHowExploited(t: ThreatItem | null): string {
    if (!t) return '';
    if (t.how_its_happening && t.how_its_happening !== 'LLM lang') return t.how_its_happening;
    if (t.how_exploited && t.how_exploited !== 'LLM lang') return t.how_exploited;
    if (t.happening) return t.happening;
    return 'An unauthenticated remote attacker can exploit this vulnerability over the network to bypass security controls and execute unauthorized actions on affected systems.';
  }

  public getThreatCampaigns(t: ThreatItem | null): string[] {
    if (!t) return [];
    if (t.campaigns && Array.isArray(t.campaigns) && t.campaigns.length) return t.campaigns;
    if (t.campaign && typeof t.campaign === 'string' && t.campaign.trim()) {
      return t.campaign.split(/[;,]/).map(s => s.trim()).filter(Boolean);
    }
    return [];
  }

  public getVisibleCampaigns(t: ThreatItem | null): string[] {
    const list = this.getThreatCampaigns(t);
    return this.isCampaignsExpanded ? list : list.slice(0, 3);
  }

  public toggleCampaignsExpanded(): void {
    this.isCampaignsExpanded = !this.isCampaignsExpanded;
  }

  public getThreatActors(t: ThreatItem | null): string[] {
    if (!t) return [];
    if (t.actors && Array.isArray(t.actors) && t.actors.length) return t.actors;
    if (t.threat_actors && Array.isArray(t.threat_actors) && t.threat_actors.length) return t.threat_actors;
    return [];
  }

  public getVisibleActors(t: ThreatItem | null): string[] {
    const list = this.getThreatActors(t);
    return this.isActorsExpanded ? list : list.slice(0, 3);
  }

  public toggleActorsExpanded(): void {
    this.isActorsExpanded = !this.isActorsExpanded;
  }

  public getThreatMalware(t: ThreatItem | null): string[] {
    if (!t) return [];
    if (t.malware && Array.isArray(t.malware) && t.malware.length) return t.malware;
    if (t.malware_families && Array.isArray(t.malware_families) && t.malware_families.length) return t.malware_families;
    return [];
  }

  public getVisibleMalware(t: ThreatItem | null): string[] {
    const list = this.getThreatMalware(t);
    return this.isMalwareExpanded ? list : list.slice(0, 3);
  }

  public toggleMalwareExpanded(): void {
    this.isMalwareExpanded = !this.isMalwareExpanded;
  }

  public getThreatAttack(t: ThreatItem): [string, string, string][] {
    if (t.attack && t.attack.length) return t.attack;
    return [
      ['TA0001 · Initial Access', 'T1190', 'Exploit Public-Facing Application']
    ];
  }

  public getThreatMatchLevel(t: ThreatItem): 'Confirmed' | 'Probable' | 'Possible' {
    if (t.match_level) return t.match_level;
    if (t.verdict === 'ACT' || t.sev === 'CRITICAL') return 'Confirmed';
    if (t.verdict === 'ATTEND') return 'Probable';
    return 'Possible';
  }

  public getThreatExposureLevel(t: ThreatItem): 'Exposed' | 'Partial' | 'Contained' {
    if (t.exposure_level) return t.exposure_level;
    if (t.verdict === 'ACT') return 'Exposed';
    if (t.verdict === 'ATTEND') return 'Partial';
    if (t.verdict === 'WATCH') return 'Contained';
    return 'Partial';
  }

  public getThreatMatchEvidence(t: ThreatItem): [string, string][] {
    if (t.match_evidence && t.match_evidence.length) return t.match_evidence;
    const lvl = this.getThreatMatchLevel(t);
    if (lvl === 'Confirmed') {
      return [
        ['BAS/PT not fed', 'off'],
        ['✓ VA scan hit', 'r'],
        ['✓ version match in CMDB', 'r'],
        ['✓ product match in estate', 'on']
      ];
    }
    if (lvl === 'Probable') {
      return [
        ['✓ VA scan hit', 'r'],
        ['version unconfirmed', 'off'],
        ['✓ product match', 'on']
      ];
    }
    return [
      ['product match in estate', 'on'],
      ['version NOT confirmed', 'off'],
      ['no VA hit', 'off']
    ];
  }

  public getThreatExposureEvidence(t: ThreatItem): [string, string][] {
    if (t.exposure_evidence && t.exposure_evidence.length) return t.exposure_evidence;
    const lvl = this.getThreatExposureLevel(t);
    if (lvl === 'Exposed') {
      return [
        ['✓ open perimeter / WAF rule → :443', 'w'],
        ['✓ audit gap (control monitor-only)', 'w'],
        ['covered', 'off']
      ];
    }
    if (lvl === 'Partial') {
      return [
        ['✓ reachable on perimeter', 'w'],
        ['✓ IPS in monitor mode', 'w'],
        ['ACL partial cover', 'off']
      ];
    }
    return [
      ['vendor-managed / contained', 'g'],
      ['✓ blocking signature active', 'g']
    ];
  }

  public getThreatRemediation(t: ThreatItem): RemediationPlan {
    if (t.remediation) return t.remediation;
    const cve = t.cve_id || 'CVE-2023-34362';
    const tech = this.getTechLabel(t.tech);
    return {
      patch: [`Upgrade ${tech} to the latest vendor security build`, `Apply patch`, 'do'],
      virtual: [`Enable IPS/WAF signature for ${cve} in inline-blocking mode`, `Switch to Block`, 'flip'],
      block: [`Block known active campaign indicators → Perimeter Firewalls & Proxies`, `Export blocklist`, 8]
    };
  }

  private enrichThreat(t: ThreatItem): ThreatItem {
    if (!t.desc) t.desc = t.happening || 'A critical security flaw allows pre-authentication remote compromise.';
    if (!t.how_its_happening || t.how_its_happening === 'LLM lang') {
      t.how_its_happening = (t.how_exploited && t.how_exploited !== 'LLM lang') ? t.how_exploited : (t.happening || this.getThreatHowExploited(t));
    }
    t.how_exploited = t.how_its_happening;
    if (!t.campaigns && t.campaign) {
      t.campaigns = typeof t.campaign === 'string' ? t.campaign.split(/[;,]/).map(s => s.trim()).filter(Boolean) : [];
    }
    if (!t.actors && t.threat_actors) t.actors = t.threat_actors;
    if (!t.malware && t.malware_families) t.malware = t.malware_families;
    if (!t.attack) {
      t.attack = [['TA0001 · Initial Access', 'T1190', 'Exploit Public-Facing Application']];
    }
    if (!t.match_level) t.match_level = this.getThreatMatchLevel(t);
    if (!t.exposure_level) t.exposure_level = this.getThreatExposureLevel(t);
    if (!t.match_evidence) t.match_evidence = this.getThreatMatchEvidence(t);
    if (!t.exposure_evidence) t.exposure_evidence = this.getThreatExposureEvidence(t);
    if (!t.remediation) t.remediation = this.getThreatRemediation(t);

    return t;
  }


  /**
   * Export individual threat dossier in Excel format.
   */
  public downloadThreatDossier(threat: ThreatItem): void {
    if (!threat) return;
    const wb = XLSX.utils.book_new();

    const overviewData = [
      { Parameter: 'CVE Identifier', Details: threat.cve_id || 'N/A' },
      { Parameter: 'Threat Title', Details: threat.title },
      { Parameter: 'Technology Engine', Details: this.getTechLabel(threat.tech) },
      { Parameter: 'Defense Domain', Details: this.getDomainForTech(threat.tech) },
      { Parameter: 'Verdict Zone', Details: threat.verdict },
      { Parameter: 'Severity Rating', Details: threat.sev },
      { Parameter: 'Radar Distance (Radius %)', Details: `${threat.r}%` },
      { Parameter: 'Category', Details: threat.category },
      { Parameter: 'Category Tag', Details: this.getCategoryTag(threat.category) },
      { Parameter: 'Intel Source', Details: threat.source },
      { Parameter: 'Description (NVD Verbatim)', Details: this.getThreatDesc(threat) },
      { Parameter: "How It's Exploited (AI Grounded)", Details: this.getThreatHowExploited(threat) },
      { Parameter: 'Active Campaign(s)', Details: this.getThreatCampaigns(threat).join(', ') || 'N/A' },
      { Parameter: 'Threat Actors', Details: this.getThreatActors(threat).join(', ') || 'None recorded' },
      { Parameter: 'Malware Families', Details: this.getThreatMalware(threat).join(', ') || 'None recorded' },
      { Parameter: 'Exposure Level (Axis)', Details: this.getThreatMatchLevel(threat) },
      { Parameter: 'Reachability Level (Axis)', Details: this.getThreatExposureLevel(threat) },
      { Parameter: 'Rung 1 (Patch)', Details: this.getThreatRemediation(threat).patch[0] },
      { Parameter: 'Rung 2 (Virtual Patch)', Details: this.getThreatRemediation(threat).virtual[0] },
      { Parameter: 'Rung 3 (Contain IOCs)', Details: this.getThreatRemediation(threat).block[0] }
    ];
    const wsOverview = XLSX.utils.json_to_sheet(overviewData);
    XLSX.utils.book_append_sheet(wb, wsOverview, 'Dossier Overview');

    if (threat.attack && threat.attack.length) {
      const attData = threat.attack.map(([tactic, tid, name]) => ({
        Tactic: tactic,
        'Technique ID': tid,
        'Technique Name': name
      }));
      const wsAtt = XLSX.utils.json_to_sheet(attData);
      XLSX.utils.book_append_sheet(wb, wsAtt, 'MITRE ATT&CK');
    }

    if (threat.recommendation && threat.recommendation.length) {
      const recData = threat.recommendation.map((rec, i) => ({
        Step: i + 1,
        'Actionable Recommendation': rec
      }));
      const wsRec = XLSX.utils.json_to_sheet(recData);
      XLSX.utils.book_append_sheet(wb, wsRec, 'Recommendations');
    }

    if (threat.matched && threat.matched.length) {
      const matchedData = threat.matched.map((m) => ({
        Count: m.n,
        Label: m.label,
        Source: this.getSourceLabel(m.src)
      }));
      const wsMatched = XLSX.utils.json_to_sheet(matchedData);
      XLSX.utils.book_append_sheet(wb, wsMatched, 'Matched Data Points');
    }

    const cleanCve = (threat.cve_id || threat.tech).replace(/[^a-zA-Z0-9-_]/g, '_');
    XLSX.writeFile(wb, `${cleanCve}_Threat_Dossier.xlsx`);
  }

  /**
   * Export multiple threats in Excel format (Top 10 visible vs Full Catalog).
   */
  public exportThreats(type: 'visible' | 'all'): void {
    this.isExportMenuOpen = false;
    const targetThreats = type === 'visible' ? this.filteredThreats : this.scopedCandidateThreats;
    if (!targetThreats || !targetThreats.length) return;

    const exportRows = targetThreats.map((t, idx) => ({
      Rank: idx + 1,
      'CVE ID': t.cve_id || 'N/A',
      Title: t.title,
      Domain: this.getDomainForTech(t.tech),
      Technology: this.getTechLabel(t.tech),
      Severity: t.sev,
      Verdict: t.verdict,
      'Radar Radius (%)': `${t.r}%`,
      'Open Gaps': this.getOpenGapCount(t),
      'Exposure Level': this.getThreatMatchLevel(t),
      'Reachability Level': this.getThreatExposureLevel(t),
      'Intel Source': t.source,
      "What's Happening": t.happening,
      'How Exploited': this.getThreatHowExploited(t),
      Recommendations: (t.recommendation || []).join('; ')
    }));

    const ws = XLSX.utils.json_to_sheet(exportRows);
    const wb = XLSX.utils.book_new();
    const sheetName = type === 'visible' ? 'Top 10 Visible Threats' : 'Filtered Threats Catalog';
    XLSX.utils.book_append_sheet(wb, ws, sheetName);

    const filename = `CyQ_Threat_Vulnerabilities_${type === 'visible' ? 'Top10' : 'Full'}.xlsx`;
    XLSX.writeFile(wb, filename);
  }

  /**
   * Formats IOC counts into human-readable text with full words (Hashes, Domains, IP Addresses).
   */
  public formatIocCounts(counts?: { hash: number; domain: number; ip: number }): string {
    if (!counts) {
      return '0 Hashes · 0 Domains · 0 IP Addresses';
    }
    const h = counts.hash || 0;
    const d = counts.domain || 0;
    const ip = counts.ip || 0;
    const hStr = `${h} ${h === 1 ? 'Hash' : 'Hashes'}`;
    const dStr = `${d} ${d === 1 ? 'Domain' : 'Domains'}`;
    const ipStr = `${ip} ${ip === 1 ? 'IP Address' : 'IP Addresses'}`;
    return `${hStr} · ${dStr} · ${ipStr}`;
  }

  /**
   * Calculates elapsed relative time from the seen date (e.g. "Feb 4, 2025 (1 year ago)").
   */
  public formatLastSeen(seenDate?: string): string {
    if (!seenDate || seenDate === '—' || seenDate.trim() === '') {
      return '—';
    }
    try {
      const parsed = new Date(seenDate);
      if (isNaN(parsed.getTime())) {
        return seenDate;
      }
      const now = new Date();
      const diffMs = now.getTime() - parsed.getTime();
      const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));

      let relative = '';
      if (diffDays < 0) {
        relative = 'Recently';
      } else if (diffDays === 0) {
        relative = 'Today';
      } else if (diffDays === 1) {
        relative = 'Yesterday';
      } else if (diffDays < 7) {
        relative = `${diffDays} days ago`;
      } else if (diffDays < 30) {
        const weeks = Math.max(1, Math.floor(diffDays / 7));
        relative = `${weeks} ${weeks === 1 ? 'week' : 'weeks'} ago`;
      } else if (diffDays < 365) {
        const months = Math.max(1, Math.floor(diffDays / 30));
        relative = `${months} ${months === 1 ? 'month' : 'months'} ago`;
      } else {
        const years = Math.max(1, Math.floor(diffDays / 365));
        relative = `${years} ${years === 1 ? 'year' : 'years'} ago`;
      }

      const formatted = parsed.toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'short',
        day: 'numeric'
      });

      return `${formatted} (${relative})`;
    } catch {
      return seenDate;
    }
  }
}
