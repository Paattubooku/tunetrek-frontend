import { motion, useScroll, useTransform } from "motion/react";
import type * as React from "react";
import { useArtColor } from "@/hooks/use-art-color";
import { type Image, img } from "@/lib/api/types";
import { cn } from "@/lib/utils";
import { Ribbons } from "@/components/layout/Aurora";
import { Artwork } from "./Artwork";
import { GradientTitle } from "./GradientTitle";
import { VinylArt } from "./VinylArt";

/** Big hero for albums/playlists/artists/songs: tinted by the artwork's colour, with parallax. */
export function CollectionHeader({
  image,
  kind,
  title,
  meta,
  description,
  round,
  children,
}: {
  image: Image | undefined;
  kind: string;
  title: string;
  meta?: React.ReactNode;
  description?: React.ReactNode;
  round?: boolean;
  children?: React.ReactNode;
}) {
  const [r, g, b] = useArtColor(img(image, "medium"));
  const { scrollY } = useScroll();
  const y = useTransform(scrollY, [0, 300], [0, 60]);
  const opacity = useTransform(scrollY, [0, 260], [1, 0.3]);
  return (
    <header className="relative isolate -mx-4 -mt-20 overflow-hidden px-4 pt-22 pb-2 sm:-mx-6 sm:px-6 lg:-mx-8 lg:px-8">
      <div className="absolute inset-0 -z-10 transition-[background] duration-700" style={{ background: `radial-gradient(90% 60% at 50% 22%, rgb(${r} ${g} ${b} / calc(var(--wash-top) * 0.7)) 0%, transparent 70%)` }} />
      <Ribbons className="pointer-events-none absolute top-24 -left-24 -z-10 h-56 w-[60rem] max-w-none opacity-70 md:top-28" />
      <motion.div style={{ y, opacity }} className="flex flex-col items-center gap-5 md:flex-row md:items-end md:gap-8">
        <motion.div initial={{ opacity: 0, scale: 0.92 }} animate={{ opacity: 1, scale: 1 }} transition={{ type: "spring", stiffness: 200, damping: 22 }}>
          {round ? (
            <div className="edge-glow shadow-glow-lg rounded-full p-[3px]">
              <Artwork image={image} eager alt={title} rounded="rounded-full" className="w-44 min-[400px]:w-52 sm:w-56 lg:w-60" />
            </div>
          ) : (
            <VinylArt image={image} eager className="h-44 min-[400px]:h-52 sm:h-56 lg:h-60" />
          )}
        </motion.div>
        <div className="flex min-w-0 flex-col items-center text-center md:items-start md:text-left">
          <p className="chip-caps glass rounded-full px-4 py-1.5 text-foreground/85">{kind}</p>
          <GradientTitle text={title} className={cn("mt-3 line-clamp-3", title.length > 28 ? "text-2xl sm:text-4xl lg:text-5xl" : "text-[2rem] leading-[1.1] sm:text-5xl lg:text-7xl")} />
          {description && <div className="mt-3 line-clamp-2 max-w-2xl text-sm text-muted-foreground">{description}</div>}
          {meta && <div className="mt-3 flex flex-wrap items-center justify-center gap-x-1.5 text-[15px] text-muted-foreground md:justify-start">{meta}</div>}
        </div>
      </motion.div>
      {children && <div className="mt-6 flex flex-wrap items-center justify-center gap-3 md:justify-start">{children}</div>}
    </header>
  );
}

export const Dot = () => <span className="text-muted-foreground">•</span>;
