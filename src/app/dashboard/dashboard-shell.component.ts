import { ChangeDetectionStrategy, Component, HostListener, OnDestroy, OnInit, computed, inject, signal } from '@angular/core';
import { NavigationEnd, Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { toSignal } from '@angular/core/rxjs-interop';
import { filter, map } from 'rxjs';
import { AmbientBackgroundComponent } from '../ui/ambient-background.component';
import { CyqIconComponent } from '../ui/cyq-icon.component';
import { ThemeService } from '../core/theme.service';
import { ALL, DOMAIN_META, DashboardDataService } from '../core/dashboard-data.service';
import { DashboardUiService } from '../core/dashboard-ui.service';
import { DetailDrawerComponent } from './widgets/detail-drawer.component';

@Component({
  selector: 'cq-dashboard-shell',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterOutlet, RouterLink, RouterLinkActive, AmbientBackgroundComponent, CyqIconComponent, DetailDrawerComponent],
  template: `
    <cq-ambient-background />

    <div class="cq-app shell" [class.nav-open]="ui.navOpen()">
      <!-- Sidebar -->
      <aside class="cq-side" aria-label="Primary">
        <div class="brand">
          <span class="logo" role="img" aria-label="CyQ"></span>
          <span class="brand-text"><small>Cyber Quotient console</small></span>
          <button class="cq-btn is-icon close-nav cq-anim-host" (click)="ui.navOpen.set(false)" aria-label="Close menu"><cq-icon name="close" [size]="16" /></button>
        </div>

        <nav>
          <p class="cq-label nav-label">General</p>
          @for (item of nav; track item.label) {
            <a class="cq-nav cq-anim-host" [routerLink]="item.link ?? null" routerLinkActive="is-active" [routerLinkActiveOptions]="{ exact: true }" ariaCurrentWhenActive="page" (click)="ui.navOpen.set(false)">
              <cq-icon [name]="item.icon" [size]="18" />
              <span>{{ item.label }}</span>
              @if (item.badge) { <span class="cq-nav-badge">{{ item.badge }}</span> }
            </a>
          }

          @if (onDashboard1()) {
          <p class="cq-label nav-label">Domains</p>
          <button class="cq-nav cq-anim-host" [class.is-active]="data.scope() === ALL" (click)="pick(ALL)">
            <cq-icon name="layers" [size]="18" /><span>All domains</span><span class="count">{{ data.gaps.length }}</span>
          </button>
          @for (d of domainNav(); track d.domain) {
            <button class="cq-nav cq-anim-host" [class.is-active]="data.scope() === d.domain" (click)="pick(d.domain)">
              <cq-icon [name]="d.icon" [size]="18" /><span>{{ d.domain }}</span><span class="count">{{ d.openGaps }}</span>
            </button>
          }
          }
        </nav>

        <!-- Posture snapshot: live CyQ score from the dataset -->
        <a class="side-card cq-anim-host" routerLink="/" (click)="ui.navOpen.set(false)" [attr.aria-label]="'CyQ score ' + data.cyq.score + ' of 100. Open Dashboard 1'">
          <span class="sc-ring" [style.--p]="data.cyq.score" [style.--t]="data.cyq.target"><b>{{ data.cyq.score }}</b></span>
          <div>
            <strong>CyQ score</strong>
            <small>{{ data.cyq.status }} · reachable {{ data.cyq.target }}</small>
          </div>
        </a>
      </aside>
      <div class="scrim" (click)="ui.navOpen.set(false)"></div>

      <!-- Main column -->
      <div class="main">
        <header class="topbar">
          <button class="cq-btn is-icon menu-btn cq-anim-host" (click)="ui.navOpen.set(true)" aria-label="Open menu"><cq-icon name="menu" [size]="16" /></button>

          <label class="search cq-anim-host">
            <cq-icon name="search" [size]="16" />
            <input type="search" placeholder="Search gaps, controls, technologies…" [value]="query()" (input)="query.set($any($event.target).value)" (keydown.enter)="runSearch()" aria-label="Search gaps" />
            <kbd>⌘K</kbd>
          </label>

          <div class="top-actions">
            @if (onDashboard1()) {
            <label class="scope-select cq-anim-host">
              <cq-icon name="filter" [size]="16" />
              <select [value]="data.scope()" (change)="pick($any($event.target).value)" aria-label="Scope">
                <option [value]="ALL">{{ ALL }}</option>
                @for (d of data.domains; track d) { <option [value]="d">{{ d }}</option> }
              </select>
              <cq-icon name="chevron-down" [size]="14" />
            </label>
            }

            <button class="cq-btn is-icon theme-btn cq-anim-host" (click)="theme.toggle()" [attr.aria-label]="theme.theme() === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'" [title]="theme.theme() === 'dark' ? 'Light mode' : 'Dark mode'">
              @if (theme.theme() === 'dark') { <cq-icon name="sun" [size]="16" /> } @else { <cq-icon name="moon" [size]="16" /> }
            </button>
            <button class="cq-btn is-icon bell cq-anim-host" aria-label="Alerts: confirmed exploitable threats" (click)="openAlerts()">
              <cq-icon name="bell" [size]="16" />
              <span class="bell-badge">{{ actCount() }}</span>
            </button>
            <div class="avatar" title="Security Lead · Administrator">SL</div>
          </div>
        </header>

        <main class="content">
          <router-outlet />
        </main>
      </div>
    </div>

    <cq-detail-drawer />
  `,
  styles: [`
    :host { display: block; min-height: 100vh; }
    .shell { position: relative; z-index: 1; display: grid; grid-template-columns: var(--cq-sidebar-w) minmax(0, 1fr); min-height: 100vh; }

    /* Sidebar */
    .cq-side {
      position: sticky; top: 0; height: 100vh; overflow-y: auto; overflow-x: hidden; min-width: 0;
      display: flex; flex-direction: column; gap: var(--cq-s4);
      padding: var(--cq-s5) var(--cq-s4);
      border-right: 1px solid var(--cq-border);
      background: color-mix(in srgb, var(--cq-surface) 70%, transparent);
      backdrop-filter: blur(20px); -webkit-backdrop-filter: blur(20px);
    }
    .brand { display: flex; align-items: center; gap: 10px; padding: 0 6px 6px; }
    /* Client's original CyQ logo (assets/logo.png), unchanged in shape; masked so it takes the theme's text colour. */
    .logo {
      display: block; flex: none; width: 56px; height: 38px; color: var(--cq-text);
      background: currentColor;
      -webkit-mask: url('/assets/logo.png') center / contain no-repeat; mask: url('/assets/logo.png') center / contain no-repeat;
    }
    .brand-text { display: flex; flex-direction: column; line-height: 1.15; flex: 1; padding-top: 10px; }
    .brand-text small { font: var(--cq-text-small); color: var(--cq-text-3); }
    .close-nav { display: none; }
    nav { display: flex; flex-direction: column; gap: 2px; }
    .nav-label { padding: var(--cq-s4) 10px var(--cq-s2); }
    .cq-nav {
      display: flex; align-items: center; gap: 10px; width: 100%;
      min-height: 38px; padding: 0 10px; border: 0; border-radius: 12px;
      background: transparent; color: var(--cq-text-2); text-decoration: none; text-align: left;
      font: 500 13px/1.2 var(--cq-font-sans); cursor: pointer;
      transition: background-color var(--cq-d-fast) var(--cq-ease), color var(--cq-d-fast) var(--cq-ease);
    }
    .cq-nav span:first-of-type { flex: 1; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
    .cq-nav:hover { background: var(--cq-surface-2); color: var(--cq-text); }
    .cq-nav.is-active { background: var(--cq-surface-3); color: var(--cq-text); box-shadow: inset 0 0 0 1px var(--cq-border); }
    .cq-nav.is-active cq-icon { color: var(--cq-accent); }
    .cq-nav:focus-visible { outline: 2px solid var(--cq-accent); outline-offset: -2px; }
    .cq-nav-badge.neutral { background: var(--cq-accent-soft); color: var(--cq-accent); }
    .cq-nav-badge { font: var(--cq-text-data); font-weight: 700; padding: 2px 7px; border-radius: 999px; background: var(--cq-critical-soft); color: var(--cq-critical); }
    .count { font: var(--cq-text-data); color: var(--cq-text-3); }
    .side-card {
      margin-top: auto; padding: var(--cq-s4); border-radius: 16px; text-decoration: none;
      display: grid; grid-template-columns: auto 1fr; gap: 12px; align-items: center;
      background: linear-gradient(160deg, var(--cq-accent-soft), transparent 70%), var(--cq-surface-2);
      border: 1px solid var(--cq-border); color: var(--cq-accent);
    }
    .side-card strong { display: block; color: var(--cq-text); font: var(--cq-text-title); }
    .side-card small { color: var(--cq-text-3); font: var(--cq-text-small); }
    .side-card:hover { border-color: var(--cq-border-strong); }
    .side-card:focus-visible { outline: 2px solid var(--cq-accent); outline-offset: 2px; }
    /* Score ring: filled to the score, faint arc to the reachable target. */
    .sc-ring {
      width: 44px; height: 44px; border-radius: 50%; display: grid; place-items: center; position: relative;
      background: conic-gradient(var(--cq-accent) calc(var(--p) * 1%), color-mix(in srgb, var(--cq-accent) 22%, transparent) 0 calc(var(--t) * 1%), var(--cq-surface-3) 0);
    }
    .sc-ring::before { content: ""; position: absolute; inset: 5px; border-radius: 50%; background: var(--cq-surface-solid); }
    .sc-ring b { position: relative; font: 700 14px/1 var(--cq-font-mono); color: var(--cq-text); }
    .scrim { display: none; }

    /* Top bar */
    .main { min-width: 0; display: flex; flex-direction: column; }
    .topbar {
      position: sticky; top: 0; z-index: 20;
      display: flex; align-items: center; gap: var(--cq-s3);
      height: var(--cq-topbar-h); padding: 0 var(--cq-s6);
      background: color-mix(in srgb, var(--cq-bg) 55%, transparent);
      backdrop-filter: blur(16px); -webkit-backdrop-filter: blur(16px);
      border-bottom: 1px solid var(--cq-border);
    }
    .menu-btn { display: none; height: 38px; width: 38px; }
    .search {
      flex: 1; max-width: 520px; display: flex; align-items: center; gap: 10px;
      height: 40px; padding: 0 12px 0 14px; border-radius: 999px;
      background: var(--cq-surface-2); border: 1px solid var(--cq-border); color: var(--cq-text-3);
      transition: border-color var(--cq-d-fast) var(--cq-ease), box-shadow var(--cq-d-fast) var(--cq-ease);
    }
    .search:focus-within { border-color: var(--cq-accent); box-shadow: 0 0 0 4px var(--cq-accent-soft); color: var(--cq-text); }
    .search input { flex: 1; min-width: 0; border: 0; outline: 0; background: transparent; color: var(--cq-text); font: var(--cq-text-body); }
    .search input::placeholder { color: var(--cq-text-3); }
    .search kbd { font: var(--cq-text-data); padding: 2px 6px; border-radius: 6px; border: 1px solid var(--cq-border); color: var(--cq-text-3); }
    .top-actions { margin-left: auto; display: flex; align-items: center; gap: var(--cq-s2); }
    .top-actions .cq-btn.is-icon { width: 40px; height: 40px; }
    .scope-select {
      position: relative; display: flex; align-items: center; gap: 8px;
      height: 40px; padding: 0 12px; border-radius: 999px;
      background: var(--cq-surface-2); border: 1px solid var(--cq-border); color: var(--cq-text-2);
    }
    .scope-select select { appearance: none; border: 0; outline: 0; background: transparent; color: var(--cq-text); font: 600 13px/1 var(--cq-font-sans); cursor: pointer; padding-right: 2px; max-width: 170px; }
    .scope-select select option { background: var(--cq-surface-solid); color: var(--cq-text); }
    .scope-select:focus-within { border-color: var(--cq-accent); }
    .bell { position: relative; }
    .bell-badge {
      position: absolute; top: -3px; right: -3px; min-width: 18px; height: 18px; padding: 0 4px;
      display: grid; place-items: center; border-radius: 999px;
      background: var(--cq-critical); color: #fff; font: 700 10px/1 var(--cq-font-mono);
      box-shadow: 0 0 0 2px var(--cq-bg);
    }
    .avatar {
      width: 40px; height: 40px; border-radius: 50%; display: grid; place-items: center;
      background: linear-gradient(135deg, var(--cq-accent), var(--cq-accent-2)); color: #fff;
      font: 700 13px/1 var(--cq-font-sans); box-shadow: 0 0 0 2px var(--cq-border-strong);
    }
    .content { padding: var(--cq-s6); min-width: 0; }

    /* Laptop: icon rail */
    @media (max-width: 1279px) and (min-width: 1024px) {
      .shell { grid-template-columns: 76px minmax(0, 1fr); }
      .cq-side { padding: var(--cq-s5) var(--cq-s3); align-items: center; }
      .brand-text, .nav-label, .cq-nav span, .side-card div { display: none; }
      .brand { padding: 0 0 6px; }
      .logo { width: 44px; height: 30px; }
      .cq-nav { justify-content: center; width: 48px; padding: 0; }
      .side-card { display: grid; place-items: center; grid-template-columns: 1fr; padding: 12px; }
    }
    /* Tablet + mobile: off-canvas drawer */
    @media (max-width: 1023px) {
      .shell { grid-template-columns: minmax(0, 1fr); }
      .cq-side {
        position: fixed; z-index: 60; left: 0; top: 0; width: min(300px, 86vw);
        transform: translateX(-105%); transition: transform var(--cq-d-slow) var(--cq-ease);
        background: var(--cq-surface-solid);
      }
      .shell.nav-open .cq-side { transform: none; box-shadow: 30px 0 60px -20px rgba(0,0,0,.5); }
      .scrim { display: block; position: fixed; inset: 0; z-index: 55; background: rgba(5,4,12,.5); opacity: 0; pointer-events: none; transition: opacity var(--cq-d-slow) var(--cq-ease); }
      .shell.nav-open .scrim { opacity: 1; pointer-events: auto; }
      .close-nav { display: inline-flex; }
      .menu-btn { display: inline-flex; }
      .topbar { padding: 0 var(--cq-s4); }
      .content { padding: var(--cq-s4); }
    }
    @media (max-width: 639px) {
      .search kbd, .avatar { display: none; }
      .scope-select { display: none; }
      .search { height: 38px; }
      .top-actions .cq-btn.is-icon { width: 38px; height: 38px; }
    }
  `],
})
export class DashboardShellComponent implements OnInit, OnDestroy {
  protected readonly ALL = ALL;
  protected readonly theme = inject(ThemeService);
  protected readonly data = inject(DashboardDataService);
  protected readonly ui = inject(DashboardUiService);
  protected readonly query = signal('');
  private readonly router = inject(Router);
  private readonly url = toSignal(this.router.events.pipe(filter(e => e instanceof NavigationEnd), map(() => this.router.url)), { initialValue: this.router.url });
  /** Domain scope + scope select only drive Dashboard 1. */
  protected readonly onDashboard1 = computed(() => this.url().split(/[?#]/)[0] === '/');

  protected readonly nav = [
    { label: 'Dashboard 1', icon: 'dashboard', link: '/' },
    { label: 'Dashboard 2', icon: 'grid', link: '/dashboard-2' },
    { label: 'Dashboard 3', icon: 'sparkle', link: '/dashboard-3' },
    { label: 'Threat exposure', icon: 'radar', badge: '' },
    { label: 'Open gaps', icon: 'target' },
    { label: 'Remediation', icon: 'wrench' },
    { label: 'Compliance', icon: 'shield' },
    { label: 'Reports', icon: 'book' },
  ] as Array<{ label: string; icon: string; active?: boolean; link?: string; badge?: string }>;

  protected readonly domainNav = computed(() => this.data.domainRows().map(d => ({ ...d, icon: DOMAIN_META[d.domain]?.icon ?? 'layers' })));
  protected readonly actCount = computed(() => this.data.verdicts().find(v => v.key === 'ACT')?.count ?? 0);

  ngOnInit(): void { document.body.classList.add('cq-body'); }
  ngOnDestroy(): void { document.body.classList.remove('cq-body'); }

  @HostListener('document:keydown', ['$event'])
  onKey(e: KeyboardEvent): void {
    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
      e.preventDefault();
      (document.querySelector('.search input') as HTMLInputElement | null)?.focus();
    }
    if (e.key === 'Escape') { this.ui.close(); this.ui.navOpen.set(false); }
  }

  protected pick(domain: string): void {
    this.data.setScope(domain);
    this.ui.navOpen.set(false);
  }

  protected runSearch(): void {
    const q = this.query().trim().toLowerCase();
    if (!q) return;
    const gaps = this.data.gapsWhere(g =>
      [g.id, g.techLabel, g.tech, g.configCategory, g.actionGuidance, g.domain].some(v => String(v ?? '').toLowerCase().includes(q)), 60);
    this.ui.open({ eyebrow: 'Search', title: `“${this.query().trim()}”`, subtitle: `${gaps.length} matching gaps in ${this.data.scope()}`, gaps });
  }

  protected openAlerts(): void {
    const gaps = this.data.gapsWhere(g => g.severity === 'Critical' && g.quadrant === 'qw', 40);
    this.ui.open({ eyebrow: 'Alerts', title: 'Critical quick wins', subtitle: `${this.actCount()} confirmed exploitable threats · ${gaps.length} critical gaps you can close this week`, gaps });
  }
}
