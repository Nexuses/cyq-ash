import { ChangeDetectionStrategy, Component, EventEmitter, Input, Output } from '@angular/core';
import { CyqIconComponent } from '../../ui/cyq-icon.component';

/**
 * Compact pager for group C lists and tables: "1–8 of 19" with previous / next.
 * Keeps a widget at a fixed height inside its builder card (no inner scroll areas), while every row stays reachable.
 * Renders nothing when everything fits on one page.
 */
@Component({
  selector: 'cq-c-pager',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CyqIconComponent],
  template: `
    @if (total > size) {
      <nav class="pg" [attr.aria-label]="label">
        <span class="txt num">{{ from }}–{{ to }} <span class="of">of</span> {{ total }}</span>
        <button type="button" class="b" (click)="go(page - 1)" [disabled]="page === 0" aria-label="Previous page">
          <cq-icon name="chevron-right" [size]="13" class="flip" />
        </button>
        <button type="button" class="b" (click)="go(page + 1)" [disabled]="page >= pages - 1" aria-label="Next page">
          <cq-icon name="chevron-right" [size]="13" />
        </button>
      </nav>
    }
  `,
  styles: [`
    :host { display: contents; }
    .pg { display: inline-flex; align-items: center; gap: 4px; font: var(--cq-text-data); color: var(--cq-text-3); }
    .txt { margin-right: 4px; white-space: nowrap; color: var(--cq-text-2); font-variant-numeric: tabular-nums; }
    .of { color: var(--cq-text-3); }
    .b { display: inline-grid; place-items: center; width: 26px; height: 26px; padding: 0; border: 1px solid var(--cq-border);
      border-radius: var(--cq-r-chip); background: var(--cq-surface-2); color: var(--cq-text-2); cursor: pointer;
      transition: border-color var(--cq-d-fast) var(--cq-ease), color var(--cq-d-fast) var(--cq-ease); }
    .b:hover:not(:disabled) { border-color: var(--cq-border-strong); color: var(--cq-text); }
    .b:disabled { opacity: .4; cursor: default; }
    .b:focus-visible { outline: 2px solid var(--cq-accent); outline-offset: 2px; }
    .flip { transform: rotate(180deg); }
  `],
})
export class CPagerComponent {
  /** Zero-based page index. */
  @Input() page = 0;
  @Input() size = 8;
  @Input() total = 0;
  @Input() label = 'Pages';
  @Output() pageChange = new EventEmitter<number>();

  protected get pages(): number { return Math.max(1, Math.ceil(this.total / this.size)); }
  protected get from(): number { return this.total ? this.page * this.size + 1 : 0; }
  protected get to(): number { return Math.min(this.total, (this.page + 1) * this.size); }
  protected go(p: number): void {
    const next = Math.max(0, Math.min(this.pages - 1, p));
    if (next !== this.page) { this.page = next; this.pageChange.emit(next); }
  }
}

/** Slice helper for a zero-based page. */
export function pageSlice<T>(rows: readonly T[], page: number, size: number): T[] {
  const last = Math.max(0, Math.ceil(rows.length / size) - 1);
  const p = Math.min(Math.max(0, page), last);
  return rows.slice(p * size, p * size + size);
}
