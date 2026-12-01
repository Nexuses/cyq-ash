import { ChangeDetectionStrategy, Component, Input } from '@angular/core';
import { DecimalPipe } from '@angular/common';
import { CyqIconComponent } from '../../../ui/cyq-icon.component';
import { CountUpDirective } from '../../../ui/interaction.directives';
import { endpoint } from '../../dash2.model';
import { C_BASE, C_TIP, CScopeSelectComponent, CScope, CTippable } from './c-shared';

interface Seg { id: string; risk_band: 'Medium' | 'High' | 'Critical'; count: number; man_days: number; flex: number }
interface Region { id: string; label: string; percent: number; count: number; man_days: number; flex: number; segments?: Seg[] }
interface Payload {
  total_controls: number; total_mandays: number; effort_required_mandays: number;
  green: Region; orange: Region; red: Region;
}

/**
 * Legacy: risk-removed-residual-widget.component.ts — stacked bar (removed / partial / unmitigated) + effort required.
 * Data: endpoint('risk-removed-residual') (same shape as the legacy RegionGroup / RiskBandSegment model).
 */
@Component({
  selector: 'cq-c-risk-removed-residual',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [DecimalPipe, CyqIconComponent, CountUpDirective, CScopeSelectComponent],
  template: `
    @if (part !== 'effort') {
    <div class="top">
      <cq-c-scope [domain]="domain" [tech]="tech" (scopeChanged)="onScope($event)" />
      <span class="cq-chip totals">Total controls <b class="num">{{ d.total_controls | number }}</b> · Total effort <b class="num">{{ d.total_mandays | number:'1.0-1' }}</b> md</span>
    </div>

    <p class="desc">Control scoring: score 1 = risk removed, partial 0.25–0.75, score 0 = unmitigated.</p>

    <div class="bar" (pointerleave)="hide()" role="img"
         [attr.aria-label]="'Risk removed ' + green.percent + '%, ' + orangeLabel + ' ' + orange.percent + '%, ' + redLabel + ' ' + red.percent + '%'">
      <div class="region good" tabindex="0" [style.flex]="green.flex || 59"
           (pointermove)="show($event, 'Risk removed', green.count + ' controls (' + green.percent + '%) · ' + green.man_days + ' md')"
           (focus)="show($event, 'Risk removed', green.count + ' controls (' + green.percent + '%) · ' + green.man_days + ' md')" (blur)="hide()">
        <span class="rl"><span class="rn">Risk removed </span><b>{{ green.percent }}%</b></span>
      </div>
      @if (orange.flex > 0) {
        <div class="region partial" tabindex="0" [style.flex]="orange.flex"
             (pointermove)="show($event, orangeLabel, orange.count + ' controls (' + orange.percent + '%) · ' + orangeTotalManDays + ' md')"
             (focus)="show($event, orangeLabel, orange.count + ' controls (' + orange.percent + '%) · ' + orangeTotalManDays + ' md')" (blur)="hide()">
          <span class="rl"><span class="rn">{{ orangeLabel }} </span><b>{{ orange.percent }}%</b></span>
        </div>
      }
      <div class="region unmit" tabindex="0" [style.flex]="red.flex || 41"
           (pointermove)="show($event, redLabel, red.count + ' controls (' + red.percent + '%) · ' + redTotalManDays + ' md')"
           (focus)="show($event, redLabel, red.count + ' controls (' + red.percent + '%) · ' + redTotalManDays + ' md')" (blur)="hide()">
        <span class="rl"><span class="rn">{{ redLabel }} </span><b>{{ red.percent }}%</b></span>
      </div>
    </div>

    <div class="bleg">
      <span class="good"><i></i>Risk removed <b class="num">{{ green.percent }}%</b> · {{ green.count | number }} controls</span>
      <span class="partial"><i></i>{{ orangeLabel }} <b class="num">{{ orange.percent }}%</b> · {{ orange.count | number }} controls</span>
      <span class="unmit"><i></i>{{ redLabel }} <b class="num">{{ red.percent }}%</b> · {{ red.count | number }} controls</span>
    </div>
    }

    @if (part !== 'rvr') {
    <section class="effort" [class.solo]="part === 'effort'">
      <header class="eh">
        @if (part !== 'effort') { <span class="et"><cq-icon name="bolt" [size]="16" /> <span class="eyebrow">Effort required</span></span> }
        <span class="cq-chip chip-accent"><b class="num" [cqCountUp]="d.effort_required_mandays" [decimals]="1"></b>&nbsp;man-days total</span>
      </header>

      <div class="cards">
        @for (c of effortCards; track c.key) {
          <article class="ec well" [class.partial]="c.key === 'orange'" [class.unmit]="c.key === 'red'">
            <div class="ec-top">
              <div class="ec-info">
                <strong class="ec-name"><i class="dot"></i>{{ c.label }}</strong>
                <span class="ec-desc">{{ c.desc }}</span>
              </div>
              <div class="ec-val">
                <span class="cq-metric-sm num">{{ c.md | number:'1.0-1' }}</span>
                <span class="eyebrow">man-days</span>
              </div>
            </div>
            @if (c.segs.length) {
              <div class="segs" (pointerleave)="hide()">
                @for (s of c.segs; track s.id; let i = $index) {
                  <span class="seg" tabindex="0" [style.flex]="s.flex || 0.0001" [style.--o]="0.45 + i * 0.27"
                        (pointermove)="show($event, s.risk_band + ' risk · ' + c.label, s.count + ' controls · ' + s.man_days + ' md')"
                        (focus)="show($event, s.risk_band + ' risk · ' + c.label, s.count + ' controls · ' + s.man_days + ' md')" (blur)="hide()"></span>
                }
              </div>
              <div class="seg-leg">
                @for (s of c.segs; track s.id; let i = $index) {
                  <span><i [style.--o]="0.45 + i * 0.27"></i>{{ s.risk_band }} <b class="num">{{ s.count }}</b> · {{ s.man_days | number:'1.0-1' }} md</span>
                }
              </div>
            }
          </article>
        }
      </div>
    </section>
    }
    ${C_TIP}
  `,
  styles: [C_BASE + `
    .top { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: var(--cq-s2); }
    .totals { white-space: normal; }
    .totals b { color: var(--cq-text); font-weight: 700; }
    .desc { margin: var(--cq-s3) 0 var(--cq-s3); font: var(--cq-text-small); color: var(--cq-text-3); }
    .bar { display: flex; gap: 3px; height: 56px; border-radius: var(--cq-r-inner); overflow: hidden; }
    .region { --tone: var(--cq-good); position: relative; display: flex; align-items: center; justify-content: center; min-width: 60px; overflow: hidden;
      background: color-mix(in oklab, var(--tone) 22%, transparent); border: 1px solid color-mix(in oklab, var(--tone) 55%, transparent);
      border-radius: var(--cq-r-chip); transform-origin: left; animation: c-grow-x var(--cq-d-draw) var(--cq-ease) both;
      transition: background-color var(--cq-d-fast) var(--cq-ease); cursor: default; }
    .region::after { content: ""; position: absolute; left: 0; right: 0; bottom: 0; height: 4px; background: var(--tone); }
    .region:hover, .region:focus-visible { background: color-mix(in oklab, var(--tone) 34%, transparent); }
    .region.partial { --tone: var(--cq-medium); animation-delay: 120ms; }
    .region.unmit { --tone: var(--cq-critical); animation-delay: 240ms; }
    .rl { font: var(--cq-text-small); color: var(--cq-text); white-space: nowrap; padding: 0 8px; overflow: hidden; text-overflow: ellipsis; }
    .rl b { color: var(--tone); font-weight: 800; font-variant-numeric: tabular-nums; }

    .rn { display: none; }
    @container w2 (min-width: 560px) { .rn { display: inline; } }
    .bleg { display: flex; flex-wrap: wrap; gap: 4px 14px; margin-top: 10px; font: var(--cq-text-data); color: var(--cq-text-2); }
    .bleg span { --tone: var(--cq-good); display: inline-flex; align-items: center; gap: 6px; }
    .bleg .partial { --tone: var(--cq-medium); } .bleg .unmit { --tone: var(--cq-critical); }
    .bleg i { width: 8px; height: 8px; border-radius: 3px; background: var(--tone); }
    .bleg b { color: var(--cq-text); font-weight: 700; }
    .effort { margin-top: var(--cq-s5); padding-top: var(--cq-s4); border-top: 1px solid var(--cq-border); }
    .effort.solo { margin-top: 0; padding-top: 0; border-top: 0; }
    .eh { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: var(--cq-s2); margin-bottom: var(--cq-s3); }
    .et { display: inline-flex; align-items: center; gap: 8px; color: var(--cq-accent); }
    .cards { display: grid; gap: var(--cq-s3); grid-template-columns: 1fr; }
    @container w2 (min-width: 560px) { .cards { grid-template-columns: 1fr 1fr; } }
    .ec { --tone: var(--cq-medium); padding: var(--cq-s4); border-left: 3px solid var(--tone); transition: border-color var(--cq-d-base) var(--cq-ease), transform var(--cq-d-base) var(--cq-ease); }
    .ec:hover { border-color: var(--cq-border-strong); border-left-color: var(--tone); transform: translateY(-1px); }
    .ec.unmit { --tone: var(--cq-critical); }
    .ec-top { display: flex; justify-content: space-between; align-items: flex-start; gap: var(--cq-s3); }
    .ec-info { display: flex; flex-direction: column; gap: 3px; min-width: 0; }
    .ec-name { display: inline-flex; align-items: center; gap: 8px; font: var(--cq-text-title); }
    .dot { width: 9px; height: 9px; border-radius: 3px; background: var(--tone); box-shadow: 0 0 10px -1px var(--tone); }
    .ec-desc { font: var(--cq-text-small); color: var(--cq-text-3); }
    .ec-val { display: flex; flex-direction: column; align-items: flex-end; gap: 4px; flex: none; }
    .ec-val .cq-metric-sm { color: var(--tone); }
    .segs { display: flex; gap: 2px; height: 10px; margin-top: var(--cq-s3); border-radius: var(--cq-r-pill); overflow: hidden; }
    .seg { min-width: 4px; background: color-mix(in oklab, var(--tone) calc(var(--o) * 100%), transparent); transform-origin: left; animation: c-grow-x var(--cq-d-draw) var(--cq-ease) both; }
    .seg:hover, .seg:focus-visible { filter: brightness(1.2); }
    .seg-leg { display: flex; flex-wrap: wrap; gap: 4px 12px; margin-top: 8px; font: var(--cq-text-data); color: var(--cq-text-2); }
    .seg-leg span { display: inline-flex; align-items: center; gap: 5px; }
    .seg-leg i { width: 8px; height: 8px; border-radius: 2px; background: color-mix(in oklab, var(--tone) calc(var(--o) * 100%), transparent); }
    .seg-leg b { color: var(--cq-text); font-weight: 600; }
  `],
})
export class C2RiskRemovedResidualComponent extends CTippable {
  /** Which sub-widget to render: CyQ-RiskRvR-1-RvR ('rvr'), CyQ-RiskRvR-2-ER ('effort'), or both. */
  @Input() part: 'all' | 'rvr' | 'effort' = 'all';

  protected readonly orangeLabel = 'Partial Mitigation';
  protected readonly redLabel = 'Unmitigated Risk';
  protected domain = '';
  protected tech = '';

  protected readonly d = endpoint<Payload>('risk-removed-residual');
  protected readonly green = this.d.green;
  protected readonly orange = this.d.orange;
  protected readonly red = this.d.red;

  /** Same fallbacks as the legacy getters. */
  protected readonly orangeTotalManDays = this.orange.man_days || (this.orange.segments ?? []).reduce((s, x) => s + x.man_days, 0);
  protected readonly redTotalManDays = this.red.man_days || (this.red.segments ?? []).reduce((s, x) => s + x.man_days, 0);

  protected readonly effortCards = [
    { key: 'orange', label: this.orangeLabel, desc: 'Audit controls with partial compliance score (0.25, 0.5, 0.75)', md: this.orangeTotalManDays, segs: this.orange.segments ?? [] },
    { key: 'red', label: this.redLabel, desc: 'Audit controls with score 0 (open gaps / missing controls)', md: this.redTotalManDays, segs: this.red.segments ?? [] },
  ];

  /** Legacy only records the scope; it does not re-query or filter. */
  protected onScope(s: CScope): void { this.domain = s.domain; this.tech = s.tech; }
}
