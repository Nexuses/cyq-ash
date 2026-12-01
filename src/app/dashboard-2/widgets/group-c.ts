import { Dash2Widget } from '../dash2.model';
import { C2RemediationPlannerComponent } from './c/remediation-planner.component';
import { C2MobilisationPlanComponent } from './c/mobilisation-plan.component';
import { C2RiskRemovedResidualComponent } from './c/risk-removed-residual.component';
import { C2RoadmapByEffortComponent } from './c/roadmap-by-effort.component';
import { C2OpenRiskByCapabilityComponent } from './c/open-risk-by-capability.component';
import { C2V60CanDoNowComponent, C2V60NeedsBudgetComponent } from './c/exec-v60-plan-cards.component';

/** Dashboard 2 · group C — planning, cost & resourcing. */
export const GROUP_C_WIDGETS: Dash2Widget[] = [
  {
    id: 'remediation-planner', title: 'Remediation planner',
    subtitle: 'Bill of Work, day-rates and Capex to cost the fix, with team capacity and time to finish',
    icon: 'coins', lens: 'Executive', section: 'planning', size: 'full', component: C2RemediationPlannerComponent,
  },
  {
    id: 'mobilisation-plan', title: 'The Mobilisation Plan',
    subtitle: 'What the existing team can fix now versus what needs budget',
    icon: 'route', lens: 'Executive', section: 'planning', size: 'full', component: C2MobilisationPlanComponent,
  },
  {
    id: 'risk-removed-residual', title: 'Risk removed vs residual',
    subtitle: 'How much risk is removed, partly mitigated or still open, and the effort left',
    icon: 'shield', lens: 'Executive', section: 'planning', size: 'lg', component: C2RiskRemovedResidualComponent,
  },
  {
    id: 'roadmap-by-effort', title: 'Roadmap by effort',
    subtitle: 'Man-days, gaps and cost for each priority quadrant',
    icon: 'calendar', lens: 'Posture', section: 'planning', size: 'lg', component: C2RoadmapByEffortComponent,
  },
  {
    id: 'open-risk-by-capability', title: 'Open risk by capability — free to fix vs needs budget',
    subtitle: 'Open risk the team can close at no Capex versus risk that needs capital',
    icon: 'layers', lens: 'Executive', section: 'planning', size: 'full', component: C2OpenRiskByCapabilityComponent,
  },
  {
    id: 'what-we-can-do-now', title: 'What we can do now',
    subtitle: 'Fixes the existing team can make without new budget',
    icon: 'wrench', lens: 'Executive', section: 'planning', size: 'lg', component: C2V60CanDoNowComponent,
  },
  {
    id: 'what-needs-budget', title: 'What needs budget',
    subtitle: 'Risk that can only be cut with Opex or Capex, and why',
    icon: 'coins', lens: 'Executive', section: 'planning', size: 'lg', component: C2V60NeedsBudgetComponent,
  },
];
