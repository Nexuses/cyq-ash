import { CommonModule } from '@angular/common';
import { HttpClient } from '@angular/common/http';
import { Component, OnInit, ViewEncapsulation, inject } from '@angular/core';
import { BASE_URL } from '../../constants';
import { CyqScopeDropdownComponent } from './cyq-scope-dropdown.component';

export interface PlanEngine {
  name: string;
  md: number;
}

export interface PlanRow {
  tag: string;
  eng: string;
  q: string;
  rb: string;
  gap: string;
  cut: number;
  age: string;
  level: string;
  md: number;
  controlId: string;
}

export interface PlanScopeData {
  riskpct: number;
  gaps: number;
  md: number;
  l1: number;
  l2: number;
  l3: number;
  opex: number;
  capex: number;
  engines: PlanEngine[];
  rows: PlanRow[];
}

export interface PlanItem {
  name: string;
  q: string;
  risk?: number;
  cost: string;
  why: string;
  glob: string;
  closes: number;
  src: string;
}

@Component({
  selector: 'app-mobilisation-plan-widget',
  standalone: true,
  imports: [CommonModule, CyqScopeDropdownComponent],
  encapsulation: ViewEncapsulation.None,
  template: `
    <div class="mobilisation-plan-widget-shell">
      <div class="mobilisation-header-bar" style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 16px; flex-wrap: wrap; gap: 12px;">
        <div>
          <h3 style="margin: 0; font-size: 18px; font-weight: 800; color: #0070B9;">Mobilisation Plan</h3>
          <p style="margin: 4px 0 0; font-size: 12px; color: #9bb5ce;">Immediate in-house remediation vs. budget-dependent strategic initiatives</p>
        </div>
        <app-cyq-scope-dropdown
          [domain]="selectedDomain"
          [tech]="selectedTech"
          (scopeChanged)="onScopeChanged($event)"
        ></app-cyq-scope-dropdown>
      </div>

      <div class="planrow2">
        <!-- Card A: What we can do now -->
        <div class="pcard pcnow">
          <div class="pch">
            <span class="pci">What we can do now</span>
            <span class="pctag tag-free">Zero Capex · In-House</span>
          </div>
          <div class="pcbig" style="color:#10b981">
            {{ overallNow.md }} <span class="pcu">man-days · existing team</span>
          </div>
          <div class="pctags">
            <span class="ptchip tgreen">cuts {{ overallNow.riskpct }}% of open risk</span>
            <span class="ptchip tblue">{{ overallNow.gaps }} gaps addressed</span>
          </div>
          <div class="pcres">
            <div class="pcrh">Resourcing breakdown (man-days)</div>
            <div class="tbar">
              <span class="tseg tsL1" [style.flex]="overallNow.l1"></span>
              <span class="tseg tsL2" [style.flex]="overallNow.l2"></span>
              <span class="tseg tsL3" [style.flex]="overallNow.l3"></span>
            </div>
            <div class="pcrd">
              <span class="tdot tsL1"></span>L1 {{ overallNow.l1 }}md · 
              <span class="tdot tsL2"></span>L2 {{ overallNow.l2 }}md · 
              <span class="tdot tsL3"></span>L3 {{ overallNow.l3 }}md
            </div>
          </div>

          <div class="pcrh" style="margin-top:14px">Top Gaps Addressed by In-House Effort</div>
          <div class="bitem nob" *ngFor="let g of overallNow.rows.slice(0, 3)">
            <div class="bit">
              <b>{{ g.gap }}</b>
            </div>
            <div class="biq">{{ g.eng }} · {{ g.tag }} · <span class="cut-badge">+{{ g.cut }}% score</span></div>
          </div>
        </div>

        <!-- Card B: What needs budget -->
        <div class="pcard pcbud">
          <div class="pch">
            <span class="pci">What needs budget</span>
            <span class="pctag tag-bud">&#36;{{ (overallBudget.opex + overallBudget.capex) / 1000 | number:'1.0-0' }}k</span>
          </div>
          <div class="pcbig" style="color:#ef4444">
            cuts a further {{ overallBudget.riskpct }}% <span class="pcu">of open risk</span>
          </div>
          <div class="pctags">
            <span class="ptchip tred">{{ overallBudget.gaps }} gaps</span>
            <span class="ptchip tred">{{ overallBudget.md }} man-days</span>
            <span class="ptchip tred">&#36;{{ overallBudget.opex / 1000 | number:'1.0-0' }}k Opex</span>
            <span class="ptchip tred">&#36;{{ overallBudget.capex / 1000 | number:'1.0-0' }}k Capex</span>
          </div>
          <div class="pcres" *ngIf="overallBudget.gaps > 0">
            <div class="pcrh">Resourcing needed (man-days)</div>
            <div class="tbar">
              <span class="tseg tsL1" [style.flex]="overallBudget.l1"></span>
              <span class="tseg tsL2" [style.flex]="overallBudget.l2"></span>
              <span class="tseg tsL3" [style.flex]="overallBudget.l3"></span>
            </div>
            <div class="pcrd">
              <span class="tdot tsL1"></span>L1 {{ overallBudget.l1 }}md · 
              <span class="tdot tsL2"></span>L2 {{ overallBudget.l2 }}md · 
              <span class="tdot tsL3"></span>L3 {{ overallBudget.l3 }}md
            </div>
          </div>

          <div class="pcrh" style="margin-top:14px">Budget Proposals & Strategic Investments</div>
          <div class="bitem" *ngFor="let item of planItems" (click)="openPlanItem(item)">
            <div class="bit">
              <b>{{ item.name }}</b>
              <span class="bicost">{{ item.cost }}</span>
            </div>
            <div class="biq">{{ item.q }} {{ item.risk ? '· ' + item.risk + '% of open risk' : '' }}</div>
          </div>
        </div>
      </div>
    </div>

    <!-- Modal for Plan Item Detail -->
    <div class="sheetbg" [class.open]="modalItem !== null" (click)="modalItem = null">
      <div class="sheet" (click)="$event.stopPropagation()" *ngIf="modalItem">
        <div class="sheethd">
          <span>{{ modalItem.name }}</span>
          <span class="sheetx" (click)="modalItem = null">×</span>
        </div>
        <div class="sheetbody">
          <div class="qb">
            <div class="qbh">Our Gap & Context</div>
            <div class="qct">{{ modalItem.why }}</div>
          </div>
          <div class="qb">
            <div class="qbh">Global Threat Context</div>
            <div class="qct">{{ modalItem.glob }}</div>
          </div>
          <div class="qb">
            <div class="qbh">Board Decision Summary</div>
            <div class="bdec2">
              <span class="bdchip">Closes <b>{{ modalItem.closes }}</b> gaps</span>
              <span class="bdchip" *ngIf="modalItem.risk">Cuts <b>{{ modalItem.risk }}%</b> of open risk</span>
              <span class="bdchip" style="color:#0070B9">{{ modalItem.cost }}</span>
            </div>
            <div class="qct" style="margin-top:10px"><b>Source Feed —</b> {{ modalItem.src }}</div>
          </div>
        </div>
      </div>
    </div>
  `,
  styles: [`
    .mobilisation-plan-widget-shell {
      background: transparent;
      border: 1px solid rgba(255, 255, 255, 0.08);
      border-radius: 18px;
      padding: 18px 20px;
      box-shadow: 0 16px 36px rgba(0, 0, 0, 0.35);
      color: #e6edf5;
      font-family: inherit;
    }

    .planrow2 {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 16px;
    }

    .pcard {
      border: 1.5px solid rgba(255, 255, 255, 0.08);
      border-radius: 14px;
      background: rgba(0, 0, 0, 0.5);
      padding: 16px 18px;
      display: flex;
      flex-direction: column;
    }

    .pcnow {
      border-color: rgba(16, 185, 129, 0.35);
    }

    .pcbud {
      border-color: rgba(239, 68, 68, 0.35);
    }

    .pch {
      display: flex;
      align-items: center;
      justify-content: space-between;
      margin-bottom: 8px;
    }

    .pci {
      font-size: 14px;
      font-weight: 800;
      color: #0070B9;
    }

    .pctag {
      font-size: 11px;
      font-weight: 800;
      border-radius: 20px;
      padding: 3px 10px;
    }

    .tag-free {
      background: rgba(16, 185, 129, 0.15);
      color: #10b981;
    }

    .tag-bud {
      background: rgba(239, 68, 68, 0.15);
      color: #ef4444;
    }

    .pcbig {
      font-size: 24px;
      font-weight: 800;
      line-height: 1.1;
    }

    .pcu {
      font-size: 12px;
      font-weight: 700;
      color: #849db9;
    }

    .pctags {
      display: flex;
      flex-wrap: wrap;
      gap: 8px;
      margin: 10px 0 12px;
    }

    .ptchip {
      font-size: 11.5px;
      font-weight: 800;
      border-radius: 8px;
      padding: 4px 10px;
    }

    .tgreen {
      color: #10b981;
      background: rgba(16, 185, 129, 0.12);
      border: 1px solid rgba(16, 185, 129, 0.3);
    }

    .tblue {
      color: #0070B9;
      background: rgba(0, 112, 185, 0.12);
      border: 1px solid rgba(0, 112, 185, 0.3);
    }

    .tred {
      color: #ef4444;
      background: rgba(239, 68, 68, 0.12);
      border: 1px solid rgba(239, 68, 68, 0.3);
    }

    .pcres {
      margin-top: 10px;
      border-top: 1px solid rgba(255, 255, 255, 0.08);
      padding-top: 10px;
    }

    .pcrh {
      font-size: 11px;
      font-weight: 800;
      text-transform: uppercase;
      letter-spacing: 0.03em;
      color: #849db9;
      margin-bottom: 6px;
    }

    .pcrd {
      font-size: 11px;
      color: #cbd5e1;
      margin-top: 6px;
    }

    .tbar {
      display: flex;
      height: 14px;
      border-radius: 7px;
      overflow: hidden;
      margin: 6px 0;
      background: rgba(255, 255, 255, 0.05);
      gap: 2px;
    }

    .tseg {
      display: block;
      border-radius: 2px;
    }

    .tsL1 { background: #10b981; }
    .tsL2 { background: #0070B9; }
    .tsL3 { background: #ef4444; }

    .tdot {
      display: inline-block;
      width: 8px;
      height: 8px;
      border-radius: 2px;
      margin-right: 3px;
      vertical-align: 0;
    }

    .bitem {
      border: 1px solid rgba(255, 255, 255, 0.06);
      border-radius: 10px;
      padding: 9px 12px;
      margin-top: 6px;
      background: rgba(3, 19, 32, 0.6);
      cursor: pointer;
      transition: background 0.15s ease, border-color 0.15s ease;
    }

    .bitem:hover {
      background: rgba(7, 48, 74, 0.6);
      border-color: #0070B9;
    }

    .bitem.nob {
      cursor: default;
    }

    .bitem.nob:hover {
      background: rgba(3, 19, 32, 0.6);
      border-color: rgba(255, 255, 255, 0.06);
    }

    .bit {
      display: flex;
      justify-content: space-between;
      gap: 8px;
      align-items: baseline;
    }

    .bit b {
      font-size: 12px;
      color: #e2e8f0;
    }

    .bicost {
      font-size: 12px;
      font-weight: 800;
      color: #ef4444;
      white-space: nowrap;
    }

    .biq {
      font-size: 10px;
      color: #849db9;
      margin-top: 2px;
    }

    .cut-badge {
      color: #10b981;
      font-weight: 700;
    }

    /* Detail Modal */
    .sheetbg {
      position: fixed;
      inset: 0;
      background: rgba(0, 0, 0, 0.75);
      display: none;
      align-items: center;
      justify-content: center;
      z-index: 1000;
      padding: 20px;
      backdrop-filter: blur(4px);
    }

    .sheetbg.open {
      display: flex;
    }

    .sheet {
      background: #071828;
      border-radius: 16px;
      width: 500px;
      max-width: 96vw;
      max-height: 90vh;
      overflow: auto;
      box-shadow: 0 24px 60px rgba(0, 0, 0, 0.6);
      display: flex;
      flex-direction: column;
      border: 1px solid rgba(0, 112, 185, 0.3);
    }

    .sheethd {
      position: sticky;
      top: 0;
      background: #031320;
      display: flex;
      justify-content: space-between;
      align-items: center;
      padding: 14px 18px;
      border-bottom: 1px solid rgba(255, 255, 255, 0.08);
      font-size: 15px;
      font-weight: 800;
      color: #0070B9;
      z-index: 1;
    }

    .sheetx {
      cursor: pointer;
      font-size: 22px;
      color: #849db9;
      line-height: 1;
    }

    .sheetbody {
      padding: 16px 18px;
      color: #e2e8f0;
    }

    .qb {
      margin-bottom: 14px;
    }

    .qbh {
      font-size: 10.5px;
      font-weight: 800;
      text-transform: uppercase;
      letter-spacing: 0.04em;
      color: #0070B9;
      margin-bottom: 6px;
    }

    .qct {
      font-size: 12px;
      color: #cbd5e1;
      line-height: 1.5;
    }

    .bdec2 {
      display: flex;
      flex-wrap: wrap;
      gap: 8px;
    }

    .bdchip {
      font-size: 11px;
      font-weight: 700;
      color: #e2e8f0;
      background: rgba(7, 48, 74, 0.6);
      border: 1px solid rgba(255, 255, 255, 0.08);
      border-radius: 7px;
      padding: 4px 10px;
    }

    .bdchip b {
      color: #10b981;
    }

    @media (max-width: 900px) {
      .planrow2 {
        grid-template-columns: 1fr;
      }
    }
  `]
})
export class MobilisationPlanWidgetComponent implements OnInit {
  private http = inject(HttpClient);
  modalItem: PlanItem | null = null;
  selectedDomain: string = '';
  selectedTech: string = '';

  overallNow: PlanScopeData = {
    riskpct: 0,
    gaps: 0,
    md: 0,
    l1: 0,
    l2: 0,
    l3: 0,
    opex: 0,
    capex: 0,
    engines: [],
    rows: []
  };

  overallBudget: PlanScopeData = {
    riskpct: 0,
    gaps: 0,
    md: 0,
    l1: 0,
    l2: 0,
    l3: 0,
    opex: 0,
    capex: 0,
    engines: [],
    rows: []
  };

  planItems: PlanItem[] = [];

  ngOnInit(): void {
    this.loadMobilisationData();
  }

  onScopeChanged(scope: { domain: string; tech: string; label: string }): void {
    this.selectedDomain = scope.domain;
    this.selectedTech = scope.tech;
    this.loadMobilisationData();
  }

  loadMobilisationData(): void {
    const params = new URLSearchParams();
    if (this.selectedTech && this.selectedTech !== 'All') {
      params.set('tech', this.selectedTech);
    }
    if (this.selectedDomain && this.selectedDomain !== 'All') {
      params.set('domain', this.selectedDomain);
    }
    const q = params.toString() ? `?${params.toString()}` : '';
    this.http.get<any>(`${BASE_URL}/executive-dashboard/mobilisation-plan${q}`).subscribe({
      next: (res) => {
        if (res) {
          if (res.overallNow) {
            this.overallNow = res.overallNow;
          }
          if (res.overallBudget) {
            this.overallBudget = res.overallBudget;
          }
          if (Array.isArray(res.planItems) && res.planItems.length > 0) {
            this.planItems = res.planItems;
          }
        }
      },
      error: (err) => {
        console.error('Failed to load mobilisation plan from database:', err);
      }
    });
  }

  openPlanItem(item: PlanItem): void {
    this.modalItem = item;
  }
}
