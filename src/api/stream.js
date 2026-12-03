// Stream URLs from the signed-in /v1/me/stream endpoint, cached in memory and fetched in batches
// so the next tracks in the queue are ready before they are needed.
import API_URL from '../config/api.js';
import { getAccessToken } from '../lib/session.js';

const cache = new Map(); // id -> { urls, at }
const pending = new Map(); // id -> Promise
const TTL = 50 * 60 * 1000; // under the API's 1 h private cache
const ORDER = ['320', '160', '96'];

const fresh = (id) => {
    const e = cache.get(id);
    return e && Date.now() - e.at < TTL ? e : null;
};

const fetchBatch = (ids) => {
    const p = (async () => {
        const token = await getAccessToken();
        if (!token) return;
        const res = await fetch(`${API_URL}/v1/me/stream?ids=${ids.map(encodeURIComponent).join(',')}`, {
            headers: { Authorization: `Bearer ${token}` },
        });
        if (!res.ok) return;
        const { streams } = await res.json();
        for (const s of streams) cache.set(s.id, { urls: s.urls, at: Date.now() });
    })().catch(() => undefined);
    for (const id of ids) pending.set(id, p);
    p.finally(() => ids.forEach((id) => pending.delete(id)));
    return p;
};

/** Warm streams for up to 20 songs (e.g. the rest of the queue). */
export const prefetchStreams = (ids) => {
    const need = [...new Set(ids.filter(Boolean))].filter((id) => !fresh(id) && !pending.has(id)).slice(0, 20);
    if (need.length) fetchBatch(need);
};

/** Stream URLs for one song, best quality first ([] if unavailable). */
export const getStreamUrls = async (id) => {
    if (!id) return [];
    if (!fresh(id)) await (pending.get(id) || fetchBatch([id]));
    const urls = fresh(id)?.urls || {};
    return ORDER.map((q) => urls[q]).filter(Boolean);
};
