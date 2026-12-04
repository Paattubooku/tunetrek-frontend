import { clearSession, readSession, saveSession } from "./session";
import type { Session } from "./types";

export const API_URL = (import.meta.env.VITE_API_URL as string | undefined) ?? "https://tunetrek-api.vercel.app";

export class ApiError extends Error {
  constructor(
    public status: number,
    message: string,
  ) {
    super(message);
  }
}

let refreshing: Promise<string | null> | null = null;

/** Swap the refresh token for a new session; one refresh at a time. Signs out only if it fails. */
function refreshSession(refreshToken: string): Promise<string | null> {
  refreshing ??= fetch(`${API_URL}/v1/auth/refresh`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ refreshToken }),
  })
    .then(async (r) => {
      if (!r.ok) throw new Error("refresh");
      const { session } = (await r.json()) as { session: Session };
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
}

/** A valid access token, refreshed 60 s before expiry. */
export async function accessToken(): Promise<string | null> {
  const s = readSession();
  if (!s) return null;
  if (s.expires_at - 60 > Date.now() / 1000) return s.access_token;
  return refreshSession(s.refresh_token);
}

export const RATE_LIMITED = "Too many tries. Wait a minute and try again.";

type Opts = { method?: string; body?: unknown; auth?: boolean; token?: string; signal?: AbortSignal; keepalive?: boolean };

export async function api<T>(path: string, opts: Opts = {}): Promise<T> {
  const { method = "GET", body, auth, token, signal, keepalive } = opts;
  const send = (t: string | null) => {
    const headers: Record<string, string> = {};
    if (body !== undefined) headers["content-type"] = "application/json";
    if (t) headers.authorization = `Bearer ${t}`;
    return fetch(`${API_URL}${path}`, { method, headers, body: body === undefined ? undefined : JSON.stringify(body), signal, keepalive });
  };
  const t = token ?? (auth ? await accessToken() : null);
  if (auth && !t) throw new ApiError(401, "Please sign in");
  let res = await send(t);
  // A token can be revoked or expire early (clock skew): refresh once and retry before signing out.
  if (res.status === 401 && auth && !token) {
    const s = readSession();
    const fresh = s ? await refreshSession(s.refresh_token) : null;
    if (fresh) res = await send(fresh);
  }
  if (!res.ok) {
    let detail = res.statusText;
    try {
      detail = ((await res.json()) as { detail?: string }).detail ?? detail;
    } catch {
      /* not JSON */
    }
    if (res.status === 401 && auth) clearSession();
    if (res.status === 429 && (!detail || /rate limit|too many requests/i.test(detail))) detail = RATE_LIMITED;
    throw new ApiError(res.status, detail);
  }
  return (await res.json()) as T;
}

export const qs = (o: Record<string, string | number | boolean | undefined | null>) => {
  const p = new URLSearchParams();
  for (const [k, v] of Object.entries(o)) if (v !== undefined && v !== null && v !== "") p.set(k, String(v));
  const s = p.toString();
  return s ? `?${s}` : "";
};
