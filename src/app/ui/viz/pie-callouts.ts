function polar(cx: number, cy: number, r: number, angle: number): { x: number; y: number } {
  const rad = ((angle - 90) * Math.PI) / 180;
  return { x: cx + r * Math.cos(rad), y: cy + r * Math.sin(rad) };
}

export interface PieCalloutInput {
  startAngle: number;
  endAngle: number;
  label: string;
  sublabel?: string;
}

export interface PieCalloutGeom {
  points: string;
  tx: number;
  ty: number;
  subY: number;
  anchor: 'start' | 'end' | 'middle';
  baseline: 'middle' | 'hanging' | 'auto';
  showLeader: boolean;
}

/** Radial leader from slice edge to an external label (all quadrants, no overlap on the pie). */
export function pieCalloutGeom(
  cx: number,
  cy: number,
  outerR: number,
  slice: PieCalloutInput,
  opts?: { minSpan?: number; elbow?: number; labelR?: number },
): PieCalloutGeom {
  const minSpan = opts?.minSpan ?? 10;
  const elbow = opts?.elbow ?? 12;
  const labelR = opts?.labelR ?? outerR + 44;
  const span = slice.endAngle - slice.startAngle;
  const mid = slice.startAngle + span / 2;
  const edge = polar(cx, cy, outerR - 1, mid);
  const knee = polar(cx, cy, outerR + elbow, mid);
  const tip = polar(cx, cy, labelR, mid);
  const points = `${edge.x.toFixed(1)},${edge.y.toFixed(1)} ${knee.x.toFixed(1)},${knee.y.toFixed(1)} ${tip.x.toFixed(1)},${tip.y.toFixed(1)}`;

  const n = ((mid % 360) + 360) % 360;
  let anchor: 'start' | 'end' | 'middle' = 'middle';
  let baseline: 'middle' | 'hanging' | 'auto' = 'middle';
  let tx = tip.x;
  let ty = tip.y;
  const pad = 5;

  if (n > 25 && n < 155) {
    anchor = 'start';
    tx += pad;
  } else if (n > 205 && n < 335) {
    anchor = 'end';
    tx -= pad;
  } else if (n >= 155 && n <= 205) {
    anchor = 'middle';
    baseline = 'hanging';
    ty += pad;
  } else {
    anchor = 'middle';
    baseline = 'auto';
    ty -= pad;
  }

  const subY = baseline === 'hanging' ? ty + 11 : ty + (baseline === 'auto' ? -12 : 11);

  return {
    points,
    tx,
    ty,
    subY,
    anchor,
    baseline,
    showLeader: span >= minSpan,
  };
}