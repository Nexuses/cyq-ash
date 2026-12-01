import { Type } from '@angular/core';

/**
 * One placeable widget = one row of the client's widget sheet (CyQ Dashboard WIDGETS.xlsx).
 * Each widget renders the design the client selected for that row (data representation only;
 * colours, icons and type follow DESIGN.md / the portal look).
 */
export type WidgetCategory = 'Executive' | 'Threat' | 'Posture' | 'Remediation';

/** Which design the selection came from. Code-only: never shown on screen. */
export type WidgetSource = 'D1' | 'D2' | 'D3' | 'old' | 'old+D2' | 'old+D3' | 'D2+D3' | 'D3+D2' | 'none';

export interface WidgetDef {
  /** Stable slug, used in saved layouts and URLs. Never change once shipped. */
  id: string;
  /** Widget ID from the client's sheet, e.g. "CyQ-3R-1-OS". Omitted when the sheet has none. */
  code?: string;
  /** Client-facing name (from the sheet, tidied). */
  name: string;
  /** Sheet dashboard (family) name, see FAMILIES. */
  family: string;
  /** One short client-facing line: what the widget shows. */
  summary: string;
  /** cq-icon name for the card header. */
  icon: string;
  /** Size on the 12-column grid. `h` is in 40px rows (builder); the dashboard page sizes rows to content. */
  size: { w: number; h: number };
  /** Smallest size the builder allows. Defaults to { w: 3, h: 4 }. */
  minSize?: { w: number; h: number };
  component: Type<unknown>;
  inputs?: Record<string, unknown>;
  /** Code-only: where the selected design came from. */
  source: WidgetSource;
  /** Client-facing: which widget this one follows, e.g. "Follows Resistance, Resilience, Readiness". */
  linkedTo?: string;
}

export interface FamilyDef {
  /** Sheet dashboard name. */
  name: string;
  /** Sheet dashboard ID, e.g. "CyQ-3R". */
  code: string;
  category: WidgetCategory;
  icon: string;
  summary: string;
}

/** The sheet's dashboards, in sheet order. Widgets reference these by `name`. */
export const FAMILIES: FamilyDef[] = [
  { code: 'CyQ-3R', name: '3 R Combined Dashboard', category: 'Executive', icon: 'shield', summary: 'Overall CyQ score, the bottom line, and Resistance, Resilience and Readiness by technology.' },
  { code: 'CyQ-ThreatX', name: 'Threat Exposure', category: 'Threat', icon: 'radar', summary: 'Where the estate is exposed, which technologies carry it, and the adversary path.' },
  { code: 'CyQ-UKC', name: 'Unified Kill Chain', category: 'Threat', icon: 'route', summary: 'Control coverage across the 18 kill-chain phases: In, Through and Out.' },
  { code: 'CyQ-IxL', name: 'Impact × Likelihood', category: 'Executive', icon: 'grid', summary: 'Open gaps placed by business impact and likelihood of exploitation.' },
  { code: 'CyQ-CDN', name: 'Cost of Doing Nothing', category: 'Executive', icon: 'trend-up', summary: 'How risk compounds if critical gaps stay open.' },
  { code: 'CyQ-Priority', name: 'Priority — Where to Focus', category: 'Remediation', icon: 'target', summary: 'Open gaps by risk and effort, in four action zones.' },
  { code: 'CyQ-LiveT', name: 'Live Threats — Threat Board', category: 'Threat', icon: 'radar', summary: 'Live exploits matched to our gaps.' },
  { code: 'CyQ-LiveT', name: 'Live Threats — Hit List', category: 'Threat', icon: 'target', summary: 'Which live threats to act on now, and the hit list behind them.' },
  { code: 'CyQ-Remed', name: 'Remediation Planner', category: 'Remediation', icon: 'coins', summary: 'Bill of work, materials, team capacity and timeline to cost the fix.' },
  { code: 'CyQ-Mobil', name: 'The Mobilisation Plan', category: 'Executive', icon: 'route', summary: 'What the existing team can fix now versus what needs budget.' },
  { code: 'CyQ-RiskRvR', name: 'Risk Removed vs Residual', category: 'Executive', icon: 'shield', summary: 'Risk removed, partly mitigated or still open, and the effort left.' },
  { code: 'CyQ-PTC', name: 'Per-technology Contribution', category: 'Posture', icon: 'layers', summary: 'How much each technology adds to the domain score.' },
  { code: 'CyQ-RE', name: 'Roadmap by Effort', category: 'Remediation', icon: 'calendar', summary: 'Man-days, gaps and cost for each priority zone.' },
  { code: 'CyQ-CTM', name: 'Control Type Mix', category: 'Posture', icon: 'settings', summary: 'Technology, process and policy controls.' },
  { code: 'CyQ-CCP', name: 'Config-category Posture', category: 'Posture', icon: 'wrench', summary: 'Pass rate by configuration category.' },
  { code: 'CyQ-FP', name: 'Feature Posture', category: 'Posture', icon: 'app', summary: 'Pass rate by feature area.' },
  { code: 'CyQ-TCC', name: 'Threat Category Coverage', category: 'Posture', icon: 'radar', summary: 'Coverage by active threat category.' },
  { code: 'CyQ-ES', name: 'Exposure Surface', category: 'Posture', icon: 'eye', summary: 'Surface exposure by boundary.' },
  { code: 'CyQ-EPTG', name: 'Enforce Policy Tag Coverage', category: 'Posture', icon: 'lock', summary: 'Coverage by policy enforcement rule.' },
  { code: 'CyQ-OG', name: 'Open Gaps', category: 'Remediation', icon: 'alert', summary: 'Every open gap by domain and technology, with effort and cost.' },
  { code: 'CyQ-ORC', name: 'Open Risk by Capability', category: 'Executive', icon: 'layers', summary: 'Open risk that is free to fix versus risk that needs budget.' },
  { code: 'CyQ-EGA', name: 'Executive Gap Analysis', category: 'Executive', icon: 'gauge', summary: 'Who must act: the team alone, with opex, or with capex.' },
  { code: 'CyQ-OGA', name: 'Operational Gap Analysis', category: 'Remediation', icon: 'layers', summary: 'Cost, priority, effort, skill level and config category for a scope.' },
  { code: 'CyQ-RR', name: 'Remediation Roadmap', category: 'Remediation', icon: 'wrench', summary: 'Prioritised fixes with GUI and CLI guidance.' },
  { code: 'CyQ-CTG', name: 'Classifier Tag Breakdown', category: 'Posture', icon: 'grid', summary: 'Fine-grained taxonomy of controls.' },
  { code: 'CyQ-DRTM', name: 'Defense Role Tag Mix', category: 'Posture', icon: 'shield', summary: 'Preventive, detective, recovery and telemetry controls.' },
  { code: 'CyQ-QTD', name: 'CyQ Quotient Tag Distribution', category: 'Posture', icon: 'radar', summary: 'How controls score across the security capability quotients.' },
  { code: 'CyQ-TacticTC', name: 'ATT&CK Tactic Tag Coverage', category: 'Threat', icon: 'target', summary: 'Coverage and open gaps per MITRE ATT&CK tactic.' },
  { code: 'CyQ-Skill', name: 'Skill / Persona Tag Distribution', category: 'Remediation', icon: 'users', summary: 'Open gaps by the skill tier needed to close them.' },
  { code: 'CyQ-CSM', name: 'CyQ Coverage & Score Matrix', category: 'Threat', icon: 'grid', summary: 'ATT&CK, D3FEND, mitigations and detection coverage.' },
  { code: 'CyQ-WWCD', name: 'What We Can Do', category: 'Executive', icon: 'wrench', summary: 'Fixes the existing team can make without new budget.' },
  { code: 'CyQ-Budget', name: 'What Needs Budget', category: 'Executive', icon: 'coins', summary: 'Risk that can only be cut with opex or capex.' },
];

export const CATEGORIES: WidgetCategory[] = ['Executive', 'Threat', 'Posture', 'Remediation'];
