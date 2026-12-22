import { ChangeDetectionStrategy, Component } from '@angular/core';
import { BudgetCardComponent, CriticalCardComponent, EffortCardComponent, OpenGapsCardComponent } from '../../dashboard/widgets/metric-widgets';
import { PostureRingsComponent } from '../../dashboard/widgets/posture-widgets';

/**
 * CyQ-OG-1-ORG: the D1 "Open gaps" organisation summary (same five cards as D1OpenGapsSummaryComponent),
 * Responsive formations snap to container width:
 * — wide: 1×3 on row 1, 1×2 on row 2
 * — medium: two-column grid (1×2 flow)
 * — narrow: single column (1×1)
 */
@Component({
  selector: 'cq-og-org-summary',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [OpenGapsCardComponent, CriticalCardComponent, EffortCardComponent, BudgetCardComponent, PostureRingsComponent],
  template: `
    <div class="grid">
      <cq-open-gaps-card />
      <cq-critical-card />
      <cq-effort-card />
      <cq-budget-card />
      <cq-posture-rings />
    </div>
  `,
  host: { class: 'cq-og-org-summary' },
  styles: [`
    :host {
      container: og-org / inline-size;
      display: flex;
      flex-direction: column;
      flex: 1 1 auto;
      width: 100%;
      height: 100%;
      min-height: 0;
    }
    .grid {
      flex: 1;
      width: 100%;
      min-height: 0;
      display: grid;
      gap: var(--cq-gap);
      align-items: stretch;
      /* Narrow default: 1×1 stack */
      grid-template-columns: minmax(0, 1fr);
      grid-auto-rows: minmax(11rem, auto);
    }
    .grid > * { min-width: 0; min-height: 11rem; height: auto; }

    /* Medium: two columns (1×2 flow, five cards wrap) */
    @container og-org (min-width: 520px) {
      .grid {
        grid-template-columns: repeat(2, minmax(0, 1fr));
        grid-auto-rows: minmax(11rem, auto);
      }
      .grid > * { grid-column: auto; grid-row: auto; height: auto; }
    }

    /* Wide: fixed 1×3 + 1×2 formation */
    @container og-org (min-width: 920px) {
      .grid {
        height: 100%;
        grid-template-columns: repeat(6, minmax(0, 1fr));
        grid-template-rows: minmax(0, 1fr) minmax(0, 1fr);
        grid-auto-rows: unset;
      }
      .grid > * { min-height: 0; height: 100%; }
      .grid > :nth-child(1), .grid > :nth-child(2), .grid > :nth-child(3) { grid-column: span 2; grid-row: 1; }
      .grid > :nth-child(4), .grid > :nth-child(5) { grid-column: span 3; grid-row: 2; }
    }
  `],
})
export class OgOrgSummaryComponent {}