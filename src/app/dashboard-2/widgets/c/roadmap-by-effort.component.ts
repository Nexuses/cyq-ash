import { ChangeDetectionStrategy, Component } from '@angular/core';
import { DecimalPipe } from '@angular/common';
import { CyqIconComponent } from '../../../ui/cyq-icon.component';
import { CountUpDirective } from '../../../ui/interaction.directives';
import { endpoint } from '../../dash2.model';
import { C_BASE, C_TIP, CScopeSelectComponent, CScope, CTippable } from './c-shared';

interface EffortCategory {
  id: string; label: string; icon: string; count: number; gaps: number; man_days: number;
  man_days_percent: number; cost: number; cost_formatted: string; color: string; subtext: string;
}
interface Payload { totalCount: number; totalManDays: number; totalGaps: number; totalCostFormatted: string; categories: EffortCategory[] }

/** Quadrant → token + icon (legacy used emoji and per-quadrant hex colours). */
const LOOK: Record<string, { tone: string; icon: string }> = {
  'quick-wins': { tone: 'var(--cq-good)', icon: 'bolt' },
  'big-bets': { tone: 'var(--cq-critical)', icon: 'target' },
  'low-hanging': { tone: 'var(--cq-low)', icon: 'sparkle' },
  'backlog': { tone: 'var(--cq-text-3)', icon: 'calendar' },
};

/** Legacy: cyq-roadmap-by-effort.component.ts — four quadrant stat cards + scope selector. Data: endpoint('roadmap-by-effort'). */
@Component({
  selector: 'cq-c-roadmap-by-effort',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [DecimalPipe, CyqIconComponent, CountUpDirective, CScopeSelectComponent],
  template: `
    <div class="top">
      <span class="eyebrow">Sequence the work</span>
      <cq-c-scope [domain]="domain" [tech]="tech" (scopeChanged)="onScope($event)" />
    </div>
    <div class="badges">
      <span class="cq-chip chip-accent">Total workload <b class="num">{{ totalManDays | number }} man-days</b></span>
      <span class="cq-chip"><b class="num">{{ totalGaps | number }}</b>&nbsp;gaps / <b class="num">{{ totalCount | number }}</b>&nbsp;controls</span>
    </div>

    <div class="grid" (pointerleave)="hide()">
      @for (cat of categories; track cat.id; let i = $index) {
        <button type="button" class="stat cq-anim-host cq-enter" [style.--i]="i" [style.--tone]="look(cat.id).tone"
                [class.active]="selectedCategory === cat.id" [attr.aria-pressed]="selectedCategory === cat.id"
                (click)="selectCategory(cat.id)"
                (pointermove)="show($event, cat.label, cat.subtext + ' · ' + cat.count + ' controls · ' + cat.man_days_percent + '% of effort')"
                (focus)="show($event, cat.label, cat.subtext + ' · ' + cat.count + ' controls · ' + cat.man_days_percent + '% of effort')" (blur)="hide()">
          <span class="st-head">
            <span class="ico"><cq-icon [name]="look(cat.id).icon" [size]="16" /></span>
            <span class="st-label">{{ cat.label }}</span>
          </span>
          <span class="st-num">
            <span class="cq-metric num" [cqCountUp]="cat.man_days"></span>
            <span class="unit">man-days</span>
          </span>
          <span class="meta">
            <span class="cq-chip"><b class="num">{{ cat.gaps }}</b>&nbsp;gaps</span>
            <span class="cq-chip cost" [attr.title]="'Capex + Opex: ' + cat.cost_formatted">{{ cat.cost_formatted }}</span>
          </span>
        </button>
      }
    </div>
    ${C_TIP}
  `,
  styles: [C_BASE + `
    .top { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: var(--cq-s2); }
    .badges { display: flex; flex-wrap: wrap; gap: 6px; margin: var(--cq-s3) 0 var(--cq-s4); }
    .badges b { color: var(--cq-text); font-weight: 700; }
    .chip-accent b { color: inherit; }
    .grid { display: grid; gap: var(--cq-s3); grid-template-columns: 1fr; }
    @container w2 (min-width: 420px) { .grid { grid-template-columns: 1fr 1fr; } }
    @container w2 (min-width: 960px) { .grid { grid-template-columns: repeat(4, 1fr); } }
    .stat { position: relative; display: flex; flex-direction: column; gap: var(--cq-s3); text-align: left; padding: var(--cq-s4); overflow: hidden;
      border-radius: 16px; border: 1px solid var(--cq-border); background: var(--cq-surface-2); color: var(--cq-text); cursor: pointer;
      transition: border-color var(--cq-d-base) var(--cq-ease), background-color var(--cq-d-base) var(--cq-ease), transform var(--cq-d-base) var(--cq-ease-spring); }
    .stat::before { content: ""; position: absolute; inset: 0 auto 0 0; width: 3px; background: var(--tone); opacity: .5; transition: opacity var(--cq-d-base) var(--cq-ease); }
    .stat:hover { border-color: var(--cq-border-strong); transform: translateY(-2px); }
    .stat.active { border-color: color-mix(in oklab, var(--tone) 55%, transparent); background: color-mix(in oklab, var(--tone) 9%, var(--cq-surface-2)); }
    .stat.active::before { opacity: 1; }
    .st-head { display: flex; align-items: center; gap: 8px; }
    .ico { display: inline-grid; place-items: center; width: 28px; height: 28px; border-radius: 50%; color: var(--tone); background: color-mix(in oklab, var(--tone) 15%, transparent); }
    .st-label { font: var(--cq-text-title); }
    .st-num { display: flex; align-items: baseline; gap: 6px; }
    .st-num .cq-metric { color: var(--tone); }
    .unit { font: var(--cq-text-small); color: var(--cq-text-3); }
    .meta { display: flex; flex-wrap: wrap; gap: 6px; }
    .meta b { color: var(--cq-text); font-weight: 700; }
    .cost { color: var(--cq-text); }
  `],
})
export class C2RoadmapByEffortComponent extends CTippable {
  private readonly res = endpoint<Payload>('roadmap-by-effort');
  protected readonly categories: EffortCategory[] = Array.isArray(this.res?.categories) ? this.res.categories : [];
  protected readonly totalCount = this.res?.totalCount || 0;
  protected readonly totalManDays = this.res?.totalManDays || 0;
  protected readonly totalGaps = this.res?.totalGaps || 0;
  protected selectedCategory = 'quick-wins';
  protected domain = '';
  protected tech = '';

  protected look(id: string) { return LOOK[id] ?? { tone: 'var(--cq-accent)', icon: 'grid' }; }
  protected selectCategory(id: string): void { this.selectedCategory = id; }
  /** Legacy re-requested the API with domain/tech params; the mock returns the same payload, so no client-side filtering. */
  protected onScope(s: CScope): void { this.domain = s.domain; this.tech = s.tech; }
}
