import { type RefObject, useEffect } from "react";

/** How far (px) a finger must travel vertically before it counts as a scroll. */
export const DRAG_THRESHOLD = 10;

/**
 * Phones: close the on-screen keyboard when the person starts scrolling, like native apps do.
 * Listens for a vertical finger drag rather than `scroll` events, because opening the keyboard
 * scrolls the page by itself and would close it again straight away. Touches that start on the
 * field itself (moving the caret, selecting text) are left alone.
 */
export function useBlurOnDrag(ref: RefObject<HTMLElement | null>) {
  useEffect(() => {
    let startY: number | null = null;
    const onStart = (e: TouchEvent) => {
      const el = ref.current;
      const t = e.touches[0];
      startY = el && t && document.activeElement === el && !el.contains(e.target as Node) ? t.clientY : null;
    };
    const onMove = (e: TouchEvent) => {
      const t = e.touches[0];
      if (startY === null || !t || Math.abs(t.clientY - startY) < DRAG_THRESHOLD) return;
      startY = null;
      if (document.activeElement === ref.current) ref.current?.blur();
    };
    document.addEventListener("touchstart", onStart, { passive: true, capture: true });
    document.addEventListener("touchmove", onMove, { passive: true, capture: true });
    return () => {
      document.removeEventListener("touchstart", onStart, { capture: true });
      document.removeEventListener("touchmove", onMove, { capture: true });
    };
  }, [ref]);
}
