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
import { ErrorState } from "./_shared";
import { RevealText } from "@/components/motion/RevealText";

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
      <section className="-mb-2">
        <h1
          className="font-display text-[2rem] leading-tight font-extrabold tracking-tight min-[380px]:text-[2.35rem] sm:text-5xl"
          aria-label={`${greeting()}${username ? `, ${username}` : ""}`}
        >
          {username ? (
            <>
              <RevealText as="span" onLoad text={greeting()} />
              <RevealText as="span" onLoad delay={0.18} text={`, ${username}`} wordClassName="text-gradient" />
            </>
          ) : (
            <>
              <RevealText as="span" onLoad text={greeting().split(" ").slice(0, -1).join(" ")} />{" "}
              <RevealText as="span" onLoad delay={0.12} text={greeting().split(" ").slice(-1)[0] ?? ""} wordClassName="text-gradient" />
            </>
          )}
        </h1>
        <p className="mt-1 text-base text-muted-foreground sm:text-lg">Music for your mood</p>
      </section>

      {songs.length ? <Spotlight songs={songs.slice(0, 6)} /> : trending.isLoading ? <Skeleton className="h-48 w-full rounded-[1.75rem] sm:h-64 lg:h-80" /> : null}

      {!!quick.length && (
        <section className="@container">
          <RevealText text="Jump back in" className="mb-3 font-display text-xl font-bold tracking-tight sm:text-2xl" />
          <div className="grid grid-cols-1 gap-2.5 @[20rem]:grid-cols-2 @3xl:grid-cols-3 @5xl:grid-cols-4 sm:gap-3">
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
                      <span className="glass mr-1 inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-semibold text-primary">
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
      className={cn("glass group flex items-center gap-3 overflow-hidden rounded-2xl p-1.5 pr-3 text-left transition-colors hover:bg-accent", active && "edge-glow bg-linear-to-r from-primary/30 to-primary/10 shadow-[0_10px_30px_-14px_var(--glow)]")}
      aria-label={`Play ${song.title}`}
    >
      <Artwork image={song.image} size="medium" rounded="rounded-xl" className="size-14 shadow-md shadow-black/25 sm:size-16" />
      <div className="min-w-0 flex-1">
        <p className={cn("truncate font-display text-[15px] font-bold", active && "text-primary")}>{song.title}</p>
        <p className="truncate text-xs text-muted-foreground">{artistNames(song, 2)}</p>
      </div>
      {active && isPlaying ? (
        <EqBars />
      ) : (
        <span className="bg-brand shadow-glow grid size-8 shrink-0 translate-x-2 place-items-center rounded-full text-white opacity-0 transition group-hover:translate-x-0 group-hover:opacity-100 max-sm:hidden">
          <PlayIcon className="ml-0.5 size-4 fill-current" />
        </span>
      )}
    </motion.button>
  );
}
