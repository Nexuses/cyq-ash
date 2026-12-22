import { ChangeDetectionStrategy, Component, ElementRef, HostListener, Input, ViewChild, computed, inject, signal } from '@angular/core';
import { CyqIconComponent } from '../../../ui/cyq-icon.component';
import { CountUpDirective } from '../../../ui/interaction.directives';
import { endpoint } from '../../dash2.model';
import { BScope, BScopeSelectComponent } from './b-scope-select.component';
import { B_TIP_CSS, BTip, tipAbove, tipAt } from './b-util';
import { PriorityLinks } from '../../../widgets/links/priority.links';

/* Ported 1:1 from legacy src/components/widgets/priority-focus-widget.component.ts */

interface GapItem { id?: string; q: string; exec_voice?: string; op_voice?: string; g: string; w: string; capex?: string | number | null }
type ViewMode = 'overall' | 'engine' | 'work';
type Zone = 'qw' | 'bb' | 'lh' | 'bg';
interface HeatmapRow { nm: string; qw: number; bb: number; lh: number; bg: number; tot: number }
interface BubblePoint { e: number; r: number; v: number; q: Zone; x: number; y: number; radius: number }
interface Payload { data: Record<string, any>; detail: Record<string, GapItem[]>; total_controls: number; open_gaps: number; available_techs?: string[] }

const ZONES: Record<Zone, { name: string; icon: string; color: string; hint: string }> = {
  qw: { name: 'Quick Wins', icon: 'bolt', color: 'var(--cq-good)', hint: 'Do this week' },
  bb: { name: 'Big Bets', icon: 'target', color: 'var(--cq-critical)', hint: 'Plan as projects' },
  lh: { name: 'Low-Hanging', icon: 'sparkle', color: 'var(--cq-medium)', hint: 'Mop up when free' },
  bg: { name: 'Backlog', icon: 'calendar', color: 'var(--cq-text-3)', hint: 'Defer / accept' },
};

@Component({
  selector: 'cq-b-priority-focus',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CyqIconComponent, CountUpDirective, BScopeSelectComponent],
  template: `
    <div class="pf">
      <!-- Toolbar: scope · policy line · view toggle -->
      @if (part === 'all' || part === 'sort') {
      <div class="bar" [class.solo]="part === 'sort'">
        @if (part === 'all') {
        <div class="bar-left">
          <div class="bar-row">
            <span class="cq-chip strat"><span class="cq-dot live"></span>Remediation strategy</span>
            <cq-b-scope [domain]="selectedDomain()" [tech]="selectedTech() === 'All' ? '' : selectedTech()" (scopeChanged)="onScopeChanged($event)" />
          </div>
          <p class="policy">
            Risk = Impact × Likelihood × Effort. Lines fixed to policy: <b>low-effort = Light</b> · <b>act = High &amp; Critical</b>.
            Bubble size = open gaps. <b>{{ selectedTech() === 'All' ? 'Enterprise (All Engines)' : selectedTech() }}</b> ·
            <b class="num">{{ totalControls.toLocaleString('en-US') }}</b> controls · <b class="num">{{ openGapsCount.toLocaleString('en-US') }}</b> open gaps.
          </p>
        </div>
        }
        <div class="cq-seg views" role="tablist" aria-label="View">
          @for (v of viewOpts; track v.key) {
            <button role="tab" type="button" [class.is-active]="view() === v.key" [attr.aria-selected]="view() === v.key" (click)="setView(v.key)">
              {{ v.label }}<span class="hint">{{ v.hint }}</span>
            </button>
          }
        </div>
      </div>
      }

      @if (part !== 'sort') {
      <div class="grid" [class.solo]="part !== 'all'">
        <!-- Quadrant chart -->
        @if (part === 'all' || part === 'map') {
        <section class="panel chart-panel">
          <div class="chart-head">
            @if (part === 'all') { <span class="cq-label">Risk × effort map</span> }
            <span class="cq-spacer"></span>
            @if (isDragEnabled() && (fenceE() !== 1 || fenceR() !== 2)) {
              <button type="button" class="cq-btn cq-anim-host" (click)="resetFence()" title="Reset thresholds to default">
                <cq-icon name="refresh" [size]="13" />Reset
              </button>
            }
            <button type="button" class="cq-btn cq-anim-host lock" [class.on]="isDragEnabled()" (click)="toggleDragEnabled()" [attr.aria-pressed]="isDragEnabled()">
              <cq-icon name="lock" [size]="13" />
              <span>{{ isDragEnabled() ? 'Zone change: on' : 'Enable zone change' }}</span>
              <span class="switch" [class.on]="isDragEnabled()"><span></span></span>
            </button>
          </div>

          <div class="chart-wrap">
            <svg #chartSvg viewBox="0 0 720 470" role="img" aria-label="Priority quadrant: risk by effort" class="quad" [class.grabbing]="isDragEnabled() && isDraggingFence()">
              <rect [attr.x]="PX.L" [attr.y]="PX.T" [attr.width]="xF(fenceE()) - PX.L" [attr.height]="yF(fenceR()) - PX.T" class="zone z-qw"></rect>
              <rect [attr.x]="xF(fenceE())" [attr.y]="PX.T" [attr.width]="PX.R - xF(fenceE())" [attr.height]="yF(fenceR()) - PX.T" class="zone z-bb"></rect>
              <rect [attr.x]="PX.L" [attr.y]="yF(fenceR())" [attr.width]="xF(fenceE()) - PX.L" [attr.height]="PX.B - yF(fenceR())" class="zone z-lh"></rect>
              <rect [attr.x]="xF(fenceE())" [attr.y]="yF(fenceR())" [attr.width]="PX.R - xF(fenceE())" [attr.height]="PX.B - yF(fenceR())" class="zone z-bg"></rect>

              <line [attr.x1]="PX.L + colW" [attr.y1]="PX.T" [attr.x2]="PX.L + colW" [attr.y2]="PX.B" class="gridl"></line>
              <line [attr.x1]="PX.L + colW * 2" [attr.y1]="PX.T" [attr.x2]="PX.L + colW * 2" [attr.y2]="PX.B" class="gridl"></line>
              <line [attr.x1]="PX.L" [attr.y1]="PX.T + rowH" [attr.x2]="PX.R" [attr.y2]="PX.T + rowH" class="gridl"></line>
              <line [attr.x1]="PX.L" [attr.y1]="PX.T + rowH * 2" [attr.x2]="PX.R" [attr.y2]="PX.T + rowH * 2" class="gridl"></line>
              <line [attr.x1]="PX.L" [attr.y1]="PX.T + rowH * 3" [attr.x2]="PX.R" [attr.y2]="PX.T + rowH * 3" class="gridl"></line>
              <rect [attr.x]="PX.L" [attr.y]="PX.T" [attr.width]="PX.R - PX.L" [attr.height]="PX.B - PX.T" class="frame-r"></rect>

              @for (e of EFFORT; track e; let i = $index) {
                <text [attr.x]="xCol(i)" [attr.y]="PX.B + 20" text-anchor="middle" class="ax">{{ e }}</text>
              }
              <text [attr.x]="(PX.L + PX.R) / 2" [attr.y]="PX.B + 42" text-anchor="middle" class="ax-title">EFFORT →</text>
              @for (r of RISK; track r; let ri = $index) {
                <text [attr.x]="PX.L - 10" [attr.y]="yRow(ri) + 4" text-anchor="end" class="ax risk" [style.fill]="RISKCOL[r]">{{ r }}</text>
              }
              <text x="16" [attr.y]="(PX.T + PX.B) / 2" text-anchor="middle" class="ax-title" [attr.transform]="'rotate(-90 16 ' + (PX.T + PX.B) / 2 + ')'">RISK (IMPACT × LIKELIHOOD) →</text>

              <text [attr.x]="PX.L + 10" [attr.y]="PX.T + 18" text-anchor="start" class="corner" style="fill: var(--cq-good)">QUICK WINS</text>
              <text [attr.x]="PX.R - 10" [attr.y]="PX.T + 18" text-anchor="end" class="corner" style="fill: var(--cq-critical)">BIG BETS</text>
              <text [attr.x]="PX.L + 10" [attr.y]="PX.B - 10" text-anchor="start" class="corner" style="fill: var(--cq-medium)">LOW-HANGING</text>
              <text [attr.x]="PX.R - 10" [attr.y]="PX.B - 10" text-anchor="end" class="corner" style="fill: var(--cq-text-3)">BACKLOG</text>

              @for (b of bubbles(); track b.e + ',' + b.r; let i = $index) {
                <g class="bub" [class.sel]="isSel(b)" [style.--i]="i" tabindex="0" role="button"
                   [attr.aria-label]="RISK[b.r] + ' risk, ' + EFFORT[b.e] + ' effort: ' + b.v + ' gaps, ' + zones[b.q].name"
                   (pointermove)="onBubbleHover($event, b)" (pointerleave)="tip.set(null)"
                   (focus)="onBubbleFocus($event, b)" (blur)="tip.set(null)"
                   (click)="openDetail(b.e, b.r)" (keydown.enter)="openDetail(b.e, b.r)" (keydown.space)="$event.preventDefault(); openDetail(b.e, b.r)">
                  @if (isSel(b)) {
                    <circle [attr.cx]="b.x" [attr.cy]="b.y - 4" [attr.r]="b.radius + 6" class="halo"></circle>
                  }
                  <circle class="dot" [attr.cx]="b.x" [attr.cy]="isSel(b) ? b.y - 4 : b.y" [attr.r]="isSel(b) ? b.radius + 2 : b.radius" [style.fill]="zones[b.q].color"></circle>
                  @if (b.radius >= 11) {
                    <text [attr.x]="b.x" [attr.y]="isSel(b) ? b.y : b.y + 4" text-anchor="middle" class="bv" [attr.font-size]="bubbleFont(b.radius) + (isSel(b) ? 1 : 0)">{{ b.v }}</text>
                  }
                </g>
              }

              <!-- Policy fence (draggable when unlocked) -->
              <g class="fence" [class.drag]="isDragEnabled()" (pointerdown)="startFenceDrag($event)">
                @if (isDragEnabled()) {
                  <line [attr.x1]="xF(fenceE())" [attr.y1]="PX.T - 6" [attr.x2]="xF(fenceE())" [attr.y2]="PX.B + 6" class="hit"></line>
                  <line [attr.x1]="PX.L - 6" [attr.y1]="yF(fenceR())" [attr.x2]="PX.R + 6" [attr.y2]="yF(fenceR())" class="hit"></line>
                }
                <line [attr.x1]="xF(fenceE())" [attr.y1]="PX.T - 6" [attr.x2]="xF(fenceE())" [attr.y2]="PX.B + 6" class="fl"></line>
                <line [attr.x1]="PX.L - 6" [attr.y1]="yF(fenceR())" [attr.x2]="PX.R + 6" [attr.y2]="yF(fenceR())" class="fl"></line>
                @if (isDragEnabled()) {
                  <g class="handle" tabindex="0" role="slider" aria-label="Policy thresholds. Arrow keys move the lines."
                     [attr.aria-valuetext]="'Low effort up to ' + EFFORT[fenceE() - 1] + ', act from ' + RISK[fenceR()]"
                     (keydown)="onHandleKey($event)">
                    <circle [attr.cx]="xF(fenceE())" [attr.cy]="yF(fenceR())" r="18" class="h-pulse"></circle>
                    <circle [attr.cx]="xF(fenceE())" [attr.cy]="yF(fenceR())" r="8" class="h-core"></circle>
                  </g>
                } @else {
                  <circle [attr.cx]="xF(fenceE())" [attr.cy]="yF(fenceR())" r="4" class="h-idle"></circle>
                }
              </g>
            </svg>
          </div>
          <p class="foot">
            @if (isDragEnabled()) {
              <b>Drag the dotted crosshair</b> (or focus it and use arrow keys) to move thresholds between grid cells. Bubbles and zones recolour automatically.
            } @else {
              Thresholds locked to policy. <b>Turn on “Enable zone change” to reposition.</b>
            }
          </p>
        </section>
        }

        <!-- Right panel (map part: only the cell detail; zones part: only the zone tables) -->
        @if (part === 'all' || part === 'zones' || (part === 'map' && selectedDetail())) {
        <section class="panel side">
          @if (part !== 'zones' && selectedDetail(); as d) {
            <div class="dhead">
              <div class="dtitle">
                <span class="cq-label">Cell detail</span>
                <h4><b>{{ RISK[d.r] }} risk · {{ EFFORT[d.e] }} effort</b></h4>
                <p>
                  {{ d.items.length }} open gap{{ d.items.length !== 1 ? 's' : '' }} ·
                  <span class="zone-tag" [style.--z]="zones[quad(d.e, d.r)].color"><cq-icon [name]="zones[quad(d.e, d.r)].icon" [size]="12" />{{ zones[quad(d.e, d.r)].name }}</span>
                </p>
              </div>
              <button type="button" class="cq-btn cq-anim-host" (click)="closeDetail()"><cq-icon name="chevron-right" [size]="13" class="flip" />Back</button>
            </div>
            <div class="dlist" role="table" aria-label="Open gaps in this cell">
              <div class="drow dh" role="row">
                <span role="columnheader">What's missing / to do</span><span role="columnheader">Engine</span><span role="columnheader">Work</span><span role="columnheader" class="c">Capex</span>
              </div>
              @for (x of d.items; track $index) {
                <div class="drow" role="row" [style.--i]="$index">
                  <span role="cell" class="dq">{{ x.exec_voice || x.q }}</span>
                  <span role="cell" class="eng"><i>Engine</i>{{ x.g }}</span>
                  <span role="cell" class="eng"><i>Work</i>{{ x.w }}</span>
                  <span role="cell" class="c capex"><i>Capex</i>{{ x.capex || '-' }}</span>
                </div>
              } @empty {
                <p class="empty">No gap detail recorded for this cell.</p>
              }
            </div>
          } @else if (view() === 'overall' && part === 'all') {
            <div class="hmhead"><span class="cq-label">Your four priority zones</span><span class="sub">open gaps in each · click to drill in</span></div>
            <div class="kpis">
              @for (z of zoneOrder; track z; let i = $index) {
                <button type="button" class="kpi cq-anim-host" [style.--z]="zones[z].color" [style.--i]="i" (click)="filterZone(z)"
                        [attr.aria-label]="zones[z].name + ': ' + zoneCounts()[z] + ' open gaps. Open largest cell.'">
                  <span class="kpi-ic"><cq-icon [name]="zones[z].icon" [size]="16" /></span>
                  <span class="kpi-n" [cqCountUp]="zoneCounts()[z]"></span>
                  <span class="kpi-t">{{ zones[z].name }}</span>
                  <span class="kpi-d">{{ zones[z].hint }}</span>
                  <cq-icon name="arrow-up-right" [size]="14" class="kpi-go" />
                </button>
              }
            </div>
          } @else {
            <div class="hmhead">
              <span class="cq-label">{{ view() === 'engine' ? 'Which engine owns each zone' : 'Which work type sits in each zone' }}</span>
              <span class="sub">gap count · darker = more · rows sorted by total</span>
            </div>
            <div class="hmwrap">
              <table class="hm">
                <thead>
                  <tr>
                    <th class="nm">{{ view() === 'engine' ? 'Engine' : 'Work sub-category' }}</th>
                    @for (z of zoneOrder; track z) {
                      <th [style.--z]="zones[z].color"><span class="zh"><cq-icon [name]="zones[z].icon" [size]="12" />{{ zones[z].name }}</span></th>
                    }
                    <th class="tot">Total</th>
                  </tr>
                </thead>
                <tbody>
                  @for (r of heatmapRows(); track r.nm; let ri = $index) {
                    <tr [style.--i]="ri">
                      <td class="nm">{{ r.nm }}</td>
                      @for (z of zoneOrder; track z) {
                        <td class="cell" [style.background]="heatColor(r[z])" [style.color]="heatText(r[z])"
                            (pointermove)="onCellHover($event, r, z)" (pointerleave)="tip.set(null)">{{ r[z] || '·' }}</td>
                      }
                      <td class="tot">{{ r.tot }}</td>
                    </tr>
                  }
                </tbody>
              </table>
            </div>
            @if (heatmapRows().length) {
              <p class="foot">Read a row across to see how one {{ view() === 'engine' ? 'engine' : 'work type' }}'s gaps spread over the four zones. Biggest: <b>{{ heatmapRows()[0].nm }} ({{ heatmapRows()[0].tot }})</b>.</p>
            }
          }
        </section>
        }
      </div>
      }
    </div>

    @if (tip(); as t) {
      <div class="cq-tooltip b-tip" [style.left.px]="t.x" [style.top.px]="t.y"><strong>{{ t.title }}</strong>{{ t.text }}</div>
    }
  `,
  styles: [B_TIP_CSS, `
    :host { display: block; min-width: 0; padding-bottom: var(--cq-s5); box-sizing: border-box; }
    .pf { display: flex; flex-direction: column; gap: var(--cq-s4); min-width: 0; }
    .num, .kpi-n, .bv, .tot, .cell { font-variant-numeric: tabular-nums; }

    .bar { display: flex; flex-wrap: wrap; gap: var(--cq-s3); align-items: flex-start; justify-content: space-between; }
    .bar-left { flex: 1 1 320px; min-width: 0; display: flex; flex-direction: column; gap: var(--cq-s2); }
    .bar-row { display: flex; flex-wrap: wrap; gap: var(--cq-s2); align-items: center; }
    .strat { color: var(--cq-accent); background: var(--cq-accent-soft); border-color: transparent; text-transform: uppercase; letter-spacing: .06em; }
    .live { background: var(--cq-accent); box-shadow: 0 0 0 0 var(--cq-accent); animation: cq-pulse 2.2s var(--cq-ease) infinite; }
    .policy { font: var(--cq-text-small); color: var(--cq-text-3); line-height: 1.55; }
    .policy b { color: var(--cq-text); font-weight: 700; }
    .views { flex-wrap: wrap; max-width: 100%; }
    .views button { height: auto; padding: 6px 12px; display: inline-flex; flex-direction: column; align-items: flex-start; font-weight: 700; line-height: 1.2; }
    .views .hint { font: 500 10px/1.2 var(--cq-font-sans); color: var(--cq-text-3); margin-top: 2px; }
    .views button.is-active .hint { color: var(--cq-text-2); }
    .views button:focus-visible { outline: 2px solid var(--cq-accent); outline-offset: 1px; }
    @container w2 (max-width: 560px) {
      .views { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); width: 100%; border-radius: var(--cq-r-inner); }
      .views button { border-radius: var(--cq-r-chip); padding: 6px 8px; }
      .ax { font-size: 15px; } .ax-title { font-size: 13px; } .corner { font-size: 14px; }
    }

    .grid { display: grid; grid-template-columns: minmax(0, 1fr); gap: var(--cq-s4); }
    @container w2 (min-width: 900px) { .grid:not(.solo) { grid-template-columns: minmax(0, .95fr) minmax(0, 1.05fr); } }
    .bar.solo .views { width: 100%; display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); }
    .bar.solo .views button { align-items: flex-start; }
    .grid.solo > .panel { min-height: 0; max-height: none; }
    .grid.solo > .chart-panel { background: transparent; border: 0; padding: 0; }
    .panel { background: var(--cq-surface-2); border: 1px solid var(--cq-border); border-radius: var(--cq-r-inner); padding: var(--cq-s3) var(--cq-s4); min-width: 0; display: flex; flex-direction: column; gap: var(--cq-s2); }
    @container w2 (min-width: 900px) { .panel { min-height: 520px; } .side { max-height: 560px; } }

    .chart-head { display: flex; flex-wrap: wrap; align-items: center; gap: var(--cq-s2); min-height: 32px; }
    .chart-head .cq-spacer { flex: 1; }
    .lock.on { color: var(--cq-accent); border-color: var(--cq-accent); background: var(--cq-accent-soft); }
    .switch { width: 26px; height: 14px; border-radius: var(--cq-r-pill); background: var(--cq-surface-3); position: relative; transition: background-color var(--cq-d-base) var(--cq-ease); }
    .switch span { position: absolute; top: 2px; left: 2px; width: 10px; height: 10px; border-radius: 50%; background: var(--cq-text-3); transition: transform var(--cq-d-base) var(--cq-ease-spring), background-color var(--cq-d-base) var(--cq-ease); }
    .switch.on { background: var(--cq-accent-soft); }
    .switch.on span { transform: translateX(12px); background: var(--cq-accent); }

    .chart-wrap { flex: 1; display: flex; align-items: center; min-height: 0; }
    .quad { width: 100%; height: auto; display: block; overflow: visible; touch-action: none; user-select: none; }
    .quad.grabbing, .quad.grabbing * { cursor: grabbing !important; }
    .zone { transition: x var(--cq-d-slow) var(--cq-ease), y var(--cq-d-slow) var(--cq-ease), width var(--cq-d-slow) var(--cq-ease), height var(--cq-d-slow) var(--cq-ease); }
    .z-qw { fill: color-mix(in srgb, var(--cq-good) 13%, transparent); }
    .z-bb { fill: color-mix(in srgb, var(--cq-critical) 13%, transparent); }
    .z-lh { fill: color-mix(in srgb, var(--cq-medium) 13%, transparent); }
    .z-bg { fill: color-mix(in srgb, var(--cq-text-3) 11%, transparent); }
    .gridl { stroke: var(--cq-border); }
    .frame-r { fill: none; stroke: var(--cq-border-strong); }
    .ax { font: 500 12px var(--cq-font-mono); fill: var(--cq-text-2); }
    .ax.risk { font-weight: 700; }
    .ax-title { font: 600 11px var(--cq-font-mono); letter-spacing: .08em; fill: var(--cq-text-3); }
    .corner { font: 700 11px var(--cq-font-mono); letter-spacing: .08em; opacity: .95; }

    .bub { cursor: pointer; outline: none; }
    .bub .dot {
      stroke: var(--cq-surface-solid); stroke-width: 1.6; opacity: .95;
      transform-box: fill-box; transform-origin: center;
      animation: pf-pop 650ms var(--cq-ease-spring) both; animation-delay: calc(var(--i, 0) * 45ms + 120ms);
      transition: fill var(--cq-d-slow) var(--cq-ease), r var(--cq-d-base) var(--cq-ease), cy var(--cq-d-base) var(--cq-ease), stroke-width var(--cq-d-fast) var(--cq-ease);
    }
    .bub:hover .dot, .bub:focus-visible .dot { stroke: var(--cq-text); stroke-width: 2.4; }
    .bub.sel .dot { stroke: var(--cq-text); stroke-width: 2.6; }
    .halo { fill: none; stroke: var(--cq-text); stroke-width: 1.8; stroke-dasharray: 3 3; opacity: .85; }
    .bv { font-family: var(--cq-font-sans); font-weight: 800; fill: var(--cq-text-inverse); pointer-events: none; animation: cq-fade 400ms var(--cq-ease) both; animation-delay: calc(var(--i, 0) * 45ms + 450ms); }
    @keyframes pf-pop { from { transform: scale(0); opacity: 0; } }

    .fence .fl { stroke: var(--cq-text); stroke-width: 2.4; stroke-dasharray: 6 4; opacity: .85; pointer-events: none; transition: x1 var(--cq-d-base) var(--cq-ease), x2 var(--cq-d-base) var(--cq-ease), y1 var(--cq-d-base) var(--cq-ease), y2 var(--cq-d-base) var(--cq-ease); }
    .fence.drag .fl { stroke: var(--cq-accent); opacity: 1; }
    .fence .hit { stroke: transparent; stroke-width: 26; cursor: grab; }
    .handle { cursor: grab; outline: none; }
    .h-pulse { fill: var(--cq-accent-soft); stroke: var(--cq-accent); stroke-width: 1.8; transform-box: fill-box; transform-origin: center; animation: cq-pulse 1.8s var(--cq-ease) infinite; }
    .h-core { fill: var(--cq-surface-solid); stroke: var(--cq-accent); stroke-width: 2.4; }
    .handle:focus-visible .h-core { stroke-width: 4; }
    .h-idle { fill: var(--cq-text); opacity: .55; }

    .foot { font: var(--cq-text-small); color: var(--cq-text-3); line-height: 1.5; }
    .foot b { color: var(--cq-text-2); }

    .hmhead { display: flex; flex-wrap: wrap; align-items: baseline; gap: 6px 10px; }
    .hmhead .sub { font: var(--cq-text-small); color: var(--cq-text-3); }

    .kpis { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: var(--cq-s3); flex: 1; align-content: start; }
    @container w2 (min-width: 900px) { .kpis { flex: 1; align-content: stretch; } }
    .kpi {
      position: relative; text-align: left; display: flex; flex-direction: column; gap: 4px; padding: var(--cq-s4); min-height: 120px;
      border-radius: var(--cq-r-inner); cursor: pointer; color: var(--cq-text);
      background: color-mix(in srgb, var(--z) 10%, var(--cq-surface-2)); border: 1px solid color-mix(in srgb, var(--z) 32%, transparent);
      animation: cq-rise 550ms var(--cq-ease) both; animation-delay: calc(var(--i) * 70ms);
      transition: transform var(--cq-d-base) var(--cq-ease), border-color var(--cq-d-base) var(--cq-ease), background-color var(--cq-d-base) var(--cq-ease);
    }
    .kpi:hover { transform: translateY(-2px); border-color: var(--z); background: color-mix(in srgb, var(--z) 16%, var(--cq-surface-2)); }
    .kpi:focus-visible { outline: 2px solid var(--z); outline-offset: 2px; }
    .kpi-ic { display: inline-grid; place-items: center; width: 30px; height: 30px; border-radius: 50%; color: var(--z); background: color-mix(in srgb, var(--z) 16%, transparent); }
    .kpi-n { font: var(--cq-text-metric); letter-spacing: -.02em; color: var(--z); margin-top: 6px; }
    .kpi-t { font: var(--cq-text-title); color: var(--z); }
    .kpi-d { font: var(--cq-text-small); color: var(--cq-text-3); }
    .kpi-go { position: absolute; top: 14px; right: 14px; color: var(--cq-text-3); opacity: 0; transition: opacity var(--cq-d-fast) var(--cq-ease); }
    .kpi:hover .kpi-go, .kpi:focus-visible .kpi-go { opacity: 1; }

    .hmwrap { overflow: auto; flex: 1; min-height: 0; margin: 0 -4px; padding: 0 4px; }
    .hm { width: 100%; border-collapse: separate; border-spacing: 3px; min-width: 460px; }
    .hm th { font: var(--cq-text-label); letter-spacing: .04em; text-transform: uppercase; color: var(--cq-text-2); padding: 6px; text-align: center; position: sticky; top: 0; background: var(--cq-surface-solid); z-index: 1; }
    .hm th .zh { display: inline-flex; align-items: center; gap: 4px; color: var(--z); white-space: nowrap; }
    .hm th.nm { text-align: left; }
    .hm td { font: var(--cq-text-data); padding: 7px 6px; border-radius: var(--cq-r-chip); text-align: center; }
    .hm tr { animation: cq-fade 400ms var(--cq-ease) both; animation-delay: calc(var(--i) * 25ms); }
    .hm td.nm { text-align: left; font: var(--cq-text-small); color: var(--cq-text); white-space: nowrap; max-width: 220px; overflow: hidden; text-overflow: ellipsis; }
    .hm td.cell { font-weight: 700; transition: transform var(--cq-d-fast) var(--cq-ease); }
    .hm td.cell:hover { outline: 1.5px solid var(--cq-text); outline-offset: -1px; }
    .hm td.tot { font-weight: 800; color: var(--cq-text); background: var(--cq-surface-3); }

    .dhead { display: flex; align-items: flex-start; justify-content: space-between; gap: var(--cq-s3); }
    .dtitle h4 { margin: 4px 0 2px; font: var(--cq-text-title); color: var(--cq-text); }
    .dtitle p { margin: 0; font: var(--cq-text-small); color: var(--cq-text-2); display: flex; flex-wrap: wrap; align-items: center; gap: 6px; }
    .zone-tag { display: inline-flex; align-items: center; gap: 4px; font-weight: 700; color: var(--z); padding: 2px 8px; border-radius: var(--cq-r-pill); background: color-mix(in srgb, var(--z) 14%, transparent); }
    .flip { transform: rotate(180deg); }
    .dlist { flex: 1; min-height: 0; overflow: auto; display: flex; flex-direction: column; gap: 6px; max-height: 460px; }
    .drow { display: grid; grid-template-columns: minmax(0, 1fr); gap: 4px; padding: 10px 12px; border-radius: var(--cq-r-chip); background: var(--cq-surface-2); border: 1px solid var(--cq-border); animation: cq-rise 400ms var(--cq-ease) both; animation-delay: calc(min(var(--i), 12) * 30ms); }
    .drow.dh { display: none; }
    .dq { font: var(--cq-text-body); color: var(--cq-text); }
    .eng { font: var(--cq-text-data); color: var(--cq-text-2); }
    .eng i, .capex i { font-style: normal; color: var(--cq-text-3); margin-right: 6px; text-transform: uppercase; letter-spacing: .06em; }
    .capex { font: var(--cq-text-data); color: var(--cq-text-2); }
    @container w2 (min-width: 560px) {
      .drow { grid-template-columns: minmax(0, 1fr) 120px 140px 60px; align-items: start; gap: 10px; }
      .drow.dh { display: grid; position: sticky; top: 0; z-index: 1; background: var(--cq-surface-solid); animation: none; font: var(--cq-text-label); letter-spacing: .06em; text-transform: uppercase; color: var(--cq-text-3); }
      .eng i, .capex i { display: none; }
      .c { text-align: center; }
    }
    .empty { font: var(--cq-text-small); color: var(--cq-text-3); padding: var(--cq-s4); text-align: center; }
  `],
})
export class PriorityFocusComponent {
  @ViewChild('chartSvg') private chartSvg?: ElementRef<SVGSVGElement>;

  private readonly payload = endpoint<Payload>('priority-focus');

  protected readonly zones = ZONES;
  protected readonly zoneOrder: Zone[] = ['qw', 'bb', 'lh', 'bg'];
  protected readonly viewOpts: Array<{ key: ViewMode; label: string; hint: string }> = [
    { key: 'overall', label: 'Overall', hint: 'the priority map' },
    { key: 'engine', label: 'By engine', hint: 'who owns each zone' },
    { key: 'work', label: 'By work', hint: 'what kind of work' },
  ];

  /**
   * 'all' = whole widget; 'sort' = the Overall / By engine / By work switch; 'map' = the risk × effort map
   * (with zone change); 'zones' = the per-engine / per-work zone tables. View and fence live in PriorityLinks.
   */
  @Input() part: 'all' | 'sort' | 'map' | 'zones' = 'all';
  private readonly links = inject(PriorityLinks);

  protected readonly selectedDomain = signal('');
  protected readonly selectedTech = signal('All');
  protected readonly view = this.links.view;
  protected readonly fenceE = this.links.fenceE;
  protected readonly fenceR = this.links.fenceR;
  protected readonly isDraggingFence = signal(false);
  protected readonly isDragEnabled = signal(false);
  protected readonly selectedDetail = signal<{ e: number; r: number; items: GapItem[] } | null>(null);
  protected readonly tip = signal<BTip | null>(null);
  private readonly host = inject(ElementRef).nativeElement as HTMLElement;

  protected readonly DATA: Record<string, any> = this.payload?.data ?? { overall: {}, engine: {}, work: {} };
  protected readonly DETAIL: Record<string, GapItem[]> = this.payload?.detail ?? {};
  protected readonly totalControls: number = this.payload?.total_controls || 0;
  protected readonly openGapsCount: number = this.payload?.open_gaps || 0;

  protected readonly EFFORT = ['Light', 'Moderate', 'Project'];
  protected readonly RISK = ['Low', 'Medium', 'High', 'Critical'];
  protected readonly RISKCOL: Record<string, string> = { Low: 'var(--cq-low)', Medium: 'var(--cq-medium)', High: 'var(--cq-high)', Critical: 'var(--cq-critical)' };

  protected readonly PX = { L: 78, R: 700, T: 24, B: 410 };
  protected readonly colW = (700 - 78) / 3;
  protected readonly rowH = (410 - 24) / 4;
  protected xCol(e: number): number { return this.PX.L + this.colW * (e + 0.5); }
  protected yRow(r: number): number { return this.PX.B - this.rowH * (r + 0.5); }
  protected xF(k: number): number { return this.PX.L + this.colW * k; }
  protected yF(k: number): number { return this.PX.B - this.rowH * k; }

  /** Zone classification against the current policy fence (legacy quad()). */
  protected quad(e: number, r: number): Zone {
    const lowE = e < this.fenceE();
    const hiR = r >= this.fenceR();
    return hiR ? (lowE ? 'qw' : 'bb') : (lowE ? 'lh' : 'bg');
  }

  protected readonly zoneCounts = computed(() => {
    const z = { qw: 0, bb: 0, lh: 0, bg: 0 };
    const o = this.DATA['overall'] || {};
    for (const k in o) { const [e, r] = k.split(',').map(Number); z[this.quad(e, r)] += o[k]; }
    return z;
  });

  protected readonly bubbles = computed<BubblePoint[]>(() => {
    const cells = Object.entries(this.DATA['overall'] || {}).map(([k, v]) => { const [e, r] = k.split(',').map(Number); return { e, r, v: v as number }; });
    const maxC = Math.max(...cells.map(c => c.v));
    const maxR = Math.min(this.colW, this.rowH) / 2 - 6;
    return cells.map(c => ({ e: c.e, r: c.r, v: c.v, q: this.quad(c.e, c.r), x: this.xCol(c.e), y: this.yRow(c.r), radius: Math.max(6, 6 + (maxR - 6) * Math.sqrt(c.v / maxC)) }));
  });

  protected readonly heatmapRows = computed<HeatmapRow[]>(() => {
    const v = this.view();
    if (v === 'overall') return [];
    const src = this.DATA[v] || {};
    const m: Record<string, { qw: number; bb: number; lh: number; bg: number }> = {};
    for (const k in src) {
      const [e, r] = k.split(',').map(Number);
      const q = this.quad(e, r);
      for (const nm in src[k]) { m[nm] = m[nm] || { qw: 0, bb: 0, lh: 0, bg: 0 }; m[nm][q] += src[k][nm]; }
    }
    return Object.entries(m).map(([nm, q]) => ({ nm, ...q, tot: q.qw + q.bb + q.lh + q.bg })).sort((a, b) => b.tot - a.tot);
  });
  private readonly maxHeat = computed(() => Math.max(1, ...this.heatmapRows().flatMap(r => [r.qw, r.bb, r.lh, r.bg])));

  protected onScopeChanged(scope: BScope): void {
    this.selectedDomain.set(scope.domain);
    this.selectedTech.set(scope.tech || 'All');
    // Legacy re-requested ?tech=…; the mock returns the identical payload and the legacy resets the detail view.
    this.selectedDetail.set(null);
  }

  protected setView(mode: ViewMode): void { this.view.set(mode); this.selectedDetail.set(null); }
  protected isSel(b: BubblePoint): boolean { const d = this.selectedDetail(); return !!d && d.e === b.e && d.r === b.r; }
  protected bubbleFont(radius: number): number { return Math.min(13, radius * 0.9); }

  protected heatAlpha(val: number): number { return 0.12 + 0.72 * (val / this.maxHeat()); }
  protected heatColor(val: number): string { return val ? `color-mix(in srgb, var(--cq-accent) ${(this.heatAlpha(val) * 100).toFixed(0)}%, transparent)` : 'transparent'; }
  protected heatText(val: number): string { return val && this.heatAlpha(val) > 0.55 ? 'var(--cq-text-inverse)' : 'var(--cq-text)'; }

  protected toggleDragEnabled(): void {
    this.isDragEnabled.update(v => !v);
    if (!this.isDragEnabled()) this.isDraggingFence.set(false);
  }

  protected startFenceDrag(ev: PointerEvent): void {
    if (!this.isDragEnabled()) return;
    ev.preventDefault(); ev.stopPropagation();
    this.tip.set(null);
    this.isDraggingFence.set(true);
    this.updateFenceFromEvent(ev);
  }

  @HostListener('window:pointermove', ['$event'])
  protected onWindowPointerMove(ev: PointerEvent): void {
    if (!this.isDragEnabled() || !this.isDraggingFence()) return;
    this.updateFenceFromEvent(ev);
  }

  @HostListener('window:pointerup')
  @HostListener('window:pointercancel')
  protected onWindowPointerUp(): void { if (this.isDraggingFence()) this.isDraggingFence.set(false); }

  private updateFenceFromEvent(ev: PointerEvent): void {
    const svg = this.chartSvg?.nativeElement;
    if (!svg) return;
    const rect = svg.getBoundingClientRect();
    const x = (ev.clientX - rect.left) * (720 / rect.width);
    const y = (ev.clientY - rect.top) * (470 / rect.height);
    const e = Math.max(1, Math.min(2, Math.round((x - this.PX.L) / this.colW)));
    const r = Math.max(1, Math.min(3, Math.round((this.PX.B - y) / this.rowH)));
    if (e !== this.fenceE() || r !== this.fenceR()) { this.fenceE.set(e); this.fenceR.set(r); }
  }

  protected onHandleKey(ev: KeyboardEvent): void {
    const map: Record<string, [number, number]> = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] };
    const d = map[ev.key];
    if (!d) return;
    ev.preventDefault();
    this.fenceE.set(Math.max(1, Math.min(2, this.fenceE() + d[0])));
    this.fenceR.set(Math.max(1, Math.min(3, this.fenceR() + d[1])));
  }

  protected resetFence(): void { this.fenceE.set(1); this.fenceR.set(2); }

  protected onBubbleHover(ev: PointerEvent, b: BubblePoint): void {
    if (this.isDraggingFence()) return;
    this.tip.set(tipAt(this.host, ev.clientX, ev.clientY, `${this.RISK[b.r]} risk · ${this.EFFORT[b.e]} effort`, `${b.v} gaps → ${ZONES[b.q].name}`));
  }
  protected onBubbleFocus(ev: FocusEvent, b: BubblePoint): void {
    this.tip.set(tipAbove(this.host, ev.target as Element, `${this.RISK[b.r]} risk · ${this.EFFORT[b.e]} effort`, `${b.v} gaps → ${ZONES[b.q].name}`));
  }
  protected onCellHover(ev: PointerEvent, r: HeatmapRow, z: Zone): void {
    this.tip.set(tipAt(this.host, ev.clientX, ev.clientY, r.nm, `${r[z]} gaps in ${ZONES[z].name} · ${r.tot} total`));
  }

  protected openDetail(e: number, r: number): void {
    if (this.isDraggingFence()) return;
    this.tip.set(null);
    this.selectedDetail.set({ e, r, items: this.DETAIL[`${e},${r}`] || [] });
  }
  protected closeDetail(): void { this.selectedDetail.set(null); }

  protected filterZone(q: Zone): void {
    const zb = this.bubbles().filter(b => b.q === q).sort((a, b) => b.v - a.v);
    if (zb.length) this.openDetail(zb[0].e, zb[0].r);
  }
}
