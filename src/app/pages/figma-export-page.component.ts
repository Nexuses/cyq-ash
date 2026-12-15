import { ChangeDetectionStrategy, Component } from '@angular/core';
import { WidgetCardComponent } from '../widgets/widget-card.component';
import { WIDGET_FAMILIES } from '../widgets/registry';

/**
 * Design handoff board (/figma): every widget in its own fixed-width frame, grouped by family,
 * with no shell, glow or motion. Made for importing into Figma (html.to.design) as tidy frames.
 * Frame width = grid columns × 100px (a full-width widget is 1200px).
 */
@Component({
  selector: 'cq-figma-export-page',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [WidgetCardComponent],
  template: `
    <main class="board">
      <header class="head">
        <h1>CyQ widgets</h1>
        <p>{{ total }} widgets in {{ families.length }} dashboards · dark theme</p>
      </header>
      @for (g of families; track g.family.name) {
        <section class="family">
          <h2><span class="code">{{ g.family.code }}</span> {{ g.family.name }}</h2>
          <p class="sum">{{ g.family.summary }}</p>
          <div class="frames">
            @for (w of g.widgets; track w.id) {
              <figure class="frame" [style.width.px]="w.size.w * 100" [attr.data-widget]="w.id">
                <figcaption>
                  @if (w.code) { <span class="code">{{ w.code }}</span> }
                  {{ w.name }}
                </figcaption>
                <cq-widget-card [def]="w" />
              </figure>
            }
          </div>
        </section>
      }
    </main>
  `,
  styles: [`
    :host { display: block; background: var(--cq-bg); color: var(--cq-text); min-height: 100vh; }
    /* Freeze motion so every widget is captured in its final state. */
    :host ::ng-deep *, :host ::ng-deep *::before, :host ::ng-deep *::after {
      animation-duration: 0s !important; animation-delay: 0s !important;
      transition: none !important;
    }
    .board { width: 1200px; padding: 48px; box-sizing: content-box; }
    .head h1 { margin: 0 0 4px; font: var(--cq-type-h1, 600 28px/1.2 var(--cq-font-sans)); }
    .head p, .sum { margin: 0; color: var(--cq-text-2); }
    .family { margin-top: 56px; }
    .family h2 { margin: 0 0 4px; font: var(--cq-type-h2, 600 20px/1.3 var(--cq-font-sans)); }
    .sum { margin-bottom: 20px; }
    .code { color: var(--cq-accent-2); font-family: var(--cq-font-mono); font-size: 0.85em; margin-right: 6px; }
    .frames { display: flex; flex-wrap: wrap; gap: 32px 0; align-items: flex-start; }
    .frame { margin: 0; box-sizing: border-box; padding-right: 16px; display: flex; flex-direction: column; gap: 8px; }
    figcaption { color: var(--cq-text-2); font-size: 13px; }
  `],
})
export class FigmaExportPageComponent {
  protected readonly families = WIDGET_FAMILIES;
  protected readonly total = WIDGET_FAMILIES.reduce((n, g) => n + g.widgets.length, 0);
}
