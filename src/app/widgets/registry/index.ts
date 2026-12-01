import { FAMILIES, WidgetDef } from '../widget.model';
import { GROUP_A } from './group-a';
import { GROUP_B } from './group-b';
import { GROUP_C } from './group-c';
import { GROUP_D } from './group-d';

/**
 * Every placeable widget. Split into four files so families can be built in parallel:
 *   A: 3 R Combined Dashboard, Threat Exposure, Unified Kill Chain, Impact × Likelihood
 *   B: Cost of Doing Nothing, Priority — Where to Focus, Live Threats (Threat Board + Hit List)
 *   C: Remediation Planner, Mobilisation Plan, Risk Removed vs Residual, Per-technology Contribution,
 *      Roadmap by Effort, Control Type Mix, the five tag-coverage widgets, Open Risk by Capability,
 *      What We Can Do, What Needs Budget
 *   D: Open Gaps, Executive / Operational Gap Analysis, Remediation Roadmap, Classifier Tag Breakdown,
 *      Defense Role Tag Mix, CyQ Quotient Tag Distribution, ATT&CK Tactic Tag Coverage,
 *      Skill / Persona Tag Distribution, CyQ Coverage & Score Matrix
 */
const ALL_WIDGETS: WidgetDef[] = [...GROUP_A, ...GROUP_B, ...GROUP_C, ...GROUP_D];

const familyOrder = new Map(FAMILIES.map((f, i) => [f.name, i]));

/** All widgets, in sheet order (family order, then the order each group lists them). */
export const WIDGETS: WidgetDef[] = ALL_WIDGETS
  .map((w, i) => ({ w, i }))
  .sort((a, b) => (familyOrder.get(a.w.family) ?? 99) - (familyOrder.get(b.w.family) ?? 99) || a.i - b.i)
  .map(x => x.w);

export const WIDGET_BY_ID = new Map(WIDGETS.map(w => [w.id, w]));

/** Families that have at least one widget, with their widgets, in sheet order. */
export const WIDGET_FAMILIES = FAMILIES
  .map(f => ({ family: f, widgets: WIDGETS.filter(w => w.family === f.name) }))
  .filter(g => g.widgets.length);
