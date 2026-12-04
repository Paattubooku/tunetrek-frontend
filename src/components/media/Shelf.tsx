import { motion } from "motion/react";
import type * as React from "react";
import type { Card } from "@/lib/api/types";
import { cn } from "@/lib/utils";
import { HRow } from "./HRow";
import { MediaCard, MediaCardSkeleton } from "./MediaCard";
import { RevealText } from "@/components/motion/RevealText";
import {
  REVEAL_DURATION,
  REVEAL_EASE,
  REVEAL_FROM,
  REVEAL_MARGIN,
  REVEAL_TO,
} from "@/components/motion/use-stagger-reveal";

/** Same card widths as the Radio rows, so every horizontal row in the app feels alike. */
const slide =
  "w-[40%] shrink-0 snap-start sm:w-[28%] md:w-[22%] lg:w-[17%] xl:w-[14.5%]";

/**
 * A titled horizontal row of cards. Uses the native snapping HRow (edge fades, momentum on touch,
 * gliding arrows on desktop hover) that the Radio page introduced.
 */
export function Shelf({
  title,
  subtitle,
  items,
  action,
  loading,
}: {
  title: string;
  subtitle?: string;
  items?: Card[];
  action?: React.ReactNode;
  loading?: boolean;
}) {
  if (!loading && !items?.length) return null;
  return (
    <section>
      <div className="mb-3 flex items-end justify-between gap-4">
        <div className="min-w-0">
          <RevealText
            text={title}
            className="truncate font-display text-xl font-bold tracking-tight sm:text-2xl"
          />
          {subtitle && (
            <p className="truncate text-sm text-muted-foreground">{subtitle}</p>
          )}
        </div>
        {action && (
          <div className="flex shrink-0 items-center gap-1">{action}</div>
        )}
      </div>
      {loading ? (
        <div className="flex gap-3 overflow-hidden sm:gap-4">
          {Array.from({ length: 7 }, (_, i) => (
            <div key={i} className={slide}>
              <MediaCardSkeleton />
            </div>
          ))}
        </div>
      ) : (
        <HRow label={title} className="-mt-2 pt-2">
          {items?.map((it, i) => (
            <div key={`${it.type}-${it.id}-${i}`} className={slide}>
              <MediaCard item={it} priority={i < 4} />
            </div>
          ))}
        </HRow>
      )}
    </section>
  );
}

/** Responsive grid of cards (search results, library, artist albums). */
export function CardGrid({
  items,
  className,
}: {
  items: Card[];
  className?: string;
}) {
  // Each card reveals as its own row scrolls in, staggered across the row's columns.
  return (
    <div
      className={cn(
        "grid grid-cols-2 gap-x-3 gap-y-5 sm:grid-cols-3 sm:gap-x-4 sm:gap-y-6 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6",
        className,
      )}
    >
      {items.map((it, i) => (
        <motion.div
          key={`${it.type}-${it.id}-${i}`}
          initial={REVEAL_FROM}
          whileInView={REVEAL_TO}
          viewport={{ once: true, margin: REVEAL_MARGIN }}
          transition={{
            duration: REVEAL_DURATION,
            ease: REVEAL_EASE,
            delay: (i % 6) * 0.09,
          }}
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
