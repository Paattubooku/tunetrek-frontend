/**
 * Rules for riding out a dropped connection without skipping songs (see AudioEngine).
 * Pure, so they're easy to test.
 */

/** MediaError.MEDIA_ERR_NETWORK */
const MEDIA_ERR_NETWORK = 2;

/** A failure the network caused (worth waiting out), as opposed to a song that can't play. */
export function isNetworkFailure(
  code: number | undefined,
  online: boolean,
): boolean {
  return !online || code === MEDIA_ERR_NETWORK;
}

const DELAYS_MS = [1_000, 2_000, 4_000, 8_000, 15_000, 30_000];

/** Wait before reconnect attempt `n` (0-based): quick at first, then every 30 s. */
export function retryDelay(n: number): number {
  return DELAYS_MS[Math.min(Math.max(n, 0), DELAYS_MS.length - 1)] as number;
}

/** How long to keep trying before pausing and asking the listener to press play. */
export const GIVE_UP_AFTER_MS = 2 * 60_000;

/** A song that sits buffering this long while it should be playing is reloaded at the same spot. */
export const STALL_MS = 12_000;

/** Stop after this many songs in a row can't play, instead of running through the whole queue. */
export const MAX_SKIPS_IN_A_ROW = 3;
