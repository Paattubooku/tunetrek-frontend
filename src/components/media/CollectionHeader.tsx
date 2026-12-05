import { motion, useScroll, useTransform } from "motion/react";
import type * as React from "react";
import { useArtColor } from "@/hooks/use-art-color";
import { type Image, img } from "@/lib/api/types";
import { cn } from "@/lib/utils";
import { Art3D } from "./Art3D";
import { Artwork } from "./Artwork";
import { RevealText } from "@/components/motion/RevealText";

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
    <header className="relative isolate -mx-4 -mt-20 overflow-hidden px-4 pt-24 pb-6 sm:-mx-6 sm:px-6 lg:-mx-8 lg:px-8">
      <div className="absolute inset-0 -z-10 transition-[background] duration-700" style={{ background: `linear-gradient(180deg, rgb(${r} ${g} ${b} / var(--wash-top)) 0%, rgb(${r} ${g} ${b} / var(--wash-mid)) 60%, transparent 100%)` }} />
      <motion.div style={{ y, opacity }} className="flex flex-col items-center gap-6 md:flex-row md:items-end">
        <motion.div initial={{ opacity: 0, scale: 0.92 }} animate={{ opacity: 1, scale: 1 }} transition={{ type: "spring", stiffness: 200, damping: 22 }}>
          {round ? (
            <Artwork image={image} eager alt={title} rounded="rounded-full" className="w-40 shadow-2xl shadow-black/50 min-[400px]:w-48 sm:w-56 lg:w-60" />
          ) : (
            <Art3D image={image} flipKey={img(image, "small") ?? title} glow={`${r} ${g} ${b}`} eager alt={title} className="w-40 min-[400px]:w-48 sm:w-56 lg:w-60" />
          )}
        </motion.div>
        <div className="min-w-0 text-center md:text-left">
          <p className="text-xs font-semibold tracking-widest text-foreground/70 uppercase">{kind}</p>
          <RevealText
            as="h1"
            onLoad
            delay={0.05}
            text={title}
            className={cn("mt-2 line-clamp-3 font-display font-extrabold tracking-tight text-balance", title.length > 28 ? "text-2xl sm:text-4xl lg:text-5xl" : "text-3xl sm:text-5xl lg:text-7xl")}
          />
          {description && <div className="mt-3 line-clamp-2 max-w-2xl text-sm text-muted-foreground">{description}</div>}
          {meta && <div className="mt-3 flex flex-wrap items-center justify-center gap-x-1.5 text-sm text-foreground/80 md:justify-start">{meta}</div>}
        </div>
      </motion.div>
      {children && <div className="mt-6 flex flex-wrap items-center justify-center gap-3 md:justify-start">{children}</div>}
    </header>
  );
}

export const Dot = () => <span className="text-muted-foreground">•</span>;
