import { Dash3Widget } from '../dash3.model';
import { G3ExecGapAnalysisComponent } from './g3/exec-gap-analysis.component';
import { G3MobilisationPlanComponent } from './g3/mobilisation-plan.component';
import { G3OpenGapsComponent } from './g3/open-gaps.component';
import { G3RoadmapByEffortComponent } from './g3/roadmap-by-effort.component';

/** Dashboard 3 · group 3: planning & remediation widgets (visual-first). */
export const D3_GROUP_3: Dash3Widget[] = [
  {
    id: 'd3-mobilisation-plan', order: 6, title: 'The mobilisation plan',
    subtitle: 'What the existing team can fix now versus what needs budget',
    icon: 'route', lens: 'Executive', cols: 5, component: G3MobilisationPlanComponent,
  },
  {
    id: 'd3-executive-gap-analysis', order: 8, title: 'Executive gap analysis',
    subtitle: 'Who must act: what the team can fix alone, what needs opex, what needs capex',
    icon: 'gauge', lens: 'Remediation', cols: 7, component: G3ExecGapAnalysisComponent,
  },
  {
    id: 'd3-open-gaps', order: 10, title: 'Open gaps',
    subtitle: 'Every open gap by domain and technology, with effort, cost and how to fix it',
    icon: 'alert', lens: 'Executive', cols: 7, rows: 2, component: G3OpenGapsComponent,
  },
  {
    id: 'd3-roadmap-by-effort', order: 9, title: 'Roadmap by effort',
    subtitle: 'Man-days, gaps and cost for each priority quadrant, in the order to tackle them',
    icon: 'calendar', lens: 'Posture', cols: 5, component: G3RoadmapByEffortComponent,
  },
];
