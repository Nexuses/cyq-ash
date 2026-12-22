import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { DecimalPipe } from '@angular/common';
import { RouterLink } from '@angular/router';
import { DashboardDataService } from '../core/dashboard-data.service';
import { WIDGETS, WIDGET_FAMILIES } from '../widgets/registry';

/**
 * Welcome screen after sign-in (Figma frame labelled "login page"; the two names are swapped in the file):
 * a greeting, quick actions, a few headline figures and how CyQ works, with the particle-head
 * illustration on the right.
 */
@Component({
  selector: 'cq-welcome-page',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink, DecimalPipe],
  template: `
    <section class="wrap">
      <div class="art" aria-hidden="true"></div>

      <div class="copy">
        <h1><span>Welcome to</span> CyQ Cyber Quotient portal</h1>
        <p class="lede">Your workspace is set up. Choose a quick action to get started.</p>

        <nav class="actions" aria-label="Quick actions">
          <a routerLink="/widgets" class="action">
            <span class="a-text"><strong>Open the widget dashboard</strong><small>{{ widgetCount }} widgets in {{ groupCount }} groups, by lens</small></span>
            <span class="star" aria-hidden="true"></span>
          </a>
          <a routerLink="/builder" class="action">
            <span class="a-text"><strong>Build my dashboard</strong><small>Drag widgets onto your own canvas</small></span>
            <span class="star" aria-hidden="true"></span>
          </a>
        </nav>

        <p class="section">Where you stand today</p>
        <div class="figures">
          <div class="fig">
            <span class="num">{{ data.cyq.score }}<small>/100</small></span>
            <span class="cq-label">CyQ score · {{ data.cyq.status }}</span>
          </div>
          <div class="fig">
            <span class="num">{{ k().openGaps | number }}</span>
            <span class="cq-label">Open gaps</span>
          </div>
          <div class="fig">
            <span class="num crit">{{ k().critical | number }}</span>
            <span class="cq-label">Critical</span>
          </div>
          <div class="fig">
            <span class="num">{{ data.cyq.target }}</span>
            <span class="cq-label">Reachable · Leading</span>
          </div>
        </div>

        <p class="section">How CyQ works</p>
        <ol class="steps">
          <li><strong>Measure</strong><span>Every control across your domains and technologies is scored into one Cyber Quotient.</span></li>
          <li><strong>Prioritise</strong><span>Open gaps are placed by risk and effort, and matched to live threats.</span></li>
          <li><strong>Mobilise</strong><span>See what your team can fix now and what needs budget, with the effort to close it.</span></li>
        </ol>
      </div>
    </section>
  `,
  styles: [`
    :host { display: block; }
    .wrap {
      position: relative; isolation: isolate; min-height: calc(100dvh - var(--cq-topbar-h) - 40px);
      display: grid; grid-template-columns: minmax(0, 1.1fr) minmax(0, 1fr); align-items: start;
    }
    .art {
      position: absolute; z-index: -1; top: -40px; right: -28px; bottom: -40px; width: 62%;
      background: url('/assets/art/head.jpg') 70% 40% / cover no-repeat; mix-blend-mode: screen; opacity: .5;
      -webkit-mask-image: radial-gradient(75% 70% at 65% 45%, #000 35%, transparent 100%);
      mask-image: radial-gradient(75% 70% at 65% 45%, #000 35%, transparent 100%);
      pointer-events: none;
    }
    .copy { padding: 24px 0 40px; display: flex; flex-direction: column; gap: 14px; }
    h1 { margin: 0; font: var(--cq-text-label); font-size: clamp(20px, 2.2vw, 28px); letter-spacing: .08em; text-transform: uppercase; color: var(--cq-accent); line-height: 1.25; }
    h1 span { display: block; color: var(--cq-text); }
    .lede { margin: 0; color: var(--cq-text-2); }

    .actions { display: grid; gap: 8px; margin-top: 8px; max-width: 520px; }
    .action {
      display: flex; align-items: center; gap: 14px; padding: 14px 18px; text-decoration: none; color: var(--cq-text);
      border: 1px solid var(--cq-border); border-radius: var(--cq-r-card); background: var(--cq-surface);
      box-shadow: var(--cq-shadow);
      transition: border-color var(--cq-d-fast) var(--cq-ease), background-color var(--cq-d-fast) var(--cq-ease);
    }
    .action:hover { border-color: var(--cq-border-strong); background: var(--cq-surface-3); }
    .action:focus-visible { outline: 2px solid var(--cq-accent); outline-offset: 2px; }
    .a-text { flex: 1; display: grid; gap: 2px; }
    .a-text strong { font: var(--cq-text-title); letter-spacing: -.01em; text-transform: none; }
    .a-text small { color: var(--cq-text-3); font: var(--cq-text-small); }
    /* The portal's four-point star */
    .star { width: 22px; height: 22px; flex: none; background: var(--cq-text);
      clip-path: polygon(50% 0, 60% 40%, 100% 50%, 60% 60%, 50% 100%, 40% 60%, 0 50%, 40% 40%);
      transition: transform var(--cq-d-base) var(--cq-ease); }
    .action:hover .star { transform: rotate(45deg); background: var(--cq-accent-2); }

    .section { margin: 14px 0 0; font: var(--cq-text-label); letter-spacing: .1em; text-transform: uppercase; color: var(--cq-accent-3); }
    .figures { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 8px; max-width: 620px; }
    .fig { display: grid; gap: 6px; padding: 14px 16px; border: 1px solid var(--cq-border); border-radius: var(--cq-r-card); background: var(--cq-surface); box-shadow: var(--cq-shadow); }
    .fig .num { font: 600 28px/1 var(--cq-font-sans); color: var(--cq-figure); font-variant-numeric: tabular-nums; }
    .fig .num small { font-size: 13px; color: var(--cq-text-3); margin-left: 2px; }
    .fig .num.crit { color: var(--cq-critical); }
    .fig .cq-label { color: var(--cq-text-3); }
    .steps { list-style: none; margin: 0; padding: 0; display: grid; gap: 10px; max-width: 560px; counter-reset: s; }
    .steps li { display: grid; gap: 2px; padding-left: 34px; position: relative; counter-increment: s; }
    .steps li::before {
      content: counter(s, decimal-leading-zero); position: absolute; left: 0; top: 1px;
      font: var(--cq-text-data); color: var(--cq-accent-2);
    }
    .steps strong { font: var(--cq-text-label); letter-spacing: .08em; text-transform: uppercase; color: var(--cq-text); }
    .steps span { color: var(--cq-text-2); font: var(--cq-text-small); }

    @media (max-width: 899px) {
      .wrap { grid-template-columns: minmax(0, 1fr); }
      .art { width: 100%; right: -16px; opacity: .3; }
      .figures { grid-template-columns: repeat(2, minmax(0, 1fr)); }
    }
    @media (prefers-reduced-motion: reduce) { .action, .star { transition: none; } }
  `],
})
export class WelcomePageComponent {
  protected readonly data = inject(DashboardDataService);
  protected readonly k = this.data.kpis;
  protected readonly widgetCount = WIDGETS.length;
  protected readonly groupCount = WIDGET_FAMILIES.length;
}
