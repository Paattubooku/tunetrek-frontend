import { getColor } from "colorthief";
import { useEffect, useState } from "react";

const cache = new Map<string, [number, number, number]>();
const FALLBACK: [number, number, number] = [162, 44, 41]; // #a22c29, the brand red

/** Dominant colour of an artwork (Color Thief), boosted so it works as a dark-UI accent. */
export function useArtColor(src: string | undefined): [number, number, number] {
  const [got, setGot] = useState<{ src: string; rgb: [number, number, number] } | null>(null);
  useEffect(() => {
    if (!src || cache.has(src)) return;
    let alive = true;
    const el = new Image();
    el.crossOrigin = "anonymous";
    el.decoding = "async";
    el.src = src.replace(/(\d+)x\1/, "150x150");
    el.onload = () => {
      getColor(el, { quality: 5 })
        .then((c) => {
          if (!c) return;
          const v = boost(c.array());
          cache.set(src, v);
          if (alive) setGot({ src, rgb: v });
        })
        .catch(() => undefined);
    };
    return () => {
      alive = false;
    };
  }, [src]);
  // Keep the previous colour while the next one loads, so tints cross-fade instead of flashing.
  return (src && cache.get(src)) || got?.rgb || FALLBACK;
}

/** Keep colours readable against dark surfaces: lift very dark ones, tame near-white ones. */
export function boost([r, g, b]: [number, number, number]): [number, number, number] {
  const max = Math.max(r, g, b);
  if (max < 90) {
    const k = 90 / Math.max(max, 1);
    return [Math.round(r * k), Math.round(g * k), Math.round(b * k)].map((x) => Math.min(255, x)) as [number, number, number];
  }
  const min = Math.min(r, g, b);
  if (min > 215) return [Math.round(r * 0.85), Math.round(g * 0.85), Math.round(b * 0.85)];
  return [r, g, b];
}
