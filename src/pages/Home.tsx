import { useQuery } from "@tanstack/react-query";
import { MapPinIcon, PlayIcon } from "lucide-react";
import { motion } from "motion/react";
import { Artwork } from "@/components/media/Artwork";
import { ForYou } from "@/components/foryou/ForYou";
import { EqBars } from "@/components/media/EqBars";
import { Shelf } from "@/components/media/Shelf";
import { Spotlight } from "@/components/media/Spotlight";
import { Skeleton } from "@/components/ui/skeleton";
import { geoQuery, homeQuery, recentQuery, trendingQuery, useLanguages, useSignedInQuery } from "@/lib/api/queries";
import { artistNames, isSong, type Song } from "@/lib/api/types";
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
  const signedIn = useAuth((a) => !!a.user);
  const songs = (trending.data ?? []).filter(isSong);
  // Signed-in listening history only; JioSaavn's own "Trending Now" shelf below covers trending.
  const quick = (recent.data ?? []).slice(0, 8);

  return (
    <div className="page-stack">
      <section>
        <motion.h1 initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="font-display text-2xl font-extrabold tracking-tight min-[380px]:text-3xl sm:text-4xl">
          {greeting()}
          {username && <span className="text-gradient">, {username}</span>}
        </motion.h1>
        <LanguageChips />
      </section>

      {songs.length ? <Spotlight songs={songs.slice(0, 6)} /> : trending.isLoading ? <Skeleton className="h-44 w-full rounded-3xl sm:h-64 lg:h-80" /> : null}

      {!!quick.length && (
        <section className="@container">
          <h2 className="mb-3 font-display text-xl font-bold tracking-tight sm:text-2xl">Jump back in</h2>
          <div className="grid grid-cols-1 gap-2 @[22rem]:grid-cols-2 @3xl:grid-cols-3 @5xl:grid-cols-4 sm:gap-3">
            {quick.map((s, i) => (
              <QuickTile key={s.id} song={s} list={quick} index={i} />
            ))}
          </div>
        </section>
      )}

      {signedIn && <ForYou />}

      {home.isError ? (
        <ErrorState error={home.error} retry={() => void home.refetch()} />
      ) : home.isLoading || geo.isLoading ? (
        <div className="page-stack">
          <Shelf title="Loading" loading />
          <Shelf title="Loading" loading />
        </div>
      ) : (
        <div className="page-stack">
          {/* Landing order, as on JioSaavn: the city shelf sits at its own position among the others. */}
          {[...(home.data?.sections ?? []), home.data?.city]
            .filter((x): x is NonNullable<typeof x> => !!x)
            .sort((a, b) => a.position - b.position)
            .map((s) =>
              s.key === "city_mod" ? (
                <Shelf
                  key={s.key}
                  title={s.title}
                  subtitle={s.subtitle}
                  items={s.items}
                  action={
                    // Hidden when the shelf is the state's main city (fallback), so the chip never contradicts the title.
                    home.data?.location.matched !== false && (
                      <span className="mr-2 inline-flex items-center gap-1 rounded-full bg-primary/15 px-2.5 py-1 text-xs font-semibold text-primary">
                        <MapPinIcon className="size-3" /> {home.data?.location.city}
                      </span>
                    )
                  }
                />
              ) : (
                <Shelf key={s.key} title={s.title} subtitle={s.subtitle} items={s.items} />
              ),
            )}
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
