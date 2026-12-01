import { Dash3Widget } from '../dash3.model';
import { G4TechContributionComponent } from './g4/g4-tech-contribution.component';
import { G4CoverageByTagComponent } from './g4/g4-coverage-by-tag.component';
import { G4ControlNatureComponent } from './g4/g4-control-nature.component';
import { G4SkillPersonaComponent } from './g4/g4-skill-persona.component';

/** Dashboard 3 · group 4. Register visual-first widgets here. */
export const D3_GROUP_4: Dash3Widget[] = [
  {
    id: 'd3-per-tech-contribution', order: 13, cols: 6, icon: 'bars', lens: 'Domain',
    title: 'Per-technology contribution', subtitle: 'How much each technology adds to the domain score, and how much is still open',
    component: G4TechContributionComponent,
  },
  {
    id: 'd3-coverage-by-tag', order: 14, cols: 6, icon: 'layers', lens: 'Posture',
    title: 'Coverage by tag', subtitle: 'Pass rate by config category, feature, threat, exposure surface and policy',
    component: G4CoverageByTagComponent,
  },
  {
    id: 'd3-control-nature', order: 12, cols: 5, icon: 'pie', lens: 'Enterprise',
    title: 'Control nature', subtitle: 'Control type and defense role of every control',
    component: G4ControlNatureComponent,
  },
  {
    id: 'd3-skill-persona', order: 11, cols: 5, icon: 'users', lens: 'Resourcing',
    title: 'Skill / persona distribution', subtitle: 'Open gaps by the skill tier needed to close them',
    component: G4SkillPersonaComponent,
  },
];
