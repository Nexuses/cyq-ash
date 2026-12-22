/** CyQ thin-line bar spec (2px ticks, ~8px gap) — DESIGN.md / cyq-visual-craft. */

/** `solid` = 2px filled ticks (single-% bars); `block` = continuous solid zone; `lines` = colored vertical ticks; `slant` → `lines`. */
export type LineTickKind = 'solid' | 'block' | 'lines' | 'slant' | 'grey';

export interface LineTick {
  kind: LineTickKind;
  tone?: string;
}

export interface LineTickSegment {
  value: number;
  tone: string;
  key?: string;
  label?: string;
  hatch?: boolean;
  /** Override auto classification (severity / budget bars stay solid). */
  tickKind?: LineTickKind;
}

export const CQ_LINE_W = 2;
export const CQ_LINE_GAP = 8;

export function ticksForWidth(widthPx: number, lineW = CQ_LINE_W, gap = CQ_LINE_GAP): number {
  if (widthPx <= 0) return 16;
  return Math.max(6, Math.floor((widthPx + gap) / (lineW + gap)));
}

const GREY_KEYS = new Set(['closed', 'unmitigated', 'un', 'empty', 'rest', 'track', 'remain', 'uncover', 'na', 'grey', 'gray', 'unallocated', 'notapplicable']);
const LINES_KEYS = new Set(['partial', 'part', 'partially', 'partialmitigated', 'hollow', 'hatch']);
const BLOCK_KEYS = new Set(['rem', 'removed', 'riskremoved']);

function normKey(key?: string): string {
  return (key ?? '').toLowerCase().replace(/[\s_-]+/g, '');
}

export function normalizeLineKind(kind: LineTickKind): LineTickKind {
  return kind === 'slant' ? 'lines' : kind;
}

/** Classify segment → block / lines / grey / solid ticks. */
export function segmentKind(key?: string, label?: string, hatch?: boolean): LineTickKind {
  if (hatch) return 'lines';
  const k = normKey(key);
  if (k && GREY_KEYS.has(k)) return 'grey';
  if (k && BLOCK_KEYS.has(k)) return 'block';
  if (k && LINES_KEYS.has(k)) return 'lines';
  const id = normKey(`${key ?? ''}${label ?? ''}`);
  if (id && GREY_KEYS.has(id)) return 'grey';
  if (id && BLOCK_KEYS.has(id)) return 'block';
  if (id && LINES_KEYS.has(id)) return 'lines';
  return 'solid';
}

export interface LineBarZone { kind: LineTickKind; tone: string; weight: number }

export function usesZoneBar(segments: LineTickSegment[]): boolean {
  if (segments.length < 2) return false;
  return segments.some(s => {
    const k = normalizeLineKind(s.tickKind ?? segmentKind(s.key, s.label, s.hatch));
    return k === 'block' || k === 'lines';
  });
}

export function buildZones(segments: LineTickSegment[]): LineBarZone[] {
  const total = segments.reduce((a, s) => a + (s.value || 0), 0) || 1;
  return segments
    .filter(s => s.value > 0)
    .map(s => ({
      kind: normalizeLineKind(s.tickKind ?? segmentKind(s.key, s.label, s.hatch)),
      tone: s.tone,
      weight: s.value / total,
    }));
}

export function buildLineTicks(segments: LineTickSegment[], tickCount: number): LineTick[] {
  const total = segments.reduce((a, s) => a + (s.value || 0), 0) || 1;
  const raw: LineTick[] = [];
  for (const s of segments) {
    const n = Math.max(0, Math.round((s.value / total) * tickCount));
    const kind = normalizeLineKind(s.tickKind ?? segmentKind(s.key, s.label, s.hatch));
    const tickKind: LineTickKind = kind === 'block' ? 'solid' : kind;
    for (let i = 0; i < n; i++) raw.push({ kind: tickKind, tone: s.tone });
  }
  while (raw.length < tickCount) raw.push({ kind: 'grey' });
  return raw.slice(0, tickCount);
}

export function buildSinglePctTicks(pct: number, tone: string, tickCount: number): LineTick[] {
  const clamped = Math.max(0, Math.min(100, pct));
  const filled = Math.round((clamped / 100) * tickCount);
  return Array.from({ length: tickCount }, (_, i) =>
    i < filled ? { kind: 'solid' as const, tone } : { kind: 'grey' as const },
  );
}