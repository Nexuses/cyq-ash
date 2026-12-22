import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { CyqIconComponent } from '../../ui/cyq-icon.component';
import { CountUpDirective } from '../../ui/interaction.directives';
import { VizSparkComponent } from '../../ui/viz/viz';
import { endpoint } from '../../dashboard-2/dash2.model';
import { CdnBand, CdnLinks } from '../links/cost-of-doing-nothing.links';

/*
 * CyQ-CDN-1-Traj "Trajectory" — the client's combination:
 *   - the headline (risk at 12 months, the "150%" figure) and the trajectory graph from Dashboard 3
 *     (G1CostOfDoingNothingComponent; model copied, not imported, since group A owns that file);
 *   - the options of the original / Dashboard 2 design (CostOfDoingNothingComponent): the model switch "What-if scenario dial" vs "Multi-band model" (= Trajectory all bands), likelihood,
 *     fix-by and new-KEV controls, and the per-band rates in all-bands mode.
 * Model state lives in CdnLinks so "Why cost of doing nothing compounds" follows it.
 * Same model, defaults and payload overrides as both source components.
 */
interface BandConfig { name: CdnBand; baseGrowth: number; existingKev: number }
const BAND_TOKEN: Record<CdnBand, string> = { High: 'var(--cq-critical)', Medium: 'var(--cq-medium)', Low: 'var(--cq-good)' };
const TODAY = 100.0, FLOOR = 2.0;
const MONTHS = [0, 3, 6, 9, 12];
const MONTH_LABELS = ['Today', '3 mo', '6 mo', '9 mo', '12 mo'];

@Component({
  selector: 'cq-gb-cdn-trajectory',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CyqIconComponent, CountUpDirective, VizSparkComponent],
  template: `
    <div class="w">
      <!-- options (original design): model -->
      <div class="bar">
        <div class="cq-seg model" role="tablist" aria-label="Model">
          <button role="tab" type="button" [class.is-active]="mode() === 'scenario'" [attr.aria-selected]="mode() === 'scenario'" (click)="links.mode.set('scenario')">What-if scenario dial</button>
          <button role="tab" type="button" [class.is-active]="mode() === 'allBands'" [attr.aria-selected]="mode() === 'allBands'" (click)="links.mode.set('allBands')">Multi-band model (0–12 mo)</button>
        </div>
      </div>

      <div class="main">
      @if (mode() === 'scenario') {
        <div class="controls">
          <div class="ctl">
            <span class="cq-label">Likelihood</span>
            <div class="cq-seg cq-seg-divided" role="radiogroup" aria-label="Likelihood band">
              @for (b of bandKeys; track b) {
                <button type="button" role="radio" [attr.aria-checked]="links.band() === b" [class.is-active]="links.band() === b" (click)="links.band.set(b)">
                  <i class="bd" [style.background]="tone(b)"></i>{{ b }}
                </button>
              }
            </div>
          </div>
          <div class="ctl">
            <span class="cq-label">Fix by</span>
            <div class="cq-seg cq-seg-divided" role="radiogroup" aria-label="Fix timeline">
              @for (o of fixOptions; track o.month) {
                <button type="button" role="radio" [attr.aria-checked]="links.fixMonth() === o.month" [class.is-active]="links.fixMonth() === o.month" (click)="links.fixMonth.set(o.month)">{{ o.label }}</button>
              }
            </div>
          </div>
          <div class="ctl">
            <label class="cq-label" for="gb-cdn-newvulns">New vulns</label>
            <div class="num-in">
              <button type="button" class="step" (click)="bump(-1)" aria-label="Decrease new vulnerabilities" [disabled]="links.newVulns() <= 0">−</button>
              <input id="gb-cdn-newvulns" type="number" min="0" step="1" [value]="links.newVulns()" (input)="onVulns($event)" />
              <button type="button" class="step" (click)="bump(1)" aria-label="Increase new vulnerabilities">+</button>
            </div>
            <span class="note">actively-exploited (CISA KEV) added this year</span>
          </div>
        </div>

        <!-- headline + graph (Dashboard 3) -->
        <div class="chart">
        <div class="hero">
          <span class="big"><span [cqCountUp]="end().doNothing" [decimals]="1" suffix="%"></span></span>
          <span class="h-cap">of today's open risk in 12 months if nothing is done</span>
          @if (delta() > 0.05) { <span class="pill good"><cq-icon name="trend-down" [size]="12" />{{ delta().toFixed(1) }} pts avoided by your plan</span> }
          @else if (delta() < -0.05) { <span class="pill bad"><cq-icon name="trend-up" [size]="12" />{{ (-delta()).toFixed(1) }} pts worse with new KEVs</span> }
          @else { <span class="pill">Plan matches doing nothing</span> }
        </div>
        <cq-viz-spark [values]="series()" [labels]="labels" [names]="['Do nothing', 'Your plan']"
          [tones]="['var(--cq-critical)', planTone()]" [dashed]="[false, false]" tone="var(--cq-critical)" [min]="0" unit="%" [height]="132"
          label="Risk trajectory: do nothing versus your plan" />
        <div class="axis">@for (l of labels; track l) { <span>{{ l }}</span> }</div>
        <div class="key">
          <span><i class="ln" style="background: var(--cq-critical)"></i>Do nothing</span>
          <span><i class="ln" [style.background]="planTone()"></i>Your plan</span>
          <span class="rate">+{{ rate().toFixed(1) }}%/qtr compounding@if (multiplier() > 1) { <b> · {{ multiplier().toFixed(2) }}× threat</b> }</span>
        </div>
        </div>
      } @else {
        <div class="side">
        <div class="bands-info">
          @for (b of bandKeys; track b) {
            <span class="band-stat" [style.--b]="tone(b)"><i></i><strong>{{ b }} band</strong> +{{ bands[b].baseGrowth }}%/quarter compounding (+{{ bands[b].baseGrowth * 4 }}% by 12 mo)</span>
          }
        <p class="note">0% = today's open risk (not zero). High-likelihood gaps compound fastest.</p>
        </div>
        </div>
        <div class="chart">
        <div class="hero">
          <span class="big">+{{ (bands.High.baseGrowth * 4).toFixed(1) }}%</span>
          <span class="h-cap">growth over today's open risk in 12 months for High-likelihood gaps</span>
        </div>
        <cq-viz-spark [values]="bandSeries()" [labels]="labels" [names]="['High', 'Medium', 'Low']"
          [tones]="[tone('High'), tone('Medium'), tone('Low')]" tone="var(--cq-critical)" [min]="0" unit="%" [height]="132"
          label="Risk growth by likelihood band" />
        <div class="axis">@for (l of labels; track l) { <span>{{ l }}</span> }</div>
        <div class="key">@for (b of bandKeys; track b) { <span><i class="ln" [style.background]="tone(b)"></i>{{ b }} +{{ bands[b].baseGrowth }}%/qtr</span> }</div>
        </div>
      }
      </div>
    </div>
  `,
  styles: [`
    :host { display: block; min-width: 0; padding-bottom: var(--cq-s4); box-sizing: border-box; }
    .w { display: flex; flex-direction: column; gap: var(--cq-s3); min-width: 0; }
    .chart { padding-bottom: var(--cq-s4); }
    .bar { display: flex; flex-wrap: wrap; gap: var(--cq-s2); align-items: center; }
    .cq-seg { flex-wrap: wrap; max-width: 100%; }
    .cq-seg button { display: inline-flex; align-items: center; gap: 6px; }
    .cq-seg button:focus-visible { outline: 2px solid var(--cq-accent); outline-offset: 1px; }
    @container w2 (max-width: 520px) {
      .model { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); width: 100%; }
      .model button { height: auto; min-height: 30px; padding: 4px 8px; justify-content: center; text-align: center; }
    }
    .main { display: flex; flex-direction: column; gap: var(--cq-s3); min-width: 0; }
    .chart, .side { display: flex; flex-direction: column; gap: var(--cq-s3); min-width: 0; }
    .controls { display: flex; flex-wrap: wrap; gap: var(--cq-s3) var(--cq-s5); align-items: flex-end; }
    /* wider cards: options on the left, headline + graph on the right */
    @container w2 (min-width: 500px) {
      .main { display: grid; grid-template-columns: minmax(170px, .75fr) minmax(0, 1.5fr); gap: var(--cq-s4); align-items: start; }
      .controls { flex-direction: column; align-items: stretch; flex-wrap: nowrap; gap: var(--cq-s3); }
      .bands-info { flex-direction: column; }
      .hero { border-top: 0; padding-top: 0; }
    }
    .ctl { display: flex; flex-direction: column; gap: 6px; min-width: 0; }
    .bd { width: 7px; height: 7px; border-radius: 50%; }
    .num-in { display: inline-flex; align-items: center; height: 30px; border-radius: var(--cq-r-chip); border: 1px solid var(--cq-border); background: var(--cq-surface-2); overflow: hidden; width: max-content; }
    .num-in:focus-within { outline: 2px solid var(--cq-accent); outline-offset: 2px; }
    .num-in input { width: 56px; border: 0; background: transparent; color: var(--cq-text); font: 600 13px var(--cq-font-mono); text-align: center; font-variant-numeric: tabular-nums; outline: none; -moz-appearance: textfield; }
    .num-in input::-webkit-outer-spin-button, .num-in input::-webkit-inner-spin-button { -webkit-appearance: none; margin: 0; }
    .step { width: 30px; height: 100%; border: 0; background: transparent; color: var(--cq-text-2); cursor: pointer; font: 600 15px var(--cq-font-sans); }
    .step:hover:not(:disabled) { background: var(--cq-surface-3); color: var(--cq-text); }
    .step:disabled { opacity: .35; cursor: default; }
    .note { font: var(--cq-text-small); color: var(--cq-text-3); margin: 0; }

    .hero { display: flex; flex-direction: column; gap: 4px; padding-top: var(--cq-s2); border-top: 1px solid var(--cq-border); }
    .big { font: 700 36px/1 var(--cq-font-sans); letter-spacing: -.03em; font-variant-numeric: tabular-nums; color: var(--cq-critical); }
    .h-cap { font: var(--cq-text-small); color: var(--cq-text-2); }
    .pill { align-self: flex-start; display: inline-flex; align-items: center; gap: 5px; margin-top: 4px; padding: 3px 9px; border-radius: var(--cq-r-pill);
            background: var(--cq-surface-2); font: 600 12px/1.3 var(--cq-font-sans); color: var(--cq-text-2); }
    .pill.good { background: var(--cq-good-soft); color: var(--cq-good); }
    .pill.bad { background: var(--cq-critical-soft); color: var(--cq-critical); }
    .axis { display: flex; justify-content: space-between; font: var(--cq-text-data); color: var(--cq-text-3); margin-top: -4px; }
    .key { display: flex; flex-wrap: wrap; gap: 4px 12px; font: var(--cq-text-data); color: var(--cq-text-2); }
    .key span { display: inline-flex; align-items: center; gap: 6px; }
    .ln { width: 14px; height: 3px; border-radius: 1px; }
    .rate { margin-left: auto; color: var(--cq-text-3); }
    .rate b { color: var(--cq-critical); font-weight: 600; }
    .bands-info { display: flex; flex-wrap: wrap; gap: 6px 18px; }
    .side { gap: var(--cq-s2); }
    .band-stat { display: inline-flex; align-items: center; gap: 6px; font: var(--cq-text-small); color: var(--cq-text-2); }
    .band-stat i { width: 7px; height: 7px; border-radius: 50%; background: var(--b); flex: none; }
    .band-stat strong { color: var(--b); }
    @container w2 (max-width: 379px) { .rate { margin-left: 0; } }
  `],
})
export class CdnTrajectoryComponent {
  protected readonly links = inject(CdnLinks);
  protected readonly labels = MONTH_LABELS;
  protected readonly bandKeys: CdnBand[] = ['High', 'Medium', 'Low'];
  protected readonly fixOptions = [{ label: 'Now', month: 0 }, { label: '3 mo', month: 3 }, { label: '6 mo', month: 6 }, { label: '9 mo', month: 9 }, { label: 'Never', month: 9999 }];
  protected readonly mode = this.links.mode;

  /* legacy defaults, then payload overrides (same as both source components) */
  protected bands: Record<CdnBand, BandConfig> = {
    High: { name: 'High', baseGrowth: 12.5, existingKev: 48 },
    Medium: { name: 'Medium', baseGrowth: 6.25, existingKev: 22 },
    Low: { name: 'Low', baseGrowth: 2.5, existingKev: 7 },
  };

  constructor() {
    const res = endpoint<any>('cost-of-doing-nothing');
    if (res?.bands) this.bands = res.bands;
  }

  protected readonly multiplier = computed(() => {
    const existing = this.bands[this.links.band()].existingKev;
    return existing > 0 ? (existing + this.links.newVulns()) / existing : 1.0;
  });
  protected readonly rate = computed(() => this.bands[this.links.band()].baseGrowth * this.multiplier());
  private readonly rows = computed(() => {
    const base = this.bands[this.links.band()].baseGrowth, adj = this.rate(), fix = this.links.fixMonth();
    return MONTHS.map((month, q) => ({ doNothing: TODAY + base * q, yourPlan: month > fix ? FLOOR : TODAY + adj * q }));
  });
  protected readonly series = computed(() => [this.rows().map(r => r.doNothing), this.rows().map(r => r.yourPlan)]);
  protected readonly end = computed(() => this.rows()[4]);
  protected readonly delta = computed(() => this.end().doNothing - this.end().yourPlan);
  protected readonly planTone = computed(() => (this.delta() >= -0.05 ? 'var(--cq-good)' : 'var(--cq-critical)'));
  protected readonly bandSeries = computed(() => this.bandKeys.map(b => MONTHS.map((_, i) => this.bands[b].baseGrowth * i)));

  protected tone(b: CdnBand): string { return BAND_TOKEN[b] ?? 'var(--cq-text-3)'; }
  protected onVulns(ev: Event): void { const v = parseInt((ev.target as HTMLInputElement).value, 10); this.links.newVulns.set(isNaN(v) || v < 0 ? 0 : v); }
  protected bump(d: number): void { this.links.newVulns.set(Math.max(0, this.links.newVulns() + d)); }
}
