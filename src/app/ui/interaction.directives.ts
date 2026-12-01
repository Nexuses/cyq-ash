import { AfterViewInit, Directive, ElementRef, Input, NgZone, OnChanges, OnDestroy, inject } from '@angular/core';

const reducedMotion = () => typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches;

/** Sets --mx/--my on the host so `.cq-card::before` renders a cursor spotlight. */
@Directive({ selector: '[cqSpotlight]', standalone: true })
export class SpotlightDirective implements AfterViewInit, OnDestroy {
  private readonly el = inject(ElementRef<HTMLElement>);
  private readonly zone = inject(NgZone);
  private off?: () => void;

  ngAfterViewInit(): void {
    const node = this.el.nativeElement as HTMLElement;
    const move = (e: PointerEvent) => {
      const r = node.getBoundingClientRect();
      node.style.setProperty('--mx', `${e.clientX - r.left}px`);
      node.style.setProperty('--my', `${e.clientY - r.top}px`);
    };
    this.zone.runOutsideAngular(() => node.addEventListener('pointermove', move, { passive: true }));
    this.off = () => node.removeEventListener('pointermove', move);
  }

  ngOnDestroy(): void { this.off?.(); }
}

/** Counts a number up from 0 on first render (and animates between later values). */
@Directive({ selector: '[cqCountUp]', standalone: true })
export class CountUpDirective implements OnChanges, OnDestroy {
  @Input('cqCountUp') value = 0;
  @Input() decimals = 0;
  @Input() prefix = '';
  @Input() suffix = '';
  @Input() duration = 1100;

  private readonly el = inject(ElementRef<HTMLElement>);
  private readonly zone = inject(NgZone);
  private current = 0;
  private raf = 0;

  ngOnChanges(): void {
    const target = Number(this.value) || 0;
    cancelAnimationFrame(this.raf);
    if (reducedMotion()) { this.paint(target); this.current = target; return; }
    const from = this.current;
    const start = performance.now();
    this.zone.runOutsideAngular(() => {
      const step = (now: number) => {
        const t = Math.min(1, (now - start) / this.duration);
        const eased = 1 - Math.pow(1 - t, 3);
        this.paint(from + (target - from) * eased);
        if (t < 1) this.raf = requestAnimationFrame(step); else this.current = target;
      };
      this.raf = requestAnimationFrame(step);
    });
  }

  ngOnDestroy(): void { cancelAnimationFrame(this.raf); }

  private paint(v: number): void {
    const text = v.toLocaleString('en-US', { minimumFractionDigits: this.decimals, maximumFractionDigits: this.decimals });
    (this.el.nativeElement as HTMLElement).textContent = `${this.prefix}${text}${this.suffix}`;
  }
}

/** Subtle 3D tilt toward the cursor. */
@Directive({ selector: '[cqTilt]', standalone: true })
export class TiltDirective implements AfterViewInit, OnDestroy {
  @Input() tiltMax = 5;
  private readonly el = inject(ElementRef<HTMLElement>);
  private readonly zone = inject(NgZone);
  private off?: () => void;

  ngAfterViewInit(): void {
    if (reducedMotion()) return;
    const node = this.el.nativeElement as HTMLElement;
    node.style.transition = 'transform 400ms cubic-bezier(.2,.8,.2,1)';
    const move = (e: PointerEvent) => {
      const r = node.getBoundingClientRect();
      const x = (e.clientX - r.left) / r.width - .5;
      const y = (e.clientY - r.top) / r.height - .5;
      node.style.transform = `perspective(900px) rotateX(${(-y * this.tiltMax).toFixed(2)}deg) rotateY(${(x * this.tiltMax).toFixed(2)}deg)`;
      node.style.setProperty('--tx', `${(x * 2).toFixed(3)}`);
      node.style.setProperty('--ty', `${(y * 2).toFixed(3)}`);
    };
    const leave = () => { node.style.transform = ''; node.style.setProperty('--tx', '0'); node.style.setProperty('--ty', '0'); };
    this.zone.runOutsideAngular(() => {
      node.addEventListener('pointermove', move, { passive: true });
      node.addEventListener('pointerleave', leave);
    });
    this.off = () => { node.removeEventListener('pointermove', move); node.removeEventListener('pointerleave', leave); };
  }

  ngOnDestroy(): void { this.off?.(); }
}
