import { ChevronUpIcon } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { Link } from "react-router";
import { Artwork } from "@/components/media/Artwork";
import { LikeButton } from "@/components/media/LikeButton";
import { useArtColor } from "@/hooks/use-art-color";
import { artistNames, img } from "@/lib/api/types";
import { cn } from "@/lib/utils";
import { current, usePlayer } from "@/stores/player";
import {
  NextButton,
  PlayPause,
  PrevButton,
  QueueButton,
  RepeatButton,
  SeekBar,
  ShuffleButton,
  VolumeControl,
} from "./controls";

function Artists({
  className,
  plain,
}: {
  className?: string;
  plain?: boolean;
}) {
  const song = usePlayer(current);
  if (!song) return null;
  // On mobile the whole bar opens the player, so names must not be separate tap targets.
  if (plain)
    return (
      <p className={cn("truncate text-sm text-muted-foreground", className)}>
        {artistNames(song)}
      </p>
    );
  return (
    <p className={cn("truncate text-sm text-muted-foreground", className)}>
      {song.artists.slice(0, 3).map((a, i) => (
        <span key={a.id + i}>
          {i > 0 && ", "}
          <Link
            to={`/artist/${a.id}`}
            onClick={(e) => e.stopPropagation()}
            className="hover:text-foreground hover:underline"
          >
            {a.name}
          </Link>
        </span>
      ))}
    </p>
  );
}

/** Desktop: full-width control bar. Mobile: floating pill above the tab bar with a progress line. */
export function MiniPlayer() {
  const song = usePlayer(current);
  const setNowPlaying = usePlayer((s) => s.setNowPlaying);
  const progress = usePlayer((s) => (s.duration ? s.position / s.duration : 0));
  const [r, g, b] = useArtColor(song ? img(song.image, "medium") : undefined);

  return (
    <AnimatePresence>
      {song && (
        <motion.div
          initial={{ y: 120, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          exit={{ y: 120, opacity: 0 }}
          transition={{ type: "spring", stiffness: 260, damping: 30 }}
          className="fixed inset-x-2 bottom-[calc(4.25rem+env(safe-area-inset-bottom))] z-40 md:inset-x-0 md:bottom-0"
        >
          {/* Mobile */}
          <div
            role="button"
            tabIndex={0}
            aria-label="Open now playing"
            onClick={() => setNowPlaying(true)}
            onKeyDown={(e) => e.key === "Enter" && setNowPlaying(true)}
            className="relative flex items-center gap-3 overflow-hidden rounded-2xl border border-black/5 p-2 pr-3 shadow-2xl shadow-black/15 backdrop-blur-xl md:hidden dark:border-white/10 dark:shadow-black/50"
            style={{
              background: `linear-gradient(90deg, rgb(${r} ${g} ${b} / var(--mini-wash-a)), rgb(${r} ${g} ${b} / var(--mini-wash-b))), var(--surface-glass)`,
            }}
          >
            <Artwork
              image={song.image}
              eager
              size="medium"
              rounded="rounded-lg"
              className="size-11"
            />
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-semibold">{song.title}</p>
              <Artists plain className="text-xs text-foreground/70" />
            </div>
            <LikeButton item={song} />
            <PlayPause size="sm" />
            <div className="absolute inset-x-3 bottom-0 h-0.5 overflow-hidden rounded-full bg-foreground/15">
              <div
                className="h-full rounded-full bg-foreground transition-[width] duration-300 ease-linear"
                style={{ width: `${progress * 100}%` }}
              />
            </div>
          </div>

          {/* Desktop */}
          <div className="hidden h-22 grid-cols-[minmax(0,1fr)_minmax(0,2fr)_minmax(0,1fr)] items-center gap-4 border-t bg-background/80 px-4 backdrop-blur-2xl md:grid">
            <div className="flex min-w-0 items-center gap-3">
              <button
                type="button"
                onClick={() => setNowPlaying(true)}
                aria-label="Open now playing"
                className="group relative size-14 shrink-0"
              >
                <Artwork
                  image={song.image}
                  eager
                  size="medium"
                  rounded="rounded-lg"
                  className="size-14 shadow-lg"
                />
                <span className="absolute inset-0 grid place-items-center rounded-lg bg-black/50 text-white opacity-0 transition group-hover:opacity-100">
                  <ChevronUpIcon className="size-5" />
                </span>
              </button>
              <div className="min-w-0">
                <Link
                  to={`/song/${song.id}`}
                  className="block truncate font-semibold hover:underline"
                >
                  {song.title}
                </Link>
                <Artists />
              </div>
              <LikeButton item={song} />
            </div>
            <div className="flex flex-col items-center gap-1">
              <div className="flex items-center gap-2">
                <ShuffleButton />
                <PrevButton />
                <PlayPause />
                <NextButton />
                <RepeatButton />
              </div>
              <SeekBar className="max-w-xl" size="sm" bars={80} />
            </div>
            <div className="flex items-center justify-end gap-1">
              <QueueButton />
              <VolumeControl className="max-lg:hidden" />
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
