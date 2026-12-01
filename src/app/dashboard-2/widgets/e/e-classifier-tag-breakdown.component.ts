import { ChangeDetectionStrategy, Component, ElementRef, inject } from '@angular/core';
import { DecimalPipe } from '@angular/common';
import { E_BASE_STYLES, E_TIP_STYLES, E_TIP_TEMPLATE, ETipCtl } from './e-shared';

interface TreemapBlock { label: string; value: string; col: string; row: string; tone: string; count?: number; /** compact 3-column layout */ col3: string }

/**
 * Legacy: cyq-classifier-tag-breakdown. The legacy widget ships these six blocks as constants
 * (no endpoint); values and grid spans are copied unchanged, gradients mapped to theme tokens.
 */
const BLOCKS: TreemapBlock[] = [
  { label: 'Technology', value: '91%', col: 'span 3', row: 'span 2', tone: 'var(--cq-accent)', count: 2843, col3: 'span 2' },
  { label: 'Process', value: '9%', col: 'span 2', row: 'span 1', tone: 'var(--cq-accent-2)', count: 281, col3: 'span 1' },
  { label: 'Policy', value: '1%', col: 'span 1', row: 'span 1', tone: 'var(--cq-text-3)', count: 31, col3: 'span 1' },
  { label: 'Prevent', value: '61%', col: 'span 2', row: 'span 2', tone: 'var(--cq-good)', count: 1906, col3: 'span 2' },
  { label: 'Detect', value: '24%', col: 'span 1', row: 'span 2', tone: 'var(--cq-accent-3)', count: 750, col3: 'span 1' },
  { label: 'Recover', value: '15%', col: 'span 3', row: 'span 1', tone: 'var(--cq-high)', count: 468, col3: 'span 3' },
];

@Component({
  selector: 'e-classifier-tag-breakdown',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [DecimalPipe],
  template: `
    <div class="root" (pointerleave)="tips.hide()">
      <div class="intro">
        <span class="cq-label">Fine-grained taxonomy</span>
        <p>Control type (top) and defense capability (bottom), share of tagged controls.</p>
      </div>
      <div class="treemap">
        @for (b of blocks; track b.label; let i = $index) {
          <div class="cell" tabindex="0" [style.--tone]="b.tone" [style.--i]="i"
               [style.--col]="b.col" [style.--row]="b.row" [style.--col3]="b.col3"
               [attr.aria-label]="b.label + ' ' + b.value + (b.count ? ', ' + b.count + ' controls' : '')"
               (pointermove)="tip($event, b)">
            <div class="top">
              <strong>{{ b.label }}</strong>
              @if (b.count) { <span class="badge num">{{ b.count | number }} controls</span> }
            </div>
            <span class="val num">{{ b.value }}</span>
          </div>
        }
      </div>
      ${E_TIP_TEMPLATE}
    </div>
  `,
  styles: [E_BASE_STYLES + E_TIP_STYLES + `
    .intro { display: flex; flex-direction: column; gap: 4px; }
    .intro p { margin: 0; font: var(--cq-text-small); color: var(--cq-text-3); }
    .treemap { flex: 1; display: grid; grid-template-columns: repeat(2, 1fr); grid-auto-rows: minmax(78px, auto); gap: 6px; }
    /* Narrow: legacy spans would overflow 2 columns, so blocks flow one per cell */
    .cell {
      position: relative; display: flex; flex-direction: column; justify-content: space-between; gap: 8px;
      padding: 12px; border-radius: var(--cq-r-inner); min-width: 0; overflow: hidden; cursor: default; outline: none;
      background: linear-gradient(135deg, color-mix(in srgb, var(--tone) 30%, transparent), color-mix(in srgb, var(--tone) 12%, transparent));
      border: 1px solid color-mix(in srgb, var(--tone) 40%, transparent);
      animation: cq-rise 550ms var(--cq-ease) both; animation-delay: calc(var(--i) * 70ms);
      transition: transform var(--cq-d-base) var(--cq-ease-spring), border-color var(--cq-d-fast) var(--cq-ease), box-shadow var(--cq-d-base) var(--cq-ease);
    }
    .cell::after { content: ""; position: absolute; left: 0; top: 0; bottom: 0; width: 3px; background: var(--tone); }
    .cell:hover, .cell:focus-visible { transform: translateY(-2px); border-color: var(--tone); box-shadow: 0 12px 24px -16px var(--tone); }
    .cell:focus-visible { outline: 2px solid var(--cq-accent); outline-offset: 2px; }
    .top { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 4px 8px; }
    .top strong { font: var(--cq-text-small); font-weight: 700; color: var(--cq-text); }
    .badge { font: var(--cq-text-data); color: var(--cq-text-2); padding: 2px 7px; border-radius: var(--cq-r-pill); background: var(--cq-surface-2); border: 1px solid var(--cq-border); white-space: nowrap; }
    .val { font: var(--cq-text-metric-sm); letter-spacing: -.01em; color: var(--cq-text); }

    /* Compact card: 3-column treemap keeping the same reading order */
    @container w2 (min-width: 280px) {
      .treemap { grid-template-columns: repeat(3, 1fr); grid-auto-rows: minmax(84px, 1fr); }
      .cell { grid-column: var(--col3); }
      .cell:nth-child(1) { grid-row: span 2; }
    }
    @container w2 (max-width: 559px) { .badge { white-space: normal; } }
    /* Wide card / full screen: the legacy 6-column treemap spans */
    @container w2 (min-width: 560px) {
      .treemap { grid-template-columns: repeat(6, 1fr); }
      .cell, .cell:nth-child(1) { grid-column: var(--col); grid-row: var(--row); }
    }
    @container w2 (min-width: 900px) {
      .treemap { grid-auto-rows: minmax(150px, 1fr); }
      .val { font: var(--cq-text-metric); }
    }
  `],
})
export class EClassifierTagBreakdownComponent {
  private readonly el = inject(ElementRef<HTMLElement>);
  protected readonly tips = new ETipCtl();
  protected readonly blocks = BLOCKS;

  protected tip(e: PointerEvent, b: TreemapBlock): void {
    this.tips.show(e, (this.el.nativeElement as HTMLElement).querySelector('.root') as HTMLElement, b.label,
      b.value + (b.count ? ` · ${b.count.toLocaleString('en-US')} controls` : ''));
  }
}
