import { Dash3Widget } from '../dash3.model';
import { G1CyqThreeRComponent } from './g1/g1-cyq-three-r.component';
import { G1ThreatExposureComponent } from './g1/g1-threat-exposure.component';
import { G1CostOfDoingNothingComponent } from './g1/g1-cost-of-doing-nothing.component';
import { G1UnifiedKillChainComponent } from './g1/g1-unified-kill-chain.component';

/** Dashboard 3 · group 1: posture score, threat exposure, cost of inaction, Unified Kill Chain. */
export const D3_GROUP_1: Dash3Widget[] = [
  {
    id: 'd3-cyq-three-r', order: 1, cols: 7, icon: 'gauge', lens: 'Executive',
    title: "CyQ score & 3 R's", subtitle: 'Score vs target, risk removed per R, and which technologies carry it',
    component: G1CyqThreeRComponent,
  },
  {
    id: 'd3-threat-exposure', order: 3, cols: 8, icon: 'radar', lens: 'CISO',
    title: 'Threat exposure', subtitle: 'Coverage along the kill chain and the attack path to your crown jewels',
    component: G1ThreatExposureComponent,
  },
  {
    id: 'd3-cost-of-doing-nothing', order: 4, cols: 4, icon: 'trend-up', lens: 'Executive',
    title: 'Cost of doing nothing', subtitle: 'How open critical gaps compound, and what fixing them avoids',
    component: G1CostOfDoingNothingComponent,
  },
  {
    id: 'd3-unified-kill-chain', order: 15, cols: 12, icon: 'route', lens: 'Framework',
    title: 'Unified Kill Chain', subtitle: '18 phases across In, Through and Out — coverage and open gaps per phase',
    component: G1UnifiedKillChainComponent,
  },
];
