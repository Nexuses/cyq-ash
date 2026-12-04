import { ChangeDetectionStrategy, Component, Input, inject } from '@angular/core';
import { DecimalPipe } from '@angular/common';
import { CyqIconComponent } from '../../ui/cyq-icon.component';
import { CountUpDirective, TiltDirective } from '../../ui/interaction.directives';
import { DashboardDataService } from '../../core/dashboard-data.service';
import { DashboardUiService } from '../../core/dashboard-ui.service';

/**
 * Hero: the CyQ score. Always a dark "island" (DESIGN.md §2).
 * Gauge = 270° arc. Target marker shows the reachable score. Artwork tilts with the cursor.
 */
@Component({
  selector: 'cq-score-hero',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CyqIconComponent, CountUpDirective, TiltDirective, DecimalPipe],
  template: `
    @if (part === 'score') {
    <!-- Dashboard widget CyQ-3R-1-OS: the score ring with the shield and the reachable line, tokens only -->
    <section class="ss" [class.compact]="compact" data-theme="dark" role="group" [attr.aria-label]="'CyQ score ' + data.cyq.score + ' of 100, reachable ' + data.cyq.target + ', Leading'">
      <div class="ss-gauge">
        <div class="ss-art" aria-hidden="true">
          <div class="ss-orb"><span></span><span></span><span></span></div>
          @if (shield) {
            <div class="ss-shield-wrap">
              <img class="ss-shield" src="assets/art/cyq-hero.jpg" alt="" width="900" height="900" fetchpriority="high" loading="eager" />
            </div>
          }
        </div>
        <svg class="ss-ring" viewBox="0 0 200 200" aria-hidden="true">
          <defs>
            <linearGradient id="cqScoreSoloGrad" x1="0" y1="1" x2="1" y2="0">
              <stop offset="0" style="stop-color: var(--cq-accent)" /><stop offset=".55" style="stop-color: var(--cq-accent-3)" /><stop offset="1" style="stop-color: var(--cq-accent-2)" />
            </linearGradient>
          </defs>
          <circle class="ss-track" cx="100" cy="100" r="80" [attr.stroke-dasharray]="arcLen + ' 999'" />
          <circle class="ss-target-arc" cx="100" cy="100" r="80" [attr.stroke-dasharray]="(arcLen * data.cyq.target / 100) + ' 999'" />
          <circle class="ss-value" cx="100" cy="100" r="80" stroke="url(#cqScoreSoloGrad)" [attr.stroke-dasharray]="(arcLen * data.cyq.score / 100) + ' 999'" />
          <g [attr.transform]="'rotate(' + (135 + 270 * data.cyq.target / 100) + ' 100 100)'">
            <line class="ss-tick" x1="182" y1="100" x2="192" y2="100" />
          </g>
        </svg>
        <div class="ss-center">
          <span class="ss-score" [cqCountUp]="data.cyq.score"></span>
          <span class="ss-of">/ 100</span>
          <span class="ss-status">{{ data.cyq.status }}</span>
        </div>
      </div>
      <p class="ss-target"><span class="ss-dot"></span>Reachable: <strong>{{ data.cyq.target }}</strong> · Leading</p>
    </section>
    } @else {
    <section class="hero" cqTilt [tiltMax]="3">
      <div class="art" aria-hidden="true">
        <div class="art-fade"></div>
      </div>

      <div class="copy">
        <p class="eyebrow"><cq-icon name="sparkle" [size]="14" [loop]="true" /> Cyber Quotient</p>
        <h2>Your security posture,<br/>in one number.</h2>
        <p class="lede">{{ data.totalControls | number }} controls weighed across {{ data.domains.length }} domains and {{ techCount }} technologies.</p>

        <div class="pillars">
          @for (p of data.cyq.pillars; track p.key) {
            <button class="pillar cq-anim-host" (click)="openPillar(p.label)" [attr.aria-label]="p.label + ' ' + p.value + ' of 100'">
              <span class="p-head"><span>{{ p.label }}</span><strong>{{ p.value }}</strong></span>
              <span class="p-track"><span class="p-cover" [style.width.%]="p.coveredOf"></span><span class="p-fill" [style.width.%]="p.value"></span></span>
            </button>
          }
        </div>
      </div>

      <div class="gauge-wrap">
        <div class="gauge-art" aria-hidden="true">
          <div class="orb"><span></span><span></span><span></span></div>
          <div class="shield-wrap">
            <img class="shield" src="assets/art/cyq-hero.jpg" alt="" width="900" height="900" decoding="async" />
            <span class="sheen"></span>
          </div>
        </div>
        <svg class="gauge" viewBox="0 0 200 200" role="img" [attr.aria-label]="'CyQ score ' + data.cyq.score + ' of 100, target ' + data.cyq.target">
          <defs>
            <linearGradient id="hg" x1="0" y1="1" x2="1" y2="0">
              <stop offset="0" stop-color="#f472b6" /><stop offset=".55" stop-color="#a78bfa" /><stop offset="1" stop-color="#22d3ee" />
            </linearGradient>
          </defs>
          <circle class="track" cx="100" cy="100" r="80" [attr.stroke-dasharray]="arcLen + ' 999'" />
          <circle class="target-arc" cx="100" cy="100" r="80" [attr.stroke-dasharray]="(arcLen * data.cyq.target / 100) + ' 999'" />
          <circle class="value" cx="100" cy="100" r="80" stroke="url(#hg)" [attr.stroke-dasharray]="(arcLen * data.cyq.score / 100) + ' 999'" />
          <g [attr.transform]="'rotate(' + (135 + 270 * data.cyq.target / 100) + ' 100 100)'">
            <line class="target-tick" x1="182" y1="100" x2="192" y2="100" />
          </g>
        </svg>
        <div class="gauge-center">
          <span class="score" [cqCountUp]="data.cyq.score"></span>
          <span class="of">/ 100</span>
          <span class="status">{{ data.cyq.status }}</span>
        </div>
        <p class="target"><span class="t-dot"></span>Reachable: <strong>{{ data.cyq.target }}</strong> · Leading</p>
      </div>

      <button class="cta cq-anim-host" (click)="openQuickWins()">
        See what to fix first <cq-icon name="arrow-up-right" [size]="14" />
      </button>
    </section>
    }
  `,
  styles: [`
    :host { display: block; height: 100%; }
    .hero {
      --hx: var(--tx, 0); --hy: var(--ty, 0);
      position: relative; isolation: isolate; overflow: hidden; height: 100%; min-height: 340px;
      display: grid; grid-template-columns: minmax(0, 1.15fr) minmax(0, 1fr); gap: var(--cq-s4); align-items: center;
      padding: var(--cq-s6); border-radius: var(--cq-r-card);
      background: var(--cq-hero-bg); color: #f5f3ff;
      border: 1px solid rgba(196, 181, 253, .28);
      box-shadow: 0 0 0 1px rgba(167,139,250,.08), 0 30px 60px -30px rgba(91, 33, 182, .6), inset 0 1px 0 rgba(255,255,255,.08);
    }
    .hero::after { /* glowing rim like the Sapphire hero */
      content: ""; position: absolute; inset: 0; border-radius: inherit; pointer-events: none;
      box-shadow: inset 0 0 40px rgba(167,139,250,.25), inset 0 -40px 80px -40px rgba(244,114,182,.25);
    }
    .art { position: absolute; inset: 0; z-index: -1; }
    /* Generated artwork (Flux 3 via AI Gateway) animated in CSS: float, iridescent hue drift, light sweep, cursor parallax. */
    .gauge-art { position: absolute; inset: -6%; z-index: -1; transform: translate(calc(var(--hx) * -10px), calc(var(--hy) * -8px)); transition: transform 600ms var(--cq-ease); }
    .shield-wrap { position: absolute; inset: 10%; opacity: .85; -webkit-mask-image: radial-gradient(closest-side, #000 72%, transparent 100%); mask-image: radial-gradient(closest-side, #000 72%, transparent 100%); }
    .shield { width: 100%; height: 100%; display: block; mix-blend-mode: screen; animation: float 7s ease-in-out infinite, iris 14s linear infinite; }
    .sheen { position: absolute; inset: 0; mix-blend-mode: overlay; background: linear-gradient(115deg, transparent 35%, rgba(255,255,255,.55) 50%, transparent 65%); background-size: 250% 100%; animation: sheen 6s var(--cq-ease) infinite; }
    @keyframes float { 0%, 100% { transform: translateY(0) scale(1); } 50% { transform: translateY(-10px) scale(1.025); } }
    @keyframes iris { 0% { filter: hue-rotate(0deg) saturate(1.1) drop-shadow(0 0 30px rgba(167,139,250,.45)); } 50% { filter: hue-rotate(-35deg) saturate(1.35) drop-shadow(0 0 46px rgba(244,114,182,.5)); } 100% { filter: hue-rotate(0deg) saturate(1.1) drop-shadow(0 0 30px rgba(167,139,250,.45)); } }
    @keyframes sheen { 0%, 35% { background-position: 150% 0; } 75%, 100% { background-position: -50% 0; } }
    .orb { position: absolute; inset: 0; }
    .orb span { position: absolute; inset: 0; border-radius: 50%; border: 1px solid rgba(196,181,253,.18); animation: orbit 14s linear infinite; }
    .orb span:nth-child(2) { inset: 26px; border-style: dashed; border-color: rgba(34,211,238,.18); animation-duration: 22s; animation-direction: reverse; }
    .orb span:nth-child(3) { inset: 62px; border: 0; background: radial-gradient(circle at 35% 30%, rgba(244,114,182,.55), rgba(124,58,237,.35) 45%, transparent 70%); filter: blur(6px); animation: breathe 6s ease-in-out infinite; }
    @keyframes orbit { to { transform: rotate(360deg); } }
    @keyframes breathe { 50% { transform: scale(1.12); opacity: .75; } }
    .art-fade { position: absolute; inset: 0; background: linear-gradient(90deg, rgba(14,10,32,.88) 0%, rgba(14,10,32,.45) 42%, transparent 62%); pointer-events: none; }

    .copy { display: flex; flex-direction: column; gap: var(--cq-s3); min-width: 0; }
    .eyebrow { display: inline-flex; align-items: center; gap: 6px; font: var(--cq-text-label); letter-spacing: .1em; text-transform: uppercase; color: #c4b5fd; }
    h2 { font: 600 clamp(22px, 2.2vw, 30px)/1.15 var(--cq-font-sans); letter-spacing: -.02em;
         background: linear-gradient(90deg, #ffffff 10%, #c4b5fd 60%, #f9a8d4); -webkit-background-clip: text; background-clip: text; color: transparent; }
    .lede { font: var(--cq-text-body); color: rgba(237, 233, 254, .72); max-width: 36ch; }
    .pillars { display: grid; gap: 8px; margin-top: var(--cq-s2); max-width: 340px; }
    .pillar { display: grid; gap: 6px; padding: 8px 10px; border-radius: 12px; border: 1px solid rgba(255,255,255,.08); background: rgba(255,255,255,.04); cursor: pointer; text-align: left; color: inherit; transition: background-color var(--cq-d-fast) var(--cq-ease), border-color var(--cq-d-fast) var(--cq-ease); }
    .pillar:hover { background: rgba(255,255,255,.08); border-color: rgba(255,255,255,.18); }
    .pillar:focus-visible { outline: 2px solid #c4b5fd; }
    .p-head { display: flex; justify-content: space-between; font: 600 12px/1 var(--cq-font-sans); color: rgba(237,233,254,.8); }
    .p-head strong { font: 600 12px/1 var(--cq-font-mono); color: #fff; }
    .p-track { position: relative; height: 6px; border-radius: 6px; background: rgba(255,255,255,.08); overflow: hidden; }
    .p-cover { position: absolute; inset: 0 auto 0 0; border-radius: 6px; background-image: repeating-linear-gradient(-55deg, rgba(255,255,255,.22) 0 2px, transparent 2px 6px); }
    .p-fill { position: absolute; inset: 0 auto 0 0; border-radius: 6px; background: linear-gradient(90deg, #a78bfa, #f0abfc); box-shadow: 0 0 12px rgba(196,181,253,.7); animation: grow var(--cq-d-draw) var(--cq-ease) both; transform-origin: left; }
    @keyframes grow { from { transform: scaleX(0); } }

    .gauge-wrap { position: relative; z-index: 0; isolation: isolate; justify-self: center; width: min(100%, 220px); aspect-ratio: 1; }
    .gauge { width: 100%; height: 100%; transform: rotate(135deg); overflow: visible; }
    .gauge circle { fill: none; stroke-width: 12; stroke-linecap: round; }
    .gauge .track { stroke: rgba(255,255,255,.10); }
    .gauge .target-arc { stroke: rgba(196,181,253,.18); stroke-width: 12; }
    .gauge .value { filter: drop-shadow(0 0 10px rgba(167,139,250,.75)); animation: draw 1400ms var(--cq-ease) both; }
    @keyframes draw { from { stroke-dasharray: 0 999; } }
    .gauge .target-tick { stroke: #fff; stroke-width: 3; stroke-linecap: round; }
    .gauge-center { position: absolute; inset: 26%; border-radius: 50%; background: radial-gradient(closest-side, rgba(12,8,28,.85), rgba(12,8,28,.55) 70%, transparent); display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 2px; }
    .score { font: 700 52px/1 var(--cq-font-sans); letter-spacing: -.04em; font-variant-numeric: tabular-nums; text-shadow: 0 0 30px rgba(167,139,250,.6); }
    .of { font: var(--cq-text-data); color: rgba(237,233,254,.6); }
    .status { margin-top: 8px; padding: 4px 10px; border-radius: 999px; font: 600 11px/1 var(--cq-font-sans); white-space: nowrap; background: #2a1f0a; color: #fcd34d; border: 1px solid rgba(251,191,36,.3); }
    .target { position: absolute; left: 50%; bottom: -14px; transform: translateX(-50%); white-space: nowrap; padding: 4px 10px; border-radius: 999px; background: rgba(12,8,28,.75); backdrop-filter: blur(6px); text-align: center; font: var(--cq-text-small); color: rgba(237,233,254,.7); }
    .target strong { color: #fff; }
    .t-dot { display: inline-block; width: 6px; height: 6px; border-radius: 50%; background: #fff; margin-right: 6px; vertical-align: middle; box-shadow: 0 0 8px #fff; }

    .cta { position: absolute; right: var(--cq-s5); top: var(--cq-s5); display: inline-flex; align-items: center; gap: 6px; height: 30px; padding: 0 12px; border-radius: 999px; border: 1px solid rgba(255,255,255,.18); background: rgba(255,255,255,.08); color: #fff; font: 600 12px/1 var(--cq-font-sans); cursor: pointer; backdrop-filter: blur(8px); transition: background-color var(--cq-d-fast) var(--cq-ease); }
    .cta:hover { background: rgba(255,255,255,.16); }
    .cta:focus-visible { outline: 2px solid #c4b5fd; }

    @media (prefers-reduced-motion: reduce) { .shield, .sheen, .orb span { animation: none; } }

    /* ---- part = 'score' (dashboard widget): always a dark island, tokens only ---- */
    .ss { position: relative; isolation: isolate; overflow: hidden; display: flex; flex-direction: column; align-items: center; gap: var(--cq-s4);
          padding: var(--cq-s4); border-radius: var(--cq-r-inner); background: var(--cq-hero-bg); border: 1px solid var(--cq-border); }
    .ss-gauge { position: relative; width: min(100%, 228px); aspect-ratio: 1; }
    .ss-art { position: absolute; inset: -6%; z-index: -1; }
    .ss-shield-wrap { position: absolute; inset: 10%; opacity: .8; -webkit-mask-image: radial-gradient(closest-side, #000 72%, transparent 100%); mask-image: radial-gradient(closest-side, #000 72%, transparent 100%); }
    .ss-shield { width: 100%; height: 100%; display: block; mix-blend-mode: screen; filter: drop-shadow(0 0 30px var(--cq-hero-ring)); animation: float 7s ease-in-out infinite; }
    .ss-orb { position: absolute; inset: 0; }
    .ss-orb span { position: absolute; inset: 0; border-radius: 50%; border: 1px solid var(--cq-border); animation: orbit 14s linear infinite; }
    .ss-orb span:nth-child(2) { inset: 26px; border-style: dashed; border-color: var(--cq-border-strong); animation-duration: 22s; animation-direction: reverse; }
    .ss-orb span:nth-child(3) { inset: 62px; border: 0; background: radial-gradient(circle at 35% 30%, var(--cq-accent-soft), transparent 70%); filter: blur(6px); animation: breathe 6s ease-in-out infinite; }
    .ss-ring { width: 100%; height: 100%; transform: rotate(135deg); overflow: visible; }
    .ss-ring circle { fill: none; stroke-width: 12; stroke-linecap: round; }
    .ss-track { stroke: var(--cq-surface-3); }
    .ss-target-arc { stroke: var(--cq-accent-soft); }
    .ss-value { filter: drop-shadow(0 0 10px var(--cq-hero-ring)); animation: draw 1400ms var(--cq-ease) both; }
    .ss-tick { stroke: var(--cq-text); stroke-width: 3; stroke-linecap: round; }
    .ss-center { position: absolute; inset: 26%; border-radius: 50%; background: radial-gradient(closest-side, var(--cq-surface-solid), color-mix(in srgb, var(--cq-surface-solid) 60%, transparent) 70%, transparent);
                 display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 2px; }
    .ss-score { font: 700 52px/1 var(--cq-font-sans); letter-spacing: -.04em; font-variant-numeric: tabular-nums; color: var(--cq-figure); text-shadow: 0 0 30px var(--cq-hero-ring); }
    .ss-of { font: var(--cq-text-data); color: var(--cq-text-3); }
    .ss-status { margin-top: 8px; padding: 4px 10px; border-radius: var(--cq-r-pill); font: var(--cq-text-label); letter-spacing: .06em; text-transform: uppercase; white-space: nowrap;
                 background: color-mix(in srgb, var(--cq-medium) 14%, transparent); color: var(--cq-medium); border: 1px solid color-mix(in srgb, var(--cq-medium) 35%, transparent); }
    .ss-target { margin: 0; display: inline-flex; align-items: center; gap: 6px; padding: 4px 10px; border-radius: var(--cq-r-pill); border: 1px solid var(--cq-border);
                 background: var(--cq-surface-2); font: var(--cq-text-small); color: var(--cq-text-2); white-space: nowrap; }
    .ss-target strong { color: var(--cq-text); font-variant-numeric: tabular-nums; }
    .ss-dot { width: 6px; height: 6px; border-radius: 50%; background: var(--cq-text); box-shadow: 0 0 8px var(--cq-hero-ring); }
    /* Compact: the same visual at a smaller size (used beside the bottom-line text). */
    .ss.compact { padding: var(--cq-s3); gap: var(--cq-s3); }
    .ss.compact .ss-gauge { width: min(100%, 200px); }
    .ss.compact .ss-orb span:nth-child(2) { inset: 20px; }
    .ss.compact .ss-orb span:nth-child(3) { inset: 46px; }
    .ss.compact .ss-score { font-size: 42px; }
    .ss.compact .ss-status { margin-top: 6px; padding: 3px 8px; font-size: 10px; }
    @media (prefers-reduced-motion: reduce) { .ss-shield, .ss-orb span, .ss-value { animation: none; } }
    @media (max-width: 639px) {
      .hero { grid-template-columns: 1fr; padding: var(--cq-s5); }
      .gauge-wrap { order: -1; width: 190px; margin: 34px 0 22px; }
      .cta { left: var(--cq-s5); right: auto; }

      .pillars { max-width: none; }
    }
  `],
})
export class ScoreHeroComponent {
  /** 'score' = just the score ring + shield + reachable line (dashboard widget CyQ-3R-1-OS). 'all' = the full hero. */
  @Input() part: 'all' | 'score' = 'all';
  /** Smaller score visual (part 'score' only). */
  @Input() compact = false;
  /** Show the shield inside the ring. Off where the overall score widget already shows it (Bottom line). */
  @Input() shield = true;
  protected readonly data = inject(DashboardDataService);
  private readonly ui = inject(DashboardUiService);
  protected readonly arcLen = 2 * Math.PI * 80 * 0.75;
  protected readonly techCount = this.data.domainRows().reduce((a, d) => a + d.techs, 0);

  protected openQuickWins(): void {
    const gaps = this.data.gapsWhere(g => g.quadrant === 'qw', 60);
    this.ui.open({ eyebrow: 'Fix first', title: 'Quick Wins', subtitle: 'High & critical risk that needs only light effort. Start here.', gaps });
  }

  protected openPillar(label: string): void {
    const map: Record<string, string[]> = {
      Resistance: ['Policy & Rulebase', 'Threat Prevention & Detection', 'Architecture & Placement', 'Access & Identity', 'Cryptography'],
      Resilience: ['Backup & Resilience', 'Logging & SOC', 'Detection & Response Telemetry'],
      Readiness: ['Hardening & Updates', 'Process & Governance'],
    };
    const cats = map[label] ?? [];
    const gaps = this.data.gapsWhere(g => cats.includes(g.configCategory), 60);
    this.ui.open({ eyebrow: '3R pillar', title: label, subtitle: `Open gaps in the configuration areas that drive ${label.toLowerCase()}.`, gaps });
  }
}
