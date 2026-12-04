import { describe, expect, it } from "vitest";
import { buildEnvelope, parseDsn } from "./report";

describe("error reporter", () => {
  it("parses a Sentry DSN into the envelope endpoint", () => {
    expect(parseDsn("https://abc123@o42.ingest.sentry.io/77")).toEqual({ url: "https://o42.ingest.sentry.io/api/77/envelope/", key: "abc123" });
    expect(parseDsn(undefined)).toBeNull();
    expect(parseDsn("not a dsn")).toBeNull();
  });

  it("builds a three-line envelope with the error and stack", () => {
    const err = new Error("boom");
    err.stack = "Error: boom\n    at play (https://app/assets/index-abc.js:10:20)";
    const [head, item, event] = buildEnvelope(err, { path: "/radio", release: "abc1234", environment: "production" }).split("\n");
    expect(JSON.parse(head as string).event_id).toMatch(/^[0-9a-f]{32}$/);
    expect(JSON.parse(item as string)).toEqual({ type: "event" });
    const e = JSON.parse(event as string);
    expect(e.exception.values[0]).toMatchObject({ type: "Error", value: "boom" });
    expect(e.exception.values[0].stacktrace.frames[0]).toMatchObject({ filename: "https://app/assets/index-abc.js", lineno: 10, colno: 20 });
    expect(e.request.url).toBe("/radio");
  });
});
