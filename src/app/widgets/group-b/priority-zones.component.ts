import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { DashboardDataService, formatMoney } from '../../core/dashboard-data.service';
import { PriorityQuadrantsComponent } from '../../dashboard/widgets/posture-widgets';
import { PriorityFocusComponent } from '../../dashboard-2/widgets/b/priority-focus.component';
import { InsightComponent } from '../../ui/viz/viz';
import { PriorityLinks } from '../links/priority.links';

/**
 * CyQ-Priority-3-Zones "Priority zones". Follows "Overall, By engine, By work" (PriorityLinks.view):
 *  - Overall → the D1 priority quadrants with their insights (hints, share of gaps, a "start here" line);
 *  - By engine / By work → the D2 per-engine / per-work-type zone tables.
 */
@Component({
  selector: 'cq-gb-priority-zones',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [PriorityQuadrantsComponent, PriorityFocusComponent, InsightComponent],
  template: `
    @if (links.view() === 'overall') {
      <div class="ov">
        <cq-priority-quadrants [bare]="true" [insights]="true" />
        @if (lead(); as l) {
          <cq-insight eyebrow="Where to start" [tone]="l.tone">
            Start with <b>{{ l.label }}</b>: <b>{{ l.gaps }}</b> gaps ({{ l.pct }}% of open gaps, {{ l.critical }} critical)
            for <b>{{ l.manDays }}</b> man-days and {{ money(l.cost) }}.
          </cq-insight>
        }
      </div>
    } @else {
      <cq-b-priority-focus part="zones" />
    }
  `,
  styles: [`
    :host { display: block; min-width: 0; }
    .ov { display: flex; flex-direction: column; gap: var(--cq-s3); }
  `],
})
export class PriorityZonesComponent {
  protected readonly links = inject(PriorityLinks);
  private readonly data = inject(DashboardDataService);
  protected readonly money = formatMoney;
  /** Quick Wins first (D1 order); falls back to the next zone with gaps. */
  protected readonly lead = computed(() => [...this.data.quadrants()].sort((a, b) => a.order - b.order).find(q => q.gaps > 0) ?? null);
}
