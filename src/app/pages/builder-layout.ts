/** Pure layout maths for the dashboard builder (12-column grid, rows of fixed height). */

export const COLS = 12;
export const ROW_H = 40;
export const GAP = 12;
/** Header + padding on cq-widget-card (dashboard min-height rhythm). */
export const CARD_CHROME_PX = 56;

/** Fixed width tiers: ⅓, ½, and full column on a 12-col grid. */
export const WIDTH_TIERS = [4, 6, 12] as const;
export type WidthTier = (typeof WIDTH_TIERS)[number];

export function snapCol(w: number): WidthTier {
  const n = Math.max(1, Math.min(COLS, Math.round(w)));
  let best: WidthTier = 4;
  let bestD = Infinity;
  for (const t of WIDTH_TIERS) {
    const d = Math.abs(n - t);
    if (d < bestD || (d === bestD && t > best)) {
      bestD = d;
      best = t;
    }
  }
  return best;
}

export function rowMinPx(h: number): number {
  const rows = Math.max(1, Math.round(h));
  return rows * ROW_H + (rows - 1) * GAP + CARD_CHROME_PX;
}

/** Items that share the same top row align to the tallest height in that row. */
export function equalizeRowHeights(items: LayoutItem[]): LayoutItem[] {
  if (!items.length) return items;
  const maxByY = new Map<number, number>();
  for (const it of items) {
    maxByY.set(it.y, Math.max(maxByY.get(it.y) ?? 0, it.h));
  }
  return items.map(it => ({ ...it, h: maxByY.get(it.y) ?? it.h }));
}

export interface LayoutItem {
  /** Instance id (a widget can be placed more than once). */
  uid: string;
  widgetId: string;
  x: number;
  y: number;
  w: number;
  h: number;
}

export function overlaps(a: LayoutItem, b: LayoutItem): boolean {
  return a.uid !== b.uid && a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;
}

export function clampItem(it: LayoutItem, min: { w: number; h: number }): LayoutItem {
  const minW = snapCol(min.w);
  const w = snapCol(Math.max(minW, Math.min(COLS, Math.round(it.w))));
  const h = Math.max(min.h, Math.round(it.h));
  const x = Math.max(0, Math.min(COLS - w, Math.round(it.x)));
  const y = Math.max(0, Math.round(it.y));
  return { ...it, x, y, w, h };
}

/**
 * Settle a layout after `fixed` was placed: push anything it overlaps downwards, then float every
 * item up as far as it can go (no gaps), keeping `fixed` where it was dropped as long as possible.
 */
export function settle(items: LayoutItem[], fixedUid?: string): LayoutItem[] {
  const out = items.map(i => ({ ...i }));
  const fixed = out.find(i => i.uid === fixedUid);
  // Push down: process in reading order, the fixed item first.
  const order = [...out].sort((a, b) => (a === fixed ? -1 : b === fixed ? 1 : a.y - b.y || a.x - b.x));
  const placed: LayoutItem[] = [];
  for (const it of order) {
    let guard = 0;
    while (placed.some(p => overlaps(p, it)) && guard++ < 500) {
      const hit = placed.filter(p => overlaps(p, it));
      it.y = Math.max(...hit.map(p => p.y + p.h));
    }
    placed.push(it);
  }
  // Float up.
  const byY = [...placed].sort((a, b) => a.y - b.y || a.x - b.x);
  const done: LayoutItem[] = [];
  for (const it of byY) {
    while (it.y > 0 && !done.some(p => overlaps(p, { ...it, y: it.y - 1 }))) it.y--;
    done.push(it);
  }
  return items.map(i => done.find(d => d.uid === i.uid)!);
}

/** Align widgets to the left edge of each row (no horizontal holes between neighbours). */
export function packRowsLeft(items: LayoutItem[]): LayoutItem[] {
  if (!items.length) return items;
  const rows = new Map<number, LayoutItem[]>();
  for (const it of items) {
    const row = rows.get(it.y) ?? [];
    row.push({ ...it });
    rows.set(it.y, row);
  }
  const placed = new Map<string, LayoutItem>();
  for (const row of rows.values()) {
    row.sort((a, b) => a.x - b.x || a.w - b.w);
    let x = 0;
    for (const it of row) {
      const next = { ...it, x };
      placed.set(it.uid, next);
      x += it.w;
    }
  }
  return items.map(it => placed.get(it.uid) ?? it);
}

/** First free spot for a w×h item, scanning rows top to bottom. */
export function firstFit(items: LayoutItem[], w: number, h: number): { x: number; y: number } {
  const maxY = items.reduce((m, i) => Math.max(m, i.y + i.h), 0);
  for (let y = 0; y <= maxY; y++) {
    for (let x = 0; x + w <= COLS; x++) {
      const probe: LayoutItem = { uid: '__probe', widgetId: '', x, y, w, h };
      if (!items.some(i => overlaps(i, probe))) return { x, y };
    }
  }
  return { x: 0, y: maxY };
}

export function uid(): string {
  return Math.random().toString(36).slice(2, 10);
}
