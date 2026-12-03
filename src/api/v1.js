import API_URL from '../config/api.js';
import { getAccessToken } from '../lib/supabase.js';
import {
    albumToLegacy,
    artistToLegacy,
    homeToLegacy,
    playlistToLegacy,
    searchToLegacy,
    toLegacyItem,
    toLegacyList,
} from './legacy.js';

export class ApiError extends Error {
    constructor(status, message) {
        super(message);
        this.status = status;
    }
}

const request = async (path, { method = 'GET', body, auth = false, signal } = {}) => {
    const headers = {};
    if (body !== undefined) headers['Content-Type'] = 'application/json';
    if (auth) {
        const token = await getAccessToken();
        if (!token) throw new ApiError(401, 'Not signed in');
        headers.Authorization = `Bearer ${token}`;
    }
    const res = await fetch(`${API_URL}${path}`, {
        method,
        headers,
        body: body !== undefined ? JSON.stringify(body) : undefined,
        signal,
    });
    if (!res.ok) {
        let detail = res.statusText;
        try {
            detail = (await res.json()).detail || detail;
        } catch {
            /* non-JSON error */
        }
        throw new ApiError(res.status, detail);
    }
    return res.json();
};

const enc = encodeURIComponent;

// ---- catalog (public) ----
export const getHome = async (languages) => {
    const lang = languages?.length ? `?lang=${enc(languages.join(','))}` : '';
    const home = await request(`/v1/home${lang}`);
    return { data: homeToLegacy(home), location: home.location };
};
export const search = async (q, languages) =>
    searchToLegacy(await request(`/v1/search?q=${enc(q)}${languages?.length ? `&lang=${enc(languages.join(','))}` : ''}`));
export const getAlbum = async (idOrToken) => albumToLegacy(await request(`/v1/albums/${enc(idOrToken)}`));
export const getPlaylist = async (idOrToken) => playlistToLegacy(await request(`/v1/playlists/${enc(idOrToken)}`));
export const getArtist = async (idOrToken) => artistToLegacy(await request(`/v1/artists/${enc(idOrToken)}`));
export const getArtistPage = async (id, kind, page) => {
    const res = await request(`/v1/artists/${enc(id)}/${kind}?page=${page}`);
    return { items: toLegacyList(res.items), hasMore: !!res.hasMore };
};
export const getSong = async (id) => {
    const res = await request(`/v1/songs/${enc(id)}`);
    return toLegacyItem(res.songs?.[0]);
};
export const createRadioFromSong = async (songId) => {
    const res = await request('/v1/radio/stations', { method: 'POST', body: { type: 'song', songId } });
    return { stationId: res.stationId, songs: toLegacyList(res.songs) };
};
export const getStationSongs = async (stationId, limit = 20) =>
    toLegacyList((await request(`/v1/radio/${enc(stationId)}/songs?limit=${limit}&next=1`)).songs);

// ---- user data (needs a signed-in session) ----
const emptyFavs = () => ({ songs: [], albums: [], playlists: [] });
export const listFavorites = async () => {
    const rows = await request('/v1/me/favorites', { auth: true });
    const out = emptyFavs();
    for (const r of rows) {
        const key = `${r.item_type}s`;
        if (out[key]) out[key].push(r.item);
    }
    return out;
};
export const addFavorite = (item, type) =>
    request('/v1/me/favorites', { method: 'POST', auth: true, body: { itemId: item.id, type, item } });
export const removeFavorite = (itemId, type) =>
    request(`/v1/me/favorites/${enc(type)}/${enc(itemId)}`, { method: 'DELETE', auth: true });
export const listRecent = async () => {
    const rows = await request('/v1/me/recent?limit=50', { auth: true });
    return rows.map((r) => r.item ?? r);
};
export const addRecent = (item) =>
    request('/v1/me/recent', { method: 'POST', auth: true, body: { songId: item.id, item } });
export const clearRecent = () => request('/v1/me/recent', { method: 'DELETE', auth: true });
export const getProfile = () => request('/v1/me/profile', { auth: true });
export const setProfile = (username) => request('/v1/me/profile', { method: 'POST', auth: true, body: { username } });

// ---- auth ----
export const login = (identifier, password) =>
    request('/v1/auth/login', { method: 'POST', body: { identifier, password } });
