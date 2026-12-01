import { ChangeDetectionStrategy, Component, Input, computed, inject, signal } from '@angular/core';
import { ExecGapLinks } from '../../../widgets/links/executive-gap-analysis.links';
import { CyqIconComponent } from '../../../ui/cyq-icon.component';
import { D_CSS, PRIORITY_PAYLOAD, QUAD } from './d-shared';
import { BarZoneItem, CostCategoriesMap, DCostTiersComponent, DScopeSelectComponent, DStrategyComponent, mapZones } from './gap-analysis-parts';

/** Legacy baseline (used only for fields the payload lacks). */
const BASE_COST: CostCategoriesMap = {
  autonomous: { id: 'autonomous', title: 'Autonomous Remediation', sub: 'Opex: No · Capex: No', tag: 'Zero Additional Cost', gaps: 260, manDays: 390, riskCutPct: 22, opex: 0, capex: 0, color: '#10b981', skill: 'L1 / L2 Internal Engineers', desc: 'In-house configuration hardening & policy enforcement using existing tools and licenses.', splits: { qw: 160, lh: 79, bb: 0, bg: 0 } },
  cost_approval: { id: 'cost_approval', title: 'Remediation That Needs Cost Approval', sub: 'Opex: Yes · Capex: No', tag: 'Operational Budget Required', gaps: 715, manDays: 4290, riskCutPct: 61, opex: 4504500, capex: 0, color: '#f59e0b', skill: 'L2 / L3 Specialist Support', desc: 'Specialized tuning, contractor hours, and service subscriptions requiring operational sign-off.', splits: { qw: 0, lh: 0, bb: 609, bg: 100 } },
  capex_opex: { id: 'capex_opex', title: 'Capex Opex Both Required', sub: 'Opex: Yes · Capex: Yes', tag: 'Strategic Capital Investment', gaps: 196, manDays: 2940, riskCutPct: 17, opex: 3283000, capex: 6860000, color: '#ef4444', skill: 'L3 Architecture & Procurement', desc: 'Major architecture deployments, hardware/appliance procurement, and capital infrastructure investment.', splits: { qw: 0, lh: 0, bb: 197, bg: 24 } },
};
const BASE_ZONES: BarZoneItem[] = [
  { id: 'qw', name: 'Quick Wins', icon: '⚡', sub: 'Low Effort · High Risk', gaps: 184, pct: 16, riskCutPct: 28, manDays: 276, totalCost: 0, color: '#10b981', textColor: '#34d399' },
  { id: 'lh', name: 'Low-Hanging', icon: '🫗', sub: 'Low Effort · Low Risk', gaps: 76, pct: 7, riskCutPct: 8, manDays: 114, totalCost: 0, color: '#f59e0b', textColor: '#fbbf24' },
  { id: 'bb', name: 'Big Bets', icon: '◎', sub: 'High Effort · High Risk', gaps: 774, pct: 66, riskCutPct: 56, manDays: 6120, totalCost: 14031450, color: '#ef4444', textColor: '#f87171' },
  { id: 'bg', name: 'Backlog', icon: '🗓', sub: 'High Effort · Low Risk', gaps: 137, pct: 11, riskCutPct: 8, manDays: 1110, totalCost: 1872000, color: '#64748b', textColor: '#94a3b8' },
];

/** Port of legacy loadPriorityData() merge (exec variant). */
function mergeCost(res: any): CostCategoriesMap {
  const out: CostCategoriesMap = { ...BASE_COST };
  const cc = res?.cost_categories;
  if (!cc) return out;
  for (const k of ['autonomous', 'cost_approval', 'capex_opex'] as const) {
    const src = cc[k];
    if (!src) continue;
    out[k] = {
      ...out[k], ...src,
      manDays: src.man_days ?? src.manDays ?? out[k].manDays,
      riskCutPct: src.risk_cut_pct ?? src.riskCutPct ?? out[k].riskCutPct,
      splits: src.splits ?? src.quadrant_split ?? out[k].splits,
    };
  }
  return out;
}

/** "Executive Gap Analysis" (legacy risk-burn-down-widget, Remediation v35). */
@Component({
  selector: 'cq-d-exec-gap-analysis',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CyqIconComponent, DCostTiersComponent, DStrategyComponent, DScopeSelectComponent],
  host: { '(pointerdown)': 'markUsed()', '(focusin)': 'markUsed()' },
  template: `
    <div class="ega">
      @if (part === 'all') {
      <div class="top">
        <span class="eyebrow">Risk burn down · who must act</span>
        <cq-d-scope-select [domain]="selDomain()" [tech]="selTech()" (scopeChanged)="onScope($event)" />
      </div>
      }

      @if (part === 'all' || part === 'verdict') {
      <div class="verdict" aria-live="polite">
        <span class="v-ico"><cq-icon name="check" [size]="18" /></span>
        <div>
          @if (part === 'all') { <span class="eyebrow">Executive verdict</span> }
          @if (tab() === 'cost') {
            <p class="fade-in">Your internal team can retire <strong class="g num">{{ cost.autonomous.riskCutPct }}%</strong> of open risk autonomously.
              The remaining <strong class="r num">{{ cost.capex_opex.riskCutPct }}%</strong> requires architecture governance and executive sign-off.</p>
          } @else {
            <p class="fade-in">Prioritizing <span class="pill-q" [style.color]="QUAD.qw.color" [style.background]="QUAD.qw.soft"><cq-icon name="bolt" [size]="11" /> Quick Wins</span>
              delivers an immediate <strong class="g num">{{ qwRisk() }}%</strong> risk reduction in just <strong class="c num">{{ qwDays() }}</strong> man-days at $0 cost.
              The remaining <strong class="r num">{{ bbRisk() }}%</strong> of risk sits in <span class="pill-q" [style.color]="QUAD.bb.color" [style.background]="QUAD.bb.soft"><cq-icon name="target" [size]="11" /> Big Bets</span>
              (<span class="num">{{ bbGaps() }}</span> gaps) requiring project resource allocation.</p>
          }
        </div>
      </div>
      }

      @if (part === 'all' || part === 'verdict') {
      <div class="seg-scroll tabs">
        <div class="cq-seg" role="tablist" aria-label="View">
          <button role="tab" type="button" class="cq-anim-host" [class.is-active]="tab() === 'cost'" [attr.aria-selected]="tab() === 'cost'" (click)="tab.set('cost')"><cq-icon name="coins" [size]="14" /> Cost of Remediation</button>
          <button role="tab" type="button" class="cq-anim-host" [class.is-active]="tab() === 'strategy'" [attr.aria-selected]="tab() === 'strategy'" (click)="tab.set('strategy')"><cq-icon name="activity" [size]="14" /> Prioritization Strategy</button>
        </div>
      </div>
      }

      @if (part === 'all') {
        @if (tab() === 'cost') {
          <cq-d-cost-tiers [cats]="cost" variant="exec" />
        } @else {
          <cq-d-strategy [zones]="zones" variant="exec" [alwaysCost]="true" />
        }
      } @else if (part === 'cost') {
        <cq-d-cost-tiers [cats]="cost" variant="exec" />
      } @else if (part === 'strategy') {
        <cq-d-strategy [zones]="zones" variant="exec" [alwaysCost]="true" />
      }
    </div>
  `,
  styles: [D_CSS + `
    .ega { display: flex; flex-direction: column; gap: var(--cq-s4); }
    .top { display: flex; align-items: center; justify-content: space-between; gap: var(--cq-s3); flex-wrap: wrap; }
    .tabs .cq-seg button { height: 30px; padding: 0 14px; }
  `],
})
export class DExecGapAnalysisComponent {
  /** 'all' = whole widget; 'verdict' = verdict + view toggle; 'cost' / 'strategy' = one view (CyQ-EGA-1/2/3). */
  @Input() part: 'all' | 'verdict' | 'cost' | 'strategy' = 'all';
  protected readonly QUAD = QUAD;
  /* The view lives in ExecGapLinks so the verdict follows whichever view was used last. */
  protected readonly tab = inject(ExecGapLinks).view;
  protected readonly selDomain = signal('');
  protected readonly selTech = signal('');

  /*
   * Legacy re-requests /priority-focus?domain=&tech= on scope change. The bundled mock returns the
   * same payload for every scope and the legacy widget does no client-side filtering, so the numbers
   * stay the same here too (scope is kept as UI state, exactly like the legacy widget).
   */
  protected readonly cost = mergeCost(PRIORITY_PAYLOAD);
  protected readonly zones = mapZones(PRIORITY_PAYLOAD?.quadrants, BASE_ZONES);

  private readonly qw = this.zones.find(z => z.id === 'qw');
  private readonly bb = this.zones.find(z => z.id === 'bb');
  protected readonly qwRisk = computed(() => this.qw?.riskCutPct ?? 28);
  protected readonly qwDays = computed(() => this.qw?.manDays ?? 276);
  protected readonly bbRisk = computed(() => this.bb?.riskCutPct ?? 56);
  protected readonly bbGaps = computed(() => this.bb?.gaps ?? 774);

  /** Using the cost or strategy widget makes it the view the verdict describes. */
  protected markUsed(): void {
    if (this.part === 'cost' || this.part === 'strategy') this.tab.set(this.part);
  }

  protected onScope(s: { domain: string; tech: string }): void {
    this.selDomain.set(s.domain);
    this.selTech.set(s.tech);
  }
}
