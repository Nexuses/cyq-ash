import {
  ChangeDetectionStrategy, Component, ElementRef, EventEmitter, HostListener, Input, Output, computed, inject, signal,
} from '@angular/core';
import { CyqIconComponent } from '../../../ui/cyq-icon.component';
import { endpoint } from '../../dash2.model';

/* ------------------------------------------------------------------ */
/* Shared helpers for group E (posture breakdowns)                     */
/* ------------------------------------------------------------------ */

export interface ETip { x: number; y: number; title: string; text: string }

/**
 * Hover tooltip positioned relative to the widget root (not the viewport): the glass card uses
 * backdrop-filter, which makes `position: fixed` resolve against the card, so we stay absolute.
 */
export class ETipCtl {
  readonly tip = signal<ETip | null>(null);
  show(e: MouseEvent | PointerEvent, root: HTMLElement, title: string, text: string): void {
    const r = root.getBoundingClientRect();
    const x = Math.min(Math.max(e.clientX - r.left, 90), Math.max(90, r.width - 90));
    this.tip.set({ x, y: e.clientY - r.top, title, text });
  }
  hide(): void { this.tip.set(null); }
}

/** Template + styles for ETipCtl. The widget root needs `position: relative`. */
export const E_TIP_TEMPLATE = `
  @if (tips.tip(); as t) {
    <div class="e-tip" role="tooltip" [style.left.px]="t.x" [style.top.px]="t.y"><strong>{{ t.title }}</strong>{{ t.text }}</div>
  }`;

export const E_TIP_STYLES = `
  .e-tip {
    position: absolute; z-index: 30; pointer-events: none;
    padding: 7px 10px; border-radius: var(--cq-r-chip);
    background: var(--cq-surface-solid); color: var(--cq-text);
    border: 1px solid var(--cq-border-strong);
    box-shadow: 0 12px 30px -10px rgba(0,0,0,.45);
    font: var(--cq-text-data); font-variant-numeric: tabular-nums;
    transform: translate(-50%, calc(-100% - 12px));
    white-space: nowrap; animation: cq-fade var(--cq-d-fast) var(--cq-ease);
  }
  .e-tip strong { font: var(--cq-text-small); font-weight: 700; display: block; margin-bottom: 2px; }
`;

/** Common base styles for every group E widget body. */
export const E_BASE_STYLES = `
  :host { display: block; min-width: 0; height: 100%; }
  .root { position: relative; display: flex; flex-direction: column; gap: var(--cq-s3); min-width: 0; height: 100%; }
  .num { font-variant-numeric: tabular-nums; }
  button:focus-visible, [tabindex]:focus-visible { outline: 2px solid var(--cq-accent); outline-offset: 2px; }
  @media (prefers-reduced-motion: reduce) {
    *, *::before, *::after { animation-duration: 1ms !important; animation-delay: 0ms !important; transition-duration: 1ms !important; }
  }
`;

/**
 * Legacy pass-rate colour (getBarColor): 100% → green, 0% → red, anything else → brand blue.
 * Mapped to tokens: good / critical / accent.
 */
export function passTone(value: number): string {
  if (value === 100) return 'var(--cq-good)';
  if (value === 0) return 'var(--cq-critical)';
  return 'var(--cq-accent)';
}

/** Donut arc helpers ported from the legacy components (stroke-dasharray / offset on a circle). */
export function arcDash(value: number, total: number, circumference: number): string {
  if (!total) return `0 ${circumference}`;
  const arc = (value / total) * circumference;
  return `${arc} ${circumference - arc}`;
}
export function arcOffset(values: number[], index: number, total: number, circumference: number): number {
  if (!total) return 0;
  return -values.slice(0, index).reduce((sum, v) => sum + (v / total) * circumference, 0);
}

/* ------------------------------------------------------------------ */
/* Scope picker — port of legacy cyq-scope-dropdown                    */
/* ------------------------------------------------------------------ */

export interface ETechNode { tech: string; label: string; total_controls: number }
export interface EDomainNode { domain: string; total_controls: number; technologies: ETechNode[] }
export interface EScope { domain: string; tech: string; label: string }

/** Same hierarchy the legacy WidgetScopeService loaded from /executive-dashboard/domain-hierarchy. */
export function domainHierarchy(): EDomainNode[] {
  const res = endpoint<{ hierarchy: EDomainNode[] }>('domain-hierarchy');
  return Array.isArray(res?.hierarchy) ? res.hierarchy : [];
}

/**
 * Trigger button + in-place sheet. The sheet overlays the nearest positioned ancestor
 * (the widget `.root`), so it never escapes or gets clipped by the glass card.
 */
@Component({
  selector: 'e-scope-picker',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CyqIconComponent],
  template: `
    <button type="button" class="trigger cq-anim-host" (click)="toggle($event)" [attr.aria-expanded]="open()"
            aria-haspopup="dialog" [title]="'Current scope: ' + displayLabel()">
      <cq-icon name="filter" [size]="14" />
      <span class="pre">Scope</span>
      <span class="val">{{ displayLabel() }}</span>
      @if (displayCount() > 0) { <span class="badge num">{{ displayCount() }}</span> }
      <cq-icon name="chevron-down" [size]="14" />
    </button>

    @if (open()) {
      <div class="sheet" role="dialog" aria-label="Choose scope" (click)="$event.stopPropagation()" (keydown)="onKey($event)">
        <div class="sheet-head">
          <span class="cq-label">Choose scope</span>
          <span class="sp"></span>
          <button type="button" class="cq-btn is-icon cq-anim-host" (click)="open.set(false)" aria-label="Close scope picker"><cq-icon name="close" [size]="14" /></button>
        </div>
        <label class="search">
          <cq-icon name="search" [size]="14" />
          <input #q type="text" [value]="query()" (input)="query.set(q.value)" placeholder="Search domain or technology..." aria-label="Search domain or technology" />
          @if (query()) { <button type="button" class="clear" (click)="query.set('')" aria-label="Clear search"><cq-icon name="close" [size]="12" /></button> }
        </label>
        <div class="tree">
          @if (showRoot()) {
            <button type="button" class="node root" [class.on]="!domain && !tech" (click)="select('', '')">
              <span class="ind"></span><span class="t">All Domains (All Technologies)</span>
              @if (totalAll() > 0) { <span class="badge num">{{ totalAll() }}</span> }
            </button>
          }
          @for (d of filtered(); track d.domain) {
            <div class="group">
              <button type="button" class="node dom" [class.on]="domain === d.domain && !tech" (click)="select(d.domain, '')">
                <cq-icon name="layers" [size]="14" /><span class="t">All {{ d.domain }}</span>
                <span class="badge num">{{ d.total_controls }}</span>
              </button>
              @for (t of d.technologies; track t.tech) {
                <button type="button" class="node tech" [class.on]="domain === d.domain && tech === t.tech" (click)="select(d.domain, t.tech, t.label)">
                  <span class="bullet"></span><span class="t">{{ t.label }}</span>
                  <span class="code">{{ t.tech }}</span><span class="badge num">{{ t.total_controls }}</span>
                </button>
              }
            </div>
          }
          @if (!filtered().length && !showRoot()) { <p class="empty">No matching domains or technologies found.</p> }
        </div>
      </div>
    }
  `,
  styles: [`
    :host { display: inline-flex; min-width: 0; max-width: 100%; }
    .num { font-variant-numeric: tabular-nums; }
    .trigger {
      display: inline-flex; align-items: center; gap: 6px; min-width: 0; max-width: 100%;
      height: 30px; padding: 0 10px; border-radius: var(--cq-r-pill);
      border: 1px solid var(--cq-border); background: var(--cq-surface-2); color: var(--cq-text-2);
      font: var(--cq-text-small); cursor: pointer;
      transition: background-color var(--cq-d-fast) var(--cq-ease), border-color var(--cq-d-fast) var(--cq-ease), color var(--cq-d-fast) var(--cq-ease);
    }
    .trigger:hover, .trigger[aria-expanded="true"] { background: var(--cq-surface-3); color: var(--cq-text); border-color: var(--cq-border-strong); }
    .trigger:focus-visible { outline: 2px solid var(--cq-accent); outline-offset: 2px; }
    .pre { font: var(--cq-text-label); letter-spacing: .08em; text-transform: uppercase; color: var(--cq-text-3); }
    .val { color: var(--cq-text); font-weight: 600; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; min-width: 0; }
    .badge { font: var(--cq-text-data); font-weight: 600; padding: 1px 7px; border-radius: var(--cq-r-pill); background: var(--cq-accent-soft); color: var(--cq-accent); }

    .sheet {
      position: absolute; inset: 0; z-index: 40; display: flex; flex-direction: column; gap: var(--cq-s2);
      padding: var(--cq-s3); border-radius: var(--cq-r-inner);
      background: var(--cq-surface-solid); border: 1px solid var(--cq-border-strong);
      box-shadow: 0 24px 50px -24px rgba(0,0,0,.55);
      animation: sheet-in var(--cq-d-base) var(--cq-ease) both; min-height: 240px;
    }
    @keyframes sheet-in { from { opacity: 0; transform: translateY(-6px); } }
    .sheet-head { display: flex; align-items: center; gap: var(--cq-s2); }
    .sp { flex: 1; }
    .search {
      display: flex; align-items: center; gap: 8px; height: 34px; padding: 0 10px;
      border-radius: var(--cq-r-chip); background: var(--cq-surface-2); border: 1px solid var(--cq-border); color: var(--cq-text-3);
    }
    .search:focus-within { border-color: var(--cq-accent); }
    .search input { flex: 1; min-width: 0; border: 0; outline: 0; background: transparent; color: var(--cq-text); font: var(--cq-text-body); }
    .search input::placeholder { color: var(--cq-text-3); }
    .clear { display: inline-grid; place-items: center; width: 22px; height: 22px; border: 0; border-radius: 50%; background: var(--cq-surface-3); color: var(--cq-text-2); cursor: pointer; }
    .tree { flex: 1; min-height: 0; overflow: auto; display: flex; flex-direction: column; gap: 2px; padding-right: 2px; }
    .group { display: flex; flex-direction: column; gap: 1px; margin-top: 4px; }
    .node {
      display: flex; align-items: center; gap: 8px; width: 100%; min-height: 34px; padding: 6px 10px;
      border: 1px solid transparent; border-radius: var(--cq-r-chip); background: transparent;
      color: var(--cq-text-2); font: var(--cq-text-small); text-align: left; cursor: pointer;
      transition: background-color var(--cq-d-fast) var(--cq-ease), color var(--cq-d-fast) var(--cq-ease);
    }
    .node:hover { background: var(--cq-surface-2); color: var(--cq-text); }
    .node:focus-visible { outline: 2px solid var(--cq-accent); outline-offset: -2px; }
    .node.on { background: var(--cq-accent-soft); color: var(--cq-text); border-color: color-mix(in srgb, var(--cq-accent) 35%, transparent); }
    .node .t { flex: 1; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
    .dom { color: var(--cq-text); font-weight: 600; }
    .tech { padding-left: 28px; }
    .ind, .bullet { width: 7px; height: 7px; border-radius: 50%; flex: none; background: var(--cq-border-strong); }
    .on .ind, .on .bullet { background: var(--cq-accent); }
    .code { font: var(--cq-text-data); color: var(--cq-text-3); }
    .empty { padding: var(--cq-s4); text-align: center; color: var(--cq-text-3); font: var(--cq-text-small); }
    @container w2 (max-width: 420px) { .code { display: none; } .pre { display: none; } }
  `],
})
export class EScopePickerComponent {
  private readonly host = inject(ElementRef<HTMLElement>);
  @Input() domain = '';
  @Input() tech = '';
  @Input() allowAllDomains = true;
  @Output() scopeChanged = new EventEmitter<EScope>();

  protected readonly hierarchy = domainHierarchy();
  protected readonly open = signal(false);
  protected readonly query = signal('');

  protected readonly totalAll = computed(() => this.hierarchy.reduce((s, d) => s + (d.total_controls || 0), 0));
  protected readonly showRoot = computed(() => {
    if (!this.allowAllDomains) return false;
    const q = this.query().toLowerCase();
    if (!q) return true;
    return 'all domains'.includes(q) || 'all technologies'.includes(q);
  });
  protected readonly filtered = computed<EDomainNode[]>(() => {
    const q = this.query().trim().toLowerCase();
    if (!q) return this.hierarchy;
    return this.hierarchy
      .map(dom => {
        if (dom.domain.toLowerCase().includes(q)) return dom;
        const techs = dom.technologies.filter(t => t.label.toLowerCase().includes(q) || t.tech.toLowerCase().includes(q));
        return techs.length ? { ...dom, technologies: techs } : null;
      })
      .filter((d): d is EDomainNode => d !== null);
  });

  protected displayLabel(): string {
    if (!this.domain && !this.tech) return 'All Domains';
    if (this.domain && !this.tech) return this.domain;
    const d = this.hierarchy.find(x => x.domain === this.domain);
    return d?.technologies.find(t => t.tech === this.tech)?.label || this.tech;
  }
  protected displayCount(): number {
    if (!this.domain && !this.tech) return this.totalAll();
    const d = this.hierarchy.find(x => x.domain === this.domain);
    if (!d) return 0;
    if (!this.tech) return d.total_controls;
    return d.technologies.find(t => t.tech === this.tech)?.total_controls || 0;
  }

  protected toggle(e: Event): void {
    e.stopPropagation();
    this.open.update(v => !v);
    if (this.open()) {
      this.query.set('');
      queueMicrotask(() => (this.host.nativeElement as HTMLElement).querySelector<HTMLInputElement>('.search input')?.focus());
    }
  }
  protected select(domain: string, tech: string, techLabel?: string): void {
    this.open.set(false);
    let label = 'All Domains (All Technologies)';
    if (domain && !tech) label = `All ${domain}`;
    else if (domain && tech) label = techLabel || tech;
    this.scopeChanged.emit({ domain, tech, label });
  }
  protected onKey(e: KeyboardEvent): void {
    if (e.key === 'Escape') {
      e.stopPropagation(); // keep the frame's full-screen open
      this.open.set(false);
      (this.host.nativeElement as HTMLElement).querySelector<HTMLButtonElement>('.trigger')?.focus();
    }
  }

  @HostListener('document:click', ['$event'])
  protected onDocClick(e: MouseEvent): void {
    if (this.open() && !(this.host.nativeElement as HTMLElement).contains(e.target as Node)) this.open.set(false);
  }
}
