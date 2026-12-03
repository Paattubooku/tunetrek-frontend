// Keeps the app at a fixed scale. The viewport meta and CSS touch-action cover
// most browsers; iOS Safari ignores both for pinch, and desktop browsers zoom
// with Ctrl/⌘ + wheel or keys, so those are blocked here.
export function preventZoom(target: Window = window): () => void {
  const stop = (e: Event) => e.preventDefault();
  const onTouchMove = (e: TouchEvent) => {
    if (e.touches.length > 1) e.preventDefault();
  };
  const onWheel = (e: WheelEvent) => {
    if (e.ctrlKey || e.metaKey) e.preventDefault();
  };
  const onKey = (e: KeyboardEvent) => {
    if ((e.ctrlKey || e.metaKey) && ["+", "=", "-", "_", "0"].includes(e.key))
      e.preventDefault();
  };
  const opts = { passive: false } as const;
  const gestures = ["gesturestart", "gesturechange", "gestureend"];
  for (const g of gestures) target.addEventListener(g, stop, opts);
  target.addEventListener("touchmove", onTouchMove, opts);
  target.addEventListener("wheel", onWheel, opts);
  target.addEventListener("keydown", onKey);
  return () => {
    for (const g of gestures) target.removeEventListener(g, stop);
    target.removeEventListener("touchmove", onTouchMove);
    target.removeEventListener("wheel", onWheel);
    target.removeEventListener("keydown", onKey);
  };
}
