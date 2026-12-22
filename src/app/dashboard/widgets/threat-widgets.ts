import { ChangeDetectionStrategy, Component, Input, computed, inject, signal } from '@angular/core';
import { CyqIconComponent } from '../../ui/cyq-icon.component';
import { CountUpDirective, SpotlightDirective } from '../../ui/interaction.directives';
import { DashboardDataService, Threat, Verdict } from '../../core/dashboard-data.service';
import { DashboardUiService } from '../../core/dashboard-ui.service';

/* ------------------------------------------------------------------ */
/* Live threats matched to our gaps (ref: Sapphire calendar panel)     */
/* ------------------------------------------------------------------ */
@Component({
  selector: 'cq-live-threats',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CyqIconComponent, SpotlightDirective],
  template: `
    <article class="cq-card cq-anim-host panel" cqSpotlight>
      <header class="cq-card-head">
        <span class="cq-icon-chip radar"><cq-icon name="radar" [size]="16" [loop]="true" /></span>
        <h3 class="cq-card-title">Live threats</h3>
        <span class="cq-spacer"></span>
        <span class="cq-chip">{{ total() }} matched</span>
      </header>

      <div class="verdicts" role="tablist" aria-label="Verdict">
        @for (v of data.verdicts(); track v.key) {
          <button role="tab" class="verdict" [class.is-active]="active() === v.key" [attr.aria-selected]="active() === v.key"
                  [style.--tone]="v.tone" (click)="active.set(v.key)" [title]="v.hint">
            <span class="v-label">{{ v.key }}</span>
            <span class="v-count">{{ v.count }}</span>
          </button>
        }
      </div>

      <ul class="threats">
        @for (t of list(); track t.id; let i = $index) {
          <li class="threat" [class.open]="openId() === t.id" [style.--i]="i">
            <button class="t-row" (click)="openId.set(openId() === t.id ? '' : t.id)" [attr.aria-expanded]="openId() === t.id">
              <span class="t-top">
                <span class="cve">{{ t.cve_id }}</span>
                @if (t.in_kev) { <span class="kev">KEV</span> }
                <span class="cvss" [style.--tone]="tone(t.cvss)">{{ t.cvss }}</span>
              </span>
              <span class="t-title">{{ t.match }}</span>
              <span class="t-meta">{{ t.tech_label }} · EPSS {{ pct(t.epss) }}</span>
            </button>
            @if (openId() === t.id) {
              <div class="t-detail">
                <p>{{ t.category }}</p>
                <button class="cq-btn" (click)="matched(t)">Matched gaps <cq-icon name="arrow-up-right" [size]="14" /></button>
              </div>
            }
          </li>
        } @empty {
          <li class="empty">No {{ active() }} threats in {{ data.scope() }}.</li>
        }
      </ul>

      <button class="cq-btn is-primary wide cq-anim-host" (click)="matchedAll()">
        <cq-icon name="shield" [size]="14" /> Gaps behind {{ active() }} threats
      </button>
    </article>
  `,
  styles: [`
    :host { display: block; height: 100%; }
    .panel { height: 100%; display: flex; flex-direction: column; gap: var(--cq-s3); }
    .panel .cq-card-head { margin-bottom: 0; }
    .radar { color: var(--cq-accent); background: var(--cq-accent-soft); }
    .verdicts { display: grid; grid-template-columns: repeat(4, 1fr); gap: 6px; }
    .verdict {
      display: flex; flex-direction: column; align-items: center; gap: 6px; padding: 8px 0;
      border-radius: 12px; border: 1px solid transparent; background: transparent; cursor: pointer;
      transition: background-color var(--cq-d-fast) var(--cq-ease), border-color var(--cq-d-fast) var(--cq-ease);
    }
    .verdict:hover { background: var(--cq-surface-2); }
    .verdict:focus-visible { outline: 2px solid var(--cq-accent); }
    .v-label { font: var(--cq-text-label); letter-spacing: .06em; color: var(--cq-text-3); }
    .v-count { display: grid; place-items: center; width: 34px; height: 34px; border-radius: 50%; font: 700 13px/1 var(--cq-font-mono); color: var(--cq-text); transition: all var(--cq-d-base) var(--cq-ease-spring); }
    .verdict.is-active { background: var(--cq-surface-2); border-color: var(--cq-border); }
    .verdict.is-active .v-label { color: var(--tone); }
    .verdict.is-active .v-count { background: var(--tone); color: #fff; box-shadow: 0 0 18px -2px var(--tone); transform: scale(1.06); }
    .threats { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; gap: 8px; flex: 1; overflow-y: auto; min-height: 0; max-height: 300px; }
    .threat { border-radius: 14px; border: 1px solid var(--cq-border); background: var(--cq-surface-2); animation: cq-rise 450ms var(--cq-ease) both; animation-delay: calc(var(--i) * 50ms); }
    .threat.open { border-color: var(--cq-border-strong); }
    .t-row { width: 100%; display: flex; flex-direction: column; gap: 4px; padding: 10px 12px; border: 0; background: transparent; text-align: left; cursor: pointer; border-radius: 14px; }
    .t-row:focus-visible { outline: 2px solid var(--cq-accent); }
    .t-top { display: flex; align-items: center; gap: 6px; }
    .cve { font: 600 12px/1 var(--cq-font-mono); color: var(--cq-text); flex: 1; }
    .kev { font: 700 10px/1 var(--cq-font-mono); padding: 3px 6px; border-radius: 6px; background: var(--cq-critical-soft); color: var(--cq-critical); }
    .cvss { font: 700 11px/1 var(--cq-font-mono); padding: 3px 7px; border-radius: 999px; color: var(--tone); border: 1px solid color-mix(in srgb, var(--tone) 40%, transparent); }
    .t-title { font: 600 13px/1.3 var(--cq-font-sans); color: var(--cq-text); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    .t-meta { font: var(--cq-text-small); color: var(--cq-text-3); }
    .t-detail { padding: 0 12px 12px; display: flex; flex-direction: column; gap: 8px; align-items: flex-start; animation: cq-fade var(--cq-d-base) var(--cq-ease); }
    .t-detail p { font: var(--cq-text-small); color: var(--cq-text-2); }
    .empty { padding: 20px; text-align: center; color: var(--cq-text-3); font: var(--cq-text-small); }
    .wide { width: 100%; justify-content: center; height: 36px; font-weight: 600; }
  `],
})
export class LiveThreatsComponent {
  protected readonly data = inject(DashboardDataService);
  private readonly ui = inject(DashboardUiService);
  protected readonly active = signal<Verdict>('ACT');
  protected readonly openId = signal('');
  protected readonly list = computed(() => this.data.topThreats(this.active(), 6));
  protected readonly total = computed(() => this.data.scopedThreats().length);

  protected tone(cvss: string): string {
    const n = Number(cvss);
    return n >= 9 ? 'var(--cq-critical)' : n >= 7 ? 'var(--cq-high)' : n >= 4 ? 'var(--cq-medium)' : 'var(--cq-low)';
  }
  protected pct(epss: string): string { return `${Math.round(Number(epss) * 100)}%`; }

  protected matched(t: Threat): void {
    const gaps = this.data.gapsWhere(g => g.techLabel === t.tech_label || g.domain === t.domain && g.severity === 'Critical', 60);
    this.ui.open({ eyebrow: t.cve_id, title: t.match, subtitle: `Open gaps on ${t.tech_label} that this threat could exploit.`, gaps });
  }

  protected matchedAll(): void {
    const techs = new Set(this.data.scopedThreats().filter(t => t.verdict === this.active()).map(t => t.tech_label));
    const gaps = this.data.gapsWhere(g => techs.has(g.techLabel) && (g.severity === 'Critical' || g.severity === 'High'), 80);
    this.ui.open({ eyebrow: `${this.active()} threats`, title: 'Gaps behind live threats', subtitle: `Critical & high gaps on the ${techs.size} technologies targeted.`, gaps });
  }
}

/* ------------------------------------------------------------------ */
/* Threat funnel (ref: glowing "Sales report" flow)                    */
/* ------------------------------------------------------------------ */
@Component({
  selector: 'cq-threat-funnel',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CyqIconComponent, CountUpDirective, SpotlightDirective],
  template: `
    <article class="cq-card cq-anim-host funnel-card" [class.bare]="bare" cqSpotlight>
      @if (!bare) {
      <header class="cq-card-head">
        <span class="cq-icon-chip"><cq-icon name="funnel" [size]="16" [loop]="true" /></span>
        <div>
          <h3 class="cq-card-title">Threat funnel</h3>
          <p class="cq-card-sub">How the global vulnerability pool narrows to what can hurt us</p>
        </div>
        <span class="cq-spacer"></span>
        <span class="cq-chip">Enterprise</span>
      </header>
      }

      <div class="stats">
        @for (s of stages; track s.key; let i = $index) {
          <button class="stat" [class.is-active]="hover() === i" (pointerenter)="hover.set(i)" (focus)="hover.set(i)">
            <span class="cq-label">{{ s.hint }}</span>
            <span class="cq-metric-sm" [cqCountUp]="s.value"></span>
            <span class="kept">{{ i === 0 ? 'baseline' : s.kept + ' kept' }}</span>
          </button>
        }
      </div>

      <div class="flow" (pointerleave)="hover.set(-1)">
        <svg viewBox="0 0 800 200" preserveAspectRatio="none" aria-hidden="true">
          <defs>
            <linearGradient id="fg1" x1="0" x2="1">
              <stop offset="0" style="stop-color: var(--cq-accent-2)" />
              <stop offset=".5" style="stop-color: var(--cq-accent)" />
              <stop offset="1" style="stop-color: var(--cq-accent-3)" />
            </linearGradient>
            <pattern id="fg-hatch" patternUnits="userSpaceOnUse" width="8" height="8" patternTransform="rotate(-52)">
              <line x1="0" y1="0" x2="0" y2="8" stroke="var(--cq-accent)" stroke-width="1.2" opacity=".55" />
            </pattern>
            <filter id="fglow" x="-20%" y="-50%" width="140%" height="200%"><feGaussianBlur stdDeviation="10" /></filter>
          </defs>
          <path [attr.d]="outer" fill="url(#fg-hatch)" opacity=".32" filter="url(#fglow)" class="glow" />
          <path [attr.d]="outer" fill="url(#fg-hatch)" opacity=".38" stroke="color-mix(in srgb, var(--cq-accent) 35%, transparent)" stroke-width="1" class="band" />
          <path [attr.d]="mid" fill="url(#fg-hatch)" opacity=".52" stroke="color-mix(in srgb, var(--cq-accent) 45%, transparent)" stroke-width="1" class="band" />
          <path [attr.d]="inner" fill="url(#fg-hatch)" opacity=".72" stroke="var(--cq-accent-2)" stroke-width="1.2" class="band core" />
          @for (p of pointers; track p.i) {
            <polygon [attr.points]="p.pts" class="ptr" />
          }
        </svg>
        @for (s of stages; track s.key; let i = $index) {
          <div class="marker" [class.is-active]="hover() === i" [style.left.%]="xs[i] / 8" (pointerenter)="hover.set(i)">
            <span class="pill">{{ s.value.toLocaleString() }}</span>
            <span class="line"></span>
            <span class="name">{{ s.label }}</span>
          </div>
        }
      </div>
    </article>
  `,
  styles: [`
    :host { display: block; height: 100%; }
    .funnel-card { height: 100%; display: flex; flex-direction: column; padding-bottom: var(--cq-s3); box-sizing: border-box; }
    /* bare: no card chrome or title (the host already frames it) */
    .funnel-card.bare { padding: 0; background: transparent; border: 0; box-shadow: none; backdrop-filter: none; -webkit-backdrop-filter: none; }
    .funnel-card.bare::before, .funnel-card.bare::after { display: none; }
    @container w2 (max-width: 520px) { .bare .stats { grid-template-columns: repeat(2, 1fr); } .bare .name { display: none; } .bare .flow { min-height: 150px; } }
    .stats { display: grid; grid-template-columns: repeat(4, 1fr); gap: var(--cq-s2); }
    .stat { display: flex; flex-direction: column; gap: 6px; padding: 10px 12px; border-radius: var(--cq-r-inner); border: 1px solid transparent; background: transparent; text-align: left; cursor: default; transition: background-color var(--cq-d-fast) var(--cq-ease), border-color var(--cq-d-fast) var(--cq-ease); }
    .stat.is-active { background: var(--cq-surface-2); border-color: var(--cq-border); }
    .stat:focus-visible { outline: 2px solid var(--cq-accent); }
    .kept { font: var(--cq-text-data); color: var(--cq-good); }
    .flow { position: relative; flex: 1; min-height: 200px; margin-top: var(--cq-s3); padding-bottom: var(--cq-s4); }
    .ptr { fill: url(#fg-hatch); stroke: var(--cq-accent-2); stroke-width: 1; opacity: .85; }
    svg { position: absolute; inset: 0; width: 100%; height: 100%; overflow: visible; }
    .band { animation: unfold 1400ms var(--cq-ease) both; transform-origin: left center; }
    @keyframes unfold { from { clip-path: inset(0 100% 0 0); } to { clip-path: inset(0 0 0 0); } }
    .glow { animation: breathe 5s ease-in-out infinite; }
    @keyframes breathe { 50% { opacity: .32; } }
    .shine { animation: sweep 4.5s var(--cq-ease) 1.6s infinite; mix-blend-mode: screen; }
    @keyframes sweep { 0% { transform: translateX(0); opacity: 0; } 15% { opacity: .35; } 60% { opacity: .15; } 100% { transform: translateX(1100px); opacity: 0; } }
    .marker { position: absolute; top: 0; bottom: 0; width: 0; display: flex; flex-direction: column; align-items: center; }
    .line { flex: 1; width: 1px; background: linear-gradient(var(--cq-border-strong), transparent 50%, var(--cq-border-strong)); transition: background var(--cq-d-fast) var(--cq-ease); }
    .pill { position: relative; z-index: 1; padding: 5px 10px; border-radius: var(--cq-r-pill); font: 600 11px/1 var(--cq-font-mono); background: var(--cq-surface-solid); color: var(--cq-text); border: 1px solid var(--cq-border-strong); white-space: nowrap; transition: transform var(--cq-d-base) var(--cq-ease-spring); }
    .name { font: var(--cq-text-data); color: var(--cq-text-3); white-space: nowrap; padding-top: 6px; }
    .marker.is-active .pill { transform: scale(1.1); border-color: var(--cq-accent); box-shadow: 0 0 20px -4px var(--cq-accent); }
    .marker.is-active .line { background: var(--cq-accent); }
    .marker:first-of-type { align-items: flex-start; }
    .marker:last-of-type { align-items: flex-end; }
    @media (max-width: 639px) {
      .stats { grid-template-columns: repeat(2, 1fr); }
      .name { display: none; }
      .flow { min-height: 150px; }
    }
  `],
})
export class ThreatFunnelComponent {
  /** Drop the card chrome and title (when placed inside another card). Default keeps today's look. */
  @Input() bare = false;
  private readonly data = inject(DashboardDataService);
  protected readonly hover = signal(-1);
  protected readonly stages = this.data.funnel.map((s, i, arr) => ({
    ...s,
    kept: i === 0 ? '' : `${(s.value / arr[i - 1].value * 100).toFixed(s.value / arr[i - 1].value < .01 ? 2 : 1)}%`,
  }));

  /** x positions (0–800) of the four stage markers. */
  protected readonly xs = [8, 270, 530, 792];
  protected readonly outer = this.band(1);
  protected readonly mid = this.band(.62);
  protected readonly inner = this.band(.3);
  protected readonly pointers = this.xs.map((x, i) => {
    const half = this.stageHalf(1)[i];
    const c = 100;
    const y = c + half;
    const pinch = Math.max(4, half * 0.18);
    return { i, pts: `${x - pinch},${y} ${x + pinch},${y} ${x},${y + pinch + 6}` };
  });

  /** Band thickness per stage from a log scale so 385k → 200 stays readable. */
  private stageHalf(scale: number): number[] {
    const max = Math.log10(this.stages[0].value || 10);
    return this.stages.map(s => Math.max(5, Math.pow(Math.log10(Math.max(10, s.value)) / max, 2) * 92 * scale));
  }

  private band(scale: number): string {
    const half = this.stageHalf(scale);
    const pts = [0, ...this.xs.slice(1, 3), 800];
    const c = 100;
    let top = `M0 ${c - half[0]}`;
    for (let i = 1; i < 4; i++) top += ` L${pts[i]} ${c - half[i]}`;
    let bottom = ` L800 ${c + half[3]}`;
    for (let i = 3; i > 0; i--) bottom += ` L${pts[i]} ${c + half[i]}`;
    return `${top}${bottom} Z`;
  }
}
