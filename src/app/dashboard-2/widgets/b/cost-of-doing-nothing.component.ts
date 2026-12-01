import { ChangeDetectionStrategy, Component, ElementRef, HostListener, Input, computed, inject, signal } from '@angular/core';
import { NgTemplateOutlet } from '@angular/common';
import { CyqIconComponent } from '../../../ui/cyq-icon.component';
import { CountUpDirective } from '../../../ui/interaction.directives';
import { endpoint } from '../../dash2.model';
import { BScope, BScopeSelectComponent } from './b-scope-select.component';
import { B_TIP_CSS, BTip, panelTop, tipAt } from './b-util';
import { CdnLinks } from '../../../widgets/links/cost-of-doing-nothing.links';

/* Ported 1:1 from legacy src/components/widgets/cost-of-doing-nothing-widget.component.ts
   (data: the same /executive-dashboard/cost-of-doing-nothing payload CisaKevService fetched). */

type Band = 'High' | 'Medium' | 'Low';
interface KevCveItem { cve: string; name: string; technique: string; likelihood: Band; ransomware: boolean; notes?: string }
interface BandConfig { name: Band; baseGrowth: number; existingKev: number; color: string; lightColor: string }
interface TrajectoryRow { month: number; q: number; doNothing: number; yourPlan: number; fixed: boolean; x: number; yDoNothing: number; yYourPlan: number }

/** Legacy band colours (#ff6d5f / #e0a94a / #39c98a) mapped to the semantic risk tokens. */
const BAND_TOKEN: Record<Band, string> = { High: 'var(--cq-critical)', Medium: 'var(--cq-medium)', Low: 'var(--cq-good)' };

@Component({
  selector: 'cq-b-cost-of-doing-nothing',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [NgTemplateOutlet, CyqIconComponent, CountUpDirective, BScopeSelectComponent],
  template: `
    <div class="cdn" [class.solo]="part !== 'all'">
      @if (part === 'all') {
      <div class="bar">
        <div class="bar-left">
          <span class="cq-chip eyebrow"><span class="cq-dot live"></span>Executive risk trajectory</span>
          <p class="lead">
            @if (viewMode() === 'scenario') {
              Quantifying compounding organisational exposure when critical cyber gaps remain unaddressed vs proactive remediation.
            } @else {
              Left: how risk grows if the open critical gaps stay open. Right: what's driving it.
            }
          </p>
        </div>
        <div class="bar-right">
          <cq-b-scope [domain]="selectedDomain()" [tech]="selectedTech()" (scopeChanged)="onScopeChanged($event)" />
          <div class="cq-seg" role="tablist" aria-label="Model">
            <button role="tab" type="button" [class.is-active]="viewMode() === 'scenario'" [attr.aria-selected]="viewMode() === 'scenario'" (click)="viewMode.set('scenario')">What-if scenario dial</button>
            <button role="tab" type="button" [class.is-active]="viewMode() === 'allBands'" [attr.aria-selected]="viewMode() === 'allBands'" (click)="viewMode.set('allBands')">Multi-band model (0–12 mo)</button>
          </div>
        </div>
      </div>
      }

      <div class="grid" [class.solo]="part !== 'all'">
        <!-- LEFT: simulation -->
        @if (part === 'all') {
        <section class="panel left">
          @if (viewMode() === 'scenario') {
            <div class="controls">
              <div class="ctl">
                <span class="cq-label">Likelihood</span>
                <div class="cq-seg" role="radiogroup" aria-label="Likelihood band">
                  @for (b of bandKeys; track b) {
                    <button type="button" role="radio" [attr.aria-checked]="selectedBand() === b" [class.is-active]="selectedBand() === b" (click)="selectedBand.set(b)">
                      <span class="cq-dot" [style.background]="bandColor(b)"></span>{{ b }}
                    </button>
                  }
                </div>
              </div>
              <div class="ctl">
                <span class="cq-label">Fix by</span>
                <div class="cq-seg" role="radiogroup" aria-label="Fix timeline">
                  @for (o of fixOptions; track o.month) {
                    <button type="button" role="radio" [attr.aria-checked]="fixMonth() === o.month" [class.is-active]="fixMonth() === o.month" (click)="fixMonth.set(o.month)">{{ o.label }}</button>
                  }
                </div>
              </div>
              <div class="ctl vulns">
                <label class="cq-label" for="cdn-newvulns">New vulns</label>
                <div class="num-in">
                  <button type="button" class="step" (click)="bumpVulns(-1)" aria-label="Decrease new vulnerabilities" [disabled]="newVulns() <= 0">−</button>
                  <input id="cdn-newvulns" type="number" min="0" step="1" [value]="newVulns()" (input)="onNewVulnsChange($event)" />
                  <button type="button" class="step" (click)="bumpVulns(1)" aria-label="Increase new vulnerabilities">+</button>
                </div>
                <span class="note">actively-exploited (CISA KEV) added this year</span>
              </div>
            </div>
          } @else {
            <div class="bands-info">
              @for (b of bandKeys; track b) {
                <div class="band-stat" [style.--b]="bandColor(b)">
                  <span class="cq-dot"></span><strong>{{ b }} band</strong>
                  <span>+{{ bands[b].baseGrowth }}%/quarter compounding (+{{ bands[b].baseGrowth * 4 }}% by 12 mo)</span>
                </div>
              }
            </div>
          }

          <div class="graph-meta">
            @if (viewMode() === 'allBands') {
              <div>
                <h4 class="graph-title">Risk growth over today's open risk — by likelihood band</h4>
                <p class="graph-sub">0% = today's open risk (not zero). High-likelihood gaps compound fastest.</p>
              </div>
            } @else {
              <span class="badge" [class.bad]="multiplier() > 1">
                <cq-icon name="activity" [size]="13" />
                Compounding growth: <b>{{ adjustedGrowthRate().toFixed(1) }}%/qtr</b>
                @if (multiplier() > 1.0) { <span class="mult">({{ multiplier().toFixed(2) }}x threat mult)</span> }
              </span>
            }
          </div>

          <div class="chart" (pointerleave)="hoverQ.set(null); tip.set(null)">
            <svg viewBox="0 0 560 330" preserveAspectRatio="xMidYMid meet" role="img" [attr.aria-label]="viewMode() === 'scenario' ? 'Risk trajectory: do nothing versus your plan' : 'Risk growth by likelihood band'">
              @if (viewMode() === 'scenario') {
                @for (tick of yTicksScenario; track tick) {
                  <line [attr.x1]="m.left" [attr.y1]="getYPos(tick)" [attr.x2]="m.left + plotWidth" [attr.y2]="getYPos(tick)" class="gl" />
                  <text [attr.x]="m.left - 8" [attr.y]="getYPos(tick) + 4" text-anchor="end" class="tick">{{ tick }}%</text>
                }
              } @else {
                @for (tick of yTicksAllBands; track tick) {
                  <line [attr.x1]="m.left" [attr.y1]="getAllBandsYPos(tick)" [attr.x2]="m.left + plotWidth" [attr.y2]="getAllBandsYPos(tick)" class="gl" />
                  <text [attr.x]="m.left - 8" [attr.y]="getAllBandsYPos(tick) + 4" text-anchor="end" class="tick">+{{ tick }}%</text>
                }
              }
              @for (mo of months; track mo; let i = $index) {
                <text [attr.x]="getXPos(i)" [attr.y]="m.top + plotHeight + 24" text-anchor="middle" class="xl" [class.on]="hoverQ() === i">{{ monthLabels[i] }}</text>
              }
              @if (hoverQ() !== null) {
                <line [attr.x1]="getXPos(hoverQ()!)" [attr.x2]="getXPos(hoverQ()!)" [attr.y1]="m.top" [attr.y2]="m.top + plotHeight" class="cross" />
              }

              @if (viewMode() === 'scenario') {
                <path [attr.d]="scenarioAreaPath()" class="area" [class.good]="isPointsAvoided()" />
                <path [attr.d]="doNothingLinePath()" pathLength="1" class="ln dn draw" />
                <path [attr.d]="yourPlanLinePath()" pathLength="1" class="ln plan draw" [class.good]="isPointsAvoided()" />
                @for (row of trajectoryData(); track row.q; let i = $index) {
                  <g class="pt" [style.--i]="i">
                    <circle [attr.cx]="row.x" [attr.cy]="row.yYourPlan" [attr.r]="hoverQ() === i ? 5.5 : 4" class="node" [class.good]="isPointsAvoided()" />
                    <text [attr.x]="row.x + (i === 0 ? 5 : i === 4 ? -4 : 0)" [attr.y]="row.yYourPlan - 10"
                          [attr.text-anchor]="i === 0 ? 'start' : i === 4 ? 'end' : 'middle'" class="plabel" [class.good]="isPointsAvoided()">{{ row.yourPlan.toFixed(1) }}%</text>
                  </g>
                }
              } @else {
                @for (b of bandOrder; track b) {
                  <g [style.--b]="bandColor(b)">
                    <path [attr.d]="getAllBandsAreaPath(b)" class="barea" />
                    <path [attr.d]="getAllBandsLinePath(b)" pathLength="1" class="bline draw" />
                    @for (pt of getAllBandsPoints(b); track $index; let i = $index) {
                      <g class="pt" [style.--i]="i">
                        <circle [attr.cx]="pt.x" [attr.cy]="pt.y" [attr.r]="hoverQ() === i ? 5 : 3.6" class="bnode" />
                        @if (b === 'High' && i > 0) {
                          <text [attr.x]="pt.x" [attr.y]="pt.y - 10" text-anchor="middle" class="plabel bl">+{{ pt.val.toFixed(1) }}%</text>
                        }
                        @if (i === 4 && b !== 'High') {
                          <text [attr.x]="pt.x + 9" [attr.y]="pt.y + 4" text-anchor="start" class="plabel bl">+{{ pt.val.toFixed(1) }}%</text>
                        }
                      </g>
                    }
                  </g>
                }
                <text [attr.x]="getXPos(0)" [attr.y]="getAllBandsYPos(0) + 19" class="zero">0% = today's open risk</text>
              }

              <!-- hover columns: exact values per quarter -->
              @for (mo of months; track mo; let i = $index) {
                <rect [attr.x]="getXPos(i) - plotWidth / 8" [attr.y]="m.top" [attr.width]="plotWidth / 4" [attr.height]="plotHeight" class="hcol"
                      (pointermove)="onHover($event, i)" />
              }
            </svg>
          </div>

          <footer class="cfoot">
            <div class="legend">
              @if (viewMode() === 'scenario') {
                <span><i class="ls dash"></i>Do nothing</span>
                <span><i class="ls" [style.background]="isPointsAvoided() ? 'var(--cq-good)' : 'var(--cq-critical)'"></i>Your plan</span>
              } @else {
                @for (b of bandKeys; track b) { <span><i class="ls" [style.background]="bandColor(b)"></i>{{ b }} (+{{ bands[b].baseGrowth }}%/qtr)</span> }
              }
            </div>

            @if (viewMode() === 'scenario') {
              <div class="delta">
                @if (deltaPointsAbs() < 0.05) {
                  <span>Annual compounding rate: <strong>{{ trajectoryData()[4].doNothing.toFixed(1) }}%</strong></span>
                }
                @if (deltaPoints() > 0.05) {
                  <span>Annual compounding rate: do nothing <strong>{{ trajectoryData()[4].doNothing.toFixed(1) }}%</strong> → your plan <strong>{{ trajectoryData()[4].yourPlan.toFixed(1) }}%</strong></span>
                  <span class="pill good"><cq-icon name="chevron-down" [size]="12" />{{ deltaPoints().toFixed(1) }} pts avoided</span>
                }
                @if (deltaPoints() < -0.05) {
                  <span>Annual compounding rate: do nothing <strong>{{ trajectoryData()[4].doNothing.toFixed(1) }}%</strong> → your plan <strong>{{ trajectoryData()[4].yourPlan.toFixed(1) }}%</strong></span>
                  <span class="pill bad"><cq-icon name="chevron-down" [size]="12" class="up" />{{ deltaPointsAbs().toFixed(1) }} pts worse</span>
                }
              </div>
            }

            <div class="formula">
              <div class="f-head"><cq-icon name="book" [size]="14" /><span class="cq-label">Calculation formula</span></div>
              <code class="f-main">P = p * time * effective wt</code>
              <dl class="f-list">
                <div><dt>P</dt><dd>probability of risk getting exploited / compounded over a defined time interval</dd></div>
                <div><dt>p</dt><dd>probability of risk getting exploited now</dd></div>
                <div><dt>effective wt</dt><dd>impact</dd></div>
              </dl>
            </div>

            @if (viewMode() === 'allBands') {
              <p class="model-note">Model B · expected-incidents × impact, summed onto each band's open risk. High band slope = <b>+12.5% / quarter</b> (matches the panel).</p>
            }
          </footer>
        </section>
        }

        <!-- RIGHT: why doing nothing compounds -->
        <aside class="panel right">
          <div class="p-head">
            @if (part === 'all') { <span class="cq-label">Why doing nothing compounds</span> }
            <h4>The longer these critical gaps stay open, the faster your risk compounds</h4>
          </div>
          <div class="mitre">
            <cq-icon name="network" [size]="16" />
            <span>Open critical gaps span <b>{{ tacticsList.length }} MITRE ATT&amp;CK tactics</b>. The most-matched technique is <b class="mono">{{ topTechniqueId }}</b> ({{ topTechniqueName }}).</span>
          </div>

          @if (part !== 'all' && viewMode() === 'scenario') {
            <!-- single card: the same data in two views so it fits its size (no inner scroll) -->
            <div class="cq-seg wv" role="tablist" aria-label="Detail">
              <button role="tab" type="button" [class.is-active]="whyView() === 'exposure'" [attr.aria-selected]="whyView() === 'exposure'" (click)="whyView.set('exposure')">Exposure</button>
              <button role="tab" type="button" [class.is-active]="whyView() === 'tactics'" [attr.aria-selected]="whyView() === 'tactics'" (click)="whyView.set('tactics')">Tactics &amp; threat coverage</button>
            </div>
            @if (whyView() === 'exposure') {
              <div class="tiles t3">
                <div class="tile">
                  <span class="cq-label">Open critical gaps</span>
                  <span class="big crit" [cqCountUp]="openCriticalTotal"></span>
                  <ng-container *ngTemplateOutlet="likelihood" />
                </div>
                <div class="tile">
                  <span class="cq-label">Compounding rate</span>
                  <span class="big acc">+{{ adjustedGrowthRate().toFixed(1) }}%<small>/qtr</small></span>
                </div>
                <button type="button" class="tile kev cq-anim-host" (click)="openKev()" aria-label="Open matching CISA KEV vulnerabilities">
                  <span class="cq-label">Matching CISA KEV</span>
                  <span class="big crit" [cqCountUp]="matchingKevTotal"></span>
                  <span class="line"><b>{{ highLikelihoodMatches.toLocaleString('en-US') }}</b> high-likelihood of the <b>{{ matchingKevTotal.toLocaleString('en-US') }}</b></span>
                  <span class="viewlink">View vulnerabilities <cq-icon name="chevron-right" [size]="12" /></span>
                </button>
              </div>
            } @else {
              <div class="tiles">
                <div class="tile full">
                  <span class="cq-label">MITRE tactics matched</span>
                  <span class="tags">
                    @for (t of tacticsList; track t) {
                      <span class="tag" [class.ctl]="isMostGapsTactic(t) && !isMostKevTactic(t)" [class.exp]="isMostKevTactic(t)" [title]="getTacticTooltip(t)">
                        {{ t }}
                        @if (getTacticTooltip(t)) { <em>{{ getTacticTooltip(t) }}</em> }
                      </span>
                    }
                  </span>
                  <span class="line"><b>{{ ransomwareTechniquesCount }}/{{ totalTechniquesCount }}</b> Exploit techniques used by ransomware</span>
                </div>
                <div class="tile full">
                  <span class="cq-label">Threat coverage</span>
                  <span class="line"><b>3</b> threat types matched:</span>
                  <span class="tags">
                    <span class="tag max">Vulnerability Exploitation · most</span>
                    <span class="tag">Malware / Drive-by</span>
                    <span class="tag">C2 / Botnet</span>
                  </span>
                </div>
              </div>
            }
          } @else if (viewMode() === 'scenario') {
            <div class="tiles">
              <div class="tile">
                <span class="cq-label">Open critical gaps</span>
                <span class="big crit" [cqCountUp]="openCriticalTotal"></span>
                <ng-container *ngTemplateOutlet="likelihood" />
              </div>
              <div class="tile">
                <span class="cq-label">Compounding rate</span>
                <span class="big acc">+{{ adjustedGrowthRate().toFixed(1) }}%<small>/qtr</small></span>
              </div>
              <button type="button" class="tile full kev cq-anim-host" (click)="openKev()" aria-label="Open matching CISA KEV vulnerabilities">
                <span class="cq-label">Matching CISA KEV</span>
                <span class="big crit" [cqCountUp]="matchingKevTotal"></span>
                <span class="line"><b>{{ highLikelihoodMatches.toLocaleString('en-US') }}</b> high-likelihood of the <b>{{ matchingKevTotal.toLocaleString('en-US') }}</b></span>
                <span class="line">MITRE tactics matched:</span>
                <span class="tags">
                  @for (t of tacticsList; track t) {
                    <span class="tag" [class.ctl]="isMostGapsTactic(t) && !isMostKevTactic(t)" [class.exp]="isMostKevTactic(t)" [title]="getTacticTooltip(t)">
                      {{ t }}
                      @if (getTacticTooltip(t)) { <em>{{ getTacticTooltip(t) }}</em> }
                    </span>
                  }
                </span>
                <span class="line"><b>{{ ransomwareTechniquesCount }}/{{ totalTechniquesCount }}</b> Exploit techniques used by ransomware</span>
                <span class="viewlink">View vulnerabilities <cq-icon name="chevron-right" [size]="12" /></span>
              </button>
              <div class="tile full">
                <span class="cq-label">Threat coverage</span>
                <span class="line"><b>3</b> threat types matched:</span>
                <span class="tags">
                  <span class="tag max">Vulnerability Exploitation · most</span>
                  <span class="tag">Malware / Drive-by</span>
                  <span class="tag">C2 / Botnet</span>
                </span>
              </div>
            </div>
          } @else {
            <div class="tiles">
              <div class="tile">
                <span class="cq-label">Open critical gaps</span>
                <span class="big crit"><span [cqCountUp]="openCriticalTotal"></span><small> / {{ openCriticalMax }}</small></span>
                <ng-container *ngTemplateOutlet="likelihood" />
              </div>
              <button type="button" class="tile kev cq-anim-host" (click)="openKev()" aria-label="Open matching CISA KEV vulnerabilities">
                <span class="cq-label">Matching CISA KEV</span>
                <span class="big crit" [cqCountUp]="matchingKevTotal"></span>
                <span class="viewlink">View vulnerabilities <cq-icon name="chevron-right" [size]="12" /></span>
              </button>
              <div class="tile">
                <span class="cq-label">Threat coverage</span>
                <span class="big threat">Vuln Exploitation</span>
                <span class="line">then Malware · C2 · Credential Access</span>
              </div>
              <div class="tile">
                <span class="cq-label">Compounding rate</span>
                <span class="big acc">+12.5%<small>/qtr</small></span>
              </div>
            </div>
          }
        </aside>
      </div>

      <ng-template #likelihood>
        <div class="lh">
          <span class="cq-label sm">Likelihood</span>
          <div class="lh-tags">
            <span class="lh-tag" style="--b: var(--cq-critical)"><i></i>High {{ openCriticalHigh }}</span>
            <span class="lh-tag" style="--b: var(--cq-medium)"><i></i>Med {{ openCriticalMed }}</span>
            <span class="lh-tag" style="--b: var(--cq-good)"><i></i>Low {{ openCriticalLow }}</span>
          </div>
        </div>
      </ng-template>

      <!-- KEV list: in-place side panel (was a modal) -->
      @if (isKevOpen()) {
        <div class="kev-scrim" (click)="closeKev()"></div>
        <section class="kev-panel" [style.top.px]="kevTop()" role="dialog" aria-label="Vulnerabilities matching CISA KEV"><div class="kev-inner">
          <header class="kev-head">
            <div>
              <h4>Vulnerabilities matching CISA KEV</h4>
              <p>
                @if (viewMode() === 'scenario') {
                  {{ matchingKevTotal.toLocaleString('en-US') }} actively-exploited CVEs · sample shown (live from CISA KEV)
                } @else {
                  {{ matchingKevTotal.toLocaleString('en-US') }} actively-exploited CVEs on your open critical techniques · {{ ransomwareCount }} ransomware-linked · live list
                }
              </p>
            </div>
            <button type="button" class="cq-btn is-icon cq-anim-host" (click)="closeKev()" aria-label="Close vulnerability list"><cq-icon name="close" [size]="14" /></button>
          </header>
          <div class="kev-list">
            @for (item of kevRows(); track $index) {
              <div class="kev-row">
                <div class="kev-main">
                  <a class="cve" [href]="'https://nvd.nist.gov/vuln/detail/' + item.cve" target="_blank" rel="noopener noreferrer">{{ item.cve }}<cq-icon name="arrow-up-right" [size]="11" /></a>
                  <span class="kev-name">{{ item.name }} · {{ item.technique }}</span>
                </div>
                @if (item.ransomware) { <span class="rw"><cq-icon name="alert" [size]="11" />ransomware</span> } @else { <span class="std">—</span> }
              </div>
            }
          </div>
          @if (kevPages() > 1) {
            <footer class="kev-foot">
              <button type="button" class="cq-btn is-icon" [disabled]="kevPg() === 0" (click)="kevPage.set(kevPg() - 1)" aria-label="Previous page"><cq-icon name="chevron-right" [size]="13" class="flip" /></button>
              <span class="pg-t">{{ kevPg() * KEV_PAGE + 1 }}–{{ kevPg() * KEV_PAGE + kevRows().length }} of {{ activeKevItems.length.toLocaleString('en-US') }}</span>
              <button type="button" class="cq-btn is-icon" [disabled]="kevPg() >= kevPages() - 1" (click)="kevPage.set(kevPg() + 1)" aria-label="Next page"><cq-icon name="chevron-right" [size]="13" /></button>
            </footer>
          }
        </div></section>
      }
    </div>

    @if (tip(); as t) {
      <div class="cq-tooltip b-tip" [style.left.px]="t.x" [style.top.px]="t.y"><strong>{{ t.title }}</strong>{{ t.text }}</div>
    }
  `,
  styles: [B_TIP_CSS, `
    :host { display: block; min-width: 0; }
    .cdn { position: relative; display: flex; flex-direction: column; gap: var(--cq-s4); min-width: 0; }
    .bar { display: flex; flex-wrap: wrap; justify-content: space-between; gap: var(--cq-s3); align-items: flex-start; }
    .bar-left { flex: 1 1 300px; display: flex; flex-direction: column; gap: var(--cq-s2); min-width: 0; }
    .bar-right { display: flex; flex-wrap: wrap; gap: var(--cq-s2); align-items: center; }
    .bar-right .cq-seg { flex-wrap: wrap; }
    .eyebrow { align-self: flex-start; color: var(--cq-critical); background: var(--cq-critical-soft); border-color: transparent; text-transform: uppercase; letter-spacing: .06em; }
    .live { background: var(--cq-critical); animation: cq-pulse 2.2s var(--cq-ease) infinite; }
    .lead { font: var(--cq-text-small); color: var(--cq-text-2); line-height: 1.55; max-width: 70ch; }
    .cq-seg button:focus-visible { outline: 2px solid var(--cq-accent); outline-offset: 1px; }
    @container w2 (max-width: 560px) {
      .bar-right, .bar-right .cq-seg { width: 100%; }
      .bar-right .cq-seg { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); border-radius: var(--cq-r-inner); }
      .bar-right .cq-seg button { height: auto; min-height: 30px; padding: 4px 8px; border-radius: var(--cq-r-chip); justify-content: center; text-align: center; }
      .tick, .xl, .zero { font-size: 17px; } .plabel { font-size: 16px; }
    }
    .cq-seg button { display: inline-flex; align-items: center; gap: 6px; }

    .grid { display: grid; grid-template-columns: minmax(0, 1fr); gap: var(--cq-s4); }
    @container w2 (min-width: 900px) { .grid { grid-template-columns: minmax(0, 1.35fr) minmax(0, 1fr); } }
    .grid.solo { grid-template-columns: minmax(0, 1fr); }
    .grid.solo .p-head h4 { font-size: 14px; }
    .grid.solo .right { gap: var(--cq-s2); }
    .grid.solo .mitre { padding: 8px 10px; }
    .grid.solo .tile { padding: var(--cq-s2) var(--cq-s3); }
    .wv { align-self: flex-start; flex-wrap: wrap; }
    @container w2 (min-width: 480px) { .tiles.t3 { grid-template-columns: repeat(3, minmax(0, 1fr)); } }
    @container w2 (min-width: 640px) { .grid.solo .tiles:not(.t3) { grid-template-columns: repeat(4, minmax(0, 1fr)); } .grid.solo .tiles .tile.full { grid-column: span 2; } }
    /* single card: KEV list covers the card and grows with it; paged instead of an inner scroller */
    .cdn.solo .kev-panel { top: 0 !important; left: 0; width: 100%; min-height: 100%; }
    .cdn.solo .kev-inner { height: auto; max-height: none; min-height: 100%; }
    .cdn.solo .kev-list { overflow: visible; }
    .kev-foot { display: flex; justify-content: center; align-items: center; gap: 6px; padding: 8px; border-top: 1px solid var(--cq-border); }
    .pg-t { font: var(--cq-text-data); color: var(--cq-text-2); font-variant-numeric: tabular-nums; min-width: 110px; text-align: center; }
    .cq-btn:disabled { opacity: .4; cursor: default; }
    .flip { transform: rotate(180deg); }
    .grid.solo .panel { background: transparent; border: 0; padding: 0; }
    .grid.solo .p-head h4 { margin-top: 0; }
    .panel { background: var(--cq-surface-2); border: 1px solid var(--cq-border); border-radius: var(--cq-r-inner); padding: var(--cq-s4); min-width: 0; display: flex; flex-direction: column; gap: var(--cq-s3); }

    .controls { display: flex; flex-wrap: wrap; gap: var(--cq-s3) var(--cq-s5); align-items: flex-end; }
    .ctl { display: flex; flex-direction: column; gap: 6px; min-width: 0; }
    .ctl .cq-seg { flex-wrap: wrap; }
    .vulns { flex: 1 1 220px; }
    .num-in { display: inline-flex; align-items: center; height: 32px; border-radius: var(--cq-r-pill); border: 1px solid var(--cq-border); background: var(--cq-surface-2); overflow: hidden; width: max-content; }
    .num-in:focus-within { outline: 2px solid var(--cq-accent); outline-offset: 2px; }
    .num-in input { width: 64px; border: 0; background: transparent; color: var(--cq-text); font: 600 13px var(--cq-font-mono); text-align: center; font-variant-numeric: tabular-nums; outline: none; -moz-appearance: textfield; }
    .num-in input::-webkit-outer-spin-button, .num-in input::-webkit-inner-spin-button { -webkit-appearance: none; margin: 0; }
    .step { width: 32px; height: 100%; border: 0; background: transparent; color: var(--cq-text-2); cursor: pointer; font: 600 15px var(--cq-font-sans); }
    .step:hover:not(:disabled) { background: var(--cq-surface-3); color: var(--cq-text); }
    .step:disabled { opacity: .35; cursor: default; }
    .note { font: var(--cq-text-small); color: var(--cq-text-3); }

    .bands-info { display: flex; flex-wrap: wrap; gap: 8px 18px; }
    .band-stat { display: inline-flex; align-items: center; gap: 6px; font: var(--cq-text-small); color: var(--cq-text-2); }
    .band-stat .cq-dot { background: var(--b); }
    .band-stat strong { color: var(--b); }

    .graph-meta { display: flex; justify-content: space-between; align-items: center; gap: var(--cq-s2); flex-wrap: wrap; }
    .graph-title { margin: 0; font: var(--cq-text-title); color: var(--cq-text); }
    .graph-sub { margin: 2px 0 0; font: var(--cq-text-small); color: var(--cq-text-3); }
    .badge { display: inline-flex; align-items: center; gap: 6px; padding: 5px 10px; border-radius: var(--cq-r-pill); font: var(--cq-text-small); color: var(--cq-text-2); background: var(--cq-accent-soft); }
    .badge b { color: var(--cq-accent); font-variant-numeric: tabular-nums; }
    .badge.bad b, .badge .mult { color: var(--cq-critical); }

    .chart svg { width: 100%; height: auto; display: block; overflow: visible; }
    .gl { stroke: var(--cq-border); }
    .tick, .xl { font: var(--cq-text-data); fill: var(--cq-text-3); }
    .xl.on { fill: var(--cq-text); font-weight: 700; }
    .cross { stroke: var(--cq-border-strong); stroke-dasharray: 3 3; pointer-events: none; }
    .area { fill: color-mix(in srgb, var(--cq-critical) 16%, transparent); transition: fill var(--cq-d-slow) var(--cq-ease); animation: cq-fade 900ms var(--cq-ease) both 300ms; }
    .area.good { fill: color-mix(in srgb, var(--cq-good) 14%, transparent); }
    .ln { fill: none; stroke-linejoin: round; stroke-linecap: round; }
    .ln.dn { stroke: var(--cq-text-3); stroke-width: 2; stroke-dasharray: .018 .015; opacity: .9; }
    .ln.plan { stroke: var(--cq-critical); stroke-width: 3; transition: stroke var(--cq-d-slow) var(--cq-ease); }
    .ln.plan.good { stroke: var(--cq-good); }
    .draw:not(.dn) { stroke-dasharray: 1; animation: cdn-draw var(--cq-d-draw) var(--cq-ease) both; }
    .ln.dn { animation: cq-fade var(--cq-d-draw) var(--cq-ease) both; }
    @keyframes cdn-draw { from { stroke-dashoffset: 1; } to { stroke-dashoffset: 0; } }
    .pt { animation: cq-fade 400ms var(--cq-ease) both; animation-delay: calc(var(--i) * 140ms + 300ms); pointer-events: none; }
    .node { fill: var(--cq-surface-solid); stroke: var(--cq-critical); stroke-width: 2.2; transition: r var(--cq-d-fast) var(--cq-ease); }
    .node.good { stroke: var(--cq-good); }
    .plabel { font: 700 11px var(--cq-font-mono); fill: var(--cq-critical); font-variant-numeric: tabular-nums; }
    .plabel.good { fill: var(--cq-good); }
    .barea { fill: var(--b); fill-opacity: .08; animation: cq-fade 900ms var(--cq-ease) both 300ms; }
    .bline { fill: none; stroke: var(--b); stroke-width: 2.6; stroke-linejoin: round; stroke-linecap: round; }
    .bnode { fill: var(--cq-surface-solid); stroke: var(--b); stroke-width: 2; }
    .plabel.bl { fill: var(--b); }
    .zero { font: var(--cq-text-data); fill: var(--cq-text-3); }
    .hcol { fill: transparent; cursor: crosshair; }

    .cfoot { display: flex; flex-direction: column; gap: var(--cq-s3); }
    .legend { display: flex; flex-wrap: wrap; gap: 6px 16px; font: var(--cq-text-small); color: var(--cq-text-2); }
    .legend span { display: inline-flex; align-items: center; gap: 7px; }
    .ls { width: 18px; height: 3px; border-radius: 2px; display: inline-block; }
    .ls.dash { background: repeating-linear-gradient(90deg, var(--cq-text-3) 0 5px, transparent 5px 9px); }
    .delta { display: flex; flex-wrap: wrap; align-items: center; gap: 8px 12px; padding: 10px 12px; border-radius: var(--cq-r-chip); background: var(--cq-surface-2); border: 1px solid var(--cq-border); font: var(--cq-text-small); color: var(--cq-text-2); }
    .delta strong { color: var(--cq-text); font-variant-numeric: tabular-nums; }
    .pill { display: inline-flex; align-items: center; gap: 4px; padding: 3px 10px; border-radius: var(--cq-r-pill); font-weight: 700; font-variant-numeric: tabular-nums; animation: cq-rise 350ms var(--cq-ease-spring) both; }
    .pill.good { color: var(--cq-good); background: var(--cq-good-soft); }
    .pill.bad { color: var(--cq-critical); background: var(--cq-critical-soft); }
    .up { transform: rotate(180deg); }
    .formula { padding: 12px 14px; border-radius: var(--cq-r-chip); border: 1px dashed var(--cq-border-strong); display: flex; flex-direction: column; gap: 8px; }
    .f-head { display: flex; align-items: center; gap: 6px; color: var(--cq-text-2); }
    .f-main { align-self: flex-start; font: 600 13px var(--cq-font-mono); color: var(--cq-accent); background: var(--cq-accent-soft); padding: 4px 10px; border-radius: var(--cq-r-chip); }
    .f-list { margin: 0; display: flex; flex-direction: column; gap: 4px; }
    .f-list div { display: grid; grid-template-columns: 92px 1fr; gap: 8px; font: var(--cq-text-small); }
    .f-list dt { font: 600 12px var(--cq-font-mono); color: var(--cq-text); }
    .f-list dd { margin: 0; color: var(--cq-text-2); }
    .f-list dd::before { content: "= "; color: var(--cq-text-3); font-family: var(--cq-font-mono); }
    .model-note { font: var(--cq-text-small); color: var(--cq-text-3); }
    .model-note b { color: var(--cq-text-2); }

    .p-head h4 { margin: 6px 0 0; font: 600 16px/1.35 var(--cq-font-sans); color: var(--cq-text); }
    .mitre { display: flex; gap: 10px; align-items: flex-start; padding: 10px 12px; border-radius: var(--cq-r-chip); background: var(--cq-accent-soft); color: var(--cq-text-2); font: var(--cq-text-small); line-height: 1.5; }
    .mitre cq-icon { color: var(--cq-accent); margin-top: 1px; }
    .mitre b { color: var(--cq-text); }
    .mono { font-family: var(--cq-font-mono); }
    .tiles { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: var(--cq-s3); }
    .tile { display: flex; flex-direction: column; gap: 6px; padding: var(--cq-s3) var(--cq-s4); border-radius: var(--cq-r-inner); background: var(--cq-surface-2); border: 1px solid var(--cq-border); min-width: 0; text-align: left; color: var(--cq-text); font: inherit; }
    .tile.full { grid-column: 1 / -1; }
    .tile.kev { cursor: pointer; transition: border-color var(--cq-d-base) var(--cq-ease), transform var(--cq-d-base) var(--cq-ease), background-color var(--cq-d-base) var(--cq-ease); }
    .tile.kev:hover { border-color: var(--cq-critical); background: color-mix(in srgb, var(--cq-critical) 6%, var(--cq-surface-2)); transform: translateY(-1px); }
    .tile.kev:focus-visible { outline: 2px solid var(--cq-critical); outline-offset: 2px; }
    .big { font: var(--cq-text-metric); letter-spacing: -.02em; font-variant-numeric: tabular-nums; }
    .big small { font: 600 14px var(--cq-font-sans); color: var(--cq-text-3); letter-spacing: 0; }
    .big.crit { color: var(--cq-critical); }
    .big.acc { color: var(--cq-accent); }
    .big.threat { font: var(--cq-text-metric-sm); color: var(--cq-text); }
    .line { font: var(--cq-text-small); color: var(--cq-text-2); }
    .line b { color: var(--cq-text); font-variant-numeric: tabular-nums; }
    .tags { display: flex; flex-wrap: wrap; gap: 6px; }
    .tag { display: inline-flex; align-items: center; gap: 6px; padding: 3px 9px; border-radius: var(--cq-r-pill); font: var(--cq-text-data); color: var(--cq-text-2); background: var(--cq-surface-3); border: 1px solid var(--cq-border); }
    .tag em { font-style: normal; font-weight: 700; font-size: 10px; text-transform: uppercase; letter-spacing: .05em; }
    .tag.ctl { color: var(--cq-high); border-color: color-mix(in srgb, var(--cq-high) 45%, transparent); }
    .tag.exp, .tag.max { color: var(--cq-critical); border-color: color-mix(in srgb, var(--cq-critical) 45%, transparent); background: var(--cq-critical-soft); }
    .viewlink { margin-top: 2px; display: inline-flex; align-items: center; gap: 4px; font: var(--cq-text-small); font-weight: 700; color: var(--cq-accent); }
    .lh { display: flex; flex-direction: column; gap: 6px; margin-top: 2px; }
    .cq-label.sm { font-size: 10px; }
    .lh-tags { display: flex; flex-wrap: wrap; gap: 6px; }
    .lh-tag { display: inline-flex; align-items: center; gap: 5px; padding: 2px 8px; border-radius: var(--cq-r-pill); font: var(--cq-text-data); font-weight: 600; color: var(--cq-text); background: color-mix(in srgb, var(--b) 12%, transparent); font-variant-numeric: tabular-nums; }
    .lh-tag i { width: 6px; height: 6px; border-radius: 50%; background: var(--b); }
    @container w2 (max-width: 420px) { .tiles { grid-template-columns: minmax(0, 1fr); } }

    .kev-scrim { position: absolute; inset: 0; z-index: 4; border-radius: var(--cq-r-inner); background: color-mix(in srgb, var(--cq-bg) 55%, transparent); backdrop-filter: blur(3px); animation: cq-fade var(--cq-d-base) var(--cq-ease); }
    .kev-panel { position: absolute; z-index: 5; right: 0; width: min(560px, 100%); }
    .kev-inner {
      height: 640px; max-height: calc(100vh - 150px);
      display: flex; flex-direction: column; border-radius: var(--cq-r-inner); overflow: hidden;
      background: var(--cq-surface-solid); border: 1px solid var(--cq-border-strong); box-shadow: 0 24px 60px -20px rgba(0,0,0,.5);
      animation: kev-in var(--cq-d-slow) var(--cq-ease) both;
    }
    @keyframes kev-in { from { transform: translateX(24px); opacity: 0; } }
    .kev-head { display: flex; justify-content: space-between; gap: var(--cq-s3); padding: var(--cq-s4); border-bottom: 1px solid var(--cq-border); }
    .kev-head h4 { margin: 0; font: var(--cq-text-title); color: var(--cq-text); }
    .kev-head p { margin: 4px 0 0; font: var(--cq-text-small); color: var(--cq-text-3); }
    .kev-list { flex: 1; overflow: auto; padding: 6px var(--cq-s2); }
    .kev-row { display: flex; justify-content: space-between; gap: var(--cq-s3); align-items: center; padding: 9px 10px; border-radius: var(--cq-r-chip); content-visibility: auto; contain-intrinsic-size: auto 52px; }
    .kev-row:hover { background: var(--cq-surface-2); }
    .kev-main { display: flex; flex-direction: column; gap: 2px; min-width: 0; }
    .cve { display: inline-flex; align-items: center; gap: 4px; font: 600 12px var(--cq-font-mono); color: var(--cq-accent); text-decoration: none; }
    .cve:hover { text-decoration: underline; }
    .cve:focus-visible { outline: 2px solid var(--cq-accent); outline-offset: 2px; border-radius: 4px; }
    .kev-name { font: var(--cq-text-small); color: var(--cq-text-2); }
    .rw { flex: none; display: inline-flex; align-items: center; gap: 4px; padding: 2px 8px; border-radius: var(--cq-r-pill); font: var(--cq-text-data); font-weight: 700; color: var(--cq-critical); background: var(--cq-critical-soft); }
    .std { color: var(--cq-text-3); }
  `],
})
export class CostOfDoingNothingComponent {
  private readonly res = endpoint<any>('cost-of-doing-nothing');

  /** 'all' = the whole widget; 'why' = only the "Why doing nothing compounds" panel (follows the Trajectory controls). */
  @Input() part: 'all' | 'why' = 'all';

  /* Model state lives in CdnLinks so the Trajectory widget and this panel stay in step. */
  private readonly links = inject(CdnLinks);
  protected readonly viewMode = this.links.mode;
  protected readonly selectedDomain = this.links.domain;
  protected readonly selectedTech = this.links.tech;
  protected readonly selectedBand = this.links.band;
  protected readonly fixMonth = this.links.fixMonth;
  protected readonly newVulns = this.links.newVulns;
  protected readonly isKevOpen = signal(false);
  /** Single card ('why'): which view of the panel is shown, and the KEV list page. */
  protected readonly whyView = signal<'exposure' | 'tactics'>('exposure');
  protected readonly KEV_PAGE = 8;
  protected readonly kevPage = signal(0);
  protected readonly hoverQ = signal<number | null>(null);
  protected readonly tip = signal<BTip | null>(null);
  protected readonly kevTop = signal(0);
  private readonly host = inject(ElementRef).nativeElement as HTMLElement;

  protected readonly TODAY = 100.0;
  protected readonly FLOOR = 2.0;
  protected readonly months = [0, 3, 6, 9, 12];
  protected readonly monthLabels = ['Today', '3 mo', '6 mo', '9 mo', '12 mo'];
  protected readonly bandKeys: Band[] = ['High', 'Medium', 'Low'];
  protected readonly bandOrder: Band[] = ['Low', 'Medium', 'High'];
  protected readonly fixOptions = [
    { label: 'Now', month: 0 }, { label: '3 mo', month: 3 }, { label: '6 mo', month: 6 }, { label: '9 mo', month: 9 }, { label: 'Never', month: 9999 },
  ];

  /* ---- Values: legacy defaults, then legacy ngOnInit() overrides (same `||` fallbacks) ---- */
  protected matchingKevTotal = 1244;
  protected highLikelihoodMatches = 133;
  protected ransomwareCount = 278;
  protected ransomwareTechniquesCount = 6;
  protected totalTechniquesCount = 6;
  protected tacticsList: string[] = ['Credential Access (92 Gaps)', 'Initial Access (51 Gaps)', 'Lateral Movement (49 Gaps)', 'Impact (33 Gaps)'];
  protected topTechniqueId = 'T1190';
  protected topTechniqueName = 'Exploit Public-Facing Application';
  protected mostCisaKevMatched = 'Initial Access (1,038 CVEs)';
  protected openCriticalTotal = 34;
  protected openCriticalMax = 82;
  protected openCriticalHigh = 71;
  protected openCriticalMed = 221;
  protected openCriticalLow = 119;
  protected bands: Record<Band, BandConfig> = {
    High: { name: 'High', baseGrowth: 12.5, existingKev: 48, color: '#ff6d5f', lightColor: '#ff8c80' },
    Medium: { name: 'Medium', baseGrowth: 6.25, existingKev: 22, color: '#e0a94a', lightColor: '#f3c473' },
    Low: { name: 'Low', baseGrowth: 2.5, existingKev: 7, color: '#39c98a', lightColor: '#6fe3b1' },
  };
  protected kevItems: KevCveItem[] = [
    { cve: 'CVE-2021-44228', name: 'Apache Log4j (Log4Shell) RCE', technique: 'T1190', likelihood: 'High', ransomware: true },
    { cve: 'CVE-2023-34362', name: 'Progress MOVEit Transfer SQLi', technique: 'T1190', likelihood: 'High', ransomware: true },
    { cve: 'CVE-2021-26855', name: 'Microsoft Exchange ProxyLogon', technique: 'T1190', likelihood: 'High', ransomware: true },
    { cve: 'CVE-2019-19781', name: 'Citrix ADC / Gateway RCE', technique: 'T1190', likelihood: 'High', ransomware: true },
    { cve: 'CVE-2018-13379', name: 'Fortinet FortiOS SSL-VPN path traversal', technique: 'T1190', likelihood: 'Medium', ransomware: true },
    { cve: 'CVE-2022-1388', name: 'F5 BIG-IP iControl REST auth bypass', technique: 'T1190', likelihood: 'Medium', ransomware: false },
    { cve: 'CVE-2024-3400', name: 'Palo Alto PAN-OS GlobalProtect RCE', technique: 'T1190', likelihood: 'High', ransomware: false },
  ];

  constructor() {
    const res = this.res;
    if (!res) return;
    const k = res.matching_cisa_kev;
    if (k) {
      this.matchingKevTotal = k.total || 1678;
      this.highLikelihoodMatches = k.high_likelihood_matches || 846;
      this.ransomwareCount = k.ransomware_linked || 350;
      if (k.ransomware_techniques_count !== undefined) this.ransomwareTechniquesCount = k.ransomware_techniques_count;
      if (k.total_techniques_count !== undefined) this.totalTechniquesCount = k.total_techniques_count;
      else if (res.mitre_technique_summary?.total_techniques_spanned) this.totalTechniquesCount = res.mitre_technique_summary.total_techniques_spanned;
      if (k.tactics && k.tactics.length > 0) this.tacticsList = k.tactics;
      if (k.most_cisa_kev_matched) this.mostCisaKevMatched = k.most_cisa_kev_matched;
    }
    const g = res.open_critical_gaps;
    if (g) {
      this.openCriticalTotal = g.total || 5;
      this.openCriticalMax = g.max || 7;
      this.openCriticalHigh = g.high || 3;
      this.openCriticalMed = g.medium || 1;
      this.openCriticalLow = g.low || 1;
    }
    if (res.bands) this.bands = res.bands;
    if (res.mitre_technique_summary) {
      if (res.mitre_technique_summary.top_technique) this.topTechniqueId = res.mitre_technique_summary.top_technique;
      if (res.mitre_technique_summary.top_technique_name) this.topTechniqueName = res.mitre_technique_summary.top_technique_name;
    }
    if (res.kev_items && res.kev_items.length > 0) this.kevItems = res.kev_items;
  }

  protected get activeKevItems(): KevCveItem[] { return this.kevItems; }
  protected kevPages(): number { return this.part === 'all' ? 1 : Math.max(1, Math.ceil(this.kevItems.length / this.KEV_PAGE)); }
  protected kevPg(): number { return Math.min(this.kevPage(), this.kevPages() - 1); }
  protected kevRows(): KevCveItem[] { return this.part === 'all' ? this.kevItems : this.kevItems.slice(this.kevPg() * this.KEV_PAGE, (this.kevPg() + 1) * this.KEV_PAGE); }
  protected bandColor(b: Band): string { return BAND_TOKEN[b]; }

  protected onScopeChanged(scope: BScope): void { this.selectedDomain.set(scope.domain); this.selectedTech.set(scope.tech); }

  /* ---- Model (legacy getters) ---- */
  protected readonly multiplier = computed(() => {
    const existing = this.bands[this.selectedBand()].existingKev;
    return existing > 0 ? (existing + this.newVulns()) / existing : 1.0;
  });
  protected readonly adjustedGrowthRate = computed(() => this.bands[this.selectedBand()].baseGrowth * this.multiplier());
  protected readonly trajectoryData = computed<TrajectoryRow[]>(() => {
    const base = this.bands[this.selectedBand()].baseGrowth;
    const adj = this.adjustedGrowthRate();
    const fix = this.fixMonth();
    return this.months.map((month, q) => {
      const fixed = month > fix;
      const doNothing = this.TODAY + base * q;
      const yourPlan = fixed ? this.FLOOR : this.TODAY + adj * q;
      return { month, q, doNothing, yourPlan, fixed, x: this.getXPos(q), yDoNothing: this.getYPos(doNothing), yYourPlan: this.getYPos(yourPlan) };
    });
  });
  protected readonly deltaPoints = computed(() => { const e = this.trajectoryData()[4]; return e.doNothing - e.yourPlan; });
  protected readonly deltaPointsAbs = computed(() => Math.abs(this.deltaPoints()));
  protected readonly isPointsAvoided = computed(() => this.deltaPoints() >= -0.05);

  /* ---- Chart geometry (legacy) ---- */
  protected readonly m = { top: 14, right: 30, bottom: 42, left: 48 };
  protected readonly plotWidth = 560 - 48 - 30;
  protected readonly plotHeight = 330 - 14 - 42;
  protected readonly yTicksScenario = [0, 40, 80, 120, 160];
  private readonly yMaxScenario = 175;
  protected readonly yTicksAllBands = [0, 10, 20, 30, 40, 50];
  private readonly yMaxAllBands = 55;

  protected getXPos(i: number): number { return this.m.left + (i / 4) * this.plotWidth; }
  protected getYPos(v: number): number { const c = Math.max(0, Math.min(v, this.yMaxScenario)); return this.m.top + (1 - c / this.yMaxScenario) * this.plotHeight; }
  protected getAllBandsYPos(v: number): number { const c = Math.max(0, Math.min(v, this.yMaxAllBands)); return this.m.top + (1 - c / this.yMaxAllBands) * this.plotHeight; }

  private line(pts: Array<{ x: number; y: number }>): string { return pts.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(' '); }
  protected readonly doNothingLinePath = computed(() => this.line(this.trajectoryData().map(r => ({ x: r.x, y: r.yDoNothing }))));
  protected readonly yourPlanLinePath = computed(() => this.line(this.trajectoryData().map(r => ({ x: r.x, y: r.yYourPlan }))));
  protected readonly scenarioAreaPath = computed(() => {
    const d = this.trajectoryData();
    let p = this.line(d.map(r => ({ x: r.x, y: r.yDoNothing })));
    for (let i = d.length - 1; i >= 0; i--) p += ` L ${d[i].x.toFixed(1)} ${d[i].yYourPlan.toFixed(1)}`;
    return p + ' Z';
  });

  protected getAllBandsPoints(b: Band): Array<{ x: number; y: number; val: number }> {
    const cfg = this.bands[b];
    return this.months.map((_, i) => { const val = cfg.baseGrowth * i; return { x: this.getXPos(i), y: this.getAllBandsYPos(val), val }; });
  }
  protected getAllBandsLinePath(b: Band): string { return this.line(this.getAllBandsPoints(b)); }
  protected getAllBandsAreaPath(b: Band): string {
    const pts = this.getAllBandsPoints(b);
    const z = this.getAllBandsYPos(0);
    return this.line(pts) + ` L ${pts[4].x.toFixed(1)} ${z.toFixed(1)} L ${pts[0].x.toFixed(1)} ${z.toFixed(1)} Z`;
  }

  protected onHover(ev: PointerEvent, i: number): void {
    this.hoverQ.set(i);
    if (this.viewMode() === 'scenario') {
      const r = this.trajectoryData()[i];
      this.tip.set(tipAt(this.host, ev.clientX, ev.clientY, this.monthLabels[i], `Do nothing ${r.doNothing.toFixed(1)}% · Your plan ${r.yourPlan.toFixed(1)}%${r.fixed ? ' (fixed)' : ''}`));
    } else {
      const t = this.bandKeys.map(b => `${b} +${(this.bands[b].baseGrowth * i).toFixed(1)}%`).join(' · ');
      this.tip.set(tipAt(this.host, ev.clientX, ev.clientY, this.monthLabels[i], t));
    }
  }

  /* ---- Inputs ---- */
  protected onNewVulnsChange(ev: Event): void {
    const val = parseInt((ev.target as HTMLInputElement).value, 10);
    this.newVulns.set(isNaN(val) || val < 0 ? 0 : val);
  }
  protected bumpVulns(d: number): void { this.newVulns.set(Math.max(0, this.newVulns() + d)); }

  /* ---- Tactic tags (legacy) ---- */
  protected isMostGapsTactic(t: string): boolean { return !!this.tacticsList.length && t === this.tacticsList[0]; }
  protected isMostKevTactic(t: string): boolean {
    if (!this.mostCisaKevMatched || !t) return false;
    return t.split('(')[0].trim().toLowerCase() === this.mostCisaKevMatched.split('(')[0].trim().toLowerCase();
  }
  protected getTacticTooltip(t: string): string {
    if (this.isMostKevTactic(t)) return 'Exploit wise';
    if (this.isMostGapsTactic(t)) return 'Control Wise';
    return '';
  }

  protected openKev(): void { this.kevTop.set(panelTop(this.host, 640)); this.kevPage.set(0); this.isKevOpen.set(true); }
  protected closeKev(): void { this.isKevOpen.set(false); }
  @HostListener('document:keydown.escape')
  protected onEsc(): void { if (this.isKevOpen()) this.closeKev(); }
}
