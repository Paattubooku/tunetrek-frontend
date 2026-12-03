import { ClockIcon, PlayIcon } from "lucide-react";
import { motion } from "motion/react";
import { Link } from "react-router";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import type { Song } from "@/lib/api/types";
import { cn, formatCount, formatDuration } from "@/lib/utils";
import { type QueueSource, usePlayer } from "@/stores/player";
import { Artwork } from "./Artwork";
import { EqBars } from "./EqBars";
import { LikeButton } from "./LikeButton";
import { SongMenu } from "./SongMenu";
import {
  REVEAL_DURATION,
  REVEAL_EASE,
  REVEAL_FROM,
  REVEAL_MARGIN,
  REVEAL_TO,
} from "@/components/motion/use-stagger-reveal";

/** Songs that get their own beat when a list first appears; later ones reveal as they scroll in. */
const SONG_STAGGER_ROWS = 10;
const SONG_STEP = 0.06;

type Props = {
  songs: Song[];
  source?: QueueSource;
  showArt?: boolean;
  showAlbum?: boolean;
  showPlays?: boolean;
  numbered?: boolean;
  onRemove?: (s: Song, i: number) => void;
  /** Recommendation lists: the song menu offers "Hide this song" / "Don't recommend". */
  hideable?: boolean;
  className?: string;
};

/** Responsive track table: number/eq · art · title/artists · album · plays · like · time · menu. */
export function TrackList({
  songs,
  source,
  showArt = true,
  showAlbum = false,
  showPlays = false,
  numbered = true,
  onRemove,
  hideable,
  className,
}: Props) {
  const playingId = usePlayer((s) => s.queue[s.index]?.id);
  const isPlaying = usePlayer((s) => s.isPlaying);
  const play = (i: number) => {
    const p = usePlayer.getState();
    if (songs[i]?.id === playingId) return p.toggle();
    p.playList(songs, i, source);
  };
  // Tapping anywhere on a row plays it; links, buttons and the song menu keep their own job.
  const rowTap = (e: React.MouseEvent, i: number) => {
    if (
      (e.target as HTMLElement).closest(
        "a,button,input,[role=menu],[role=menuitem],[role=dialog]",
      )
    )
      return;
    if (songs[i]?.id === playingId) {
      if (!usePlayer.getState().isPlaying) usePlayer.getState().toggle();
      return;
    }
    play(i);
  };
  return (
    <div role="list" className={cn("-mx-3 flex flex-col", className)}>
      <div className="mb-1 hidden grid-cols-[2.5rem_1fr_auto] items-center gap-3 border-b px-3 pb-2 text-xs font-medium tracking-wider text-muted-foreground uppercase md:grid md:grid-cols-[2.5rem_minmax(0,1.6fr)_minmax(0,1fr)_7rem]">
        <span className="text-center">#</span>
        <span>Title</span>
        <span className={cn(!showAlbum && !showPlays && "invisible")}>
          {showAlbum ? "Album" : showPlays ? "Plays" : ""}
        </span>
        <span className="flex justify-end pr-10">
          <ClockIcon className="size-4" />
        </span>
      </div>
      {songs.map((s, i) => {
        const active = s.id === playingId;
        return (
          <motion.div
            role="listitem"
            key={`${s.id}-${i}`}
            // Same soft blur-to-sharp fade as the cards: the first screenful staggers in,
            // later songs reveal one by one as they scroll in.
            initial={REVEAL_FROM}
            whileInView={REVEAL_TO}
            viewport={{ once: true, margin: REVEAL_MARGIN }}
            transition={{
              duration: REVEAL_DURATION,
              ease: REVEAL_EASE,
              delay: i < SONG_STAGGER_ROWS ? i * SONG_STEP : 0,
            }}
            onClick={(e) => rowTap(e, i)}
            className={cn(
              "group grid cursor-pointer select-none grid-cols-[2.5rem_minmax(0,1fr)_auto] items-center gap-3 rounded-xl px-3 py-2 transition-colors hover:bg-foreground/5 md:grid-cols-[2.5rem_minmax(0,1.6fr)_minmax(0,1fr)_7rem]",
              active && "bg-primary/10 hover:bg-primary/15",
            )}
          >
            <button
              type="button"
              onClick={() => play(i)}
              aria-label={
                active && isPlaying ? `Pause ${s.title}` : `Play ${s.title}`
              }
              className="relative grid size-10 place-items-center"
            >
              {showArt ? (
                <>
                  <Artwork
                    image={s.image}
                    size="small"
                    rounded="rounded-lg"
                    className="size-10"
                  />
                  <span
                    className={cn(
                      "absolute inset-0 grid place-items-center rounded-lg bg-black/50 text-white opacity-0 transition-opacity group-hover:opacity-100",
                      active && "opacity-100",
                    )}
                  >
                    {active ? (
                      <EqBars playing={isPlaying} />
                    ) : (
                      <PlayIcon className="size-4 fill-current" />
                    )}
                  </span>
                </>
              ) : (
                <>
                  <span
                    className={cn(
                      "text-sm tabular-nums text-muted-foreground group-hover:hidden",
                      active && "hidden",
                    )}
                  >
                    {numbered ? i + 1 : "•"}
                  </span>
                  <span
                    className={cn(
                      "hidden group-hover:block",
                      active && "block",
                    )}
                  >
                    {active ? (
                      <EqBars playing={isPlaying} />
                    ) : (
                      <PlayIcon className="size-4 fill-current" />
                    )}
                  </span>
                </>
              )}
            </button>
            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <span
                  className={cn(
                    "truncate font-medium",
                    active && "text-primary",
                  )}
                >
                  {s.title}
                </span>
                {s.explicit && <Badge className="shrink-0">E</Badge>}
              </div>
              <div className="truncate text-sm text-muted-foreground">
                {s.artists.slice(0, 3).map((a, j) => (
                  <span key={a.id + j}>
                    {j > 0 && ", "}
                    <Link
                      to={`/artist/${a.id}`}
                      className="hover:text-foreground hover:underline"
                    >
                      {a.name}
                    </Link>
                  </span>
                ))}
                {!s.artists.length &&
                  (s.subtitle && s.subtitle !== s.title
                    ? s.subtitle
                    : (s.album?.name ?? ""))}
              </div>
            </div>
            <div className="hidden min-w-0 truncate text-sm text-muted-foreground md:block">
              {showAlbum && s.album ? (
                <Link
                  to={`/album/${s.album.id}`}
                  className="hover:text-foreground hover:underline"
                >
                  {s.album.name}
                </Link>
              ) : showPlays && s.playCount ? (
                formatCount(s.playCount)
              ) : null}
            </div>
            <div className="flex items-center justify-end gap-1">
              <LikeButton
                item={s}
                size="size-4"
                className="opacity-0 group-hover:opacity-100 aria-pressed:opacity-100 max-md:hidden"
              />
              <span className="w-10 text-right text-sm tabular-nums text-muted-foreground max-sm:hidden">
                {s.durationSec ? formatDuration(s.durationSec) : ""}
              </span>
              <SongMenu
                song={s}
                hideable={hideable}
                {...(onRemove ? { onRemove: () => onRemove(s, i) } : {})}
              />
            </div>
          </motion.div>
        );
      })}
    </div>
  );
}

export function TrackListSkeleton({ rows = 8 }: { rows?: number }) {
  return (
    <div className="-mx-3 flex flex-col gap-1">
      {Array.from({ length: rows }, (_, i) => (
        <div key={i} className="flex items-center gap-3 px-3 py-2">
          <Skeleton className="size-10 rounded-lg" />
          <div className="flex-1 space-y-2">
            <Skeleton className="h-3.5 w-2/5" />
            <Skeleton className="h-3 w-1/4" />
          </div>
        </div>
      ))}
    </div>
  );
}
