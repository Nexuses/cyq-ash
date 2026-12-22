import { WidgetDef } from '../widget.model';
import { C2RiskRemovedResidualComponent } from '../../dashboard-2/widgets/c/risk-removed-residual.component';
import { C2RemediationPlannerComponent } from '../../dashboard-2/widgets/c/remediation-planner.component';
import { C2MobilisationPlanComponent } from '../../dashboard-2/widgets/c/mobilisation-plan.component';
import { C2OpenRiskByCapabilityComponent } from '../../dashboard-2/widgets/c/open-risk-by-capability.component';
import { C2V60CanDoNowComponent, C2V60NeedsBudgetComponent } from '../../dashboard-2/widgets/c/exec-v60-plan-cards.component';
import { EPerTechContributionComponent } from '../../dashboard-2/widgets/e/e-per-tech-contribution.component';
import { EControlTypeMixComponent } from '../../dashboard-2/widgets/e/e-control-type-mix.component';
import { EClassifierTagBreakdownComponent } from '../../dashboard-2/widgets/e/e-classifier-tag-breakdown.component';
import { EDefenseRoleTagMixComponent } from '../../dashboard-2/widgets/e/e-defense-role-tag-mix.component';
import {
  EConfigCategoryPostureComponent, EEnforcePolicyCoverageComponent, EExposureSurfaceComponent,
  EFeaturePostureComponent, EThreatCategoryCoverageComponent,
} from '../../dashboard-2/widgets/e/e-posture-widgets';
import { PriorityQuadrantsComponent } from '../../dashboard/widgets/posture-widgets';

const PLANNER_LINK = 'Follows the Remediation Planner worksheet';

/** Group C: see registry/index.ts for which families belong here. */
export const GROUP_C: WidgetDef[] = [
  // Remediation Planner (old design selected for the worksheet → its D2 version; dashboard = D2).
  // All parts share RemediationPlannerLinks (widgets/links), so worksheet edits drive the dashboard parts.
  {
    id: 'cyq-remed-1-bw', code: 'CyQ-Remed-1-BW', name: 'Worksheet · Bill of work', family: 'Remediation Planner',
    summary: 'Gaps, man-days and cost per sub-category, with editable day-rates', icon: 'wrench',
    size: { w: 12, h: 26 }, minSize: { w: 6, h: 8 },
    component: C2RemediationPlannerComponent, inputs: { part: 'bw' }, source: 'old',
  },
  {
    id: 'cyq-remed-2-bm', code: 'CyQ-Remed-2-BM', name: 'Worksheet · Capex – Bill of materials', family: 'Remediation Planner',
    summary: 'Capital items, quantities and unit costs for every technology flagged Capex', icon: 'coins',
    size: { w: 12, h: 5 }, minSize: { w: 6, h: 4 },
    component: C2RemediationPlannerComponent, inputs: { part: 'bm' }, source: 'old',
  },
  {
    id: 'cyq-remed-3-tct', code: 'CyQ-Remed-3-TCT', name: 'Worksheet · Team capacity and timeline', family: 'Remediation Planner',
    summary: 'Engineers per skill band and the working-days it takes to finish', icon: 'users',
    size: { w: 12, h: 6 }, minSize: { w: 4, h: 5 },
    component: C2RemediationPlannerComponent, inputs: { part: 'tct' }, source: 'old',
  },
  {
    id: 'cyq-remed-dash-summary', name: 'Dashboard · Summary', family: 'Remediation Planner',
    summary: 'Gaps, effort, opex, capex, grand total and time to finish', icon: 'gauge',
    size: { w: 12, h: 8 }, minSize: { w: 4, h: 6 },
    component: C2RemediationPlannerComponent, inputs: { part: 'summary' }, source: 'D2', linkedTo: PLANNER_LINK,
  },
  {
    id: 'cyq-remed-dash-benchmark', name: 'Dashboard · Benchmark vs custom, by domain', family: 'Remediation Planner',
    summary: 'Recommended rates against the customer’s own, then cost by domain and technology', icon: 'bars',
    size: { w: 12, h: 29 }, minSize: { w: 6, h: 8 },
    component: C2RemediationPlannerComponent, inputs: { part: 'benchmark' }, source: 'old', linkedTo: PLANNER_LINK,
  },
  {
    id: 'cyq-remed-dash-capacity', name: 'Dashboard · Team capacity and timeline', family: 'Remediation Planner',
    summary: 'Time to finish per skill band with the planned team', icon: 'calendar',
    size: { w: 12, h: 6 }, minSize: { w: 4, h: 5 },
    component: C2RemediationPlannerComponent, inputs: { part: 'capacity' }, source: 'D2', linkedTo: PLANNER_LINK,
  },

  // The Mobilisation Plan (old design selected → D2 version)
  {
    id: 'cyq-mobil-1-action', code: 'CyQ-Mobil-1-Action', name: 'What we can do', family: 'The Mobilisation Plan',
    summary: 'Man-days the existing team can spend now, and the risk it cuts', icon: 'wrench',
    size: { w: 6, h: 13 }, minSize: { w: 4, h: 7 },
    component: C2MobilisationPlanComponent, inputs: { part: 'now' }, source: 'old',
  },
  {
    id: 'cyq-mobil-2-budget', code: 'CyQ-Mobil-2-Budget', name: 'What needs budget', family: 'The Mobilisation Plan',
    summary: 'Further risk cut that needs opex or capex, and the proposals behind it', icon: 'coins',
    size: { w: 6, h: 13 }, minSize: { w: 4, h: 7 },
    component: C2MobilisationPlanComponent, inputs: { part: 'budget' }, source: 'old',
  },

  // Risk Removed vs Residual (old design selected → its D2 version, which keeps the old layout)
  {
    id: 'cyq-riskrvr-1-rvr', code: 'CyQ-RiskRvR-1-RvR', name: 'Risk removed vs residual risk', family: 'Risk Removed vs Residual',
    summary: 'Share of controls with risk removed, partly mitigated or unmitigated', icon: 'shield',
    size: { w: 6, h: 6 }, minSize: { w: 4, h: 4 },
    component: C2RiskRemovedResidualComponent, inputs: { part: 'rvr' }, source: 'old',
  },
  {
    id: 'cyq-riskrvr-2-er', code: 'CyQ-RiskRvR-2-ER', name: 'Effort required', family: 'Risk Removed vs Residual',
    summary: 'Man-days to close partial and unmitigated controls, by risk band', icon: 'bolt',
    size: { w: 6, h: 6 }, minSize: { w: 4, h: 4 },
    component: C2RiskRemovedResidualComponent, inputs: { part: 'effort' }, source: 'old',
  },

  // Per-technology Contribution (D2)
  {
    id: 'cyq-ptc-1-dc', code: 'CyQ-PTC-1-DC', name: 'Per-technology domain contribution and score distribution', family: 'Per-technology Contribution',
    summary: 'How much each technology adds to its domain score, and how controls score', icon: 'layers',
    size: { w: 6, h: 15 }, minSize: { w: 4, h: 6 },
    component: EPerTechContributionComponent, source: 'D2',
  },

  // Roadmap by Effort (D1, used as-is)
  {
    id: 'cyq-re', code: 'CyQ-RE', name: 'Roadmap by effort', family: 'Roadmap by Effort',
    summary: 'Man-days, gaps and cost for each priority zone', icon: 'calendar',
    size: { w: 6, h: 9 }, minSize: { w: 4, h: 6 },
    component: PriorityQuadrantsComponent, source: 'D1',
  },

  // Control Type Mix (D2)
  {
    id: 'cyq-ctm-1-tpp', code: 'CyQ-CTM-1-TPP', name: 'Technology, process, policy', family: 'Control Type Mix',
    summary: 'Share of technology, process and policy controls, and how each scores', icon: 'settings',
    size: { w: 6, h: 9 }, minSize: { w: 4, h: 6 },
    component: EControlTypeMixComponent, source: 'D2',
  },

  // Tag coverage (D2): each family as a Technology view and a Domain view
  ...tagCoverage('CyQ-CCP', 'Config-category posture', 'Config-category Posture', 'configuration category', 'wrench', EConfigCategoryPostureComponent),
  ...tagCoverage('CyQ-FP', 'Feature posture', 'Feature Posture', 'feature area', 'app', EFeaturePostureComponent),
  ...tagCoverage('CyQ-TCC', 'Threat category coverage', 'Threat Category Coverage', 'threat category', 'radar', EThreatCategoryCoverageComponent),
  ...tagCoverage('CyQ-ES', 'Exposure surface', 'Exposure Surface', 'exposure surface', 'eye', EExposureSurfaceComponent),
  ...tagCoverage('CyQ-EPTG', 'Enforce policy tag coverage', 'Enforce Policy Tag Coverage', 'policy rule', 'lock', EEnforcePolicyCoverageComponent),

  // Open Risk by Capability (old design selected → D2 version)
  {
    id: 'cyq-orc-1-ffvnb', code: 'CyQ-ORC-1-FFvNB', name: 'Free to fix vs needs budget', family: 'Open Risk by Capability',
    summary: 'Open risk the team can fix at no cost versus risk that needs budget, by capability', icon: 'layers',
    size: { w: 6, h: 12 }, minSize: { w: 4, h: 8 },
    component: C2OpenRiskByCapabilityComponent, source: 'old',
  },

  // Classifier Tag Breakdown (D2)
  {
    id: 'cyq-ctg-1-tb', code: 'CyQ-CTG-1-TB', name: 'Fine-grained taxonomy · classifier tag breakdown', family: 'Classifier Tag Breakdown',
    summary: 'Controls by classifier tag, with the pass rate for each', icon: 'grid',
    size: { w: 6, h: 9 }, minSize: { w: 4, h: 6 },
    component: EClassifierTagBreakdownComponent, source: 'D2',
  },

  // Defense Role Tag Mix (D2)
  {
    id: 'cyq-drtm-1-cn', code: 'CyQ-DRTM-1-CN', name: 'Control nature · defense role tag mix', family: 'Defense Role Tag Mix',
    summary: 'Preventive, detective, recovery and telemetry controls, and how each scores', icon: 'shield',
    size: { w: 6, h: 7 }, minSize: { w: 4, h: 6 },
    component: EDefenseRoleTagMixComponent, source: 'D2',
  },

  // What We Can Do (D2 planning card, one sheet row per part)
  {
    id: 'cyq-wwcd-1-md', code: 'CyQ-WWCD-1-MD', name: 'Total man-days', family: 'What We Can Do',
    summary: 'Man-days for the existing team, the open risk it cuts and the gaps it closes', icon: 'users',
    size: { w: 4, h: 3 }, minSize: { w: 4, h: 3 },
    component: C2V60CanDoNowComponent, inputs: { part: 'md' }, source: 'D2',
  },
  {
    id: 'cyq-wwcd-2-rmd', code: 'CyQ-WWCD-2-RMD', name: 'Resourcing (man-days) by L1, L2, L3', family: 'What We Can Do',
    summary: 'Man-days by skill band for fixes with no new budget', icon: 'bars',
    size: { w: 4, h: 3 }, minSize: { w: 4, h: 3 },
    component: C2V60CanDoNowComponent, inputs: { part: 'res' }, source: 'D2',
  },
  {
    id: 'cyq-wwcd-3-t3', code: 'CyQ-WWCD-3-T3', name: 'Top 3 by risk addressed', family: 'What We Can Do',
    summary: 'The three in-house fixes that cut the most risk', icon: 'target',
    size: { w: 6, h: 7 }, minSize: { w: 4, h: 4 },
    component: C2V60CanDoNowComponent, inputs: { part: 'top3' }, source: 'D2',
  },
  {
    id: 'cyq-wwcd-4-be', code: 'CyQ-WWCD-4-BE', name: 'By engine', family: 'What We Can Do',
    summary: 'Risk cut and gaps closed in-house, per security engine', icon: 'shield',
    size: { w: 6, h: 6 }, minSize: { w: 4, h: 4 },
    component: C2V60CanDoNowComponent, inputs: { part: 'engine' }, source: 'D2',
  },

  // What Needs Budget (D2 planning card, one sheet row per part). The sheet spells the code "CyQ-Bugdet".
  {
    id: 'cyq-budget-1-cor', code: 'CyQ-Budget-1-COR', name: 'Budget to cut a further share of open risk', family: 'What Needs Budget',
    summary: 'Further open risk cut with budget: gaps, man-days, opex and capex', icon: 'coins',
    size: { w: 4, h: 5 }, minSize: { w: 4, h: 3 },
    component: C2V60NeedsBudgetComponent, inputs: { part: 'cor' }, source: 'D2',
  },
  {
    id: 'cyq-budget-2-rn', code: 'CyQ-Budget-2-RN', name: 'Resource needed (man-days) by L1, L2, L3', family: 'What Needs Budget',
    summary: 'Man-days by skill band for fixes that need budget', icon: 'bars',
    size: { w: 4, h: 3 }, minSize: { w: 4, h: 3 },
    component: C2V60NeedsBudgetComponent, inputs: { part: 'res' }, source: 'D2',
  },
  {
    id: 'cyq-budget-3-wb', code: 'CyQ-Budget-3-WB', name: 'Why these need budget', family: 'What Needs Budget',
    summary: 'Each budget proposal: our gap, the global threat and what it closes', icon: 'info',
    size: { w: 6, h: 7 }, minSize: { w: 4, h: 4 },
    component: C2V60NeedsBudgetComponent, inputs: { part: 'why' }, source: 'D2',
  },
  {
    id: 'cyq-budget-4-be', code: 'CyQ-Budget-4-BE', name: 'By engine', family: 'What Needs Budget',
    summary: 'Risk cut and gaps that need budget, per security engine', icon: 'shield',
    size: { w: 6, h: 6 }, minSize: { w: 4, h: 4 },
    component: C2V60NeedsBudgetComponent, inputs: { part: 'engine' }, source: 'D2',
  },
];

/** Technology view + Domain view of one tag-coverage family (same D2 list, view fixed, toggle hidden). */
function tagCoverage(
  code: string, name: string, family: string, noun: string, icon: string, component: WidgetDef['component'],
): WidgetDef[] {
  return [
    {
      id: `${code.toLowerCase()}-1-tech`, code: `${code}-1-Tech`, name: `${name} · Technology view`, family,
      summary: `Pass rate by ${noun}, with each technology’s contribution`, icon,
      size: { w: 6, h: 14 }, minSize: { w: 4, h: 6 },
      component, inputs: { view: 'technology' }, source: 'D2',
    },
    {
      id: `${code.toLowerCase()}-2-dom`, code: `${code}-2-Dom`, name: `${name} · Domain view`, family,
      summary: `Pass rate by ${noun}, with each domain’s contribution`, icon,
      size: { w: 6, h: 14 }, minSize: { w: 4, h: 6 },
      component, inputs: { view: 'domain' }, source: 'D2',
    },
  ];
}
