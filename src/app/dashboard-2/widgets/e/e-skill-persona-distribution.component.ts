import { ChangeDetectionStrategy, Component, ElementRef, computed, inject, signal } from '@angular/core';
import { DecimalPipe } from '@angular/common';
import { CountUpDirective } from '../../../ui/interaction.directives';
import { endpoint } from '../../dash2.model';
import { E_BASE_STYLES, E_TIP_STYLES, E_TIP_TEMPLATE, ETipCtl, arcDash, arcOffset } from './e-shared';

interface SkillRow { skill: string; count: number; pct: number; tone: string }

/** Legacy L1/L2/L3 colours (#10b981 / #38bdf8 / #a855f7) mapped to tokens. */
const TONES: Record<string, string> = { L1: 'var(--cq-good)', L2: 'var(--cq-accent-2)', L3: 'var(--cq-accent)' };

/**
 * Legacy: cyq-skill-persona-tag-distribution. Counts open gaps (/executive-dashboard/open-gaps) by skill tier,
 * exactly like the legacy loadData(): 'L1' → L1, 'L3' → L3, anything else → L2.
 */
@Component({
  selector: 'e-skill-persona-distribution',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CountUpDirective, DecimalPipe],
  template: `
    <div class="root" (pointerleave)="tips.hide(); hover.set(null)">
      <span class="cq-label">Resource allocation</span>
      <div class="content">
        <div class="chart">
          <svg viewBox="0 0 200 200" class="donut" role="img" [attr.aria-label]="totalGaps() + ' open gaps by skill tier'">
            <circle cx="100" cy="100" r="76" class="track" />
            @for (r of rows(); track r.skill; let i = $index) {
              <circle cx="100" cy="100" r="76" class="arc" [style.--i]="i"
                [class.on]="hover() === i" [class.dim]="hover() !== null && hover() !== i"
                [attr.stroke]="r.tone" [attr.stroke-dasharray]="dash(r.count)" [attr.stroke-dashoffset]="offset(i)"
                (pointerenter)="hover.set(i)" (pointermove)="tip($event, r)" />
            }
          </svg>
          <div class="core">
            @if (active(); as a) {
              <span class="cq-metric-sm num">{{ a.count | number }}</span>
              <span class="cl">{{ a.skill }} gaps</span>
            } @else {
              <span class="cq-metric-sm num" [cqCountUp]="totalGaps()"></span>
              <span class="cl">Open gaps</span>
            }
          </div>
        </div>

        <table class="tbl">
          <thead><tr><th scope="col">Tier</th><th scope="col" class="r">Share</th><th scope="col" class="r">Gaps</th></tr></thead>
          <tbody>
            @for (r of rows(); track r.skill; let i = $index) {
              <tr tabindex="0" [style.--tone]="r.tone" [class.on]="hover() === i"
                  (pointerenter)="hover.set(i)" (focus)="hover.set(i)" (blur)="hover.set(null)">
                <td><span class="tier"><span class="dot"></span>{{ r.skill }}</span></td>
                <td class="r"><strong class="num">{{ r.pct }}%</strong></td>
                <td class="r num muted">{{ r.count | number }} gaps</td>
              </tr>
            }
          </tbody>
        </table>
      </div>
      ${E_TIP_TEMPLATE}
    </div>
  `,
  styles: [E_BASE_STYLES + E_TIP_STYLES + `
    .content { display: grid; grid-template-columns: 1fr; gap: var(--cq-s4); align-items: center; flex: 1; }
    .chart { position: relative; width: min(190px, 100%); aspect-ratio: 1; margin: 0 auto; }
    .donut { width: 100%; height: 100%; transform: rotate(-90deg); overflow: visible; }
    .track { fill: none; stroke: var(--cq-surface-3); stroke-width: 20; }
    .arc { fill: none; stroke-width: 20; transition: stroke-width var(--cq-d-base) var(--cq-ease-spring), opacity var(--cq-d-base) var(--cq-ease);
           animation: arc-in var(--cq-d-draw) var(--cq-ease) both; animation-delay: calc(var(--i) * 120ms); }
    @keyframes arc-in { from { opacity: 0; stroke-width: 0; } }
    .arc.on { stroke-width: 28; }
    .arc.dim { opacity: .3; }
    .core { position: absolute; inset: 0; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 4px; pointer-events: none; }
    .core .cq-metric-sm { color: var(--cq-text); }
    .cl { font: var(--cq-text-label); letter-spacing: .06em; text-transform: uppercase; color: var(--cq-text-3); }

    .tbl { width: 100%; border-collapse: collapse; font: var(--cq-text-small); }
    th { font: var(--cq-text-label); letter-spacing: .08em; text-transform: uppercase; color: var(--cq-text-3); text-align: left; padding: 0 10px 6px; border-bottom: 1px solid var(--cq-border); }
    td { padding: 9px 10px; border-bottom: 1px solid var(--cq-border); color: var(--cq-text-2); }
    tr:last-child td { border-bottom: 0; }
    tbody tr { outline: none; transition: background-color var(--cq-d-fast) var(--cq-ease); }
    tbody tr:hover, tbody tr.on { background: var(--cq-surface-2); }
    tbody tr:focus-visible { outline: 2px solid var(--cq-accent); outline-offset: -2px; }
    .r { text-align: right; }
    .tier { display: inline-flex; align-items: center; gap: 8px; font: var(--cq-text-label); color: var(--cq-text); letter-spacing: .06em; }
    .dot { width: 10px; height: 10px; border-radius: 3px; background: var(--tone); }
    td strong { color: var(--cq-text); font-weight: 700; }
    .muted { font: var(--cq-text-data); color: var(--cq-text-3); }

    @container w2 (min-width: 460px) { .content { grid-template-columns: minmax(150px, 190px) 1fr; } }
    @container w2 (min-width: 900px) { .content { grid-template-columns: 280px 1fr; gap: var(--cq-s8); } .chart { width: 280px; } }
  `],
})
export class ESkillPersonaDistributionComponent {
  private readonly el = inject(ElementRef<HTMLElement>);
  protected readonly tips = new ETipCtl();
  private readonly circumference = 2 * Math.PI * 76;

  protected readonly totalGaps = signal(0);
  protected readonly rows = signal<SkillRow[]>([]);
  protected readonly hover = signal<number | null>(null);
  protected readonly active = computed(() => { const i = this.hover(); return i === null ? null : this.rows()[i]; });

  constructor() { this.loadData(); }

  private loadData(): void {
    const res = endpoint<any>('open-gaps');
    const gaps: Array<{ skill?: string }> = res && res.gaps ? res.gaps : [];
    const counts: Record<string, number> = { L1: 0, L2: 0, L3: 0 };
    for (const g of gaps) {
      const sk = String(g.skill || '').trim().toUpperCase();
      if (sk.includes('L1')) counts['L1']++;
      else if (sk.includes('L3')) counts['L3']++;
      else counts['L2']++;
    }
    const totalGaps = gaps.length || (counts['L1'] + counts['L2'] + counts['L3']);
    this.totalGaps.set(totalGaps);
    const tot = totalGaps || 1;
    this.rows.set((['L1', 'L2', 'L3'] as const).map(k => ({
      skill: k, count: counts[k], pct: Math.round((counts[k] / tot) * 1000) / 10, tone: TONES[k],
    })));
  }

  protected dash(v: number): string { return arcDash(v, this.totalGaps(), this.circumference); }
  protected offset(i: number): number { return arcOffset(this.rows().map(r => r.count), i, this.totalGaps(), this.circumference); }
  protected tip(e: PointerEvent, r: SkillRow): void {
    this.tips.show(e, (this.el.nativeElement as HTMLElement).querySelector('.root') as HTMLElement, r.skill,
      `${r.count.toLocaleString('en-US')} gaps · ${r.pct}%`);
  }
}
