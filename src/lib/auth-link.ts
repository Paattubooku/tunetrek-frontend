/** What Supabase puts in the URL hash when a confirmation / magic link lands on the site. */
export type AuthLink =
  | {
      kind: "session";
      access_token: string;
      refresh_token: string;
      expires_at?: number;
      expires_in?: number;
      type?: string;
    }
  | { kind: "error"; code: string; message: string }
  | null;

export function parseAuthLink(hash: string): AuthLink {
  const p = new URLSearchParams(hash.replace(/^#/, ""));
  const err = p.get("error_code") ?? p.get("error");
  if (err)
    return {
      kind: "error",
      code: err,
      message:
        p.get("error_description")?.replace(/\+/g, " ") ??
        "This link can't be used.",
    };
  const access_token = p.get("access_token");
  const refresh_token = p.get("refresh_token");
  if (!access_token || !refresh_token) return null;
  const num = (k: string) =>
    p.get(k) && Number.isFinite(Number(p.get(k)))
      ? Number(p.get(k))
      : undefined;
  return {
    kind: "session",
    access_token,
    refresh_token,
    expires_at: num("expires_at"),
    expires_in: num("expires_in"),
    type: p.get("type") ?? undefined,
  };
}

/** Reads the user id out of a Supabase access token (no verification: the API verifies it). */
export function tokenUser(
  token: string,
): { id: string; email?: string } | null {
  try {
    const part = token.split(".")[1];
    if (!part) return null;
    const json = JSON.parse(
      atob(part.replace(/-/g, "+").replace(/_/g, "/")),
    ) as { sub?: string; email?: string };
    return json.sub ? { id: json.sub, email: json.email } : null;
  } catch {
    return null;
  }
}
