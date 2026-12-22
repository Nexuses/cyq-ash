import { WidgetDef } from '../widget.model';
import { ScoreHeroComponent } from '../../dashboard/widgets/score-hero.component';
import { AThreeRCombinedComponent } from '../../dashboard-2/widgets/a/a-three-r-combined.component';
import { AThreatExposureComponent } from '../../dashboard-2/widgets/a/a-threat-exposure.component';
import { G1CyqThreeRComponent } from '../../dashboard-3/widgets/g1/g1-cyq-three-r.component';
import { G1ThreatExposureComponent } from '../../dashboard-3/widgets/g1/g1-threat-exposure.component';
import { G1UnifiedKillChainComponent } from '../../dashboard-3/widgets/g1/g1-unified-kill-chain.component';
import { G2ImpactLikelihoodComponent } from '../../dashboard-3/widgets/g2/g2-impact-likelihood.component';

/** Group A: see registry/index.ts for which families belong here. */
export const GROUP_A: WidgetDef[] = [
  /* ---- 3 R Combined Dashboard (the old 3R widget split into five; links in links/three-r.links.ts) ---- */
  {
    id: 'cyq-3r-1-os', code: 'CyQ-3R-1-OS', name: 'Overall score', family: '3 R Combined Dashboard',
    summary: 'CyQ score out of 100 and the score within reach', icon: 'gauge',
    size: { w: 4, h: 8 }, minSize: { w: 4, h: 7 },
    component: ScoreHeroComponent, inputs: { part: 'score' }, source: 'D1',
  },
  {
    id: 'cyq-3r-2-bl', code: 'CyQ-3R-2-BL', name: 'Bottom line', family: '3 R Combined Dashboard',
    summary: 'Where the posture stands, what remains and what it takes to lead', icon: 'shield',
    size: { w: 6, h: 7 }, minSize: { w: 4, h: 5 },
    component: AThreeRCombinedComponent, inputs: { part: 'bottom' }, source: 'old',
  },
  {
    id: 'cyq-3r-3-rrr', code: 'CyQ-3R-3-RRR', name: 'Resistance, Resilience, Readiness', family: '3 R Combined Dashboard',
    summary: 'Risk removed, partly mitigated and unmitigated for each R', icon: 'layers',
    size: { w: 6, h: 9 }, minSize: { w: 4, h: 7 },
    component: AThreeRCombinedComponent, inputs: { part: 'rrr' }, source: 'old',
  },
  {
    id: 'cyq-3r-4-tc', code: 'CyQ-3R-4-TC', name: 'Technology contribution', family: '3 R Combined Dashboard',
    summary: 'Share of the selected R by technology', icon: 'layers',
    size: { w: 6, h: 10 }, minSize: { w: 4, h: 8 },
    component: AThreeRCombinedComponent, inputs: { part: 'contrib' }, source: 'old+D2',
    linkedTo: 'Follows Resistance, Resilience, Readiness',
  },
  {
    id: 'cyq-3r-5-tcs', code: 'CyQ-3R-5-TCS', name: 'Individual tech score', family: '3 R Combined Dashboard',
    summary: 'Risk battery and effective score by R for the selected technology', icon: 'gauge',
    size: { w: 4, h: 7 }, minSize: { w: 4, h: 6 },
    component: G1CyqThreeRComponent, inputs: { part: 'battery' }, source: 'old+D3',
    linkedTo: 'Follows Technology contribution',
  },

  /* ---- Threat Exposure (links in links/threat-exposure.links.ts) ---- */
  {
    id: 'cyq-threatx-1-em', code: 'CyQ-ThreatX-1-EM', name: 'Exposure map', family: 'Threat Exposure',
    summary: 'Coverage by kill-chain phase and ATT&CK tactic', icon: 'radar',
    size: { w: 12, h: 11 }, minSize: { w: 6, h: 9 },
    component: G1ThreatExposureComponent, inputs: { part: 'map' }, source: 'D2+D3',
  },
  {
    id: 'cyq-threatx-2-tc', code: 'CyQ-ThreatX-2-TC', name: 'Technology contribution', family: 'Threat Exposure',
    summary: 'Which technologies carry the controls for the selected phase or tactic', icon: 'layers',
    size: { w: 4, h: 8 }, minSize: { w: 4, h: 6 },
    component: G1ThreatExposureComponent, inputs: { part: 'tech' }, source: 'D3',
    linkedTo: 'Follows Exposure map',
  },
  {
    id: 'cyq-threatx-3-tcs', code: 'CyQ-ThreatX-3-TCS', name: 'Individual tech score', family: 'Threat Exposure',
    summary: 'Risk battery for the selected technology, phase or tactic', icon: 'gauge',
    size: { w: 4, h: 4 }, minSize: { w: 4, h: 4 },
    component: G1ThreatExposureComponent, inputs: { part: 'battery' }, source: 'D3',
    linkedTo: 'Follows Technology contribution',
  },
  {
    id: 'cyq-threatx-4-ad', code: 'CyQ-ThreatX-4-AD', name: 'Adversary', family: 'Threat Exposure',
    summary: 'Attack path from the adversary through three intercept layers to the crown jewels', icon: 'route',
    size: { w: 6, h: 8 }, minSize: { w: 6, h: 6 },
    component: AThreatExposureComponent, inputs: { part: 'path' }, source: 'old+D2',
    linkedTo: 'Follows Exposure map',
  },

  /* ---- Unified Kill Chain ---- */
  {
    id: 'cyq-ukc-1', code: 'CyQ-UKC-1', name: 'UKC (In, Through, Out)', family: 'Unified Kill Chain',
    summary: 'Control coverage across the 18 kill-chain phases', icon: 'route',
    size: { w: 12, h: 9 }, minSize: { w: 6, h: 8 },
    component: G1UnifiedKillChainComponent, source: 'old+D3',
  },

  /* ---- Impact × Likelihood ---- */
  {
    id: 'cyq-ixl-1', code: 'CyQ-IxL-1', name: 'Impact × likelihood visualisation', family: 'Impact × Likelihood',
    summary: 'Open gaps by business impact and likelihood; click a cell for detail', icon: 'grid',
    size: { w: 6, h: 11 }, minSize: { w: 6, h: 8 },
    component: G2ImpactLikelihoodComponent, inputs: { preselect: false }, source: 'D3',
  },
];
