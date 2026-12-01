import { ChangeDetectionStrategy, Component, ElementRef, HostListener, ViewChild, computed, inject, signal } from '@angular/core';
import { CyqIconComponent } from '../../../ui/cyq-icon.component';
import { CountUpDirective } from '../../../ui/interaction.directives';
import { InsightComponent, TechGlyphComponent } from '../../../ui/viz/viz';
import { endpoint } from '../../../dashboard-2/dash2.model';
import { G2Tip, G2_TIP_CSS, fmtInt, fmtMoney, g2TechLabel, g2TipAbove, g2TipAt } from './g2-shared';

/*
 * Priority — where to focus. Visual-first re-presentation of the client's Priority Focus widget.
 * Same payload (priority-focus) and the same zone classification / bubble scaling / heat aggregation as the
 * Dashboard 2 port (dashboard-2/widgets/b/priority-focus.component.ts). Man-days and cost per zone come
 * straight from the payload's `quadrants`, which are priced at the policy thresholds (Light effort · High risk).
 */

interface GapItem { id?: string; q: string; exec_voice?: string; g: string; w: string; capex?: string | number | null }
interface Quadrant { id: Zone; gaps: number; pct: number; riskCutPct: number; manDays: number; totalCost: number; opex: number; capex: number }
interface Payload { data: Record<string, any>; detail: Record<string, GapItem[]>; total_controls: number; open_gaps: number; quadrants?: Quadrant[] }
type ViewMode = 'overall' | 'engine' | 'work';
type Zone = 'qw' | 'bb' | 'lh' | 'bg';
interface Bubble { key: string; e: number; r: number; v: number; base: number; q: Zone; x: number; y: number; radius: number; ghost: number }
interface Row { nm: string; qw: number; bb: number; lh: number; bg: number; tot: number }
type Sel = { kind: 'cell'; e: number; r: number } | { kind: 'zone'; z: Zone };

const ZONES: Record<Zone, { name: string; icon: string; color: string; hint: string }> = {
  qw: { name: 'Quick Wins', icon: 'bolt', color: 'var(--cq-good)', hint: 'Low effort · high risk' },
  bb: { name: 'Big Bets', icon: 'target', color: 'var(--cq-critical)', hint: 'High effort · high risk' },
  lh: { name: 'Low-Hanging', icon: 'sparkle', color: 'var(--cq-medium)', hint: 'Low effort · low risk' },
  bg: { name: 'Backlog', icon: 'calendar', color: 'var(--cq-text-3)', hint: 'High effort · low risk' },
};
const ZONE_ORDER: Zone[] = ['qw', 'bb', 'lh', 'bg'];
const EFFORT = ['Light', 'Moderate', 'Project'];
const RISK = ['Low', 'Medium', 'High', 'Critical'];
const RISKCOL = ['var(--cq-low)', 'var(--cq-medium)', 'var(--cq-high)', 'var(--cq-critical)'];

@Component({
  selector: 'cq-g2-priority-focus',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CyqIconComponent, CountUpDirective, TechGlyphComponent, InsightComponent],
  template: `
    <div class="pf">
      <div class="ctl">
        <div class="cq-seg" role="tablist" aria-label="View">
          @for (v of viewOpts; track v.key) {
            <button role="tab" type="button" [class.is-active]="view() === v.key" [attr.aria-selected]="view() === v.key" (click)="setView(v.key)">{{ v.label }}</button>
          }
        </div>
        <span class="sp"></span>
        @if (dragOn() && !isPolicy()) {
          <button type="button" class="cq-btn cq-anim-host" (click)="resetFence()"><cq-icon name="refresh" [size]="13" />Reset lines</button>
        }
        <button type="button" class="cq-btn cq-anim-host" [class.on]="dragOn()" [attr.aria-pressed]="dragOn()" (click)="dragOn.set(!dragOn())"
                title="Move the policy lines that split the four zones">
          <cq-icon name="settings" [size]="13" />{{ dragOn() ? 'Moving lines' : 'Move zone lines' }}
        </button>
      </div>

      @if (filter(); as f) {
        <div class="fchip">
          @if (f.kind === 'engine') { <cq-tech-glyph [tech]="f.name" [size]="15" /> } @else { <cq-icon name="wrench" [size]="13" /> }
          <span>Showing <b>{{ f.kind === 'engine' ? techLabel(f.name) : f.name }}</b> · {{ fmt(filteredTotal()) }} of {{ fmt(openGaps) }} gaps</span>
          <button type="button" class="x" (click)="setFilter(null)" aria-label="Clear filter"><cq-icon name="close" [size]="12" /></button>
        </div>
      }

      <div class="layout">
        <!-- Risk × effort matrix: bubble area = open gaps -->
        <div class="chart" (pointerleave)="tip.set(null)">
          <svg #svg viewBox="0 0 600 334" class="quad" [class.grab]="dragOn()" role="group" aria-label="Risk by effort matrix; bubble area is open gaps">
            @for (z of zoneRects(); track z.q) {
              <rect [attr.x]="z.x" [attr.y]="z.y" [attr.width]="z.w" [attr.height]="z.h" class="zone" [class.hl]="zoneSel() === z.q" [style.--z]="zones[z.q].color" rx="4" />
            }
            @for (i of [1, 2]; track i) { <line [attr.x1]="xF(i)" [attr.y1]="PX.T" [attr.x2]="xF(i)" [attr.y2]="PX.B" class="gl" /> }
            @for (i of [1, 2, 3]; track i) { <line [attr.x1]="PX.L" [attr.y1]="yF(i)" [attr.x2]="PX.R" [attr.y2]="yF(i)" class="gl" /> }
            @for (e of EFFORT; track e; let i = $index) { <text [attr.x]="xCol(i)" [attr.y]="PX.B + 18" text-anchor="middle" class="ax">{{ e }}</text> }
            <text [attr.x]="(PX.L + PX.R) / 2" [attr.y]="PX.B + 36" text-anchor="middle" class="axt">EFFORT →</text>
            @for (r of RISK; track r; let ri = $index) { <text [attr.x]="PX.L - 8" [attr.y]="yRow(ri) + 4" text-anchor="end" class="ax" [style.fill]="RISKCOL[ri]">{{ r }}</text> }
            <text x="12" [attr.y]="(PX.T + PX.B) / 2" text-anchor="middle" class="axt" [attr.transform]="'rotate(-90 12 ' + (PX.T + PX.B) / 2 + ')'">RISK →</text>

            @for (b of bubbles(); track b.key; let i = $index) {
              <g class="bub" [class.sel]="isSel(b)" [class.dim]="zoneSel() && zoneSel() !== b.q" [style.--i]="i" [style.--z]="zones[b.q].color"
                 tabindex="0" role="button" [attr.aria-label]="RISK[b.r] + ' risk, ' + EFFORT[b.e] + ' effort: ' + b.v + ' gaps, ' + zones[b.q].name + '. Show gaps.'"
                 (pointermove)="bubTip($event, b)" (focus)="bubFocus($event, b)" (blur)="tip.set(null)"
                 (click)="select({ kind: 'cell', e: b.e, r: b.r })" (keydown.enter)="select({ kind: 'cell', e: b.e, r: b.r })"
                 (keydown.space)="$event.preventDefault(); select({ kind: 'cell', e: b.e, r: b.r })">
                <circle [attr.cx]="b.x" [attr.cy]="b.y" [attr.r]="Math.max(b.radius, b.ghost, 14)" class="hit" />
                @if (b.ghost) { <circle [attr.cx]="b.x" [attr.cy]="b.y" [attr.r]="b.ghost" class="ghost" /> }
                @if (b.v) { <circle [attr.cx]="b.x" [attr.cy]="b.y" [attr.r]="b.radius" class="dot" /> }
                @if (b.radius >= 12) { <text [attr.x]="b.x" [attr.y]="b.y + 4" text-anchor="middle" class="bv">{{ b.v }}</text> }
              </g>
            }

            <g class="fence" [class.drag]="dragOn()" (pointerdown)="startDrag($event)">
              <line [attr.x1]="xF(fenceE())" [attr.y1]="PX.T - 4" [attr.x2]="xF(fenceE())" [attr.y2]="PX.B + 4" class="fl" />
              <line [attr.x1]="PX.L - 4" [attr.y1]="yF(fenceR())" [attr.x2]="PX.R + 4" [attr.y2]="yF(fenceR())" class="fl" />
              @if (dragOn()) {
                <line [attr.x1]="xF(fenceE())" [attr.y1]="PX.T" [attr.x2]="xF(fenceE())" [attr.y2]="PX.B" class="fhit" />
                <line [attr.x1]="PX.L" [attr.y1]="yF(fenceR())" [attr.x2]="PX.R" [attr.y2]="yF(fenceR())" class="fhit" />
                <circle [attr.cx]="xF(fenceE())" [attr.cy]="yF(fenceR())" r="9" class="handle" tabindex="0" role="slider"
                        aria-label="Zone lines. Arrow keys move them." [attr.aria-valuetext]="'Low effort up to ' + EFFORT[fenceE() - 1] + ', act from ' + RISK[fenceR()] + ' risk'"
                        (keydown)="onHandleKey($event)" />
              }
            </g>
          </svg>
        </div>

        <!-- Side panel: detail · zone tiles · engine glyph rows · work heat cells -->
        <div class="side">
          @if (sel(); as s) {
            <div class="det">
              <div class="dh">
                <button type="button" class="cq-btn is-icon cq-anim-host" (click)="sel.set(null)" aria-label="Back"><cq-icon name="chevron-right" [size]="13" class="flip" /></button>
                <div class="dt">
                  <span class="ztag" [style.--z]="zones[selZone()].color"><cq-icon [name]="zones[selZone()].icon" [size]="12" />{{ zones[selZone()].name }}</span>
                  <h4>{{ s.kind === 'cell' ? RISK[s.r] + ' risk · ' + EFFORT[s.e] + ' effort' : 'All ' + zones[s.z].name }}</h4>
                </div>
                <span class="dn"><b>{{ fmt(detailItems().length) }}</b> gaps</span>
              </div>
              <span class="cq-label">Who owns them</span>
              <div class="engs">
                @for (e of detailEngines(); track e.name) {
                  <div class="eng" (pointerenter)="showTip($event.currentTarget, techLabel(e.name), e.count + ' of ' + detailItems().length + ' gaps')" (pointerleave)="tip.set(null)">
                    <span class="gl2" [style.color]="zones[selZone()].color"><cq-tech-glyph [tech]="e.name" [size]="15" /></span>
                    <span class="en">{{ techLabel(e.name) }}</span>
                    <span class="et"><span [style.width.%]="e.count / detailEngines()[0].count * 100" [style.background]="zones[selZone()].color"></span></span>
                    <b>{{ e.count }}</b>
                  </div>
                }
              </div>
              <span class="cq-label">What to fix</span>
              <ul class="gaps">
                @for (x of detailShown(); track $index) {
                  <li [style.--i]="$index">
                    <cq-tech-glyph [tech]="x.g" [size]="14" />
                    <span class="gq">{{ x.exec_voice || x.q }}</span>
                    <span class="gw">{{ x.w }}</span>
                  </li>
                } @empty { <li class="none">No gap detail recorded here{{ filter() ? ' for this filter' : '' }}.</li> }
              </ul>
              @if (detailItems().length > 5) {
                <button type="button" class="more" (click)="detailAll.set(!detailAll())">{{ detailAll() ? 'Show top 5' : 'Show all ' + fmt(detailItems().length) + ' gaps' }}</button>
              }
            </div>
          } @else if (view() === 'overall') {
            <div class="tiles">
              @for (z of zoneOrder; track z; let i = $index) {
                <button type="button" class="tile cq-anim-host" [style.--z]="zones[z].color" [style.--i]="i" (click)="select({ kind: 'zone', z })"
                        (pointerenter)="zoneHover.set(z)" (pointerleave)="zoneHover.set(null)" (focus)="zoneHover.set(z)" (blur)="zoneHover.set(null)"
                        [attr.aria-label]="zones[z].name + ': ' + zoneCounts()[z] + ' open gaps. Show them.'">
                  <span class="th"><span class="ti"><cq-icon [name]="zones[z].icon" [size]="14" /></span><span class="tn">{{ zones[z].name }}</span></span>
                  <span class="tv"><b [cqCountUp]="zoneCounts()[z]"></b><small>{{ pctOf(zoneCounts()[z], filteredTotal()) }}% of gaps</small></span>
                  <span class="tm"><span [style.width.%]="pctOf(zoneCounts()[z], filteredTotal())"></span></span>
                  @if (priced(); as p) {
                    <span class="tk"><cq-icon name="clock" [size]="11" /><span class="tt"><span [style.width.%]="pctOf(p[z].manDays, p.mdTotal)"></span></span><em>{{ fmt(p[z].manDays) }} md</em></span>
                    <span class="tk"><cq-icon name="coins" [size]="11" /><span class="tt"><span [style.width.%]="pctOf(p[z].totalCost, p.costTotal)"></span></span><em>{{ money(p[z].totalCost) }}</em></span>
                  }
                </button>
              }
            </div>
            @if (!priced()) { <p class="note">Man-days and cost are priced at the policy lines{{ filter() ? ' for all engines' : '' }}. {{ filter() ? 'Clear the filter' : 'Reset the lines' }} to see them.</p> }
          } @else {
            <div class="rows-h"><span class="cq-label">{{ view() === 'engine' ? 'Gaps per engine, split by zone' : 'Gaps per work type, by zone' }}</span><span class="hint">click to filter the map</span></div>
            @if (view() === 'engine') {
              <div class="erows">
                @for (r of shownRows(); track r.nm; let i = $index) {
                  <button type="button" class="erow" [class.on]="filter()?.name === r.nm" [style.--i]="i" (click)="toggleFilter('engine', r.nm)" [attr.aria-pressed]="filter()?.name === r.nm">
                    <span class="gl2"><cq-tech-glyph [tech]="r.nm" [size]="16" /></span>
                    <span class="en">{{ techLabel(r.nm) }}</span>
                    <span class="stack" [style.width.%]="r.tot / maxRow() * 100">
                      @for (z of zoneOrder; track z) {
                        @if (r[z]) { <span [style.flex-grow]="r[z]" [style.background]="zones[z].color" (pointermove)="cellTip($event, r, z)" (pointerleave)="tip.set(null)"></span> }
                      }
                    </span>
                    <b>{{ r.tot }}</b>
                  </button>
                }
              </div>
            } @else {
              <div class="heat" role="table" aria-label="Gaps per work type by zone">
                <div class="hrow hh" role="row">
                  <span role="columnheader"></span>
                  @for (z of zoneOrder; track z) { <span role="columnheader" [style.color]="zones[z].color" [title]="zones[z].name"><cq-icon [name]="zones[z].icon" [size]="12" /></span> }
                  <span role="columnheader">Σ</span>
                </div>
                @for (r of shownRows(); track r.nm; let i = $index) {
                  <button type="button" class="hrow" role="row" [class.on]="filter()?.name === r.nm" [style.--i]="i" (click)="toggleFilter('work', r.nm)" [attr.aria-pressed]="filter()?.name === r.nm">
                    <span class="hn" role="cell" [title]="r.nm">{{ r.nm }}</span>
                    @for (z of zoneOrder; track z) {
                      <span class="hc" role="cell" [style.--a]="heatPct(r[z])" [class.dark]="heatPct(r[z]) > 55" (pointermove)="cellTip($event, r, z)" (pointerleave)="tip.set(null)">{{ r[z] || '' }}</span>
                    }
                    <span class="ht" role="cell">{{ r.tot }}</span>
                  </button>
                }
              </div>
            }
            @if (rows().length > 8) {
              <button type="button" class="more" (click)="rowsAll.set(!rowsAll())">{{ rowsAll() ? 'Show top 8' : 'Show all ' + rows().length + (view() === 'engine' ? ' engines' : ' work types') }}</button>
            }
          }
        </div>
      </div>

      <cq-insight [tone]="'var(--cq-good)'"><span [innerHTML]="insight()"></span></cq-insight>

      @if (tip(); as t) { <div class="g2-tip" [style.left.px]="t.x" [style.top.px]="t.y"><strong>{{ t.title }}</strong>{{ t.text }}</div> }
    </div>
  `,
  styles: [G2_TIP_CSS, `
    :host { display: block; position: relative; min-width: 0; }
    .pf { display: flex; flex-direction: column; gap: 12px; min-width: 0; }
    .ctl { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }
    .sp { flex: 1; }
    .cq-btn.on { background: var(--cq-accent-soft); color: var(--cq-text); border-color: color-mix(in srgb, var(--cq-accent) 40%, transparent); }
    .fchip { align-self: flex-start; display: inline-flex; align-items: center; gap: 7px; height: 28px; padding: 0 4px 0 10px; border-radius: 999px;
             background: var(--cq-accent-soft); border: 1px solid color-mix(in srgb, var(--cq-accent) 35%, transparent); color: var(--cq-text-2); font: var(--cq-text-small); }
    .fchip b { color: var(--cq-text); }
    .fchip .x { display: grid; place-items: center; width: 22px; height: 22px; border: 0; border-radius: 50%; background: transparent; color: var(--cq-text-2); cursor: pointer; }
    .fchip .x:hover { background: var(--cq-surface-3); color: var(--cq-text); }
    .fchip .x:focus-visible { outline: 2px solid var(--cq-accent); }

    .layout { display: grid; grid-template-columns: minmax(0, 1fr); gap: 14px; }
    @container w2 (min-width: 880px) { .layout { grid-template-columns: minmax(0, 1.25fr) minmax(300px, 1fr); align-items: start; } }

    .quad { display: block; width: 100%; height: auto; overflow: visible; touch-action: none; }
    .zone { fill: color-mix(in srgb, var(--z) 9%, transparent); stroke: color-mix(in srgb, var(--z) 22%, transparent); stroke-width: 1; transition: fill var(--cq-d-base) var(--cq-ease); }
    .zone.hl { fill: color-mix(in srgb, var(--z) 20%, transparent); }
    .gl { stroke: var(--cq-border); stroke-width: 1; stroke-dasharray: 2 4; }
    .ax { font: 500 11px/1 var(--cq-font-mono); fill: var(--cq-text-2); }
    .axt { font: 600 9.5px/1 var(--cq-font-mono); letter-spacing: .1em; fill: var(--cq-text-3); }
    .bub { cursor: pointer; outline: none; animation: bub-in 700ms var(--cq-ease) both; animation-delay: calc(var(--i) * 45ms); transform-box: fill-box; transform-origin: center; }
    @keyframes bub-in { from { opacity: 0; transform: scale(.4); } }
    .bub .hit { fill: transparent; }
    .bub .dot { fill: color-mix(in srgb, var(--z) 78%, transparent); stroke: var(--z); stroke-width: 1.5; transition: r var(--cq-d-base) var(--cq-ease), opacity var(--cq-d-base) var(--cq-ease); }
    .bub .ghost { fill: none; stroke: var(--z); stroke-width: 1; stroke-dasharray: 3 3; opacity: .6; }
    .bub .bv { font: 700 12px/1 var(--cq-font-mono); fill: var(--cq-text); pointer-events: none; paint-order: stroke; stroke: color-mix(in srgb, var(--cq-surface-solid) 70%, transparent); stroke-width: 3px; }
    .bub:hover .dot, .bub:focus-visible .dot, .bub.sel .dot { stroke: var(--cq-text); stroke-width: 2; }
    .bub.dim { opacity: .3; }
    .fence .fl { stroke: var(--cq-text-2); stroke-width: 1.5; stroke-dasharray: 5 4; pointer-events: none; }
    .fence.drag .fl { stroke: var(--cq-accent); }
    .fence .fhit { stroke: transparent; stroke-width: 18; cursor: grab; }
    .handle { fill: var(--cq-accent); stroke: var(--cq-surface-solid); stroke-width: 3; cursor: grab; outline: none; }
    .handle:focus-visible { stroke: var(--cq-text); }

    .tiles { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 8px; }
    @container w2 (min-width: 560px) and (max-width: 879px) { .tiles { grid-template-columns: repeat(4, minmax(0, 1fr)); } }
    .tile { display: flex; flex-direction: column; gap: 7px; padding: 11px 12px; border-radius: 12px; text-align: left; cursor: pointer; min-width: 0;
            background: color-mix(in srgb, var(--z) 7%, var(--cq-surface-2)); border: 1px solid color-mix(in srgb, var(--z) 22%, transparent);
            animation: cq-rise 450ms var(--cq-ease) both; animation-delay: calc(var(--i) * 70ms); transition: border-color var(--cq-d-fast) var(--cq-ease), background-color var(--cq-d-fast) var(--cq-ease); }
    .tile:hover { border-color: color-mix(in srgb, var(--z) 55%, transparent); background: color-mix(in srgb, var(--z) 13%, var(--cq-surface-2)); }
    .tile:focus-visible { outline: 2px solid var(--cq-accent); outline-offset: 2px; }
    .th { display: flex; align-items: center; gap: 7px; min-width: 0; }
    .ti { display: grid; place-items: center; width: 24px; height: 24px; border-radius: 7px; color: var(--z); background: color-mix(in srgb, var(--z) 16%, transparent); flex: none; }
    .tn { font: 600 12px/1.2 var(--cq-font-sans); color: var(--cq-text); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    .tv { display: flex; align-items: baseline; gap: 6px; flex-wrap: wrap; }
    .tv b { font: var(--cq-text-metric-sm); font-variant-numeric: tabular-nums; color: var(--cq-text); }
    .tv small { font: var(--cq-text-data); color: var(--cq-text-3); }
    .tm, .tt { height: 5px; border-radius: 5px; background: var(--cq-surface-3); overflow: hidden; }
    .tm span, .tt span { display: block; height: 100%; border-radius: 5px; background: var(--z); transform-origin: left; animation: grow 900ms var(--cq-ease) both; }
    .tt span { background: color-mix(in srgb, var(--z) 60%, var(--cq-text-3)); }
    @keyframes grow { from { transform: scaleX(0); } }
    .tk { display: grid; grid-template-columns: 12px minmax(0, 1fr) auto; align-items: center; gap: 6px; color: var(--cq-text-3); }
    .tk em { font: 600 10.5px/1 var(--cq-font-mono); font-style: normal; color: var(--cq-text-2); white-space: nowrap; }
    .note { margin: 6px 0 0; font: var(--cq-text-small); color: var(--cq-text-3); }

    .rows-h { display: flex; align-items: baseline; justify-content: space-between; gap: 8px; margin-bottom: 6px; flex-wrap: wrap; }
    .hint { font: var(--cq-text-data); color: var(--cq-text-3); }
    .erows { display: flex; flex-direction: column; gap: 2px; }
    .erow { display: grid; grid-template-columns: 28px minmax(90px, 0.9fr) minmax(0, 1.4fr) 36px; align-items: center; gap: 8px; padding: 5px 6px; border-radius: 10px;
            border: 1px solid transparent; background: transparent; text-align: left; cursor: pointer; animation: cq-fade 400ms var(--cq-ease) both; animation-delay: calc(min(var(--i), 12) * 30ms); }
    .erow:hover { background: var(--cq-surface-2); }
    .erow.on { background: var(--cq-accent-soft); border-color: color-mix(in srgb, var(--cq-accent) 35%, transparent); }
    .erow:focus-visible, .hrow:focus-visible { outline: 2px solid var(--cq-accent); outline-offset: -2px; }
    .gl2 { display: grid; place-items: center; width: 26px; height: 26px; border-radius: 8px; color: var(--cq-text-2); background: var(--cq-surface-3); }
    .en { font: 600 12px/1.2 var(--cq-font-sans); color: var(--cq-text); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    .stack { display: flex; gap: 2px; height: 10px; min-width: 6px; transform-origin: left; animation: grow 800ms var(--cq-ease) both; }
    .stack span { min-width: 3px; border-radius: 3px; transition: filter var(--cq-d-fast) var(--cq-ease); }
    .stack span:hover { filter: brightness(1.2); }
    .erow b, .eng b { font: 600 12px/1 var(--cq-font-mono); color: var(--cq-text); text-align: right; }

    .heat { display: flex; flex-direction: column; gap: 3px; }
    .hrow { display: grid; grid-template-columns: minmax(0, 1fr) repeat(4, 38px) 38px; gap: 3px; align-items: center; padding: 0; border: 1px solid transparent; border-radius: 8px;
            background: transparent; text-align: left; cursor: pointer; animation: cq-fade 400ms var(--cq-ease) both; animation-delay: calc(min(var(--i), 12) * 30ms); }
    .hrow.hh { cursor: default; animation: none; font: var(--cq-text-label); color: var(--cq-text-3); }
    .hrow.hh span { display: grid; place-items: center; }
    .hrow:not(.hh):hover .hn { color: var(--cq-accent); }
    .hrow.on { border-color: color-mix(in srgb, var(--cq-accent) 45%, transparent); background: var(--cq-accent-soft); }
    .hn { font: var(--cq-text-small); color: var(--cq-text); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; padding-left: 6px; }
    .hc { height: 24px; display: grid; place-items: center; border-radius: 6px; font: 600 11px/1 var(--cq-font-mono); color: var(--cq-text);
          background: color-mix(in srgb, var(--cq-accent) calc(var(--a) * 1%), var(--cq-surface-2)); }
    .hc.dark { color: var(--cq-text-inverse); }
    .ht { font: 700 11px/1 var(--cq-font-mono); color: var(--cq-text); text-align: center; }

    .det { display: flex; flex-direction: column; gap: 9px; animation: cq-fade var(--cq-d-base) var(--cq-ease); }
    .dh { display: flex; align-items: center; gap: 10px; }
    .dt { flex: 1; min-width: 0; }
    .dt h4 { margin: 4px 0 0; font: var(--cq-text-title); color: var(--cq-text); }
    .ztag { display: inline-flex; align-items: center; gap: 4px; font: 700 11px/1 var(--cq-font-sans); color: var(--z); padding: 3px 8px; border-radius: 999px; background: color-mix(in srgb, var(--z) 14%, transparent); }
    .dn { font: var(--cq-text-small); color: var(--cq-text-3); }
    .dn b { font: var(--cq-text-metric-sm); color: var(--cq-text); margin-right: 3px; }
    .flip { transform: rotate(180deg); }
    .engs { display: grid; grid-template-columns: repeat(auto-fill, minmax(190px, 1fr)); gap: 3px 14px; }
    .eng { display: grid; grid-template-columns: 26px minmax(0, 1fr) 56px 30px; align-items: center; gap: 8px; padding: 2px 0; }
    .eng .gl2 { background: color-mix(in srgb, currentColor 12%, transparent); }
    .et { height: 5px; border-radius: 5px; background: var(--cq-surface-3); overflow: hidden; }
    .et span { display: block; height: 100%; border-radius: 5px; transform-origin: left; animation: grow 700ms var(--cq-ease) both; }
    .gaps { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; gap: 2px; max-height: 340px; overflow: auto; }
    .gaps li { display: grid; grid-template-columns: 16px minmax(0, 1fr); column-gap: 9px; row-gap: 2px; padding: 7px 8px; border-radius: 9px; background: var(--cq-surface-2);
               color: var(--cq-text-2); animation: cq-rise 350ms var(--cq-ease) both; animation-delay: calc(min(var(--i), 10) * 30ms); }
    .gaps li cq-tech-glyph { grid-row: span 2; margin-top: 2px; }
    .gq { font: var(--cq-text-small); color: var(--cq-text); }
    .gw { font: var(--cq-text-data); color: var(--cq-text-3); }
    .gaps li.none { display: block; text-align: center; color: var(--cq-text-3); font: var(--cq-text-small); }
    .more { align-self: flex-start; margin-top: 6px; height: 28px; padding: 0 12px; border-radius: 999px; border: 1px solid var(--cq-border); background: var(--cq-surface-2);
            color: var(--cq-text-2); font: var(--cq-text-small); font-weight: 600; cursor: pointer; }
    .more:hover { background: var(--cq-surface-3); color: var(--cq-text); }
    .more:focus-visible { outline: 2px solid var(--cq-accent); outline-offset: 2px; }
  `],
})
export class G2PriorityFocusComponent {
  @ViewChild('svg') private svg?: ElementRef<SVGSVGElement>;
  private readonly host = inject(ElementRef).nativeElement as HTMLElement;
  private readonly payload = endpoint<Payload>('priority-focus');

  protected readonly Math = Math;
  protected readonly zones = ZONES;
  protected readonly zoneOrder = ZONE_ORDER;
  protected readonly EFFORT = EFFORT;
  protected readonly RISK = RISK;
  protected readonly RISKCOL = RISKCOL;
  protected readonly fmt = fmtInt;
  protected readonly money = fmtMoney;
  protected readonly techLabel = g2TechLabel;
  protected readonly viewOpts: Array<{ key: ViewMode; label: string }> = [{ key: 'overall', label: 'Overall' }, { key: 'engine', label: 'By engine' }, { key: 'work', label: 'By work' }];

  private readonly DATA: Record<string, any> = this.payload?.data ?? { overall: {}, engine: {}, work: {} };
  private readonly DETAIL: Record<string, GapItem[]> = this.payload?.detail ?? {};
  protected readonly openGaps: number = this.payload?.open_gaps || 0;
  private readonly quadrants: Quadrant[] = this.payload?.quadrants ?? [];

  protected readonly PX = { L: 70, R: 592, T: 10, B: 290 };
  private readonly colW = (this.PX.R - this.PX.L) / 3;
  private readonly rowH = (this.PX.B - this.PX.T) / 4;
  protected xCol(e: number): number { return this.PX.L + this.colW * (e + 0.5); }
  protected yRow(r: number): number { return this.PX.B - this.rowH * (r + 0.5); }
  protected xF(k: number): number { return this.PX.L + this.colW * k; }
  protected yF(k: number): number { return this.PX.B - this.rowH * k; }

  protected readonly view = signal<ViewMode>('overall');
  protected readonly fenceE = signal(1);
  protected readonly fenceR = signal(2);
  protected readonly dragOn = signal(false);
  private readonly dragging = signal(false);
  protected readonly filter = signal<{ kind: 'engine' | 'work'; name: string } | null>(null);
  protected readonly sel = signal<Sel | null>(null);
  protected readonly zoneHover = signal<Zone | null>(null);
  protected readonly detailAll = signal(false);
  protected readonly rowsAll = signal(false);
  protected readonly tip = signal<G2Tip | null>(null);

  /** Zone classification against the policy fence (legacy quad()). */
  protected quad(e: number, r: number): Zone {
    const lowE = e < this.fenceE(), hiR = r >= this.fenceR();
    return hiR ? (lowE ? 'qw' : 'bb') : (lowE ? 'lh' : 'bg');
  }
  protected isPolicy(): boolean { return this.fenceE() === 1 && this.fenceR() === 2; }
  private cellValue(k: string): number {
    const f = this.filter();
    return f ? (this.DATA[f.kind]?.[k]?.[f.name] ?? 0) : (this.DATA['overall']?.[k] ?? 0);
  }

  protected readonly filteredTotal = computed(() => { this.filter(); return Object.keys(this.DATA['overall'] || {}).reduce((s, k) => s + this.cellValue(k), 0); });
  protected readonly zoneCounts = computed(() => {
    const z: Record<Zone, number> = { qw: 0, bb: 0, lh: 0, bg: 0 };
    this.filter();
    for (const k of Object.keys(this.DATA['overall'] || {})) { const [e, r] = k.split(',').map(Number); z[this.quad(e, r)] += this.cellValue(k); }
    return z;
  });
  /** Same sqrt scaling as the client widget; filtered bubbles keep the overall scale, with a dashed ghost of the full cell. */
  protected readonly bubbles = computed<Bubble[]>(() => {
    const overall = this.DATA['overall'] || {};
    const maxC = Math.max(1, ...Object.values(overall).map(v => v as number));
    const maxR = Math.min(this.colW, this.rowH) / 2 - 6;
    const rad = (v: number) => (v ? Math.max(6, 6 + (maxR - 6) * Math.sqrt(v / maxC)) : 0);
    const filtered = !!this.filter();
    return Object.keys(overall).map(k => {
      const [e, r] = k.split(',').map(Number);
      const v = this.cellValue(k), base = overall[k] as number;
      return { key: k, e, r, v, base, q: this.quad(e, r), x: this.xCol(e), y: this.yRow(r), radius: rad(v), ghost: filtered ? rad(base) : 0 };
    });
  });
  protected readonly zoneRects = computed(() => {
    const fe = this.xF(this.fenceE()), fr = this.yF(this.fenceR()), P = this.PX;
    return [
      { q: 'qw' as Zone, x: P.L, y: P.T, w: fe - P.L, h: fr - P.T }, { q: 'bb' as Zone, x: fe, y: P.T, w: P.R - fe, h: fr - P.T },
      { q: 'lh' as Zone, x: P.L, y: fr, w: fe - P.L, h: P.B - fr }, { q: 'bg' as Zone, x: fe, y: fr, w: P.R - fe, h: P.B - fr },
    ];
  });
  /** Payload man-days & cost per zone: valid only at the policy lines and without an engine/work filter. */
  protected readonly priced = computed(() => {
    if (!this.isPolicy() || this.filter() || !this.quadrants.length) return null;
    const by = Object.fromEntries(this.quadrants.map(q => [q.id, q])) as Record<Zone, Quadrant>;
    return { ...by, mdTotal: this.quadrants.reduce((s, q) => s + q.manDays, 0), costTotal: this.quadrants.reduce((s, q) => s + q.totalCost, 0) };
  });
  protected readonly zoneSel = computed<Zone | null>(() => { const s = this.sel(); return s?.kind === 'zone' ? s.z : this.zoneHover(); });
  protected readonly selZone = computed<Zone>(() => { const s = this.sel(); return !s ? 'qw' : s.kind === 'zone' ? s.z : this.quad(s.e, s.r); });

  /** Heat aggregation per engine / work type (legacy heatmapRows), sorted by total. */
  protected readonly rows = computed<Row[]>(() => {
    const v = this.view();
    if (v === 'overall') return [];
    const src = this.DATA[v] || {};
    const m: Record<string, Record<Zone, number>> = {};
    for (const k in src) {
      const [e, r] = k.split(',').map(Number); const q = this.quad(e, r);
      for (const nm in src[k]) { m[nm] = m[nm] || { qw: 0, bb: 0, lh: 0, bg: 0 }; m[nm][q] += src[k][nm]; }
    }
    return Object.entries(m).map(([nm, q]) => ({ nm, ...q, tot: q.qw + q.bb + q.lh + q.bg })).sort((a, b) => b.tot - a.tot);
  });
  protected readonly shownRows = computed(() => (this.rowsAll() ? this.rows() : this.rows().slice(0, 8)));
  protected readonly maxRow = computed(() => Math.max(1, ...this.rows().map(r => r.tot)));
  private readonly maxHeat = computed(() => Math.max(1, ...this.rows().flatMap(r => [r.qw, r.bb, r.lh, r.bg])));
  protected heatPct(v: number): number { return v ? Math.round(12 + 72 * (v / this.maxHeat())) : 0; }

  protected readonly detailItems = computed<GapItem[]>(() => {
    const s = this.sel();
    if (!s) return [];
    const keys = s.kind === 'cell' ? [`${s.e},${s.r}`] : Object.keys(this.DETAIL).filter(k => { const [e, r] = k.split(',').map(Number); return this.quad(e, r) === s.z; });
    let items = keys.flatMap(k => this.DETAIL[k] || []);
    const f = this.filter();
    if (f) items = items.filter(x => (f.kind === 'engine' ? x.g : x.w) === f.name);
    return items;
  });
  protected readonly detailShown = computed(() => (this.detailAll() ? this.detailItems() : this.detailItems().slice(0, 5)));
  protected readonly detailEngines = computed(() => {
    const m = new Map<string, number>();
    this.detailItems().forEach(x => m.set(x.g, (m.get(x.g) ?? 0) + 1));
    return [...m.entries()].map(([name, count]) => ({ name, count })).sort((a, b) => b.count - a.count).slice(0, 6);
  });

  protected readonly insight = computed(() => {
    const z = this.zoneCounts();
    const f = this.filter();
    if (f) {
      const nm = f.kind === 'engine' ? g2TechLabel(f.name) : f.name;
      return `<b>${nm}</b> has <b>${fmtInt(z.qw)} Quick Wins</b> among its ${fmtInt(this.filteredTotal())} open gaps.`;
    }
    const p = this.priced();
    if (p) {
      const cost = p.qw.totalCost ? `for ${fmtMoney(p.qw.totalCost)}` : 'at zero added cost';
      return `Closing the <b>${fmtInt(p.qw.gaps)} Quick Wins</b> cuts <b>${p.qw.riskCutPct}%</b> of open risk in <b>${fmtInt(p.qw.manDays)} man-days</b>, ${cost}.`;
    }
    const base = this.quadrants.find(q => q.id === 'qw')?.gaps ?? 0;
    return `Your lines put <b>${fmtInt(z.qw)} gaps</b> in Quick Wins, versus <b>${fmtInt(base)}</b> at the policy lines.`;
  });

  @HostListener('document:keydown.escape') protected onEsc(): void { this.sel.set(null); }

  protected setView(v: ViewMode): void { this.view.set(v); this.sel.set(null); this.rowsAll.set(false); }
  protected setFilter(f: { kind: 'engine' | 'work'; name: string } | null): void { this.filter.set(f); this.detailAll.set(false); }
  protected toggleFilter(kind: 'engine' | 'work', name: string): void { const f = this.filter(); this.setFilter(f && f.name === name ? null : { kind, name }); }
  protected select(s: Sel): void {
    if (this.dragging()) return;
    this.tip.set(null); this.detailAll.set(false);
    const cur = this.sel();
    const same = cur && cur.kind === s.kind && (s.kind === 'zone' ? (cur as any).z === s.z : (cur as any).e === s.e && (cur as any).r === s.r);
    this.sel.set(same ? null : s);
  }
  protected isSel(b: Bubble): boolean { const s = this.sel(); return !!s && s.kind === 'cell' && s.e === b.e && s.r === b.r; }
  protected pctOf(v: number, t: number): number { return t ? Math.round((v / t) * 100) : 0; }

  protected bubTip(ev: PointerEvent, b: Bubble): void {
    if (this.dragging()) return;
    const extra = this.filter() ? ` (of ${b.base} in this cell)` : '';
    this.tip.set(g2TipAt(this.host, ev.clientX, ev.clientY, `${RISK[b.r]} risk · ${EFFORT[b.e]} effort`, `${b.v} gaps${extra} → ${ZONES[b.q].name}`));
  }
  protected bubFocus(ev: FocusEvent, b: Bubble): void { this.tip.set(g2TipAbove(this.host, ev.target as Element, `${RISK[b.r]} risk · ${EFFORT[b.e]} effort`, `${b.v} gaps → ${ZONES[b.q].name}`)); }
  protected cellTip(ev: PointerEvent, r: Row, z: Zone): void { this.tip.set(g2TipAt(this.host, ev.clientX, ev.clientY, r.nm.length > 30 ? r.nm : this.view() === 'engine' ? g2TechLabel(r.nm) : r.nm, `${r[z]} gaps in ${ZONES[z].name} · ${r.tot} total`)); }
  protected showTip(el: EventTarget | null, title: string, text: string): void { if (el) this.tip.set(g2TipAbove(this.host, el as Element, title, text)); }

  /* ---- policy fence (same behaviour as the client widget's "Enable zone change") ---- */
  protected startDrag(ev: PointerEvent): void {
    if (!this.dragOn()) return;
    ev.preventDefault(); this.tip.set(null); this.dragging.set(true); this.moveFence(ev);
  }
  @HostListener('window:pointermove', ['$event']) protected onMove(ev: PointerEvent): void { if (this.dragOn() && this.dragging()) this.moveFence(ev); }
  @HostListener('window:pointerup') @HostListener('window:pointercancel') protected onUp(): void { if (this.dragging()) setTimeout(() => this.dragging.set(false)); }
  private moveFence(ev: PointerEvent): void {
    const svg = this.svg?.nativeElement; if (!svg) return;
    const rc = svg.getBoundingClientRect();
    const x = (ev.clientX - rc.left) * (600 / rc.width), y = (ev.clientY - rc.top) * (334 / rc.height);
    this.fenceE.set(Math.max(1, Math.min(2, Math.round((x - this.PX.L) / this.colW))));
    this.fenceR.set(Math.max(1, Math.min(3, Math.round((this.PX.B - y) / this.rowH))));
  }
  protected onHandleKey(ev: KeyboardEvent): void {
    const d = ({ ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] } as Record<string, [number, number]>)[ev.key];
    if (!d) return;
    ev.preventDefault();
    this.fenceE.set(Math.max(1, Math.min(2, this.fenceE() + d[0])));
    this.fenceR.set(Math.max(1, Math.min(3, this.fenceR() + d[1])));
  }
  protected resetFence(): void { this.fenceE.set(1); this.fenceR.set(2); }
}
