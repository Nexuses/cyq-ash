import { ChangeDetectionStrategy, Component, computed, effect, inject } from '@angular/core';
import { DashboardDataService } from '../../core/dashboard-data.service';
import { PriorityQuadrantsComponent } from '../../dashboard/widgets/posture-widgets';
import { OpenGapsLinks } from '../links/open-gaps.links';

/**
 * CyQ-OG-3-QBL: the D1 "where to focus" quadrants in the scope picked in "Domains and technology"
 * (CyQ-OG-2-DT). Enterprise-wide until a scope is picked. The scope is domain-level, so a technology pick
 * scopes to its domain. This widget gets its own DashboardDataService instance, so its scope never leaks
 * into other widgets on the page.
 */
@Component({
  selector: 'cq-og-scoped-quadrants',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [PriorityQuadrantsComponent],
  providers: [DashboardDataService],
  template: `
    <p class="scope"><span class="k">Scope</span> <strong>{{ label() }}</strong>@if (techNote(); as t) { <span class="t">(whole domain, includes {{ t }})</span> }</p>
    <cq-priority-quadrants />
  `,
  styles: [`
    :host { display: flex; flex-direction: column; gap: var(--cq-s3); min-width: 0; }
    .scope { margin: 0; font: var(--cq-text-small); color: var(--cq-text-2); display: flex; flex-wrap: wrap; gap: 6px; align-items: baseline; }
    .scope .k { font: var(--cq-text-label); letter-spacing: .08em; text-transform: uppercase; color: var(--cq-text-3); }
    .scope strong { color: var(--cq-accent); font-weight: 700; }
    .scope .t { color: var(--cq-text-3); }
    /* The card already carries the title: flatten the inner card and drop its heading. */
    :host ::ng-deep cq-priority-quadrants .cq-card { padding: 0; background: transparent; border: 0; box-shadow: none; overflow: visible; }
    :host ::ng-deep cq-priority-quadrants .cq-card::before, :host ::ng-deep cq-priority-quadrants .cq-card::after { display: none; }
    :host ::ng-deep cq-priority-quadrants .cq-card-head { display: none; }
    :host ::ng-deep cq-priority-quadrants .quad { border-radius: var(--cq-r-inner); }
  `],
})
export class OgScopedQuadrantsComponent {
  private readonly data = inject(DashboardDataService);
  private readonly links = inject(OpenGapsLinks);

  private readonly domain = computed(() => (this.links.picked() ? this.links.domain() : ''));
  protected readonly label = computed(() => this.domain() || 'All domains');
  /** When a technology is picked, say the quadrants cover its whole domain. */
  protected readonly techNote = computed(() => (this.domain() && this.links.tech() ? (this.links.techLabel() || this.links.tech()) : ''));

  constructor() {
    effect(() => this.data.setScope(this.domain()));
  }
}
