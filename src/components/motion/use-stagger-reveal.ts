import { animate, useInView, useReducedMotion } from "motion/react";
import { type RefObject, useEffect, useLayoutEffect, useRef } from "react";

/** How many children get their own beat; later ones (usually off-screen in a row) land with the last. */
const MAX_STEPS = 8;
const STEP = 0.07;
/** Soft ease-out: quick to start, long gentle settle. Fade only, so cards never slide or shift. */
export const REVEAL_EASE = [0.22, 1, 0.36, 1] as const;
export const REVEAL_DURATION = 0.7;

/**
 * Cards fade in one after another the first time their row or grid reaches the viewport.
 * Works on the container's direct children, so it needs no wrappers that would break snapping or
 * Embla slides. Pass `ready=false` while skeletons show: the real cards are what reveal.
 * Reduced Motion shows everything at once.
 */
export function useStaggerReveal<T extends HTMLElement>(ready = true, existing?: RefObject<T | null>) {
  const own = useRef<T>(null);
  const ref = existing ?? own;
  const reduce = useReducedMotion();
  const inView = useInView(ref, { once: true, margin: "0px 0px -12% 0px" });
  const done = useRef(false);

  // Hide before first paint so cards never flash in and then animate.
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el || done.current || !ready || reduce) return;
    el.dataset.reveal = "pending";
  }, [ref, ready, reduce]);

  useEffect(() => {
    const el = ref.current;
    if (!el || done.current || !ready || !inView) return;
    done.current = true;
    const kids = Array.from(el.children) as HTMLElement[];
    if (reduce) {
      delete el.dataset.reveal;
      return;
    }
    for (const k of kids) k.style.opacity = "0";
    delete el.dataset.reveal;
    // Left to finish on its own: stopping it in a cleanup would skip the reveal under StrictMode.
    void animate(
      kids,
      { opacity: [0, 1] },
      { duration: REVEAL_DURATION, ease: REVEAL_EASE, delay: (i: number) => Math.min(i, MAX_STEPS) * STEP },
    );
  }, [ref, ready, inView, reduce]);

  return ref;
}
