/**
 * Tiny crash reporter that speaks Sentry's envelope protocol, so no SDK ships to users.
 * Off unless VITE_SENTRY_DSN is set (Sentry's free Developer plan is enough).
 * At most 10 distinct errors per page load; no user data beyond the page path and app version.
 */
type Dsn = { url: string; key: string };

export function parseDsn(dsn: string | undefined): Dsn | null {
  if (!dsn) return null;
  const m = /^https:\/\/([^@/]+)@([^/]+)\/(\d+)$/.exec(dsn.trim());
  if (!m) return null;
  return { url: `https://${m[2]}/api/${m[3]}/envelope/`, key: m[1] as string };
}

const seen = new Set<string>();
let sent = 0;

export function buildEnvelope(error: unknown, extra: { path: string; release: string; environment: string }) {
  const err = error instanceof Error ? error : new Error(typeof error === "string" ? error : "Non-Error thrown");
  const event_id = crypto.randomUUID().replaceAll("-", "");
  const event = {
    event_id,
    timestamp: Date.now() / 1000,
    platform: "javascript",
    level: "error",
    release: extra.release,
    environment: extra.environment,
    request: { url: extra.path },
    exception: { values: [{ type: err.name, value: err.message.slice(0, 500), stacktrace: { frames: frames(err.stack) } }] },
  };
  return [JSON.stringify({ event_id, sent_at: new Date().toISOString() }), JSON.stringify({ type: "event" }), JSON.stringify(event)].join("\n");
}

function frames(stack: string | undefined) {
  return (stack ?? "")
    .split("\n")
    .slice(1, 30)
    .map((l) => /\(?(\S+?):(\d+):(\d+)\)?$/.exec(l.trim()))
    .filter((m): m is RegExpExecArray => !!m)
    .map((m) => ({ filename: m[1], lineno: Number(m[2]), colno: Number(m[3]), in_app: true }))
    .reverse();
}

const dsn = parseDsn(import.meta.env.VITE_SENTRY_DSN as string | undefined);

export function reportError(error: unknown) {
  if (!dsn || !import.meta.env.PROD) return;
  const key = error instanceof Error ? `${error.name}:${error.message}` : String(error);
  if (seen.has(key) || sent >= 10) return;
  seen.add(key);
  sent++;
  const body = buildEnvelope(error, {
    path: location.pathname,
    release: (import.meta.env.VITE_VERCEL_GIT_COMMIT_SHA as string | undefined)?.slice(0, 7) ?? "dev",
    environment: (import.meta.env.VITE_VERCEL_ENV as string | undefined) ?? "production",
  });
  void fetch(`${dsn.url}?sentry_key=${dsn.key}&sentry_version=7`, { method: "POST", body, keepalive: true }).catch(() => undefined);
}

export function installErrorReporting() {
  if (!dsn) return;
  addEventListener("error", (e) => reportError(e.error ?? e.message));
  addEventListener("unhandledrejection", (e) => reportError(e.reason));
}
