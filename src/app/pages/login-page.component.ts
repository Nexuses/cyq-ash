import { AfterViewInit, ChangeDetectionStrategy, Component, ElementRef, inject, viewChild } from '@angular/core';
import { Router } from '@angular/router';
import { CyqIconComponent } from '../ui/cyq-icon.component';

/**
 * Sign-in: full-screen looped video and a single centred glass card (logo, welcome, form).
 * No backend — signing in opens the welcome screen.
 */
@Component({
  selector: 'cq-login-page',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CyqIconComponent],
  template: `
    <div class="cq-app page">
      <video #bgVideo class="bg-video" autoplay muted loop playsinline aria-hidden="true">
        <source src="https://design-asset-management.s3.us-east-1.amazonaws.com/projects/6b2a76983cf55678f9b12d68/folders/root/1797945574679-login-video.mp4" type="video/mp4" />
      </video>
      <div class="veil" aria-hidden="true"></div>

      <div class="stack">
        <div class="card">
          <img class="brand" src="/assets/login-logo.png" width="112" height="56" alt="CyQ" />
          <p class="welcome">Welcome to CyQ</p>

          <form class="form" (submit)="signIn($event)">
            <p class="hint">Sign in to open your dashboard</p>

            <label class="field">
              <span class="lbl">Email</span>
              <input type="email" name="email" autocomplete="username" placeholder="name@company.com" />
            </label>
            <label class="field">
              <span class="lbl">Password</span>
              <input type="password" name="password" autocomplete="current-password" placeholder="••••••••" />
            </label>
            <label class="remember"><input type="checkbox" name="remember" /> Remember me</label>

            <button type="submit" class="go"><cq-icon name="arrow-up-right" [size]="14" /> Sign in</button>
          </form>
        </div>
      </div>
    </div>
  `,
  styles: [`
    :host { display: block; }
    .page {
      position: relative;
      min-height: 100dvh;
      display: grid;
      place-items: center;
      padding: 32px 20px;
      overflow: hidden;
      color: var(--cq-text);
      font: var(--cq-text-body);
      background: var(--cq-bg);
    }
    .bg-video {
      position: fixed;
      inset: 0;
      width: 100%;
      height: 100%;
      object-fit: cover;
      z-index: 0;
      pointer-events: none;
    }
    .veil {
      position: fixed;
      inset: 0;
      z-index: 1;
      pointer-events: none;
      background: color-mix(in srgb, var(--cq-bg) 42%, transparent);
    }
    .stack {
      position: relative;
      z-index: 2;
      display: flex;
      flex-direction: column;
      align-items: center;
      text-align: center;
      width: min(420px, 100%);
      gap: 0;
    }
    .card {
      width: 100%;
      padding: 32px 28px 28px;
      border-radius: var(--cq-r-card);
      border: 1px solid color-mix(in srgb, var(--cq-border-strong) 65%, transparent);
      background: color-mix(in srgb, var(--cq-bg-elev) 30%, transparent);
      backdrop-filter: blur(14px) saturate(130%);
      -webkit-backdrop-filter: blur(14px) saturate(130%);
      box-shadow: 0 24px 64px -28px rgba(0, 0, 0, .55);
      color: #fff;
    }
    .brand {
      display: block;
      width: min(112px, 42vw);
      height: auto;
      margin: 0 auto 8px;
      object-fit: contain;
      filter: drop-shadow(0 6px 18px rgba(0, 0, 0, .3));
    }
    .welcome {
      margin: 0 0 6px;
      font: 600 clamp(26px, 5.2vw, 34px)/1.15 var(--cq-font-sans);
      letter-spacing: -.02em;
      color: #fff;
      text-align: center;
    }
    .form { display: flex; flex-direction: column; gap: 14px; text-align: left; }
    .hint { margin: 0 0 2px; color: #fff; font: var(--cq-text-small); text-align: center; }
    .field { display: grid; gap: 6px; }
    .lbl {
      font: var(--cq-text-label);
      letter-spacing: .08em;
      text-transform: uppercase;
      color: #fff;
    }
    .field input {
      height: 40px;
      padding: 0 12px;
      border-radius: var(--cq-r-chip);
      border: 1px solid color-mix(in srgb, #fff 28%, transparent);
      background: color-mix(in srgb, #000 35%, transparent);
      color: #fff;
      font: var(--cq-text-body);
      outline: 0;
    }
    .field input::placeholder { color: color-mix(in srgb, #fff 55%, transparent); }
    .field input:focus { box-shadow: 0 0 0 2px var(--cq-accent); border-color: var(--cq-accent); }
    .remember {
      display: inline-flex;
      align-items: center;
      gap: 8px;
      color: #fff;
      font: var(--cq-text-small);
    }
    .remember input { accent-color: var(--cq-accent); }
    .go {
      margin-top: 4px;
      height: 42px;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      gap: 8px;
      cursor: pointer;
      border: 0;
      border-radius: var(--cq-r-chip);
      background: var(--cq-accent);
      color: #fff;
      font: var(--cq-text-label);
      font-size: 12px;
      letter-spacing: .12em;
      text-transform: uppercase;
    }
    .go cq-icon { color: #fff; }
    .go:hover { background: var(--cq-accent-strong); color: #fff; }
    .go:focus-visible { outline: 2px solid #fff; outline-offset: 2px; }

    @media (prefers-reduced-motion: reduce) {
      .bg-video { display: none; }
      .page { background: var(--cq-bg); }
    }
  `],
})
export class LoginPageComponent implements AfterViewInit {
  private readonly router = inject(Router);
  private readonly bgVideo = viewChild<ElementRef<HTMLVideoElement>>('bgVideo');

  /** Slower ambient loop — 75% of normal speed. */
  private static readonly VIDEO_RATE = 0.75;

  ngAfterViewInit(): void {
    const v = this.bgVideo()?.nativeElement;
    if (!v) return;
    const apply = () => { v.playbackRate = LoginPageComponent.VIDEO_RATE; };
    apply();
    v.addEventListener('loadedmetadata', apply, { once: true });
  }

  protected signIn(e: Event): void {
    e.preventDefault();
    this.router.navigate(['/welcome']);
  }
}