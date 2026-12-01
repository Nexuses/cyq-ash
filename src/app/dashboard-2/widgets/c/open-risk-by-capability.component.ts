import { ChangeDetectionStrategy, Component } from '@angular/core';
import { CountUpDirective } from '../../../ui/interaction.directives';
import { endpoint } from '../../dash2.model';
import { C_BASE, C_TIP, CScopeSelectComponent, CScope, CTippable } from './c-shared';

interface CapabilitySplitItem {
  key: string; domain: string; technology: string; now: number; budget: number; gapsNow: number; gapsBudget: number;
  l1: number; l2: number; l3: number; capex: string; opex: string;
  initiatives: { title: string; type: 'free' | 'budget'; riskPct: number; cost: string; description: string }[];
}

/**
 * Legacy: open-risk-by-capability-widget.component.ts — free to fix vs needs budget.
 * Data: endpoint('detect-capability-summary').items (replaces the legacy baseline list, exactly as the legacy fetch did).
 */
@Component({
  selector: 'cq-c-open-risk-by-capability',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CountUpDirective, CScopeSelectComponent],
  template: `
    <div class="top">
      <div class="intro">
        <span class="badge"><span class="pulse"></span>Capital &amp; operational allocation</span>
        <p class="desc">Detect capability split (Preventive-only, Detective, Visibility): open risk remediable in-house at zero additional Capex versus initiatives that need capital budget.</p>
      </div>
      <cq-c-scope [domain]="selectedDomain" [tech]="selectedTech === 'All' ? '' : selectedTech" (scopeChanged)="onScope($event)" />
    </div>

    <div class="twin">
      <article class="hero free">
        <div class="hh"><span class="dot"></span><span class="eyebrow tone">In-house immediate</span></div>
        <div class="ht">Free to fix</div>
        <div class="hm"><span class="cq-metric num"><span [cqCountUp]="totalFreePct"></span>%</span><span class="sub">of open risk</span></div>
        <p class="hd">Achievable with existing engineering team, active licences &amp; configuration tuning.</p>
        <div class="chips">
          <span class="cq-chip chip-good num">{{ totalFreeGaps }} gaps</span>
          <span class="cq-chip chip-good num">{{ totalFreeMd }} man-days</span>
          <span class="cq-chip chip-good">$0 Capex</span>
        </div>
      </article>
      <article class="hero bud">
        <div class="hh"><span class="dot"></span><span class="eyebrow tone">Capital required</span></div>
        <div class="ht">Needs budget</div>
        <div class="hm"><span class="cq-metric num"><span [cqCountUp]="totalBudgetPct"></span>%</span><span class="sub">of open risk</span></div>
        <p class="hd">Requires new hardware, software licences, architectural redesign or vendor consulting.</p>
        <div class="chips">
          <span class="cq-chip chip-bad num">{{ totalBudgetGaps }} gaps</span>
          <span class="cq-chip chip-bad num">{{ totalBudgetMd }} man-days</span>
          <span class="cq-chip chip-bad num">{{ totalCapexStr }} Capex</span>
          <span class="cq-chip chip-bad num">{{ totalOpexStr }} Opex</span>
        </div>
      </article>
    </div>

    <section class="chart well">
      <header class="ch">
        <span class="cq-card-title">Open risk by detect capability</span>
        <div class="leg">
          <span><i class="lg-free"></i>Free to fix</span>
          <span><i class="lg-bud"></i>Needs budget</span>
          <span><i class="lg-track cq-hatch"></i>Unallocated base</span>
        </div>
      </header>

      <div class="rows" (pointerleave)="hide()">
        @for (item of filteredCapabilities; track item.key) {
          <div class="row">
            <span class="cap" [attr.title]="item.key">{{ item.key }}</span>
            <div class="track cq-hatch">
              <div class="sn" tabindex="0" [style.width.%]="getNowWidth(item)"
                   (pointermove)="show($event, item.key + ' · Free to fix', item.now + '% open risk · ' + item.gapsNow + ' gaps')"
                   (focus)="show($event, item.key + ' · Free to fix', item.now + '% open risk · ' + item.gapsNow + ' gaps')" (blur)="hide()">
                @if (getNowWidth(item) >= 14) { <span class="st">{{ item.now }}%</span> }
              </div>
              <div class="sb" tabindex="0" [style.width.%]="getBudgetWidth(item)"
                   (pointermove)="show($event, item.key + ' · Needs budget', item.budget + '% open risk · ' + item.gapsBudget + ' gaps')"
                   (focus)="show($event, item.key + ' · Needs budget', item.budget + '% open risk · ' + item.gapsBudget + ' gaps')" (blur)="hide()">
                @if (getBudgetWidth(item) >= 14) { <span class="st">{{ item.budget }}%</span> }
              </div>
            </div>
            <span class="val"><b class="num">{{ item.gapsNow + item.gapsBudget }}</b><span class="eyebrow">open gaps</span></span>
          </div>
        } @empty {
          <div class="empty">No capability records for this scope.</div>
        }
      </div>
    </section>
    ${C_TIP}
  `,
  styles: [C_BASE + `
    .top { display: flex; flex-wrap: wrap; align-items: flex-start; justify-content: space-between; gap: var(--cq-s3); margin-bottom: var(--cq-s3); }
    .intro { flex: 1 1 280px; min-width: 0; }
    .badge { display: inline-flex; align-items: center; gap: 7px; padding: 3px 10px; border-radius: var(--cq-r-pill);
      font: var(--cq-text-label); letter-spacing: .08em; text-transform: uppercase; color: var(--cq-accent-2);
      background: color-mix(in oklab, var(--cq-accent-2) 12%, transparent); border: 1px solid color-mix(in oklab, var(--cq-accent-2) 30%, transparent); }
    .pulse { position: relative; width: 7px; height: 7px; border-radius: 50%; background: var(--cq-accent-2); }
    .pulse::after { content: ""; position: absolute; inset: 0; border-radius: 50%; background: var(--cq-accent-2); animation: cq-ping 1.8s var(--cq-ease) infinite; }
    .desc { margin: 8px 0 0; font: var(--cq-text-small); color: var(--cq-text-3); max-width: 720px; }
    .twin { display: grid; gap: var(--cq-s3); grid-template-columns: 1fr; }
    @container w2 (min-width: 640px) { .twin { grid-template-columns: 1fr 1fr; } }
    .hero { --tone: var(--cq-good); padding: var(--cq-s4); border-radius: var(--cq-r-inner); border: 1px solid color-mix(in oklab, var(--tone) 30%, var(--cq-border));
      background: linear-gradient(135deg, color-mix(in oklab, var(--tone) 10%, transparent), var(--cq-surface-2) 70%); }
    .hero.bud { --tone: var(--cq-critical); }
    .hh { display: flex; align-items: center; gap: 8px; }
    .dot { width: 8px; height: 8px; border-radius: 50%; background: var(--tone); box-shadow: 0 0 10px var(--tone); }
    .tone { color: var(--tone); }
    .ht { font: var(--cq-text-title); margin-top: var(--cq-s2); }
    .hm { display: flex; align-items: baseline; gap: 8px; margin-top: 2px; }
    .hm .cq-metric { color: var(--tone); }
    .sub { font: var(--cq-text-small); color: var(--cq-text-3); }
    .hd { margin: 6px 0 var(--cq-s2); font: var(--cq-text-small); color: var(--cq-text-2); }
    .chips { display: flex; flex-wrap: wrap; gap: 6px; }

    .chart { margin-top: var(--cq-s3); padding: var(--cq-s3) var(--cq-s4); }
    .ch { display: flex; flex-wrap: wrap; justify-content: space-between; align-items: center; gap: var(--cq-s2); margin-bottom: var(--cq-s2); }
    .leg { display: flex; flex-wrap: wrap; gap: 12px; font: var(--cq-text-data); color: var(--cq-text-2); }
    .leg span { display: inline-flex; align-items: center; gap: 6px; }
    .leg i { width: 10px; height: 10px; border-radius: 3px; }
    .lg-free { background: var(--cq-good); } .lg-bud { background: var(--cq-critical); } .lg-track { border: 1px solid var(--cq-border-strong); }
    .rows { display: grid; gap: 8px; }
    .row { display: grid; grid-template-columns: 1fr; gap: 6px; padding: 10px; border-radius: var(--cq-r-chip); transition: background-color var(--cq-d-fast) var(--cq-ease); }
    .row:hover { background: var(--cq-surface-2); }
    @container w2 (min-width: 600px) { .row { grid-template-columns: minmax(160px, 30%) 1fr 96px; align-items: center; gap: var(--cq-s3); } }
    .cap { font: var(--cq-text-small); font-weight: 600; color: var(--cq-text); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
    .track { display: flex; height: 26px; border-radius: var(--cq-r-chip); overflow: hidden; border: 1px solid var(--cq-border); }
    .sn, .sb { display: flex; align-items: center; justify-content: center; min-width: 0; transform-origin: left; animation: c-grow-x var(--cq-d-draw) var(--cq-ease) both; transition: filter var(--cq-d-fast) var(--cq-ease); }
    .sn { background: var(--cq-good); }
    .sb { background: var(--cq-critical); animation-delay: 150ms; }
    .sn:hover, .sb:hover, .sn:focus-visible, .sb:focus-visible { filter: brightness(1.12); }
    .st { font: var(--cq-text-data); font-weight: 700; color: var(--cq-text-inverse); }
    .val { display: inline-flex; align-items: baseline; gap: 6px; justify-self: start; }
    @container w2 (min-width: 600px) { .val { justify-self: end; } }
    .val b { font: var(--cq-text-title); font-size: 16px; }
    .empty { padding: var(--cq-s5); text-align: center; font: var(--cq-text-small); color: var(--cq-text-3); border: 1px dashed var(--cq-border); border-radius: var(--cq-r-chip); }
  `],
})
export class C2OpenRiskByCapabilityComponent extends CTippable {
  protected capabilities: CapabilitySplitItem[] = [];
  protected selectedDomain = '';
  protected selectedTech = '';

  constructor() {
    super();
    const res = endpoint<{ items?: CapabilitySplitItem[] }>('detect-capability-summary');
    if (res && res.items && res.items.length > 0) this.capabilities = res.items;
  }

  protected onScope(s: CScope): void { this.selectedDomain = s.domain; this.selectedTech = s.tech; }

  /** Legacy client-side filter, verbatim. */
  protected get filteredCapabilities(): CapabilitySplitItem[] {
    return this.capabilities.filter(c => {
      if (this.selectedDomain && this.selectedDomain !== 'All' && c.domain.toLowerCase() !== this.selectedDomain.toLowerCase()) return false;
      if (this.selectedTech && this.selectedTech !== 'All' && !c.technology.toLowerCase().includes(this.selectedTech.toLowerCase())) return false;
      return true;
    });
  }

  protected getNowWidth(item: CapabilitySplitItem): number { return Math.min(100, Math.round(item.now)); }
  protected getBudgetWidth(item: CapabilitySplitItem): number { return Math.min(100 - this.getNowWidth(item), Math.round(item.budget)); }

  protected get totalFreePct(): number {
    const list = this.filteredCapabilities;
    return list.length ? Math.round(list.reduce((a, c) => a + c.now, 0) / list.length) : 0;
  }
  protected get totalBudgetPct(): number {
    const list = this.filteredCapabilities;
    return list.length ? Math.round(list.reduce((a, c) => a + c.budget, 0) / list.length) : 0;
  }
  protected get totalFreeGaps(): number { return this.filteredCapabilities.reduce((a, c) => a + c.gapsNow, 0); }
  protected get totalBudgetGaps(): number { return this.filteredCapabilities.reduce((a, c) => a + c.gapsBudget, 0); }
  protected get totalFreeMd(): number { return this.filteredCapabilities.reduce((a, c) => a + (c.l1 + c.l2), 0); }
  protected get totalBudgetMd(): number { return this.filteredCapabilities.reduce((a, c) => a + (c.l2 + c.l3 * 2), 0); }
  protected get totalCapexStr(): string {
    const k = this.filteredCapabilities.reduce((a, c) => a + (parseInt((c.capex || '').replace(/[^0-9]/g, ''), 10) || 0), 0);
    return k > 0 ? `$${k}k` : '$475k';
  }
  protected get totalOpexStr(): string {
    const k = this.filteredCapabilities.reduce((a, c) => a + (parseInt((c.opex || '').replace(/[^0-9]/g, ''), 10) || 0), 0);
    return k > 0 ? `$${k}k/yr` : '$109k/yr';
  }
}
