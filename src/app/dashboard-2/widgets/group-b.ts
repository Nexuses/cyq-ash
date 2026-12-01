import { Dash2Widget } from '../dash2.model';
import { PriorityFocusComponent } from './b/priority-focus.component';
import { CostOfDoingNothingComponent } from './b/cost-of-doing-nothing.component';
import { ThreatRadarComponent } from './b/threat-radar.component';

/** Dashboard 2 · group B. Register rebuilt client widgets here (see CLAUDE.md / DESIGN.md). */
export const GROUP_B_WIDGETS: Dash2Widget[] = [
  {
    id: 'b-priority-focus',
    title: 'Priority — Where to focus',
    subtitle: 'Open gaps on a risk × effort map: Quick Wins, Big Bets, Low-Hanging and Backlog',
    icon: 'route',
    lens: 'Executive',
    section: 'threats',
    size: 'full',
    component: PriorityFocusComponent,
  },
  {
    id: 'b-threat-radar',
    title: 'Live threats — matched to our gaps',
    subtitle: 'Live exploits filtered down to the ones that hit our estate, with a verdict and a fix ladder for each',
    icon: 'radar',
    lens: 'Executive',
    section: 'threats',
    size: 'full',
    component: ThreatRadarComponent,
  },
  {
    id: 'b-cost-of-doing-nothing',
    title: 'Cost of Doing Nothing',
    subtitle: 'How risk compounds if critical gaps stay open, versus fixing them on your timeline',
    icon: 'coins',
    lens: 'Executive',
    section: 'posture',
    size: 'full',
    component: CostOfDoingNothingComponent,
  },
];
