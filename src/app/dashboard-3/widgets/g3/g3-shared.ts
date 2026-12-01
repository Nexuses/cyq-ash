import { ChangeDetectionStrategy, Component, ElementRef, EventEmitter, Input, Output, inject, signal } from '@angular/core';
import { CyqIconComponent } from '../../../ui/cyq-icon.component';
import { endpoint } from '../../../dashboard-2/dash2.model';

/* ------------------------------------------------------------------ */
/* Dashboard 3 · group 3 shared bits: quadrant look, tooltip, scope.   */
/* ------------------------------------------------------------------ */

export type G3Quad = 'qw' | 'bb' | 'lh' | 'bg';

/**
 * One quadrant language across the four planning widgets.
 * Quick Wins / Big Bets are high-risk (good = act now, critical = heavy lift),
 * Low-Hanging is low-risk light effort (low), Backlog is deferred (neutral).
 */
export const G3_QUAD: Record<G3Quad, { name: string; short: string; icon: string; tone: string; sub: string }> = {
  qw: { name: 'Quick Wins', short: 'QW', icon: 'bolt', tone: 'var(--cq-good)', sub: 'Low effort · high risk' },
  bb: { name: 'Big Bets', short: 'BB', icon: 'target', tone: 'var(--cq-critical)', sub: 'High effort · high risk' },
  lh: { name: 'Low-Hanging', short: 'LH', icon: 'check', tone: 'var(--cq-low)', sub: 'Low effort · low risk' },
  bg: { name: 'Backlog', short: 'BG', icon: 'calendar', tone: 'var(--cq-text-3)', sub: 'High effort · low risk' },
};

/** Skill tiers are not risk: accent series (same mapping as Dashboard 2 group C). */
export const G3_SKILL = { l1: 'var(--cq-accent-2)', l2: 'var(--cq-accent)', l3: 'var(--cq-accent-3)' } as const;

export const fmtInt = (v: number) => Math.round(v || 0).toLocaleString('en-US');
export const fmt1 = (v: number) => (Math.round((v || 0) * 10) / 10).toLocaleString('en-US');

/* ------------------------------------------------------------------ */
/* Tooltip positioned absolutely inside the widget host                */
/* ------------------------------------------------------------------ */
export interface G3Tip { x: number; y: number; title: string; text: string }

export abstract class G3Tippable {
  protected readonly hostEl = inject(ElementRef<HTMLElement>);
  readonly tip = signal<G3Tip | null>(null);
  show(e: PointerEvent | FocusEvent | MouseEvent, title: string, text: string): void {
    const host = (this.hostEl.nativeElement as HTMLElement).getBoundingClientRect();
    let cx: number, cy: number;
    if (e instanceof PointerEvent || (e instanceof MouseEvent && e.clientX)) { cx = e.clientX; cy = e.clientY; }
    else { const r = (e.target as HTMLElement).getBoundingClientRect(); cx = r.left + r.width / 2; cy = r.top; }
    const x = Math.max(70, Math.min(host.width - 70, cx - host.left));
    this.tip.set({ x, y: Math.max(36, cy - host.top), title, text });
  }
  hide(): void { this.tip.set(null); }
}

export const G3_TIP = `
  @if (tip(); as t) {
    <div class="g3-tip" role="tooltip" [style.left.px]="t.x" [style.top.px]="t.y"><strong>{{ t.title }}</strong>{{ t.text }}</div>
  }`;

/** Base CSS every group-3 body shares. */
export const G3_CSS = `
  :host { position: relative; display: block; min-width: 0; color: var(--cq-text); font: var(--cq-text-body); }
  .num { font-variant-numeric: tabular-nums; }
  .eyebrow { font: var(--cq-text-label); letter-spacing: .08em; text-transform: uppercase; color: var(--cq-text-3); }
  .well { background: var(--cq-surface-2); border-radius: var(--cq-r-inner); }
  button { font: inherit; color: inherit; }
  button:focus-visible, select:focus-visible, input:focus-visible, [tabindex]:focus-visible { outline: 2px solid var(--cq-accent); outline-offset: 2px; }
  .g3-tip { position: absolute; z-index: 20; pointer-events: none; transform: translate(-50%, calc(-100% - 10px)); white-space: nowrap;
    padding: 6px 9px; border-radius: 9px; background: var(--cq-surface-solid); border: 1px solid var(--cq-border-strong);
    box-shadow: 0 10px 24px -12px rgba(0,0,0,.5); font: var(--cq-text-data); color: var(--cq-text-2); animation: cq-fade var(--cq-d-fast) var(--cq-ease); }
  .g3-tip strong { display: block; font: 600 12px/1.3 var(--cq-font-sans); color: var(--cq-text); }
  .pill { display: inline-flex; align-items: center; gap: 4px; height: 20px; padding: 0 7px; border-radius: var(--cq-r-pill); white-space: nowrap;
    font: var(--cq-text-data); font-weight: 600; color: var(--tone, var(--cq-text-2)); background: color-mix(in srgb, var(--tone, var(--cq-text-3)) 13%, transparent); }
  .more { align-self: flex-start; display: inline-flex; align-items: center; gap: 6px; height: 28px; padding: 0 12px; border-radius: var(--cq-r-pill);
    border: 1px dashed var(--cq-border-strong); background: transparent; color: var(--cq-text-2); font: var(--cq-text-small); font-weight: 600; cursor: pointer;
    transition: color var(--cq-d-fast) var(--cq-ease), border-color var(--cq-d-fast) var(--cq-ease); }
  .more:hover { color: var(--cq-text); border-color: var(--cq-accent); }
  .more cq-icon { transition: transform var(--cq-d-base) var(--cq-ease); }
  .more.open cq-icon { transform: rotate(180deg); }
  @keyframes g3-grow-x { from { transform: scaleX(0); } }
  @keyframes g3-grow-y { from { transform: scaleY(0); } }
  @keyframes g3-in { from { opacity: 0; transform: translateY(-4px); } }
`;

/* ------------------------------------------------------------------ */
/* Compact scope selector (domain-hierarchy payload, legacy semantics) */
/* ------------------------------------------------------------------ */
interface HierTech { tech: string; label: string; total_controls?: number }
interface HierDomain { domain: string; total_controls?: number; technologies: HierTech[] }

export interface G3Scope { domain: string; tech: string; label: string }

@Component({
  selector: 'cq-g3-scope',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CyqIconComponent],
  template: `
    <label class="scope cq-anim-host" [class.on]="!!domain">
      <cq-icon name="filter" [size]="13" />
      <select (change)="pick($any($event.target).value)" aria-label="Filter by domain or technology">
        <option value="||" [selected]="value === '||'">All domains</option>
        @for (d of hierarchy; track d.domain) {
          <optgroup [label]="d.domain">
            <option [value]="d.domain + '||'" [selected]="value === d.domain + '||'">All {{ d.domain }}</option>
            @for (t of d.technologies; track t.tech) {
              <option [value]="d.domain + '||' + t.tech" [selected]="value === d.domain + '||' + t.tech">{{ t.label }}</option>
            }
          </optgroup>
        }
      </select>
      <cq-icon name="chevron-down" [size]="12" />
    </label>
  `,
  styles: [`
    :host { display: inline-block; min-width: 0; max-width: 100%; }
    .scope { display: inline-flex; align-items: center; gap: 6px; height: 28px; padding: 0 9px 0 10px; max-width: 100%;
      border-radius: var(--cq-r-pill); border: 1px solid var(--cq-border); background: var(--cq-surface-2); color: var(--cq-text-3);
      transition: border-color var(--cq-d-fast) var(--cq-ease), color var(--cq-d-fast) var(--cq-ease); }
    .scope:hover { border-color: var(--cq-border-strong); color: var(--cq-text); }
    .scope.on { border-color: color-mix(in srgb, var(--cq-accent) 45%, transparent); color: var(--cq-accent); }
    .scope:focus-within { outline: 2px solid var(--cq-accent); outline-offset: 2px; }
    select { appearance: none; -webkit-appearance: none; border: 0; background: transparent; color: var(--cq-text); font: var(--cq-text-small); font-weight: 600;
      min-width: 0; max-width: 190px; text-overflow: ellipsis; cursor: pointer; padding: 0; outline: none; }
    select option, select optgroup { background: var(--cq-surface-solid); color: var(--cq-text); }
  `],
})
export class G3ScopeComponent {
  @Input() domain = '';
  @Input() tech = '';
  @Output() scopeChanged = new EventEmitter<G3Scope>();
  protected readonly hierarchy: HierDomain[] = endpoint<{ hierarchy: HierDomain[] }>('domain-hierarchy')?.hierarchy ?? [];
  protected get value(): string { return `${this.domain || ''}||${this.tech || ''}`; }
  protected pick(v: string): void {
    const [domain, tech] = v.split('||');
    this.domain = domain; this.tech = tech;
    let label = 'All domains';
    if (domain && !tech) label = domain;
    else if (domain && tech) label = this.hierarchy.find(d => d.domain === domain)?.technologies.find(t => t.tech === tech)?.label || tech;
    this.scopeChanged.emit({ domain, tech, label });
  }
}
