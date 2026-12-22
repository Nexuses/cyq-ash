import { ChangeDetectionStrategy, Component, ElementRef, Input, OnDestroy, computed, effect, inject, signal, untracked } from '@angular/core';
import { ThreatExposureLinks } from '../../../widgets/links/threat-exposure.links';
import { CyqIconComponent } from '../../../ui/cyq-icon.component';
import { endpoint } from '../../dash2.model';
import { EXCEL_EXEC_VOICES_BY_CATEGORY, ExcelControlVoice } from '../../../../services/excel-exec-voice-database';
import { getTechIconDataUri } from '../../../../tech-icons';
import { pieCalloutGeom } from '../../../ui/viz/pie-callouts';
import { VizLineFillComponent } from '../../../ui/viz/viz';
import { ABatteryComponent, AScopeSelectComponent, AVoicePanelComponent, ScopeChange, TECH_PALETTE, pieSlicePath, polar, tween } from './a-shared';

type LensMode = 'prevent' | 'all' | 'detect';
interface ExposureZone { id: string; label: string; coverage: Record<LensMode, number>; risk: number; linkedSteps: string[] }
interface PathStep { id: string; label: string; coverage: Record<LensMode, number>; risk: number; summary: string; linkedZones: string[]; x: number; y: number; width: number }
interface KillChainSegment { id: string; label: string; coverage: number; applicable: boolean }
interface TacticSegment { id: string; label: string; parentId: string; fullLabel: string; coverage: number; applicable: boolean }
interface Seg { id: string; label: string; fullLabel: string; coverage: number; applicable: boolean; startAngle: number; endAngle: number; cx: number; parentId?: string }
interface Connector { tacticId: string; x1: number; y1: number; x2: number; y2: number }
interface Contribution { technology: string; value: number; effective?: number; color: string }
interface Slice extends Contribution {
  id: string; path: string; labelX: number; labelY: number; percentage: number; midAngle: number;
  startAngle: number; endAngle: number; iconSize: number; fontSize: number; showIcon: boolean; showText: boolean;
}
interface Metrics { riskRemoved: number; partialMitigated: number; unmitigated: number }
interface Tip { x: number; y: number; title: string; text: string }

/* ---- legacy constants (threat-exposure.component.ts), kept verbatim ---- */
const SUN_CX = 180, SUN_CY = 180, R_IN = 55, R_MID = 97, R_OUT = 135, SEL_SHARE = 0.6;
const PIE_CX = 210, PIE_CY = 210, PIE_R = 126, PIE_RI = 104;
/** Attack-path intercept layers drawn as extruded boxes (dashboard "Adversary" widget). DX/DY = extrusion depth. */
const BOX_DX = 18, BOX_DY = 14, BOX_Y0 = 24, BOX_Y1 = 320;
const BOXES = [
  { id: 'if' as const, cls: 'z1', x0: 206, x1: 392, title: 'INTERNET EDGE' },
  { id: 'ls' as const, cls: 'z2', x0: 442, x1: 628, title: 'LATERAL SPREAD' },
  { id: 'iz' as const, cls: 'z3', x0: 678, x1: 864, title: 'IMPACT ZONE' },
];
/** Flow arrows: adversary → layer 1 → layer 2 → layer 3 → crown jewels (x from, x to at y = 180). */
const FLOW_ARROWS: Array<[number, number]> = [[98, 202], [392 + BOX_DX + 4, 438], [628 + BOX_DX + 4, 674], [864 + BOX_DX + 4, 898]];
const CONNECTORS: Connector[] = [
  { tacticId: 'ReconnaissanceTactic', x1: 96, y1: 180, x2: 220, y2: 88 },
  { tacticId: 'InitialAccess', x1: 96, y1: 180, x2: 220, y2: 176 },
  { tacticId: 'Execution', x1: 96, y1: 180, x2: 220, y2: 220 },
  { tacticId: 'DefenseEvasion', x1: 96, y1: 180, x2: 220, y2: 264 },
  { tacticId: 'PrivilegeEscalation', x1: 96, y1: 180, x2: 456, y2: 84 },
  { tacticId: 'Persistence', x1: 96, y1: 180, x2: 456, y2: 124 },
  { tacticId: 'CommandAndControlTactic', x1: 96, y1: 180, x2: 456, y2: 164 },
  { tacticId: 'Discovery', x1: 96, y1: 180, x2: 456, y2: 204 },
  { tacticId: 'LateralMovement', x1: 96, y1: 180, x2: 456, y2: 244 },
  { tacticId: 'CredentialAccess', x1: 96, y1: 180, x2: 456, y2: 284 },
  { tacticId: 'Exfiltration', x1: 96, y1: 180, x2: 716, y2: 188 },
  { tacticId: 'Impact', x1: 96, y1: 180, x2: 716, y2: 268 },
];
const TECH_NAMES = ['ActiveDirectory', 'AntiMalware', 'AppSec', 'DataSec', 'EmailSec', 'EndpointSecurity', 'IAM', 'IPS', 'Microsegmentation',
  'NAC', 'NGFW', 'RoutersSwitches', 'SDWAN', 'SWG', 'SecMon', 'VM', 'VPN', 'WAF', 'Wireless'];
const NICE: Record<string, string> = {
  ActiveDirectory: 'Active Directory', AntiMalware: 'Anti-Malware', AppSec: 'AppSec', DataSec: 'Data Security', EmailSec: 'Email Security',
  EndpointSecurity: 'Endpoint Security', IAM: 'IAM', IPS: 'IPS', Microsegmentation: 'Microseg', NAC: 'NAC', NGFW: 'NGFW',
  RoutersSwitches: 'Routers & Switches', SDWAN: 'SD-WAN', SWG: 'SWG', SecMon: 'SecMon', VM: 'VM', VPN: 'VPN', WAF: 'WAF', Wireless: 'Wireless',
};
const KC_BATTERY: Record<string, { coverage: number; effective: number }> = {
  Reconnaissance: { coverage: 85, effective: 72 }, Delivery: { coverage: 78, effective: 67 }, Exploitation: { coverage: 74, effective: 60 },
  Installation: { coverage: 82, effective: 75 }, CommandAndControl: { coverage: 70, effective: 52 }, ActionsOnObjectives: { coverage: 72, effective: 52 },
};
const TACTIC_BATTERY: Record<string, { coverage: number; effective: number }> = {
  InitialAccess: { coverage: 78, effective: 67 }, CredentialAccess: { coverage: 72, effective: 58 }, DefenseEvasion: { coverage: 75, effective: 61 },
  Execution: { coverage: 70, effective: 55 }, PrivilegeEscalation: { coverage: 74, effective: 60 }, Persistence: { coverage: 82, effective: 75 },
  CommandAndControlTactic: { coverage: 70, effective: 52 }, ReconnaissanceTactic: { coverage: 85, effective: 72 }, LateralMovement: { coverage: 72, effective: 54 },
  Impact: { coverage: 74, effective: 56 }, Discovery: { coverage: 68, effective: 48 }, Exfiltration: { coverage: 76, effective: 63 },
};
const SCOPE_TECH: Record<string, Record<string, { coverage: number; effective: number }>> = {
  Delivery: { NGFW: { coverage: 82, effective: 67 }, SWG: { coverage: 88, effective: 79 }, IPS: { coverage: 76, effective: 56 }, NAC: { coverage: 80, effective: 60 }, SDWAN: { coverage: 84, effective: 69 }, RoutersSwitches: { coverage: 82, effective: 67 }, Wireless: { coverage: 85, effective: 71 }, VPN: { coverage: 72, effective: 50 }, Microsegmentation: { coverage: 95, effective: 88 }, AntiMalware: { coverage: 95, effective: 88 } },
  Exploitation: { NGFW: { coverage: 78, effective: 60 }, SWG: { coverage: 86, effective: 76 }, SDWAN: { coverage: 84, effective: 74 }, Wireless: { coverage: 76, effective: 58 }, AntiMalware: { coverage: 76, effective: 58 }, VPN: { coverage: 75, effective: 57 }, IPS: { coverage: 74, effective: 53 }, RoutersSwitches: { coverage: 72, effective: 50 }, NAC: { coverage: 72, effective: 50 }, Microsegmentation: { coverage: 95, effective: 88 } },
  Reconnaissance: { NGFW: { coverage: 88, effective: 85 }, IPS: { coverage: 95, effective: 90 }, RoutersSwitches: { coverage: 95, effective: 90 }, Wireless: { coverage: 82, effective: 67 }, VPN: { coverage: 65, effective: 33 }, NAC: { coverage: 50, effective: 20 } },
  Installation: { SWG: { coverage: 95, effective: 90 }, NGFW: { coverage: 95, effective: 90 }, VPN: { coverage: 95, effective: 90 }, RoutersSwitches: { coverage: 75, effective: 50 }, NAC: { coverage: 50, effective: 20 } },
  CommandAndControl: { IPS: { coverage: 95, effective: 90 }, SDWAN: { coverage: 95, effective: 90 }, SWG: { coverage: 82, effective: 67 }, AntiMalware: { coverage: 72, effective: 50 }, NGFW: { coverage: 70, effective: 48 }, RoutersSwitches: { coverage: 50, effective: 20 } },
  ActionsOnObjectives: { AntiMalware: { coverage: 95, effective: 90 }, Wireless: { coverage: 76, effective: 59 }, SWG: { coverage: 75, effective: 58 }, NAC: { coverage: 74, effective: 57 }, Microsegmentation: { coverage: 72, effective: 52 }, NGFW: { coverage: 70, effective: 50 }, RoutersSwitches: { coverage: 70, effective: 48 }, SDWAN: { coverage: 68, effective: 47 }, VPN: { coverage: 64, effective: 41 }, IPS: { coverage: 60, effective: 33 } },
};
const TECH_RANDOM: Record<string, { coverage: number; effective: number }> = {
  AntiMalware: { coverage: 92, effective: 74 }, IPS: { coverage: 84, effective: 61 }, Microsegmentation: { coverage: 78, effective: 56 }, NAC: { coverage: 88, effective: 68 },
  NGFW: { coverage: 95, effective: 81 }, RoutersSwitches: { coverage: 76, effective: 54 }, SDWAN: { coverage: 82, effective: 63 }, SWG: { coverage: 90, effective: 72 },
  VPN: { coverage: 86, effective: 66 }, Wireless: { coverage: 74, effective: 52 }, 'Aggregate average': { coverage: 86, effective: 65 },
};
const TECH_POSTURE: Record<string, Metrics> = {
  ActiveDirectory: { riskRemoved: 58, partialMitigated: 16, unmitigated: 26 }, AntiMalware: { riskRemoved: 60, partialMitigated: 16, unmitigated: 24 },
  AppSec: { riskRemoved: 60, partialMitigated: 15, unmitigated: 25 }, DataSec: { riskRemoved: 58, partialMitigated: 15, unmitigated: 27 },
  EmailSec: { riskRemoved: 57, partialMitigated: 16, unmitigated: 27 }, EndpointSecurity: { riskRemoved: 65, partialMitigated: 14, unmitigated: 21 },
  IAM: { riskRemoved: 58, partialMitigated: 16, unmitigated: 26 }, IPS: { riskRemoved: 59, partialMitigated: 15, unmitigated: 26 },
  Microsegmentation: { riskRemoved: 61, partialMitigated: 14, unmitigated: 25 }, NAC: { riskRemoved: 48, partialMitigated: 19, unmitigated: 33 },
  NGFW: { riskRemoved: 56, partialMitigated: 16, unmitigated: 28 }, RoutersSwitches: { riskRemoved: 49, partialMitigated: 19, unmitigated: 32 },
  SDWAN: { riskRemoved: 54, partialMitigated: 16, unmitigated: 30 }, SWG: { riskRemoved: 55, partialMitigated: 18, unmitigated: 27 },
  SecMon: { riskRemoved: 55, partialMitigated: 17, unmitigated: 28 }, VM: { riskRemoved: 38, partialMitigated: 24, unmitigated: 38 },
  VPN: { riskRemoved: 65, partialMitigated: 13, unmitigated: 22 }, WAF: { riskRemoved: 61, partialMitigated: 15, unmitigated: 24 },
  Wireless: { riskRemoved: 62, partialMitigated: 14, unmitigated: 24 },
  'Aggregate average': { riskRemoved: 58, partialMitigated: 16, unmitigated: 26 }, All: { riskRemoved: 58, partialMitigated: 16, unmitigated: 26 },
};

@Component({
  selector: 'cq-a-threat-exposure',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CyqIconComponent, VizLineFillComponent, ABatteryComponent, AScopeSelectComponent, AVoicePanelComponent],
  template: `
    <div class="w">
      @if (part === 'all') {
      <div class="toolbar">
        <span class="sp"></span>
        <cq-a-scope (scopeChanged)="onScope($event)" />
      </div>
      }

      <div class="galaxy" [class.solo]="part === 'path'" (pointerleave)="tip.set(null)">
        @if (part === 'all') {
        <!-- Exposure map: kill chain (inner) + ATT&CK tactics (outer) -->
        <section class="box sun-box">
          <header class="bh">
            <span class="cq-label">Exposure map</span>
            <span class="hint">Inner ring: kill chain · outer ring: ATT&amp;CK tactics</span>
          </header>
          @let em = exposureMeters();
          <div class="exp-meters" aria-hidden="false">
            <div class="em-row"><span class="cq-label">Coverage</span><cq-viz-line-fill [pct]="em.coverage" [label]="em.coverage + '%'" [tone]="em.tone" /></div>
            <div class="em-row"><span class="cq-label">Effective</span><cq-viz-line-fill [pct]="em.effective" [label]="em.effective + '%'" tone="var(--cq-accent-2)" /></div>
          </div>
          <svg viewBox="28 28 304 304" class="sun" role="img" aria-label="Exposure sunburst chart">
            <circle cx="180" cy="180" r="145" class="halo" />
            <g class="sun-in">
              @for (s of kc(); track s.id) {
                <g class="sg" [attr.transform]="segTransform(s)" tabindex="0" role="button" [attr.aria-pressed]="selKc() === s.id"
                   [attr.aria-label]="s.fullLabel + ': ' + s.coverage + '% W-score covered'"
                   (click)="selectKillChain(s.id)" (keydown.enter)="selectKillChain(s.id)" (keydown.space)="selectKillChain(s.id); $event.preventDefault()"
                   (pointermove)="showTip($event, s.fullLabel, s.coverage + '% W-score covered · kill-chain phase')">
                  <path class="seg" [class.on]="selKc() === s.id" [class.off]="dimSeg(s)" [attr.d]="kcPath(s)" [style.fill]="fill(s.coverage, s.applicable)" />
                  <text class="sl" [attr.x]="lx(s, 74)" [attr.y]="ly(s, 74)" [attr.font-size]="labelFont(s)" text-anchor="middle" dominant-baseline="middle"
                        [attr.transform]="'rotate(' + labelRot(s) + ' ' + lx(s, 74) + ' ' + ly(s, 74) + ')'">
                    @for (line of labelLines(s); track $index; let i = $index) { <tspan [attr.x]="lx(s, 74)" [attr.y]="lineY(s, i)">{{ line }}</tspan> }
                  </text>
                </g>
              }
              @for (s of tac(); track s.id) {
                <g class="sg" [attr.transform]="segTransform(s, true)" tabindex="0" role="button" [attr.aria-pressed]="selTac() === s.id"
                   [attr.aria-label]="s.fullLabel + ': ' + s.coverage + '% W-score covered'"
                   (click)="selectTactic(s.id)" (keydown.enter)="selectTactic(s.id)" (keydown.space)="selectTactic(s.id); $event.preventDefault()"
                   (pointermove)="showTip($event, s.fullLabel, s.coverage + '% W-score covered · ATT&amp;CK tactic')">
                  <path class="seg outer" [class.on]="selTac() === s.id" [class.off]="dimSeg(s, true)" [attr.d]="tacPath(s)" [style.fill]="fill(s.coverage, s.applicable)" />
                  @if (showLabel(s, true)) {
                    <text class="sl" [attr.x]="lx(s, 111)" [attr.y]="ly(s, 111)" [attr.font-size]="labelFont(s, true)" text-anchor="middle" dominant-baseline="middle"
                          [attr.transform]="'rotate(' + labelRot(s) + ' ' + lx(s, 111) + ' ' + ly(s, 111) + ')'">
                      @for (line of labelLines(s, true); track $index; let i = $index) { <tspan [attr.x]="lx(s, 111)" [attr.y]="lineY(s, i, true)">{{ line }}</tspan> }
                    </text>
                  }
                </g>
              }
            </g>
            <g class="core" (click)="clearRing()" tabindex="0" role="button" aria-label="Clear selection" (keydown.enter)="clearRing()">
              <circle cx="180" cy="180" r="57" class="core-node" />
              <circle cx="180" cy="180" r="48" class="core-ring" />
              <text x="180" [attr.y]="coreLines().length > 1 ? 155 : 158" text-anchor="middle" class="core-cov">Coverage {{ selectedCoverage() }}%</text>
              <text x="180" [attr.y]="coreLines().length > 1 ? 171 : 178" text-anchor="middle" class="core-name">
                @for (line of coreLines(); track $index; let i = $index) { <tspan x="180" [attr.dy]="i === 0 ? 0 : '1.18em'">{{ line }}</tspan> }
              </text>
              <line x1="154" [attr.y1]="coreLines().length > 1 ? 191 : 188" x2="206" [attr.y2]="coreLines().length > 1 ? 191 : 188" class="core-div" />
              <text x="180" [attr.y]="coreLines().length > 1 ? 207 : 205" text-anchor="middle" class="core-risk">Risk {{ selectedRisk() }}%</text>
            </g>
          </svg>
          <div class="legend">
            <span><i [style.background]="fill(70, true)"></i>≥ 70%</span>
            <span><i [style.background]="fill(50, true)"></i>50–69%</span>
            <span><i [style.background]="fill(1, true)"></i>&lt; 50%</span>
            <span><i [style.background]="fill(0, false)"></i>Not applicable</span>
          </div>
        </section>
        }

        <div class="right">
          @if (part === 'all') {
          <!-- Technology contribution -->
          <section class="box contrib">
            <header class="bh">
              <span class="cq-label">Technology contribution</span>
              <span class="hint">Click a slice to focus a technology</span>
            </header>
            <div class="cl">
              <svg viewBox="0 0 420 420" class="pie" role="img" aria-label="Technology contribution pie chart">
                <g class="pie-in">
                  @for (s of slices(); track s.id) {
                    <g class="pg" [attr.transform]="sliceTransform(s)" tabindex="0" role="button" [attr.aria-pressed]="selTech() === s.id"
                       [attr.aria-label]="nice(s.technology) + ': ' + s.percentage + '% contribution'"
                       (click)="selectTechnology(s.id)" (keydown.enter)="selectTechnology(s.id)" (keydown.space)="selectTechnology(s.id); $event.preventDefault()"
                       (pointermove)="showTip($event, nice(s.technology), s.percentage + '% contribution · ' + s.value + ' controls')">
                      <path class="slice" [class.on]="selTech() === s.id" [class.off]="!!selTech() && selTech() !== s.id" [attr.d]="s.path" [style.fill]="s.color" />
                      @let co = pieCo(s);
                      @if (co.showLeader) {
                        <polyline class="leader" [attr.points]="co.points" />
                        <text class="co-lbl" [attr.x]="co.tx" [attr.y]="co.ty" [attr.text-anchor]="co.anchor" [attr.dominant-baseline]="co.baseline">{{ nice(s.technology) }}</text>
                        <text class="co-sub" [attr.x]="co.tx" [attr.y]="co.subY" [attr.text-anchor]="co.anchor" [attr.dominant-baseline]="co.baseline">{{ s.percentage }}%</text>
                      }
                    </g>
                  }
                </g>
                <circle cx="210" cy="210" r="48" class="core-node pie-core" />
                <text x="210" [attr.y]="pieCoreLines().length > 1 ? 194 : 202" text-anchor="middle" class="pie-core-lbl">{{ selTech() ? 'TECH' : 'Threat' }}</text>
                <text x="210" [attr.y]="pieCoreLines().length > 1 ? 213 : 224" text-anchor="middle" class="pie-core-val">
                  @for (line of pieCoreLines(); track $index; let i = $index) { <tspan x="210" [attr.dy]="i === 0 ? 0 : '1.18em'">{{ line }}</tspan> }
                </text>
              </svg>
              <div class="pie-keys">
                @for (s of slices(); track s.id) {
                  @if (!pieCo(s).showLeader) {
                    <button type="button" class="key" (click)="selectTechnology(s.id)">
                      <i [style.background]="s.color"></i><span>{{ nice(s.technology) }}</span><b>{{ s.percentage }}%</b>
                    </button>
                  }
                }
              </div>

              @for (row of legendRows(); track row.technology) {
                <div class="bat-card" [style.--c]="row.color">
                  <span class="cq-label">{{ selTech() ? 'Technology' : selTac() ? 'ATT&amp;CK tactic' : selKc() ? 'Kill-chain phase' : 'All threats' }}</span>
                  <h5>{{ row.technology }}</h5>
                  <div class="cov-pair">
                    <cq-viz-line-fill [pct]="row.value" [label]="row.value + '%'" [tone]="row.color" [height]="20" />
                    <cq-viz-line-fill [pct]="row.effective ?? row.value" [label]="(row.effective ?? row.value) + '%'" tone="var(--cq-accent-2)" [height]="20" />
                  </div>
                  <cq-a-battery [color]="row.color" [removed]="riskMetrics(row).riskRemoved" [partial]="riskMetrics(row).partialMitigated" [unmitigated]="riskMetrics(row).unmitigated" />
                  <button type="button" class="cq-btn voice cq-anim-host" (click)="voiceCategory.set(row.technology)" [title]="'Open CISO Voice for ' + row.technology + ' threats'">
                    <cq-icon name="book" [size]="14" />CISO voice for {{ row.technology }}<cq-icon name="arrow-up-right" [size]="14" />
                  </button>
                </div>
              }
            </div>
          </section>
          }

          <!-- Adversary → Internet Edge → Lateral Spread → Impact Zone -->
          <section class="box flow" [class.solo]="part === 'path'">
            @if (part === 'all') {
            <header class="bh">
              <span class="cq-label">Attack path</span>
              <span class="hint">Select a ring sector to trace its tactics; click a step to highlight its zone</span>
            </header>
            } @else {
            <header class="bh">
              <span class="hint">{{ traceHint() }}</span>
            </header>
            }
            <div class="flow-scroll">
              <svg [attr.viewBox]="part === 'path' ? '0 -18 980 378' : '0 0 980 360'" class="path" role="img" aria-label="Threat flow chart">
                <defs>
                  <pattern [attr.id]="zoneHatchId" patternUnits="userSpaceOnUse" width="7" height="7" patternTransform="rotate(-52)">
                    <line x1="0" y1="0" x2="0" y2="7" class="zb-hatch-line" />
                  </pattern>
                </defs>
                <circle cx="74" cy="180" r="20" class="adv" />
                <circle cx="66" cy="172" r="4" class="adv-eye" />
                <circle cx="82" cy="172" r="4" class="adv-eye" />
                <path d="M65 190 Q74 196 83 190" class="adv-mouth" />
                <text x="24" y="238" class="adv-lbl">ADVERSARY</text>

                @if (part === 'path') {
                  <!-- Intercept layers as extruded (isometric) boxes, joined by the attack flow -->
                  <defs>
                    <linearGradient [attr.id]="shadeId" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0" style="stop-color: var(--cq-text); stop-opacity: .07" />
                      <stop offset=".45" style="stop-color: var(--cq-text); stop-opacity: 0" />
                      <stop offset="1" style="stop-color: var(--cq-bg); stop-opacity: .45" />
                    </linearGradient>
                    <linearGradient [attr.id]="shadeId + '-side'" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0" style="stop-color: var(--cq-bg); stop-opacity: .1" />
                      <stop offset="1" style="stop-color: var(--cq-bg); stop-opacity: .6" />
                    </linearGradient>
                  </defs>
                  <g class="flow-arrows" aria-hidden="true">
                    @for (a of flowArrows; track $index) {
                      <line [attr.x1]="a[0]" y1="180" [attr.x2]="a[1] - 8" y2="180" class="fa" />
                      <path [attr.d]="'M ' + (a[1] - 10) + ' 173 L ' + a[1] + ' 180 L ' + (a[1] - 10) + ' 187 Z'" class="fa-head" />
                    }
                  </g>
                  @for (b of boxes; track b.id) {
                    <g [attr.class]="'b3 ' + b.cls + (activeZoneId() === b.id ? ' on' : '')">
                      <polygon class="b3-floor" [attr.points]="boxFloor(b)" />
                      <polygon class="b3-side" [attr.points]="boxSide(b)" />
                      <polygon class="b3-shade" [attr.points]="boxSide(b)" [attr.fill]="'url(#' + shadeId + '-side)'" />
                      <polygon class="b3-top" [attr.points]="boxTop(b)" />
                      <polygon class="b3-front" [attr.points]="boxFront(b)" />
                      <polygon class="b3-shade" [attr.points]="boxFront(b)" [attr.fill]="'url(#' + shadeId + ')'" />
                      <rect class="b3-bevel" [attr.x]="b.x0 + 7" [attr.y]="boxY0 + 7" [attr.width]="b.x1 - b.x0 - 14" [attr.height]="boxY1 - boxY0 - 14" />
                      <line class="b3-rim" [attr.x1]="b.x0" [attr.y1]="boxY0" [attr.x2]="b.x1" [attr.y2]="boxY0" />
                    </g>
                    @let zb = zoneBarBox(b);
                    <g class="zone-meter" aria-hidden="true">
                      <rect [attr.x]="zb.x" [attr.y]="zb.yTop" [attr.width]="zb.w" height="7" rx="2" class="zb-bg" />
                      <rect [attr.x]="zb.x" [attr.y]="zb.yTop" [attr.width]="zb.solid" height="7" rx="2" class="zb-solid" [style.fill]="zb.color" />
                      @if (zb.rest > 0) { <rect [attr.x]="zb.x + zb.solid" [attr.y]="zb.yTop" [attr.width]="zb.rest" height="7" class="zb-hatch" [attr.fill]="'url(#' + zoneHatchId + ')'" /> }
                      <text [attr.x]="zb.lblX" [attr.y]="zb.yTop + 6" text-anchor="middle" class="zb-lbl">{{ zb.pct }}%</text>
                      <rect [attr.x]="zb.x" [attr.y]="zb.yBot" [attr.width]="zb.w" height="7" rx="2" class="zb-bg" />
                      <rect [attr.x]="zb.x" [attr.y]="zb.yBot" [attr.width]="zb.solid" height="7" rx="2" class="zb-solid" [style.fill]="zb.color" />
                      @if (zb.rest > 0) { <rect [attr.x]="zb.x + zb.solid" [attr.y]="zb.yBot" [attr.width]="zb.rest" height="7" class="zb-hatch" [attr.fill]="'url(#' + zoneHatchId + ')'" /> }
                    </g>
                    <text [attr.x]="(b.x0 + b.x1 + boxDx) / 2" y="-2" class="zone-title" text-anchor="middle">{{ b.title }} <tspan [attr.class]="'zs ' + b.cls">{{ zoneCoverage(b.id) }}%</tspan></text>
                  }
                  @for (l of curves(); track l.id) {
                    <path class="curve" [attr.d]="l.path" [style.stroke]="l.color" pathLength="1" />
                  }
                } @else {
                @for (l of curves(); track l.id) {
                  <path class="curve" [attr.d]="l.path" [style.stroke]="l.color" pathLength="1" />
                }

                @for (z of flatZoneBars; track z.id) {
                  <g class="zone-meter" aria-hidden="true">
                    <rect [attr.x]="z.x" [attr.y]="z.yTop" [attr.width]="z.w" height="7" rx="2" class="zb-bg" />
                    <rect [attr.x]="z.x" [attr.y]="z.yTop" [attr.width]="z.solid" height="7" rx="2" class="zb-solid" [style.fill]="z.color" />
                    @if (z.rest > 0) { <rect [attr.x]="z.x + z.solid" [attr.y]="z.yTop" [attr.width]="z.rest" height="7" class="zb-hatch" [attr.fill]="'url(#' + zoneHatchId + ')'" /> }
                    <text [attr.x]="z.lblX" [attr.y]="z.yTop + 6" text-anchor="middle" class="zb-lbl">{{ z.pct }}%</text>
                    <rect [attr.x]="z.x" [attr.y]="z.yBot" [attr.width]="z.w" height="7" rx="2" class="zb-bg" />
                    <rect [attr.x]="z.x" [attr.y]="z.yBot" [attr.width]="z.solid" height="7" rx="2" class="zb-solid" [style.fill]="z.color" />
                    @if (z.rest > 0) { <rect [attr.x]="z.x + z.solid" [attr.y]="z.yBot" [attr.width]="z.rest" height="7" class="zb-hatch" [attr.fill]="'url(#' + zoneHatchId + ')'" /> }
                  </g>
                }
                <polygon points="206,24 392,24 392,320 206,320" class="zone z1" />
                <text x="299" y="12" class="zone-title" text-anchor="middle">INTERNET EDGE <tspan class="zs z1">{{ zoneCoverage('if') }}%</tspan></text>
                <polygon points="442,24 628,24 628,320 442,320" class="zone z2" />
                <text x="535" y="12" class="zone-title" text-anchor="middle">LATERAL SPREAD <tspan class="zs z2">{{ zoneCoverage('ls') }}%</tspan></text>
                <polygon points="678,24 864,24 864,320 678,320" class="zone z3" />
                <text x="771" y="12" class="zone-title" text-anchor="middle">IMPACT ZONE <tspan class="zs z3">{{ zoneCoverage('iz') }}%</tspan></text>
                }

                @for (st of steps; track st.id) {
                  <g class="step" [class.on]="isStepActive(st.id)" tabindex="0" role="button" [attr.aria-label]="st.label + ': ' + scoreFor(st) + '% coverage'"
                     (click)="selectStep(st.id)" (keydown.enter)="selectStep(st.id)"
                     (pointermove)="showTip($event, st.label, scoreFor(st) + '% coverage · risk ' + st.risk + '% — ' + st.summary)">
                    <circle [attr.cx]="st.x" [attr.cy]="st.y" r="14" class="hit" />
                    <circle [attr.cx]="st.x" [attr.cy]="st.y" r="8" class="dot" [style.fill]="scoreColor(scoreFor(st))" />
                    <text [attr.x]="st.x + 20" [attr.y]="st.y + 4" class="st-txt">{{ st.label }}</text>
                  </g>
                }

                <g [attr.transform]="part === 'path' ? 'translate(936 180)' : 'translate(930 150)'" class="jewel-g">
                  <circle r="46" class="jewel-glow" />
                  <polygon points="0,-28 22,-8 10,22 0,34 -10,22 -22,-8" class="jewel" />
                  <line x1="-22" y1="-8" x2="22" y2="-8" class="jl" />
                  <line x1="0" y1="-28" x2="0" y2="34" class="jl" />
                  <line x1="-22" y1="-8" x2="0" y2="34" class="jl" />
                  <line x1="22" y1="-8" x2="0" y2="34" class="jl" />
                </g>
              </svg>
            </div>
          </section>
        </div>
      </div>

      @if (tip(); as t) {
        <div class="cq-tooltip tip" [style.left.px]="t.x" [style.top.px]="t.y"><strong>{{ t.title }}</strong>{{ t.text }}</div>
      }
      @if (voiceCategory(); as cat) {
        <cq-a-voice-panel [category]="cat" mode="ciso" [showAge]="true" [resolve]="resolveVoice" (closed)="voiceCategory.set(null)" />
      }
    </div>
  `,
  styles: [`
    :host { display: block; position: relative; min-width: 0; padding-bottom: var(--cq-s4); box-sizing: border-box; }
    .w { display: flex; flex-direction: column; gap: var(--cq-s4); min-width: 0; }
    .exp-meters { display: flex; flex-direction: column; gap: var(--cq-s2); margin-bottom: var(--cq-s2); }
    .em-row { display: grid; grid-template-columns: minmax(72px, 88px) minmax(0, 1fr); gap: var(--cq-s2); align-items: center; }
    .cov-pair { display: flex; flex-direction: column; gap: 6px; }
    .toolbar { display: flex; align-items: center; gap: var(--cq-s3); flex-wrap: wrap; }
    .sp { flex: 1; }

    .galaxy { display: grid; grid-template-columns: 1fr; gap: var(--cq-s3); min-width: 0; }
    @container w2 (min-width: 1040px) { .galaxy { grid-template-columns: minmax(320px, 0.85fr) minmax(0, 1.6fr); } }
    .right { display: flex; flex-direction: column; gap: var(--cq-s3); min-width: 0; }
    .box { padding: var(--cq-s4); border-radius: var(--cq-r-inner); background: var(--cq-surface-2); border: 1px solid var(--cq-border); min-width: 0; animation: cq-rise 600ms var(--cq-ease) both; }
    .right .box:nth-child(1) { animation-delay: 80ms; }
    .right .box:nth-child(2) { animation-delay: 160ms; }
    .bh { display: flex; align-items: baseline; gap: 10px; flex-wrap: wrap; margin-bottom: var(--cq-s2); }
    .hint { font: var(--cq-text-small); color: var(--cq-text-3); }

    /* sunburst */
    .sun-box { display: flex; flex-direction: column; }
    .sun { width: 100%; max-width: 440px; margin: 0 auto; height: auto; overflow: visible; }
    .halo { fill: var(--cq-surface-2); stroke: var(--cq-border); }
    .sun-in { transform-origin: 180px 180px; animation: sun-in 900ms var(--cq-ease) both; }
    @keyframes sun-in { from { opacity: 0; transform: rotate(-60deg) scale(.7); } }
    .sg { cursor: pointer; outline: none; transition: transform var(--cq-d-base) var(--cq-ease); }
    .seg { stroke: var(--cq-surface-solid); stroke-width: 1.4; transition: opacity var(--cq-d-base) var(--cq-ease), filter var(--cq-d-fast) var(--cq-ease); }
    .seg.outer { stroke-width: 1.2; }
    .sg:hover .seg, .sg:focus-visible .seg { filter: brightness(1.12); }
    .sg:focus-visible .seg, .seg.on { stroke: var(--cq-text); stroke-width: 2; }
    .seg.on { filter: drop-shadow(0 0 10px color-mix(in srgb, var(--cq-text) 25%, transparent)); }
    .seg.off { opacity: .5; }
    .sl { fill: var(--cq-text-inverse); font-family: var(--cq-font-sans); font-weight: 800; pointer-events: none; }
    .core { cursor: pointer; outline: none; }
    .core-node { fill: var(--cq-surface-solid); stroke: var(--cq-accent); stroke-width: 2.4; }
    .core:focus-visible .core-node { stroke-width: 3.5; }
    .core-ring { fill: none; stroke: var(--cq-accent); stroke-opacity: .2; stroke-width: .7; }
    .core-cov { font: 700 8px var(--cq-font-mono); fill: var(--cq-text-2); }
    .core-name { font: 800 11px var(--cq-font-sans); fill: var(--cq-text); }
    .core-div { stroke: var(--cq-border-strong); stroke-width: .8; }
    .core-risk { font: 800 10px var(--cq-font-sans); fill: var(--cq-critical); }
    .legend { display: flex; flex-wrap: wrap; justify-content: center; gap: 6px 14px; margin-top: var(--cq-s2); font: var(--cq-text-data); color: var(--cq-text-2); }
    .legend span { display: inline-flex; align-items: center; gap: 6px; }
    .legend i { width: 10px; height: 10px; border-radius: 3px; display: inline-block; }

    /* contribution */
    .cl { display: grid; grid-template-columns: 1fr; gap: var(--cq-s4); align-items: center; }
    @container w2 (min-width: 680px) { .cl { grid-template-columns: minmax(240px, 1fr) minmax(0, 1fr); } }
    .pie { width: 100%; max-width: 360px; margin: 0 auto; height: auto; overflow: visible; }
    .pie-in { transform-origin: 210px 210px; animation: sun-in 900ms var(--cq-ease) both; animation-delay: 120ms; }
    .pg { cursor: pointer; outline: none; transition: transform var(--cq-d-base) var(--cq-ease); }
    .slice { stroke: none; transition: opacity var(--cq-d-base) var(--cq-ease), filter var(--cq-d-fast) var(--cq-ease); }
    .pg:hover .slice, .pg:focus-visible .slice { filter: brightness(1.12) saturate(1.1); }
    .pg:focus-visible .slice, .slice.on { stroke: var(--cq-text); stroke-width: 2.5; }
    .slice.off { opacity: .55; }
    .ico { pointer-events: none; filter: brightness(0) opacity(.72); }
    :host-context([data-theme="light"]) .ico { filter: none; }
    .leader { fill: none; stroke: var(--cq-border-strong); stroke-width: 1; vector-effect: non-scaling-stroke; }
    .co-lbl { fill: var(--cq-text); font: 600 9px/1.2 var(--cq-font-sans); pointer-events: none; }
    .co-sub { fill: var(--cq-text-2); font: 500 8px/1 var(--cq-font-mono); pointer-events: none; }
    .pie-keys { display: flex; flex-wrap: wrap; gap: 6px; margin-top: 8px; }
    .pie-keys .key { display: inline-flex; align-items: center; gap: 6px; border: 1px solid var(--cq-border); border-radius: var(--cq-r-pill); padding: 4px 10px; background: var(--cq-surface-2); color: var(--cq-text-2); font: var(--cq-text-small); cursor: pointer; }
    .pie-keys .key i { width: 8px; height: 8px; border-radius: 50%; flex: none; }
    .pie-keys .key b { font: var(--cq-text-data); color: var(--cq-text); }
    @container w2 (max-width: 360px) {
      .leader, .co-lbl, .co-sub { display: none; }
    }
    .pie-core { stroke: var(--cq-border-strong); stroke-width: 1.5; }
    .pie-core-lbl { font: var(--cq-text-label); letter-spacing: .1em; fill: var(--cq-text-3); }
    .pie-core-val { font: 700 13px var(--cq-font-sans); fill: var(--cq-text); }
    .bat-card { --c: var(--cq-good); display: flex; flex-direction: column; gap: var(--cq-s2); padding: var(--cq-s4); border-radius: var(--cq-r-inner); background: var(--cq-surface-2); border: 1px solid var(--cq-border); border-top: 3px solid var(--c); animation: cq-rise 450ms var(--cq-ease) both; min-width: 0; }
    .bat-card h5 { margin: 0 0 6px; font: var(--cq-text-h1); font-size: 19px; color: var(--cq-text); }
    .voice { --bs-button-radius-soft: var(--cq-r-pill); align-self: flex-start; margin-top: 8px; min-height: 32px; height: auto; padding-block: 6px; text-align: left; color: var(--cq-accent); }

    /* attack path */
    .flow-scroll { overflow-x: auto; margin: 0 calc(var(--cq-s2) * -1); padding: 0 var(--cq-s2) var(--cq-s3); }
    .path { display: block; width: 100%; min-width: 620px; height: auto; overflow: visible; }
    .path text { font-family: var(--cq-font-sans); }
    .adv { fill: var(--cq-critical); filter: drop-shadow(0 0 10px color-mix(in srgb, var(--cq-critical) 50%, transparent)); }
    .adv-eye { fill: var(--cq-surface-solid); }
    .adv-mouth { fill: none; stroke: var(--cq-surface-solid); stroke-width: 3; }
    .adv-lbl { fill: var(--cq-critical); font-size: 13px; font-weight: 800; letter-spacing: .08em; }
    .curve { fill: none; stroke-width: 4; stroke-linecap: round; stroke-dasharray: 1; stroke-dashoffset: 1; animation: draw 700ms var(--cq-ease) forwards; filter: drop-shadow(0 0 6px color-mix(in srgb, var(--cq-critical) 35%, transparent)); }
    @keyframes draw { to { stroke-dashoffset: 0; } }
    .zone { fill: var(--cq-surface-2); stroke-width: 3; pointer-events: none; }
    .zone.z1 { stroke: var(--cq-accent-2); }
    .zone.z2 { stroke: var(--cq-accent); }
    .zone.z3 { stroke: var(--cq-accent-3); }
    .zone-title { fill: var(--cq-text-2); font-size: 13px; font-weight: 800; letter-spacing: .1em; }
    .zs { font-weight: 900; letter-spacing: 0; }
    .zs.z1 { fill: var(--cq-accent-2); } .zs.z2 { fill: var(--cq-accent); } .zs.z3 { fill: var(--cq-accent-3); }
    .zb-hatch-line { stroke: var(--cq-text-3); stroke-width: 1; opacity: .38; }
    .zb-bg { fill: var(--cq-surface-3); stroke: var(--cq-border); stroke-width: .6; }
    .zb-solid { opacity: .92; }
    .zb-lbl { fill: var(--cq-text-inverse); font: 700 8px var(--cq-font-mono); pointer-events: none; }
    :host-context([data-theme="light"]) .zb-lbl { fill: var(--cq-text); }
    .step { cursor: pointer; outline: none; }
    .hit { fill: transparent; }
    .dot { opacity: .34; stroke: var(--cq-border-strong); stroke-width: 2; transition: opacity var(--cq-d-base) var(--cq-ease), r var(--cq-d-base) var(--cq-ease-spring); }
    .step.on .dot { opacity: 1; filter: drop-shadow(0 0 8px color-mix(in srgb, var(--cq-text) 30%, transparent)); }
    .step:hover .dot, .step:focus-visible .dot { opacity: 1; r: 10; }
    .step:focus-visible .st-txt { text-decoration: underline; }
    .st-txt { fill: var(--cq-text-3); font-size: 12px; font-weight: 700; transition: fill var(--cq-d-fast) var(--cq-ease); }
    .step.on .st-txt { fill: var(--cq-text); }
    .jewel-glow { fill: color-mix(in srgb, var(--cq-accent-3) 18%, transparent); }
    .jewel { fill: none; stroke: var(--cq-accent-3); stroke-width: 3; }
    .jl { stroke: color-mix(in srgb, var(--cq-accent-3) 55%, var(--cq-text)); stroke-width: 2; }
    .tip { position: absolute; white-space: normal; max-width: 280px; }

    /* ---- "Adversary" widget: attack path only, intercept layers as 3D boxes ---- */
    .galaxy.solo { grid-template-columns: 1fr; }
    .box.flow.solo { padding: 0; background: transparent; border: 0; }
    .b3 { --zc: var(--cq-accent-2); filter: drop-shadow(0 12px 14px color-mix(in srgb, var(--cq-bg) 75%, transparent)); }
    .b3.z2 { --zc: var(--cq-accent); }
    .b3.z3 { --zc: var(--cq-accent-3); }
    .b3 polygon, .b3 rect, .b3 line { pointer-events: none; transition: fill var(--cq-d-base) var(--cq-ease), stroke var(--cq-d-base) var(--cq-ease); }
    .b3-front { fill: color-mix(in srgb, var(--zc) 8%, var(--cq-surface-solid)); stroke: var(--zc); stroke-width: 2; stroke-linejoin: round; }
    .b3-top { fill: color-mix(in srgb, var(--zc) 34%, var(--cq-surface-solid)); stroke: var(--zc); stroke-width: 1.2; stroke-linejoin: round; }
    .b3-side { fill: color-mix(in srgb, var(--zc) 18%, var(--cq-bg)); stroke: color-mix(in srgb, var(--zc) 70%, transparent); stroke-width: 1.2; stroke-linejoin: round; }
    .b3-shade { stroke: none; }
    .b3-floor { fill: color-mix(in srgb, var(--zc) 10%, transparent); stroke: none; }
    .b3-bevel { fill: none; stroke: color-mix(in srgb, var(--zc) 22%, transparent); stroke-width: 1; stroke-dasharray: 2 4; }
    .b3-rim { stroke: color-mix(in srgb, var(--zc) 60%, var(--cq-text)); stroke-width: 1.5; opacity: .7; }
    .b3.on .b3-top { fill: color-mix(in srgb, var(--zc) 55%, var(--cq-surface-solid)); }
    .b3.on .b3-front { fill: color-mix(in srgb, var(--zc) 14%, var(--cq-surface-solid)); }
    .fa { stroke: var(--cq-text-3); stroke-width: 2.4; stroke-linecap: round; stroke-dasharray: 6 6; animation: fa-flow 1.2s linear infinite; }
    .fa-head { fill: var(--cq-text-3); }
    @keyframes fa-flow { to { stroke-dashoffset: -12; } }
    @media (prefers-reduced-motion: reduce) { .fa, .curve, .box { animation: none; } .curve { stroke-dashoffset: 0; } .b3 polygon, .b3 rect, .b3 line { transition: none; } }
  `],
})
export class AThreatExposureComponent implements OnDestroy {
  /** Dashboard widget split: 'path' = adversary → three intercept layers → crown jewels (CyQ-ThreatX-4-AD). */
  @Input() part: 'all' | 'path' = 'all';
  private readonly links = inject(ThreatExposureLinks);
  private readonly host = inject(ElementRef<HTMLElement>);
  protected readonly boxes = BOXES;
  protected readonly flowArrows = FLOW_ARROWS;
  protected readonly boxDx = BOX_DX;
  /** Per-instance gradient id (several widgets can share a page). */
  protected readonly shadeId = 'cqAdvShade' + Math.random().toString(36).slice(2, 8);
  protected readonly zoneHatchId = 'cqZoneHatch' + Math.random().toString(36).slice(2, 8);
  protected readonly boxY0 = BOX_Y0;
  protected readonly boxY1 = BOX_Y1;
  private readonly payload = endpoint<any>('threat-exposure');

  /* data (legacy loadLiveData applied the same payload) */
  private readonly killChainSegments: KillChainSegment[] = this.payload?.kill_chain_segments ?? [];
  private readonly tacticSegments: TacticSegment[] = this.payload?.tactic_segments ?? [];
  protected readonly zones: ExposureZone[] = this.payload?.zones ?? [];
  protected readonly steps: PathStep[] = this.payload?.steps ?? [];
  private readonly kcCounts: Record<string, Record<string, number>> = this.payload?.kill_chain_tech_counts ?? {};
  private readonly tacCounts: Record<string, Record<string, number>> = this.payload?.tactic_tech_counts ?? {};
  private readonly estateCounts: Record<string, number> = this.payload?.estate_tech_counts ?? {};
  protected readonly baseCoverage: number = this.payload?.overall?.coverage ?? 58;
  private readonly activeLens: LensMode = 'all';

  /* state */
  /** Shared with the other Threat Exposure widgets (phase / tactic from the exposure map, technology from the contribution). */
  protected readonly selKc = this.links.kc;
  protected readonly selTac = this.links.tac;
  protected readonly selTech = this.links.tech;
  protected readonly selZone = signal('ls');
  protected readonly selStep = signal('command-control');
  private readonly overallCoverage = signal(this.baseCoverage);
  protected readonly kc = signal<Seg[]>([]);
  protected readonly tac = signal<Seg[]>([]);
  protected readonly slices = signal<Slice[]>([]);
  protected readonly tip = signal<Tip | null>(null);
  protected readonly voiceCategory = signal<string | null>(null);
  private cancelSun: () => void = () => undefined;
  private cancelPie: () => void = () => undefined;

  constructor() {
    const k = this.buildKc();
    this.kc.set(k);
    this.tac.set(this.buildTac(k));
    this.slices.set(this.targetSlices());
    // Re-flow the sunburst / pie when the selection changes here or in a linked widget.
    let first = true;
    effect(() => {
      const kc = this.selKc(); this.selTac(); this.selTech();
      if (first) { first = false; return; }
      untracked(() => {
        if (!kc) this.overallCoverage.set(this.baseCoverage);
        this.animateSun(); this.animatePie();
      });
    });
  }
  ngOnDestroy(): void { this.cancelSun(); this.cancelPie(); }

  /* ---- derived ---- */
  protected readonly selectedCoverage = computed(() => {
    const t = this.selTac(), k = this.selKc();
    if (t) { const tac = this.tacticSegments.find(x => x.id === t); if (tac) return Math.max(0, Math.min(100, Math.round(tac.coverage))); }
    if (k) { const kc = this.killChainSegments.find(x => x.id === k); if (kc) return Math.max(0, Math.min(100, Math.round(kc.coverage))); }
    return this.overallCoverage();
  });
  protected readonly selectedRisk = computed(() => Math.max(0, 100 - this.selectedCoverage()));
  private readonly sectorLabel = computed(() => {
    const t = this.selTac(), k = this.selKc();
    if (t) { const tac = this.tacticSegments.find(x => x.id === t); if (tac) return tac.fullLabel || tac.label; }
    if (k) { const kc = this.killChainSegments.find(x => x.id === k); if (kc) return kc.label; }
    return 'All';
  });
  protected readonly coreLines = computed(() => this.wrap(this.sectorLabel(), 11));
  protected readonly pieCoreLines = computed(() => {
    const t = this.selTech(), k = this.selKc();
    const raw = t ? this.nice(t) : k ? (this.killChainSegments.find(s => s.id === k)?.label ?? 'Select an inner-ring sector') : 'All';
    return this.wrap(raw, 12);
  });
  protected readonly activeZoneId = computed(() => this.activeZone()?.id);
  protected readonly traceHint = computed(() => {
    const n = this.curves().length;
    return n ? `Tracing ${this.sectorLabel()}: ${n} tactic${n === 1 ? '' : 's'} on the path · click a step to highlight its layer`
      : 'Pick a phase or tactic on the exposure map to trace it · click a step to highlight its layer';
  });
  protected boxFront(b: { x0: number; x1: number }): string { return `${b.x0},${BOX_Y0} ${b.x1},${BOX_Y0} ${b.x1},${BOX_Y1} ${b.x0},${BOX_Y1}`; }
  protected boxTop(b: { x0: number; x1: number }): string {
    return `${b.x0},${BOX_Y0} ${b.x0 + BOX_DX},${BOX_Y0 - BOX_DY} ${b.x1 + BOX_DX},${BOX_Y0 - BOX_DY} ${b.x1},${BOX_Y0}`;
  }
  /** Soft footprint under the box, receding the same way as the extrusion. */
  protected boxFloor(b: { x0: number; x1: number }): string {
    return `${b.x0 + 6},${BOX_Y1} ${b.x1 + BOX_DX},${BOX_Y1 - BOX_DY} ${b.x1 + BOX_DX + 10},${BOX_Y1 - BOX_DY + 10} ${b.x0 + 16},${BOX_Y1 + 10}`;
  }
  protected boxSide(b: { x0: number; x1: number }): string {
    return `${b.x1},${BOX_Y0} ${b.x1 + BOX_DX},${BOX_Y0 - BOX_DY} ${b.x1 + BOX_DX},${BOX_Y1 - BOX_DY} ${b.x1},${BOX_Y1}`;
  }
  private readonly activeZone = computed(() => this.zones.find(z => z.id === this.selZone()) ?? this.zones[0]);
  protected readonly curves = computed(() => {
    const t = this.selTac(), k = this.selKc();
    const tactics = t ? this.tacticSegments.filter(s => s.id === t) : k ? this.tacticSegments.filter(s => s.parentId === k) : [];
    return tactics.map(tc => {
      const c = CONNECTORS.find(x => x.tacticId === tc.id);
      return c ? { id: tc.id, path: this.curvePath(c), color: this.fill(tc.coverage, tc.applicable) } : null;
    }).filter((x): x is { id: string; path: string; color: string } => x !== null);
  });
  private readonly geoMean = computed(() => {
    const cov = this.killChainSegments.map(s => s.coverage).filter(v => v > 0);
    if (!cov.length) return { coverage: 86, effective: 65 };
    const g = Math.round(Math.pow(cov.reduce((p, c) => p * c, 1), 1 / cov.length));
    return { coverage: g, effective: Math.max(50, Math.round(g * 0.76)) };
  });
  protected readonly legendRows = computed<Contribution[]>(() => {
    const tech = this.selTech(), t = this.selTac(), k = this.selKc();
    if (tech) {
      const m = this.techScopeMetrics(tech);
      return [{ technology: this.nice(tech), value: m.coverage, effective: m.effective, color: this.slices().find(s => s.id === tech)?.color || this.techColor(tech) }];
    }
    if (t) {
      const tac = this.tacticSegments.find(x => x.id === t);
      const m = this.scopeMetrics(t);
      return [{ technology: tac?.fullLabel || tac?.label || 'Tactic', value: m.coverage, effective: m.effective, color: this.fill(this.selectedCoverage(), true) }];
    }
    if (k) {
      const kc = this.killChainSegments.find(x => x.id === k);
      const m = this.scopeMetrics(k);
      return [{ technology: kc?.label || 'Kill Chain', value: m.coverage, effective: m.effective, color: this.fill(this.selectedCoverage(), true) }];
    }
    const g = this.geoMean();
    return [{ technology: 'All', value: g.coverage, effective: g.effective, color: 'var(--cq-good)' }];
  });
  protected readonly exposureMeters = computed(() => {
    const row = this.legendRows()[0];
    const coverage = row?.value ?? this.selectedCoverage();
    const effective = row?.effective ?? Math.max(0, Math.min(100, Math.round(coverage * 0.76)));
    const tone = row?.color ?? 'var(--cq-good)';
    return { coverage, effective, tone };
  });

  /* ---- interactions (legacy) ---- */
  protected onScope(_scope: ScopeChange): void {
    // Legacy re-requested /threat-exposure?domain=&tech=; the mock returns the same payload, so the
    // view is re-applied unchanged (selection is kept, as in the legacy loadLiveData()).
    this.animateSun();
    this.animatePie();
  }
  protected selectKillChain(id: string): void {
    if (this.selKc() === id) { this.clearRing(); return; }
    this.selKc.set(id); this.selTac.set(null); this.selTech.set(null);
    this.setCore(this.killChainSegments.find(s => s.id === id)?.coverage);
  }
  protected selectTactic(id: string): void {
    if (this.selTac() === id) { this.clearRing(); return; }
    this.selTac.set(id);
    this.selKc.set(this.tac().find(s => s.id === id)?.parentId ?? null);
    this.selTech.set(null);
    this.setCore(this.tacticSegments.find(s => s.id === id)?.coverage);
  }
  protected clearRing(): void {
    this.selKc.set(null); this.selTac.set(null); this.selTech.set(null);
    this.overallCoverage.set(this.baseCoverage);
  }
  protected selectTechnology(id: string): void { this.selTech.set(this.selTech() === id ? null : id); }
  protected selectStep(id: string): void {
    this.selStep.set(id);
    const st = this.steps.find(s => s.id === id) ?? this.steps[0];
    const z = st?.linkedZones.find(zid => this.zones.some(zz => zz.id === zid));
    if (z) this.selZone.set(z);
  }
  protected isStepActive(id: string): boolean { return this.selStep() === id || !!this.activeZone()?.linkedSteps.includes(id); }
  private setCore(c: number | undefined): void {
    this.overallCoverage.set(Number.isFinite(c) ? Math.max(0, Math.min(100, Math.round(c ?? 0))) : 0);
  }

  /* ---- colours (legacy thresholds, tokenised) ---- */
  protected fill(coverage: number, applicable: boolean): string {
    if (!applicable) return 'var(--cq-surface-3)';
    if (coverage >= 70) return 'var(--cq-good)';
    if (coverage >= 50) return 'color-mix(in oklch, var(--cq-good) 72%, var(--cq-medium))';
    if (coverage > 0) return 'var(--cq-high)';
    return 'var(--cq-medium)';
  }
  protected scoreColor(score: number): string {
    return score >= 70 ? 'var(--cq-good)' : score >= 35 ? 'var(--cq-text-3)' : 'var(--cq-critical)';
  }
  protected scoreFor(item: ExposureZone | PathStep): number { return item.coverage[this.activeLens]; }
  protected zoneCoverage(id: 'if' | 'ls' | 'iz'): number { return this.zones.find(z => z.id === id)?.coverage.all ?? 0; }
  protected get flatZoneBars() {
    const specs: Array<{ id: 'if' | 'ls' | 'iz'; x: number; w: number; color: string }> = [
      { id: 'if', x: 214, w: 170, color: 'var(--cq-accent-2)' },
      { id: 'ls', x: 450, w: 170, color: 'var(--cq-accent)' },
      { id: 'iz', x: 686, w: 170, color: 'var(--cq-accent-3)' },
    ];
    return specs.map(z => this.zoneBarGeom(z.id, z.x, z.w, z.color, 18, 328));
  }
  protected zoneBarBox(b: (typeof BOXES)[number]) {
    const w = b.x1 - b.x0 - 20;
    const x = b.x0 + 10;
    const color = b.cls === 'z2' ? 'var(--cq-accent)' : b.cls === 'z3' ? 'var(--cq-accent-3)' : 'var(--cq-accent-2)';
    return this.zoneBarGeom(b.id as 'if' | 'ls' | 'iz', x, w, color, BOX_Y0 - 12, BOX_Y1 - 8);
  }
  private zoneBarGeom(id: 'if' | 'ls' | 'iz', x: number, w: number, color: string, yTop: number, yBot: number) {
    const pct = this.zoneCoverage(id);
    const solid = Math.max(0, Math.min(w, (w * pct) / 100));
    const rest = Math.max(0, w - solid);
    const lblX = solid >= 22 ? x + solid * 0.5 : x + w * 0.5;
    return { id, x, w, color, pct, solid, rest, lblX, yTop, yBot };
  }
  protected nice(id: string): string { return NICE[id] || id; }
  protected icon(tech: string): string { return getTechIconDataUri(tech); }
  private techColor(t: string): string { const i = TECH_NAMES.indexOf(t); return i !== -1 ? TECH_PALETTE[i % TECH_PALETTE.length] : 'var(--cq-good)'; }
  protected dimSeg(s: Seg, outer = false): boolean {
    if (outer) return !!this.selTac() ? this.selTac() !== s.id : !!this.selKc() && s.parentId !== this.selKc();
    return !!this.selKc() && this.selKc() !== s.id;
  }

  /* ---- battery metrics (legacy) ---- */
  private techScopeMetrics(tech: string): { coverage: number; effective: number } {
    const scope = this.selTac() || this.selKc();
    if (scope && SCOPE_TECH[scope]?.[tech]) return SCOPE_TECH[scope][tech];
    return TECH_RANDOM[tech] ?? { coverage: 82, effective: 65 };
  }
  private scopeMetrics(id: string): { coverage: number; effective: number } {
    if (KC_BATTERY[id]) return KC_BATTERY[id];
    if (TACTIC_BATTERY[id]) return TACTIC_BATTERY[id];
    const cov = this.selectedCoverage();
    return { coverage: Math.min(95, Math.max(65, cov + 12)), effective: Math.max(35, Math.min(cov, Math.round(cov * 0.88))) };
  }
  protected riskMetrics(row: Contribution): Metrics {
    const raw = (row?.technology || '').replace(/[\s&-]+/g, '').toLowerCase();
    for (const [k, m] of Object.entries(TECH_POSTURE)) if (k.replace(/[\s&-]+/g, '').toLowerCase() === raw) return m;
    const rem = Math.max(20, Math.min(85, Math.round(row?.effective || (row?.value ? row.value * 0.75 : 58))));
    const part = Math.max(10, Math.min(30, Math.round((100 - rem) * 0.38)));
    return { riskRemoved: rem, partialMitigated: part, unmitigated: Math.max(5, 100 - rem - part) };
  }

  /* ---- CISO voice (legacy getCisoModalControls) ---- */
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
    if (q) return list.filter(i => i.controlId.toLowerCase().includes(q) || (i.cisoVoice || i.sentence).toLowerCase().includes(q) || i.tech.toLowerCase().includes(q));
    return list;
  };

  /* ---- sunburst geometry (legacy) ---- */
  private buildKc(): Seg[] {
    const n = this.killChainSegments.length;
    const sel = this.selKc();
    const base = (s: KillChainSegment, a0: number, a1: number): Seg => ({ id: s.id, label: s.label, fullLabel: s.label, coverage: s.coverage, applicable: s.applicable, startAngle: a0, endAngle: a1, cx: SUN_CX });
    if (!sel || !this.killChainSegments.some(s => s.id === sel)) {
      const d = 360 / n;
      return this.killChainSegments.map((s, i) => base(s, i * d, (i + 1) * d));
    }
    const selAngle = 360 * SEL_SHARE;
    const other = (360 - selAngle) / Math.max(1, n - 1);
    let cursor = 0;
    return this.killChainSegments.map(s => { const span = s.id === sel ? selAngle : other; const seg = base(s, cursor, cursor + span); cursor += span; return seg; });
  }
  private buildTac(kc: Seg[]): Seg[] {
    return kc.flatMap(seg => {
      const children = this.tacticSegments.filter(c => c.parentId === seg.id);
      if (!children.length) return [];
      const total = children.reduce((s, c) => s + c.coverage, 0);
      let cursor = seg.startAngle;
      return children.map((c, i) => {
        const span = total > 0 ? ((seg.endAngle - seg.startAngle) * c.coverage) / total : (seg.endAngle - seg.startAngle) / children.length;
        const a0 = cursor; const a1 = i === children.length - 1 ? seg.endAngle : cursor + span; cursor = a1;
        return { id: c.id, label: c.label, fullLabel: c.fullLabel, coverage: c.coverage, applicable: c.applicable, startAngle: a0, endAngle: a1, cx: seg.cx, parentId: seg.id };
      });
    });
  }
  private animateSun(): void {
    const nk = this.buildKc(); const nt = this.buildTac(nk);
    const fk = this.kc(); const ft = this.tac();
    this.cancelSun();
    const lerp = (from: Seg[], to: Seg[], e: number) => to.map(t => {
      const s = from.find(f => f.id === t.id) ?? t;
      return { ...t, startAngle: s.startAngle + (t.startAngle - s.startAngle) * e, endAngle: s.endAngle + (t.endAngle - s.endAngle) * e, cx: s.cx + (t.cx - s.cx) * e };
    });
    this.cancelSun = tween(520, e => { this.kc.set(lerp(fk, nk, e)); this.tac.set(lerp(ft, nt, e)); }, () => { this.kc.set(nk); this.tac.set(nt); });
  }
  private arc(cx: number, r0: number, r1: number, a0: number, a1: number): string {
    const so = polar(cx, SUN_CY, r1, a0), eo = polar(cx, SUN_CY, r1, a1), ei = polar(cx, SUN_CY, r0, a1), si = polar(cx, SUN_CY, r0, a0);
    const large = a1 - a0 > 180 ? 1 : 0;
    return `M ${so.x.toFixed(1)} ${so.y.toFixed(1)} A ${r1} ${r1} 0 ${large} 1 ${eo.x.toFixed(1)} ${eo.y.toFixed(1)} L ${ei.x.toFixed(1)} ${ei.y.toFixed(1)} A ${r0} ${r0} 0 ${large} 0 ${si.x.toFixed(1)} ${si.y.toFixed(1)} Z`;
  }
  protected kcPath(s: Seg): string { return this.arc(s.cx, R_IN, R_MID, s.startAngle, s.endAngle); }
  protected tacPath(s: Seg): string { return this.arc(s.cx, R_MID, R_OUT, s.startAngle, s.endAngle); }
  protected lx(s: Seg, r: number): number { return polar(s.cx, SUN_CY, r, (s.startAngle + s.endAngle) / 2).x; }
  protected ly(s: Seg, r: number): number { return polar(s.cx, SUN_CY, r, (s.startAngle + s.endAngle) / 2).y; }
  protected labelRot(s: Seg): number {
    const mid = (s.startAngle + s.endAngle) / 2;
    if (s.endAngle - s.startAngle >= 28) return mid > 90 && mid < 270 ? mid - 180 : mid;
    let r = mid - 90; if (mid > 180) r += 180; return r;
  }
  protected segTransform(s: Seg, outer = false): string | null {
    const active = outer ? this.selTac() === s.id : this.selKc() === s.id;
    if (!active) return null;
    const rad = (((s.startAngle + s.endAngle) / 2 - 90) * Math.PI) / 180;
    const d = outer ? 6 : 4;
    return `translate(${(Math.cos(rad) * d).toFixed(1)} ${(Math.sin(rad) * d).toFixed(1)})`;
  }
  private radial(s: Seg): boolean { return s.endAngle - s.startAngle < 28; }
  protected labelLines(s: Seg, outer = false): string[] {
    const label = s.label.trim();
    if (!label) return [''];
    const radial = this.radial(s);
    return this.wrapSeg(label, this.charsPerLine(s, outer, radial), radial ? (outer ? 4 : 3) : (outer ? 3 : 2));
  }
  protected showLabel(s: Seg, outer = false): boolean {
    const lines = this.labelLines(s, outer).filter(l => l.trim().length > 0);
    if (!lines.length) return false;
    if (!outer) return true;
    const span = s.endAngle - s.startAngle;
    const approx = this.charsPerLine(s, true, this.radial(s));
    const longest = Math.max(...lines.map(l => l.replace(/-/g, '').length));
    if (span < 12 || approx < 4 || lines.length > 3) return false;
    return longest <= approx + 1;
  }
  protected labelFont(s: Seg, outer = false): number {
    const longest = Math.max(...this.labelLines(s, outer).map(l => l.length));
    const span = s.endAngle - s.startAngle;
    if (outer) {
      if (span <= 18) return longest <= 7 ? 6 : longest <= 10 ? 5.4 : 4.8;
      return longest <= 8 ? 8.8 : longest <= 11 ? 7.2 : longest <= 14 ? 6.1 : 5.2;
    }
    if (span <= 24) return longest <= 7 ? 7 : longest <= 10 ? 6.1 : 5.2;
    return longest <= 8 ? 8.8 : longest <= 10 ? 7.4 : longest <= 13 ? 6.2 : 5.3;
  }
  protected lineY(s: Seg, i: number, outer = false): number {
    const base = this.ly(s, outer ? 111 : 74);
    const lines = this.labelLines(s, outer);
    if (lines.length === 1) return base;
    const gap = this.labelFont(s, outer) * 0.9;
    return base - (gap * (lines.length - 1)) / 2 + i * gap;
  }
  private charsPerLine(s: Seg, outer: boolean, radial: boolean): number {
    const span = ((s.endAngle - s.startAngle) * Math.PI) / 180;
    const r = outer ? 111 : 74;
    const thick = outer ? R_OUT - R_MID : R_MID - R_IN;
    const usable = radial ? thick - 8 : r * span - 10;
    return Math.max(3, Math.floor(usable / (radial ? 5.6 : 4.9)));
  }
  private wrapSeg(label: string, max: number, maxLines: number): string[] {
    if (label.length <= max) return [label];
    const lines: string[] = [];
    let cur = '';
    for (const w of label.split(/\s+/).filter(Boolean)) {
      if (w.length > max) { if (cur) { lines.push(cur); cur = ''; } lines.push(...this.breakWord(w, max)); continue; }
      const cand = cur ? `${cur} ${w}` : w;
      if (cand.length <= max) cur = cand; else { if (cur) lines.push(cur); cur = w; }
    }
    if (cur) lines.push(cur);
    if (lines.length <= maxLines) return lines;
    const collapsed = lines.slice(0, maxLines - 1);
    const rest = lines.slice(maxLines - 1).join(' ');
    if (rest.length <= max) return [...collapsed, rest];
    return [...collapsed, ...this.breakWord(rest.replace(/\s+/g, '-'), max)].slice(0, maxLines);
  }
  private breakWord(w: string, max: number): string[] {
    if (w.length <= max) return [w];
    const parts: string[] = []; let rem = w; const size = Math.max(2, max - 1);
    while (rem.length > max) { parts.push(`${rem.slice(0, size)}-`); rem = rem.slice(size); }
    if (rem) parts.push(rem);
    return parts;
  }
  private wrap(text: string, max = 12): string[] {
    const t = (text || '').trim();
    if (!t) return [''];
    if (t.length <= max) return [t];
    const words = t.split(/\s+/);
    if (words.length === 1) return [t];
    const lines: string[] = []; let cur = '';
    for (const w of words) {
      if (!cur) cur = w; else if ((cur + ' ' + w).length <= max) cur += ' ' + w; else { lines.push(cur); cur = w; }
    }
    if (cur) lines.push(cur);
    return lines;
  }
  private curvePath(c: Connector): string {
    const x1 = c.x1 + (c.x2 - c.x1) * 0.35, y1 = c.y1 - 42, x2 = c.x1 + (c.x2 - c.x1) * 0.78, y2 = c.y2 - 28;
    return `M ${c.x1} ${c.y1} C ${x1.toFixed(1)} ${y1.toFixed(1)}, ${x2.toFixed(1)} ${y2.toFixed(1)}, ${c.x2} ${c.y2}`;
  }

  /* ---- pie (legacy computeTargetPieSlices) ---- */
  private targetSlices(): Slice[] {
    const t = this.selTac(), k = this.selKc(), selTech = this.selTech();
    let counts: Record<string, number> = {};
    if (t && this.tacCounts[t]) counts = this.tacCounts[t];
    else if (k && this.kcCounts[k]) counts = this.kcCounts[k];
    if (!Object.values(counts || {}).some(v => Number(v) > 0)) counts = this.estateCounts || {};
    const active = TECH_NAMES.filter(n => (counts[n] ?? 0) > 0);
    const techs = active.length ? active : TECH_NAMES;
    const values = techs.map(n => counts[n] ?? 0);
    const total = values.reduce((s, v) => s + v, 0) || 1;
    const si = selTech ? techs.indexOf(selTech) : -1;
    let cursor = -90;
    const unsel = values.reduce((s, v, i) => (i === si ? s : s + v), 0) || 1;
    return techs.map((tech, i) => {
      const span = si !== -1 ? (i === si ? 216 : (values[i] / unsel) * 144) : (values[i] / total) * 360;
      const a0 = cursor, a1 = cursor + span; cursor = a1;
      const pct = Math.round((values[i] / total) * 100);
      const arcLen = (span * Math.PI / 180) * 85.7;
      const maxIcon = si !== -1 ? (i === si ? 30 : 22) : 24;
      const iconSize = Math.min(maxIcon, Math.max(9, Math.round(arcLen * 0.72)));
      const fontSize = si !== -1 ? (i === si ? 11 : (span < 20 ? 6.5 : 8)) : (span < 20 ? 6.5 : 8.5);
      return this.makeSlice(tech, values[i], pct, this.techColor(tech), a0, a1, iconSize, fontSize, span >= 6 && arcLen >= 10, pct >= 5 && span >= 16);
    });
  }
  private makeSlice(tech: string, value: number, pct: number, color: string, a0: number, a1: number, iconSize: number, fontSize: number, showIcon: boolean, showText: boolean): Slice {
    const mid = (a0 + a1) / 2;
    const p = polar(PIE_CX, PIE_CY, PIE_R * 0.68, mid);
    return { id: tech, technology: tech, value, color, percentage: pct, path: pieSlicePath(PIE_CX, PIE_CY, PIE_R, a0, a1, PIE_RI), labelX: p.x, labelY: p.y, midAngle: mid, startAngle: a0, endAngle: a1, iconSize, fontSize, showIcon, showText };
  }
  private animatePie(): void {
    const target = this.targetSlices();
    const from = this.slices();
    this.cancelPie();
    if (!from.length) { this.slices.set(target); return; }
    this.cancelPie = tween(480, e => {
      this.slices.set(target.map(t => {
        const s = from.find(f => f.id === t.id) ?? t;
        const l = (a: number, b: number) => a + (b - a) * e;
        return this.makeSlice(t.id, t.value, t.percentage, t.color, l(s.startAngle, t.startAngle), l(s.endAngle, t.endAngle), l(s.iconSize, t.iconSize), l(s.fontSize, t.fontSize), t.showIcon, t.showText);
      }));
    }, () => this.slices.set(target));
  }
  protected sliceTransform(s: Slice): string | null {
    if (this.selTech() !== s.id) return null;
    const rad = ((s.midAngle - 90) * Math.PI) / 180;
    return `translate(${(Math.cos(rad) * 10).toFixed(1)} ${(Math.sin(rad) * 10).toFixed(1)})`;
  }
  protected pieCo(s: Slice) {
    return pieCalloutGeom(
      PIE_CX, PIE_CY, PIE_R - 2,
      { startAngle: s.startAngle, endAngle: s.endAngle, label: s.technology, sublabel: `${s.percentage}%` },
      { elbow: 10, labelR: PIE_R + 56, minSpan: 8 },
    );
  }

  protected showTip(e: PointerEvent, title: string, text: string): void {
    const r = (this.host.nativeElement as HTMLElement).getBoundingClientRect();
    this.tip.set({ x: e.clientX - r.left, y: e.clientY - r.top, title, text });
  }
}
