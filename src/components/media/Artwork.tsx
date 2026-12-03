import { DiscIcon } from "lucide-react";
import { useState } from "react";
import type { Image } from "@/lib/api/types";
import { img } from "@/lib/api/types";
import { cn } from "@/lib/utils";

/** Square artwork that fades in once loaded, with a gradient placeholder. */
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
  const [loaded, setLoaded] = useState(false);
  const [failed, setFailed] = useState(false);
  const src = img(image, size);
  return (
    <div className={cn("relative aspect-square shrink-0 overflow-hidden bg-linear-to-br from-muted to-secondary", rounded, className)}>
      {src && !failed ? (
        <img
          src={src}
          alt={alt}
          loading={eager ? "eager" : "lazy"}
          decoding="async"
          draggable={false}
          onLoad={() => setLoaded(true)}
          onError={() => setFailed(true)}
          className={cn("size-full object-cover transition-[opacity,scale] duration-500", loaded ? "scale-100 opacity-100" : "scale-105 opacity-0")}
        />
      ) : (
        <DiscIcon className="absolute inset-0 m-auto size-1/3 text-muted-foreground/40" />
      )}
    </div>
  );
}
