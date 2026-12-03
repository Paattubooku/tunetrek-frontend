import { addFavorite, listFavorites, removeFavorite } from '../api/v1.js';

// userId arguments are kept for call-site compatibility; the API derives the user from the session token.
export const fetchFavorites = async (userId) => {
    if (!userId) return { songs: [], albums: [], playlists: [] };
    try {
        return await listFavorites();
    } catch (e) {
        console.error(e);
        return { songs: [], albums: [], playlists: [] };
    }
};

export const addToFavorites = async (userId, item, type) => {
    if (!userId || !item) return false;
    try {
        await addFavorite(item, type);
        return true;
    } catch (e) {
        console.error(e);
        return false;
    }
};

export const removeFromFavorites = async (userId, itemId, type) => {
    if (!userId || !itemId || !type) return false;
    try {
        await removeFavorite(itemId, type);
        return true;
    } catch (e) {
        console.error(e);
        return false;
    }
};
