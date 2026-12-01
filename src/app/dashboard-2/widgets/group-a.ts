import { Dash2Widget } from '../dash2.model';
import { AThreeRCombinedComponent } from './a/a-three-r-combined.component';
import { AThreatExposureComponent } from './a/a-threat-exposure.component';
import { AImpactLikelihoodComponent } from './a/a-impact-likelihood.component';

/** Dashboard 2 · group A. Register rebuilt client widgets here (see CLAUDE.md / DESIGN.md). */
export const GROUP_A_WIDGETS: Dash2Widget[] = [
  {
    id: 'a-3r-combined',
    title: "3 R's combined cyber resilience view",
    subtitle: 'Resistance, Resilience and Readiness posture across your security technologies',
    icon: 'shield',
    lens: 'Posture',
    section: 'posture',
    size: 'full',
    component: AThreeRCombinedComponent,
  },
  {
    id: 'a-threat-exposure',
    title: 'Threat exposure',
    subtitle: 'Kill-chain and ATT&CK coverage, which technologies carry it, and the attack path to your crown jewels',
    icon: 'radar',
    lens: 'CISO',
    section: 'posture',
    size: 'full',
    component: AThreatExposureComponent,
  },
  {
    id: 'a-impact-likelihood',
    title: 'Impact × likelihood',
    subtitle: 'Open gaps placed by business impact and likelihood of exploitation; click a bubble for its detail',
    icon: 'target',
    lens: 'Executive',
    section: 'posture',
    size: 'full',
    component: AImpactLikelihoodComponent,
  },
];
