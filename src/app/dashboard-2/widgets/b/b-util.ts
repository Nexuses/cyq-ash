/**
 * Group B helpers.
 *
 * The Dashboard 2 frame is a `.cq-card` (backdrop-filter), which makes it the containing block for
 * `position: fixed` children. Group B therefore positions tooltips/panels *absolutely inside the widget
 * host* (`:host { position: relative }`) using coordinates relative to the host.
 */
export interface BTip { x: number; y: number; title: string; text: string }

/** Tooltip anchored at a client point, converted to host-relative coords and kept inside the host. */
export function tipAt(host: HTMLElement, clientX: number, clientY: number, title: string, text: string): BTip {
  const r = host.getBoundingClientRect();
  const x = Math.max(90, Math.min(r.width - 90, clientX - r.left));
  const y = Math.max(44, clientY - r.top);
  return { x, y, title, text };
}

/** Tooltip anchored above an element (keyboard focus). */
export function tipAbove(host: HTMLElement, el: Element, title: string, text: string): BTip {
  const e = el.getBoundingClientRect();
  return tipAt(host, e.left + e.width / 2, e.top, title, text);
}

/**
 * Top offset (px, host-relative) for an in-widget overlay panel of height `h`: aligned to the top of the
 * currently visible part of the widget, so it is on screen even when the widget is taller than the viewport.
 */
const APP_CHROME_PX = 132;

export function panelTop(host: HTMLElement, h: number): number {
  h = Math.min(h, window.innerHeight - 150); // panels cap at calc(100vh - 150px)
  const hr = host.getBoundingClientRect();
  // Page scroll: leave room for the shell's sticky top bar + section chips.
  let clipTop = APP_CHROME_PX;
  let clipBottom = window.innerHeight;
  for (let el = host.parentElement; el; el = el.parentElement) {
    const oy = getComputedStyle(el).overflowY;
    if ((oy === 'auto' || oy === 'scroll') && el.scrollHeight > el.clientHeight) {
      const r = el.getBoundingClientRect(); clipTop = Math.max(0, r.top); clipBottom = Math.min(clipBottom, r.bottom); break;
    }
  }
  const visibleTop = clipTop - hr.top + 8;
  const visibleH = clipBottom - clipTop;
  const top = h < visibleH ? visibleTop + Math.max(0, (visibleH - h) / 2 - 8) : visibleTop;
  return Math.round(Math.max(0, Math.min(Math.max(0, hr.height - h), top)));
}

/** Shared CSS: absolute tooltip inside the widget host. */
export const B_TIP_CSS = `
  :host { position: relative; }
  .cq-tooltip.b-tip { position: absolute; z-index: 30; max-width: 320px; white-space: normal; }
`;
