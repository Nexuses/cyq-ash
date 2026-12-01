import { ChangeDetectionStrategy, Component, ElementRef, computed, inject, signal } from '@angular/core';
import { CyqIconComponent } from '../../../ui/cyq-icon.component';
import { CountUpDirective } from '../../../ui/interaction.directives';
import { InsightComponent, VizMeterComponent, VizSegment, VizSparkComponent } from '../../../ui/viz/viz';
import { endpoint } from '../../../dashboard-2/dash2.model';
import { G1Tip, G1_TIP_CSS, g1Tip } from './g1-shared';

/* Same model, defaults and payload overrides as Dashboard 2 (cost-of-doing-nothing, legacy cost-of-doing-nothing-widget). */
type Band = 'High' | 'Medium' | 'Low';
interface KevItem { cve: string; name: string; technique: string; likelihood: Band; ransomware: boolean; notes?: string }
interface BandConfig { name: Band; baseGrowth: number; existingKev: number }
const BAND_TOKEN: Record<Band, string> = { High: 'var(--cq-critical)', Medium: 'var(--cq-medium)', Low: 'var(--cq-good)' };
const TODAY = 100.0, FLOOR = 2.0;
const MONTHS = [0, 3, 6, 9, 12];
const MONTH_LABELS = ['Today', '3 mo', '6 mo', '9 mo', '12 mo'];

@Component({
  selector: 'cq-g1-cost-of-doing-nothing',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CyqIconComponent, CountUpDirective, VizSparkComponent, VizMeterComponent, InsightComponent],
  template: `
    <div class="w" (pointerleave)="tip.set(null)">
      <div class="cq-seg mode" role="tablist" aria-label="Model">
        <button role="tab" type="button" [class.is-active]="mode() === 'scenario'" [attr.aria-selected]="mode() === 'scenario'" (click)="mode.set('scenario')">What-if</button>
        <button role="tab" type="button" [class.is-active]="mode() === 'bands'" [attr.aria-selected]="mode() === 'bands'" (click)="mode.set('bands')">All bands</button>
      </div>

      @if (mode() === 'scenario') {
        <!-- hero: risk at 12 months if nothing is done -->
        <div class="hero">
          <span class="big"><span [cqCountUp]="end().doNothing" [decimals]="1" suffix="%"></span></span>
          <span class="h-cap">of today's open risk in 12 months if nothing is done</span>
          @if (delta() > 0.05) { <span class="pill good"><cq-icon name="trend-down" [size]="12" />{{ delta().toFixed(1) }} pts avoided by your plan</span> }
          @else if (delta() < -0.05) { <span class="pill bad"><cq-icon name="trend-up" [size]="12" />{{ (-delta()).toFixed(1) }} pts worse with new KEVs</span> }
          @else { <span class="pill">Plan matches doing nothing</span> }
        </div>

        <cq-viz-spark [values]="series()" [labels]="labels" [names]="['Do nothing', 'Your plan']"
          [tones]="['var(--cq-critical)', planTone()]" [dashed]="[false, false]" tone="var(--cq-critical)" [min]="0" unit="%" [height]="118"
          label="Risk trajectory: do nothing versus your plan" />
        <div class="axis">@for (l of labels; track l) { <span>{{ l }}</span> }</div>
        <div class="key"><span><i class="ln dn"></i>Do nothing</span><span><i class="ln" [style.background]="planTone()"></i>Your plan</span><span class="rate">+{{ rate().toFixed(1) }}%/qtr compounding</span></div>

        <div class="ctl">
          <span class="cq-label">Likelihood</span>
          <div class="cq-seg" role="radiogroup" aria-label="Likelihood band">
            @for (b of bandKeys; track b) {
              <button type="button" role="radio" [attr.aria-checked]="band() === b" [class.is-active]="band() === b" (click)="band.set(b)"><i class="bd" [style.background]="bandTone(b)"></i>{{ b }}</button>
            }
          </div>
        </div>
        <div class="ctl">
          <span class="cq-label">Fix by</span>
          <div class="cq-seg" role="radiogroup" aria-label="Fix timeline">
            @for (o of fixOptions; track o.month) {
              <button type="button" role="radio" [attr.aria-checked]="fix() === o.month" [class.is-active]="fix() === o.month" (click)="fix.set(o.month)">{{ o.label }}</button>
            }
          </div>
        </div>
        <div class="ctl">
          <span class="cq-label">New KEVs this year</span>
          <div class="num">
            <button type="button" class="cq-btn is-icon" (click)="bump(-1)" [disabled]="newVulns() <= 0" aria-label="Decrease new actively-exploited vulnerabilities">−</button>
            <input type="number" min="0" step="1" [value]="newVulns()" (input)="onVulns($event)" aria-label="New actively-exploited (CISA KEV) vulnerabilities added this year" />
            <button type="button" class="cq-btn is-icon" (click)="bump(1)" aria-label="Increase new actively-exploited vulnerabilities">+</button>
            @if (multiplier() > 1) { <span class="mult">{{ multiplier().toFixed(2) }}× threat</span> }
          </div>
        </div>
      } @else {
        <div class="hero">
          <span class="big">+{{ (bands.High.baseGrowth * 4).toFixed(1) }}%</span>
          <span class="h-cap">growth over today's open risk in 12 months for High-likelihood gaps</span>
        </div>
        <cq-viz-spark [values]="bandSeries()" [labels]="labels" [names]="['High', 'Medium', 'Low']"
          [tones]="[bandTone('High'), bandTone('Medium'), bandTone('Low')]" tone="var(--cq-critical)" [min]="0" unit="%" [height]="118"
          label="Risk growth by likelihood band" />
        <div class="axis">@for (l of labels; track l) { <span>{{ l }}</span> }</div>
        <div class="key">@for (b of bandKeys; track b) { <span><i class="ln" [style.background]="bandTone(b)"></i>{{ b }} +{{ bands[b].baseGrowth }}%/qtr</span> }</div>
      }

      <!-- open critical gaps -->
      <section class="gaps">
        <div class="g-head"><span class="cq-label">Open critical gaps</span><b>{{ fmt(openCritical) }}<small> / {{ fmt(openCriticalMax) }}</small></b></div>
        <cq-viz-meter [segments]="criticalSplit()" [legend]="false" [height]="8" />
        <span class="cq-label sub">Gap likelihood</span>
        <cq-viz-meter [segments]="likelihood()" [height]="8" />
      </section>

      <!-- KEV + techniques -->
      <section class="kev">
        <div class="chips">
          <span class="chip crit" (pointermove)="showTip($event, 'Matching CISA KEV', fmt(kevTotal) + ' actively-exploited CVEs match open techniques')" (pointerleave)="tip.set(null)">
            <cq-icon name="bug" [size]="13" /><b>{{ fmt(kevTotal) }}</b> KEV matches</span>
          <span class="chip"><b>{{ fmt(highMatches) }}</b> high-likelihood</span>
          <span class="chip"><cq-icon name="alert" [size]="12" /><b>{{ fmt(ransomware) }}</b> ransomware-linked</span>
          <span class="chip mono" [title]="topTechniqueName"><b>{{ topTechniqueId }}</b> {{ topTechniqueName }}</span>
        </div>
        <span class="cq-label sub">ATT&amp;CK tactics with open critical gaps</span>
        <div class="tactics">
          @for (t of tactics(); track t.raw) {
            <div class="tr" (pointermove)="showTip($event, t.name, t.gaps + ' open gaps' + (t.kevMost ? ' · most CISA KEV matches (' + mostKev + ')' : t.gapMost ? ' · most control gaps' : ''))" (pointerleave)="tip.set(null)">
              <span class="t-name">{{ t.name }}@if (t.kevMost) { <em class="flag">most exploited</em> }</span>
              <span class="t-track"><i [style.width.%]="t.bar"></i></span>
              <b>{{ t.gaps }}</b>
            </div>
          }
        </div>
        <span class="tech-line"><b>{{ ransomwareTechniques }}/{{ totalTechniques }}</b> exploit techniques used by ransomware</span>

        <button type="button" class="more" (click)="toggleKev()" [attr.aria-expanded]="kevOpen()">
          <cq-icon [name]="kevOpen() ? 'chevron-down' : 'chevron-right'" [size]="13" />{{ kevOpen() ? 'Hide CVE list' : 'Show ' + fmt(kevItems.length) + ' matching CVEs' }}
        </button>
        @if (kevOpen()) {
          <ul class="cves">
            @for (k of kevVisible(); track $index) {
              <li class="cve" [style.--b]="bandTone(k.likelihood)">
                <i class="sev" [attr.title]="k.likelihood + ' likelihood'"></i>
                <span class="c-id">{{ k.cve }}</span>
                <span class="c-name">{{ k.name }}</span>
                @if (k.ransomware) { <cq-icon name="alert" [size]="12" class="rw" title="Ransomware-linked" /> }
              </li>
            }
          </ul>
          @if (kevVisible().length < kevItems.length) {
            <button type="button" class="more" (click)="kevShown.set(kevShown() + 20)">Show 20 more of {{ fmt(kevItems.length - kevVisible().length) }} remaining</button>
          }
        }
      </section>

      <cq-insight eyebrow="Cost of waiting" tone="var(--cq-critical)">
        @if (fix() !== never && delta() > 0.05) {
          Fixing by <b>{{ fixLabel() }}</b> avoids <b>{{ delta().toFixed(1) }} pts</b> of compounding {{ band() }}-likelihood risk by month 12.
        } @else {
          Left open, {{ band() }}-likelihood gaps grow to <b>{{ end().doNothing.toFixed(1) }}%</b> of today's risk in 12 months; fixing now holds it at <b>{{ floor }}%</b>.
        }
      </cq-insight>

      @if (tip(); as t) { <div class="g1-tip" [style.left.px]="t.x" [style.top.px]="t.y"><strong>{{ t.title }}</strong>{{ t.text }}</div> }
    </div>
  `,
  styles: [G1_TIP_CSS, `
    :host { display: block; position: relative; min-width: 0; }
    .w { display: flex; flex-direction: column; gap: var(--cq-s3); min-width: 0; }
    .mode { align-self: flex-start; }
    .hero { display: flex; flex-direction: column; gap: 4px; }
    .big { font: 700 36px/1 var(--cq-font-sans); letter-spacing: -.03em; font-variant-numeric: tabular-nums; color: var(--cq-critical); }
    .h-cap { font: var(--cq-text-small); color: var(--cq-text-2); }
    .pill { align-self: flex-start; display: inline-flex; align-items: center; gap: 5px; margin-top: 4px; padding: 3px 9px; border-radius: var(--cq-r-pill);
            background: var(--cq-surface-2); font: 600 12px/1.3 var(--cq-font-sans); color: var(--cq-text-2); }
    .pill.good { background: var(--cq-good-soft); color: var(--cq-good); }
    .pill.bad { background: var(--cq-critical-soft); color: var(--cq-critical); }
    .axis { display: flex; justify-content: space-between; font: var(--cq-text-data); color: var(--cq-text-3); margin-top: -4px; }
    .key { display: flex; flex-wrap: wrap; gap: 4px 12px; font: var(--cq-text-data); color: var(--cq-text-2); }
    .key span { display: inline-flex; align-items: center; gap: 6px; }
    .ln { width: 14px; height: 3px; border-radius: 2px; }
    .ln.dn { background: var(--cq-critical); }
    .rate { margin-left: auto; color: var(--cq-text-3); }
    .ctl { display: flex; flex-direction: column; gap: 5px; min-width: 0; }
    .ctl .cq-seg { max-width: 100%; overflow-x: auto; scrollbar-width: none; }
    .ctl .cq-seg button { white-space: nowrap; display: inline-flex; align-items: center; gap: 5px; }
    .bd { width: 7px; height: 7px; border-radius: 50%; }
    .num { display: flex; align-items: center; gap: 6px; }
    .num input { width: 62px; height: 28px; padding: 0 8px; border-radius: var(--cq-r-chip); border: 1px solid var(--cq-border); background: var(--cq-surface-2); color: var(--cq-text);
                 font: 600 12px/1 var(--cq-font-mono); text-align: center; }
    .num input:focus-visible { outline: 2px solid var(--cq-accent); }
    .mult { font: var(--cq-text-data); color: var(--cq-critical); }

    .gaps, .kev { display: flex; flex-direction: column; gap: 8px; padding: 12px; border-radius: var(--cq-r-inner); background: var(--cq-surface-2); min-width: 0; }
    .g-head { display: flex; align-items: baseline; justify-content: space-between; gap: 8px; }
    .g-head b { font: var(--cq-text-metric-sm); font-variant-numeric: tabular-nums; color: var(--cq-critical); }
    .g-head small { font: var(--cq-text-small); color: var(--cq-text-3); }
    .sub { margin-top: 4px; }
    .chips { display: flex; flex-wrap: wrap; gap: 6px; }
    .chip { display: inline-flex; align-items: center; gap: 5px; max-width: 100%; padding: 4px 9px; border-radius: var(--cq-r-pill); background: var(--cq-surface-3);
            font: var(--cq-text-small); color: var(--cq-text-2); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    .chip b { color: var(--cq-text); font-variant-numeric: tabular-nums; }
    .chip.crit { color: var(--cq-critical); background: var(--cq-critical-soft); }
    .chip.crit b { color: var(--cq-critical); }
    .chip.mono b { font-family: var(--cq-font-mono); }
    .tactics { display: flex; flex-direction: column; gap: 6px; }
    .tr { display: grid; grid-template-columns: minmax(0, 1.3fr) minmax(40px, 1fr) 34px; align-items: center; gap: 8px; }
    .t-name { font: var(--cq-text-small); color: var(--cq-text-2); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    .flag { font-style: normal; font: var(--cq-text-data); color: var(--cq-critical); margin-left: 6px; }
    .t-track { height: 6px; border-radius: var(--cq-r-chip); background: var(--cq-surface-3); overflow: hidden; }
    .t-track i { display: block; height: 100%; border-radius: var(--cq-r-chip); background: var(--cq-critical); transform-origin: left; animation: g1grow 900ms var(--cq-ease) both; }
    .tr b { font: 600 12px/1 var(--cq-font-mono); color: var(--cq-text); text-align: right; font-variant-numeric: tabular-nums; }
    @keyframes g1grow { from { transform: scaleX(0); } }
    .tech-line { font: var(--cq-text-small); color: var(--cq-text-3); }
    .tech-line b { color: var(--cq-text); }
    .more { align-self: flex-start; display: inline-flex; align-items: center; gap: 4px; padding: 5px 8px; margin-left: -8px; border: 0; border-radius: var(--cq-r-chip);
            background: transparent; color: var(--cq-accent); font: 600 12px/1 var(--cq-font-sans); cursor: pointer; }
    .more:hover { background: var(--cq-accent-soft); }
    .more:focus-visible { outline: 2px solid var(--cq-accent); }
    .cves { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; gap: 2px; max-height: 260px; overflow-y: auto; }
    .cve { display: grid; grid-template-columns: 6px 118px minmax(0, 1fr) 14px; align-items: center; gap: 8px; padding: 5px 4px; border-radius: var(--cq-r-chip); }
    .cve:hover { background: var(--cq-surface-3); }
    .sev { width: 6px; height: 18px; border-radius: 3px; background: var(--b); }
    .c-id { font: 600 11px/1.2 var(--cq-font-mono); color: var(--cq-text); }
    .c-name { font: var(--cq-text-small); color: var(--cq-text-2); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    .rw { color: var(--cq-critical); }
    @container w2 (max-width: 379px) { .cve { grid-template-columns: 6px minmax(0, 1fr) 14px; } .c-name { display: none; } .rate { margin-left: 0; } }
    @media (prefers-reduced-motion: reduce) { .t-track i { animation: none; } }
  `],
})
export class G1CostOfDoingNothingComponent {
  private readonly host = inject(ElementRef).nativeElement as HTMLElement;
  protected readonly labels = MONTH_LABELS;
  protected readonly bandKeys: Band[] = ['High', 'Medium', 'Low'];
  protected readonly never = 9999;
  protected readonly floor = FLOOR;
  protected readonly fixOptions = [{ label: 'Now', month: 0 }, { label: '3 mo', month: 3 }, { label: '6 mo', month: 6 }, { label: '9 mo', month: 9 }, { label: 'Never', month: 9999 }];

  protected readonly mode = signal<'scenario' | 'bands'>('scenario');
  protected readonly band = signal<Band>('High');
  protected readonly fix = signal(9999);
  protected readonly newVulns = signal(0);
  protected readonly kevOpen = signal(false);
  protected readonly kevShown = signal(8);
  protected readonly tip = signal<G1Tip | null>(null);

  /* legacy defaults, then payload overrides (same `||` fallbacks as Dashboard 2) */
  protected kevTotal = 1244;
  protected highMatches = 133;
  protected ransomware = 278;
  protected ransomwareTechniques = 6;
  protected totalTechniques = 6;
  private tacticsList: string[] = ['Credential Access (92 Gaps)', 'Initial Access (51 Gaps)', 'Lateral Movement (49 Gaps)', 'Impact (33 Gaps)'];
  protected topTechniqueId = 'T1190';
  protected topTechniqueName = 'Exploit Public-Facing Application';
  protected mostKev = 'Initial Access (1,038 CVEs)';
  protected openCritical = 34;
  protected openCriticalMax = 82;
  private lhHigh = 71;
  private lhMed = 221;
  private lhLow = 119;
  protected bands: Record<Band, BandConfig> = {
    High: { name: 'High', baseGrowth: 12.5, existingKev: 48 },
    Medium: { name: 'Medium', baseGrowth: 6.25, existingKev: 22 },
    Low: { name: 'Low', baseGrowth: 2.5, existingKev: 7 },
  };
  protected kevItems: KevItem[] = [];

  constructor() {
    const res = endpoint<any>('cost-of-doing-nothing');
    if (!res) return;
    const k = res.matching_cisa_kev;
    if (k) {
      this.kevTotal = k.total || 1678;
      this.highMatches = k.high_likelihood_matches || 846;
      this.ransomware = k.ransomware_linked || 350;
      if (k.ransomware_techniques_count !== undefined) this.ransomwareTechniques = k.ransomware_techniques_count;
      if (k.total_techniques_count !== undefined) this.totalTechniques = k.total_techniques_count;
      else if (res.mitre_technique_summary?.total_techniques_spanned) this.totalTechniques = res.mitre_technique_summary.total_techniques_spanned;
      if (k.tactics?.length) this.tacticsList = k.tactics;
      if (k.most_cisa_kev_matched) this.mostKev = k.most_cisa_kev_matched;
    }
    const g = res.open_critical_gaps;
    if (g) {
      this.openCritical = g.total || 5; this.openCriticalMax = g.max || 7;
      this.lhHigh = g.high || 3; this.lhMed = g.medium || 1; this.lhLow = g.low || 1;
    }
    if (res.bands) this.bands = res.bands;
    if (res.mitre_technique_summary?.top_technique) this.topTechniqueId = res.mitre_technique_summary.top_technique;
    if (res.mitre_technique_summary?.top_technique_name) this.topTechniqueName = res.mitre_technique_summary.top_technique_name;
    if (res.kev_items?.length) this.kevItems = res.kev_items;
  }

  /* ---- model (legacy getters) ---- */
  protected readonly multiplier = computed(() => {
    const existing = this.bands[this.band()].existingKev;
    return existing > 0 ? (existing + this.newVulns()) / existing : 1.0;
  });
  protected readonly rate = computed(() => this.bands[this.band()].baseGrowth * this.multiplier());
  private readonly rows = computed(() => {
    const base = this.bands[this.band()].baseGrowth, adj = this.rate(), fix = this.fix();
    return MONTHS.map((month, q) => ({ doNothing: TODAY + base * q, yourPlan: month > fix ? FLOOR : TODAY + adj * q }));
  });
  protected readonly series = computed(() => [this.rows().map(r => r.doNothing), this.rows().map(r => r.yourPlan)]);
  protected readonly end = computed(() => this.rows()[4]);
  protected readonly delta = computed(() => this.end().doNothing - this.end().yourPlan);
  protected readonly planTone = computed(() => (this.delta() >= -0.05 ? 'var(--cq-good)' : 'var(--cq-critical)'));
  protected readonly bandSeries = computed(() => this.bandKeys.map(b => MONTHS.map((_, i) => this.bands[b].baseGrowth * i)));
  protected readonly fixLabel = computed(() => this.fixOptions.find(o => o.month === this.fix())?.label.toLowerCase() ?? '');

  /* ---- gaps + tactics ---- */
  protected readonly criticalSplit = computed<VizSegment[]>(() => [
    { label: 'Open critical gaps', value: this.openCritical, tone: 'var(--cq-critical)' },
    { label: 'Rest of ' + this.openCriticalMax + ' max', value: Math.max(0, this.openCriticalMax - this.openCritical), tone: 'var(--cq-surface-3)', hatch: true },
  ]);
  protected readonly likelihood = computed<VizSegment[]>(() => [
    { label: 'High', value: this.lhHigh, tone: BAND_TOKEN.High },
    { label: 'Med', value: this.lhMed, tone: BAND_TOKEN.Medium },
    { label: 'Low', value: this.lhLow, tone: BAND_TOKEN.Low },
  ]);
  protected readonly tactics = computed(() => {
    const kevKey = this.mostKev.split('(')[0].trim().toLowerCase();
    const list = this.tacticsList.map((raw, i) => {
      const m = raw.match(/\((\d[\d,]*)\s*Gaps?\)/i);
      const gaps = m ? parseInt(m[1].replace(/,/g, ''), 10) : 0;
      return { raw, name: raw.split('(')[0].trim(), gaps, gapMost: i === 0, kevMost: raw.split('(')[0].trim().toLowerCase() === kevKey };
    });
    const max = Math.max(1, ...list.map(t => t.gaps));
    return list.map(t => ({ ...t, bar: (t.gaps / max) * 100 }));
  });
  protected readonly kevVisible = computed(() => this.kevItems.slice(0, this.kevShown()));

  protected bandTone(b: Band): string { return BAND_TOKEN[b] ?? 'var(--cq-text-3)'; }
  protected fmt(n: number): string { return (n ?? 0).toLocaleString('en-US'); }
  protected onVulns(ev: Event): void { const v = parseInt((ev.target as HTMLInputElement).value, 10); this.newVulns.set(isNaN(v) || v < 0 ? 0 : v); }
  protected bump(d: number): void { this.newVulns.set(Math.max(0, this.newVulns() + d)); }
  protected toggleKev(): void { this.kevOpen.set(!this.kevOpen()); if (!this.kevOpen()) this.kevShown.set(8); }
  protected showTip(ev: Event, title: string, text: string): void { this.tip.set(g1Tip(this.host, ev, title, text)); }
}
