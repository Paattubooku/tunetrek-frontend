import { cn } from "@/lib/utils";

/** Animated equaliser shown on the playing track. Freezes when paused. */
export function EqBars({ playing = true, className }: { playing?: boolean; className?: string }) {
  return (
    <span className={cn("inline-flex h-3.5 items-end gap-[2px]", className)} aria-label={playing ? "Playing" : "Paused"} role="img">
      {[0, 0.25, 0.5, 0.15].map((d, i) => (
        <span
          key={i}
          className="w-[3px] origin-bottom rounded-full bg-primary animate-eq"
          style={{ animationDelay: `-${d}s`, animationPlayState: playing ? "running" : "paused", height: "100%" }}
        />
      ))}
    </span>
  );
}
