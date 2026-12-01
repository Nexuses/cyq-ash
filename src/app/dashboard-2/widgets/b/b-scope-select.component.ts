import { ChangeDetectionStrategy, Component, EventEmitter, Input, Output } from '@angular/core';
import { CyqIconComponent } from '../../../ui/cyq-icon.component';
import { endpoint } from '../../dash2.model';

export interface BScope { domain: string; tech: string; label: string }

interface HierarchyTech { tech: string; label: string; total_controls: number }
interface HierarchyDomain { domain: string; total_controls: number; technologies: HierarchyTech[] }

/**
 * Group B scope picker. Same options and same emitted payload as the legacy
 * `app-cyq-scope-dropdown` (All · All <domain> · <technology>), drawn as a native select
 * so it is keyboard- and touch-friendly. Data: the same `domain-hierarchy` payload.
 */
@Component({
  selector: 'cq-b-scope',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CyqIconComponent],
  template: `
    <label class="scope cq-anim-host" [title]="currentLabel()">
      <cq-icon name="filter" [size]="14" />
      <span class="sr">Scope</span>
      <select [value]="value()" (change)="pick($any($event.target).value)" aria-label="Domain or technology scope">
        <option value="">All Domains (All Technologies)</option>
        @for (d of hierarchy; track d.domain) {
          <optgroup [label]="d.domain + ' · ' + d.total_controls">
            <option [value]="'D::' + d.domain">All {{ d.domain }}</option>
            @for (t of d.technologies; track t.tech) {
              <option [value]="'T::' + d.domain + '::' + t.tech">{{ t.label }} ({{ t.total_controls }})</option>
            }
          </optgroup>
        }
      </select>
      <cq-icon name="chevron-down" [size]="12" class="chev" />
    </label>
  `,
  styles: [`
    :host { display: inline-flex; min-width: 0; max-width: 100%; }
    .scope {
      position: relative; display: inline-flex; align-items: center; gap: 6px; min-width: 0; max-width: 100%;
      height: 32px; padding: 0 10px; border-radius: var(--cq-r-pill);
      background: var(--cq-surface-2); border: 1px solid var(--cq-border); color: var(--cq-text-2);
      transition: border-color var(--cq-d-fast) var(--cq-ease), background-color var(--cq-d-fast) var(--cq-ease);
    }
    .scope:hover { border-color: var(--cq-border-strong); background: var(--cq-surface-3); color: var(--cq-text); }
    .scope:focus-within { outline: 2px solid var(--cq-accent); outline-offset: 2px; }
    select {
      appearance: none; -webkit-appearance: none; border: 0; background: transparent; color: var(--cq-text);
      font: var(--cq-text-small); font-weight: 600; padding: 0 16px 0 0; min-width: 0; max-width: 240px;
      text-overflow: ellipsis; cursor: pointer; outline: none;
    }
    select option, select optgroup { background: var(--cq-surface-solid); color: var(--cq-text); }
    .chev { position: absolute; right: 10px; pointer-events: none; color: var(--cq-text-3); }
    .sr { position: absolute; width: 1px; height: 1px; overflow: hidden; clip: rect(0 0 0 0); }
  `],
})
export class BScopeSelectComponent {
  @Input() domain = '';
  @Input() tech = '';
  @Output() scopeChanged = new EventEmitter<BScope>();

  protected readonly hierarchy: HierarchyDomain[] = endpoint<{ hierarchy: HierarchyDomain[] }>('domain-hierarchy')?.hierarchy ?? [];

  protected value(): string {
    if (this.domain && this.tech) return `T::${this.domain}::${this.tech}`;
    if (this.domain) return `D::${this.domain}`;
    return '';
  }

  protected currentLabel(): string {
    if (!this.domain && !this.tech) return 'All Domains (All Technologies)';
    if (this.domain && !this.tech) return `All ${this.domain}`;
    const d = this.hierarchy.find(x => x.domain === this.domain);
    return d?.technologies.find(t => t.tech === this.tech)?.label ?? this.tech;
  }

  /** Mirrors legacy CyqScopeDropdownComponent.selectScope(). */
  protected pick(v: string): void {
    let dom = '', tech = '', label = 'All Domains (All Technologies)';
    if (v.startsWith('D::')) { dom = v.slice(3); label = `All ${dom}`; }
    else if (v.startsWith('T::')) {
      const [, d, t] = v.split('::');
      dom = d; tech = t;
      label = this.hierarchy.find(x => x.domain === d)?.technologies.find(x => x.tech === t)?.label || t;
    }
    this.domain = dom; this.tech = tech;
    this.scopeChanged.emit({ domain: dom, tech, label });
  }
}
