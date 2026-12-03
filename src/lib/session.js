// Session storage + automatic refresh against the TuneTrek API (no Supabase SDK in the bundle).
import API_URL from '../config/api.js';

const KEY = 'tunetrek-session';
let refreshing = null;

export const saveSession = (s) => {
    if (!s?.access_token) return;
    const expiresAt = s.expires_at || Math.floor(Date.now() / 1000) + (s.expires_in || 3600);
    localStorage.setItem(KEY, JSON.stringify({ access_token: s.access_token, refresh_token: s.refresh_token, expires_at: expiresAt }));
    localStorage.setItem('token', s.access_token); // presence flag used by ProtectedRoute/Header
};

export const clearSession = () => {
    localStorage.removeItem(KEY);
    localStorage.removeItem('token');
    localStorage.removeItem('user');
};

const read = () => {
    try {
        return JSON.parse(localStorage.getItem(KEY) || 'null');
    } catch {
        return null;
    }
};

/** A valid access token, refreshed shortly before expiry (one refresh at a time). */
export const getAccessToken = async () => {
    const s = read();
    if (!s) return null;
    if (s.expires_at - 60 > Date.now() / 1000) return s.access_token;
    if (!s.refresh_token) return null;
    refreshing ??= fetch(`${API_URL}/v1/auth/refresh`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ refreshToken: s.refresh_token }),
    })
        .then(async (res) => {
            if (!res.ok) throw new Error('refresh failed');
            const { session } = await res.json();
            saveSession(session);
            return session.access_token;
        })
        .catch(() => {
            clearSession();
            return null;
        })
        .finally(() => {
            refreshing = null;
        });
    return refreshing;
};
