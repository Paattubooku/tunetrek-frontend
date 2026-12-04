import useEmblaCarousel from "embla-carousel-react";
import { WheelGesturesPlugin } from "embla-carousel-wheel-gestures";
import { PauseIcon, PlayIcon, SparklesIcon } from "lucide-react";
import { useReducedMotion } from "motion/react";
import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router";
import { useArtColor } from "@/hooks/use-art-color";
import { artistNames, img, type Song } from "@/lib/api/types";
import { cn } from "@/lib/utils";
import { usePlayer } from "@/stores/player";
import { Ribbons } from "@/components/layout/Aurora";
import { VinylArt } from "./VinylArt";
import { LikeButton } from "./LikeButton";

const INTERVAL = 6000;

/**
 * Swipeable, auto-advancing hero of trending songs.
 * Every slide has the same fixed height and the same art-left / text-right layout,
 * so nothing jumps between slides on any screen size.
 */
export function Spotlight({ songs }: { songs: Song[] }) {
  const reduce = useReducedMotion();
  const [ref, api] = useEmblaCarousel({ loop: true, align: "start", duration: 32 }, [WheelGesturesPlugin()]);
  const [selected, setSelected] = useState(0);
  const [paused, setPaused] = useState(false);

  const onSelect = useCallback(() => api && setSelected(api.selectedScrollSnap()), [api]);
  useEffect(() => {
    if (!api) return;
    api.on("select", onSelect).on("reInit", onSelect);
    // Pause auto-advance while the user is swiping.
    const hold = () => setPaused(true);
    const release = () => setPaused(false);
    api.on("pointerDown", hold).on("pointerUp", release);
    return () => {
      api.off("select", onSelect).off("reInit", onSelect).off("pointerDown", hold).off("pointerUp", release);
    };
  }, [api, onSelect]);
  useEffect(() => {
    if (!api || paused || reduce) return;
    const t = setInterval(() => api.scrollNext(), INTERVAL);
    return () => clearInterval(t);
  }, [api, paused, reduce, selected]);

  return (
    <section aria-roledescription="carousel" aria-label="Trending songs" onMouseEnter={() => setPaused(true)} onMouseLeave={() => setPaused(false)} className="relative">
      <div ref={ref} className="-mx-0.5 overflow-hidden">
        <div className="flex touch-pan-y">
          {songs.map((s, i) => (
            <Slide key={s.id} song={s} songs={songs} index={i} />
          ))}
        </div>
      </div>
      <div className="mt-3 flex justify-center gap-1.5" role="tablist" aria-label="Choose a trending song">
        {songs.map((s, i) => (
          <button
            key={s.id}
            type="button"
            role="tab"
            aria-selected={i === selected}
            aria-label={`Show ${s.title}`}
            onClick={() => api?.scrollTo(i)}
            className={cn("h-1.5 rounded-full transition-all duration-300", i === selected ? "bg-brand w-7 shadow-[0_0_10px_var(--glow)]" : "w-1.5 bg-foreground/25 hover:bg-foreground/50")}
          />
        ))}
      </div>
    </section>
  );
}

function Slide({ song, songs, index }: { song: Song; songs: Song[]; index: number }) {
  const [r, g, b] = useArtColor(img(song.image, "medium"));
  const active = usePlayer((s) => s.queue[s.index]?.id === song.id);
  const playing = usePlayer((s) => s.isPlaying) && active;
  const play = () => (active ? usePlayer.getState().toggle() : usePlayer.getState().playList(songs, index, { kind: "home", title: "Trending" }));
  return (
    <div className="min-w-0 shrink-0 grow-0 basis-full px-0.5 py-1" role="group" aria-roledescription="slide" aria-label={`${index + 1} of ${songs.length}`}>
      {/* A dark glass card in both themes, tinted by the cover, with a violet → magenta edge. */}
      <div
        className="edge-glow shadow-glow-lg relative grid h-48 grid-cols-[auto_minmax(0,1fr)] items-center gap-3 overflow-hidden rounded-[1.75rem] p-3.5 text-white sm:h-64 sm:gap-8 sm:p-8 lg:h-80 lg:gap-10 lg:p-10"
        style={{
          background: `radial-gradient(120% 140% at 12% 20%, rgb(${r} ${g} ${b} / 0.42), transparent 60%), linear-gradient(125deg, #24123a 0%, #150b24 55%, #1d0b22 100%)`,
          transition: "background 600ms",
        }}
      >
        <Ribbons className="pointer-events-none absolute -right-10 -bottom-6 h-32 w-[30rem] max-w-none opacity-50" />
        <Link to={`/song/${song.id}`} tabIndex={-1} aria-hidden className="block">
          <VinylArt image={song.image} eager={index === 0} spin={playing} rounded="rounded-2xl" className="h-[6.75rem] min-[400px]:h-28 sm:h-48 lg:h-60" />
        </Link>
        <div className="relative flex min-w-0 flex-col items-start">
          <p className="glass inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[10px] font-semibold tracking-wider text-white uppercase sm:text-xs">
            <SparklesIcon className="size-3" /> Trending #{index + 1}
          </p>
          <Link to={`/song/${song.id}`} className="mt-2 line-clamp-2 w-full font-display text-lg leading-tight min-[400px]:text-xl font-extrabold tracking-tight text-balance hover:underline sm:mt-3 sm:text-3xl lg:text-5xl">
            {song.title}
          </Link>
          <p className="mt-1 w-full truncate text-sm text-white/70 sm:mt-2 sm:text-base lg:text-lg">{artistNames(song)}</p>
          <div className="mt-3 flex items-center gap-2 sm:mt-6 sm:gap-3">
            <button
              type="button"
              onClick={play}
              aria-label={playing ? `Pause ${song.title}` : `Play ${song.title}`}
              className="bg-brand shadow-glow inline-flex h-10 items-center gap-1.5 rounded-full px-4 text-sm font-semibold text-white transition active:scale-95 sm:h-12 sm:gap-2 sm:px-7 sm:text-base"
            >
              {playing ? <PauseIcon className="size-4 fill-current sm:size-5" /> : <PlayIcon className="size-4 fill-current sm:size-5" />}
              {playing ? "Pause" : "Play"}
            </button>
            <span className="grid size-10 place-items-center rounded-full border border-white/20 bg-white/5 sm:size-12">
              <LikeButton item={song} size="size-5" className="text-white/90 hover:text-white" />
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
