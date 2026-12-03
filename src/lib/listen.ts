import type { ListenEvent } from "@/lib/api/queries";

/**
 * How one listening session of a song counts towards taste:
 * - complete: it played to the end, or 80%+ of it was heard
 * - play:     30 s or more
 * - skip:     the listener moved on within 30 s (counted only when they chose to)
 * Very short accidental sessions (< 2 s) and sessions that just stopped are ignored.
 */
export function classifyListen({
  ms,
  durationSec,
  ended,
  movedOn,
}: {
  ms: number;
  durationSec: number | null | undefined;
  ended: boolean;
  movedOn: boolean;
}): ListenEvent | null {
  const dur = durationSec && durationSec > 0 ? durationSec * 1000 : null;
  if (ended || (dur && ms >= dur * 0.8)) return "complete";
  if (ms >= 30_000) return "play";
  if (movedOn && ms >= 2_000) return "skip";
  return null;
}

/** Played time from timeupdate ticks: ignores jumps (seeks) and time while paused. */
export function tick(prevSec: number | null, nowSec: number): number {
  if (prevSec === null) return 0;
  const d = nowSec - prevSec;
  return d > 0 && d < 2 ? d * 1000 : 0;
}
