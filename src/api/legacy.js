// Maps /v1 response objects to the shape the existing components read, so pages need minimal change.
import { getHighQualityImage } from '../utils/imageUtils.js';

const imageUrl = (img) => {
    if (!img) return '';
    if (typeof img === 'string') return img;
    return img.large || img.medium || img.small || '';
};

export const toLegacyItem = (it) => {
    if (!it || typeof it !== 'object') return it;
    const artists = Array.isArray(it.artists) ? it.artists : [];
    const names = artists.map((a) => a.name).filter(Boolean).join(', ');
    const image = imageUrl(it.image);
    return {
        ...it,
        title: it.title ?? it.name,
        image: image ? getHighQualityImage(image) : '',
        subtitle: it.subtitle ?? names,
        artist: names || it.artist,
        perma_url: it.permaUrl,
        url: it.permaUrl,
        album: it.album && typeof it.album === 'object' ? it.album.name : it.album,
        play_count: it.playCount,
        duration: it.durationSec,
        more_info: {
            ...(it.more_info || {}),
            duration: String(it.durationSec ?? 0),
            label: it.label,
            album_url: it.album && it.album.id ? `/album/${it.album.id}` : undefined,
            artistMap: {
                primary_artists: artists.map((a) => ({
                    id: a.id,
                    name: a.name,
                    image: imageUrl(a.image),
                    perma_url: a.permaUrl,
                    role: a.role,
                })),
            },
        },
    };
};

export const toLegacyList = (items) => (Array.isArray(items) ? items.map(toLegacyItem) : []);

// Home: sections[] -> { [title]: items[] } (insertion order kept), with the city section first-class.
export const homeToLegacy = (home) => {
    const out = {};
    for (const s of home?.sections || []) {
        if (s.items?.length) out[s.title] = toLegacyList(s.items);
    }
    return out;
};

export const albumToLegacy = (a) => ({
    ...toLegacyItem(a),
    list: toLegacyList(a?.songs),
    list_count: a?.songCount ?? a?.songs?.length ?? 0,
});

export const playlistToLegacy = (res) => {
    const p = res?.playlist || res || {};
    return {
        ...toLegacyItem(p),
        list: toLegacyList(p.songs),
        list_count: p.songCount ?? p.songs?.length ?? 0,
        more_info: {
            follower_count: String(p.followers ?? 0),
            language: p.language,
        },
    };
};

export const artistToLegacy = (a) => ({
    ...toLegacyItem(a),
    name: a?.name,
    topSongs: toLegacyList(a?.topSongs),
    topAlbums: toLegacyList(a?.topAlbums),
    singles: toLegacyList(a?.singles),
});

// Search: { top, songs, albums, artists, playlists } -> the categories Header renders.
export const searchToLegacy = (res) => {
    const out = {};
    const put = (label, list, type) => {
        if (Array.isArray(list) && list.length) {
            out[label] = list.map((i) => ({ ...toLegacyItem(i), type: type || i.type }));
        }
    };
    put('Top Results', res?.top);
    put('Songs', res?.songs, 'song');
    put('Albums', res?.albums, 'album');
    put('Artists', res?.artists, 'artist');
    put('Playlists', res?.playlists, 'playlist');
    return out;
};
