/** A deterministic, music-like bar shape (0..1) for a song, so each track keeps its own waveform. */
export function waveform(seed: string, bars: number): number[] {
  let h = 2166136261;
  for (let i = 0; i < seed.length; i++)
    h = Math.imul(h ^ seed.charCodeAt(i), 16777619);
  let s = h >>> 0;
  const rand = () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  const raw = Array.from({ length: bars }, rand);
  return raw.map((_, i) => {
    // Smooth neighbours so it rises and falls like a song, and taper the intro and outro.
    const avg =
      ((raw[i - 1] ?? raw[i] ?? 0) +
        (raw[i] ?? 0) * 2 +
        (raw[i + 1] ?? raw[i] ?? 0)) /
      4;
    const x = bars > 1 ? i / (bars - 1) : 0.5;
    const env = Math.min(1, 0.45 + Math.sin(Math.PI * x) * 0.75);
    return Math.max(0.16, Math.min(1, (0.2 + avg * 0.9) * env));
  });
}
