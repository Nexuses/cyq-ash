import { Dash2Widget } from '../dash2.model';
import { EPerTechContributionComponent } from './e/e-per-tech-contribution.component';
import { EControlTypeMixComponent } from './e/e-control-type-mix.component';
import {
  EConfigCategoryPostureComponent, EEnforcePolicyCoverageComponent, EExposureSurfaceComponent,
  EFeaturePostureComponent, EThreatCategoryCoverageComponent,
} from './e/e-posture-widgets';
import { EClassifierTagBreakdownComponent } from './e/e-classifier-tag-breakdown.component';
import { EDefenseRoleTagMixComponent } from './e/e-defense-role-tag-mix.component';
import { ESkillPersonaDistributionComponent } from './e/e-skill-persona-distribution.component';

const LENS = 'Posture';

/** Dashboard 2 · group E. Register rebuilt client widgets here (see CLAUDE.md / DESIGN.md). */
export const GROUP_E_WIDGETS: Dash2Widget[] = [
  {
    id: 'per-technology-contribution', title: 'Per-technology contribution',
    subtitle: 'How much each technology adds to the domain score, and how much of it is realised',
    icon: 'layers', lens: LENS, section: 'breakdowns', size: 'lg', component: EPerTechContributionComponent,
  },
  {
    id: 'control-type-mix', title: 'Control-type mix',
    subtitle: 'Config-fixable technology controls vs process and policy work',
    icon: 'settings', lens: LENS, section: 'breakdowns', size: 'md', component: EControlTypeMixComponent,
  },
  {
    id: 'config-category-posture', title: 'Config-category posture',
    subtitle: 'Pass rate by configuration category; expand a row to see who contributes',
    icon: 'wrench', lens: LENS, section: 'breakdowns', size: 'lg', component: EConfigCategoryPostureComponent,
  },
  {
    id: 'feature-posture', title: 'Feature posture',
    subtitle: 'Pass rate by feature area; expand a row to see who contributes',
    icon: 'app', lens: LENS, section: 'breakdowns', size: 'lg', component: EFeaturePostureComponent,
  },
  {
    id: 'threat-category-coverage', title: 'Threat category coverage',
    subtitle: 'Coverage by active threat category from control tags',
    icon: 'radar', lens: LENS, section: 'breakdowns', size: 'lg', component: EThreatCategoryCoverageComponent,
  },
  {
    id: 'exposure-surface', title: 'Exposure surface',
    subtitle: 'Surface exposure by boundary from exposure tags',
    icon: 'eye', lens: LENS, section: 'breakdowns', size: 'lg', component: EExposureSurfaceComponent,
  },
  {
    id: 'enforce-policy-coverage', title: 'Enforce policy tag coverage',
    subtitle: 'Coverage by policy enforcement rule from control tags',
    icon: 'lock', lens: LENS, section: 'breakdowns', size: 'lg', component: EEnforcePolicyCoverageComponent,
  },
  {
    id: 'classifier-tag-breakdown', title: 'Classifier tag breakdown',
    subtitle: 'Control density across classifiers and defense capabilities',
    icon: 'grid', lens: LENS, section: 'breakdowns', size: 'md', component: EClassifierTagBreakdownComponent,
  },
  {
    id: 'defense-role-tag-mix', title: 'Defense role tag mix',
    subtitle: 'Preventive vs detective vs recovery and telemetry controls',
    icon: 'shield', lens: LENS, section: 'breakdowns', size: 'md', component: EDefenseRoleTagMixComponent,
  },
  {
    id: 'skill-persona-tag-distribution', title: 'Skill / persona tag distribution',
    subtitle: 'Open gaps by the engineer skill tier needed to close them',
    icon: 'users', lens: LENS, section: 'breakdowns', size: 'md', component: ESkillPersonaDistributionComponent,
  },
];
