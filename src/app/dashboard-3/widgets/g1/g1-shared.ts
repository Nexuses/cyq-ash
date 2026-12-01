import { ChangeDetectionStrategy, Component, EventEmitter, Output, computed, signal } from '@angular/core';
import { CyqIconComponent } from '../../../ui/cyq-icon.component';
import { endpoint } from '../../../dashboard-2/dash2.model';

/* Dashboard 3 · group 1 shared helpers (visual-first widgets). */

export interface G1Tip { x: number; y: number; title: string; text: string }

/** Tooltip anchored inside `host` (absolute). Pointer events use the cursor; keyboard focus uses the target's top centre. */
export function g1Tip(host: HTMLElement, ev: Event, title: string, text: string): G1Tip {
  const r = host.getBoundingClientRect();
  let x: number, y: number;
  if (ev instanceof PointerEvent && ev.pointerType !== '' && (ev.clientX || ev.clientY)) {
    x = ev.clientX - r.left; y = ev.clientY - r.top;
  } else {
    const t = (ev.currentTarget ?? ev.target) as Element;
    const b = t.getBoundingClientRect();
    x = b.left + b.width / 2 - r.left; y = b.top - r.top;
  }
  const pad = Math.min(130, r.width / 2);
  return { x: Math.max(pad, Math.min(r.width - pad, x)), y: Math.max(8, y), title, text };
}

/** Shared tooltip CSS: absolutely positioned inside the widget host. */
export const G1_TIP_CSS = `
  .g1-tip { position: absolute; z-index: 30; pointer-events: none; transform: translate(-50%, calc(-100% - 12px)); width: max-content; max-width: 260px;
    padding: 7px 10px; border-radius: var(--cq-r-chip); background: var(--cq-surface-solid); border: 1px solid var(--cq-border-strong);
    box-shadow: 0 12px 28px -14px rgba(0,0,0,.55); font: var(--cq-text-data); color: var(--cq-text-2); animation: cq-fade var(--cq-d-fast) var(--cq-ease); }
  .g1-tip strong { display: block; font: 600 12px/1.3 var(--cq-font-sans); color: var(--cq-text); margin-bottom: 2px; }
`;

/** Coverage band → semantic tone (≥70 good, 50–69 medium, <50 high). */
export function covTone(coverage: number, applicable = true): string {
  if (!applicable) return 'var(--cq-surface-3)';
  return coverage >= 70 ? 'var(--cq-good)' : coverage >= 50 ? 'var(--cq-medium)' : 'var(--cq-high)';
}

/** Mitigation states (removed / partial / unmitigated) → semantic tones. */
export const STATE_TONE = { removed: 'var(--cq-good)', partial: 'var(--cq-medium)', unmitigated: 'var(--cq-critical)' } as const;

const norm = (s: string) => (s || '').toLowerCase().replace(/[^a-z0-9]/g, '');
/** Loose name match between a scope tech (key or label) and a display name. */
export function techMatches(name: string, key: string, label: string): boolean {
  const n = norm(name), k = norm(key), l = norm(label);
  if (!n) return false;
  return (!!k && (n === k || n.includes(k) || k.includes(n))) || (!!l && (n === l || n.includes(l) || l.includes(n)));
}

/* ------------------------------------------------------------------ */
/* Scope selector: same domain-hierarchy data and {domain, tech} event */
/* as the client scope dropdown, compact pill form.                     */
/* ------------------------------------------------------------------ */
export interface G1Scope { domain: string; tech: string; label: string }
interface HierTech { tech: string; label: string; total_controls: number }
interface HierDomain { domain: string; total_controls: number; technologies: HierTech[] }

@Component({
  selector: 'cq-g1-scope',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CyqIconComponent],
  template: `
    <label class="scope cq-anim-host" [title]="'Scope: ' + label()">
      <cq-icon name="filter" [size]="13" />
      <select [value]="value()" (change)="pick($any($event.target).value)" aria-label="Scope: domain or technology">
        <option value="|">All domains</option>
        @for (d of hierarchy; track d.domain) {
          <optgroup [label]="d.domain">
            <option [value]="d.domain + '|'">All {{ d.domain }}</option>
            @for (t of d.technologies; track t.tech) { <option [value]="d.domain + '|' + t.tech">{{ t.label }}</option> }
          </optgroup>
        }
      </select>
      <span class="count" [attr.aria-label]="count() + ' controls in scope'">{{ count().toLocaleString('en-US') }}</span>
      <cq-icon name="chevron-down" [size]="13" class="chev" />
    </label>
  `,
  styles: [`
    :host { display: inline-flex; min-width: 0; max-width: 100%; }
    .scope { display: inline-flex; align-items: center; gap: 6px; min-width: 0; max-width: 100%; height: 30px; padding: 0 8px 0 10px; border-radius: var(--cq-r-pill);
             background: var(--cq-surface-2); border: 1px solid var(--cq-border); color: var(--cq-text-3); cursor: pointer;
             transition: border-color var(--cq-d-fast) var(--cq-ease), background-color var(--cq-d-fast) var(--cq-ease); }
    .scope:hover { border-color: var(--cq-border-strong); }
    .scope:focus-within { outline: 2px solid var(--cq-accent); outline-offset: 2px; }
    select { appearance: none; -webkit-appearance: none; border: 0; background: transparent; color: var(--cq-text); font: var(--cq-text-small); font-weight: 600;
             min-width: 0; max-width: 170px; text-overflow: ellipsis; outline: none; cursor: pointer; }
    select option, select optgroup { background: var(--cq-surface-solid); color: var(--cq-text); }
    .count { font: var(--cq-text-data); font-weight: 600; font-variant-numeric: tabular-nums; color: var(--cq-accent); background: var(--cq-accent-soft); padding: 2px 6px; border-radius: var(--cq-r-pill); }
    .chev { pointer-events: none; }
  `],
})
export class G1ScopeComponent {
  @Output() scopeChanged = new EventEmitter<G1Scope>();
  protected readonly hierarchy: HierDomain[] = endpoint<{ hierarchy: HierDomain[] }>('domain-hierarchy')?.hierarchy ?? [];
  private readonly total = this.hierarchy.reduce((s, d) => s + (d.total_controls || 0), 0);
  private readonly d = signal('');
  private readonly t = signal('');
  protected readonly value = computed(() => `${this.d()}|${this.t()}`);
  protected readonly label = computed(() => {
    const d = this.d(), t = this.t();
    if (!d) return 'All domains';
    if (!t) return `All ${d}`;
    return this.hierarchy.find(x => x.domain === d)?.technologies.find(x => x.tech === t)?.label || t;
  });
  protected readonly count = computed(() => {
    const d = this.d(), t = this.t();
    if (!d) return this.total;
    const dom = this.hierarchy.find(x => x.domain === d);
    if (!dom) return 0;
    return t ? dom.technologies.find(x => x.tech === t)?.total_controls || 0 : dom.total_controls;
  });
  protected pick(v: string): void {
    const [dom, tech] = v.split('|');
    this.d.set(dom); this.t.set(tech);
    this.scopeChanged.emit({ domain: dom, tech, label: this.label() });
  }
}
