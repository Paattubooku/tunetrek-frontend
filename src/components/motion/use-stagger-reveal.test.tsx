import { act, render } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { useStaggerReveal } from "./use-stagger-reveal";

let enter: (() => void) | undefined;

beforeEach(() => {
  enter = undefined;
  vi.stubGlobal(
    "IntersectionObserver",
    class {
      constructor(private cb: IntersectionObserverCallback) {}
      observe(target: Element) {
        enter = () => this.cb([{ target, isIntersecting: true } as unknown as IntersectionObserverEntry], this as unknown as IntersectionObserver);
      }
      unobserve() {}
      disconnect() {}
    },
  );
});
afterEach(() => vi.unstubAllGlobals());

function Row({ ready = true }: { ready?: boolean }) {
  const ref = useStaggerReveal<HTMLDivElement>(ready);
  return (
    <div ref={ref} data-testid="row">
      <span>a</span>
      <span>b</span>
    </div>
  );
}

describe("useStaggerReveal", () => {
  it("keeps cards hidden until the row reaches the screen, then reveals them", () => {
    const { getByTestId } = render(<Row />);
    const row = getByTestId("row");
    expect(row.dataset.reveal).toBe("pending");
    act(() => enter?.());
    expect(row.dataset.reveal).toBeUndefined();
  });

  it("leaves skeleton rows alone until the real cards are ready", () => {
    const { getByTestId } = render(<Row ready={false} />);
    expect(getByTestId("row").dataset.reveal).toBeUndefined();
  });
});
