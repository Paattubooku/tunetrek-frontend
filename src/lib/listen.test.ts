import { describe, expect, it } from "vitest";
import { classifyListen, tick } from "./listen";

describe("classifyListen", () => {
  const base = { durationSec: 200, ended: false, movedOn: true };
  it("ended or 80%+ is a complete listen", () => {
    expect(classifyListen({ ...base, ms: 5000, ended: true })).toBe("complete");
    expect(classifyListen({ ...base, ms: 160_000 })).toBe("complete");
  });
  it("30 s or more is a play", () => {
    expect(classifyListen({ ...base, ms: 30_000 })).toBe("play");
    expect(classifyListen({ ...base, ms: 90_000, movedOn: false })).toBe("play");
  });
  it("moving on early is a skip, stopping early is nothing", () => {
    expect(classifyListen({ ...base, ms: 8_000 })).toBe("skip");
    expect(classifyListen({ ...base, ms: 8_000, movedOn: false })).toBeNull();
  });
  it("accidental taps under 2 s are ignored", () => {
    expect(classifyListen({ ...base, ms: 1_500 })).toBeNull();
  });
  it("works without a known duration", () => {
    expect(classifyListen({ ms: 40_000, durationSec: null, ended: false, movedOn: true })).toBe("play");
  });
});

describe("tick", () => {
  it("counts normal progress, ignores seeks and the first tick", () => {
    expect(tick(null, 10)).toBe(0);
    expect(tick(10, 10.25)).toBe(250);
    expect(tick(10, 70)).toBe(0);
    expect(tick(70, 10)).toBe(0);
  });
});
