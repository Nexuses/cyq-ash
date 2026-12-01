import { Dash3Widget } from '../dash3.model';
import { G2ImpactLikelihoodComponent } from './g2/g2-impact-likelihood.component';
import { G2LiveThreatsComponent } from './g2/g2-live-threats.component';
import { G2PriorityFocusComponent } from './g2/g2-priority-focus.component';

/** Dashboard 3 · group 2: threats & priorities, visual-first. */
export const D3_GROUP_2: Dash3Widget[] = [
  { id: 'd3-live-threats', order: 2, title: 'Live threats — matched to our gaps', subtitle: 'How the global CVE pool narrows to the threats that hit our estate', icon: 'radar', lens: 'Threat intel', cols: 5, component: G2LiveThreatsComponent },
  { id: 'd3-priority-focus', order: 5, title: 'Priority — where to focus', subtitle: 'Open gaps by risk and effort, in four action zones', icon: 'target', lens: 'Remediation strategy', cols: 7, component: G2PriorityFocusComponent },
  { id: 'd3-impact-likelihood', order: 7, title: 'Impact × likelihood', subtitle: 'Where open risk concentrates, and what it costs to close', icon: 'grid', lens: 'Risk matrix', cols: 12, component: G2ImpactLikelihoodComponent },
];
