import { afterEach, describe, expect, it, vi } from "vitest";
import { api, RATE_LIMITED } from "./client";
import { readSession, saveSession } from "./session";

const json = (status: number, body: unknown) => new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json" } });
const signIn = () => saveSession({ access_token: "old", refresh_token: "r1", expires_at: Math.floor(Date.now() / 1000) + 3600, user: { id: "u1" } } as never);

afterEach(() => {
  vi.unstubAllGlobals();
  localStorage.clear();
});

describe("api client", () => {
  it("refreshes once on 401 and retries with the new token", async () => {
    signIn();
    const calls: string[] = [];
    vi.stubGlobal(
      "fetch",
      vi.fn(async (url: string, init: RequestInit) => {
        const auth = (init.headers as Record<string, string>).authorization ?? "";
        calls.push(`${url.split("/v1/")[1]} ${auth}`);
        if (url.endsWith("/auth/refresh")) return json(200, { session: { access_token: "new", refresh_token: "r2", expires_in: 3600 } });
        return auth === "Bearer new" ? json(200, { ok: true }) : json(401, { detail: "expired" });
      }),
    );
    await expect(api("/v1/me/favorites", { auth: true })).resolves.toEqual({ ok: true });
    expect(calls).toEqual(["me/favorites Bearer old", "auth/refresh ", "me/favorites Bearer new"]);
    expect(readSession()?.access_token).toBe("new");
  });

  it("signs out when the refresh fails too", async () => {
    signIn();
    vi.stubGlobal("fetch", vi.fn(async () => json(401, { detail: "nope" })));
    await expect(api("/v1/me/favorites", { auth: true })).rejects.toMatchObject({ status: 401 });
    expect(readSession()).toBeNull();
  });

  it("turns a bare 429 into a friendly message but keeps a specific one", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => json(429, { detail: "Rate limit exceeded" })));
    await expect(api("/v1/home")).rejects.toMatchObject({ status: 429, message: RATE_LIMITED });
    vi.stubGlobal("fetch", vi.fn(async () => json(429, { detail: "Too many attempts. Wait a minute and try again." })));
    await expect(api("/v1/auth/login", { method: "POST", body: {} })).rejects.toMatchObject({ message: "Too many attempts. Wait a minute and try again." });
  });
});
