import { ChangeDetectionStrategy, Component } from '@angular/core';

/**
 * Single ambient grid layer: diagonal drift (seamless) + a slow blue shine sweep left → right.
 */
@Component({
  selector: 'cq-grid-field',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: ``,
  styles: [`
    :host {
      --cq-grid-cell: 32px;
      position: fixed;
      inset: 0;
      z-index: 0;
      pointer-events: none;
      overflow: hidden;
      background-color: transparent;
      background-image:
        linear-gradient(var(--cq-grid-line) 1px, transparent 1px),
        linear-gradient(90deg, var(--cq-grid-line) 1px, transparent 1px);
      background-size: var(--cq-grid-cell) var(--cq-grid-cell);
      background-position: 0 0;
      animation: cq-grid-drift var(--cq-grid-drift-dur, 32s) linear infinite;
    }
    :host::after {
      content: "";
      position: absolute;
      top: -25%;
      left: 0;
      width: min(55vw, 720px);
      height: 150%;
      background: linear-gradient(
        90deg,
        transparent 0%,
        color-mix(in srgb, var(--cq-accent) 6%, transparent) 38%,
        color-mix(in srgb, var(--cq-accent-3) 14%, transparent) 50%,
        color-mix(in srgb, var(--cq-accent) 6%, transparent) 62%,
        transparent 100%
      );
      opacity: 0;
      transform: translate3d(-120%, 0, 0);
      animation: cq-grid-shine var(--cq-grid-shine-dur, 14s) ease-in-out infinite;
      mix-blend-mode: screen;
      will-change: transform, opacity;
    }
    @keyframes cq-grid-drift {
      to { background-position: var(--cq-grid-cell) var(--cq-grid-cell); }
    }
    @keyframes cq-grid-shine {
      0%, 68% { opacity: 0; transform: translate3d(-115%, 0, 0); }
      72% { opacity: .22; transform: translate3d(-70%, 0, 0); }
      82% { opacity: .38; transform: translate3d(35%, 0, 0); }
      90% { opacity: .22; transform: translate3d(95%, 0, 0); }
      94%, 100% { opacity: 0; transform: translate3d(115%, 0, 0); }
    }
    @media (prefers-reduced-motion: reduce) {
      :host, :host::after { animation: none; }
      :host::after { display: none; }
    }
  `],
})
export class GridFieldComponent {}