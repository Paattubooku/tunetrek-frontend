import { PauseIcon, PlayIcon } from "lucide-react";
import { motion } from "motion/react";
import { Link } from "react-router";
import { Skeleton } from "@/components/ui/skeleton";
import { cardHref, useIsCardActive, usePlayCard } from "@/hooks/use-play";
import { type Card, cardSubtitle, cardTitle } from "@/lib/api/types";
import { cn } from "@/lib/utils";
import { usePlayer } from "@/stores/player";
import { Artwork } from "./Artwork";

/** Shelf card: artwork with a floating play button that rises on hover, title, subtitle. */
export function MediaCard({ item, className, priority }: { item: Card; className?: string; priority?: boolean }) {
  const play = usePlayCard();
  const active = useIsCardActive(item);
  const playing = usePlayer((s) => s.isPlaying) && active;
  const round = item.type === "artist";
  const href = cardHref(item);
  const title = cardTitle(item);
  const body = (
    <>
      <div className="relative">
        <Artwork image={item.image} alt={title} eager={priority} rounded={round ? "rounded-full" : "rounded-xl"} className="w-full shadow-lg shadow-black/20 transition-[transform,box-shadow] duration-300 group-hover:-translate-y-1 group-hover:shadow-xl group-hover:shadow-black/30" />
        <motion.button
          type="button"
          aria-label={playing ? `Pause ${title}` : `Play ${title}`}
          onClick={(e) => {
            e.preventDefault();
            e.stopPropagation();
            void play(item);
          }}
          whileTap={{ scale: 0.9 }}
          className={cn(
            "absolute right-2 bottom-2 grid size-11 translate-y-2 place-items-center rounded-full bg-primary text-primary-foreground opacity-0 shadow-xl shadow-black/40 transition-all duration-300 group-hover:translate-y-0 group-hover:opacity-100 hover:scale-105 focus-visible:translate-y-0 focus-visible:opacity-100",
            active && "translate-y-0 opacity-100",
          )}
        >
          {playing ? <PauseIcon className="size-5 fill-current" /> : <PlayIcon className="ml-0.5 size-5 fill-current" />}
        </motion.button>
      </div>
      <div className={cn("mt-2.5 min-w-0", round && "text-center")}>
        <p className={cn("truncate font-semibold", active && "text-primary")}>{title}</p>
        <p className="mt-0.5 line-clamp-2 text-sm text-muted-foreground">{cardSubtitle(item)}</p>
      </div>
    </>
  );
  const cls = cn("group block rounded-2xl outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50", className);
  return href ? (
    <Link to={href} className={cls}>
      {body}
    </Link>
  ) : (
    <div role="button" tabIndex={0} onClick={() => void play(item)} onKeyDown={(e) => e.key === "Enter" && void play(item)} className={cn(cls, "cursor-pointer")}>
      {body}
    </div>
  );
}

export function MediaCardSkeleton({ round }: { round?: boolean }) {
  return (
    <div>
      <Skeleton className={cn("aspect-square w-full", round && "rounded-full")} />
      <Skeleton className="mt-2.5 h-4 w-3/4" />
      <Skeleton className="mt-2 h-3 w-1/2" />
    </div>
  );
}
