import { ChangeDetectionStrategy, Component, ElementRef, computed, inject, signal } from '@angular/core';
import { endpoint } from '../../../dashboard-2/dash2.model';
import { EScope, EScopePickerComponent } from '../../../dashboard-2/widgets/e/e-shared';
import { CyqIconComponent } from '../../../ui/cyq-icon.component';
import { InsightComponent, VizBarRowComponent, VizMeterComponent, VizSegment } from '../../../ui/viz/viz';
import { G4_BANDS, G4_BASE_STYLES, G4_TIP_STYLES, G4TipCtl, bandOf, bandTone } from './g4-shared';

interface BreakdownItem { tech?: string; tech_label?: string; domain?: string; domain_label?: string; total: number; passed: number; value: number }
interface PostureRow { label: string; value: number; passed: number; total: number; technologies?: BreakdownItem[]; domains?: BreakdownItem[] }
interface Card { key: string; label: string; passed: number; total: number; value: number }

interface TagTab { key: string; source: string; label: string; short: string; icon: string; noun: string; one: string; empty: string; hideEmptyDrawer?: boolean }

/** The five client "pass rate by tag" widgets, as tabs. Endpoints + empty copy identical to the client / Dashboard 2. */
const TABS: TagTab[] = [
  { key: 'config', source: 'config-category-posture', label: 'Config category', short: 'Config', icon: 'settings', noun: 'categories', one: 'category', empty: 'No config category tags recorded for this domain.' },
  { key: 'feature', source: 'feature-posture', label: 'Feature', short: 'Feature', icon: 'grid', noun: 'features', one: 'feature', empty: 'No feature data available for the selected scope.', hideEmptyDrawer: true },
  { key: 'threat', source: 'threat-category-coverage', label: 'Threat category', short: 'Threat', icon: 'target', noun: 'threat categories', one: 'threat category', empty: 'No threat coverage tags recorded for this selection.' },
  { key: 'exposure', source: 'exposure-surface', label: 'Exposure surface', short: 'Exposure', icon: 'globe', noun: 'surfaces', one: 'surface', empty: 'No exposure surface tags recorded for this selection.' },
  { key: 'policy', source: 'enforce-policy-coverage', label: 'Enforce policy', short: 'Policy', icon: 'lock', noun: 'policy rules', one: 'policy rule', empty: 'No enforce policy tags recorded for this selection.' },
];
const TOP = 6;

/** Legacy sortRows(): most technologies first, then most controls. */
function loadRows(source: string): PostureRow[] {
  const res = endpoint<any>(source);
  if (!res || !Array.isArray(res.rows)) return [];
  return [...(res.rows as PostureRow[])].sort((a, b) => {
    const d = (b.technologies?.length || 0) - (a.technologies?.length || 0);
    return d !== 0 ? d : (b.total || 0) - (a.total || 0);
  });
}

/**
 * Dashboard 3 · Coverage by tag. Combines the client's five posture lists (config category, feature,
 * threat category, exposure surface, enforce policy) behind one tab control. Same rows, same sort,
 * same Technology/Domain contribution toggle and scope picker as Dashboard 2's EPostureListComponent.
 */
@Component({
  selector: 'g4-coverage-by-tag',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [EScopePickerComponent, CyqIconComponent, VizMeterComponent, VizBarRowComponent, InsightComponent],
  template: `
    <div class="root" (pointerleave)="tips.hide()">
      <div class="tabs" role="tablist" aria-label="Tag family">
        @for (t of tabs; track t.key) {
          <button type="button" role="tab" class="tab cq-anim-host" [class.on]="tab().key === t.key" [attr.aria-selected]="tab().key === t.key"
                  [attr.title]="t.label" (click)="pickTab(t)">
            <cq-icon [name]="t.icon" [size]="15" /><span class="t-long">{{ t.label }}</span><span class="t-short">{{ t.short }}</span>
          </button>
        }
      </div>

      <div class="toolbar">
        <div class="cq-seg" role="group" aria-label="Contribution view">
          <button type="button" [class.is-active]="view() === 'technology'" [attr.aria-pressed]="view() === 'technology'" (click)="view.set('technology')">By technology</button>
          <button type="button" [class.is-active]="view() === 'domain'" [attr.aria-pressed]="view() === 'domain'" (click)="view.set('domain')">By domain</button>
        </div>
        <span class="sp"></span>
        <e-scope-picker [domain]="scopeDomain()" [tech]="scopeTech()" (scopeChanged)="onScope($event)" />
      </div>

      <div class="bands">
        <div class="b-head">
          <span class="cq-label"><b class="num">{{ rows().length }}</b> {{ tab().noun }} by pass rate</span>
          @if (band()) {
            <button type="button" class="clear cq-anim-host" (click)="band.set(null)">Show all bands <cq-icon name="close" [size]="11" /></button>
          } @else { <span class="hint">Click a band to filter</span> }
        </div>
        <cq-viz-meter [segments]="bandSegs()" [height]="12" [active]="band()" (pick)="pickBand($event)" />
      </div>

      <div class="list" [class.scroll]="showAll()">
        @for (row of visible(); track row.label; let i = $index) {
          <div class="group" [class.open]="isOpen(row.label)" [style.--i]="i">
            <button type="button" class="row cq-anim-host" (click)="toggle(row)" [attr.aria-expanded]="isOpen(row.label)"
                    (pointermove)="hover($event, row)">
              <span class="chev"><cq-icon name="chevron-right" [size]="13" /></span>
              <span class="txt">
                <span class="label">{{ row.label }}</span>
                <span class="meta num">{{ row.passed }}/{{ row.total }} controls · {{ countLabel(row) }}</span>
              </span>
              <span class="track"><span class="fill" [style.width.%]="row.value" [style.background]="tone(row.value)"></span></span>
              <span class="val num" [style.color]="tone(row.value)">{{ row.value }}%</span>
            </button>

            @if (isOpen(row.label)) {
              <div class="drawer">
                <span class="cq-label d-head">{{ view() === 'technology' ? 'Technology' : 'Domain' }} contribution · {{ breakdown(row).length }}</span>
                <div class="cards">
                  @for (c of breakdown(row); track c.key) {
                    <cq-viz-bar-row [tech]="c.key" [label]="c.label" [sub]="c.passed + '/' + c.total + ' controls'" [value]="c.value + '%'"
                                    [pct]="c.value" [tone]="tone(c.value)" [interactive]="false" />
                  } @empty {
                    <p class="empty">No {{ view() }} breakdown for this row.</p>
                  }
                </div>
              </div>
            }
          </div>
        } @empty {
          <p class="empty">{{ band() ? 'No ' + tab().noun + ' in this band. Click "Show all bands".' : tab().empty }}</p>
        }
      </div>

      @if (filtered().length > top) {
        <button type="button" class="more cq-anim-host" (click)="showAll.set(!showAll())" [attr.aria-expanded]="showAll()">
          <cq-icon [name]="showAll() ? 'chevron-down' : 'chevron-right'" [size]="13" />
          {{ showAll() ? 'Show top ' + top + ' ' + tab().noun : 'Show all ' + filtered().length + ' ' + tab().noun }}
        </button>
      }

      @if (insight(); as ins) {
        <cq-insight [eyebrow]="ins.zero ? 'Blind spots' : 'Weakest ' + tab().one" [tone]="ins.zero ? 'var(--cq-critical)' : 'var(--cq-accent)'"
                    [action]="ins.zero && band() !== 'zero' ? 'Show ' + ins.count + ' ' + (ins.count === 1 ? tab().one : tab().noun) : ''" (act)="pickBand('zero')">
          @if (ins.zero) {
            <b>{{ ins.count }} of {{ rows().length }} {{ tab().noun }}</b> pass none of their controls; the largest is <b>{{ ins.row.label }}</b> (0/{{ ins.row.total }}).
          } @else {
            <b>{{ ins.row.label }}</b> is the weakest {{ tab().one }} at <b>{{ ins.row.value }}%</b> ({{ ins.row.passed }}/{{ ins.row.total }} controls passed).
          }
        </cq-insight>
      }

      @if (tips.tip(); as tp) {
        <div class="g4-tip" [class.below]="tp.below" role="tooltip" [style.left.px]="tp.x" [style.top.px]="tp.y">
          <strong>{{ tp.title }}</strong>
          @for (l of tp.lines; track $index) { <span>{{ l }}</span> }
        </div>
      }
    </div>
  `,
  styles: [G4_BASE_STYLES + G4_TIP_STYLES + `
    .root { min-height: 300px; }
    .tabs { display: flex; gap: 4px; padding: 3px; border-radius: var(--cq-r-inner); background: var(--cq-surface-2); border: 1px solid var(--cq-border); overflow-x: auto; scrollbar-width: none; }
    .tab { flex: 1 0 auto; display: inline-flex; align-items: center; justify-content: center; gap: 6px; height: 32px; padding: 0 10px; border: 0; border-radius: 9px;
           background: transparent; color: var(--cq-text-3); font: var(--cq-text-small); cursor: pointer; white-space: nowrap;
           transition: background-color var(--cq-d-fast) var(--cq-ease), color var(--cq-d-fast) var(--cq-ease); }
    .tab:hover { color: var(--cq-text); }
    .tab.on { background: var(--cq-surface-solid); color: var(--cq-text); box-shadow: 0 1px 2px rgba(0,0,0,.2); }
    .tab.on cq-icon { color: var(--cq-accent); }
    .tab:focus-visible { outline-offset: -2px; }
    .t-long { display: none; }

    .toolbar { display: flex; align-items: center; gap: var(--cq-s2); flex-wrap: wrap; }
    .bands { display: flex; flex-direction: column; gap: 8px; }
    .b-head { display: flex; align-items: center; justify-content: space-between; gap: 8px; }
    .b-head b { color: var(--cq-text); }
    .hint { font: var(--cq-text-data); color: var(--cq-text-3); }
    .clear { display: inline-flex; align-items: center; gap: 5px; height: 22px; padding: 0 9px; border-radius: var(--cq-r-pill); border: 1px solid var(--cq-border);
             background: var(--cq-accent-soft); color: var(--cq-text); font: var(--cq-text-data); cursor: pointer; }

    .list { display: flex; flex-direction: column; gap: 2px; min-height: 0; margin: 0 -4px; padding: 0 4px; }
    .list.scroll { max-height: 460px; overflow: auto; }
    :host-context(.is-expanded) .list.scroll { max-height: none; overflow: visible; }
    .group { border-radius: var(--cq-r-inner); border: 1px solid transparent; transition: background-color var(--cq-d-fast) var(--cq-ease), border-color var(--cq-d-base) var(--cq-ease); }
    .group.open { background: var(--cq-surface-2); border-color: var(--cq-border); }
    .row { width: 100%; display: grid; grid-template-columns: 24px minmax(0, 1fr) 44px; grid-template-areas: "chev txt val" ". track track";
           align-items: center; column-gap: 8px; row-gap: 6px; padding: 7px 8px; border: 0; border-radius: var(--cq-r-inner); background: transparent; text-align: left; cursor: pointer;
           transition: background-color var(--cq-d-fast) var(--cq-ease); }
    .row:hover { background: var(--cq-surface-2); }
    .row:focus-visible { outline-offset: -2px; }
    .chev { grid-area: chev; display: grid; place-items: center; width: 24px; height: 24px; border-radius: 8px; background: var(--cq-surface-3); color: var(--cq-text-2);
            transition: transform var(--cq-d-base) var(--cq-ease), background-color var(--cq-d-fast) var(--cq-ease), color var(--cq-d-fast) var(--cq-ease); }
    .open .chev { transform: rotate(90deg); background: var(--cq-accent-soft); color: var(--cq-accent); }
    .txt { grid-area: txt; display: flex; flex-direction: column; gap: 1px; min-width: 0; }
    .label { font: 600 13px/1.25 var(--cq-font-sans); color: var(--cq-text); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
    .meta { font: var(--cq-text-data); color: var(--cq-text-3); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    .track { grid-area: track; height: 8px; border-radius: 6px; background: var(--cq-surface-3); overflow: hidden; }
    .fill { display: block; height: 100%; min-width: 3px; border-radius: 6px; transform-origin: left; animation: grow 900ms var(--cq-ease) both; animation-delay: calc(min(var(--i), 10) * 45ms); }
    @keyframes grow { from { transform: scaleX(0); } }
    .val { grid-area: val; font: 600 13px/1 var(--cq-font-mono); text-align: right; }

    .drawer { padding: 2px 12px 10px 40px; animation: cq-fade var(--cq-d-slow) var(--cq-ease) both; }
    .d-head { display: block; padding: 6px 0 4px; border-top: 1px dashed var(--cq-border-strong); }
    .cards { display: grid; grid-template-columns: minmax(0, 1fr); column-gap: 24px; }

    @container w2 (min-width: 480px) {
      .row { grid-template-columns: 24px minmax(150px, 40%) minmax(60px, 1fr) 44px; grid-template-areas: "chev txt track val"; }
      .track { height: 10px; }
    }
    @container w2 (min-width: 620px) { .t-long { display: inline; } .t-short { display: none; } }
    @container w2 (max-width: 400px) { .tab { padding: 0 8px; } .t-short { display: none; } .tab.on .t-short { display: inline; } .hint { display: none; } .drawer { padding-left: 12px; } }
    @container w2 (min-width: 900px) {
      .row { grid-template-columns: 24px 340px minmax(120px, 1fr) 52px; }
      .cards { grid-template-columns: repeat(2, minmax(0, 1fr)); }
    }
  `],
})
export class G4CoverageByTagComponent {
  private readonly el = inject(ElementRef<HTMLElement>);
  protected readonly tips = new G4TipCtl();
  protected readonly tabs = TABS;
  protected readonly top = TOP;

  protected readonly tab = signal<TagTab>(TABS[0]);
  protected readonly view = signal<'technology' | 'domain'>('technology');
  protected readonly scopeDomain = signal('');
  protected readonly scopeTech = signal('');
  protected readonly band = signal<string | null>(null);
  protected readonly showAll = signal(false);
  private readonly expanded = signal<ReadonlySet<string>>(new Set());
  private readonly cache = new Map<string, PostureRow[]>();

  protected readonly rows = computed(() => {
    const t = this.tab();
    if (!this.cache.has(t.source)) this.cache.set(t.source, loadRows(t.source));
    return this.cache.get(t.source)!;
  });
  protected readonly filtered = computed(() => {
    const b = this.band();
    if (!b) return this.rows();
    const band = G4_BANDS.find(x => x.key === b)!;
    return this.rows().filter(r => band.test(r.value));
  });
  protected readonly visible = computed(() => (this.showAll() ? this.filtered() : this.filtered().slice(0, TOP)));
  protected readonly bandSegs = computed<VizSegment[]>(() =>
    G4_BANDS.map(b => ({ key: b.key, label: b.label, value: this.rows().filter(r => b.test(r.value)).length, tone: b.tone }))
      .filter(s => s.value > 0));

  /** Computed from the active tab's rows: 0%-pass tags first, else the weakest tag. */
  protected readonly insight = computed(() => {
    const rows = this.rows();
    if (!rows.length) return null;
    const zero = rows.filter(r => r.value <= 0);
    if (zero.length) {
      const largest = [...zero].sort((a, b) => b.total - a.total)[0];
      return { zero: true, count: zero.length, row: largest };
    }
    const weakest = [...rows].sort((a, b) => a.value - b.value || b.total - a.total)[0];
    return { zero: false, count: 0, row: weakest };
  });

  protected pickTab(t: TagTab): void {
    if (t.key === this.tab().key) return;
    this.tab.set(t);
    this.band.set(null);
    this.showAll.set(false);
    this.expanded.set(new Set());
    this.tips.hide();
  }
  protected pickBand(key: string): void {
    this.band.update(v => (v === key ? null : key));
    this.showAll.set(false);
  }
  /** Legacy fetchData() requested ?domain=&tech=; the bundled payload is one response for every scope. */
  protected onScope(s: EScope): void {
    this.scopeDomain.set(s.domain);
    this.scopeTech.set(s.tech);
    this.expanded.set(new Set());
  }

  protected toggle(row: PostureRow): void {
    if (this.tab().hideEmptyDrawer && !this.breakdown(row).length && !this.isOpen(row.label)) return; // legacy feature-posture behaviour
    const next = new Set(this.expanded());
    if (next.has(row.label)) next.delete(row.label); else next.add(row.label);
    this.expanded.set(next);
  }
  protected isOpen(label: string): boolean { return this.expanded().has(label); }

  protected countLabel(row: PostureRow): string {
    if (this.view() === 'technology') { const n = row.technologies?.length || 1; return `${n} tech${n > 1 ? 's' : ''}`; }
    const n = row.domains?.length || 1; return `${n} domain${n > 1 ? 's' : ''}`;
  }
  protected breakdown(row: PostureRow): Card[] {
    if (this.view() === 'technology') {
      return (row.technologies || []).map(t => ({ key: t.tech || '', label: t.tech_label || t.tech || '', passed: t.passed, total: t.total, value: t.value }));
    }
    return (row.domains || []).map(d => ({ key: d.domain_label || d.domain || '', label: d.domain_label || d.domain || '', passed: d.passed, total: d.total, value: d.value }));
  }
  protected tone(v: number): string { return bandTone(v); }
  protected hover(e: PointerEvent, row: PostureRow): void {
    this.tips.show(e, (this.el.nativeElement as HTMLElement).querySelector('.root'), row.label, [
      `${row.value}% pass rate · ${row.passed}/${row.total} controls passed`,
      `${this.countLabel(row)} · band ${bandOf(row.value).label}`,
    ]);
  }
}
