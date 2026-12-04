import { describe, expect, it } from "vitest";
import { isNetworkFailure, retryDelay } from "./playback-recovery";

describe("isNetworkFailure", () => {
  it("treats any failure while offline as the network's fault", () => {
    expect(isNetworkFailure(4, false)).toBe(true);
    expect(isNetworkFailure(undefined, false)).toBe(true);
  });
  it("treats a media network error as the network's fault even when the phone says it's online", () => {
    expect(isNetworkFailure(2, true)).toBe(true);
  });
  it("treats decode and unsupported-source errors while online as a song that can't play", () => {
    expect(isNetworkFailure(3, true)).toBe(false);
    expect(isNetworkFailure(4, true)).toBe(false);
  });
});

describe("retryDelay", () => {
  it("backs off quickly, then settles at 30 seconds", () => {
    expect([0, 1, 2, 3, 4, 5, 6, 20].map(retryDelay)).toEqual([
      1000, 2000, 4000, 8000, 15000, 30000, 30000, 30000,
    ]);
  });
});
