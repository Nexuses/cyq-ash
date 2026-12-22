import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { CyqIconComponent } from '../ui/cyq-icon.component';
import { DetailDrawerComponent } from '../dashboard/widgets/detail-drawer.component';
import { CATEGORIES } from '../widgets/widget.model';
import { GridGlowComponent } from './grid-glow.component';

/** Portal shell: glass sidebar, top bar, aurora canvas with soft grid. */
@Component({
  selector: 'cq-shell',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterOutlet, RouterLink, RouterLinkActive, CyqIconComponent, DetailDrawerComponent, GridGlowComponent],
  template: `
    <div class="cq-app shell" [class.nav-open]="navOpen()">
      <cq-grid-glow />
      <aside class="side" aria-label="Main">
        <div class="brand">
          <span class="logo" role="img" aria-label="CyQ"></span>
          <button class="cq-btn is-icon close" (click)="navOpen.set(false)" aria-label="Close menu"><cq-icon name="close" [size]="16" /></button>
        </div>
        <p class="nav-head">Dashboard</p>
        <nav class="nav">
          <a routerLink="/welcome" routerLinkActive="is-on" (click)="navOpen.set(false)"><cq-icon name="sparkle" [size]="14" /> Welcome</a>
          <a routerLink="/builder" routerLinkActive="is-on" (click)="navOpen.set(false)"><cq-icon name="grid" [size]="14" /> My dashboard</a>
          <a routerLink="/widgets" [routerLinkActiveOptions]="{ paths: 'exact', queryParams: 'ignored', matrixParams: 'ignored', fragment: 'ignored' }" routerLinkActive="is-on" (click)="navOpen.set(false)"><cq-icon name="dashboard" [size]="14" /> Widget dashboard</a>
        </nav>
        <p class="nav-head">Widgets by lens</p>
        <nav class="nav">
          @for (c of categories; track c) {
            <a routerLink="/widgets" [queryParams]="{ lens: c }" (click)="navOpen.set(false)"><cq-icon [name]="lensIcon[c]" [size]="14" /> {{ c }}</a>
          }
        </nav>
        <span class="side-spacer"></span>
        <nav class="nav">
          <a routerLink="/login"><cq-icon name="logout" [size]="14" /> Log out</a>
        </nav>
      </aside>
      <div class="scrim" (click)="navOpen.set(false)"></div>

      <div class="main">
        <header class="top">
          <button class="cq-btn is-icon menu" (click)="navOpen.set(true)" aria-label="Open menu"><cq-icon name="menu" [size]="16" /></button>
          <span class="spacer"></span>
          <span class="tag">Administrator</span>
        </header>
        <main class="content">
          <router-outlet />
        </main>
      </div>
      <cq-detail-drawer />
    </div>
  `,
  styles: [`
    :host { display: block; }
    .shell {
      min-height: 100dvh; display: grid; grid-template-columns: var(--cq-sidebar-w) minmax(0, 1fr);
      background-color: var(--cq-bg); color: var(--cq-text); font: var(--cq-text-body);
      background-image:
        var(--cq-aurora-1), var(--cq-aurora-2), var(--cq-aurora-3),
        linear-gradient(var(--cq-grid-line-major) 1px, transparent 1px),
        linear-gradient(90deg, var(--cq-grid-line-major) 1px, transparent 1px),
        linear-gradient(var(--cq-grid-line) 1px, transparent 1px),
        linear-gradient(90deg, var(--cq-grid-line) 1px, transparent 1px);
      background-size: 100% 100%, 100% 100%, 100% 100%, 120px 120px, 120px 120px, 24px 24px, 24px 24px;
      background-attachment: fixed;
    }
    .side {
      z-index: 2;
      position: sticky; top: 0; height: 100dvh; overflow-y: auto;
      display: flex; flex-direction: column; gap: 6px; padding: 28px 20px;
      background: var(--cq-sidebar);
      backdrop-filter: blur(var(--cq-blur-card, 18px)) saturate(130%);
      -webkit-backdrop-filter: blur(var(--cq-blur-card, 18px)) saturate(130%);
      border-right: 1px solid var(--cq-border);
    }
    .brand { display: flex; align-items: center; justify-content: space-between; margin-bottom: 36px; }
    .logo {
      width: 92px; height: 48px; background: var(--cq-text);
      -webkit-mask: url('/assets/logo.png') left center / contain no-repeat; mask: url('/assets/logo.png') left center / contain no-repeat;
    }
    .close { display: none; }
    .side-spacer { flex: 1; min-height: 24px; }
    .nav-head { margin: 18px 0 8px; font: var(--cq-text-label); letter-spacing: .1em; text-transform: uppercase; color: var(--cq-text); }
    .nav { display: flex; flex-direction: column; gap: 2px; }
    .nav a {
      display: flex; align-items: center; gap: 10px; padding: 8px 12px; border-radius: var(--cq-r-pill);
      font: var(--cq-text-small); font-weight: 500; letter-spacing: 0; text-transform: none; color: var(--cq-text-2); text-decoration: none;
      border: 1px solid transparent;
    }
    .nav a:hover { color: var(--cq-text); background: var(--cq-surface-2); }
    .nav a.is-on { color: var(--cq-text); border-color: var(--cq-border-strong); background: var(--cq-surface-3); }
    .nav a:focus-visible { outline: 2px solid var(--cq-accent); outline-offset: 1px; }

    .main { position: relative; z-index: 1; min-width: 0; display: flex; flex-direction: column; }
    .top { display: flex; align-items: center; gap: 10px; height: var(--cq-topbar-h); padding: 0 28px; }
    .spacer { flex: 1; }
    .menu { display: none; }
    .tag {
      font: var(--cq-text-data); letter-spacing: .1em; text-transform: uppercase; color: var(--cq-text);
      padding: 6px 10px; border: 1px solid var(--cq-border-strong); border-radius: var(--cq-r-chip);
    }
    .content { min-width: 0; padding: 0 28px 40px; }
    .scrim { display: none; }

    @media (max-width: 899px) {
      .shell { grid-template-columns: minmax(0, 1fr); }
      .side {
        position: fixed; z-index: 70; inset: 0 auto 0 0; width: min(280px, 86vw);
        transform: translateX(-102%); transition: transform var(--cq-d-base) var(--cq-ease);
      }
      .nav-open .side { transform: none; box-shadow: 0 30px 80px -20px rgba(0, 0, 0, .7); }
      .nav-open .scrim { display: block; position: fixed; inset: 0; z-index: 65; background: rgba(0, 0, 0, .55); }
      .close, .menu { display: inline-flex; }
      .top { padding: 0 16px; }
      .content { padding: 0 16px 32px; }
    }
    @media (prefers-reduced-motion: reduce) { .side { transition: none; } }
  `],
})
export class ShellComponent {
  protected readonly navOpen = signal(false);
  protected readonly categories = CATEGORIES;
  protected readonly lensIcon: Record<string, string> = { Executive: 'gauge', Threat: 'radar', Posture: 'shield', Remediation: 'wrench' };


}
