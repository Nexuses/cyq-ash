import { ChangeDetectionStrategy, Component, ElementRef, Input, OnInit, computed, inject, signal } from '@angular/core';
import { CyqIconComponent } from '../../../ui/cyq-icon.component';
import { endpoint } from '../../dash2.model';
import { E_BASE_STYLES, E_TIP_STYLES, E_TIP_TEMPLATE, EScope, EScopePickerComponent, ETipCtl, passTone } from './e-shared';

interface DomainBreakdownItem { domain: string; domain_label: string; total: number; passed: number; value: number; color: string }
interface TechBreakdownItem { tech: string; tech_label: string; total: number; passed: number; value: number; color: string }
interface PostureRow {
  label: string; value: number; passed: number; total: number; color: string;
  technologies?: TechBreakdownItem[];
  domains?: DomainBreakdownItem[];
}
interface BreakdownCard { key: string; label: string; passed: number; total: number; value: number }

/**
 * Shared body for the five legacy "pass rate by tag" widgets
 * (config-category posture, feature posture, threat category coverage, exposure surface, enforce policy coverage).
 * Same logic as each legacy component: Technology/Domain contribution toggle, scope picker,
 * rows sorted by #technologies then total, click the chevron to expand a row's contribution breakdown.
 */
@Component({
  selector: 'e-posture-list',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CyqIconComponent, EScopePickerComponent],
  template: `
    <div class="root" (pointerleave)="tips.hide()">
      <div class="toolbar">
        @if (!fixed) {
        <div class="cq-seg" role="group" aria-label="Contribution view">
          <button type="button" class="cq-anim-host" [class.is-active]="view() === 'technology'" [attr.aria-pressed]="view() === 'technology'" (click)="view.set('technology')">
            <cq-icon name="monitor" [size]="14" /><span>Technology</span>
          </button>
          <button type="button" class="cq-anim-host" [class.is-active]="view() === 'domain'" [attr.aria-pressed]="view() === 'domain'" (click)="view.set('domain')">
            <cq-icon name="network" [size]="14" /><span>Domain</span>
          </button>
        </div>
        }
        <span class="sp"></span>
        <e-scope-picker [domain]="selectedDomain()" [tech]="selectedTech()" (scopeChanged)="onScopeChanged($event)" />
      </div>

      <div class="summary">
        <span class="cq-label"><b class="num">{{ rows().length }}</b> {{ noun }}</span>
        <span class="legend">
          <span><i class="cq-dot" style="background: var(--cq-good)"></i>100%</span>
          <span><i class="cq-dot" style="background: var(--cq-accent)"></i>Partial</span>
          <span><i class="cq-dot" style="background: var(--cq-critical)"></i>0%</span>
        </span>
      </div>

      <div class="list">
        @for (row of visibleRows(); track row.label; let i = $index) {
          <div class="group" [class.open]="isExpanded(row.label)" [style.--i]="i">
            <div class="row">
              <button type="button" class="info cq-anim-host" (click)="toggle(row.label)" [attr.aria-expanded]="isExpanded(row.label)"
                      [title]="isExpanded(row.label) ? 'Collapse contribution' : 'Expand ' + view() + '-wise contribution'">
                <span class="chev"><cq-icon name="chevron-right" [size]="13" /></span>
                <span class="txt">
                  <span class="label" [title]="row.label">{{ row.label }}</span>
                  <span class="meta num">{{ row.passed }}/{{ row.total }} controls · {{ countLabel(row) }}</span>
                </span>
              </button>
              <div class="track" (pointermove)="tip($event, row.label, row.value + '% · ' + row.passed + '/' + row.total + ' controls passed')">
                <div class="fill" [style.width.%]="row.value" [style.background]="tone(row.value)">
                  @if (row.value >= 12) { <span class="in num">{{ row.value }}%</span> }
                </div>
                @if (row.value < 12) { <span class="out num" [style.left.%]="row.value" [style.color]="tone(row.value)">{{ row.value }}%</span> }
              </div>
            </div>

            @if (isExpanded(row.label) && (!hideEmptyDrawer || breakdown(row).length > 0)) {
              <div class="drawer">
                <div class="d-head">
                  <span class="cq-label">{{ view() === 'technology' ? 'Technology contribution' : 'Domain contribution' }}</span>
                  <span class="d-title">{{ row.label }}</span>
                  <span class="sp"></span>
                  <span class="cq-chip num">{{ breakdown(row).length }} {{ view() === 'technology' ? 'Technologies' : 'Domains' }}</span>
                </div>
                <div class="cards">
                  @for (c of breakdown(row); track c.key; let j = $index) {
                    <div class="card" [style.--j]="j" (pointermove)="tip($event, c.label, c.value + '% · ' + c.passed + '/' + c.total + ' controls')">
                      <div class="c-head">
                        <span class="c-name" [title]="c.label">{{ c.label }}</span>
                        <span class="c-val num" [style.color]="tone(c.value)">{{ c.value }}%</span>
                      </div>
                      <div class="mini"><span [style.width.%]="c.value" [style.background]="tone(c.value)"></span></div>
                      <span class="c-meta num">{{ c.passed }}/{{ c.total }} controls</span>
                    </div>
                  } @empty {
                    <p class="empty">No {{ view() }} breakdown for this row.</p>
                  }
                </div>
              </div>
            }
          </div>
        } @empty {
          <p class="empty">{{ emptyText }}</p>
        }
      </div>
      @if (rows().length > PAGE) {
        <div class="more">
          <span class="cq-label">Showing <b class="num">{{ visibleRows().length }}</b> of <b class="num">{{ rows().length }}</b></span>
          @if (visibleRows().length < rows().length) {
            <button type="button" class="cq-btn" (click)="shown.set(shown() + PAGE)">Show {{ nextCount() }} more</button>
          }
          @if (shown() > PAGE) {
            <button type="button" class="cq-btn" (click)="shown.set(PAGE)">Show fewer</button>
          }
        </div>
      }
      ${E_TIP_TEMPLATE}
    </div>
  `,
  styles: [E_BASE_STYLES + E_TIP_STYLES + `
    .toolbar { display: flex; align-items: center; gap: var(--cq-s2); flex-wrap: wrap; }
    .sp { flex: 1; }
    .cq-seg button { display: inline-flex; align-items: center; gap: 6px; height: 26px; }
    .cq-seg button:focus-visible { outline: 2px solid var(--cq-accent); outline-offset: 1px; }
    .summary { display: flex; align-items: center; justify-content: space-between; gap: var(--cq-s2); flex-wrap: wrap; }
    .summary b { color: var(--cq-text); }
    .legend { display: inline-flex; gap: var(--cq-s3); font: var(--cq-text-data); color: var(--cq-text-3); }
    .legend span { display: inline-flex; align-items: center; gap: 5px; }

    .list { display: flex; flex-direction: column; gap: 2px; min-height: 0; margin: 0 -4px; padding: 0 4px; }
    /* Long lists page in steps instead of an inner scroller (an inner scroller traps the page's wheel). */
    .more { display: flex; align-items: center; gap: var(--cq-s2); flex-wrap: wrap; padding-top: var(--cq-s2); border-top: 1px solid var(--cq-border); }
    .more .cq-label { margin-right: auto; }
    .more b { color: var(--cq-text); }
    .group { border-radius: var(--cq-r-inner); border: 1px solid transparent; transition: background-color var(--cq-d-fast) var(--cq-ease), border-color var(--cq-d-base) var(--cq-ease);
             animation: cq-rise 450ms var(--cq-ease) both; animation-delay: calc(min(var(--i), 12) * 35ms); }
    .group:hover { background: var(--cq-surface-2); }
    .group.open { background: var(--cq-surface-2); border-color: var(--cq-border); }
    .row { display: grid; grid-template-columns: 1fr; gap: 6px; padding: 8px 8px; align-items: center; }
    .info { display: flex; align-items: center; gap: 8px; min-width: 0; padding: 0; border: 0; background: transparent; color: inherit; text-align: left; cursor: pointer; border-radius: var(--cq-r-chip); }
    .chev {
      flex: none; display: inline-grid; place-items: center; width: 24px; height: 24px; border-radius: var(--cq-r-chip);
      background: var(--cq-surface-3); color: var(--cq-text-2);
      transition: transform var(--cq-d-base) var(--cq-ease), background-color var(--cq-d-fast) var(--cq-ease), color var(--cq-d-fast) var(--cq-ease);
    }
    .info:hover .chev { color: var(--cq-text); background: var(--cq-border-strong); }
    .open .chev { transform: rotate(90deg); background: var(--cq-accent-soft); color: var(--cq-accent); }
    .txt { display: flex; flex-direction: column; gap: 1px; min-width: 0; }
    .label { font: var(--cq-text-small); font-weight: 600; color: var(--cq-text); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
    .meta { font: var(--cq-text-data); color: var(--cq-text-3); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }

    .track { position: relative; height: 20px; border-radius: var(--cq-r-chip); background: var(--cq-surface-3); }
    .fill { height: 100%; border-radius: var(--cq-r-chip); display: flex; align-items: center; justify-content: flex-end; min-width: 3px;
            transform-origin: left; animation: grow 900ms var(--cq-ease) both; animation-delay: calc(min(var(--i), 12) * 35ms + 100ms); }
    @keyframes grow { from { transform: scaleX(0); } }
    .in { font: var(--cq-text-data); font-weight: 700; color: var(--cq-text-inverse); padding: 0 7px; }
    .out { position: absolute; top: 50%; transform: translateY(-50%); margin-left: 6px; font: var(--cq-text-data); font-weight: 700; }

    .drawer { padding: 0 8px 10px; animation: drawer-in var(--cq-d-slow) var(--cq-ease) both; }
    @keyframes drawer-in { from { opacity: 0; transform: translateY(-4px); } }
    .d-head { display: flex; align-items: center; gap: var(--cq-s2); flex-wrap: wrap; padding: 8px 0; border-top: 1px dashed var(--cq-border-strong); }
    .d-title { font: var(--cq-text-small); font-weight: 700; color: var(--cq-text); }
    .cards { display: grid; grid-template-columns: repeat(auto-fill, minmax(130px, 1fr)); gap: var(--cq-s2); }
    .card {
      display: flex; flex-direction: column; gap: 6px; padding: 10px; border-radius: var(--cq-r-chip);
      background: var(--cq-surface-solid); border: 1px solid var(--cq-border);
      animation: cq-rise 350ms var(--cq-ease) both; animation-delay: calc(min(var(--j), 16) * 25ms);
      transition: border-color var(--cq-d-fast) var(--cq-ease);
    }
    .card:hover { border-color: var(--cq-border-strong); }
    .c-head { display: flex; align-items: baseline; justify-content: space-between; gap: 6px; min-width: 0; }
    .c-name { font: var(--cq-text-small); font-weight: 600; color: var(--cq-text); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; min-width: 0; }
    .c-val { font: var(--cq-text-data); font-weight: 700; }
    .mini { height: 6px; border-radius: var(--cq-r-pill); background: var(--cq-surface-3); overflow: hidden; }
    .mini span { display: block; height: 100%; border-radius: inherit; transform-origin: left; animation: grow 700ms var(--cq-ease) both; }
    .c-meta { font: var(--cq-text-data); color: var(--cq-text-3); }
    .empty { padding: var(--cq-s5); text-align: center; color: var(--cq-text-3); font: var(--cq-text-small); grid-column: 1 / -1; }

    @container w2 (max-width: 400px) {
      .cq-seg button span { display: none; }
      .legend { display: none; }
    }
    @container w2 (min-width: 460px) {
      .row { grid-template-columns: minmax(150px, 38%) 1fr; gap: var(--cq-s3); padding: 6px 8px; }
      .track { height: 22px; }
      .cards { grid-template-columns: repeat(auto-fill, minmax(170px, 1fr)); }
    }
    @container w2 (min-width: 900px) {
      .row { grid-template-columns: 320px 1fr; }
      .cards { grid-template-columns: repeat(auto-fill, minmax(190px, 1fr)); }
    }
  `],
})
export class EPostureListComponent implements OnInit {
  private readonly el = inject(ElementRef<HTMLElement>);
  protected readonly tips = new ETipCtl();

  /** Legacy endpoint name, e.g. 'config-category-posture'. */
  @Input({ required: true }) source!: string;
  /** Plural noun for the row count, e.g. "categories". */
  @Input() noun = 'categories';
  @Input() emptyText = 'No tags recorded for this selection.';
  /** Feature posture only opened the drawer when the row had breakdown items. */
  @Input() hideEmptyDrawer = false;
  /** Fixes the contribution view (Technology or Domain) and hides the toggle. Null keeps the toggle. */
  @Input() set fixedView(v: 'technology' | 'domain' | null | undefined) {
    this.fixed = !!v;
    if (v) this.view.set(v);
  }
  protected fixed = false;

  protected readonly view = signal<'technology' | 'domain'>('technology');
  protected readonly selectedDomain = signal('');
  protected readonly selectedTech = signal('');
  protected readonly rows = signal<PostureRow[]>([]);
  private readonly expanded = signal<ReadonlySet<string>>(new Set());
  /** Rows shown before "Show more". */
  protected readonly PAGE = 8;
  protected readonly shown = signal(this.PAGE);
  protected readonly visibleRows = computed(() => this.rows().slice(0, this.shown()));
  protected readonly nextCount = computed(() => Math.min(this.PAGE, this.rows().length - this.shown()));

  ngOnInit(): void { this.fetchData('', ''); }

  protected onScopeChanged(scope: EScope): void {
    this.selectedDomain.set(scope.domain);
    this.selectedTech.set(scope.tech);
    this.expanded.set(new Set());
    this.shown.set(this.PAGE);
    this.fetchData(scope.domain, scope.tech);
  }

  /**
   * Legacy fetchData(): GET …/<source>?domain=&tech=, then sortRows(). The bundled payload is one response
   * for every scope (the legacy code did no client-side filtering either).
   */
  private fetchData(_domain?: string, _tech?: string): void {
    const res = endpoint<any>(this.source);
    if (res && Array.isArray(res.rows)) {
      const rows = [...(res.rows as PostureRow[])];
      rows.sort((a, b) => {
        const countDiff = (b.technologies?.length || 0) - (a.technologies?.length || 0);
        if (countDiff !== 0) return countDiff;
        return (b.total || 0) - (a.total || 0);
      });
      this.rows.set(rows);
    }
  }

  protected toggle(label: string): void {
    const next = new Set(this.expanded());
    if (next.has(label)) next.delete(label); else next.add(label);
    this.expanded.set(next);
  }
  protected isExpanded(label: string): boolean { return this.expanded().has(label); }

  protected countLabel(row: PostureRow): string {
    if (this.view() === 'technology') {
      const n = row.technologies?.length || 1;
      return `${n} tech${n > 1 ? 's' : ''}`;
    }
    const n = row.domains?.length || 1;
    return `${n} domain${n > 1 ? 's' : ''}`;
  }

  protected breakdown(row: PostureRow): BreakdownCard[] {
    if (this.view() === 'technology') {
      return (row.technologies || []).map(t => ({ key: t.tech, label: t.tech_label || t.tech, passed: t.passed, total: t.total, value: t.value }));
    }
    return (row.domains || []).map(d => ({ key: d.domain, label: d.domain_label || d.domain, passed: d.passed, total: d.total, value: d.value }));
  }

  protected tone(v: number): string { return passTone(v); }
  protected tip(e: PointerEvent, title: string, text: string): void {
    this.tips.show(e, (this.el.nativeElement as HTMLElement).querySelector('.root') as HTMLElement, title, text);
  }
}
