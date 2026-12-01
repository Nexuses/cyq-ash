import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { toSignal } from '@angular/core/rxjs-interop';
import { WidgetCardComponent } from '../widgets/widget-card.component';
import { WIDGET_BY_ID } from '../widgets/registry';

/**
 * One widget on its own (/widget/:id?w=<px>&h=<px>): for checking a widget at a given size.
 * With h set, the card is shown as on the builder canvas (fixed height, scrolling body).
 */
@Component({
  selector: 'cq-widget-preview-page',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [WidgetCardComponent, RouterLink],
  template: `
    @if (def(); as d) {
      <div class="frame" [style.width]="width()" [style.height]="height()">
        <cq-widget-card [def]="d" [fill]="!!height()" />
      </div>
    } @else {
      <p class="miss">No widget with this id. <a routerLink="/widgets">Back to the dashboard</a></p>
    }
  `,
  styles: [`
    :host { display: block; }
    .frame { max-width: 100%; }
    .miss { color: var(--cq-text-2); }
    .miss a { color: var(--cq-accent-2); }
  `],
})
export class WidgetPreviewPageComponent {
  private readonly route = inject(ActivatedRoute);
  private readonly params = toSignal(this.route.paramMap);
  private readonly query = toSignal(this.route.queryParamMap);
  protected readonly def = computed(() => WIDGET_BY_ID.get(this.params()?.get('id') ?? ''));
  protected readonly width = computed(() => { const w = this.query()?.get('w'); return w ? `${w}px` : null; });
  protected readonly height = computed(() => { const h = this.query()?.get('h'); return h ? `${h}px` : null; });
}
