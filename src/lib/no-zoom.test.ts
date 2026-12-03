import { describe, expect, it } from "vitest";
import { preventZoom } from "./no-zoom";

const fire = (e: Event) => {
  window.dispatchEvent(e);
  return e.defaultPrevented;
};

describe("preventZoom", () => {
  it("blocks zoom gestures and shortcuts but not normal input", () => {
    const off = preventZoom();
    expect(fire(new Event("gesturestart", { cancelable: true }))).toBe(true);
    expect(
      fire(new WheelEvent("wheel", { ctrlKey: true, cancelable: true })),
    ).toBe(true);
    expect(fire(new WheelEvent("wheel", { cancelable: true }))).toBe(false);
    expect(
      fire(
        new KeyboardEvent("keydown", {
          key: "+",
          ctrlKey: true,
          cancelable: true,
        }),
      ),
    ).toBe(true);
    expect(
      fire(
        new KeyboardEvent("keydown", {
          key: "0",
          metaKey: true,
          cancelable: true,
        }),
      ),
    ).toBe(true);
    expect(
      fire(
        new KeyboardEvent("keydown", {
          key: "k",
          ctrlKey: true,
          cancelable: true,
        }),
      ),
    ).toBe(false);
    off();
    expect(
      fire(new WheelEvent("wheel", { ctrlKey: true, cancelable: true })),
    ).toBe(false);
  });
});
