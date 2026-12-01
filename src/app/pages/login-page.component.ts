import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { Router } from '@angular/router';
import { CyqIconComponent } from '../ui/cyq-icon.component';
import { GridGlowComponent } from '../shell/grid-glow.component';

/**
 * Sign-in screen (Figma frame labelled "welcome"; the two frames' names are swapped in the file):
 * a card on the graph-sheet canvas, the particle-head illustration on the left, the form on the right.
 * There is no backend here: signing in opens the welcome screen.
 */
@Component({
  selector: 'cq-login-page',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CyqIconComponent, GridGlowComponent],
  template: `
    <div class="cq-app page">
      <cq-grid-glow />
      <div class="card">
        <section class="art">
          <span class="logo" role="img" aria-label="CyQ"></span>
          <div class="art-copy">
            <p class="kicker">Welcome to</p>
            <h1>CyQ Cyber Quotient portal</h1>
            <p class="lede">Measure your security posture, see where to focus, and track every gap to closure.</p>
            <span class="bars" aria-hidden="true"><i></i><i></i><i></i></span>
          </div>
        </section>

        <form class="form" (submit)="signIn($event)">
          <p class="cq-label">Welcome</p>
          <p class="sub">Sign in to open your dashboard</p>

          <label class="field">
            <span class="cq-label">Email</span>
            <input type="email" name="email" autocomplete="username" placeholder="name@company.com" />
          </label>
          <label class="field">
            <span class="cq-label">Password</span>
            <input type="password" name="password" autocomplete="current-password" placeholder="••••••••" />
          </label>
          <label class="remember"><input type="checkbox" name="remember" /> Remember me</label>

          <button type="submit" class="go"><cq-icon name="arrow-up-right" [size]="14" /> Sign in</button>
        </form>
      </div>
    </div>
  `,
  styles: [`
    :host { display: block; }
    .page {
      position: relative; min-height: 100dvh; display: grid; place-items: center; padding: 32px 16px;
      background-color: var(--cq-bg); color: var(--cq-text); font: var(--cq-text-body);
      background-image:
        linear-gradient(var(--cq-grid-line-major) 1px, transparent 1px),
        linear-gradient(90deg, var(--cq-grid-line-major) 1px, transparent 1px),
        linear-gradient(var(--cq-grid-line) 1px, transparent 1px),
        linear-gradient(90deg, var(--cq-grid-line) 1px, transparent 1px);
      background-size: 160px 160px, 160px 160px, 32px 32px, 32px 32px;
      background-attachment: fixed;
    }
    .card {
      position: relative; z-index: 1; width: min(920px, 100%); display: grid; grid-template-columns: 1.15fr 1fr;
      border: 1px solid var(--cq-border-strong); border-radius: var(--cq-r-card); overflow: hidden;
      background: var(--cq-surface-solid); box-shadow: 0 40px 90px -40px rgba(0, 0, 0, .9);
    }
    .art {
      position: relative; min-height: 420px; display: flex; flex-direction: column; justify-content: space-between; padding: 28px;
      background: var(--cq-sidebar); border-right: 1px solid var(--cq-border); overflow: hidden; isolation: isolate;
    }
    .art::before {
      content: ''; position: absolute; inset: 0; z-index: -1;
      background: url('/assets/art/head.jpg') 62% 30% / cover no-repeat;
      mix-blend-mode: screen; opacity: .55;
      -webkit-mask-image: linear-gradient(180deg, #000 0%, #000 45%, transparent 92%);
      mask-image: linear-gradient(180deg, #000 0%, #000 45%, transparent 92%);
    }
    .logo {
      width: 84px; height: 44px; background: var(--cq-text);
      -webkit-mask: url('/assets/logo.png') left center / contain no-repeat; mask: url('/assets/logo.png') left center / contain no-repeat;
    }
    .kicker, h1 { margin: 0; font: var(--cq-text-label); font-size: 15px; letter-spacing: .1em; text-transform: uppercase; }
    .kicker { color: var(--cq-text); }
    h1 { color: var(--cq-accent); margin-top: 4px; }
    .lede { margin: 10px 0 0; max-width: 34ch; color: var(--cq-text-2); font: var(--cq-text-small); }
    .bars { display: flex; gap: 6px; margin-top: 14px; }
    .bars i { height: 3px; width: 56px; background: var(--cq-accent); }
    .bars i:nth-child(2) { background: var(--cq-accent-2); width: 36px; }
    .bars i:nth-child(3) { background: var(--cq-critical); width: 22px; }

    .form { display: flex; flex-direction: column; gap: 14px; padding: 36px 32px; justify-content: center; }
    .form > .cq-label { color: var(--cq-text); font-size: 14px; }
    .sub { margin: -8px 0 6px; color: var(--cq-text-3); font: var(--cq-text-small); }
    .field { display: grid; gap: 6px; }
    .field input {
      height: 38px; padding: 0 12px; border-radius: var(--cq-r-chip); border: 1px solid var(--cq-border-strong);
      background: var(--cq-text); color: var(--cq-text-inverse); font: var(--cq-text-body); outline: 0;
    }
    .field input:focus { box-shadow: 0 0 0 2px var(--cq-accent); }
    .remember { display: inline-flex; align-items: center; gap: 8px; color: var(--cq-text-2); font: var(--cq-text-small); }
    .remember input { accent-color: var(--cq-accent); }
    .go {
      margin-top: 6px; height: 40px; display: inline-flex; align-items: center; justify-content: center; gap: 8px; cursor: pointer;
      border: 0; border-radius: var(--cq-r-chip); background: var(--cq-accent); color: var(--cq-text-inverse);
      font: var(--cq-text-label); font-size: 12px; letter-spacing: .12em; text-transform: uppercase;
    }
    .go:hover { background: var(--cq-accent-3); }
    .go:focus-visible { outline: 2px solid var(--cq-text); outline-offset: 2px; }

    @media (max-width: 720px) {
      .card { grid-template-columns: 1fr; }
      .art { min-height: 260px; border-right: 0; border-bottom: 1px solid var(--cq-border); }
      .form { padding: 24px 20px; }
    }
  `],
})
export class LoginPageComponent {
  private readonly router = inject(Router);

  protected signIn(e: Event): void {
    e.preventDefault();
    this.router.navigate(['/welcome']);
  }
}
