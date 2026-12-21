import { type RefObject, useEffect } from "react";

/**
 * Phones: close the on-screen keyboard as soon as the person touches anywhere outside the search
 * box, whether to tap or to start scrolling, like native apps do. (Android does this for a tap but
 * not a scroll; iOS Safari does neither.) Touches inside `boxRef` (the field and its clear button)
 * keep the keyboard open.
 */
export function useBlurOnTouchOutside(fieldRef: RefObject<HTMLElement | null>, boxRef: RefObject<HTMLElement | null> = fieldRef) {
  useEffect(() => {
    const onStart = (e: TouchEvent) => {
      const field = fieldRef.current;
      if (!field || document.activeElement !== field) return;
      if ((boxRef.current ?? field).contains(e.target as Node)) return;
      field.blur();
    };
    document.addEventListener("touchstart", onStart, { passive: true, capture: true });
    return () => document.removeEventListener("touchstart", onStart, { capture: true });
  }, [fieldRef, boxRef]);
}
