import { act, render } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { useListReveal } from "./use-list-reveal";

let report: ((targets: Element[]) => void) | undefined;

beforeEach(() => {
  report = undefined;
  vi.stubGlobal(
    "IntersectionObserver",
    class {
      constructor(private cb: IntersectionObserverCallback) {
        report = (targets) =>
          this.cb(
            targets.map(
              (target, i) =>
                ({
                  target,
                  isIntersecting: true,
                  boundingClientRect: { top: i * 50 },
                }) as unknown as IntersectionObserverEntry,
            ),
            this as unknown as IntersectionObserver,
          );
      }
      observe() {}
      unobserve() {}
      disconnect() {}
    },
  );
});
afterEach(() => vi.unstubAllGlobals());

function List({ ids }: { ids: string[] }) {
  const ref = useListReveal<HTMLDivElement>(ids.join(","));
  return (
    <div ref={ref} role="list">
      {ids.map((id) => (
        <div key={id} role="listitem">
          {id}
        </div>
      ))}
    </div>
  );
}

describe("useListReveal", () => {
  it("hides every song, then reveals each one only when it reaches the screen", () => {
    const { getAllByRole } = render(<List ids={["a", "b", "c", "d"]} />);
    const rows = getAllByRole("listitem");
    for (const r of rows) expect(r.style.opacity).toBe("0");

    act(() => report?.(rows.slice(0, 2)));
    expect(rows.map((r) => r.dataset.revealed ?? "")).toEqual([
      "1",
      "1",
      "",
      "",
    ]);

    // Songs further down still reveal when scrolled to, not just the first screenful.
    act(() => report?.(rows.slice(2)));
    expect(rows.every((r) => r.dataset.revealed === "1")).toBe(true);
  });

  it("picks up songs added later", () => {
    const { getAllByRole, rerender } = render(<List ids={["a"]} />);
    act(() => report?.(getAllByRole("listitem")));
    rerender(<List ids={["a", "b"]} />);
    const [first, added] = getAllByRole("listitem");
    expect(first?.dataset.revealed).toBe("1");
    expect(added?.style.opacity).toBe("0");
    expect(added?.dataset.revealed).toBeUndefined();
  });
});
