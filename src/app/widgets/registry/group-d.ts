import { WidgetDef } from '../widget.model';
import { OgOrgSummaryComponent } from '../group-d/og-org-summary.component';
import { OgScopedQuadrantsComponent } from '../group-d/og-scoped-quadrants.component';
import { DOpenGapsComponent } from '../../dashboard-2/widgets/d/open-gaps.component';
import { DExecGapAnalysisComponent } from '../../dashboard-2/widgets/d/exec-gap-analysis.component';
import { DOperationalGapAnalysisComponent } from '../../dashboard-2/widgets/d/operational-gap-analysis.component';
import { DRemediationRoadmapComponent } from '../../dashboard-2/widgets/d/remediation-roadmap.component';
import { W2QuotientTagDistributionComponent } from '../../dashboard-2/widgets/f/quotient-tag-distribution.component';
import { W2AttackTacticTagCoverageComponent } from '../../dashboard-2/widgets/f/attack-tactic-tag-coverage.component';
import { W2CoverageMatrixComponent } from '../../dashboard-2/widgets/f/coverage-matrix.component';
import { G4SkillPersonaComponent } from '../../dashboard-3/widgets/g4/g4-skill-persona.component';

/** Group D: see registry/index.ts for which families belong here. */
export const GROUP_D: WidgetDef[] = [
  // ---- Open Gaps ----
  {
    id: 'cyq-og-1-org', code: 'CyQ-OG-1-ORG', name: 'Organisation', family: 'Open Gaps',
    summary: 'Total open gaps, priority, effort, opex and capex for the organisation', icon: 'alert',
    size: { w: 12, h: 11 }, minSize: { w: 4, h: 6 },
    component: OgOrgSummaryComponent, source: 'D1',
  },
  {
    id: 'cyq-og-2-dt', code: 'CyQ-OG-2-DT', name: 'Domains and technology', family: 'Open Gaps',
    summary: 'Pick a domain or technology to scope the open gaps', icon: 'grid',
    size: { w: 4, h: 14 }, minSize: { w: 4, h: 5 },
    component: DOpenGapsComponent, inputs: { part: 'dt' }, source: 'old',
  },
  {
    id: 'cyq-og-3-qbl', code: 'CyQ-OG-3-QBL', name: 'Quick wins, big bets, low-hanging', family: 'Open Gaps',
    summary: 'Open gaps by risk and effort, in four action zones', icon: 'target',
    size: { w: 6, h: 8 }, minSize: { w: 4, h: 6 },
    component: OgScopedQuadrantsComponent, source: 'D1', linkedTo: 'Follows Domains and technology',
  },
  {
    id: 'cyq-og-4-ogi', code: 'CyQ-OG-4-OGI', name: 'Open gaps inventory', family: 'Open Gaps',
    summary: 'Every open gap in scope, with effort, opex, capex and how to fix it', icon: 'layers',
    size: { w: 12, h: 14 }, minSize: { w: 4, h: 8 },
    component: DOpenGapsComponent, inputs: { part: 'inv' }, source: 'old', linkedTo: 'Follows Domains and technology',
  },

  // ---- Executive Gap Analysis ----
  {
    id: 'cyq-ega-1-ev', code: 'CyQ-EGA-1-EV', name: 'Executive verdict', family: 'Executive Gap Analysis',
    summary: 'The bottom line for cost of remediation or prioritisation strategy', icon: 'check',
    size: { w: 12, h: 5 }, minSize: { w: 4, h: 4 },
    component: DExecGapAnalysisComponent, inputs: { part: 'verdict' }, source: 'old',
    linkedTo: 'Follows Cost of remediation and Prioritisation strategy',
  },
  {
    id: 'cyq-ega-2-cr', code: 'CyQ-EGA-2-CR', name: 'Cost of remediation', family: 'Executive Gap Analysis',
    summary: 'Risk the team can cut alone, with opex, or with capex and opex', icon: 'coins',
    size: { w: 12, h: 8 }, minSize: { w: 4, h: 6 },
    component: DExecGapAnalysisComponent, inputs: { part: 'cost' }, source: 'old',
  },
  {
    id: 'cyq-ega-3-ps', code: 'CyQ-EGA-3-PS', name: 'Prioritisation strategy', family: 'Executive Gap Analysis',
    summary: 'Risk cut, gaps, effort and cost for each priority zone', icon: 'activity',
    size: { w: 12, h: 7 }, minSize: { w: 4, h: 5 },
    component: DExecGapAnalysisComponent, inputs: { part: 'strategy' }, source: 'old',
  },

  // ---- Operational Gap Analysis ----
  {
    id: 'cyq-oga-1-dt', code: 'CyQ-OGA-1-DT', name: 'Domains and technology', family: 'Operational Gap Analysis',
    summary: 'Pick a domain or technology to scope the analysis', icon: 'grid',
    size: { w: 4, h: 15 }, minSize: { w: 4, h: 5 },
    component: DOperationalGapAnalysisComponent, inputs: { part: 'dt' }, source: 'old',
  },
  {
    id: 'cyq-oga-2-ov', code: 'CyQ-OGA-2-OV', name: 'Operational verdict', family: 'Operational Gap Analysis',
    summary: 'The bottom line for the scope and view picked', icon: 'check',
    size: { w: 12, h: 5 }, minSize: { w: 4, h: 4 },
    component: DOperationalGapAnalysisComponent, inputs: { part: 'verdict' }, source: 'old',
    linkedTo: 'Follows Domains and technology and the analysis view',
  },
  {
    id: 'cyq-oga-3-op', code: 'CyQ-OGA-3-OP', name: 'Cost of remediation, prioritisation, effort, skill levels, config category',
    family: 'Operational Gap Analysis',
    summary: 'Cost, priority, effort, skill level and config category for the scope', icon: 'layers',
    size: { w: 12, h: 10 }, minSize: { w: 4, h: 6 },
    component: DOperationalGapAnalysisComponent, inputs: { part: 'op' }, source: 'old', linkedTo: 'Follows Domains and technology',
  },

  // ---- Remediation Roadmap ----
  {
    id: 'cyq-rr-1-dt', code: 'CyQ-RR-1-DT', name: 'Domains and technology', family: 'Remediation Roadmap',
    summary: 'Pick a domain or technology to scope the roadmap', icon: 'grid',
    size: { w: 4, h: 14 }, minSize: { w: 4, h: 5 },
    component: DRemediationRoadmapComponent, inputs: { part: 'dt' }, source: 'old',
  },
  {
    id: 'cyq-rr-2-gr', code: 'CyQ-RR-2-GR', name: 'Gaps and remediation', family: 'Remediation Roadmap',
    summary: 'Prioritised fixes by effort, with GUI and CLI guidance', icon: 'wrench',
    size: { w: 12, h: 14 }, minSize: { w: 4, h: 8 },
    component: DRemediationRoadmapComponent, inputs: { part: 'gr' }, source: 'old', linkedTo: 'Follows Domains and technology',
  },

  // ---- CyQ Quotient Tag Distribution ----
  {
    id: 'cyq-qtd-1-qa', code: 'CyQ-QTD-1-QA', name: 'Cyber quotient architecture', family: 'CyQ Quotient Tag Distribution',
    summary: 'Score, passed and total controls for each security quotient', icon: 'radar',
    size: { w: 6, h: 11 }, minSize: { w: 4, h: 7 },
    component: W2QuotientTagDistributionComponent, source: 'D2',
  },

  // ---- ATT&CK Tactic Tag Coverage ----
  {
    id: 'cyq-tactictc-1-maf', code: 'CyQ-TacticTC-1-MAF', name: 'MITRE ATT&CK tactic tag coverage', family: 'ATT&CK Tactic Tag Coverage',
    summary: 'Coverage and open gaps for each ATT&CK tactic', icon: 'target',
    size: { w: 12, h: 10 }, minSize: { w: 4, h: 6 },
    component: W2AttackTacticTagCoverageComponent, source: 'D2',
  },

  // ---- Skill / Persona Tag Distribution ----
  {
    id: 'cyq-skill-1-ra', code: 'CyQ-Skill-1-RA', name: 'Resource allocation · skill / persona distribution', family: 'Skill / Persona Tag Distribution',
    summary: 'Open gaps by the skill tier needed to close them', icon: 'users',
    size: { w: 6, h: 10 }, minSize: { w: 4, h: 7 },
    component: G4SkillPersonaComponent, source: 'D3',
  },

  // ---- CyQ Coverage & Score Matrix ----
  {
    id: 'cyq-csm-1-adm', code: 'CyQ-CSM-1-ADM', name: 'Attack and defend matrix · header & scores', family: 'CyQ Coverage & Score Matrix',
    summary: 'Overall, ATT&CK, D3FEND, mitigation, data component and artifact scores', icon: 'gauge',
    size: { w: 12, h: 4 }, minSize: { w: 4, h: 3 },
    component: W2CoverageMatrixComponent, inputs: { part: 'adm' }, source: 'old',
  },
  {
    id: 'cyq-csm-2-ind', code: 'CyQ-CSM-2-IND', name: 'ATT&CK, D3FEND, mitigations, data components, artifacts, SIEM vs EDR, detection chain',
    family: 'CyQ Coverage & Score Matrix',
    summary: 'Coverage matrix by framework, with detail for each technique', icon: 'grid',
    size: { w: 12, h: 18 }, minSize: { w: 4, h: 8 },
    component: W2CoverageMatrixComponent, inputs: { part: 'ind' }, source: 'D2',
  },
];
