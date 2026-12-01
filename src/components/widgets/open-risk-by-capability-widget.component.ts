import { CommonModule } from '@angular/common';
import { HttpClient } from '@angular/common/http';
import { Component, OnInit, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { BASE_URL } from '../../constants';
import { CyqScopeDropdownComponent } from './cyq-scope-dropdown.component';

export interface CapabilitySplitItem {
  key: string;
  domain: string;
  technology: string;
  now: number; // free to fix risk %
  budget: number; // needs budget risk %
  gapsNow: number;
  gapsBudget: number;
  l1: number;
  l2: number;
  l3: number;
  capex: string;
  opex: string;
  initiatives: {
    title: string;
    type: 'free' | 'budget';
    riskPct: number;
    cost: string;
    description: string;
  }[];
}

@Component({
  selector: 'app-open-risk-by-capability-widget',
  standalone: true,
  imports: [CommonModule, FormsModule, CyqScopeDropdownComponent],
  template: `
    <section class="orc-shell">
      <article class="orc-card">
        <!-- Header -->
        <header class="orc-header">
          <div class="orc-header-left">
            <div class="badge-row">
              <span class="pulse-indicator"></span>
              <span class="sub-badge">Capital &amp; Operational Allocation</span>
            </div>
            <h2 class="widget-title">Open Risk by Detect Capability — Free to Fix vs Needs Budget</h2>
            <p class="widget-desc">
              Detect Capability split (Preventive-only, Detective, Visibility) illustrating open risk remediable in-house at zero additional Capex versus initiatives requiring capital budget allocation.
            </p>
          </div>

          <div class="orc-header-scope">
            <app-cyq-scope-dropdown
              [domain]="selectedDomain"
              [tech]="selectedTech === 'All' ? '' : selectedTech"
              (scopeChanged)="onScopeChanged($event)"
            ></app-cyq-scope-dropdown>
          </div>
        </header>

        <!-- Twin Executive Hero Split -->
        <div class="twin-hero-grid">
          <!-- Free to fix card -->
          <div class="hero-split-card card-free">
            <div class="hsc-head">
              <span class="hsc-dot dot-green"></span>
              <span class="hsc-badge badge-green">IN-HOUSE IMMEDIATE</span>
            </div>
            <div class="hsc-title">Free to Fix</div>
            <div class="hsc-metric text-green">
              {{ totalFreePct }}% <span class="hsc-metric-sub">of open risk</span>
            </div>
            <div class="hsc-desc">Achievable with existing engineering team, active licences &amp; configuration tuning.</div>
            <div class="hsc-chips">
              <span class="chip chip-green">{{ totalFreeGaps }} gaps</span>
              <span class="chip chip-green">{{ totalFreeMd }} man-days</span>
              <span class="chip chip-green">$0 Capex</span>
            </div>
          </div>

          <!-- Needs budget card -->
          <div class="hero-split-card card-budget">
            <div class="hsc-head">
              <span class="hsc-dot dot-red"></span>
              <span class="hsc-badge badge-red">CAPITAL REQUIRED</span>
            </div>
            <div class="hsc-title">Needs Budget</div>
            <div class="hsc-metric text-red">
              {{ totalBudgetPct }}% <span class="hsc-metric-sub">of open risk</span>
            </div>
            <div class="hsc-desc">Requires new hardware, software licences, architectural redesign or vendor consulting.</div>
            <div class="hsc-chips">
              <span class="chip chip-red">{{ totalBudgetGaps }} gaps</span>
              <span class="chip chip-red">{{ totalBudgetMd }} man-days</span>
              <span class="chip chip-red">{{ totalCapexStr }} Capex</span>
              <span class="chip chip-red">{{ totalOpexStr }} Opex</span>
            </div>
          </div>
        </div>

        <!-- Capability Split Chart Section -->
        <div class="capability-chart-box">
          <div class="ccb-head">
            <span class="ccb-title">Open Risk by Detect Capability</span>
            <div class="ccb-legend">
              <span class="leg-item"><span class="leg-box leg-green"></span> Free to Fix</span>
              <span class="leg-item"><span class="leg-box leg-red"></span> Needs Budget</span>
              <span class="leg-item"><span class="leg-box leg-track"></span> Unallocated Base</span>
            </div>
          </div>

          <!-- Capability Rows -->
          <div class="capability-rows">
            <div
              class="capability-row"
              *ngFor="let item of filteredCapabilities"
            >
              <!-- Capability Key Label -->
              <div class="row-label-col">
                <span class="cap-name" [title]="item.key">{{ item.key }}</span>
              </div>

              <!-- Dual Segmented Horizontal Bar with Light Grey Base Track -->
              <div class="row-bar-col">
                <div class="bar-track">
                  <!-- Free to fix segment (Green) -->
                  <div
                    class="bar-seg-now"
                    [style.width.%]="getNowWidth(item)"
                    [title]="item.key + ' (Free to fix): ' + item.now + '% open risk'"
                  >
                    <span *ngIf="getNowWidth(item) >= 14" class="seg-text">{{ item.now }}%</span>
                  </div>

                  <!-- Needs budget segment (Red) -->
                  <div
                    class="bar-seg-budget"
                    [style.width.%]="getBudgetWidth(item)"
                    [title]="item.key + ' (Needs budget): ' + item.budget + '% open risk'"
                  >
                    <span *ngIf="getBudgetWidth(item) >= 14" class="seg-text">{{ item.budget }}%</span>
                  </div>
                </div>
              </div>

              <!-- Total Gaps Badge (No redundant 100%) -->
              <div class="row-val-col">
                <span class="cap-total-val">{{ item.gapsNow + item.gapsBudget }}</span>
                <span class="cap-gaps-badge">open gaps</span>
              </div>
            </div>

            <div class="empty-caps" *ngIf="!filteredCapabilities.length">
              No capability records for this scope.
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

    .orc-shell {
      padding: 0;
      background: transparent;
    }

    .orc-card {
      background: #050505;
      border: 1px solid rgba(255, 255, 255, 0.08);
      border-radius: 24px;
      box-shadow: inset 0 0 0 1px rgba(255, 255, 255, 0.04), 0 20px 48px rgba(0, 0, 0, 0.4);
      padding: 24px 28px;
    }

    .orc-header {
      display: flex;
      justify-content: space-between;
      align-items: flex-start;
      gap: 20px;
      margin-bottom: 22px;
      flex-wrap: wrap;
    }

    .orc-header-left {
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

    .orc-header-scope {
      display: flex;
      align-items: center;
    }

    /* Twin Hero Grid */
    .twin-hero-grid {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(320px, 1fr));
      gap: 16px;
      margin-bottom: 24px;
    }

    .hero-split-card {
      border-radius: 18px;
      padding: 20px 24px;
      display: flex;
      flex-direction: column;
      box-shadow: 0 8px 24px rgba(0, 0, 0, 0.25);
    }

    .card-free {
      background: linear-gradient(135deg, rgba(16, 185, 129, 0.08) 0%, rgba(5, 5, 5, 0.95) 100%);
      border: 1.5px solid rgba(16, 185, 129, 0.3);
    }

    .card-budget {
      background: linear-gradient(135deg, rgba(239, 68, 68, 0.08) 0%, rgba(5, 5, 5, 0.95) 100%);
      border: 1.5px solid rgba(239, 68, 68, 0.3);
    }

    .hsc-head {
      display: flex;
      align-items: center;
      gap: 8px;
      margin-bottom: 8px;
    }

    .hsc-dot {
      width: 8px;
      height: 8px;
      border-radius: 50%;
    }

    .dot-green { background: #10b981; box-shadow: 0 0 8px rgba(16, 185, 129, 0.8); }
    .dot-red { background: #ef4444; box-shadow: 0 0 8px rgba(239, 68, 68, 0.8); }

    .hsc-badge {
      font-size: 10px;
      font-weight: 800;
      letter-spacing: 0.06em;
      border-radius: 4px;
      padding: 2px 7px;
    }

    .badge-green { background: rgba(16, 185, 129, 0.2); color: #34d399; }
    .badge-red { background: rgba(239, 68, 68, 0.2); color: #f87171; }

    .hsc-title {
      font-size: 18px;
      font-weight: 800;
      color: #ffffff;
    }

    .hsc-metric {
      font-size: 32px;
      font-weight: 900;
      margin: 8px 0 6px;
      line-height: 1;
    }

    .hsc-metric-sub {
      font-size: 13px;
      font-weight: 600;
      color: #94a3b8;
    }

    .hsc-desc {
      font-size: 12px;
      color: #94a3b8;
      line-height: 1.45;
      margin-bottom: 14px;
    }

    .hsc-chips {
      display: flex;
      gap: 6px;
      flex-wrap: wrap;
      margin-top: auto;
    }

    .chip {
      font-size: 11px;
      font-weight: 800;
      padding: 3px 9px;
      border-radius: 6px;
    }

    .chip-green { background: rgba(16, 185, 129, 0.15); color: #34d399; border: 1px solid rgba(16, 185, 129, 0.3); }
    .chip-red { background: rgba(239, 68, 68, 0.15); color: #f87171; border: 1px solid rgba(239, 68, 68, 0.3); }

    .text-green { color: #34d399 !important; }
    .text-red { color: #f87171 !important; }
    .text-amber { color: #fbbf24 !important; }
    .text-cyan { color: #38bdf8 !important; }

    /* Capability Chart Box */
    .capability-chart-box {
      background: #08111d;
      border: 1px solid rgba(255, 255, 255, 0.08);
      border-radius: 18px;
      padding: 22px 24px;
      margin-bottom: 20px;
    }

    .ccb-head {
      display: flex;
      justify-content: space-between;
      align-items: center;
      gap: 16px;
      margin-bottom: 18px;
      flex-wrap: wrap;
    }

    .ccb-title {
      font-size: 14px;
      font-weight: 800;
      color: #0070B9;
      letter-spacing: 0.04em;
      text-transform: uppercase;
    }

    .ccb-legend {
      display: flex;
      align-items: center;
      gap: 14px;
    }

    .leg-item {
      display: flex;
      align-items: center;
      gap: 6px;
      font-size: 11.5px;
      color: #94a3b8;
      font-weight: 600;
    }

    .leg-box {
      width: 12px;
      height: 12px;
      border-radius: 3px;
    }

    .leg-green { background: #10b981; }
    .leg-red { background: #ef4444; }
    .leg-track { background: #1e293b; }

    /* Capability Rows */
    .capability-rows {
      display: flex;
      flex-direction: column;
      gap: 12px;
    }

    .capability-row {
      display: grid;
      grid-template-columns: minmax(260px, 340px) 1fr 90px;
      gap: 16px;
      align-items: center;
      padding: 12px 16px;
      border-radius: 12px;
      background: rgba(255, 255, 255, 0.02);
      border: 1px solid rgba(255, 255, 255, 0.05);
    }

    .row-label-col {
      display: flex;
      flex-direction: column;
      min-width: 0;
    }

    .cap-name {
      font-size: 13px;
      font-weight: 800;
      color: #ffffff;
      white-space: normal;
      line-height: 1.35;
      word-break: break-word;
    }

    .cap-tech {
      font-size: 10.5px;
      color: #8b949e;
      font-weight: 600;
    }

    .row-bar-col {
      min-width: 0;
    }

    /* Subtle Slate-Grey Base Track */
    .bar-track {
      position: relative;
      width: 100%;
      height: 24px;
      background: #1e293b;
      border: 1px solid rgba(255, 255, 255, 0.12);
      border-radius: 6px;
      overflow: hidden;
      display: flex;
      align-items: center;
      box-shadow: inset 0 2px 4px rgba(0, 0, 0, 0.25);
    }

    .bar-seg-now {
      height: 100%;
      background: #10b981;
      display: flex;
      align-items: center;
      justify-content: center;
      transition: width 0.4s ease;
      flex-shrink: 0;
    }

    .bar-seg-budget {
      height: 100%;
      background: #ef4444;
      display: flex;
      align-items: center;
      justify-content: center;
      transition: width 0.4s ease;
      flex-shrink: 0;
    }

    .seg-text {
      font-size: 10.5px;
      font-weight: 900;
      color: #ffffff;
      white-space: nowrap;
      text-shadow: 0 1px 2px rgba(0, 0, 0, 0.8);
      padding: 0 4px;
    }

    .row-val-col {
      display: flex;
      flex-direction: column;
      align-items: flex-end;
    }

    .cap-total-val {
      font-size: 14px;
      font-weight: 900;
      color: #ffffff;
    }

    .cap-gaps-badge {
      font-size: 10px;
      color: #8b949e;
      font-weight: 700;
    }

    .empty-caps {
      padding: 24px;
      text-align: center;
      color: #64748b;
      font-size: 13px;
    }

    @media (max-width: 768px) {
      .capability-row {
        grid-template-columns: 140px 1fr 70px;
      }
    }
  `]
})
export class OpenRiskByCapabilityWidgetComponent implements OnInit {
  private http = inject(HttpClient);

  protected selectedDomain = '';
  protected selectedTech = '';

  protected capabilities: CapabilitySplitItem[] = [
    {
      key: 'Preventive-only — Blocks & Segments',
      domain: 'Network Security',
      technology: 'NGFW & Perimeter',
      now: 69,
      budget: 31,
      gapsNow: 14,
      gapsBudget: 6,
      l1: 8,
      l2: 12,
      l3: 6,
      capex: '$140k',
      opex: '$24k/yr',
      initiatives: [
        { title: 'Deprecate uninspected perimeter any-any rules', type: 'free', riskPct: 4.8, cost: '$0', description: 'Run rulebase cleanup script and remove legacy rule entries with 0 hits.' },
        { title: 'Next-Gen Firewall Cluster HW Refresh (DC-1)', type: 'budget', riskPct: 3.5, cost: '$140k', description: 'Procure redundant PA-5450 appliances to handle 100G encrypted throughput.' }
      ]
    },
    {
      key: 'Detective — Inspection Engine',
      domain: 'SecOps & Analytics',
      technology: 'SecMon & SIEM',
      now: 100,
      budget: 0,
      gapsNow: 8,
      gapsBudget: 0,
      l1: 4,
      l2: 6,
      l3: 2,
      capex: '$0',
      opex: '$0',
      initiatives: [
        { title: 'Automate CISA KEV & MISP Threat Feed Ingestion', type: 'free', riskPct: 3.2, cost: '$0', description: 'Enable native STIX/TAXII threat intelligence sync into SIEM lookup tables.' },
        { title: 'Triage SIEM parser errors for Windows Event 4624/4625', type: 'free', riskPct: 1.4, cost: '$0', description: 'Fix field extraction regex on domain controller security channels.' }
      ]
    },
    {
      key: 'Preventive-only — Blocks & Quarantines',
      domain: 'Endpoint Security',
      technology: 'EDR & AntiMalware',
      now: 73,
      budget: 27,
      gapsNow: 11,
      gapsBudget: 4,
      l1: 6,
      l2: 8,
      l3: 4,
      capex: '$65k',
      opex: '$18k/yr',
      initiatives: [
        { title: 'Activate tamper protection across all Windows workstations', type: 'free', riskPct: 3.6, cost: '$0', description: 'Enforce MDM configuration profile preventing local sensor unload.' },
        { title: 'Deploy Dedicated Ransomware Rollback Agent Extension', type: 'budget', riskPct: 2.3, cost: '$65k', description: 'Purchase enterprise add-on licences for automated shadow-volume recovery.' }
      ]
    },
    {
      key: 'Detective — Threat & Anomaly Identification',
      domain: 'Network Security',
      technology: 'IPS & TLS Decryption',
      now: 77,
      budget: 23,
      gapsNow: 16,
      gapsBudget: 5,
      l1: 10,
      l2: 14,
      l3: 6,
      capex: '$85k',
      opex: '$15k/yr',
      initiatives: [
        { title: 'Tune false-positive critical IPS signature drop rules', type: 'free', riskPct: 4.2, cost: '$0', description: 'Shift high-confidence vulnerability signatures from alert-only to block mode.' },
        { title: 'Hardware TLS Accelerator Dedicated Appliance', type: 'budget', riskPct: 2.8, cost: '$85k', description: 'Offload CPU-intensive outbound SSL/TLS decryption to dedicated coprocessors.' }
      ]
    },
    {
      key: 'Visibility — Logging & Telemetry Foundation',
      domain: 'Application Security',
      technology: 'WAF & API Gateway',
      now: 45,
      budget: 55,
      gapsNow: 7,
      gapsBudget: 8,
      l1: 6,
      l2: 10,
      l3: 8,
      capex: '$110k',
      opex: '$32k/yr',
      initiatives: [
        { title: 'Sync CI/CD GitHub Actions pipeline secrets with Vault', type: 'free', riskPct: 2.4, cost: '$0', description: 'Replace hardcoded repository deployment secrets with OIDC ephemeral tokens.' },
        { title: 'Enterprise Cloud-Native API Protection (WAAP) Licence', type: 'budget', riskPct: 4.6, cost: '$110k', description: 'Purchase enterprise bot protection and automated GraphQL schema firewall.' }
      ]
    },
    {
      key: 'Preventive-only — Identity-Based Access Enforce',
      domain: 'Identity & Access',
      technology: 'IAM & Directory',
      now: 69,
      budget: 31,
      gapsNow: 12,
      gapsBudget: 5,
      l1: 8,
      l2: 12,
      l3: 6,
      capex: '$75k',
      opex: '$20k/yr',
      initiatives: [
        { title: 'Enforce conditional access phishing-resistant MFA on admins', type: 'free', riskPct: 4.5, cost: '$0', description: 'Enable Entra ID FIDO2 requirement for all Global Admin role holders.' },
        { title: 'Privileged Access Management (PAM) Vault System', type: 'budget', riskPct: 3.1, cost: '$75k', description: 'Deploy CyberArk PAM infrastructure for root session recording & one-time passwords.' }
      ]
    }
  ];

  ngOnInit(): void {
    this.fetchLiveCapabilities();
  }

  private fetchLiveCapabilities(): void {
    let url = `${BASE_URL}/executive-dashboard/detect-capability-summary`;
    const params: string[] = [];
    if (this.selectedDomain && this.selectedDomain !== 'All') {
      params.push(`domain=${encodeURIComponent(this.selectedDomain)}`);
    }
    if (this.selectedTech && this.selectedTech !== 'All') {
      params.push(`tech=${encodeURIComponent(this.selectedTech)}`);
    }
    if (params.length > 0) {
      url += `?${params.join('&')}`;
    }

    this.http.get<any>(url).subscribe({
      next: (res) => {
        if (res && res.items && res.items.length > 0) {
          this.capabilities = res.items;
        }
      },
      error: () => {
        // Retain baseline data
      }
    });
  }

  protected onScopeChanged(scope: { domain: string; tech: string; label: string }): void {
    this.selectedDomain = scope.domain;
    this.selectedTech = scope.tech;
    this.fetchLiveCapabilities();
  }

  protected get filteredCapabilities(): CapabilitySplitItem[] {
    return this.capabilities.filter(c => {
      if (this.selectedDomain && this.selectedDomain !== 'All' && c.domain.toLowerCase() !== this.selectedDomain.toLowerCase()) {
        return false;
      }
      if (this.selectedTech && this.selectedTech !== 'All' && !c.technology.toLowerCase().includes(this.selectedTech.toLowerCase())) {
        return false;
      }
      return true;
    });
  }

  protected get maxTotalVal(): number {
    return 100;
  }

  protected getNowWidth(item: CapabilitySplitItem): number {
    return Math.min(100, Math.round(item.now));
  }

  protected getBudgetWidth(item: CapabilitySplitItem): number {
    return Math.min(100 - this.getNowWidth(item), Math.round(item.budget));
  }

  protected get totalFreePct(): number {
    const list = this.filteredCapabilities;
    if (!list.length) return 0;
    return Math.round(list.reduce((acc, c) => acc + c.now, 0) / list.length);
  }

  protected get totalBudgetPct(): number {
    const list = this.filteredCapabilities;
    if (!list.length) return 0;
    return Math.round(list.reduce((acc, c) => acc + c.budget, 0) / list.length);
  }

  protected get totalFreeGaps(): number {
    return this.filteredCapabilities.reduce((acc, c) => acc + c.gapsNow, 0);
  }

  protected get totalBudgetGaps(): number {
    return this.filteredCapabilities.reduce((acc, c) => acc + c.gapsBudget, 0);
  }

  protected get totalFreeMd(): number {
    return this.filteredCapabilities.reduce((acc, c) => acc + (c.l1 + c.l2), 0);
  }

  protected get totalBudgetMd(): number {
    return this.filteredCapabilities.reduce((acc, c) => acc + (c.l2 + c.l3 * 2), 0);
  }

  protected get totalCapexStr(): string {
    const totalK = this.filteredCapabilities.reduce((acc, c) => {
      const num = parseInt((c.capex || '').replace(/[^0-9]/g, ''), 10) || 0;
      return acc + num;
    }, 0);
    return totalK > 0 ? `$${totalK}k` : '$475k';
  }

  protected get totalOpexStr(): string {
    const totalK = this.filteredCapabilities.reduce((acc, c) => {
      const num = parseInt((c.opex || '').replace(/[^0-9]/g, ''), 10) || 0;
      return acc + num;
    }, 0);
    return totalK > 0 ? `$${totalK}k/yr` : '$109k/yr';
  }
}
