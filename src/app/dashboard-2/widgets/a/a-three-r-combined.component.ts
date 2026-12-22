import { ChangeDetectionStrategy, Component, ElementRef, Input, OnDestroy, computed, effect, inject, signal, untracked } from '@angular/core';
import { ThreeRLinks } from '../../../widgets/links/three-r.links';
import { CyqIconComponent } from '../../../ui/cyq-icon.component';
import { CountUpDirective } from '../../../ui/interaction.directives';
import { endpoint } from '../../dash2.model';
import { ExcelWidgetData, ScoreBand, ThreeRSummaryCard, ThreeRTechnologyRow } from '../../../../services/excel-widget-data.service';
import { EXCEL_EXEC_VOICES_BY_CATEGORY, ExcelControlVoice } from '../../../../services/excel-exec-voice-database';
import { getTechIconDataUri } from '../../../../tech-icons';
import { pieCalloutGeom } from '../../../ui/viz/pie-callouts';
import { ABatteryComponent, AScopeSelectComponent, AVoicePanelComponent, ScopeChange, TECH_PALETTE, pieSlicePath, polar, tween } from './a-shared';

type Dim = 'resistance' | 'resilience' | 'readiness';
type CellState = 'green' | 'orange' | 'red';
interface Metrics { riskRemoved: number; partialMitigated: number; unmitigated: number }
interface Slice {
  technology: string; value: number; percentage: number; color: string; path: string;
  labelX: number; labelY: number; midAngle: number; startAngle: number; endAngle: number; iconSize: number; fontSize: number;
}
interface Tip { x: number; y: number; title: string; text: string }

/** Dimension colours: legacy blue / violet / amber series, expressed as tokens. */
const DIM_COLOR: Record<Dim, string> = {
  resistance: 'var(--cq-accent-2)',
  resilience: 'var(--cq-accent)',
  readiness: 'var(--cq-accent-3)',
};

/* Legacy hardcoded posture tables (cyq-3r-combined-dashboard.component.ts), kept verbatim. */
const TECH_POSTURE: Record<string, Metrics> = {
  ActiveDirectory: { riskRemoved: 58, partialMitigated: 16, unmitigated: 26 },
  AntiMalware: { riskRemoved: 60, partialMitigated: 16, unmitigated: 24 },
  AppSec: { riskRemoved: 60, partialMitigated: 15, unmitigated: 25 },
  DataSec: { riskRemoved: 58, partialMitigated: 15, unmitigated: 27 },
  EmailSec: { riskRemoved: 57, partialMitigated: 16, unmitigated: 27 },
  EndpointSecurity: { riskRemoved: 65, partialMitigated: 14, unmitigated: 21 },
  IAM: { riskRemoved: 58, partialMitigated: 16, unmitigated: 26 },
  IPS: { riskRemoved: 59, partialMitigated: 15, unmitigated: 26 },
  Microsegmentation: { riskRemoved: 61, partialMitigated: 14, unmitigated: 25 },
  NAC: { riskRemoved: 48, partialMitigated: 19, unmitigated: 33 },
  NGFW: { riskRemoved: 56, partialMitigated: 16, unmitigated: 28 },
  RoutersSwitches: { riskRemoved: 49, partialMitigated: 19, unmitigated: 32 },
  SDWAN: { riskRemoved: 54, partialMitigated: 16, unmitigated: 30 },
  SWG: { riskRemoved: 55, partialMitigated: 18, unmitigated: 27 },
  SecMon: { riskRemoved: 55, partialMitigated: 17, unmitigated: 28 },
  VM: { riskRemoved: 38, partialMitigated: 24, unmitigated: 38 },
  VPN: { riskRemoved: 65, partialMitigated: 13, unmitigated: 22 },
  WAF: { riskRemoved: 61, partialMitigated: 15, unmitigated: 24 },
  Wireless: { riskRemoved: 62, partialMitigated: 14, unmitigated: 24 },
  'Aggregate average': { riskRemoved: 58, partialMitigated: 16, unmitigated: 26 },
  All: { riskRemoved: 58, partialMitigated: 16, unmitigated: 26 },
};
const DIM_POSTURE: Record<Dim, Metrics> = {
  resistance: { riskRemoved: 62, partialMitigated: 15, unmitigated: 23 },
  resilience: { riskRemoved: 58, partialMitigated: 16, unmitigated: 26 },
  readiness: { riskRemoved: 54, partialMitigated: 18, unmitigated: 28 },
};

const CX = 210, CY = 210, R = 126;

@Component({
  selector: 'cq-a-three-r-combined',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CyqIconComponent, CountUpDirective, ABatteryComponent, AScopeSelectComponent, AVoicePanelComponent],
  template: `
    <div class="w">
      @if (part === 'all') {
      <div class="toolbar">
        <span class="cq-chip"><cq-icon name="layers" [size]="12" />Multi-layer posture</span>
        <span class="sp"></span>
        <cq-a-scope (scopeChanged)="onScope($event)" />
      </div>
      }

      <!-- Headline: bottom line + three R cards -->
      @if (part === 'all' || part === 'bottom' || part === 'rrr') {
      <section class="headline" [class.solo-rrr]="part === 'rrr'">
        @if (part !== 'rrr') {
        <div class="bottom-line" [class.solo]="part === 'bottom'">
          <!-- Bottom line is text only: the score meter lives in the Overall score widget (client request). -->
          @if (part !== 'bottom') {
          <div class="shield-col">
            <div class="shield">
              <svg viewBox="0 0 100 120" aria-hidden="true">
                <defs><clipPath id="a3rShieldClip"><path [attr.d]="shieldPath" /></clipPath></defs>
                <path [attr.d]="shieldPath" class="sh-bg" />
                <g clip-path="url(#a3rShieldClip)">
                  <rect class="sh-fill" x="0" [attr.y]="shieldFillY()" width="100" [attr.height]="shieldFillH()" />
                </g>
                <path [attr.d]="shieldPath" class="sh-stroke" />
              </svg>
              <div class="sh-text">
                <span class="sh-score" [cqCountUp]="cyqScore()"></span>
                <span class="sh-lbl">CyQ</span>
              </div>
            </div>
            <span class="sh-status">{{ cyqStatus() }}</span>
          </div>
          }
          <div class="bl">
            <span class="cq-label">The bottom line</span>
            <p class="bl-desc">
              Your cyber posture is <b>{{ cyqStatus() }} ({{ cyqScore() }}/100)</b> — integrated across Resistance, Resilience, and Readiness — but key
              <span class="hl-bad">critical gaps</span> still remain. The good news: your team can handle most of it
              <span class="hl-good">with existing resources</span> and reach <span class="hl-good">Leading (~{{ targetScore }})</span>; estimated budget needed: <b>{{ budgetNeeded }}</b>.
            </p>
            <blockquote>
              Just as a person has an IQ, your cyber has a Quotient — security is never a single straight line; it turns on many moving parts at once. CyQ weighs hundreds of signals from your own environment into one number you can trust: your Cyber Quotient.
            </blockquote>
          </div>
        </div>
        }

        @if (part === 'rrr' || part === 'all') {
          <div class="brick-toolbar" role="group" aria-label="Brick chart layout">
            <span class="cq-label">Chart layout</span>
            <div class="cq-seg">
              <button type="button" [class.is-active]="links.brickLayout() === 'grid'" (click)="links.setBrickLayout('grid')">Grid</button>
              <button type="button" [class.is-active]="links.brickLayout() === 'strip'" (click)="links.setBrickLayout('strip')">Strip</button>
            </div>
          </div>
        }

        @if (part !== 'bottom') {
        @for (card of summaryCards; track card.key; let ci = $index) {
          <button type="button" class="rcard cq-anim-host" [class.active]="dim() === card.key" [style.--c]="dimColor(card.key)"
                  [attr.aria-pressed]="dim() === card.key" (click)="selectDimension(card.key)"
                  (pointerleave)="hoverCell.set(null)">
            <div class="rhead">
              <span class="cq-dot" [style.background]="dimColor(card.key)"></span>
              <span class="rname">{{ card.label }}</span>
              @if (dim() === card.key) { <cq-icon name="check" [size]="14" class="rcheck" /> }
            </div>
            <div class="ticket" [class.ticket-strip]="links.brickLayout() === 'strip'" aria-hidden="true">
              @for (cell of cells(card); track $index; let i = $index) {
                <span class="tc" [class]="'tc ' + cell" [style.--d]="i + ci * 12"
                      [class.lit]="hoverCell()?.key === card.key && hoverCell()?.state === cell"
                      [class.dim]="hoverCell()?.key === card.key && hoverCell()?.state !== cell"
                      [title]="cellHoverLabel(card, cell)"
                      (pointerenter)="hoverCell.set({ key: card.key, state: cell })"></span>
              }
            </div>
            <div class="rlegend">
              <div class="lr" [class.lit]="isLit(card.key, 'green')" (pointerenter)="hoverCell.set({ key: card.key, state: 'green' })">
                <span class="sw rem"></span><span class="lt">Risk removed</span><b class="lv acc">{{ cardMetrics(card).riskRemoved }}%</b>
              </div>
              <div class="lr" [class.lit]="isLit(card.key, 'orange')" (pointerenter)="hoverCell.set({ key: card.key, state: 'orange' })">
                <span class="sw part"></span><span class="lt">Partially mitigated</span><b class="lv">{{ cardMetrics(card).partialMitigated }}%</b>
              </div>
              <div class="lr" [class.lit]="isLit(card.key, 'red')" (pointerenter)="hoverCell.set({ key: card.key, state: 'red' })">
                <span class="sw un"></span><span class="lt">Unmitigated</span><b class="lv muted">{{ cardMetrics(card).unmitigated }}%</b>
              </div>
            </div>
          </button>
        }
        }
      </section>
      }

      <!-- Detail: technology contribution pie + battery drill-down -->
      @if (part === 'all' || part === 'contrib') {
      <section class="detail" [class.solo]="part === 'contrib'">
        @if (part === 'all') {
        <header class="dh">
          <h4>{{ activeCard().label }} technology contribution</h4>
          <p>Pie shows the {{ activeCard().label.toLowerCase() }} share of each technology. Click a slice to inspect its battery.</p>
        </header>
        } @else {
        <header class="dh dh-solo">
          <span class="dh-r"><span class="cq-dot" [style.background]="dimColor(dim())"></span>{{ activeCard().label }}</span>
          <p>Share of the {{ activeCard().label.toLowerCase() }} score by technology. Click a slice to select it.</p>
        </header>
        }
        <div class="dl" [class.solo]="part === 'contrib'">
          <div class="pie-wrap" (pointerleave)="tip.set(null)">
            <svg viewBox="0 0 420 420" class="pie" role="img" aria-label="3 R technology contribution pie chart">
              <g class="pie-in">
                @for (s of slices(); track s.technology) {
                  <g class="sg" [attr.transform]="sliceTransform(s)" tabindex="0" role="button"
                     [attr.aria-label]="s.technology + ': ' + s.percentage + '% contribution'"
                     [attr.aria-pressed]="selectedTech() === s.technology"
                     (click)="selectTechnology(s.technology)" (keydown.enter)="selectTechnology(s.technology)" (keydown.space)="selectTechnology(s.technology); $event.preventDefault()"
                     (pointermove)="showTip($event, s.technology, s.percentage + '% contribution · effective ' + s.value + '%')">
                    <path [attr.d]="s.path" [style.fill]="s.color" class="slice" [class.on]="selectedTech() === s.technology" [class.off]="!!selectedTech() && selectedTech() !== s.technology" />
                    @let co = pieCo(s);
                    @if (co.showLeader) {
                      <polyline class="leader" [attr.points]="co.points" />
                      <text class="co-lbl" [attr.x]="co.tx" [attr.y]="co.ty" [attr.text-anchor]="co.anchor" [attr.dominant-baseline]="co.baseline">{{ s.technology }}</text>
                      <text class="co-sub" [attr.x]="co.tx" [attr.y]="co.subY" [attr.text-anchor]="co.anchor" [attr.dominant-baseline]="co.baseline">{{ s.percentage }}%</text>
                    }
                  </g>
                }
              </g>
              <circle [attr.cx]="cx" [attr.cy]="cy" r="56" class="core" (click)="selectedTech() && selectTechnology(selectedTech())" />
              @if (selectedTech()) { <text [attr.x]="cx" y="200" text-anchor="middle" class="core-lbl">TECH</text> }
              <text [attr.x]="cx" [attr.y]="selectedTech() ? 222 : 214" text-anchor="middle" class="core-val">{{ selectedTech() || activeCard().label }}</text>
            </svg>
            <div class="pie-keys" aria-hidden="false">
              @for (s of slices(); track s.technology) {
                @if (!pieCo(s).showLeader) {
                  <button type="button" class="key" (click)="selectTechnology(s.technology)">
                    <i [style.background]="s.color"></i><span>{{ s.technology }}</span><b>{{ s.percentage }}%</b>
                  </button>
                }
              }
            </div>
          </div>

          @if (part === 'all' && displayRow(); as row) {
            <div class="drill" [style.--c]="batteryColor()">
              <span class="cq-label">{{ activeCard().label }} battery drill-down</span>
              <h5>{{ row.technology }}</h5>
              <p class="note">
                @if (selectedTech()) { <span class="cq-dot" [style.background]="batteryColor()"></span>Selected slice: {{ row.technology }} }
                @else { Aggregate average across all technologies }
              </p>
              <cq-a-battery [color]="batteryColor()" [removed]="techMetrics(row).riskRemoved" [partial]="techMetrics(row).partialMitigated" [unmitigated]="techMetrics(row).unmitigated" />
              <button type="button" class="cq-btn voice cq-anim-host" (click)="voiceCategory.set(row.technology)" [title]="'Open Executive Voice for ' + row.technology + ' controls'">
                <cq-icon name="book" [size]="14" />Executive voice for {{ row.technology }}<cq-icon name="arrow-up-right" [size]="14" />
              </button>
            </div>
          }
        </div>
      </section>
      }

      @if (tip(); as t) {
        <div class="cq-tooltip tip" [style.left.px]="t.x" [style.top.px]="t.y"><strong>{{ t.title }}</strong>{{ t.text }}</div>
      }
      @if (voiceCategory(); as cat) {
        <cq-a-voice-panel [category]="cat" mode="exec" [resolve]="resolveVoice" (closed)="voiceCategory.set(null)" />
      }
    </div>
  `,
  styles: [`
    :host { display: block; position: relative; min-width: 0; }
    .w { display: flex; flex-direction: column; gap: var(--cq-s4); min-width: 0; }
    .toolbar { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }
    .sp { flex: 1; }

    /* ---- headline ---- */
    .headline { display: grid; grid-template-columns: 1fr; gap: var(--cq-s3); }
    @container w2 (min-width: 620px) { .headline { grid-template-columns: repeat(3, minmax(0, 1fr)); } .bottom-line { grid-column: 1 / -1; } }
    @container w2 (min-width: 1180px) { .headline { grid-template-columns: minmax(340px, 1.45fr) repeat(3, minmax(0, 1fr)); } .bottom-line { grid-column: auto; } }

    .bottom-line { display: flex; gap: var(--cq-s4); align-items: center; padding: var(--cq-s4); border-radius: var(--cq-r-inner); background: var(--cq-surface-2); border: 1px solid var(--cq-border); animation: cq-rise 600ms var(--cq-ease) both; }
    @container w2 (max-width: 459px) { .bottom-line { flex-direction: column; align-items: flex-start; } }
    .shield-col { display: flex; flex-direction: column; align-items: center; gap: 6px; flex: none; min-width: 84px; }
    .shield { position: relative; width: 76px; height: 92px; }
    .shield svg { width: 100%; height: 100%; filter: drop-shadow(0 6px 14px color-mix(in srgb, var(--cq-good) 35%, transparent)); }
    .sh-bg { fill: var(--cq-surface-3); }
    .sh-stroke { fill: none; stroke: var(--cq-border-strong); stroke-width: 2.5; }
    .sh-fill { fill: var(--cq-good); opacity: .9; transform-box: fill-box; transform-origin: bottom; animation: rise-fill var(--cq-d-draw) var(--cq-ease) both; }
    @keyframes rise-fill { from { transform: scaleY(0); } }
    .sh-text { position: absolute; inset: 0; display: flex; flex-direction: column; align-items: center; justify-content: center; line-height: 1; }
    .sh-score { font: 700 26px/1 var(--cq-font-sans); letter-spacing: -.02em; font-variant-numeric: tabular-nums; color: var(--cq-text); }
    .sh-lbl { font: var(--cq-text-label); color: var(--cq-text-2); margin-top: 2px; }
    .sh-status { font: var(--cq-text-small); font-weight: 700; color: var(--cq-good); text-align: center; }
    .bl { display: flex; flex-direction: column; gap: 8px; min-width: 0; flex: 1; }
    .bl-desc { margin: 0; font: var(--cq-text-body); color: var(--cq-text-2); }
    .bl-desc b { color: var(--cq-text); }
    .hl-bad { color: var(--cq-critical); font-weight: 700; }
    .hl-good { color: var(--cq-good); font-weight: 700; }
    blockquote { margin: 0; padding: 8px 12px; border-left: 3px solid var(--cq-accent); background: var(--cq-accent-soft); border-radius: 0 var(--cq-r-chip) var(--cq-r-chip) 0; font: var(--cq-text-small); font-style: italic; color: var(--cq-text-2); }

    .rcard {
      --c: var(--cq-accent); --bs-button-radius-soft: var(--cq-r-inner);
      display: flex; flex-direction: column; gap: var(--cq-s3); align-items: stretch; text-align: left; min-width: 0;
      padding: var(--cq-s4); border-radius: var(--cq-r-inner); border: 1px solid var(--cq-border); background: var(--cq-surface-2);
      cursor: pointer; font: inherit; color: inherit;
      transition: border-color var(--cq-d-base) var(--cq-ease), transform var(--cq-d-base) var(--cq-ease), background-color var(--cq-d-base) var(--cq-ease), box-shadow var(--cq-d-base) var(--cq-ease);
      animation: cq-rise 600ms var(--cq-ease) both;
    }
    .rcard:hover { border-color: var(--cq-border-strong); transform: translateY(-2px); }
    .rcard.active { border-color: color-mix(in srgb, var(--c) 55%, var(--cq-border)); background: color-mix(in srgb, var(--c) 5%, var(--cq-surface-2)); box-shadow: 0 0 0 1px color-mix(in srgb, var(--c) 28%, transparent); }
    .rcard:focus-visible { outline: 2px solid var(--cq-accent); outline-offset: 2px; }
    .rhead { display: flex; align-items: center; gap: 8px; }
    .rname { font: var(--cq-text-title); font-size: 15px; color: var(--cq-text); }
    .rcheck { margin-left: auto; color: var(--c); }
    .brick-toolbar { grid-column: 1 / -1; display: flex; align-items: center; gap: 12px; flex-wrap: wrap; margin-bottom: 4px; }
    .brick-toolbar .cq-label { margin: 0; }
    .ticket { display: grid; grid-template-columns: repeat(10, minmax(0, 1fr)); gap: 2px; width: 100%; max-width: 220px; align-self: center; }
    .ticket.ticket-strip { grid-template-columns: repeat(100, minmax(0, 1fr)); max-width: 100%; gap: 1px; height: 10px; align-items: stretch; }
    .tc { aspect-ratio: 1; border-radius: 2px; border: 1px solid var(--cq-border); animation: cell-in 380ms var(--cq-ease) both; animation-delay: calc(var(--d) * 5ms); transition: opacity var(--cq-d-fast) var(--cq-ease), transform var(--cq-d-fast) var(--cq-ease); }
    .ticket-strip .tc { aspect-ratio: auto; height: 100%; min-width: 0; border-radius: 1px; }
    .tc.green { background: var(--c); border-color: var(--c); }
    .tc.orange { background: repeating-linear-gradient(-45deg, var(--c) 0 1px, transparent 1px 3px); border-color: color-mix(in srgb, var(--c) 45%, transparent); }
    .ticket-strip .tc.orange { background: repeating-linear-gradient(-45deg, var(--c) 0 0.5px, transparent 0.5px 2px); }
    .tc.red { background: transparent; border: 1px solid color-mix(in srgb, var(--c) 35%, var(--cq-border-strong)); }
    .tc.lit { transform: scale(1.12); }
    .tc.dim { opacity: .25; }
    @keyframes cell-in { from { opacity: 0; transform: scale(.3); } }
    .rlegend { display: flex; flex-direction: column; gap: 4px; padding: 8px 10px; border-radius: var(--cq-r-chip); background: var(--cq-surface-2); border: 1px solid var(--cq-border); }
    .lr { display: flex; align-items: center; gap: 8px; padding: 2px 4px; border-radius: var(--cq-r-chip); transition: background-color var(--cq-d-fast) var(--cq-ease); }
    .lr.lit { background: var(--cq-surface-3); }
    .lt { flex: 1; font: var(--cq-text-small); color: var(--cq-text-2); }
    .lv { font: var(--cq-text-data); font-weight: 700; font-variant-numeric: tabular-nums; color: var(--cq-text-2); }
    .lv.acc { color: var(--c); }
    .lv.muted { color: var(--cq-text-3); }
    .sw { width: 10px; height: 10px; border-radius: 50%; flex: none; }
    .sw.rem { background: var(--c); box-shadow: 0 0 6px var(--c); }
    .sw.part { background: repeating-linear-gradient(-45deg, var(--c) 0 2px, transparent 2px 4px); border: 1px solid var(--c); }
    .sw.un { border: 1.5px solid var(--cq-border-strong); }

    /* ---- detail ---- */
    .detail { padding: var(--cq-s4); border-radius: var(--cq-r-inner); background: var(--cq-surface-2); border: 1px solid var(--cq-border); }
    .dh h4 { margin: 0; font: var(--cq-text-title); font-size: 15px; color: var(--cq-text); }
    .dh p { margin: 4px 0 0; font: var(--cq-text-small); color: var(--cq-text-3); }
    .dl { display: grid; grid-template-columns: 1fr; gap: var(--cq-s4); margin-top: var(--cq-s3); align-items: center; }
    @container w2 (min-width: 760px) { .dl { grid-template-columns: minmax(280px, 1fr) minmax(0, 1.1fr); } }
    .pie-wrap { display: grid; place-items: center; width: 100%; overflow: visible; }
    .pie { width: 100%; max-width: 380px; height: auto; overflow: visible; }
    .dl.solo .pie { max-width: min(100%, 400px); }
    .pie-in { transform-origin: 210px 210px; animation: pie-in 900ms var(--cq-ease) both; }
    @keyframes pie-in { from { opacity: 0; transform: rotate(-40deg) scale(.85); } }
    .sg { cursor: pointer; outline: none; transition: transform var(--cq-d-base) var(--cq-ease); }
    .slice { stroke: none; transition: opacity var(--cq-d-base) var(--cq-ease), filter var(--cq-d-fast) var(--cq-ease); }
    .sg:hover .slice, .sg:focus-visible .slice { filter: brightness(1.12) saturate(1.1); }
    .sg:focus-visible .slice { filter: brightness(1.08); outline: 1px solid var(--cq-border-strong); }
    .slice.on { filter: brightness(1.1); }
    .slice.off { opacity: .55; }
    .leader { fill: none; stroke: var(--cq-border-strong); stroke-width: 1; vector-effect: non-scaling-stroke; }
    .co-lbl { fill: var(--cq-text); font: 600 9px/1.2 var(--cq-font-sans); pointer-events: none; }
    .co-sub { fill: var(--cq-text-2); font: 500 8px/1 var(--cq-font-mono); pointer-events: none; }
    .pie-keys { display: flex; flex-wrap: wrap; gap: 6px; justify-content: center; margin-top: 8px; max-width: 340px; }
    .pie-keys .key { display: inline-flex; align-items: center; gap: 6px; border: 1px solid var(--cq-border); border-radius: var(--cq-r-pill); padding: 4px 10px; background: var(--cq-surface-2); color: var(--cq-text-2); font: var(--cq-text-small); cursor: pointer; }
    .pie-keys .key i { width: 8px; height: 8px; border-radius: 50%; flex: none; }
    .pie-keys .key b { font: var(--cq-text-data); color: var(--cq-text); }
    .ico { pointer-events: none; filter: brightness(0) opacity(.72); }
    :host-context([data-theme="light"]) .ico { filter: none; }
    .sl { fill: var(--cq-text-inverse); font-family: var(--cq-font-mono); font-weight: 700; pointer-events: none; }
    .core { fill: var(--cq-surface-solid); stroke: var(--cq-border-strong); stroke-width: 1.5; cursor: pointer; }
    .core-lbl { font: var(--cq-text-label); letter-spacing: .1em; fill: var(--cq-text-3); pointer-events: none; }
    .core-val { font: 700 14px/1 var(--cq-font-sans); fill: var(--cq-text); pointer-events: none; }

    .drill { --c: var(--cq-accent); display: flex; flex-direction: column; gap: var(--cq-s2); min-width: 0; padding: var(--cq-s4); border-radius: var(--cq-r-inner); background: var(--cq-surface-2); border: 1px solid var(--cq-border); animation: cq-rise 500ms var(--cq-ease) both; }
    .drill h5 { margin: 0; font: var(--cq-text-h1); font-size: 20px; color: var(--cq-text); }
    .note { margin: 0 0 6px; display: flex; align-items: center; gap: 6px; font: var(--cq-text-small); color: var(--cq-text-3); }
    .voice { --bs-button-radius-soft: var(--cq-r-pill); align-self: flex-start; margin-top: 8px; min-height: 32px; height: auto; padding-block: 6px; text-align: left; color: var(--cq-accent); }
    .tip { position: absolute; }

    /* single-part layouts (dashboard widgets) */
    .headline.solo-rrr { grid-template-columns: repeat(3, minmax(0, 1fr)); }
    @container w2 (max-width: 700px) { .headline.solo-rrr { grid-template-columns: repeat(2, minmax(0, 1fr)); } }
    @container w2 (max-width: 459px) { .headline.solo-rrr { grid-template-columns: 1fr; } }
    @container w2 (max-width: 619px) { .solo-rrr .rcard { padding: var(--cq-s3); } .solo-rrr .rlegend { padding: 6px; } }
    .bottom-line.solo { padding: 0; background: transparent; border: 0; }
    .detail.solo { padding: 0; background: transparent; border: 0; }
    .dh-solo { display: flex; align-items: baseline; gap: 6px 12px; flex-wrap: wrap; }
    .dh-solo p { margin: 0; }
    .dh-r { display: inline-flex; align-items: center; gap: 6px; font: var(--cq-text-label); letter-spacing: .08em; text-transform: uppercase; color: var(--cq-text); }
    .dl.solo { grid-template-columns: 1fr; }
    .dl.solo .pie { max-width: 360px; }
    @container w2 (max-width: 360px) {
      .leader, .co-lbl, .co-sub { display: none; }
      .pie-keys { display: flex; }
    }
    @media (prefers-reduced-motion: reduce) { .tc, .pie-in, .sh-fill, .rcard, .bottom-line, .drill { animation: none; } }
  `],
})
export class AThreeRCombinedComponent implements OnDestroy {
  /** Dashboard widget split: 'bottom' (CyQ-3R-2-BL), 'rrr' (CyQ-3R-3-RRR), 'contrib' (CyQ-3R-4-TC). 'all' = the full composite. */
  @Input() part: 'all' | 'bottom' | 'rrr' | 'contrib' = 'all';
  private readonly host = inject(ElementRef<HTMLElement>);
  protected readonly links = inject(ThreeRLinks);
  private readonly data = endpoint<ExcelWidgetData>('3r-threat-posture');
  protected readonly rows: ThreeRTechnologyRow[] = this.data?.rows ?? [];
  protected readonly summaryCards: ThreeRSummaryCard[] = this.data?.summaryCards ?? [];
  protected readonly targetScore = this.data?.targetScore || 93;
  protected readonly budgetNeeded = this.data?.budgetNeeded || '$120k';
  protected readonly cx = CX;
  protected readonly cy = CY;
  protected readonly shieldPath = 'M 50 4 C 75 4, 92 12, 92 35 C 92 78, 62 108, 50 116 C 38 108, 8 78, 8 35 C 8 12, 25 4, 50 4 Z';

  /** Shared with the other 3 R widgets (R picked on the waffle cards, technology picked on the pie). */
  protected readonly dim = this.links.r;
  protected readonly selectedTech = this.links.tech;
  protected readonly hoverCell = signal<{ key: string; state: CellState } | null>(null);
  protected readonly tip = signal<Tip | null>(null);
  protected readonly voiceCategory = signal<string | null>(null);
  protected readonly slices = signal<Slice[]>([]);
  private cancelAnim: () => void = () => undefined;

  protected readonly cyqScore = computed(() => {
    if (this.data?.cyqScore !== undefined && this.data?.cyqScore !== null) return this.data.cyqScore;
    if (!this.summaryCards.length) return 71;
    const product = this.summaryCards.map(c => Math.max(1, c.value)).reduce((a, v) => a * v, 1);
    return Math.round(Math.pow(product, 1 / this.summaryCards.length));
  });
  protected readonly cyqStatus = computed(() => {
    if (this.data?.cyqStatus) return this.data.cyqStatus;
    const s = this.cyqScore();
    return s >= 80 ? 'Leading' : s >= 70 ? 'Strong' : s >= 50 ? 'Moderate' : 'Needs Improvement';
  });
  protected readonly shieldFillH = computed(() => 112 * (this.cyqScore() / 100));
  protected readonly shieldFillY = computed(() => 116 - this.shieldFillH());

  protected readonly activeCard = computed<ThreeRSummaryCard>(() =>
    this.summaryCards.find(c => c.key === this.dim()) ?? { key: 'resistance', label: 'Resistance', value: 0, coveredOf: 0, color: '#2563eb' });

  private readonly aggregateRow = computed<ThreeRTechnologyRow | null>(() => {
    if (!this.rows.length) return null;
    const avg = (d: Dim): ScoreBand => ({
      effective: Math.round(this.rows.reduce((s, r) => s + r[d].effective, 0) / this.rows.length),
      coverage: Math.round(this.rows.reduce((s, r) => s + r[d].coverage, 0) / this.rows.length),
      color: this.activeCard().color,
    });
    return { technology: 'Aggregate average', resistance: avg('resistance'), resilience: avg('resilience'), readiness: avg('readiness') };
  });
  protected readonly displayRow = computed(() => this.rows.find(r => r.technology === this.selectedTech()) ?? this.aggregateRow());
  protected readonly batteryColor = computed(() => DIM_COLOR[this.dim()]);

  constructor() {
    this.slices.set(this.targetSlices());
    // Re-flow the pie whenever the R or the technology changes (here or in a linked widget).
    let first = true;
    effect(() => {
      this.dim(); this.selectedTech();
      if (first) { first = false; return; }
      untracked(() => this.animate());
    });
  }
  ngOnDestroy(): void { this.cancelAnim(); }

  protected dimColor(k: Dim): string { return DIM_COLOR[k]; }
  protected activeBand(row: ThreeRTechnologyRow): ScoreBand { return row[this.dim()]; }
  protected icon(tech: string): string { return getTechIconDataUri(tech); }

  /* ---- legacy interactions ---- */
  protected onScope(scope: ScopeChange): void {
    if (scope.tech && scope.tech !== 'All Technologies') {
      const t = scope.tech.toLowerCase();
      const match = this.rows.find(r => r.technology.toLowerCase().includes(t) || t.includes(r.technology.toLowerCase()));
      if (match) this.selectedTech.set(match.technology);
    } else {
      this.selectedTech.set('');
    }
  }
  protected selectDimension(d: Dim): void { this.dim.set(d); this.selectedTech.set(''); }
  protected selectTechnology(t: string): void {
    if (!t) return;
    this.selectedTech.set(this.selectedTech() === t ? '' : t);
  }

  /* ---- legacy metrics ---- */
  protected cardMetrics(card: ThreeRSummaryCard): Metrics {
    if (card?.key && DIM_POSTURE[card.key]) return DIM_POSTURE[card.key];
    const rem = Math.max(20, Math.min(85, Math.round(card?.value || 58)));
    const part = Math.max(10, Math.min(30, Math.round((100 - rem) * 0.38)));
    return { riskRemoved: rem, partialMitigated: part, unmitigated: Math.max(5, 100 - rem - part) };
  }
  protected techMetrics(row: ThreeRTechnologyRow): Metrics {
    const raw = (row?.technology || '').replace(/[\s&-]+/g, '').toLowerCase();
    for (const [k, m] of Object.entries(TECH_POSTURE)) if (k.replace(/[\s&-]+/g, '').toLowerCase() === raw) return m;
    const rem = Math.max(20, Math.min(85, Math.round(this.activeBand(row).effective || 58)));
    const part = Math.max(10, Math.min(30, Math.round((100 - rem) * 0.38)));
    return { riskRemoved: rem, partialMitigated: part, unmitigated: Math.max(5, 100 - rem - part) };
  }
  protected cells(card: ThreeRSummaryCard): CellState[] {
    const m = this.cardMetrics(card);
    return Array.from({ length: 100 }, (_, i) => (i < m.riskRemoved ? 'green' : i < m.riskRemoved + m.partialMitigated ? 'orange' : 'red'));
  }
  protected cellHoverLabel(card: ThreeRSummaryCard, s: CellState): string {
    const m = this.cardMetrics(card);
    return s === 'green' ? `Risk removed: ${m.riskRemoved}%` : s === 'orange' ? `Partially mitigated: ${m.partialMitigated}%` : `Unmitigated: ${m.unmitigated}%`;
  }
  protected isLit(key: string, s: CellState): boolean { const h = this.hoverCell(); return !!h && h.key === key && h.state === s; }

  /* ---- exec voice (legacy getModalControls) ---- */
  protected readonly resolveVoice = (query: string): ExcelControlVoice[] => {
    const cat = (this.voiceCategory() || '').toLowerCase();
    if (!cat) return [];
    let list: ExcelControlVoice[] = [];
    for (const [key, val] of Object.entries(EXCEL_EXEC_VOICES_BY_CATEGORY)) {
      if (key.toLowerCase().includes(cat) || cat.includes(key.toLowerCase())) list.push(...val);
      else {
        const m = val.filter(v => v.tech.toLowerCase().includes(cat) || cat.includes(v.tech.toLowerCase()));
        if (m.length) list.push(...m);
      }
    }
    if (!list.length) list = Object.values(EXCEL_EXEC_VOICES_BY_CATEGORY).flat();
    const q = query.trim().toLowerCase();
    if (q) return list.filter(i => i.controlId.toLowerCase().includes(q) || i.sentence.toLowerCase().includes(q) || i.tech.toLowerCase().includes(q));
    return list;
  };

  /* ---- pie (legacy computeTargetPieSlices) ---- */
  private targetSlices(): Slice[] {
    const sel = this.selectedTech();
    const values = this.rows.map(r => this.activeBand(r).effective);
    const total = values.reduce((s, v) => s + v, 0) || 1;
    const names = this.rows.map(r => r.technology);
    const si = sel ? names.indexOf(sel) : -1;
    let cursor = -90;
    let angles: { a0: number; a1: number; icon: number; font: number }[];
    if (si !== -1) {
      const selAngle = 360 * 0.6, rest = 360 - selAngle;
      const unsel = values.reduce((s, v, i) => (i === si ? s : s + v), 0) || 1;
      angles = names.map((_, i) => {
        const span = i === si ? selAngle : (values[i] / unsel) * rest;
        const a = { a0: cursor, a1: cursor + span, icon: i === si ? 30 : 16, font: i === si ? 11 : 6.5 };
        cursor += span; return a;
      });
    } else {
      angles = values.map(v => { const span = (v / total) * 360; const a = { a0: cursor, a1: cursor + span, icon: 24, font: 8.5 }; cursor += span; return a; });
    }
    return this.rows.map((row, i) => {
      const { a0, a1, icon, font } = angles[i];
      return this.makeSlice(row.technology, this.activeBand(row).effective, total, TECH_PALETTE[i % 10], a0, a1, icon, font);
    });
  }
  private makeSlice(technology: string, value: number, total: number, color: string, a0: number, a1: number, iconSize: number, fontSize: number): Slice {
    const mid = (a0 + a1) / 2;
    const p = polar(CX, CY, R * 0.68, mid);
    return {
      technology, value, color, percentage: total > 0 ? Math.round((value / total) * 100) : 0,
      path: pieSlicePath(CX, CY, R, a0, a1), labelX: p.x, labelY: p.y, midAngle: mid, startAngle: a0, endAngle: a1, iconSize, fontSize,
    };
  }
  private animate(): void {
    const target = this.targetSlices();
    const from = this.slices();
    this.cancelAnim();
    if (!from.length) { this.slices.set(target); return; }
    this.cancelAnim = tween(480, e => {
      this.slices.set(target.map(t => {
        const s = from.find(f => f.technology === t.technology) ?? t;
        const lerp = (a: number, b: number) => a + (b - a) * e;
        const sl = this.makeSlice(t.technology, t.value, 1, t.color, lerp(s.startAngle, t.startAngle), lerp(s.endAngle, t.endAngle), lerp(s.iconSize, t.iconSize), lerp(s.fontSize, t.fontSize));
        return { ...sl, percentage: t.percentage };
      }));
    }, () => this.slices.set(target));
  }

  protected sliceTransform(s: Slice): string | null {
    if (this.selectedTech() !== s.technology) return null;
    const rad = ((s.midAngle - 90) * Math.PI) / 180;
    return `translate(${(Math.cos(rad) * 10).toFixed(1)} ${(Math.sin(rad) * 10).toFixed(1)})`;
  }
  protected pieCo(s: Slice) {
    return pieCalloutGeom(
      CX, CY, R - 2,
      { startAngle: s.startAngle, endAngle: s.endAngle, label: s.technology, sublabel: `${s.percentage}%` },
      { elbow: 10, labelR: R + 56, minSpan: 8 },
    );
  }

  protected showTip(e: PointerEvent, title: string, text: string): void {
    const r = (this.host.nativeElement as HTMLElement).getBoundingClientRect();
    this.tip.set({ x: e.clientX - r.left, y: e.clientY - r.top, title, text });
  }
}
