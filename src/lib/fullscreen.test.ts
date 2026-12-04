import { describe, expect, it } from "vitest";
import { canUsePlayerFullscreen } from "./fullscreen";

const win = (matches: Record<string, boolean>) => ({
  matchMedia: (q: string) => ({ matches: matches[q] ?? false }) as MediaQueryList,
});
const el = (supported = true) =>
  ({ requestFullscreen: supported ? () => Promise.resolve() : undefined }) as unknown as HTMLElement;

describe("canUsePlayerFullscreen", () => {
  it("is on for a phone browser tab", () => {
    expect(canUsePlayerFullscreen(win({ "(pointer: coarse)": true }), el())).toBe(true);
  });
  it("is off on desktop pointers", () => {
    expect(canUsePlayerFullscreen(win({}), el())).toBe(false);
  });
  it("is off in the installed app, which has no browser bars", () => {
    expect(
      canUsePlayerFullscreen(
        win({ "(pointer: coarse)": true, "(display-mode: standalone)": true }),
        el(),
      ),
    ).toBe(false);
  });
  it("is off where element full-screen is missing (iPhone Safari)", () => {
    expect(canUsePlayerFullscreen(win({ "(pointer: coarse)": true }), el(false))).toBe(false);
  });
  it("accepts the webkit-prefixed API", () => {
    const wk = { webkitRequestFullscreen: () => undefined } as unknown as HTMLElement;
    expect(canUsePlayerFullscreen(win({ "(pointer: coarse)": true }), wk)).toBe(true);
  });
});
