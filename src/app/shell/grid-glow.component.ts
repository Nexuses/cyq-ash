import { ChangeDetectionStrategy, Component, ElementRef, NgZone, OnDestroy, OnInit, inject } from '@angular/core';

/**
 * A faint light that follows the cursor across the background grid: the same grid lines, a little
 * brighter, revealed through a soft circle at the pointer. Fixed behind the content, no pointer events.
 * Hidden on touch screens. Runs outside Angular change detection, one style write per frame at most.
 */
@Component({
  selector: 'cq-grid-glow',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: ``,
  styles: [`
    :host {
      --mx: -400px; --my: -400px;
      position: fixed; inset: 0; z-index: 0; pointer-events: none;
      opacity: 0; transition: opacity 600ms var(--cq-ease);
      background-image:
        linear-gradient(var(--cq-grid-glow) 1px, transparent 1px),
        linear-gradient(90deg, var(--cq-grid-glow) 1px, transparent 1px),
        radial-gradient(circle 180px at var(--mx) var(--my), var(--cq-grid-glow-wash), transparent 70%);
      background-size: 32px 32px, 32px 32px, 100% 100%;
      -webkit-mask-image: radial-gradient(circle 220px at var(--mx) var(--my), #000 0%, rgba(0, 0, 0, .35) 45%, transparent 100%);
      mask-image: radial-gradient(circle 220px at var(--mx) var(--my), #000 0%, rgba(0, 0, 0, .35) 45%, transparent 100%);
    }
    :host(.on) { opacity: 1; }
    @media (hover: none), (pointer: coarse) { :host { display: none; } }
    @media (prefers-reduced-motion: reduce) { :host { transition: none; } }
  `],
})
export class GridGlowComponent implements OnInit, OnDestroy {
  private readonly el = inject(ElementRef<HTMLElement>).nativeElement as HTMLElement;
  private readonly zone = inject(NgZone);
  private frame = 0;
  private x = 0;
  private y = 0;

  private readonly onMove = (e: PointerEvent) => {
    if (e.pointerType === 'touch') return;
    this.x = e.clientX;
    this.y = e.clientY;
    if (!this.frame) this.frame = requestAnimationFrame(this.paint);
  };
  private readonly onLeave = () => this.el.classList.remove('on');
  private readonly paint = () => {
    this.frame = 0;
    this.el.style.setProperty('--mx', `${this.x}px`);
    this.el.style.setProperty('--my', `${this.y}px`);
    this.el.classList.add('on');
  };

  ngOnInit(): void {
    this.zone.runOutsideAngular(() => {
      window.addEventListener('pointermove', this.onMove, { passive: true });
      document.documentElement.addEventListener('pointerleave', this.onLeave);
    });
  }

  ngOnDestroy(): void {
    window.removeEventListener('pointermove', this.onMove);
    document.documentElement.removeEventListener('pointerleave', this.onLeave);
    cancelAnimationFrame(this.frame);
  }
}
