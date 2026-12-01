import { ChangeDetectionStrategy, Component, computed, signal } from '@angular/core';
import { CyqIconComponent } from '../ui/cyq-icon.component';
import { W2FrameComponent } from './widget-frame.component';
import { DASH2_SECTIONS, Dash2Section, Dash2Widget } from './dash2.model';
import { GROUP_A_WIDGETS } from './widgets/group-a';
import { GROUP_B_WIDGETS } from './widgets/group-b';
import { GROUP_C_WIDGETS } from './widgets/group-c';
import { GROUP_D_WIDGETS } from './widgets/group-d';
import { GROUP_E_WIDGETS } from './widgets/group-e';
import { GROUP_F_WIDGETS } from './widgets/group-f';

/**
 * Dashboard 2 — the client's original widgets, same content, data and controls,
 * rebuilt in the modern design system (DESIGN.md). Grouped into sections with a jump bar.
 */
@Component({
  selector: 'cq-dashboard-2-page',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CyqIconComponent, W2FrameComponent],
  template: `
    <section class="intro cq-enter">
      <div>
        <p class="eyebrow cq-label">Dashboard 2 · Detailed analysis</p>
        <h1>Every view of your security posture, in one place.</h1>
        <p class="lede">{{ all.length }} views across {{ sections().length }} areas, from executive posture to remediation detail. Filter by area, or expand any view to work with it full screen.</p>
      </div>
    </section>

    <nav class="jump cq-enter" style="--i: 1" aria-label="Sections">
      <button class="chip cq-anim-host" [class.is-active]="filter() === 'all'" (click)="filter.set('all')">All sections <span>{{ all.length }}</span></button>
      @for (s of sections(); track s.key) {
        <button class="chip cq-anim-host" [class.is-active]="filter() === s.key" (click)="filter.set(s.key)">{{ s.title }} <span>{{ s.widgets.length }}</span></button>
      }
    </nav>

    @for (s of visible(); track s.key; let si = $index) {
      <section class="section" [attr.id]="'d2-' + s.key">
        <header class="section-head cq-enter" [style.--i]="si + 2">
          <h2>{{ s.title }}</h2>
          <p>{{ s.hint }}</p>
        </header>
        <div class="grid">
          @for (w of s.widgets; track w.id; let wi = $index) {
            <cq-w2-frame [class]="'size-' + w.size" [style.--i]="si + wi + 3"
              [title]="w.title" [subtitle]="w.subtitle" [icon]="w.icon" [lens]="w.lens" [component]="w.component" [inputs]="w.inputs" />
          }
        </div>
      </section>
    } @empty {
      <div class="empty cq-card">
        <cq-icon name="layers" [size]="28" [loop]="true" />
        <p>Loading views…</p>
      </div>
    }
  `,
  styles: [`
    :host { display: block; max-width: 1560px; margin: 0 auto; }
    .intro { margin: var(--cq-s2) 0 var(--cq-s5); }
    .eyebrow { color: var(--cq-accent); }
    h1 { font: var(--cq-text-display); letter-spacing: -.02em; margin-top: 8px; }
    .lede { font: var(--cq-text-body); color: var(--cq-text-2); margin-top: 8px; max-width: 70ch; }
    .jump { position: sticky; top: calc(var(--cq-topbar-h) + 8px); z-index: 10; display: flex; gap: 8px; overflow-x: auto; padding: 6px; margin: 0 -6px var(--cq-s5); scrollbar-width: none;
            border-radius: 999px; background: color-mix(in srgb, var(--cq-bg) 60%, transparent); backdrop-filter: blur(14px); -webkit-backdrop-filter: blur(14px); }
    .jump::-webkit-scrollbar { display: none; }
    .chip { flex: none; display: inline-flex; align-items: center; gap: 8px; height: 34px; padding: 0 14px; border-radius: 999px; border: 1px solid var(--cq-border); background: var(--cq-surface); color: var(--cq-text-2); font: 600 12px/1 var(--cq-font-sans); cursor: pointer; transition: all var(--cq-d-base) var(--cq-ease); }
    .chip span { font: var(--cq-text-data); color: var(--cq-text-3); }
    .chip:hover { color: var(--cq-text); border-color: var(--cq-border-strong); }
    .chip.is-active { background: var(--cq-text); color: var(--cq-bg); border-color: transparent; }
    .chip.is-active span { color: var(--cq-bg); opacity: .7; }
    .chip:focus-visible { outline: 2px solid var(--cq-accent); outline-offset: 2px; }
    .section { margin-bottom: var(--cq-s10); scroll-margin-top: 140px; }
    .section-head { display: flex; align-items: baseline; gap: 12px; flex-wrap: wrap; margin-bottom: var(--cq-s4); }
    .section-head h2 { font: var(--cq-text-h1); }
    .section-head p { font: var(--cq-text-small); color: var(--cq-text-3); }
    .grid { display: grid; grid-template-columns: repeat(12, minmax(0, 1fr)); gap: var(--cq-gap); align-items: stretch; }
    .size-sm { grid-column: span 3; } .size-md { grid-column: span 4; } .size-lg { grid-column: span 6; }
    .size-xl { grid-column: span 8; } .size-full { grid-column: 1 / -1; }
    @media (max-width: 1279px) {
      .size-sm, .size-md { grid-column: span 6; } .size-lg, .size-xl, .size-full { grid-column: 1 / -1; }
    }
    @media (max-width: 767px) {
      .grid { grid-template-columns: minmax(0, 1fr); }
      .grid > * { grid-column: 1 / -1 !important; }
    }
    .empty { display: grid; place-items: center; gap: 12px; padding: 60px; color: var(--cq-text-2); text-align: center; }
  `],
})
export class Dashboard2PageComponent {
  protected readonly all: Dash2Widget[] = [
    ...GROUP_A_WIDGETS, ...GROUP_B_WIDGETS, ...GROUP_C_WIDGETS,
    ...GROUP_D_WIDGETS, ...GROUP_E_WIDGETS, ...GROUP_F_WIDGETS,
  ];
  protected readonly filter = signal<Dash2Section | 'all'>('all');
  protected readonly sections = computed(() => DASH2_SECTIONS
    .map(s => ({ ...s, widgets: this.all.filter(w => w.section === s.key) }))
    .filter(s => s.widgets.length));
  protected readonly visible = computed(() => this.filter() === 'all' ? this.sections() : this.sections().filter(s => s.key === this.filter()));
}
