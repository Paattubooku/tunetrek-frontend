import { useEffect, useRef } from "react";

/**
 * Lets the device / browser Back action close an overlay (queue, full-screen player, …).
 * Opening pushes a history entry tagged with the overlay's id; Back pops it and closes the
 * overlay. Closing from the UI removes the entry again, so Back isn't "used up". Overlays stack:
 * Back closes the most recently opened one first. Page navigation inside an open overlay is
 * left alone — Back then returns to the earlier page before it closes anything.
 */
type Entry = { id: number; close: () => void };
const KEY = "__overlay";
const stack: Entry[] = [];
let nextId = 1;
let skipPops = 0;
let listening = false;

const stateId = (): number => {
  const s = history.state as Record<string, unknown> | null;
  return typeof s?.[KEY] === "number" ? (s[KEY] as number) : 0;
};

function onPop() {
  if (skipPops > 0) {
    skipPops--;
    return;
  }
  // Close every overlay opened after the entry we landed on (newest first).
  const landed = stateId();
  while (stack.length && (stack[stack.length - 1]?.id ?? 0) > landed)
    stack.pop()?.close();
}

export function useBackToClose(open: boolean, close: () => void) {
  const closeRef = useRef(close);
  useEffect(() => {
    closeRef.current = close;
  });

  useEffect(() => {
    if (!open) return;
    if (!listening) {
      addEventListener("popstate", onPop);
      listening = true;
    }
    const entry: Entry = { id: nextId++, close: () => closeRef.current() };
    // Keep the router's own state (key / idx) so it sees this as the same page.
    history.pushState(
      { ...(history.state as object | null), [KEY]: entry.id },
      "",
    );
    stack.push(entry);
    return () => {
      const at = stack.indexOf(entry);
      if (at === -1) return; // already closed by Back
      stack.splice(at, 1);
      // Closed from the UI: drop our history entry, unless a page navigation has replaced it.
      setTimeout(() => {
        if (stateId() === entry.id) {
          skipPops++;
          history.back();
        }
      }, 0);
    };
  }, [open]);
}
