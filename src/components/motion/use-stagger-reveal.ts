import { animate, useInView, useReducedMotion } from "motion/react";
import { type RefObject, useEffect, useLayoutEffect, useRef } from "react";

/** How many children get their own beat; later ones (usually off-screen in a row) land with the last. */
const MAX_STEPS = 8;
const STEP = 0.06;

/**
 * Cards rise in one after another the first time their row or grid reaches the viewport.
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
      { opacity: [0, 1], y: [28, 0], scale: [0.94, 1] },
      { type: "spring", stiffness: 170, damping: 22, mass: 0.9, delay: (i: number) => Math.min(i, MAX_STEPS) * STEP },
    );
  }, [ref, ready, inView, reduce]);

  return ref;
}
