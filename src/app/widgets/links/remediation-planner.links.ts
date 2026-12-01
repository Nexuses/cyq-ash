import { Injectable, signal } from '@angular/core';
import { BillOfWorkRow } from '../../../components/widgets/remediation-planner-data';

export type PlannerBand = 'L1' | 'L2' | 'L3';
export type PlannerCurrency = 'INR' | 'USD' | 'EUR' | 'GBP';

export interface CapexBomRow {
  id: number; tech: string; item: string; partCode: string; qty: number; unitCost: number;
  isAutoAdded?: boolean; parentId?: number; isSelectingTech?: boolean; isCustomTech?: boolean; customTechInput?: string;
}

/**
 * Remediation Planner shared state. The Worksheet parts (bill of work, capex BOM, team capacity) edit it;
 * the Dashboard parts (summary, benchmark vs custom, capacity) read it. Every instance of
 * C2RemediationPlannerComponent (whole or one part) works on this one object, so edits stay in sync.
 *
 * Plain mutable fields (the component binds them with ngModel) plus a `rev` signal: writers call `touch()`
 * after a change and every instance reads `rev()` in its template, so OnPush views refresh.
 */
@Injectable({ providedIn: 'root' })
export class RemediationPlannerLinks {
  readonly rev = signal(0);
  /** Set once the first instance has restored the saved state. */
  loaded = false;

  selectedDomain = 'Network Security';
  selectedTech = 'NGFW';
  currency: PlannerCurrency = 'INR';
  rateMode: 'benchmark' | 'standard' = 'standard';
  workingDaysPerWeek = 5;
  timelineMetric: 'days' | 'weeks' = 'days';
  standardRates: Record<PlannerBand, number> = { L1: 4200, L2: 5000, L3: 40100 };
  teamCapacity: Record<PlannerBand, number> = { L1: 10, L2: 25, L3: 50 };
  billOfWorkRows: BillOfWorkRow[] = [];
  capexBomItems: CapexBomRow[] = [];
  techCustomData: Record<string, BillOfWorkRow[]> = {};
  collapsedSections: Record<string, boolean> = {};

  touch(): void { this.rev.update(v => v + 1); }
}
