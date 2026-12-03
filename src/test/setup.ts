import "@testing-library/jest-dom/vitest";

// jsdom has no IntersectionObserver; every browser does. In-view reveals just stay pending in tests
// (tests that need an element to enter the screen stub their own observer).
if (typeof globalThis.IntersectionObserver === "undefined") {
  class NoopIntersectionObserver {
    readonly root = null;
    readonly rootMargin = "";
    readonly thresholds: readonly number[] = [];
    observe() {}
    unobserve() {}
    disconnect() {}
    takeRecords() {
      return [];
    }
  }
  globalThis.IntersectionObserver = NoopIntersectionObserver as unknown as typeof IntersectionObserver;
}
