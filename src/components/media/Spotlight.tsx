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
import { Artwork } from "./Artwork";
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
      <div ref={ref} className="overflow-hidden rounded-3xl">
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
            className={cn("h-1.5 rounded-full transition-all duration-300", i === selected ? "w-6 bg-foreground" : "w-1.5 bg-foreground/25 hover:bg-foreground/50")}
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
    <div className="min-w-0 shrink-0 grow-0 basis-full" role="group" aria-roledescription="slide" aria-label={`${index + 1} of ${songs.length}`}>
      <div
        className="relative isolate grid h-44 grid-cols-[auto_minmax(0,1fr)] items-center gap-4 overflow-hidden rounded-3xl p-4 text-white sm:h-64 sm:gap-8 sm:p-8 lg:h-80 lg:gap-10 lg:p-10"
        style={{ background: `linear-gradient(115deg, rgb(${r} ${g} ${b}) 0%, rgb(${Math.round(r * 0.3)} ${Math.round(g * 0.3)} ${Math.round(b * 0.3)}) 100%)`, transition: "background 600ms" }}
      >
        <img src={img(song.image, "medium")} alt="" aria-hidden className="absolute inset-0 -z-10 size-full scale-125 object-cover opacity-30 blur-2xl" />
        <div className="absolute inset-0 -z-10 bg-linear-to-r from-black/40 via-black/20 to-black/50" />
        <Link to={`/song/${song.id}`} tabIndex={-1} aria-hidden className="block">
          <Artwork image={song.image} eager={index === 0} rounded="rounded-2xl" className="w-28 shadow-2xl shadow-black/40 sm:w-48 lg:w-60" />
        </Link>
        <div className="flex min-w-0 flex-col items-start">
          <p className="inline-flex items-center gap-1 rounded-full bg-white/15 px-2.5 py-0.5 text-[10px] font-semibold tracking-wider uppercase backdrop-blur sm:text-xs">
            <SparklesIcon className="size-3" /> Trending #{index + 1}
          </p>
          <Link to={`/song/${song.id}`} className="mt-2 line-clamp-2 w-full font-display text-lg leading-tight font-extrabold tracking-tight text-balance hover:underline sm:mt-3 sm:text-3xl lg:text-5xl">
            {song.title}
          </Link>
          <p className="mt-1 w-full truncate text-sm text-white/75 sm:mt-2 sm:text-base lg:text-lg">{artistNames(song)}</p>
          <div className="mt-3 flex items-center gap-2 sm:mt-6 sm:gap-3">
            <button
              type="button"
              onClick={play}
              aria-label={playing ? `Pause ${song.title}` : `Play ${song.title}`}
              className="inline-flex h-9 items-center gap-1.5 rounded-full bg-white px-4 text-sm font-semibold text-black shadow-lg transition active:scale-95 sm:h-12 sm:gap-2 sm:px-7 sm:text-base"
            >
              {playing ? <PauseIcon className="size-4 fill-current sm:size-5" /> : <PlayIcon className="size-4 fill-current sm:size-5" />}
              {playing ? "Pause" : "Play"}
            </button>
            <LikeButton item={song} size="size-5 sm:size-6" className="text-white/85 hover:text-white" />
          </div>
        </div>
      </div>
    </div>
  );
}
