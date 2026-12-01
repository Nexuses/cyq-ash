import { Dash2Widget } from '../dash2.model';
import { W2CoverageMatrixComponent } from './f/coverage-matrix.component';
import { W2UnifiedKillChainComponent } from './f/unified-kill-chain.component';
import { W2AttackTacticTagCoverageComponent } from './f/attack-tactic-tag-coverage.component';
import { W2QuotientTagDistributionComponent } from './f/quotient-tag-distribution.component';

/** Dashboard 2 · group F. Register rebuilt client widgets here (see CLAUDE.md / DESIGN.md). */
export const GROUP_F_WIDGETS: Dash2Widget[] = [
  {
    id: 'cyq-coverage-matrix',
    title: 'CyQ Coverage & Score Matrix',
    subtitle: 'How well our controls cover MITRE ATT&CK, D3FEND, mitigations, data components and detection chains',
    icon: 'grid',
    lens: 'MITRE ATT&CK · D3FEND',
    section: 'frameworks',
    size: 'full',
    component: W2CoverageMatrixComponent,
  },
  {
    id: 'unified-kill-chain',
    title: 'UKC (Unified Kill Chain)',
    subtitle: 'Control coverage across all 18 attack phases, from initial foothold to objectives',
    icon: 'route',
    lens: 'Framework',
    section: 'frameworks',
    size: 'full',
    component: W2UnifiedKillChainComponent,
  },
  {
    id: 'attack-tactic-tag-coverage',
    title: 'ATT&CK tactic tag coverage',
    subtitle: 'Coverage score and open gaps for each MITRE ATT&CK tactic',
    icon: 'target',
    lens: 'Posture',
    section: 'breakdowns',
    size: 'lg',
    component: W2AttackTacticTagCoverageComponent,
  },
  {
    id: 'cyq-quotient-tag-distribution',
    title: 'CyQ quotient tag distribution',
    subtitle: 'How controls score across the core security capability quotients',
    icon: 'radar',
    lens: 'Posture',
    section: 'breakdowns',
    size: 'lg',
    component: W2QuotientTagDistributionComponent,
  },
];
