import { ChangeDetectionStrategy, Component, ElementRef, computed, inject, signal } from '@angular/core';
import { endpoint } from '../../../dashboard-2/dash2.model';
import { EScope, EScopePickerComponent } from '../../../dashboard-2/widgets/e/e-shared';
import { CyqIconComponent } from '../../../ui/cyq-icon.component';
import { CountUpDirective } from '../../../ui/interaction.directives';
import { InsightComponent, TechGlyphComponent, VizMeterComponent, VizRingComponent, VizSegment } from '../../../ui/viz/viz';
import { G4_BASE_STYLES, G4_TIP_STYLES, G4TipCtl, fmt1 } from './g4-shared';

interface TechContributionItem {
  tech: string;
  total_controls: number;
  max_contribution_pct: number;
  current_contribution_pct: number;
  remaining_contribution_pct: number;
  risk_removed_pct: number;
  partial_pct: number;
  unmitigated_pct: number;
  risk_removed_count: number;
  partial_count: number;
  unmitigated_count: number;
}

const TOP = 6;

/**
 * Dashboard 3 · Per-technology contribution (client: cyq-per-technology-contribution).
 * Same payload + filtering as the Dashboard 2 port (endpoint per-technology-contribution, tech filter client-side).
 * Each technology is a glyph row: share-of-domain bar (achieved solid / unrealized hatched) + risk split micro-meter.
 */
@Component({
  selector: 'g4-tech-contribution',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [EScopePickerComponent, CyqIconComponent, CountUpDirective, TechGlyphComponent, VizMeterComponent, VizRingComponent, InsightComponent],
  template: `
    <div class="root" (pointerleave)="tips.hide()">
      <div class="toolbar">
        <div class="hero">
          <span class="cq-metric num"><span [cqCountUp]="achieved()" [decimals]="1"></span><small>%</small></span>
          <span class="hero-cap">of {{ domain() }} contribution realised <span class="muted num">· {{ fmt(maxSum()) }}% possible</span></span>
        </div>
        <span class="sp"></span>
        <e-scope-picker [domain]="domain()" [tech]="tech()" (scopeChanged)="onScope($event)" />
      </div>

      <cq-viz-meter [segments]="split()" [height]="10" unit=" pts" />

      <div class="heads" aria-hidden="true">
        <span class="h-name cq-label">Technology</span>
        <span class="h-share cq-label">Share of domain</span>
        <span class="h-risk cq-label">Risk split</span>
      </div>

      <div class="rows">
        @for (t of visible(); track t.tech; let i = $index) {
          <div class="group" [class.open]="open() === t.tech" [style.--i]="i">
            <button type="button" class="row cq-anim-host" [attr.aria-expanded]="open() === t.tech"
                    [attr.aria-label]="t.tech + ': ' + t.max_contribution_pct + '% of domain, ' + t.current_contribution_pct + '% achieved. Show details'"
                    (click)="toggle(t.tech)" (pointermove)="hover($event, t)">
              <span class="mark"><cq-tech-glyph [tech]="t.tech" [size]="18" /></span>
              <span class="name"><strong>{{ t.tech }}</strong><small class="num">{{ t.total_controls }} controls</small></span>
              <span class="share">
                <span class="share-bar" [style.width.%]="scale(t.max_contribution_pct)">
                  <span class="ach" [style.flex-grow]="t.current_contribution_pct"></span>
                  <span class="rem" [style.flex-grow]="t.remaining_contribution_pct"></span>
                </span>
              </span>
              <span class="risk">
                <span class="rk good" [style.flex-grow]="t.risk_removed_pct"></span>
                <span class="rk med" [style.flex-grow]="t.partial_pct"></span>
                <span class="rk crit" [style.flex-grow]="t.unmitigated_pct"></span>
              </span>
              <span class="val num">{{ t.max_contribution_pct }}%</span>
              <span class="chev"><cq-icon name="chevron-down" [size]="14" /></span>
            </button>

            @if (open() === t.tech) {
              <div class="detail">
                <cq-viz-ring [value]="t.current_contribution_pct" [max]="t.max_contribution_pct || 1" [size]="96" [stroke]="9"
                             tone="var(--cq-good)" [label]="t.tech + ' achieved contribution'">
                  <span class="r-val num">{{ t.current_contribution_pct }}%</span>
                  <span class="r-cap num">of {{ t.max_contribution_pct }}%</span>
                </cq-viz-ring>
                <div class="d-main">
                  <p class="d-line"><b class="num">{{ t.remaining_contribution_pct }} pts</b> still unrealized across <b class="num">{{ t.total_controls }}</b> controls</p>
                  <cq-viz-meter [segments]="riskSegs(t)" [height]="12" unit=" controls" />
                </div>
              </div>
            }
          </div>
        } @empty {
          <p class="empty">No technologies match this scope. Choose "All {{ domain() }}" in the scope picker.</p>
        }
      </div>

      @if (list().length > top) {
        <button type="button" class="more cq-anim-host" (click)="showAll.set(!showAll())" [attr.aria-expanded]="showAll()">
          <cq-icon [name]="showAll() ? 'chevron-down' : 'chevron-right'" [size]="13" />
          {{ showAll() ? 'Show top ' + top + ' technologies' : 'Show all ' + list().length + ' technologies' }}
        </button>
      }

      @if (lead(); as l) {
        <cq-insight eyebrow="Biggest upside">
          <b>{{ l.tech }}</b> holds <b>{{ l.remaining_contribution_pct }} pts</b> of unrealized contribution@if (list().length > 1) {, <b>{{ leadShare() }}%</b> of what {{ domain() }} can still gain}.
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
    .toolbar { display: flex; align-items: flex-end; gap: var(--cq-s3); flex-wrap: wrap; }
    .hero { display: flex; flex-direction: column; gap: 4px; min-width: 0; }
    .hero small { font-size: .55em; margin-left: 1px; color: var(--cq-text-2); }
    .hero-cap { font: var(--cq-text-small); color: var(--cq-text-2); }
    .muted { color: var(--cq-text-3); }

    .heads, .row { display: grid; align-items: center; column-gap: 10px;
      grid-template-columns: 30px minmax(0, 1fr) auto 18px;
      grid-template-areas: "mark name val chev" "share share share share" "risk risk risk risk"; }
    .heads { display: none; }
    .rows { display: flex; flex-direction: column; gap: 2px; min-height: 0; }
    .group { border-radius: var(--cq-r-inner); border: 1px solid transparent; transition: background-color var(--cq-d-fast) var(--cq-ease), border-color var(--cq-d-base) var(--cq-ease); }
    .group.open { background: var(--cq-surface-2); border-color: var(--cq-border); }
    .row { width: 100%; row-gap: 6px; padding: 7px 8px; border: 0; border-radius: var(--cq-r-inner); background: transparent; text-align: left; cursor: pointer;
           transition: background-color var(--cq-d-fast) var(--cq-ease); }
    .row:hover { background: var(--cq-surface-2); }
    .row:focus-visible { outline-offset: -2px; }
    .mark { grid-area: mark; display: grid; place-items: center; width: 30px; height: 30px; border-radius: 9px; color: var(--cq-accent); background: var(--cq-accent-soft); }
    .name { grid-area: name; display: flex; flex-direction: column; min-width: 0; }
    .name strong { font: 600 13px/1.25 var(--cq-font-sans); color: var(--cq-text); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    .name small { font: var(--cq-text-data); color: var(--cq-text-3); }
    .val { grid-area: val; font: 600 13px/1 var(--cq-font-mono); color: var(--cq-text); text-align: right; min-width: 44px; }
    .chev { grid-area: chev; display: grid; place-items: center; color: var(--cq-text-3); transition: transform var(--cq-d-base) var(--cq-ease); }
    .open .chev { transform: rotate(180deg); color: var(--cq-accent); }

    .share { grid-area: share; display: block; height: 10px; border-radius: 6px; background: var(--cq-surface-3); }
    .share-bar { display: flex; height: 100%; min-width: 4px; gap: 2px; transform-origin: left;
                 animation: grow 900ms var(--cq-ease) both; animation-delay: calc(min(var(--i), 10) * 50ms); }
    .ach { background: var(--cq-good); border-radius: 6px 2px 2px 6px; min-width: 2px; }
    .rem { border-radius: 2px 6px 6px 2px; min-width: 2px;
           background: repeating-linear-gradient(-55deg, var(--cq-critical) 0 2px, color-mix(in srgb, var(--cq-critical) 22%, transparent) 2px 6px); }
    .risk { grid-area: risk; display: flex; gap: 2px; height: 6px; }
    .rk { border-radius: 3px; min-width: 2px; transform-origin: left; animation: grow 900ms var(--cq-ease) both; animation-delay: calc(min(var(--i), 10) * 50ms + 150ms); }
    .good { background: var(--cq-good); } .med { background: var(--cq-medium); } .crit { background: var(--cq-critical); }
    @keyframes grow { from { transform: scaleX(0); } }

    .detail { display: flex; align-items: center; gap: var(--cq-s4); flex-wrap: wrap; padding: 4px 10px 12px 10px; animation: cq-fade var(--cq-d-slow) var(--cq-ease) both; }
    .r-val { font: 600 16px/1 var(--cq-font-sans); color: var(--cq-text); }
    .r-cap { font: var(--cq-text-data); color: var(--cq-text-3); margin-top: 3px; }
    .d-main { flex: 1 1 220px; display: flex; flex-direction: column; gap: 10px; min-width: 0; }
    .d-line { margin: 0; font: var(--cq-text-small); color: var(--cq-text-2); }
    .d-line b { color: var(--cq-text); }

    /* Card width and up: one line per technology, column heads */
    @container w2 (min-width: 480px) {
      .heads, .row { grid-template-columns: 30px minmax(96px, 1.1fr) minmax(80px, 1.6fr) minmax(64px, .8fr) 48px 18px;
                     grid-template-areas: "mark name share risk val chev"; }
      .heads { display: grid; padding: 0 8px; }
      .h-name { grid-column: 1 / 3; } .h-share { grid-area: share; } .h-risk { grid-area: risk; }
      .heads .cq-label { font-size: 10px; }
      .risk { height: 10px; }
    }
    @container w2 (min-width: 900px) {
      .heads, .row { grid-template-columns: 30px 200px minmax(120px, 2fr) minmax(120px, 1fr) 56px 18px; }
    }
  `],
})
export class G4TechContributionComponent {
  private readonly el = inject(ElementRef<HTMLElement>);
  protected readonly tips = new G4TipCtl();
  protected readonly top = TOP;
  protected readonly fmt = fmt1;

  protected readonly domain = signal('Network Security');
  protected readonly tech = signal('');
  private readonly all = signal<TechContributionItem[]>([]);
  protected readonly open = signal<string | null>(null);
  protected readonly showAll = signal(false);

  /** Same handling as the legacy fetchData(): echo the server's domain, filter by tech client-side. */
  protected readonly list = computed(() => {
    const t = this.tech();
    let list = this.all();
    if (t && t !== 'All Technologies') {
      const n = t.toLowerCase();
      list = list.filter(x => x.tech.toLowerCase() === n || x.tech.toLowerCase().includes(n));
    }
    return list;
  });
  protected readonly visible = computed(() => (this.showAll() ? this.list() : this.list().slice(0, TOP)));
  protected readonly achieved = computed(() => Math.round(this.list().reduce((a, t) => a + t.current_contribution_pct, 0) * 10) / 10);
  protected readonly remaining = computed(() => Math.round(this.list().reduce((a, t) => a + t.remaining_contribution_pct, 0) * 10) / 10);
  protected readonly maxSum = computed(() => this.list().reduce((a, t) => a + t.max_contribution_pct, 0));
  private readonly maxBar = computed(() => Math.max(1, ...this.list().map(t => t.max_contribution_pct)));
  protected readonly split = computed<VizSegment[]>(() => [
    { key: 'ach', label: 'Achieved', value: this.achieved(), tone: 'var(--cq-good)' },
    { key: 'rem', label: 'Unrealized', value: this.remaining(), tone: 'var(--cq-critical)', hatch: true },
  ]);
  protected readonly lead = computed(() => [...this.list()].sort((a, b) => b.remaining_contribution_pct - a.remaining_contribution_pct)[0] ?? null);
  protected readonly leadShare = computed(() => {
    const l = this.lead(); const r = this.remaining();
    return l && r ? Math.round((l.remaining_contribution_pct / r) * 100) : 0;
  });

  constructor() { this.load(); }

  private load(): void {
    const res = endpoint<any>('per-technology-contribution');
    if (!res) return;
    if (res.domain) this.domain.set(res.domain);
    if (Array.isArray(res.technologies)) this.all.set(res.technologies);
  }

  protected onScope(s: EScope): void {
    this.domain.set(s.domain || 'Network Security');
    this.tech.set(s.tech);
    this.open.set(null);
    this.load(); // bundled payload is a single response; server domain echoed like the legacy widget
  }

  protected toggle(t: string): void { this.open.update(v => (v === t ? null : t)); }
  protected scale(v: number): number { return (v / this.maxBar()) * 100; }
  protected riskSegs(t: TechContributionItem): VizSegment[] {
    return [
      { label: 'Risk removed', value: t.risk_removed_count, tone: 'var(--cq-good)' },
      { label: 'Partial', value: t.partial_count, tone: 'var(--cq-medium)' },
      { label: 'Unmitigated', value: t.unmitigated_count, tone: 'var(--cq-critical)' },
    ];
  }
  protected hover(e: PointerEvent, t: TechContributionItem): void {
    this.tips.show(e, (this.el.nativeElement as HTMLElement).querySelector('.root'), `${t.tech} · ${t.total_controls} controls`, [
      `Share of domain ${t.max_contribution_pct}% · achieved ${t.current_contribution_pct}% · unrealized ${t.remaining_contribution_pct}%`,
      `Removed ${t.risk_removed_pct}% (${t.risk_removed_count}) · Partial ${t.partial_pct}% (${t.partial_count}) · Unmitigated ${t.unmitigated_pct}% (${t.unmitigated_count})`,
    ]);
  }
}
