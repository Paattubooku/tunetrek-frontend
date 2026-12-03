import useEmblaCarousel from "embla-carousel-react";
import { WheelGesturesPlugin } from "embla-carousel-wheel-gestures";
import { ChevronLeftIcon, ChevronRightIcon } from "lucide-react";
import { motion } from "motion/react";
import type * as React from "react";
import { useCallback, useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import type { Card } from "@/lib/api/types";
import { cn } from "@/lib/utils";
import { MediaCard, MediaCardSkeleton } from "./MediaCard";
import { RevealText } from "@/components/motion/RevealText";
import { useStaggerReveal } from "@/components/motion/use-stagger-reveal";

const slide = "min-w-0 shrink-0 grow-0 pl-3 sm:pl-4 basis-[42%] sm:basis-[30%] md:basis-[23%] lg:basis-[18.5%] xl:basis-[15.5%] 2xl:basis-[13%]";

/** Horizontal, swipeable shelf (Embla) with arrow buttons that appear when there's more to see. */
export function Shelf({ title, subtitle, items, action, loading }: { title: string; subtitle?: string; items?: Card[]; action?: React.ReactNode; loading?: boolean }) {
  // Trackpad and shift+wheel swipes glide the shelf too; plain vertical wheel still scrolls the page.
  const [ref, api] = useEmblaCarousel({ align: "start", dragFree: true, containScroll: "trimSnaps", skipSnaps: true, duration: 30 }, [WheelGesturesPlugin()]);
  const track = useStaggerReveal<HTMLDivElement>(!loading && !!items?.length);
  const [canPrev, setPrev] = useState(false);
  const [canNext, setNext] = useState(false);
  const sync = useCallback(() => {
    if (!api) return;
    setPrev(api.canScrollPrev());
    setNext(api.canScrollNext());
  }, [api]);
  useEffect(() => {
    if (!api) return;
    const raf = requestAnimationFrame(sync);
    api.on("select", sync).on("reInit", sync).on("scroll", sync);
    return () => {
      cancelAnimationFrame(raf);
      api.off("select", sync).off("reInit", sync).off("scroll", sync);
    };
  }, [api, sync]);

  if (!loading && !items?.length) return null;
  return (
    <motion.section initial={{ opacity: 0, y: 16 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, margin: "-40px" }} transition={{ duration: 0.4, ease: "easeOut" }} className="group/shelf">
      <div className="mb-3 flex items-end justify-between gap-4">
        <div className="min-w-0">
          <RevealText text={title} className="truncate font-display text-xl font-bold tracking-tight sm:text-2xl" />
          {subtitle && <p className="truncate text-sm text-muted-foreground">{subtitle}</p>}
        </div>
        <div className="flex shrink-0 items-center gap-1">
          {action}
          <div className="hidden gap-1 sm:flex">
            <Button variant="secondary" size="icon-sm" aria-label="Scroll left" disabled={!canPrev} onClick={() => api?.scrollPrev()}>
              <ChevronLeftIcon />
            </Button>
            <Button variant="secondary" size="icon-sm" aria-label="Scroll right" disabled={!canNext} onClick={() => api?.scrollNext()}>
              <ChevronRightIcon />
            </Button>
          </div>
        </div>
      </div>
      <div className="overflow-hidden overscroll-x-contain" ref={ref}>
        <div ref={track} className="-ml-3 flex touch-pan-y sm:-ml-4">
          {loading
            ? Array.from({ length: 7 }, (_, i) => (
                <div key={i} className={slide}>
                  <MediaCardSkeleton />
                </div>
              ))
            : items?.map((it, i) => (
                <div key={`${it.type}-${it.id}-${i}`} className={slide}>
                  <MediaCard item={it} priority={i < 4} />
                </div>
              ))}
        </div>
      </div>
    </motion.section>
  );
}

/** Responsive grid of cards (search results, library, artist albums). */
export function CardGrid({ items, className }: { items: Card[]; className?: string }) {
  // Each card reveals as its own row scrolls in, staggered across the row's columns.
  return (
    <div className={cn("grid grid-cols-2 gap-x-3 gap-y-5 sm:grid-cols-3 sm:gap-x-4 sm:gap-y-6 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6", className)}>
      {items.map((it, i) => (
        <motion.div
          key={`${it.type}-${it.id}-${i}`}
          initial={{ opacity: 0, y: 28, scale: 0.94 }}
          whileInView={{ opacity: 1, y: 0, scale: 1 }}
          viewport={{ once: true, margin: "0px 0px -8% 0px" }}
          transition={{ type: "spring", stiffness: 170, damping: 22, mass: 0.9, delay: (i % 6) * 0.06 }}
        >
          <MediaCard item={it} />
        </motion.div>
      ))}
    </div>
  );
}

export function CardGridSkeleton({ count = 12 }: { count?: number }) {
  return (
    <div className="grid grid-cols-2 gap-x-3 gap-y-5 sm:grid-cols-3 sm:gap-x-4 sm:gap-y-6 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6">
      {Array.from({ length: count }, (_, i) => (
        <MediaCardSkeleton key={i} />
      ))}
    </div>
  );
}
