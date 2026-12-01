import { Dash2Widget } from '../dash2.model';
import { DExecGapAnalysisComponent } from './d/exec-gap-analysis.component';
import { DOpenGapsComponent } from './d/open-gaps.component';
import { DOperationalGapAnalysisComponent } from './d/operational-gap-analysis.component';
import { DRemediationRoadmapComponent } from './d/remediation-roadmap.component';

/** Dashboard 2 · group D. Register rebuilt client widgets here (see CLAUDE.md / DESIGN.md). */
export const GROUP_D_WIDGETS: Dash2Widget[] = [
  {
    id: 'd-open-gaps', title: 'Open gaps',
    subtitle: 'Every open gap by domain and technology, with effort, cost and how to fix it',
    icon: 'alert', lens: 'Executive', section: 'gaps', size: 'full', component: DOpenGapsComponent,
  },
  {
    id: 'd-executive-gap-analysis', title: 'Executive Gap Analysis',
    subtitle: 'Who must act: what the team can fix alone, what needs opex, what needs capex',
    icon: 'gauge', lens: 'Remediation', section: 'gaps', size: 'full', component: DExecGapAnalysisComponent,
  },
  {
    id: 'd-operational-gap-analysis', title: 'Operational Gap Analysis',
    subtitle: 'Cost, priority, effort, skill level and config category for the selected scope',
    icon: 'layers', lens: 'Remediation', section: 'gaps', size: 'full', component: DOperationalGapAnalysisComponent,
  },
  {
    id: 'd-remediation-roadmap', title: 'Remediation roadmap',
    subtitle: 'Prioritised fix list with GUI and CLI guidance, filtered by effort',
    icon: 'wrench', lens: 'Remediation', section: 'gaps', size: 'full', component: DRemediationRoadmapComponent,
  },
];
