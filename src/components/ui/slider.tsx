import { Slider as SliderPrimitive } from "radix-ui";
import type * as React from "react";
import { cn } from "@/lib/utils";

function Slider({
  className,
  rangeClassName,
  trackClassName,
  thumbClassName,
  thumb = true,
  ...props
}: React.ComponentProps<typeof SliderPrimitive.Root> & {
  rangeClassName?: string;
  trackClassName?: string;
  thumbClassName?: string;
  thumb?: boolean;
}) {
  return (
    <SliderPrimitive.Root
      data-slot="slider"
      className={cn(
        "group relative flex w-full touch-none items-center select-none data-[disabled]:opacity-50 h-4 cursor-pointer",
        className,
      )}
      {...props}
    >
      <SliderPrimitive.Track
        className={cn(
          "relative h-1 w-full grow overflow-hidden rounded-full bg-foreground/15 transition-[height] group-hover:h-1.5",
          trackClassName,
        )}
      >
        <SliderPrimitive.Range
          className={cn(
            "absolute h-full rounded-full bg-foreground group-hover:bg-primary",
            rangeClassName,
          )}
        />
      </SliderPrimitive.Track>
      {thumb && (
        <SliderPrimitive.Thumb
          aria-label={props["aria-label"]}
          className={cn(
            "block size-3.5 rounded-full bg-white shadow-md ring-ring/50 opacity-0 transition-opacity group-hover:opacity-100 focus-visible:opacity-100 focus-visible:ring-4 outline-none",
            thumbClassName,
          )}
        />
      )}
    </SliderPrimitive.Root>
  );
}
export { Slider };
