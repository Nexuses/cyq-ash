import { ChangeDetectionStrategy, Component, EventEmitter, Input, Output } from '@angular/core';
import { CyqIconComponent } from '../../../ui/cyq-icon.component';
import { endpoint } from '../../../dashboard-2/dash2.model';

/** Dashboard 3 · group 2 shared helpers (tooltips inside the widget host, compact scope picker). */

export interface G2Tip { x: number; y: number; title: string; text: string }

/** Tooltip anchored at a client point, converted to host-relative coords and clamped inside the host. */
export function g2TipAt(host: HTMLElement, clientX: number, clientY: number, title: string, text: string): G2Tip {
  const r = host.getBoundingClientRect();
  return { x: Math.max(80, Math.min(r.width - 80, clientX - r.left)), y: Math.max(40, clientY - r.top), title, text };
}

/** Tooltip anchored above an element (keyboard focus / hover on an element). */
export function g2TipAbove(host: HTMLElement, el: Element, title: string, text: string): G2Tip {
  const e = el.getBoundingClientRect();
  return g2TipAt(host, e.left + e.width / 2, e.top, title, text);
}

export const G2_TIP_CSS = `
  .g2-tip {
    position: absolute; z-index: 40; pointer-events: none; max-width: 280px; white-space: normal;
    transform: translate(-50%, calc(-100% - 10px));
    padding: 7px 10px; border-radius: 10px; background: var(--cq-surface-solid); color: var(--cq-text-2);
    border: 1px solid var(--cq-border-strong); box-shadow: 0 12px 30px -12px rgba(0,0,0,.45); font: var(--cq-text-data);
    animation: cq-fade var(--cq-d-fast) var(--cq-ease);
  }
  .g2-tip strong { display: block; margin-bottom: 2px; font: 600 12px/1.3 var(--cq-font-sans); color: var(--cq-text); }
`;

export function fmtInt(n: number): string { return Math.round(n).toLocaleString('en-US'); }
export function fmtMoney(n: number): string {
  if (!n) return '$0';
  if (n >= 1e6) return `$${(n / 1e6).toFixed(2)}M`;
  if (n >= 1e3) return `$${Math.round(n / 1e3).toLocaleString('en-US')}k`;
  return `$${n}`;
}

const TECH_LABEL: Record<string, string> = {
  ActiveDirectory: 'Active Directory', IAM: 'Identity & Access (IAM)', WAF: 'Web App Firewall (WAF)', AppSec: 'Application Security',
  EndpointSecurity: 'Endpoint Protection / EDR', EmailSec: 'Secure Email Gateway', DataSec: 'Data Security & DLP', SecMon: 'Security Monitoring (SIEM)',
  VM: 'Vulnerability Management', NGFW: 'NGFW / Firewall', VPN: 'VPN / Remote Access', RoutersSwitches: 'Routers & Switches', AntiMalware: 'Anti-Malware & EDR',
  Microsegmentation: 'Microsegmentation', SWG: 'SWG / ADC Gateway', NAC: 'NAC / 802.1X', IPS: 'IPS / Threat Prevention', Wireless: 'Wireless & Wi-Fi', SDWAN: 'SD-WAN & Edge',
};
/** Human label for a technology key (same labels as the client's threat radar). */
export function g2TechLabel(k: string): string { return TECH_LABEL[k] || k.replace(/([A-Z])/g, ' $1').trim(); }

export interface G2Scope { domain: string; tech: string; label: string }
interface HierarchyTech { tech: string; label: string; total_controls: number }
interface HierarchyDomain { domain: string; total_controls: number; technologies: HierarchyTech[] }

/**
 * Compact scope picker: same options and payload as the client's scope dropdown
 * (All · All <domain> · <technology>) from the `domain-hierarchy` endpoint, as a native select.
 */
@Component({
  selector: 'cq-g2-scope',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CyqIconComponent],
  template: `
    <label class="scope cq-anim-host" [title]="label()">
      <cq-icon name="filter" [size]="13" />
      <select [value]="value()" (change)="pick($any($event.target).value)" aria-label="Filter by domain or technology">
        <option value="">All domains</option>
        @for (d of hierarchy; track d.domain) {
          <optgroup [label]="d.domain">
            <option [value]="'D::' + d.domain">All {{ d.domain }}</option>
            @for (t of d.technologies; track t.tech) { <option [value]="'T::' + d.domain + '::' + t.tech">{{ t.label }}</option> }
          </optgroup>
        }
      </select>
      <cq-icon name="chevron-down" [size]="11" class="chev" />
    </label>
  `,
  styles: [`
    :host { display: inline-flex; min-width: 0; max-width: 100%; }
    .scope { position: relative; display: inline-flex; align-items: center; gap: 6px; min-width: 0; max-width: 100%; height: 30px; padding: 0 10px;
             border-radius: var(--cq-r-pill); background: var(--cq-surface-2); border: 1px solid var(--cq-border); color: var(--cq-text-3);
             transition: border-color var(--cq-d-fast) var(--cq-ease), background-color var(--cq-d-fast) var(--cq-ease); }
    .scope:hover { border-color: var(--cq-border-strong); background: var(--cq-surface-3); }
    .scope:focus-within { outline: 2px solid var(--cq-accent); outline-offset: 2px; }
    select { appearance: none; -webkit-appearance: none; border: 0; background: transparent; color: var(--cq-text); font: var(--cq-text-small); font-weight: 600;
             padding: 0 16px 0 0; min-width: 0; max-width: 200px; text-overflow: ellipsis; cursor: pointer; outline: none; }
    select option, select optgroup { background: var(--cq-surface-solid); color: var(--cq-text); }
    .chev { position: absolute; right: 9px; pointer-events: none; }
  `],
})
export class G2ScopeComponent {
  @Input() domain = '';
  @Input() tech = '';
  @Output() scopeChanged = new EventEmitter<G2Scope>();
  protected readonly hierarchy: HierarchyDomain[] = endpoint<{ hierarchy: HierarchyDomain[] }>('domain-hierarchy')?.hierarchy ?? [];

  protected value(): string { return this.domain && this.tech ? `T::${this.domain}::${this.tech}` : this.domain ? `D::${this.domain}` : ''; }
  protected label(): string {
    if (!this.domain) return 'All domains';
    if (!this.tech) return `All ${this.domain}`;
    return this.hierarchy.find(d => d.domain === this.domain)?.technologies.find(t => t.tech === this.tech)?.label ?? this.tech;
  }
  protected pick(v: string): void {
    let domain = '', tech = '', label = 'All domains';
    if (v.startsWith('D::')) { domain = v.slice(3); label = `All ${domain}`; }
    else if (v.startsWith('T::')) {
      const [, d, t] = v.split('::');
      domain = d; tech = t;
      label = this.hierarchy.find(x => x.domain === d)?.technologies.find(x => x.tech === t)?.label || t;
    }
    this.domain = domain; this.tech = tech;
    this.scopeChanged.emit({ domain, tech, label });
  }
}
