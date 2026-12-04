import { describe, expect, it } from "vitest";
import { fractionAt, wavePath, wavePoint } from "./ring";

const w = { c: 100, r: 90, amp: 4, lobes: 10 };

describe("ring geometry", () => {
  it("starts at the top, on a scallop crest", () => {
    const [x, y] = wavePoint(w, 0);
    expect(x).toBeCloseTo(100);
    expect(y).toBeCloseTo(100 - 94);
  });

  it("goes clockwise", () => {
    const [x, y] = wavePoint(w, 0.25);
    expect(x).toBeCloseTo(100 + 86); // 10 lobes: a quarter turn lands in a trough
    expect(y).toBeCloseTo(100);
  });

  it("maps pointer angles back to fractions", () => {
    expect(fractionAt(0, -10)).toBeCloseTo(0);
    expect(fractionAt(10, 0)).toBeCloseTo(0.25);
    expect(fractionAt(0, 10)).toBeCloseTo(0.5);
    expect(fractionAt(-10, 0)).toBeCloseTo(0.75);
  });

  it("closes a full path and leaves partial ones open", () => {
    expect(wavePath(w)).toMatch(/Z$/);
    expect(wavePath(w, 0.5)).not.toMatch(/Z$/);
    expect(wavePath(w, -1)).not.toMatch(/Z$/);
  });
});
