import { animate, useInView, useReducedMotion } from "motion/react";
import { type RefObject, useEffect, useLayoutEffect, useRef } from "react";

/** How many children get their own beat; later ones (usually off-screen in a row) land with the last. */
const MAX_STEPS = 8;
const STEP = 0.09;
/** Soft ease-out: quick to start, long gentle settle. Fade only, so cards never slide or shift. */
export const REVEAL_EASE = [0.22, 1, 0.36, 1] as const;
export const REVEAL_DURATION = 0.9;
/** Fade from a soft blur to sharp: clearly an animation, yet nothing moves. */
export const REVEAL_FROM = { opacity: 0, filter: "blur(12px)" } as const;
export const REVEAL_TO = {
  opacity: 1,
  filter: "blur(0px)",
  transitionEnd: { filter: "none" },
} as const;
/** Where in-view reveals begin: just before the element scrolls on screen. */
export const REVEAL_MARGIN = "0px 0px 10% 0px";
/** Longest a row waits for its first covers before revealing anyway. */
const IMAGE_WAIT_MS = 300;

/** Resolves when the first few covers in the row are ready, or after IMAGE_WAIT_MS. */
function coversReady(kids: HTMLElement[]) {
  const imgs = kids
    .slice(0, MAX_STEPS)
    .flatMap((k) => Array.from(k.querySelectorAll("img")))
    .filter((img) => !(img.complete && img.naturalWidth > 0));
  if (!imgs.length) return Promise.resolve();
  const loads = imgs.map(
    (img) =>
      new Promise<void>((done) => {
        img.addEventListener("load", () => done(), { once: true });
        img.addEventListener("error", () => done(), { once: true });
      }),
  );
  return Promise.race([
    Promise.all(loads),
    new Promise<void>((done) => setTimeout(done, IMAGE_WAIT_MS)),
  ]);
}

/**
 * Cards fade in from a soft blur, one after another, the first time their row or grid reaches the viewport.
 * Works on the container's direct children, so it needs no wrappers that would break snapping or
 * Embla slides. Pass `ready=false` while skeletons show: the real cards are what reveal.
 * Reduced Motion shows everything at once.
 */
export function useStaggerReveal<T extends HTMLElement>(
  ready = true,
  existing?: RefObject<T | null>,
) {
  const own = useRef<T>(null);
  const ref = existing ?? own;
  const reduce = useReducedMotion();
  // Start just before the row scrolls on screen, so the wait for covers overlaps the scroll.
  const inView = useInView(ref, { once: true, margin: REVEAL_MARGIN });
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
    for (const k of kids) {
      k.style.opacity = "0";
      k.style.filter = REVEAL_FROM.filter;
    }
    delete el.dataset.reveal;
    // Wait for the covers so people watch real artwork appear, not grey placeholders.
    // Left to finish on its own: stopping it in a cleanup would skip the reveal under StrictMode.
    void coversReady(kids).then(() =>
      animate(
        kids,
        { opacity: [0, 1], filter: [REVEAL_FROM.filter, REVEAL_TO.filter] },
        {
          duration: REVEAL_DURATION,
          ease: REVEAL_EASE,
          delay: (i: number) => Math.min(i, MAX_STEPS) * STEP,
          // After the last frame is written, drop the filter so each card is exactly as before.
          onComplete: () =>
            requestAnimationFrame(() => {
              for (const k of kids) k.style.removeProperty("filter");
            }),
        },
      ),
    );
  }, [ref, ready, inView, reduce]);

  return ref;
}
