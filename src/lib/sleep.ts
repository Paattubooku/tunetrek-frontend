/** Sleep timer maths. Pure, so it can be tested without a clock or an audio element. */

/** Music fades out over this long before the timer stops it. */
export const FADE_MS = 10_000;

export const SLEEP_MINUTES = [5, 15, 30, 45, 60] as const;

/** Milliseconds until the timer ends, never below 0. */
export const sleepLeft = (endsAt: number, now: number) => Math.max(0, endsAt - now);

/** Volume multiplier for the last FADE_MS: 1 until the fade starts, then down to 0. */
export function fadeGain(left: number): number {
  if (left >= FADE_MS) return 1;
  return Math.max(0, left / FADE_MS);
}

/** "12:05" or "1:02:05" (rounded up, so it never shows 0:00 while still running). */
export function formatLeft(ms: number): string {
  const total = Math.ceil(ms / 1000);
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = String(total % 60).padStart(2, "0");
  return h ? `${h}:${String(m).padStart(2, "0")}:${s}` : `${m}:${s}`;
}
