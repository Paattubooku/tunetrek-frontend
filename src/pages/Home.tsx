import { useQuery } from "@tanstack/react-query";
import { MapPinIcon, PauseIcon, PlayIcon, SparklesIcon } from "lucide-react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { useEffect, useState } from "react";
import { Link } from "react-router";
import { Artwork } from "@/components/media/Artwork";
import { EqBars } from "@/components/media/EqBars";
import { LikeButton } from "@/components/media/LikeButton";
import { Shelf } from "@/components/media/Shelf";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useArtColor } from "@/hooks/use-art-color";
import { geoQuery, homeQuery, recentQuery, trendingQuery, useLanguages, useSignedInQuery } from "@/lib/api/queries";
import { artistNames, img, isSong, type Song } from "@/lib/api/types";
import { cn, greeting } from "@/lib/utils";
import { useAuth } from "@/stores/auth";
import { usePlayer } from "@/stores/player";
import { LANGUAGES, usePrefs } from "@/stores/prefs";
import { ErrorState } from "./_shared";

export default function Home() {
  const languages = useLanguages();
  const geo = useQuery(geoQuery);
  const home = useQuery({ ...homeQuery(geo.data, languages), enabled: !geo.isLoading });
  const trending = useQuery(trendingQuery(languages));
  const recent = useSignedInQuery(recentQuery);
  const username = useAuth((a) => a.username);
  const songs = (trending.data ?? []).filter(isSong);
  const quick = (recent.data?.length ? recent.data : songs).slice(0, 8);

  return (
    <div className="flex flex-col gap-10">
      <section>
        <motion.h1 initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="font-display text-3xl font-extrabold tracking-tight sm:text-4xl">
          {greeting()}
          {username && <span className="text-gradient">, {username}</span>}
        </motion.h1>
        <LanguageChips />
      </section>

      {songs.length ? <Spotlight songs={songs.slice(0, 6)} /> : trending.isLoading ? <Skeleton className="h-72 w-full rounded-3xl sm:h-80" /> : null}

      {!!quick.length && (
        <section>
          <h2 className="mb-3 font-display text-xl font-bold tracking-tight sm:text-2xl">{recent.data?.length ? "Jump back in" : "Trending now"}</h2>
          <div className="grid grid-cols-2 gap-2 sm:gap-3 lg:grid-cols-4">
            {quick.map((s, i) => (
              <QuickTile key={s.id} song={s} list={quick} index={i} />
            ))}
          </div>
        </section>
      )}

      {home.isError ? (
        <ErrorState error={home.error} retry={() => void home.refetch()} />
      ) : home.isLoading || geo.isLoading ? (
        <div className="-mx-3 flex flex-col gap-10">
          <Shelf title="Loading" loading />
          <Shelf title="Loading" loading />
        </div>
      ) : (
        <div className="-mx-3 flex flex-col gap-10">
          {home.data?.city && (
            <Shelf
              title={home.data.city.title}
              subtitle={home.data.city.subtitle}
              items={home.data.city.items}
              action={
                <span className="mr-2 inline-flex items-center gap-1 rounded-full bg-primary/15 px-2.5 py-1 text-xs font-semibold text-primary">
                  <MapPinIcon className="size-3" /> {home.data.location.city}
                </span>
              }
            />
          )}
          {home.data?.sections.filter((s) => !!s).map((s) => (
            <Shelf key={s.key} title={s.title} subtitle={s.subtitle} items={s.items} />
          ))}
        </div>
      )}
    </div>
  );
}

function LanguageChips() {
  const languages = usePrefs((p) => p.languages);
  const setLanguages = usePrefs((p) => p.setLanguages);
  const toggle = (l: string) => setLanguages(languages.includes(l) ? languages.filter((x) => x !== l) : [...languages, l]);
  return (
    <div className="-mx-4 mt-4 flex gap-2 overflow-x-auto px-4 pb-1 scrollbar-none sm:mx-0 sm:px-0">
      <button
        type="button"
        onClick={() => setLanguages([])}
        className={cn("shrink-0 rounded-full border px-4 py-1.5 text-sm font-medium transition", !languages.length ? "border-transparent bg-foreground text-background" : "text-muted-foreground hover:text-foreground")}
      >
        For you
      </button>
      {LANGUAGES.slice(0, 10).map((l) => {
        const on = languages.includes(l);
        return (
          <motion.button
            layout
            key={l}
            type="button"
            aria-pressed={on}
            onClick={() => toggle(l)}
            className={cn("shrink-0 rounded-full border px-4 py-1.5 text-sm font-medium capitalize transition-colors", on ? "border-transparent bg-primary text-primary-foreground" : "text-muted-foreground hover:text-foreground")}
          >
            {l}
          </motion.button>
        );
      })}
    </div>
  );
}

/** Auto-rotating hero of trending songs, tinted by the current artwork. */
function Spotlight({ songs }: { songs: Song[] }) {
  const [i, setI] = useState(0);
  const [paused, setPaused] = useState(false);
  const reduce = useReducedMotion();
  const song = songs[i % songs.length] as Song;
  const [r, g, b] = useArtColor(img(song.image, "medium"));
  const playingId = usePlayer((s) => s.queue[s.index]?.id);
  const isPlaying = usePlayer((s) => s.isPlaying);
  const active = playingId === song.id;

  useEffect(() => {
    if (paused || reduce) return;
    const t = setInterval(() => setI((x) => (x + 1) % songs.length), 6000);
    return () => clearInterval(t);
  }, [paused, reduce, songs.length]);

  return (
    <section
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      className="relative isolate overflow-hidden rounded-3xl border border-white/10 text-white shadow-2xl"
      style={{ background: `linear-gradient(120deg, rgb(${r} ${g} ${b}) 0%, rgb(${Math.round(r * 0.35)} ${Math.round(g * 0.35)} ${Math.round(b * 0.35)}) 100%)`, transition: "background 700ms" }}
    >
      <AnimatePresence mode="popLayout">
        <motion.img
          key={song.id}
          src={img(song.image)}
          alt=""
          aria-hidden
          initial={{ opacity: 0, scale: 1.15 }}
          animate={{ opacity: 0.35, scale: 1.05 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 1 }}
          className="absolute inset-0 -z-10 size-full object-cover blur-2xl"
        />
      </AnimatePresence>
      <div className="absolute inset-0 -z-10 bg-linear-to-r from-black/60 via-black/30 to-transparent" />
      <div className="flex flex-col-reverse items-center gap-6 p-6 sm:flex-row sm:p-10">
        <div className="min-w-0 flex-1">
          <p className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-xs font-semibold tracking-wider uppercase backdrop-blur">
            <SparklesIcon className="size-3.5" /> Trending #{(i % songs.length) + 1}
          </p>
          <AnimatePresence mode="wait">
            <motion.div key={song.id} initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }} transition={{ duration: 0.35 }}>
              <Link to={`/song/${song.id}`} className="mt-4 line-clamp-2 block font-display text-3xl font-extrabold tracking-tight hover:underline sm:text-5xl">
                {song.title}
              </Link>
              <p className="mt-2 truncate text-white/75 sm:text-lg">{artistNames(song)}</p>
            </motion.div>
          </AnimatePresence>
          <div className="mt-6 flex items-center gap-3">
            <Button
              size="lg"
              className="bg-white text-black shadow-black/30 hover:bg-white/90"
              onClick={() => (active ? usePlayer.getState().toggle() : usePlayer.getState().playList(songs, i % songs.length, { kind: "home", title: "Trending" }))}
            >
              {active && isPlaying ? <PauseIcon className="fill-current" /> : <PlayIcon className="fill-current" />}
              {active && isPlaying ? "Pause" : "Play"}
            </Button>
            <LikeButton item={song} size="size-6" className="text-white/80" />
          </div>
          <div className="mt-6 flex gap-1.5" role="tablist" aria-label="Spotlight">
            {songs.map((s, j) => (
              <button
                key={s.id}
                type="button"
                role="tab"
                aria-selected={j === i % songs.length}
                aria-label={`Show ${s.title}`}
                onClick={() => setI(j)}
                className="relative h-1.5 w-8 overflow-hidden rounded-full bg-white/25"
              >
                {j === i % songs.length && (
                  <motion.span
                    key={`${i}-${paused}`}
                    className="absolute inset-y-0 left-0 rounded-full bg-white"
                    initial={{ width: reduce ? "100%" : "0%" }}
                    animate={{ width: "100%" }}
                    transition={{ duration: paused || reduce ? 0 : 6, ease: "linear" }}
                  />
                )}
              </button>
            ))}
          </div>
        </div>
        <AnimatePresence mode="wait">
          <motion.div key={song.id} initial={{ opacity: 0, rotate: -6, scale: 0.9 }} animate={{ opacity: 1, rotate: 0, scale: 1 }} exit={{ opacity: 0, rotate: 6, scale: 0.9 }} transition={{ type: "spring", stiffness: 180, damping: 20 }}>
            <Artwork image={song.image} eager rounded="rounded-2xl" className="w-44 shadow-2xl shadow-black/50 sm:w-60" />
          </motion.div>
        </AnimatePresence>
      </div>
    </section>
  );
}

function QuickTile({ song, list, index }: { song: Song; list: Song[]; index: number }) {
  const active = usePlayer((s) => s.queue[s.index]?.id === song.id);
  const isPlaying = usePlayer((s) => s.isPlaying);
  return (
    <motion.button
      type="button"
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: index * 0.04 }}
      whileTap={{ scale: 0.98 }}
      onClick={() => (active ? usePlayer.getState().toggle() : usePlayer.getState().playList(list, index, { kind: "home", title: "Quick picks" }))}
      className={cn("group flex items-center gap-3 overflow-hidden rounded-xl bg-foreground/[0.06] pr-3 text-left transition-colors hover:bg-foreground/10", active && "bg-primary/15")}
      aria-label={`Play ${song.title}`}
    >
      <Artwork image={song.image} size="medium" rounded="rounded-none" className="size-14 sm:size-16" />
      <div className="min-w-0 flex-1">
        <p className={cn("truncate text-sm font-semibold", active && "text-primary")}>{song.title}</p>
        <p className="truncate text-xs text-muted-foreground">{artistNames(song, 2)}</p>
      </div>
      {active && isPlaying ? (
        <EqBars />
      ) : (
        <span className="grid size-8 shrink-0 translate-x-2 place-items-center rounded-full bg-primary text-primary-foreground opacity-0 shadow-lg transition group-hover:translate-x-0 group-hover:opacity-100 max-sm:hidden">
          <PlayIcon className="ml-0.5 size-4 fill-current" />
        </span>
      )}
    </motion.button>
  );
}
