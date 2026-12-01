import { ChangeDetectionStrategy, Component, Input, OnInit, inject } from '@angular/core';
import { DashboardDataService } from '../core/dashboard-data.service';
import { BudgetCardComponent, CriticalCardComponent, EffortCardComponent, OpenGapsCardComponent } from '../dashboard/widgets/metric-widgets';
import { PostureRingsComponent, PriorityQuadrantsComponent } from '../dashboard/widgets/posture-widgets';

/** Option D1 "Open gaps" summary: the four D1 cards shown together on slide 52. */
@Component({
  selector: 'cq-cmp-d1-open-gaps-summary',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [OpenGapsCardComponent, CriticalCardComponent, EffortCardComponent, BudgetCardComponent, PostureRingsComponent],
  template: `
    <div class="grid">
      <cq-open-gaps-card class="tall" />
      <cq-critical-card />
      <cq-effort-card />
      <cq-budget-card />
      <cq-posture-rings />
    </div>
  `,
  styles: [`
    :host { display: block; }
    .grid { display: grid; gap: var(--cq-gap); grid-template-columns: minmax(0, 1fr) minmax(0, 1fr) minmax(0, 1fr); }
    .grid > * { min-width: 0; }
    .tall { grid-row: span 2; }
    @container cmp (max-width: 720px) {
      .grid { grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); }
      .tall { grid-row: auto; grid-column: 1 / -1; }
    }
    @container cmp (max-width: 440px) {
      .grid { grid-template-columns: minmax(0, 1fr); }
    }
  `],
})
export class D1OpenGapsSummaryComponent {}

/**
 * Option D1 "Where to focus" in one fixed domain scope.
 * It gets its own DashboardDataService instance, so the scope stays inside this widget.
 */
@Component({
  selector: 'cq-cmp-d1-scoped-quadrants',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [PriorityQuadrantsComponent],
  providers: [DashboardDataService],
  template: `<cq-priority-quadrants />`,
  styles: [`:host { display: block; }`],
})
export class D1ScopedQuadrantsComponent implements OnInit {
  @Input() scope = '';
  private readonly data = inject(DashboardDataService);

  ngOnInit(): void { this.data.setScope(this.scope); }
}
