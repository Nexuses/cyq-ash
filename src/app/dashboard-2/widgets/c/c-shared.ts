import { ChangeDetectionStrategy, Component, EventEmitter, Input, Output, signal } from '@angular/core';
import { CyqIconComponent } from '../../../ui/cyq-icon.component';
import { endpoint } from '../../dash2.model';

/* ------------------------------------------------------------------ */
/* Group C shared bits: hover tooltip, scope selector, common styles   */
/* ------------------------------------------------------------------ */

export interface CTip { x: number; y: number; title: string; text: string }

/** Minimal hover-tooltip state (renders with C_TIP). */
export abstract class CTippable {
  readonly tip = signal<CTip | null>(null);
  show(e: PointerEvent | MouseEvent | FocusEvent, title: string, text: string): void {
    if (e instanceof FocusEvent) {
      const r = (e.target as HTMLElement).getBoundingClientRect();
      this.tip.set({ x: r.left + r.width / 2, y: r.top, title, text });
      return;
    }
    this.tip.set({ x: e.clientX, y: e.clientY, title, text });
  }
  hide(): void { this.tip.set(null); }
}

export const C_TIP = `
  @if (tip(); as t) {
    <div class="cq-tooltip" role="tooltip" [style.left.px]="t.x" [style.top.px]="t.y"><strong>{{ t.title }}</strong>{{ t.text }}</div>
  }`;

/** Base styles every group-C body shares. Skill tiers (L1/L2/L3) are not risk, so they use the accent series. */
export const C_BASE = `
  :host { display: block; min-width: 0; color: var(--cq-text); font: var(--cq-text-body);
    --sk-l1: var(--cq-accent-2); --sk-l2: var(--cq-accent); --sk-l3: var(--cq-accent-3); }
  .num { font-variant-numeric: tabular-nums; }
  .well { background: var(--cq-surface-2); border: 1px solid var(--cq-border); border-radius: var(--cq-r-inner); }
  .eyebrow { font: var(--cq-text-label); letter-spacing: .08em; text-transform: uppercase; color: var(--cq-text-3); }
  .chip-good { color: var(--cq-good); background: var(--cq-good-soft); border-color: color-mix(in oklab, var(--cq-good) 30%, transparent); }
  .chip-bad { color: var(--cq-critical); background: var(--cq-critical-soft); border-color: color-mix(in oklab, var(--cq-critical) 30%, transparent); }
  .chip-accent { color: var(--cq-accent); background: var(--cq-accent-soft); border-color: color-mix(in oklab, var(--cq-accent) 30%, transparent); }
  .cq-chip { height: auto; min-height: 22px; padding: 3px 9px; white-space: nowrap; }
  .sk { display: inline-grid; place-items: center; min-width: 26px; height: 20px; padding: 0 6px; border-radius: var(--cq-r-chip);
    font: var(--cq-text-label); letter-spacing: .04em; color: var(--sk); background: color-mix(in oklab, var(--sk) 16%, transparent);
    border: 1px solid color-mix(in oklab, var(--sk) 34%, transparent); }
  .sk.l1, .seg-l1 { --sk: var(--sk-l1); }
  .sk.l2, .seg-l2 { --sk: var(--sk-l2); }
  .sk.l3, .seg-l3 { --sk: var(--sk-l3); }
  .cq-seg button:focus-visible, button:focus-visible, select:focus-visible, input:focus-visible, [tabindex]:focus-visible {
    outline: 2px solid var(--cq-accent); outline-offset: 2px; }
  @keyframes c-grow-x { from { transform: scaleX(0); } }
  @keyframes c-grow-y { from { transform: scaleY(0); } }
`;

/** Resourcing bar (L1/L2/L3) used by the planning cards. */
export const C_TBAR_STYLES = `
  .tbar { display: flex; gap: 3px; height: 12px; border-radius: var(--cq-r-pill); overflow: hidden; background: var(--cq-surface-3); }
  .tbar > span { background: var(--sk); min-width: 0; transform-origin: left; animation: c-grow-x var(--cq-d-draw) var(--cq-ease) both; transition: filter var(--cq-d-fast) var(--cq-ease); }
  .tbar > span:hover { filter: brightness(1.15); }
  .tleg { display: flex; flex-wrap: wrap; gap: 4px 14px; margin-top: 8px; font: var(--cq-text-data); color: var(--cq-text-2); }
  .tleg span { display: inline-flex; align-items: center; gap: 6px; }
  .tleg i { width: 8px; height: 8px; border-radius: 3px; background: var(--sk); }
  .tleg b { color: var(--cq-text); font-weight: 600; }
`;

/* ------------------------------------------------------------------ */
/* Scope selector — replaces the legacy app-cyq-scope-dropdown          */
/* Same options (domain-hierarchy payload) and the same emitted value.  */
/* ------------------------------------------------------------------ */
interface HierTech { tech: string; label: string; total_controls: number }
interface HierDomain { domain: string; total_controls: number; technologies: HierTech[] }

export interface CScope { domain: string; tech: string; label: string }

@Component({
  selector: 'cq-c-scope',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CyqIconComponent],
  template: `
    <label class="scope cq-anim-host">
      <cq-icon name="filter" [size]="14" />
      <span class="sr">Scope</span>
      <select (change)="pick($any($event.target).value)" aria-label="Domain or technology scope">
        <option value="||" [selected]="value === '||'">All domains · {{ total }} controls</option>
        @for (d of hierarchy; track d.domain) {
          <optgroup [label]="d.domain">
            <option [value]="d.domain + '||'" [selected]="value === d.domain + '||'">All {{ d.domain }} · {{ d.total_controls }}</option>
            @for (t of d.technologies; track t.tech) {
              <option [value]="d.domain + '||' + t.tech" [selected]="value === d.domain + '||' + t.tech">{{ t.label }} · {{ t.total_controls }}</option>
            }
          </optgroup>
        }
      </select>
      <cq-icon name="chevron-down" [size]="14" />
    </label>
  `,
  styles: [`
    :host { display: inline-block; min-width: 0; max-width: 100%; }
    .scope { position: relative; display: inline-flex; align-items: center; gap: 8px; height: 32px; padding: 0 10px 0 12px; max-width: 100%;
      border-radius: var(--cq-r-pill); border: 1px solid var(--cq-border); background: var(--cq-surface-2); color: var(--cq-text-2);
      transition: border-color var(--cq-d-fast) var(--cq-ease), background-color var(--cq-d-fast) var(--cq-ease); }
    .scope:hover { border-color: var(--cq-border-strong); background: var(--cq-surface-3); color: var(--cq-text); }
    .scope:focus-within { outline: 2px solid var(--cq-accent); outline-offset: 2px; }
    select { appearance: none; -webkit-appearance: none; border: 0; background: transparent; color: var(--cq-text); font: var(--cq-text-small); font-weight: 600;
      min-width: 0; max-width: 260px; text-overflow: ellipsis; cursor: pointer; padding: 0; outline: none; }
    select option, select optgroup { background: var(--cq-surface-solid); color: var(--cq-text); }
    .sr { position: absolute; width: 1px; height: 1px; overflow: hidden; clip: rect(0 0 0 0); }
  `],
})
export class CScopeSelectComponent {
  @Input() domain = '';
  @Input() tech = '';
  @Output() scopeChanged = new EventEmitter<CScope>();

  protected readonly hierarchy: HierDomain[] = (endpoint<{ hierarchy: HierDomain[] }>('domain-hierarchy')?.hierarchy) ?? [];
  protected readonly total = this.hierarchy.reduce((s, d) => s + (d.total_controls || 0), 0);

  protected get value(): string { return `${this.domain || ''}||${this.tech || ''}`; }

  /** Mirrors CyqScopeDropdownComponent.selectScope(): domain only → label = domain; tech → label = tech label. */
  protected pick(v: string): void {
    const [dom, tech] = v.split('||');
    this.domain = dom; this.tech = tech;
    let label = 'All Domains & Technologies';
    if (dom && !tech) label = dom;
    else if (dom && tech) label = this.hierarchy.find(d => d.domain === dom)?.technologies.find(t => t.tech === tech)?.label || tech;
    this.scopeChanged.emit({ domain: dom, tech, label });
  }
}
