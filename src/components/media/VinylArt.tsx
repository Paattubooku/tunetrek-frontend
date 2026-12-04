import type { Image } from "@/lib/api/types";
import { cn } from "@/lib/utils";
import { Artwork } from "./Artwork";

/**
 * Cover art with a vinyl record sliding out from behind it, as in the hero and collection
 * headers. `spin` turns the record while something from it is playing.
 */
export function VinylArt({
  image,
  className,
  eager,
  spin,
  glow = true,
  rounded = "rounded-[1.6rem]",
}: {
  image: Image | undefined;
  className?: string;
  eager?: boolean;
  spin?: boolean;
  glow?: boolean;
  rounded?: string;
}) {
  return (
    <div className={cn("relative aspect-[5/4]", className)}>
      {/* The record: grooves, a sheen and a small coloured label, peeking out on the right. */}
      <div
        aria-hidden
        className={cn("absolute top-[5%] right-0 aspect-square h-[90%] rounded-full shadow-2xl shadow-black/60", spin && "animate-[spin_6s_linear_infinite] motion-reduce:animate-none")}
        style={{
          background:
            "radial-gradient(circle at 50% 50%, var(--primary) 0 9%, #0b0710 9.5% 12%, transparent 12.5%), repeating-radial-gradient(circle at 50% 50%, #0d0a12 0 2px, #1a1522 2.5px 3.5px), #0d0a12",
        }}
      >
        <span className="absolute inset-0 rounded-full bg-[conic-gradient(from_200deg,transparent_0_20%,rgb(255_255_255/0.12)_28%,transparent_36%_70%,rgb(255_255_255/0.08)_78%,transparent_86%)]" />
      </div>
      <div className={cn("edge-glow relative aspect-square h-full p-[2px]", rounded, glow && "shadow-glow-lg")}>
        <Artwork image={image} eager={eager} rounded={rounded} className="size-full" />
      </div>
    </div>
  );
}
