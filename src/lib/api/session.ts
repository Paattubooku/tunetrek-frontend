import type { Session } from "./types";

const KEY = "tunetrek.session";
type Stored = { access_token: string; refresh_token: string; expires_at: number; user: { id: string; email?: string } };
type Listener = (s: Stored | null) => void;
const listeners = new Set<Listener>();

export function readSession(): Stored | null {
  try {
    return JSON.parse(localStorage.getItem(KEY) ?? "null") as Stored | null;
  } catch {
    return null;
  }
}

export function saveSession(s: Session) {
  const prev = readSession();
  const stored: Stored = {
    access_token: s.access_token,
    refresh_token: s.refresh_token,
    expires_at: s.expires_at ?? Math.floor(Date.now() / 1000) + (s.expires_in ?? 3600),
    user: s.user ? { id: s.user.id, email: s.user.email } : (prev?.user ?? { id: "" }),
  };
  localStorage.setItem(KEY, JSON.stringify(stored));
  for (const l of listeners) l(stored);
}

export function clearSession() {
  localStorage.removeItem(KEY);
  for (const l of listeners) l(null);
}

export function onSession(l: Listener) {
  listeners.add(l);
  return () => listeners.delete(l);
}
