import { ChangeDetectionStrategy, Component, ElementRef, computed, inject, signal } from '@angular/core';
import { CPagerComponent, pageSlice } from '../../../widgets/group-c/c-pager.component';
import { endpoint } from '../../dash2.model';
import { E_BASE_STYLES, E_TIP_STYLES, E_TIP_TEMPLATE, EScope, EScopePickerComponent, ETipCtl } from './e-shared';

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

/**
 * Legacy: cyq-per-technology-contribution. Tornado rows: left = domain contribution (achieved vs unrealized,
 * bar length = max contribution), right = score split (risk removed / partial / unmitigated).
 */
@Component({
  selector: 'e-per-tech-contribution',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [EScopePickerComponent, CPagerComponent],
  template: `
    <div class="root" (pointerleave)="tips.hide()">
      <div class="toolbar">
        <span class="cq-label">Domain contribution · score distribution</span>
        <span class="sp"></span>
        <e-scope-picker [domain]="selectedDomain()" [tech]="selectedTech()" (scopeChanged)="onScopeChanged($event)" />
      </div>

      <div class="heads">
        <div class="h-name"></div>
        <div class="h-col left">
          <span class="h-title">Contribution</span>
          <span class="lg"><span><i class="cq-dot" style="background: var(--cq-good)"></i>Achieved</span><span><i class="cq-dot" style="background: var(--cq-critical)"></i>Unrealized</span></span>
        </div>
        <div class="h-gap"></div>
        <div class="h-col">
          <span class="h-title">Score</span>
          <span class="lg"><span><i class="cq-dot" style="background: var(--cq-good)"></i>Risk removed</span><span><i class="cq-dot" style="background: var(--cq-medium)"></i>Partial</span><span><i class="cq-dot" style="background: var(--cq-critical)"></i>Unmitigated</span></span>
        </div>
      </div>

      <div class="rows">
        @for (item of pageRows(); track item.tech; let i = $index) {
          <div class="row" [style.--i]="i">
            <div class="name" [title]="item.tech">
              <span class="tech">{{ item.tech }}</span>
              <span class="ctl num">{{ item.total_controls }} controls</span>
            </div>
            <div class="track-area">
              <!-- Left: contribution, anchored to the centre line -->
              <div class="half left">
                <div class="contrib" [style.width.%]="item.max_contribution_pct">
                  <span class="top-val num">{{ item.max_contribution_pct }}%</span>
                  <div class="bar">
                    <span class="seg good" [style.width.%]="achievedShare(item)"
                          (pointermove)="tip($event, item.tech, 'Achieved contribution: ' + item.current_contribution_pct + '%')">
                      @if (item.current_contribution_pct > 0 && item.current_contribution_pct >= 10) { <b class="num">{{ item.current_contribution_pct }}%</b> }
                    </span>
                    <span class="seg crit" [style.width.%]="remainingShare(item)"
                          (pointermove)="tip($event, item.tech, 'Unrealized contribution: ' + item.remaining_contribution_pct + '%')">
                      @if (item.remaining_contribution_pct > 0 && item.remaining_contribution_pct >= 10) { <b class="num">{{ item.remaining_contribution_pct }}%</b> }
                    </span>
                  </div>
                </div>
              </div>
              <div class="divider" aria-hidden="true"></div>
              <!-- Right: score split -->
              <div class="half right">
                <div class="bar score">
                  @if (item.risk_removed_pct > 0) {
                    <span class="seg good" [style.width.%]="item.risk_removed_pct"
                          (pointermove)="tip($event, item.tech, 'Risk removed: ' + item.risk_removed_pct + '% · ' + item.risk_removed_count + ' controls')">
                      @if (item.risk_removed_pct >= 8) { <b class="num">{{ item.risk_removed_pct }}%</b> }
                    </span>
                  }
                  @if (item.partial_pct > 0) {
                    <span class="seg med" [style.width.%]="item.partial_pct"
                          (pointermove)="tip($event, item.tech, 'Partial mitigation: ' + item.partial_pct + '% · ' + item.partial_count + ' controls')">
                      @if (item.partial_pct >= 8) { <b class="num">{{ item.partial_pct }}%</b> }
                    </span>
                  }
                  @if (item.unmitigated_pct > 0) {
                    <span class="seg crit" [style.width.%]="item.unmitigated_pct"
                          (pointermove)="tip($event, item.tech, 'Unmitigated risk: ' + item.unmitigated_pct + '% · ' + item.unmitigated_count + ' controls')">
                      @if (item.unmitigated_pct >= 8) { <b class="num">{{ item.unmitigated_pct }}%</b> }
                    </span>
                  }
                </div>
              </div>
            </div>
          </div>
        } @empty {
          <p class="empty">No technologies match this scope.</p>
        }
      </div>
      @if (technologies().length > PAGE) {
        <div class="pg-row"><cq-c-pager label="Technologies" [page]="page()" [size]="PAGE" [total]="technologies().length" (pageChange)="page.set($event)" /></div>
      }
      ${E_TIP_TEMPLATE}
    </div>
  `,
  styles: [E_BASE_STYLES + E_TIP_STYLES + `
    .toolbar { display: flex; align-items: center; gap: var(--cq-s2); flex-wrap: wrap; }
    .sp { flex: 1; }
    .pg-row { display: flex; justify-content: flex-end; }
    .heads, .row { display: grid; grid-template-columns: 1fr; gap: 4px; }
    .heads { padding-bottom: var(--cq-s2); border-bottom: 1px solid var(--cq-border); }
    .h-name, .h-gap { display: none; }
    .h-col { display: none; flex-direction: column; gap: 4px; }
    .h-title { font: var(--cq-text-label); letter-spacing: .08em; text-transform: uppercase; color: var(--cq-text-2); }
    .lg { display: inline-flex; flex-wrap: wrap; align-items: center; gap: 4px 10px; font: var(--cq-text-data); color: var(--cq-text-3); }
    .left .lg { justify-content: flex-end; }
    .lg > span { display: inline-flex; align-items: center; gap: 5px; white-space: nowrap; }
    .heads .h-col { display: flex; }
    .heads { grid-template-columns: 1fr 1fr; column-gap: var(--cq-s4); }
    .heads .left { align-items: flex-end; text-align: right; }

    .rows { display: flex; flex-direction: column; gap: var(--cq-s2); min-height: 0; padding-right: 2px; }
    :host-context(.is-expanded) .rows { overflow: visible; }
    .row { align-items: center; padding: 4px 0; animation: cq-rise 500ms var(--cq-ease) both; animation-delay: calc(min(var(--i), 14) * 40ms); }
    .name { display: flex; align-items: baseline; gap: 8px; min-width: 0; }
    .tech { font: var(--cq-text-small); font-weight: 600; color: var(--cq-text); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
    .ctl { font: var(--cq-text-data); color: var(--cq-text-3); white-space: nowrap; }

    .track-area { display: grid; grid-template-columns: 1fr 1px 1fr; column-gap: var(--cq-s2); align-items: end; }
    .divider { align-self: stretch; background-image: repeating-linear-gradient(180deg, var(--cq-border-strong) 0 3px, transparent 3px 6px); }
    .half { min-width: 0; display: flex; }
    .left { justify-content: flex-end; }
    .contrib { display: flex; flex-direction: column; align-items: flex-start; gap: 3px; min-width: 2px; }
    .top-val { font: var(--cq-text-data); font-weight: 600; color: var(--cq-text-2); white-space: nowrap; }
    .bar { display: flex; width: 100%; height: 18px; border-radius: var(--cq-r-chip); overflow: hidden; background: var(--cq-surface-3); }
    .left .bar { transform-origin: right; animation: grow 900ms var(--cq-ease) both; animation-delay: calc(min(var(--i), 14) * 40ms + 120ms); }
    .score { transform-origin: left; animation: grow 900ms var(--cq-ease) both; animation-delay: calc(min(var(--i), 14) * 40ms + 120ms); }
    @keyframes grow { from { transform: scaleX(0); } }
    .seg { display: flex; align-items: center; justify-content: center; min-width: 0; height: 100%; cursor: default; transition: filter var(--cq-d-fast) var(--cq-ease); }
    .seg + .seg { box-shadow: inset 1px 0 0 var(--cq-surface-solid); }
    .seg:hover { filter: brightness(1.15) saturate(1.1); }
    .seg b { font: var(--cq-text-data); font-weight: 700; color: var(--cq-text-inverse); white-space: nowrap; overflow: hidden; padding: 0 3px; }
    .good { background: var(--cq-good); }
    .med { background: var(--cq-medium); }
    .crit { background: var(--cq-critical); }
    .empty { padding: var(--cq-s6); text-align: center; color: var(--cq-text-3); font: var(--cq-text-small); }

    @container w2 (max-width: 559px) { .left .seg b { display: none; } }
    /* Wider card / full screen: name column on the left like the legacy tornado */
    @container w2 (min-width: 560px) {
      .heads, .row { grid-template-columns: minmax(120px, 160px) 1fr; column-gap: var(--cq-s2); }
      .heads { grid-template-columns: minmax(120px, 160px) 1fr 1px 1fr; column-gap: var(--cq-s2); }
      .h-name, .h-gap { display: block; }
      .name { flex-direction: column; gap: 2px; align-items: flex-start; }
      .bar { height: 22px; }
    }
    @container w2 (min-width: 900px) {
      .bar { height: 26px; }
      .heads, .row { grid-template-columns: 200px 1fr; }
      .heads { grid-template-columns: 200px 1fr 1px 1fr; }
    }
  `],
})
export class EPerTechContributionComponent {
  private readonly el = inject(ElementRef<HTMLElement>);
  protected readonly tips = new ETipCtl();

  protected readonly selectedDomain = signal('Network Security');
  protected readonly selectedTech = signal('');
  protected readonly technologies = signal<TechContributionItem[]>([]);
  /** Rows per page: keeps the widget at its builder height with no inner scroll; every row stays reachable. */
  protected readonly PAGE = 5;
  protected readonly page = signal(0);
  protected readonly pageRows = computed(() => pageSlice(this.technologies(), this.page(), this.PAGE));

  constructor() { this.fetchData(this.selectedDomain(), this.selectedTech()); }

  protected onScopeChanged(scope: EScope): void {
    this.selectedDomain.set(scope.domain || 'Network Security');
    this.selectedTech.set(scope.tech);
    this.page.set(0);
    this.fetchData(this.selectedDomain(), this.selectedTech());
  }

  /** Same handling as the legacy fetchData(): echo the server's domain, filter by tech client-side. */
  private fetchData(domain: string, tech?: string): void {
    void domain; // the legacy request passed ?domain=…; the bundled payload is a single response
    const res = endpoint<any>('per-technology-contribution');
    if (!res) return;
    if (res.domain) this.selectedDomain.set(res.domain);
    if (Array.isArray(res.technologies)) {
      let list: TechContributionItem[] = res.technologies;
      if (tech && tech !== 'All Technologies') {
        const techNorm = tech.toLowerCase();
        list = list.filter(t => t.tech.toLowerCase() === techNorm || t.tech.toLowerCase().includes(techNorm));
      }
      this.technologies.set(list);
    }
  }

  protected achievedShare(item: TechContributionItem): number {
    if (!item.max_contribution_pct) return 0;
    return Math.min(100, (item.current_contribution_pct / item.max_contribution_pct) * 100);
  }
  protected remainingShare(item: TechContributionItem): number {
    if (!item.max_contribution_pct) return 0;
    return Math.max(0, 100 - this.achievedShare(item));
  }
  protected tip(e: PointerEvent, title: string, text: string): void {
    this.tips.show(e, (this.el.nativeElement as HTMLElement).querySelector('.root') as HTMLElement, title, text);
  }
}
