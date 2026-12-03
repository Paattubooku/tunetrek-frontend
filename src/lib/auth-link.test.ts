import { describe, expect, it } from "vitest";
import { parseAuthLink, tokenUser } from "./auth-link";

describe("parseAuthLink", () => {
  it("reads a signup session", () => {
    expect(
      parseAuthLink(
        "#access_token=a&expires_at=100&expires_in=3600&refresh_token=r&token_type=bearer&type=signup",
      ),
    ).toEqual({
      kind: "session",
      access_token: "a",
      refresh_token: "r",
      expires_at: 100,
      expires_in: 3600,
      type: "signup",
    });
  });
  it("reads an expired-link error", () => {
    expect(
      parseAuthLink(
        "#error=access_denied&error_code=otp_expired&error_description=Email+link+is+invalid+or+has+expired",
      ),
    ).toEqual({
      kind: "error",
      code: "otp_expired",
      message: "Email link is invalid or has expired",
    });
  });
  it("ignores empty or partial hashes", () => {
    expect(parseAuthLink("")).toBeNull();
    expect(parseAuthLink("#access_token=a")).toBeNull();
  });
});

describe("tokenUser", () => {
  it("decodes sub and email", () => {
    const body = btoa(JSON.stringify({ sub: "u1", email: "a@b.c" })).replace(
      /=+$/,
      "",
    );
    expect(tokenUser(`h.${body}.s`)).toEqual({ id: "u1", email: "a@b.c" });
  });
  it("returns null for junk", () => expect(tokenUser("nope")).toBeNull());
});
