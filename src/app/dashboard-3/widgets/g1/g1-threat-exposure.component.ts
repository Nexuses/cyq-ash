import { ChangeDetectionStrategy, Component, ElementRef, Input, computed, inject, signal } from '@angular/core';
import { ThreatExposureLinks } from '../../../widgets/links/threat-exposure.links';
import { CyqIconComponent } from '../../../ui/cyq-icon.component';
import { CountUpDirective } from '../../../ui/interaction.directives';
import { InsightComponent, VizBarRowComponent, VizMeterComponent, VizSegment, VizTankComponent } from '../../../ui/viz/viz';
import { endpoint } from '../../../dashboard-2/dash2.model';
import { G1ScopeComponent, G1Scope, G1Tip, G1_TIP_CSS, STATE_TONE, covTone, g1Tip } from './g1-shared';

type LensMode = 'prevent' | 'all' | 'detect';
interface Zone { id: string; label: string; coverage: Record<LensMode, number>; risk: number; linkedSteps: string[]; total?: number; yes?: number; no?: number }
interface Step { id: string; label: string; coverage: Record<LensMode, number>; risk: number; summary: string; linkedZones: string[]; x: number; y: number }
interface KcSeg { id: string; label: string; coverage: number; applicable: boolean; total?: number; yes?: number; no?: number }
interface TacSeg { id: string; label: string; parentId: string; fullLabel: string; coverage: number; applicable: boolean; total?: number; yes?: number; no?: number }
interface Metrics { riskRemoved: number; partialMitigated: number; unmitigated: number }
interface Row { technology: string; value: number; effective?: number }

/* ---- Same constants as Dashboard 2 (a-threat-exposure, legacy threat-exposure.component.ts) ---- */
/** Legacy connector end-points (tactic → attack-path step position); used to trace tactics onto the path. */
const CONNECTOR_END: Record<string, [number, number]> = {
  ReconnaissanceTactic: [220, 88], InitialAccess: [220, 176], Execution: [220, 220], DefenseEvasion: [220, 264],
  PrivilegeEscalation: [456, 84], Persistence: [456, 124], CommandAndControlTactic: [456, 164], Discovery: [456, 204],
  LateralMovement: [456, 244], CredentialAccess: [456, 284], Exfiltration: [716, 188], Impact: [716, 268],
};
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
const ZONE_ICON: Record<string, string> = { if: 'globe', ls: 'network', iz: 'database' };

@Component({
  selector: 'cq-g1-threat-exposure',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CyqIconComponent, CountUpDirective, VizTankComponent, VizMeterComponent, VizBarRowComponent, InsightComponent, G1ScopeComponent],
  template: `
    <div class="w" (pointerleave)="tip.set(null)">
      <!-- Coverage vs risk for the current selection -->
      @if (part === 'all' || part === 'map') {
      <section class="top">
        <div class="hero">
          <div class="h-num">
            <span class="big" [cqCountUp]="coverage()" suffix="%"></span>
            <span class="h-cap"><span class="cq-label">Covered</span><strong>{{ sectorLabel() }}</strong></span>
          </div>
          <cq-viz-meter [segments]="covSplit()" unit="%" [height]="10" [legend]="false" />
          <span class="h-sub">
            <span><i class="k cov"></i>{{ coverage() }}% covered</span>
            <span><i class="k risk"></i>{{ risk() }}% residual risk</span>
            @if (!selKc() && !selTac()) { <span class="cq-muted">{{ fmt(overall.closed_gaps) }} of {{ fmt(overall.total_controls) }} controls pass</span> }
          </span>
        </div>
        <div class="tools">
          @if (selKc() || selTac() || selTech()) {
            <button type="button" class="cq-btn cq-anim-host" (click)="clearAll()"><cq-icon name="refresh" [size]="13" />Reset view</button>
          }
          @if (part === 'all') { <cq-g1-scope (scopeChanged)="onScope($event)" /> }
        </div>
      </section>

      <!-- Kill chain (tanks) with ATT&CK tactics beneath -->
      <section class="kc">
        <header class="sh"><span class="cq-label">Kill chain · ATT&amp;CK tactic coverage</span><span class="hint">Click a phase or tactic to trace it on the path</span></header>
        <div class="kc-grid">
          @for (k of kcs; track k.id; let i = $index) {
            <div class="kc-col" [class.on]="selKc() === k.id" [class.off]="!!selKc() && selKc() !== k.id">
              <button type="button" class="tank-btn" [attr.aria-pressed]="selKc() === k.id && !selTac()"
                      [attr.aria-label]="k.label + ': ' + k.coverage + '% covered, ' + (k.no ?? 0) + ' open gaps'"
                      (click)="selectKc(k.id)" (pointermove)="kcTip($event, k)" (focus)="kcTip($event, k)" (blur)="tip.set(null)" (pointerleave)="tip.set(null)">
                <cq-viz-tank [value]="k.coverage" [tone]="tone(k.coverage, k.applicable)" [height]="58" />
                <span class="kc-n">{{ i + 1 }}</span>
                <span class="kc-l">{{ k.label }}</span>
              </button>
              <div class="tacs">
                @for (t of tacticsOf(k.id); track t.id) {
                  <button type="button" class="tac" [class.on]="selTac() === t.id" [attr.aria-pressed]="selTac() === t.id"
                          [attr.aria-label]="t.fullLabel + ': ' + t.coverage + '% covered'"
                          (click)="selectTac(t.id)" (pointermove)="tacTip($event, t)" (focus)="tacTip($event, t)" (blur)="tip.set(null)" (pointerleave)="tip.set(null)">
                    <span class="t-l">{{ t.label }}</span>
                    <span class="t-bar"><i [style.width.%]="t.coverage" [style.background]="tone(t.coverage, t.applicable)"></i></span>
                    <b>{{ t.coverage }}</b>
                  </button>
                }
              </div>
            </div>
          }
        </div>
        <div class="legend">
          <span><i [style.background]="tone(70, true)"></i>≥ 70%</span><span><i [style.background]="tone(60, true)"></i>50–69%</span><span><i [style.background]="tone(40, true)"></i>&lt; 50%</span>
        </div>
      </section>
      }

      @if (part === 'all' || part === 'tech' || part === 'battery') {
      <div class="lower" [class.solo]="part !== 'all'">
        @if (part === 'all') {
        <!-- Adversary → Internet Edge → Lateral Spread → Impact Zone -->
        <section class="path">
          <header class="sh"><span class="cq-label">Attack path · zone coverage</span>
            @if (traced().size) { <span class="hint trace"><i></i>{{ traced().size }} traced step{{ traced().size === 1 ? '' : 's' }}</span> }</header>
          <div class="flow">
            <div class="node adv" title="Adversary"><cq-icon name="bug" [size]="18" /><span>Adversary</span></div>
            @for (z of zones; track z.id; let zi = $index) {
              <span class="arrow" aria-hidden="true"><svg viewBox="0 0 24 12"><path d="M1 6h20M16 1.5 21 6l-5 4.5" /></svg></span>
              <div class="zone" [class.on]="activeZoneId() === z.id" [class.weak]="weakZone()?.id === z.id" [style.--tone]="tone(z.coverage.all, true)">
                <div class="z-head">
                  <span class="z-ico"><cq-icon [name]="zoneIcon(z.id)" [size]="15" /></span>
                  <span class="z-name">{{ z.label }}</span>
                  @if (weakZone()?.id === z.id) { <span class="weak-tag">Weakest</span> }
                </div>
                <div class="z-num"><b>{{ z.coverage.all }}%</b><span>covered · risk {{ z.risk }}%</span></div>
                <span class="z-meter" (pointermove)="zoneTip($event, z)" (pointerleave)="tip.set(null)"><i [style.width.%]="z.coverage.all"></i></span>
                <div class="steps" role="group" [attr.aria-label]="z.label + ' steps'">
                  @for (st of stepsOf(z); track st.id) {
                    <button type="button" class="step" [class.sel]="selStep() === st.id" [class.trace]="traced().has(st.id)"
                            [style.--h.%]="st.coverage.all" [style.--st]="tone(st.coverage.all, true)"
                            [attr.aria-label]="st.label + ': ' + st.coverage.all + '% coverage, risk ' + st.risk + '%'" [attr.aria-pressed]="selStep() === st.id"
                            (click)="selectStep(st.id)" (pointermove)="stepTip($event, st)" (focus)="stepTip($event, st)" (blur)="tip.set(null)" (pointerleave)="tip.set(null)">
                      <i></i>
                    </button>
                  }
                </div>
                @if (stepIn(z); as st) { <span class="z-step"><b>{{ st.label }}</b> {{ st.coverage.all }}% · {{ st.summary }}</span> }
              </div>
            }
            <span class="arrow" aria-hidden="true"><svg viewBox="0 0 24 12"><path d="M1 6h20M16 1.5 21 6l-5 4.5" /></svg></span>
            <div class="node jewel" title="Crown jewels"><cq-icon name="lock" [size]="18" /><span>Crown jewels</span></div>
          </div>
        </section>
        }

        <!-- Technology contribution + risk battery -->
        <section class="tech">
          @if (part !== 'battery') {
          @if (part === 'all') {
          <header class="sh"><span class="cq-label">Technology contribution</span><span class="hint">{{ techScopeLabel() }}</span></header>
          } @else {
          <header class="sh"><span class="hint">Share of {{ techScopeLabel() }} · click a technology to see its score</span></header>
          }
          <div class="rows">
            @for (r of visibleTech(); track r.id) {
              <cq-viz-bar-row [tech]="r.id" [label]="nice(r.id)" [sub]="r.value + ' controls'" [value]="r.pct + '%'" [pct]="r.bar"
                [active]="selTech() === r.id" (pick)="selectTech(r.id)" />
            }
            @if (techs().length > 5) {
              <button type="button" class="more" (click)="showAll.set(!showAll())" [attr.aria-expanded]="showAll()">
                <cq-icon [name]="showAll() ? 'chevron-down' : 'chevron-right'" [size]="13" />{{ showAll() ? 'Show top 5' : 'Show all ' + techs().length + ' technologies' }}
              </button>
            }
          </div>
          }
          @if (part !== 'tech' && batteryRow(); as row) {
            <div class="bat" [class.solo]="part === 'battery'" aria-live="polite">
              @if (part === 'battery') {
                <span class="bat-head"><span class="cq-label">{{ batteryKind() === 'All threats' ? 'All technologies' : batteryKind() }}</span>
                  <strong>{{ row.technology === 'All' ? 'Aggregate across all threats' : row.technology }}</strong></span>
              } @else {
              <span class="cq-label">{{ batteryKind() }} · {{ row.technology }}</span>
              }
              <cq-viz-meter [segments]="battery()" unit="%" [height]="12" />
            </div>
          }
        </section>
      </div>
      }

      @if (part === 'all' && weakZone(); as z) {
        <cq-insight eyebrow="Weakest hop" tone="var(--cq-high)">
          <b>{{ z.label }}</b> is the weakest zone on the attack path at <b>{{ z.coverage.all }}%</b> coverage, {{ zoneSpread() }} points behind {{ strongZone()?.label }} ({{ strongZone()?.coverage?.all }}%).
        </cq-insight>
      }

      @if (tip(); as t) { <div class="g1-tip" [style.left.px]="t.x" [style.top.px]="t.y"><strong>{{ t.title }}</strong>{{ t.text }}</div> }
    </div>
  `,
  styles: [G1_TIP_CSS, `
    :host { display: block; position: relative; min-width: 0; }
    .w { display: flex; flex-direction: column; gap: var(--cq-s5); min-width: 0; }
    .sh { display: flex; align-items: baseline; justify-content: space-between; gap: 6px 12px; flex-wrap: wrap; margin-bottom: 10px; }
    .hint { font: var(--cq-text-data); color: var(--cq-text-3); }
    .hint.trace { display: inline-flex; align-items: center; gap: 6px; color: var(--cq-accent); }
    .hint.trace i { width: 8px; height: 8px; border-radius: 50%; box-shadow: 0 0 0 2px var(--cq-accent); }

    .top { display: flex; align-items: flex-start; gap: var(--cq-s4); flex-wrap: wrap; }
    .hero { flex: 1 1 280px; display: flex; flex-direction: column; gap: 8px; max-width: 420px; }
    .h-num { display: flex; align-items: flex-end; gap: 12px; }
    .big { font: 700 40px/1 var(--cq-font-sans); letter-spacing: -.03em; font-variant-numeric: tabular-nums; color: var(--cq-text); }
    .h-cap { display: flex; flex-direction: column; padding-bottom: 3px; min-width: 0; }
    .h-cap strong { font: 600 14px/1.25 var(--cq-font-sans); color: var(--cq-text); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    .h-sub { display: flex; flex-wrap: wrap; gap: 4px 14px; font: var(--cq-text-small); color: var(--cq-text-2); }
    .h-sub span { display: inline-flex; align-items: center; gap: 6px; }
    .k { width: 9px; height: 9px; border-radius: 3px; }
    .k.cov { background: var(--cq-good); }
    .k.risk { background: repeating-linear-gradient(-55deg, var(--cq-critical) 0 2px, color-mix(in srgb, var(--cq-critical) 25%, transparent) 2px 5px); }
    .tools { margin-left: auto; display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }

    .kc-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(104px, 1fr)); gap: 6px; }
    .kc-col { min-width: 0; overflow: hidden; display: flex; flex-direction: column; gap: 8px; padding: 10px 7px; border-radius: var(--cq-r-inner); background: var(--cq-surface-2); border: 1px solid transparent;
              transition: opacity var(--cq-d-base) var(--cq-ease), border-color var(--cq-d-base) var(--cq-ease); min-width: 0; }
    .kc-col.on { border-color: color-mix(in srgb, var(--cq-accent) 45%, transparent); }
    .kc-col.off { opacity: .45; }
    .kc-col.off:hover { opacity: .85; }
    .tank-btn { display: grid; grid-template-columns: auto minmax(0, 1fr); width: 100%; grid-template-rows: auto auto; align-items: center; column-gap: 10px; padding: 4px; margin: -4px; border: 0; border-radius: var(--cq-r-chip);
                background: transparent; color: inherit; font: inherit; text-align: left; cursor: pointer; }
    .tank-btn cq-viz-tank { grid-row: 1 / 3; }
    .tank-btn:focus-visible { outline: 2px solid var(--cq-accent); }
    .kc-n { font: var(--cq-text-data); color: var(--cq-text-3); align-self: end; }
    .kc-l { font: 600 11px/1.25 var(--cq-font-sans); letter-spacing: -.01em; color: var(--cq-text); align-self: start; min-width: 0; overflow-wrap: break-word; }
    /* Phase name sits under its gauge so long names (Reconnaissance, Exploitation) get the full column width. */
    .kc-col .tank-btn { grid-template-columns: minmax(0, 1fr); grid-template-rows: auto; row-gap: 6px; }
    .kc-col .tank-btn cq-viz-tank { grid-row: auto; justify-self: start; }
    .kc-col .tank-btn .kc-n { align-self: start; }
    .tacs { display: flex; flex-direction: column; gap: 3px; }
    .tac { display: grid; grid-template-columns: minmax(0, 1fr) 20px; grid-template-areas: 'l l' 'b v'; align-items: center; gap: 3px 6px; padding: 4px 6px; margin: 0 -4px; border: 1px solid transparent; border-radius: var(--cq-r-chip);
           background: transparent; color: inherit; font: inherit; text-align: left; cursor: pointer; transition: background-color var(--cq-d-fast) var(--cq-ease); }
    .tac:hover { background: var(--cq-surface-3); }
    .tac.on { background: var(--cq-accent-soft); border-color: color-mix(in srgb, var(--cq-accent) 40%, transparent); }
    .tac:focus-visible { outline: 2px solid var(--cq-accent); }
    .t-l { grid-area: l; font: var(--cq-text-data); color: var(--cq-text-2); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    .t-bar { grid-area: b; height: 4px; border-radius: 4px; background: var(--cq-surface-3); overflow: hidden; }
    .t-bar i { display: block; height: 100%; border-radius: 4px; transform-origin: left; animation: g1grow 900ms var(--cq-ease) both; }
    .tac b { grid-area: v; font: 600 11px/1 var(--cq-font-mono); color: var(--cq-text); text-align: right; font-variant-numeric: tabular-nums; }
    @keyframes g1grow { from { transform: scaleX(0); } }
    .legend { display: flex; gap: 14px; flex-wrap: wrap; margin-top: 10px; font: var(--cq-text-data); color: var(--cq-text-3); }
    .legend span { display: inline-flex; align-items: center; gap: 6px; }
    .legend i { width: 9px; height: 9px; border-radius: 3px; }

    .lower { display: grid; grid-template-columns: 1fr; gap: var(--cq-s5); }
    @container w2 (min-width: 920px) { .lower { grid-template-columns: minmax(0, 1.7fr) minmax(250px, 1fr); align-items: start; } }

    .flow { display: flex; align-items: stretch; gap: 4px; }
    .node { flex: none; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 6px; width: 62px; border-radius: var(--cq-r-inner);
            font: var(--cq-text-data); color: var(--cq-text-3); text-align: center; }
    .node.adv { color: var(--cq-critical); background: var(--cq-critical-soft); }
    .node.jewel { color: var(--cq-accent); background: var(--cq-accent-soft); }
    .node span { color: var(--cq-text-2); line-height: 1.2; }
    .arrow { flex: none; align-self: center; width: 16px; color: var(--cq-text-3); }
    .arrow svg { width: 16px; height: 8px; display: block; fill: none; stroke: currentColor; stroke-width: 1.6; stroke-linecap: round; stroke-linejoin: round; }
    .zone { --tone: var(--cq-high); flex: 1 1 0; min-width: 0; display: flex; flex-direction: column; gap: 7px; padding: 10px; border-radius: var(--cq-r-inner);
            background: var(--cq-surface-2); border: 1px solid transparent; transition: border-color var(--cq-d-base) var(--cq-ease); }
    .zone.on { border-color: color-mix(in srgb, var(--tone) 55%, transparent); }
    .z-head { display: flex; align-items: center; flex-wrap: wrap; gap: 4px 6px; min-width: 0; }
    .z-ico { display: grid; place-items: center; width: 24px; height: 24px; border-radius: var(--cq-r-chip); color: var(--tone); background: color-mix(in srgb, var(--tone) 14%, transparent); flex: none; }
    .z-name { font: 600 12px/1.2 var(--cq-font-sans); color: var(--cq-text); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    .weak-tag { flex: none; font: var(--cq-text-label); font-size: 9.5px; letter-spacing: .06em; text-transform: uppercase; color: var(--cq-high);
                padding: 2px 6px; border-radius: var(--cq-r-pill); background: color-mix(in srgb, var(--cq-high) 14%, transparent); }
    .z-num { display: flex; align-items: baseline; gap: 6px; flex-wrap: wrap; }
    .z-num b { font: var(--cq-text-metric-sm); font-variant-numeric: tabular-nums; color: var(--cq-text); }
    .z-num span { font: var(--cq-text-data); color: var(--cq-text-3); }
    .z-meter { display: block; height: 6px; border-radius: var(--cq-r-chip); overflow: hidden; background: repeating-linear-gradient(-55deg, color-mix(in srgb, var(--cq-critical) 45%, transparent) 0 2px, transparent 2px 5px); }
    .z-meter i { display: block; height: 100%; background: var(--tone); border-radius: var(--cq-r-chip); transform-origin: left; animation: g1grow var(--cq-d-draw) var(--cq-ease) both; }
    .steps { display: flex; align-items: flex-end; gap: 4px; height: 44px; margin-top: 2px; }
    .step { flex: 1 1 0; max-width: 22px; height: 100%; position: relative; border: 0; padding: 0; border-radius: var(--cq-r-chip); background: var(--cq-surface-3); cursor: pointer; }
    .step i { position: absolute; left: 0; right: 0; bottom: 0; height: var(--h); background: var(--st); border-radius: var(--cq-r-chip); transform-origin: bottom; animation: g1rise 900ms var(--cq-ease) both; }
    .step.sel { box-shadow: 0 0 0 2px var(--cq-text); }
    .step.trace { box-shadow: 0 0 0 2px var(--cq-accent); }
    .step.trace.sel { box-shadow: 0 0 0 2px var(--cq-accent), 0 0 0 4px var(--cq-text); }
    .step:focus-visible { outline: 2px solid var(--cq-accent); outline-offset: 2px; }
    @keyframes g1rise { from { transform: scaleY(0); } }
    .z-step { font: var(--cq-text-data); color: var(--cq-text-3); line-height: 1.35; }
    .z-step b { color: var(--cq-text); font-weight: 600; }
    @container w2 (max-width: 619px) {
      .flow { flex-direction: column; }
      .arrow { transform: rotate(90deg); }
      .node { width: auto; flex-direction: row; padding: 8px; }
    }

    .rows { display: flex; flex-direction: column; gap: 2px; }
    .more { align-self: flex-start; display: inline-flex; align-items: center; gap: 4px; margin-top: 4px; padding: 5px 8px; margin-left: -8px; border: 0; border-radius: var(--cq-r-chip);
            background: transparent; color: var(--cq-accent); font: 600 12px/1 var(--cq-font-sans); cursor: pointer; }
    .more:hover { background: var(--cq-accent-soft); }
    .more:focus-visible { outline: 2px solid var(--cq-accent); }
    .bat { display: flex; flex-direction: column; gap: 8px; margin-top: 12px; padding: 12px; border-radius: var(--cq-r-inner); background: var(--cq-surface-2); }
    .lower.solo { grid-template-columns: 1fr; }
    .bat-head { display: flex; flex-direction: column; gap: 2px; min-width: 0; }
    .bat-head strong { font: 600 16px/1.25 var(--cq-font-sans); color: var(--cq-text); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    .bat.solo { margin-top: 0; padding: 0; background: transparent; }
    @media (prefers-reduced-motion: reduce) { .t-bar i, .z-meter i, .step i { animation: none; } }
  `],
})
export class G1ThreatExposureComponent {
  /** Dashboard widget split: 'map' (CyQ-ThreatX-1-EM), 'tech' (CyQ-ThreatX-2-TC), 'battery' (CyQ-ThreatX-3-TCS). */
  @Input() part: 'all' | 'map' | 'tech' | 'battery' = 'all';
  private readonly links = inject(ThreatExposureLinks);
  private readonly host = inject(ElementRef).nativeElement as HTMLElement;
  private readonly p = endpoint<any>('threat-exposure');
  protected readonly kcs: KcSeg[] = this.p?.kill_chain_segments ?? [];
  private readonly tacs: TacSeg[] = this.p?.tactic_segments ?? [];
  protected readonly zones: Zone[] = this.p?.zones ?? [];
  private readonly steps: Step[] = this.p?.steps ?? [];
  private readonly kcCounts: Record<string, Record<string, number>> = this.p?.kill_chain_tech_counts ?? {};
  private readonly tacCounts: Record<string, Record<string, number>> = this.p?.tactic_tech_counts ?? {};
  private readonly estateCounts: Record<string, number> = this.p?.estate_tech_counts ?? {};
  protected readonly overall = { coverage: 58, total_controls: 0, closed_gaps: 0, ...(this.p?.overall ?? {}) };

  /** Shared with the other Threat Exposure widgets (phase / tactic from the map, technology from the contribution list). */
  protected readonly selKc = this.links.kc;
  protected readonly selTac = this.links.tac;
  protected readonly selTech = this.links.tech;
  protected readonly selZone = signal('ls');
  protected readonly selStep = signal('command-control');
  protected readonly showAll = signal(false);
  protected readonly tip = signal<G1Tip | null>(null);

  /* ---- coverage vs risk (legacy selectedCoverage) ---- */
  protected readonly coverage = computed(() => {
    const t = this.selTac(), k = this.selKc();
    if (t) { const x = this.tacs.find(s => s.id === t); if (x) return Math.max(0, Math.min(100, Math.round(x.coverage))); }
    if (k) { const x = this.kcs.find(s => s.id === k); if (x) return Math.max(0, Math.min(100, Math.round(x.coverage))); }
    return this.overall.coverage;
  });
  protected readonly risk = computed(() => Math.max(0, 100 - this.coverage()));
  protected readonly covSplit = computed<VizSegment[]>(() => [
    { label: 'Covered', value: this.coverage(), tone: 'var(--cq-good)' },
    { label: 'Residual risk', value: this.risk(), tone: 'var(--cq-critical)', hatch: true },
  ]);
  protected readonly sectorLabel = computed(() => {
    const t = this.selTac(), k = this.selKc();
    if (t) { const x = this.tacs.find(s => s.id === t); if (x) return x.fullLabel || x.label; }
    if (k) { const x = this.kcs.find(s => s.id === k); if (x) return x.label; }
    return 'All threats';
  });

  /* ---- kill chain / tactics ---- */
  protected tacticsOf(kc: string): TacSeg[] { return this.tacs.filter(t => t.parentId === kc); }
  protected tone(c: number, a: boolean): string { return covTone(c, a); }

  /* ---- attack path ---- */
  protected stepsOf(z: Zone): Step[] { return z.linkedSteps.map(id => this.steps.find(s => s.id === id)).filter((s): s is Step => !!s); }
  protected readonly activeZoneId = computed(() => (this.zones.find(z => z.id === this.selZone()) ?? this.zones[0])?.id);
  protected stepIn(z: Zone): Step | undefined { return z.linkedSteps.includes(this.selStep()) ? this.steps.find(s => s.id === this.selStep()) : undefined; }
  protected zoneIcon(id: string): string { return ZONE_ICON[id] ?? 'layers'; }
  /** Steps reached by the selected tactic / kill-chain phase (legacy connector curves). */
  protected readonly traced = computed(() => {
    const t = this.selTac(), k = this.selKc();
    const ids = t ? [t] : k ? this.tacs.filter(s => s.parentId === k).map(s => s.id) : [];
    const out = new Set<string>();
    for (const id of ids) {
      const end = CONNECTOR_END[id];
      const st = end && this.steps.find(s => s.x === end[0] && s.y === end[1]);
      if (st) out.add(st.id);
    }
    return out;
  });
  protected readonly weakZone = computed(() => this.zones.reduce<Zone | null>((a, z) => (!a || z.coverage.all < a.coverage.all ? z : a), null));
  protected readonly strongZone = computed(() => this.zones.reduce<Zone | null>((a, z) => (!a || z.coverage.all > a.coverage.all ? z : a), null));
  protected readonly zoneSpread = computed(() => (this.strongZone()?.coverage.all ?? 0) - (this.weakZone()?.coverage.all ?? 0));

  /* ---- technology contribution (legacy computeTargetPieSlices counts) ---- */
  protected readonly techs = computed(() => {
    const t = this.selTac(), k = this.selKc();
    let counts: Record<string, number> = {};
    if (t && this.tacCounts[t]) counts = this.tacCounts[t];
    else if (k && this.kcCounts[k]) counts = this.kcCounts[k];
    if (!Object.values(counts || {}).some(v => Number(v) > 0)) counts = this.estateCounts || {};
    const active = TECH_NAMES.filter(n => (counts[n] ?? 0) > 0);
    const names = active.length ? active : TECH_NAMES;
    const total = names.reduce((s, n) => s + (counts[n] ?? 0), 0) || 1;
    const list = names.map(id => ({ id, value: counts[id] ?? 0, pct: Math.round(((counts[id] ?? 0) / total) * 100) })).sort((a, b) => b.value - a.value);
    const max = list[0]?.value || 1;
    return list.map(r => ({ ...r, bar: (r.value / max) * 100 }));
  });
  protected readonly visibleTech = computed(() => {
    const all = this.techs();
    if (this.showAll()) return all;
    const top = all.slice(0, 5);
    const sel = this.selTech();
    return sel && !top.some(r => r.id === sel) ? [...top, ...all.filter(r => r.id === sel)] : top;
  });
  protected readonly techScopeLabel = computed(() => (this.selTac() || this.selKc() ? `controls in ${this.sectorLabel()}` : 'controls across the estate'));

  /* ---- risk battery (legacy legendRows + riskMetrics) ---- */
  private readonly geoMean = computed(() => {
    const cov = this.kcs.map(s => s.coverage).filter(v => v > 0);
    if (!cov.length) return { coverage: 86, effective: 65 };
    const g = Math.round(Math.pow(cov.reduce((p, c) => p * c, 1), 1 / cov.length));
    return { coverage: g, effective: Math.max(50, Math.round(g * 0.76)) };
  });
  protected readonly batteryRow = computed<Row>(() => {
    const tech = this.selTech(), t = this.selTac(), k = this.selKc();
    if (tech) { const m = this.techScopeMetrics(tech); return { technology: this.nice(tech), value: m.coverage, effective: m.effective }; }
    if (t) { const x = this.tacs.find(s => s.id === t); const m = this.scopeMetrics(t); return { technology: x?.fullLabel || x?.label || 'Tactic', value: m.coverage, effective: m.effective }; }
    if (k) { const x = this.kcs.find(s => s.id === k); const m = this.scopeMetrics(k); return { technology: x?.label || 'Kill Chain', value: m.coverage, effective: m.effective }; }
    const g = this.geoMean();
    return { technology: 'All', value: g.coverage, effective: g.effective };
  });
  protected readonly batteryKind = computed(() => (this.selTech() ? 'Technology' : this.selTac() ? 'ATT&CK tactic' : this.selKc() ? 'Kill-chain phase' : 'All threats'));
  protected readonly battery = computed<VizSegment[]>(() => {
    const m = this.riskMetrics(this.batteryRow());
    return [
      { label: 'Risk removed', value: m.riskRemoved, tone: STATE_TONE.removed },
      { label: 'Partially mitigated', value: m.partialMitigated, tone: STATE_TONE.partial, hatch: true },
      { label: 'Unmitigated', value: m.unmitigated, tone: STATE_TONE.unmitigated },
    ];
  });
  private techScopeMetrics(tech: string): { coverage: number; effective: number } {
    const scope = this.selTac() || this.selKc();
    if (scope && SCOPE_TECH[scope]?.[tech]) return SCOPE_TECH[scope][tech];
    return TECH_RANDOM[tech] ?? { coverage: 82, effective: 65 };
  }
  private scopeMetrics(id: string): { coverage: number; effective: number } {
    if (KC_BATTERY[id]) return KC_BATTERY[id];
    if (TACTIC_BATTERY[id]) return TACTIC_BATTERY[id];
    const cov = this.coverage();
    return { coverage: Math.min(95, Math.max(65, cov + 12)), effective: Math.max(35, Math.min(cov, Math.round(cov * 0.88))) };
  }
  private riskMetrics(row: Row): Metrics {
    const raw = (row?.technology || '').replace(/[\s&-]+/g, '').toLowerCase();
    for (const [k, m] of Object.entries(TECH_POSTURE)) if (k.replace(/[\s&-]+/g, '').toLowerCase() === raw) return m;
    const rem = Math.max(20, Math.min(85, Math.round(row?.effective || (row?.value ? row.value * 0.75 : 58))));
    const part = Math.max(10, Math.min(30, Math.round((100 - rem) * 0.38)));
    return { riskRemoved: rem, partialMitigated: part, unmitigated: Math.max(5, 100 - rem - part) };
  }

  /* ---- interactions ---- */
  protected selectKc(id: string): void {
    if (this.selKc() === id && !this.selTac()) { this.clearAll(); return; }
    this.selKc.set(id); this.selTac.set(null); this.selTech.set(null);
  }
  protected selectTac(id: string): void {
    if (this.selTac() === id) { this.clearAll(); return; }
    this.selTac.set(id); this.selKc.set(this.tacs.find(t => t.id === id)?.parentId ?? null); this.selTech.set(null);
  }
  protected selectTech(id: string): void { this.selTech.set(this.selTech() === id ? null : id); }
  protected selectStep(id: string): void {
    this.selStep.set(id);
    const st = this.steps.find(s => s.id === id);
    const z = st?.linkedZones.find(zid => this.zones.some(zz => zz.id === zid));
    if (z) this.selZone.set(z);
  }
  protected clearAll(): void { this.selKc.set(null); this.selTac.set(null); this.selTech.set(null); }
  protected onScope(s: G1Scope): void { this.selTech.set(s.tech && TECH_NAMES.includes(s.tech) ? s.tech : null); }

  protected nice(id: string): string { return NICE[id] || id; }
  protected fmt(n: number): string { return (n ?? 0).toLocaleString('en-US'); }

  /* ---- hover readouts ---- */
  protected kcTip(ev: Event, k: KcSeg): void {
    this.tip.set(g1Tip(this.host, ev, k.label, `${k.coverage}% covered · ${k.yes ?? 0} of ${k.total ?? 0} controls pass · ${k.no ?? 0} open gaps`));
  }
  protected tacTip(ev: Event, t: TacSeg): void {
    this.tip.set(g1Tip(this.host, ev, t.fullLabel, `${t.coverage}% covered · ${t.yes ?? 0} of ${t.total ?? 0} controls pass · ${t.no ?? 0} open gaps`));
  }
  protected zoneTip(ev: Event, z: Zone): void {
    this.tip.set(g1Tip(this.host, ev, z.label, `${z.coverage.all}% covered · risk ${z.risk}% · ${z.yes ?? 0} of ${z.total ?? 0} controls pass`));
  }
  protected stepTip(ev: Event, s: Step): void {
    this.tip.set(g1Tip(this.host, ev, s.label, `${s.coverage.all}% coverage · risk ${s.risk}% · ${s.summary}`));
  }
}
