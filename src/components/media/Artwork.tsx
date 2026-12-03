import { DiscIcon } from "lucide-react";
import { useState } from "react";
import type { Image } from "@/lib/api/types";
import { artCandidates } from "@/lib/art";
import { cn } from "@/lib/utils";

/**
 * Square artwork that fades in once loaded, over a gradient + disc placeholder.
 * State is keyed by URL, so a new song never inherits the previous one's loaded/failed state,
 * and an image the browser already has (or whose load event was missed) is detected on mount.
 */
export function Artwork({
  image,
  size = "large",
  alt = "",
  className,
  rounded = "rounded-xl",
  eager,
}: {
  image: Image | undefined;
  size?: "small" | "medium" | "large";
  alt?: string;
  className?: string;
  rounded?: string;
  eager?: boolean;
}) {
  const candidates = artCandidates(image, size);
  const [failed, setFailed] = useState<ReadonlySet<string>>(() => new Set());
  const [loadedSrc, setLoadedSrc] = useState<string | null>(null);
  const src = candidates.find((u) => !failed.has(u));
  const loaded = !!src && loadedSrc === src;

  // Catches images that were already decoded (cache) or whose load event fired before we listened.
  const ref = (el: HTMLImageElement | null) => {
    if (el && src && el.complete && el.naturalWidth > 0 && loadedSrc !== src) setLoadedSrc(src);
  };

  return (
    <div className={cn("relative aspect-square shrink-0 overflow-hidden bg-linear-to-br from-muted to-secondary", rounded, className)}>
      <DiscIcon aria-hidden className={cn("absolute inset-0 m-auto size-1/3 text-muted-foreground/40 transition-opacity", loaded && "opacity-0")} />
      {src && (
        <img
          key={src}
          ref={ref}
          src={src}
          alt={alt}
          loading={eager ? "eager" : "lazy"}
          decoding="async"
          draggable={false}
          onLoad={() => setLoadedSrc(src)}
          onError={() => setFailed((f) => new Set(f).add(src))}
          className={cn("absolute inset-0 size-full object-cover transition-[opacity,scale] duration-500", loaded ? "scale-100 opacity-100" : "scale-105 opacity-0")}
        />
      )}
    </div>
  );
}
