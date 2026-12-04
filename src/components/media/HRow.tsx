import { ChevronLeftIcon, ChevronRightIcon } from "lucide-react";
import type * as React from "react";
import { useCallback, useEffect, useRef, useState } from "react";
import { useStaggerReveal } from "@/components/motion/use-stagger-reveal";
import { cn } from "@/lib/utils";

/** Base look of a native horizontal row: snaps to items, momentum on touch, never triggers browser back-swipe. */
export const hRowTrack =
  "-mx-4 flex snap-x snap-mandatory scroll-px-4 gap-3 overflow-x-auto overscroll-x-contain px-4 pb-1 scrollbar-none sm:mx-0 sm:scroll-px-0 sm:gap-4 sm:px-0";

const FADE = 28;

/**
 * A native, snapping horizontal row with soft edge fades where there is more to see, and arrow
 * buttons on desktop that glide one page at a time.
 */
export function HRow({ children, className, label }: { children: React.ReactNode; className?: string; label?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  useStaggerReveal(true, ref);
  const [edge, setEdge] = useState({ start: false, end: false });
  const update = useCallback(() => {
    const el = ref.current;
    if (!el) return;
    const start = el.scrollLeft > 4;
    const end = el.scrollLeft + el.clientWidth < el.scrollWidth - 4;
    setEdge((e) => (e.start === start && e.end === end ? e : { start, end }));
  }, []);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    update();
    el.addEventListener("scroll", update, { passive: true });
    const ro = new ResizeObserver(update);
    ro.observe(el);
    for (const c of Array.from(el.children)) ro.observe(c);
    return () => {
      el.removeEventListener("scroll", update);
      ro.disconnect();
    };
  }, [update]);

  const page = (dir: 1 | -1) => {
    const el = ref.current;
    if (el) el.scrollBy({ left: dir * el.clientWidth * 0.85, behavior: "smooth" });
  };
  const mask = `linear-gradient(to right, ${edge.start ? "transparent" : "#000"} 0, #000 ${FADE}px, #000 calc(100% - ${FADE}px), ${edge.end ? "transparent" : "#000"} 100%)`;

  return (
    <div className="group/row relative">
      <div ref={ref} {...(label ? { role: "region", "aria-label": label } : {})} className={cn(hRowTrack, className)} style={{ maskImage: mask, WebkitMaskImage: mask }}>
        {children}
      </div>
      <Arrow side="left" show={edge.start} onClick={() => page(-1)} />
      <Arrow side="right" show={edge.end} onClick={() => page(1)} />
    </div>
  );
}

function Arrow({ side, show, onClick }: { side: "left" | "right"; show: boolean; onClick: () => void }) {
  const Icon = side === "left" ? ChevronLeftIcon : ChevronRightIcon;
  return (
    <button
      type="button"
      tabIndex={show ? 0 : -1}
      aria-hidden={!show}
      aria-label={side === "left" ? "Scroll left" : "Scroll right"}
      onClick={onClick}
      className={cn(
        "absolute top-[40%] z-10 hidden size-10 -translate-y-1/2 place-items-center rounded-full border bg-background/85 text-foreground shadow-xl shadow-black/30 backdrop-blur transition-all duration-300 hover:scale-105 hover:bg-background md:grid",
        side === "left" ? "-left-3" : "-right-3",
        show ? "pointer-events-auto opacity-0 group-hover/row:opacity-100 focus-visible:opacity-100" : "pointer-events-none opacity-0",
      )}
    >
      <Icon className="size-5" />
    </button>
  );
}
