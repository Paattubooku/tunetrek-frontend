import { ApiError, api } from "@/lib/api/client";
import type { Stream } from "@/lib/api/types";
import type { Quality } from "@/stores/prefs";

/** In-memory cache of decrypted stream URLs, keyed by song id. */
const cache = new Map<string, Stream>();
const inflight = new Map<string, Promise<void>>();
const ORDER: Quality[] = ["320", "160", "96"];

async function fetchBatch(ids: string[]) {
  const res = await api<{ streams: Stream[]; missing: string[] }>(
    `/v1/stream?ids=${ids.map(encodeURIComponent).join(",")}`,
  );
  for (const s of res.streams) cache.set(s.id, s);
}

/** Make sure streams for `ids` are cached. Batches of 20 (the API limit), de-duplicated. */
export async function prefetchStreams(ids: string[]): Promise<void> {
  const need = [...new Set(ids)].filter(
    (id) => !cache.has(id) && !inflight.has(id),
  );
  const waits = ids
    .map((id) => inflight.get(id))
    .filter(Boolean) as Promise<void>[];
  for (let i = 0; i < need.length; i += 20) {
    const chunk = need.slice(i, i + 20);
    const p = fetchBatch(chunk).finally(() =>
      chunk.forEach((id) => inflight.delete(id)),
    );
    chunk.forEach((id) => inflight.set(id, p));
    waits.push(p);
  }
  await Promise.allSettled(waits);
}

/**
 * URLs for a song, preferred quality first, then the others from best to worst. An empty list means
 * the song has no stream; a failed request that never reached the API (offline, dropped connection)
 * throws instead, so the player can wait for the network rather than skip the song.
 */
export async function streamUrls(
  id: string,
  quality: Quality,
): Promise<string[]> {
  if (!cache.has(id)) {
    try {
      await (inflight.get(id) ?? fetchBatch([id]));
    } catch (e) {
      if (!(e instanceof ApiError)) throw e;
    }
  }
  const s = cache.get(id);
  if (!s) return [];
  const order = [quality, ...ORDER.filter((q) => q !== quality)];
  return order.map((q) => s.urls[q]).filter((u): u is string => !!u);
}

export const _streamCache = cache;
