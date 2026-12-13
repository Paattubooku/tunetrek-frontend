import { describe, expect, it } from "vitest";
import { FADE_MS, fadeGain, formatLeft, sleepLeft } from "./sleep";

describe("sleep timer", () => {
  it("counts down to zero and no further", () => {
    expect(sleepLeft(10_000, 4_000)).toBe(6_000);
    expect(sleepLeft(10_000, 12_000)).toBe(0);
  });
  it("fades only in the last stretch", () => {
    expect(fadeGain(FADE_MS * 3)).toBe(1);
    expect(fadeGain(FADE_MS)).toBe(1);
    expect(fadeGain(FADE_MS / 2)).toBeCloseTo(0.5);
    expect(fadeGain(0)).toBe(0);
  });
  it("formats the time left, rounding up", () => {
    expect(formatLeft(725_000)).toBe("12:05");
    expect(formatLeft(400)).toBe("0:01");
    expect(formatLeft(3_725_000)).toBe("1:02:05");
  });
});
