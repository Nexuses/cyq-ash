import { signal } from '@angular/core';

/* Dashboard 3 · group 4 shared helpers (tooltip + pass-rate bands). Presentation only; no data. */

export interface G4Tip { x: number; y: number; title: string; lines: string[]; below: boolean }

/**
 * Hover readout positioned absolutely inside the widget root (cards use backdrop blur layers,
 * so `position: fixed` is avoided). The root needs `position: relative`.
 */
export class G4TipCtl {
  readonly tip = signal<G4Tip | null>(null);
  show(e: PointerEvent | MouseEvent, root: HTMLElement | null, title: string, lines: string[]): void {
    if (!root) return;
    const r = root.getBoundingClientRect();
    const half = Math.min(120, r.width / 2);
    const x = Math.min(Math.max(e.clientX - r.left, half), Math.max(half, r.width - half));
    const y = e.clientY - r.top;
    this.tip.set({ x, y, title, lines, below: y < 90 });
  }
  hide(): void { this.tip.set(null); }
}

export const G4_TIP_STYLES = `
  .g4-tip {
    position: absolute; z-index: 30; pointer-events: none; max-width: min(280px, 92%);
    padding: 7px 10px; border-radius: var(--cq-r-inner); display: flex; flex-direction: column; gap: 2px;
    background: var(--cq-surface-solid); color: var(--cq-text-2);
    border: 1px solid var(--cq-border-strong); box-shadow: 0 12px 30px -10px rgba(0,0,0,.45);
    font: var(--cq-text-data); font-variant-numeric: tabular-nums;
    transform: translate(-50%, calc(-100% - 12px)); animation: cq-fade var(--cq-d-fast) var(--cq-ease);
  }
  .g4-tip.below { transform: translate(-50%, 16px); }
  .g4-tip strong { font: 600 12px/1.3 var(--cq-font-sans); color: var(--cq-text); }
`;

export const G4_BASE_STYLES = `
  :host { display: block; min-width: 0; height: 100%; }
  .root { position: relative; display: flex; flex-direction: column; gap: var(--cq-s3); min-width: 0; height: 100%; }
  .num { font-variant-numeric: tabular-nums; }
  button { font: inherit; color: inherit; }
  button:focus-visible, [tabindex]:focus-visible { outline: 2px solid var(--cq-accent); outline-offset: 2px; }
  .sp { flex: 1; }
  .more {
    align-self: flex-start; display: inline-flex; align-items: center; gap: 6px; height: 28px; padding: 0 12px;
    border-radius: var(--cq-r-pill); border: 1px dashed var(--cq-border-strong); background: transparent;
    color: var(--cq-text-2); font: var(--cq-text-small); cursor: pointer;
    transition: color var(--cq-d-fast) var(--cq-ease), background-color var(--cq-d-fast) var(--cq-ease);
  }
  .more:hover { color: var(--cq-text); background: var(--cq-surface-2); }
  .empty { padding: var(--cq-s5); text-align: center; color: var(--cq-text-3); font: var(--cq-text-small); margin: 0; }
  @media (prefers-reduced-motion: reduce) {
    *, *::before, *::after { animation-duration: 1ms !important; animation-delay: 0ms !important; transition-duration: 1ms !important; }
  }
`;

/** Pass-rate bands used to colour coverage meters (risk scale; 100% = good, 0% = critical). */
export interface G4Band { key: string; label: string; tone: string; test: (v: number) => boolean }
export const G4_BANDS: G4Band[] = [
  { key: 'full', label: '100%', tone: 'var(--cq-good)', test: v => v >= 100 },
  { key: 'strong', label: '67–99%', tone: 'var(--cq-low)', test: v => v >= 67 && v < 100 },
  { key: 'mid', label: '34–66%', tone: 'var(--cq-medium)', test: v => v >= 34 && v < 67 },
  { key: 'weak', label: '1–33%', tone: 'var(--cq-high)', test: v => v > 0 && v < 34 },
  { key: 'zero', label: '0%', tone: 'var(--cq-critical)', test: v => v <= 0 },
];
export function bandOf(v: number): G4Band { return G4_BANDS.find(b => b.test(v)) ?? G4_BANDS[2]; }
export function bandTone(v: number): string { return bandOf(v).tone; }

export const fmtInt = (v: number): string => Math.round(v).toLocaleString('en-US');
export const fmt1 = (v: number): string => (Math.round(v * 10) / 10).toLocaleString('en-US', { maximumFractionDigits: 1 });
