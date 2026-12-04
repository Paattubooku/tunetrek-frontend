import { useInfiniteQuery, useQuery } from "@tanstack/react-query";
import { HeadphonesIcon, RadioIcon, SearchIcon, SparklesIcon } from "lucide-react";
import { motion } from "motion/react";
import { useState } from "react";
import { Artwork } from "@/components/media/Artwork";
import {
  ArtistStationTile,
  NowOnAir,
  PersonalStationCard,
  RecentStationChip,
  StationTile,
} from "@/components/radio/Stations";
import { HRow } from "@/components/media/HRow";
import { Skeleton } from "@/components/ui/skeleton";
import { Input } from "@/components/ui/input";
import { useDebounced } from "@/hooks/use-debounce";
import { playStation } from "@/hooks/use-play";
import { myRadioQuery, radioBrowseQuery, searchKindQuery, useLanguages, useSignedInQuery } from "@/lib/api/queries";
import { type Card, cardTitle } from "@/lib/api/types";
import { useSignedIn } from "@/stores/auth";
import { usePlayer } from "@/stores/player";
import { useRecentStations } from "@/stores/recent-stations";
import { ErrorState, SectionTitle } from "./_shared";
import { Ribbons } from "@/components/layout/Aurora";
import { RevealText } from "@/components/motion/RevealText";

const reveal = {
  initial: { opacity: 0 },
  whileInView: { opacity: 1 },
  viewport: { once: true },
  transition: { duration: 0.5, ease: "easeOut" },
} as const;

export default function Radio() {
  const signedIn = useSignedIn();
  const onAir = usePlayer((s) => s.source?.kind === "radio" && !!s.stationId);
  return (
    <div className="page-stack">
      {onAir ? <NowOnAir /> : <Hero />}
      {signedIn && <YourStations />}
      <RecentStations />
      <Directory />
      <ArtistSearch />
    </div>
  );
}

function Hero() {
  return (
    <section className="edge-glow relative isolate overflow-hidden rounded-[1.75rem] p-6 text-white shadow-glow-lg sm:p-10" style={{ background: "linear-gradient(125deg,#24123a,#150b24 55%,#1d0b22)" }}>
      <span aria-hidden className="absolute -top-20 -right-16 -z-10 size-72 rounded-full bg-primary/30 blur-3xl" />
      <Ribbons className="pointer-events-none absolute inset-x-0 bottom-0 -z-10 h-32 w-full opacity-80" />
      {/* Glowing headphones with pulsing rings, like the reference hero */}
      <div aria-hidden className="absolute top-1/2 right-4 -z-10 grid size-32 -translate-y-1/2 place-items-center sm:right-10 sm:size-44">
        <motion.span
          className="absolute inset-0 rounded-full border-2 border-primary/40"
          animate={{ scale: [1, 1.18, 1], opacity: [0.7, 0.15, 0.7] }}
          transition={{ duration: 4, repeat: Number.POSITIVE_INFINITY, ease: "easeInOut" }}
        />
        <span className="absolute inset-5 rounded-full bg-brand opacity-30 blur-xl" />
        <HeadphonesIcon className="size-16 text-brand-1 drop-shadow-[0_0_18px_var(--glow)] sm:size-24" strokeWidth={1.5} />
      </div>
      <span className="chip-caps glass inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[10px]">
        <RadioIcon className="size-3.5" /> Live stations
      </span>
      <h1 className="mt-4 font-display text-4xl font-black tracking-tight sm:text-5xl">
        <span className="text-gradient">Radio</span>
      </h1>
      <p className="mt-2 max-w-[15rem] text-sm text-white/75 sm:max-w-lg sm:text-base">Endless music for every mood, decade and artist. Skip what you don't like and stations learn as they play.</p>
    </section>
  );
}

function YourStations() {
  const q = useSignedInQuery(myRadioQuery);
  if (q.isError) return null;
  if (q.isLoading)
    return (
      <section>
        <SectionTitle>Your stations</SectionTitle>
        <div className="grid gap-3 sm:grid-cols-2 sm:gap-4">
          <Skeleton className="h-40 rounded-3xl sm:h-44" />
          <Skeleton className="h-40 rounded-3xl sm:h-44" />
        </div>
      </section>
    );
  const d = q.data;
  if (!d) return null;
  return (
    <>
      <motion.section {...reveal}>
        <SectionTitle>Your stations</SectionTitle>
        {d.coldStart ? (
          <div className="glass edge-glow flex items-center gap-4 rounded-3xl p-5 shadow-glow">
            <span className="grid size-12 shrink-0 place-items-center rounded-2xl bg-brand text-white shadow-glow">
              <SparklesIcon className="size-6" />
            </span>
            <div>
              <p className="font-display text-lg font-bold">My Radio is warming up</p>
              <p className="text-sm text-muted-foreground">Play and like a few songs to unlock My Radio and Discovery Radio, built from your taste.</p>
            </div>
          </div>
        ) : (
          <div className="grid gap-3 sm:grid-cols-2 sm:gap-4">
            {d.stations.map((s) => (
              <PersonalStationCard key={s.id} station={s} />
            ))}
          </div>
        )}
      </motion.section>
      {d.artists.length >= 2 && (
        <motion.section {...reveal}>
          <SectionTitle>Radio from your artists</SectionTitle>
          <HRow>
            {d.artists.map((a) => (
              <ArtistStationTile key={a.id} id={`artist:${a.id}`} name={a.name} image={a.image} {...(d.languages.length ? { lang: d.languages.join(",") } : {})} />
            ))}
          </HRow>
        </motion.section>
      )}
    </>
  );
}

function RecentStations() {
  const stations = useRecentStations((s) => s.stations);
  if (!stations.length) return null;
  return (
    <motion.section {...reveal}>
      <SectionTitle>Recently played stations</SectionTitle>
      <HRow>
        {stations.map((s) => (
          <RecentStationChip key={s.id} station={s} />
        ))}
      </HRow>
    </motion.section>
  );
}

const SUBTITLES: Record<string, string> = {
  moods: "Party, chill, romance, workout and more",
  decades: "Classics and throwbacks, era by era",
  artists: "Popular artists, nonstop",
  devotional: "Bhakti, prayers and classical",
  kids: "Rhymes and songs for little ones",
};

function Directory() {
  const languages = useLanguages();
  const q = useQuery(radioBrowseQuery(languages));
  if (q.isError) return <ErrorState error={q.error} retry={() => void q.refetch()} />;
  if (q.isLoading)
    return (
      <section>
        <Skeleton className="mb-3 h-6 w-48" />
        <div className="flex gap-3 overflow-hidden">
          {Array.from({ length: 6 }, (_, i) => (
            <Skeleton key={i} className="aspect-square w-[40%] shrink-0 rounded-2xl sm:w-[28%] md:w-[22%] lg:w-[17%]" />
          ))}
        </div>
      </section>
    );
  const shelves = q.data?.shelves ?? [];
  if (!shelves.length) return <p className="text-sm text-muted-foreground">No stations for your languages right now.</p>;
  return (
    <>
      {shelves.map((shelf) => (
        <motion.section key={shelf.key} {...reveal}>
          <RevealText text={shelf.title} className="font-display text-xl font-bold tracking-tight sm:text-2xl" />
          <p className="mb-3 text-sm text-muted-foreground">{SUBTITLES[shelf.key]}</p>
          <HRow>
            {shelf.key === "artists"
              ? shelf.stations.map((s) => <ArtistStationTile key={s.id} id={s.id} name={s.name} image={s.image} lang={s.lang} />)
              : shelf.stations.map((s) => <StationTile key={s.id} station={s} />)}
          </HRow>
        </motion.section>
      ))}
    </>
  );
}

function ArtistSearch() {
  const [q, setQ] = useState("");
  const dq = useDebounced(q.trim(), 300);
  const languages = useLanguages();
  const res = useInfiniteQuery(searchKindQuery("artists", dq));
  const artists = (res.data?.pages[0]?.items ?? []).slice(0, 8);
  const start = (c: Card) =>
    void playStation(
      { type: "artist", name: cardTitle(c), artistId: c.id, ...(languages.length ? { lang: languages.join(",") } : {}) },
      { id: `artist:${c.id}`, title: cardTitle(c), image: c.image },
    );
  return (
    <section>
      <SectionTitle>Start any artist station</SectionTitle>
      <div className="relative">
        <SearchIcon className="absolute top-1/2 left-4 size-4 -translate-y-1/2 text-muted-foreground" />
        <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Type an artist name…" className="max-w-md pl-11" aria-label="Artist name" />
      </div>
      <div className="mt-4 flex flex-wrap gap-3">
        {artists.map((a, i) => (
          <motion.button
            key={a.id}
            type="button"
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: i * 0.03 }}
            onClick={() => start(a)}
            aria-label={`Play ${cardTitle(a)} radio`}
            className="flex items-center gap-3 rounded-full bg-secondary py-1.5 pr-5 pl-1.5 text-sm font-semibold transition hover:bg-accent"
          >
            <Artwork image={a.image} size="small" rounded="rounded-full" className="size-9" />
            {cardTitle(a)}
            <RadioIcon className="size-4 text-primary" />
          </motion.button>
        ))}
      </div>
    </section>
  );
}
