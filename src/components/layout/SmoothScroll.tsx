import "lenis/dist/lenis.css";
import { ReactLenis, useLenis } from "lenis/react";
import type * as React from "react";
import { useEffect } from "react";

/**
 * Page-level smooth scrolling (Lenis) for mouse wheels and trackpads. Touch keeps the phone's own
 * scrolling, which already has native momentum (Lenis' touch mode is unreliable on iOS).
 * Menus, dialogs, sheets and other inner scrollers keep native scrolling.
 */
const NATIVE = '[role="dialog"],[role="menu"],[role="listbox"],[data-radix-popper-content-wrapper],[data-lenis-prevent],[cmdk-list]';

export function SmoothScroll({ children }: { children: React.ReactNode }) {
  return (
    <ReactLenis
      root
      options={{
        autoRaf: true,
        lerp: 0.1,
        smoothWheel: true,
        syncTouch: false,
        wheelMultiplier: 1,
        allowNestedScroll: true,
        stopInertiaOnNavigate: true,
        respectReducedMotion: true,
        prevent: (node) => !!node.closest?.(NATIVE),
        // A mostly sideways swipe belongs to the row under it, not to the page.
        virtualScroll: ({ deltaX, deltaY }) => Math.abs(deltaY) >= Math.abs(deltaX),
      }}
    >
      <ScrollLockSync />
      {children}
    </ReactLenis>
  );
}

/** Radix locks page scroll while a dialog or menu is open (data-scroll-locked on <body>): pause Lenis too. */
function ScrollLockSync() {
  const lenis = useLenis();
  useEffect(() => {
    if (!lenis) return;
    const sync = () => (document.body.hasAttribute("data-scroll-locked") ? lenis.stop() : lenis.start());
    const mo = new MutationObserver(sync);
    mo.observe(document.body, { attributes: true, attributeFilter: ["data-scroll-locked"] });
    sync();
    return () => mo.disconnect();
  }, [lenis]);
  return null;
}
