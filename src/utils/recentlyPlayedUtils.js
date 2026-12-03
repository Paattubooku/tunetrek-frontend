import { addRecent, clearRecent, listRecent } from '../api/v1.js';

/** Adds a track to the signed-in user's recently played history. */
export const addToRecentlyPlayed = async (item, user) => {
    if (!item || !item.id || !user || !user.id) return;
    try {
        await addRecent(item);
    } catch (e) {
        console.error('Failed to add to recently played', e);
    }
};

/** Fetches the signed-in user's recently played history. */
export const getRecentlyPlayed = async (userId) => {
    if (!userId) return [];
    try {
        return await listRecent();
    } catch (e) {
        console.error('Failed to fetch recently played', e);
        return [];
    }
};

/** Clears the recently played history. */
export const clearRecentlyPlayed = async (userId) => {
    if (!userId) return;
    try {
        await clearRecent();
    } catch (e) {
        console.error(e);
    }
};
