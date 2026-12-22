import { ChangeDetectionStrategy, Component, computed, effect, inject, signal } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { toSignal } from '@angular/core/rxjs-interop';
import { CyqIconComponent } from '../ui/cyq-icon.component';
import { WidgetCardComponent } from '../widgets/widget-card.component';
import { WIDGETS, WIDGET_FAMILIES } from '../widgets/registry';
import { CATEGORIES, WidgetCategory, WidgetDef } from '../widgets/widget.model';
import { rowMinPx, snapCol } from './builder-layout';

/**
 * Widget dashboard: the old dashboard's flow (search, lens filter, pick a widget family, see it
 * full width) with every widget in its selected design. "Show all" stacks every family.
 */
@Component({
  selector: 'cq-dashboard-page',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CyqIconComponent, WidgetCardComponent],
  template: `
    <section class="hero">
      <div class="hero-top">
        <div>
          <h1>Widget dashboard</h1>
          <p class="lede">{{ total }} widgets in {{ familyCount }} groups · choose one to open it full width</p>
        </div>
      </div>
      <label class="search">
        <cq-icon name="search" [size]="14" />
        <input type="search" placeholder="Search widgets" [value]="query()" (input)="query.set($any($event.target).value)" aria-label="Search widgets" />
      </label>
      <div class="lenses" role="group" aria-label="Filter by lens">
        <button [class.is-on]="!lens()" (click)="setLens(null)">All</button>
        @for (c of categories; track c) {
          <button [class.is-on]="lens() === c" (click)="setLens(c)">{{ c }}</button>
        }
      </div>
    </section>

    <div class="strip-head">
      <p class="cq-label">{{ lens() ?? 'All' }} widgets</p>
      <button class="cq-btn" [class.is-on]="showAll()" (click)="toggleAll()">{{ showAll() ? 'Show one' : 'Show all ' + groups().length }}</button>
    </div>
    <div class="strip" role="tablist" aria-label="Widget groups">
      @for (g of groups(); track g.family.name) {
        <button role="tab" class="fam" [class.is-on]="!showAll() && g.family.name === current()?.family?.name"
          [attr.aria-selected]="!showAll() && g.family.name === current()?.family?.name" (click)="pick(g.family.name)">
          <strong>{{ g.family.name }}</strong>
          <small>{{ g.widgets.length }} {{ g.widgets.length === 1 ? 'widget' : 'widgets' }} · {{ g.family.category }}</small>
        </button>
      } @empty {
        <p class="empty">No widgets match.</p>
      }
    </div>

    @for (g of shown(); track g.family.name) {
      <section class="family" [attr.aria-label]="g.family.name">
        <header class="fam-head">
          <p class="cq-label">{{ g.family.code }} · {{ g.family.category }}</p>
          <h2>{{ g.family.name }}</h2>
          <p class="fam-sub">{{ g.family.summary }}</p>
        </header>
        <div class="grid">
          @for (w of g.widgets; track w.id) {
            <cq-widget-card [def]="w" [style.--span]="snapCol(w.size.w)" [hostMinHeight]="widgetMinH(w)" />
          }
        </div>
      </section>
    }
  `,
  styles: [`
    :host { display: block; }
    .hero {
      position: relative; isolation: isolate; overflow: hidden;
      padding: 24px 28px; border: 1px solid var(--cq-border); border-radius: var(--cq-r-card);
      background: var(--cq-surface); box-shadow: var(--cq-shadow); display: grid; gap: 16px;
    }
    .hero::before {
      content: ''; position: absolute; inset: 0; border-radius: inherit; pointer-events: none; z-index: -2;
      backdrop-filter: blur(var(--cq-blur-card, 18px)) saturate(140%);
      -webkit-backdrop-filter: blur(var(--cq-blur-card, 18px)) saturate(140%);
    }
    /* Portal illustration: the circuit brain, faded in from the right. */
    .hero::after {
      content: ''; position: absolute; z-index: -1; top: -30%; right: -4%; bottom: -30%; width: 52%; pointer-events: none;
      background: url('/assets/art/brain.jpg') center / contain no-repeat; mix-blend-mode: screen; opacity: .45;
      -webkit-mask-image: linear-gradient(90deg, transparent 0%, #000 45%);
      mask-image: linear-gradient(90deg, transparent 0%, #000 45%);
    }
    @media (max-width: 760px) { .hero::after { width: 90%; opacity: .2; } }
    .hero-top { display: flex; align-items: flex-start; gap: 12px; flex-wrap: wrap; }
    h1 { margin: 0; font: var(--cq-text-display); color: var(--cq-text); }
    .lede { margin: 4px 0 0; color: var(--cq-text-2); font: var(--cq-text-body); }
    .search {
      display: flex; align-items: center; gap: 8px; height: 38px; padding: 0 12px; max-width: 420px;
      border: 1px solid var(--cq-border); border-radius: var(--cq-r-chip); background: var(--cq-surface-2); color: var(--cq-text-3);
    }
    .search:focus-within { border-color: var(--cq-accent); }
    .search input { flex: 1; min-width: 0; border: 0; outline: 0; background: transparent; color: var(--cq-text); font: var(--cq-text-body); }
    .lenses { display: flex; gap: 6px; flex-wrap: wrap; }
    .lenses button, .cq-btn {
      height: 34px; padding: 0 16px; border-radius: var(--cq-r-pill); border: 1px solid var(--cq-border);
      background: transparent; color: var(--cq-text-2); font: var(--cq-text-data); letter-spacing: .08em; text-transform: uppercase; cursor: pointer;
    }
    .lenses button:hover, .cq-btn:hover { color: var(--cq-text); border-color: var(--cq-border-strong); }
    .lenses button.is-on, .cq-btn.is-on { color: var(--cq-accent-2); border-color: var(--cq-accent-2); background: var(--cq-surface-2); }
    button:focus-visible { outline: 2px solid var(--cq-accent); outline-offset: 2px; }

    .strip-head { display: flex; align-items: center; justify-content: space-between; margin: 22px 0 10px; }
    .strip { display: flex; gap: 10px; overflow-x: auto; padding-bottom: 6px; scroll-snap-type: x proximity; }
    .fam {
      flex: none; width: 230px; text-align: left; display: grid; gap: 4px; padding: 14px 16px; cursor: pointer;
      border: 1px solid var(--cq-border); border-radius: var(--cq-r-card); background: var(--cq-surface); box-shadow: var(--cq-shadow); color: var(--cq-text);
      scroll-snap-align: start;
    }
    .fam strong { font: var(--cq-text-title); }
    .fam small { font: var(--cq-text-small); color: var(--cq-text-3); }
    .fam:hover { border-color: var(--cq-border-strong); }
    .fam.is-on { border-color: var(--cq-accent); box-shadow: inset 0 0 0 1px var(--cq-accent); }
    .empty { color: var(--cq-text-3); padding: 12px 0; }

    .family { margin-top: 26px; }
    .fam-head { margin-bottom: 12px; }
    .fam-head h2 { margin: 4px 0 2px; font: var(--cq-text-h1); color: var(--cq-text); }
    .fam-sub { margin: 0; color: var(--cq-text-2); }
    .grid { display: grid; grid-template-columns: repeat(12, minmax(0, 1fr)); gap: var(--cq-gap); align-items: stretch; grid-auto-rows: 1fr; }
    .grid > cq-widget-card { grid-column: span var(--span, 12); display: flex; height: 100%; }
    @media (max-width: 1099px) { .grid > cq-widget-card { grid-column: span max(6, var(--span, 12)); } }
    @media (max-width: 760px) { .grid > cq-widget-card { grid-column: 1 / -1; } }
  `],
})
export class DashboardPageComponent {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly params = toSignal(this.route.queryParamMap);

  protected readonly categories = CATEGORIES;
  protected readonly total = WIDGETS.length;
  protected readonly familyCount = WIDGET_FAMILIES.length;
  protected readonly query = signal('');

  protected readonly lens = computed(() => (this.params()?.get('lens') as WidgetCategory | null) ?? null);
  protected readonly showAll = computed(() => this.params()?.get('all') === '1');

  protected readonly groups = computed(() => {
    const q = this.query().trim().toLowerCase();
    const lens = this.lens();
    return WIDGET_FAMILIES
      .filter(g => !lens || g.family.category === lens)
      .map(g => ({
        family: g.family,
        widgets: !q || g.family.name.toLowerCase().includes(q) ? g.widgets
          : g.widgets.filter(w => `${w.name} ${w.code ?? ''} ${w.summary}`.toLowerCase().includes(q)),
      }))
      .filter(g => g.widgets.length);
  });

  protected readonly current = computed(() => {
    const name = this.params()?.get('family');
    const list = this.groups();
    return list.find(g => g.family.name === name) ?? list[0];
  });

  protected readonly shown = computed(() => {
    if (this.showAll()) return this.groups();
    const c = this.current();
    return c ? [c] : [];
  });

  constructor() {
    effect(() => { document.title = `${this.showAll() ? 'All widgets' : this.current()?.family?.name ?? 'Widgets'} · CyQ`; });
  }

  protected setLens(c: WidgetCategory | null): void {
    this.router.navigate([], { queryParams: { lens: c, family: null }, queryParamsHandling: 'merge' });
  }

  protected pick(name: string): void {
    this.router.navigate([], { queryParams: { family: name, all: null }, queryParamsHandling: 'merge' });
  }

  protected toggleAll(): void {
    this.router.navigate([], { queryParams: { all: this.showAll() ? null : '1' }, queryParamsHandling: 'merge' });
  }

  protected readonly snapCol = snapCol;
  protected readonly widgetMinH = (w: WidgetDef) => rowMinPx(w.size.h);
}
