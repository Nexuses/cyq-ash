import { ChangeDetectionStrategy, Component } from '@angular/core';
import { CyqIconComponent } from '../ui/cyq-icon.component';
import { W2FrameComponent } from '../dashboard-2/widget-frame.component';
import { Dash3Widget } from './dash3.model';
import { D3_GROUP_1 } from './widgets/group-1';
import { D3_GROUP_2 } from './widgets/group-2';
import { D3_GROUP_3 } from './widgets/group-3';
import { D3_GROUP_4 } from './widgets/group-4';

/** Dashboard 3 — curated client widgets, visual-first. Asymmetric bento grid. */
@Component({
  selector: 'cq-dashboard-3-page',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CyqIconComponent, W2FrameComponent],
  template: `
    <section class="intro cq-enter">
      <p class="eyebrow cq-label"><cq-icon name="sparkle" [size]="13" [loop]="true" /> Dashboard 3 · Visual insights</p>
      <h1>Your security posture at a glance.</h1>
      <p class="lede">{{ widgets.length }} core views of your CyQ assessment. Hover any visual for exact values, click to drill in, or expand to full screen.</p>
    </section>

    <div class="bento">
      @for (w of widgets; track w.id; let i = $index) {
        <cq-w2-frame [class]="'c' + w.cols + (w.rows === 2 ? ' r2' : '')" [style.--i]="i + 1"
          [title]="w.title" [subtitle]="w.subtitle" [icon]="w.icon" [lens]="w.lens" [component]="w.component" [inputs]="w.inputs" />
      } @empty {
        <div class="empty cq-card"><cq-icon name="layers" [size]="28" [loop]="true" /><p>Loading views…</p></div>
      }
    </div>
  `,
  styles: [`
    :host { display: block; max-width: 1560px; margin: 0 auto; }
    .intro { margin: var(--cq-s2) 0 var(--cq-s6); max-width: 760px; }
    .eyebrow { display: inline-flex; align-items: center; gap: 6px; color: var(--cq-accent); }
    h1 { font: var(--cq-text-display); letter-spacing: -.02em; margin-top: 10px; text-wrap: balance; }
    .lede { font: var(--cq-text-body); color: var(--cq-text-2); margin-top: 8px; max-width: 62ch; text-wrap: pretty; }
    .bento { display: grid; grid-template-columns: repeat(12, minmax(0, 1fr)); gap: var(--cq-gap); grid-auto-flow: row dense; align-items: stretch; }
    .c4 { grid-column: span 4; } .c5 { grid-column: span 5; } .c6 { grid-column: span 6; }
    .c7 { grid-column: span 7; } .c8 { grid-column: span 8; } .c12 { grid-column: 1 / -1; }
    .r2 { grid-row: span 2; }
    @media (max-width: 1279px) {
      .c4, .c5, .c6 { grid-column: span 6; } .c7, .c8, .c12 { grid-column: 1 / -1; }
      .r2 { grid-row: auto; }
    }
    @media (max-width: 767px) {
      .bento { grid-template-columns: minmax(0, 1fr); }
      .bento > * { grid-column: 1 / -1 !important; }
    }
    .empty { grid-column: 1 / -1; display: grid; place-items: center; gap: 12px; padding: 60px; color: var(--cq-text-2); }
  `],
})
export class Dashboard3PageComponent {
  protected readonly widgets: Dash3Widget[] = [...D3_GROUP_1, ...D3_GROUP_2, ...D3_GROUP_3, ...D3_GROUP_4].sort((a, b) => a.order - b.order);
}
