/** Geometry for the scalloped artwork and the progress ring that hugs it (Now Playing dial). */

export interface Wave {
  /** Centre of the dial. */
  c: number;
  /** Base radius. */
  r: number;
  /** Depth of each scallop. */
  amp: number;
  /** Number of scallops. */
  lobes: number;
}

const TAU = Math.PI * 2;
const START = -Math.PI / 2; // 12 o'clock

/** Point on the wavy outline at `f` (0..1) of the way round, clockwise from the top. */
export function wavePoint(w: Wave, f: number): [number, number] {
  const t = START + f * TAU;
  const rad = w.r + w.amp * Math.cos(w.lobes * (t - START));
  return [w.c + rad * Math.cos(t), w.c + rad * Math.sin(t)];
}

/** SVG path along the outline from 0 to `to` (0..1). A full turn is closed. */
export function wavePath(w: Wave, to = 1, steps = 240): string {
  const end = Math.max(0, Math.min(1, to));
  const n = Math.max(1, Math.ceil(steps * end));
  const pts: string[] = [];
  for (let i = 0; i <= n; i++) {
    const [x, y] = wavePoint(w, (end * i) / n);
    pts.push(`${x.toFixed(2)} ${y.toFixed(2)}`);
  }
  return `M${pts.join("L")}${end >= 1 ? "Z" : ""}`;
}

/** Fraction (0..1) of the way round, clockwise from the top, for a point relative to the centre. */
export function fractionAt(dx: number, dy: number): number {
  const a = Math.atan2(dy, dx) - START;
  return (((a % TAU) + TAU) % TAU) / TAU;
}
