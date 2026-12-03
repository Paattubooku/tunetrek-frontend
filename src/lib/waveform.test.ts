import { describe, expect, it } from "vitest";
import { waveform } from "./waveform";

describe("waveform", () => {
  it("is stable per song and differs between songs", () => {
    expect(waveform("abc", 40)).toEqual(waveform("abc", 40));
    expect(waveform("abc", 40)).not.toEqual(waveform("xyz", 40));
  });
  it("returns the requested number of bars within 0.16..1", () => {
    const w = waveform("song", 64);
    expect(w).toHaveLength(64);
    for (const v of w) {
      expect(v).toBeGreaterThanOrEqual(0.16);
      expect(v).toBeLessThanOrEqual(1);
    }
  });
});
