import { ChangeDetectionStrategy, Component, ElementRef, NgZone, OnDestroy, OnInit, inject } from '@angular/core';

/**
 * Fixed, cursor-reactive backdrop: three slow-drifting glow blobs that lean toward the
 * pointer, a faint grid that fades out at the edges, and a soft light that follows the cursor.
 * Static when the user prefers reduced motion.
 */
@Component({
  selector: 'cq-ambient-background',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="grid"></div>
    <div class="blob b1"></div>
    <div class="blob b2"></div>
    <div class="blob b3"></div>
    <div class="cursor-light"></div>
    <div class="noise"></div>
  `,
  styles: [`
    :host {
      position: fixed; inset: 0; z-index: 0; pointer-events: none; overflow: hidden;
      background: var(--cq-bg);
      --px: 0; --py: 0; --cx: 50vw; --cy: 30vh;
      transition: background-color var(--cq-d-slow) var(--cq-ease);
    }
    .grid {
      position: absolute; inset: -2px;
      background-image:
        linear-gradient(var(--cq-grid-line) 1px, transparent 1px),
        linear-gradient(90deg, var(--cq-grid-line) 1px, transparent 1px);
      background-size: 44px 44px;
      mask-image: radial-gradient(80% 70% at 50% 30%, #000 30%, transparent 85%);
      -webkit-mask-image: radial-gradient(80% 70% at 50% 30%, #000 30%, transparent 85%);
      transform: translate(calc(var(--px) * -10px), calc(var(--py) * -10px));
      transition: transform 900ms var(--cq-ease);
    }
    .blob {
      position: absolute; border-radius: 50%; filter: blur(80px);
      will-change: transform;
      transition: transform 1600ms var(--cq-ease), background-color var(--cq-d-slow) var(--cq-ease);
    }
    .b1 { width: 46vmax; height: 46vmax; left: -10vmax; top: -18vmax; background: var(--cq-glow-1);
          transform: translate(calc(var(--px) * 40px), calc(var(--py) * 30px)); animation: drift1 26s ease-in-out infinite alternate; }
    .b2 { width: 38vmax; height: 38vmax; right: -12vmax; top: 18vh; background: var(--cq-glow-2);
          transform: translate(calc(var(--px) * -36px), calc(var(--py) * 24px)); animation: drift2 32s ease-in-out infinite alternate; }
    .b3 { width: 34vmax; height: 34vmax; left: 30vw; bottom: -20vmax; background: var(--cq-glow-3);
          transform: translate(calc(var(--px) * 24px), calc(var(--py) * -30px)); animation: drift3 28s ease-in-out infinite alternate; }
    @keyframes drift1 { to { translate: 6vw 4vh; scale: 1.08; } }
    @keyframes drift2 { to { translate: -5vw 8vh; scale: .92; } }
    @keyframes drift3 { to { translate: 4vw -6vh; scale: 1.1; } }
    .cursor-light {
      position: absolute; width: 520px; height: 520px; left: 0; top: 0; border-radius: 50%;
      background: radial-gradient(closest-side, var(--cq-accent-soft), transparent 70%);
      transform: translate(calc(var(--cx) - 260px), calc(var(--cy) - 260px));
      transition: transform 500ms var(--cq-ease);
      opacity: .9;
    }
    .noise {
      position: absolute; inset: 0; opacity: .035; mix-blend-mode: overlay;
      background-image: url("data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='140' height='140'><filter id='n'><feTurbulence type='fractalNoise' baseFrequency='.9' numOctaves='2' stitchTiles='stitch'/></filter><rect width='100%' height='100%' filter='url(%23n)'/></svg>");
    }
    @media (prefers-reduced-motion: reduce) {
      .blob { animation: none; }
      .cursor-light { display: none; }
    }
    @media (hover: none) { .cursor-light { display: none; } }
  `],
})
export class AmbientBackgroundComponent implements OnInit, OnDestroy {
  private readonly host = inject(ElementRef<HTMLElement>);
  private readonly zone = inject(NgZone);
  private raf = 0;
  private off?: () => void;

  ngOnInit(): void {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const el = this.host.nativeElement as HTMLElement;
    let x = 0, y = 0;
    const onMove = (e: PointerEvent) => {
      x = e.clientX; y = e.clientY;
      if (this.raf) return;
      this.raf = requestAnimationFrame(() => {
        this.raf = 0;
        el.style.setProperty('--cx', `${x}px`);
        el.style.setProperty('--cy', `${y}px`);
        el.style.setProperty('--px', ((x / innerWidth) - .5).toFixed(3));
        el.style.setProperty('--py', ((y / innerHeight) - .5).toFixed(3));
      });
    };
    this.zone.runOutsideAngular(() => addEventListener('pointermove', onMove, { passive: true }));
    this.off = () => removeEventListener('pointermove', onMove);
  }

  ngOnDestroy(): void {
    this.off?.();
    cancelAnimationFrame(this.raf);
  }
}
