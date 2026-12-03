import { animate, useReducedMotion } from "motion/react";
import { useLayoutEffect, useRef } from "react";
import {
  REVEAL_DURATION,
  REVEAL_EASE,
  REVEAL_FROM,
  REVEAL_TO,
} from "./use-stagger-reveal";

/** Gap between songs that reach the screen together. */
export const LIST_STEP = 0.06;
/** Longest a song waits for its turn, so a fast scroll never leaves rows blank for long. */
const MAX_WAIT = 0.5;
/** Rows start once they are a little way inside the screen, so the reveal is seen, not missed. */
const ROOT_MARGIN = "0px 0px -6% 0px";

/**
 * Songs sharpen in from a soft blur as they reach the screen, all the way down the list. Rows that
 * arrive together (the first screenful, or a fast scroll) cascade one after another; a row arriving
 * alone starts at once. Only the list's direct `[role=listitem]` children are revealed, each once.
 * `key` should change when the rows change (e.g. the song ids), so new rows are picked up.
 */
export function useListReveal<T extends HTMLElement>(key: unknown) {
  const ref = useRef<T>(null);
  const reduce = useReducedMotion();

  useLayoutEffect(() => {
    const list = ref.current;
    if (!list || reduce) return;
    const rows = Array.from(
      list.querySelectorAll<HTMLElement>(':scope > [role="listitem"]'),
    ).filter((r) => !r.dataset.revealed);
    if (!rows.length) return;
    // Hidden before first paint, so rows never flash in and then animate.
    for (const r of rows) {
      r.style.opacity = "0";
      r.style.filter = REVEAL_FROM.filter;
    }
    let next = 0;
    const io = new IntersectionObserver(
      (entries) => {
        const now = performance.now() / 1000;
        const arrived = entries
          .filter((e) => e.isIntersecting)
          .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);
        for (const e of arrived) {
          const row = e.target as HTMLElement;
          io.unobserve(row);
          row.dataset.revealed = "1";
          const start = Math.min(Math.max(now, next), now + MAX_WAIT);
          next = start + LIST_STEP;
          void animate(
            row,
            { opacity: [0, 1], filter: [REVEAL_FROM.filter, REVEAL_TO.filter] },
            {
              duration: REVEAL_DURATION,
              ease: REVEAL_EASE,
              delay: start - now,
              // After the last frame is written, drop the filter so the row is exactly as before.
              onComplete: () =>
                requestAnimationFrame(() => row.style.removeProperty("filter")),
            },
          );
        }
      },
      { rootMargin: ROOT_MARGIN },
    );
    for (const r of rows) io.observe(r);
    // Rows not yet revealed keep their hidden style; the next run observes them again.
    return () => io.disconnect();
  }, [key, reduce]);

  return ref;
}
