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
/** Our history entries, oldest first (same order as the browser's stack). */
let pushed: number[] = [];
/** Entries closed from the UI, waiting to be dropped from history in one step. */
const pending = new Set<number>();
let flushing = false;

/**
 * Drops the history entries of overlays closed from the UI. Batched so closing several at once
 * (the player with its queue open) rewinds them with a single history.go(-n), not racing backs.
 */
function flush() {
  flushing = false;
  let i = pushed.indexOf(stateId());
  let n = 0;
  // Only rewind entries still on top; if a page navigation replaced them, leave history alone.
  while (i >= 0 && pending.has(pushed[i] ?? 0)) {
    n++;
    i--;
  }
  pushed = pushed.filter((id) => !pending.has(id));
  pending.clear();
  if (n) {
    skipPops++;
    history.go(-n);
  }
}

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
  pushed = pushed.filter((id) => id <= landed);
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
    pushed.push(entry.id);
    return () => {
      const at = stack.indexOf(entry);
      if (at === -1) return; // already closed by Back
      stack.splice(at, 1);
      // Closed from the UI: drop our history entry, unless a page navigation has replaced it.
      pending.add(entry.id);
      if (!flushing) {
        flushing = true;
        setTimeout(flush, 0);
      }
    };
  }, [open]);
}
