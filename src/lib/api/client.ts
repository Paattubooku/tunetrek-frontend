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

/** A valid access token, refreshed 60 s before expiry; one refresh at a time. */
export async function accessToken(): Promise<string | null> {
  const s = readSession();
  if (!s) return null;
  if (s.expires_at - 60 > Date.now() / 1000) return s.access_token;
  refreshing ??= fetch(`${API_URL}/v1/auth/refresh`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ refreshToken: s.refresh_token }),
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

type Opts = { method?: string; body?: unknown; auth?: boolean; token?: string; signal?: AbortSignal; keepalive?: boolean };

export async function api<T>(path: string, { method = "GET", body, auth, token, signal, keepalive }: Opts = {}): Promise<T> {
  const headers: Record<string, string> = {};
  if (body !== undefined) headers["content-type"] = "application/json";
  const t = token ?? (auth ? await accessToken() : null);
  if (auth && !t) throw new ApiError(401, "Please sign in");
  if (t) headers.authorization = `Bearer ${t}`;
  const res = await fetch(`${API_URL}${path}`, { method, headers, body: body === undefined ? undefined : JSON.stringify(body), signal, keepalive });
  if (!res.ok) {
    let detail = res.statusText;
    try {
      detail = ((await res.json()) as { detail?: string }).detail ?? detail;
    } catch {
      /* not JSON */
    }
    if (res.status === 401 && auth) clearSession();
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
