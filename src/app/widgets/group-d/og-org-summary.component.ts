import { ChangeDetectionStrategy, Component } from '@angular/core';
import { BudgetCardComponent, CriticalCardComponent, EffortCardComponent, OpenGapsCardComponent } from '../../dashboard/widgets/metric-widgets';
import { PostureRingsComponent } from '../../dashboard/widgets/posture-widgets';

/**
 * CyQ-OG-1-ORG: the D1 "Open gaps" organisation summary (same five cards as D1OpenGapsSummaryComponent),
 * laid out in one row on a wide card so it fits a short builder slot; wraps to 3 / 2 / 1 columns as the card narrows.
 */
@Component({
  selector: 'cq-og-org-summary',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [OpenGapsCardComponent, CriticalCardComponent, EffortCardComponent, BudgetCardComponent, PostureRingsComponent],
  template: `
    <div class="grid">
      <cq-open-gaps-card class="lead" />
      <cq-critical-card />
      <cq-effort-card />
      <cq-budget-card />
      <cq-posture-rings />
    </div>
  `,
  styles: [`
    :host { display: block; }
    .grid { display: grid; gap: var(--cq-gap); grid-template-columns: minmax(0, 1fr); }
    .grid > * { min-width: 0; }
    @container w2 (min-width: 440px) { .grid { grid-template-columns: repeat(2, minmax(0, 1fr)); } .lead { grid-column: 1 / -1; } }
    @container w2 (min-width: 720px) { .grid { grid-template-columns: repeat(3, minmax(0, 1fr)); } .lead { grid-column: auto; grid-row: span 2; } }
    @container w2 (min-width: 1000px) { .grid { grid-template-columns: 1.1fr repeat(4, minmax(0, 1fr)); } .lead { grid-row: auto; } }
  `],
})
export class OgOrgSummaryComponent {}
