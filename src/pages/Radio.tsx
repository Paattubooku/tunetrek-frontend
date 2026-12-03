import { useInfiniteQuery, useQuery } from "@tanstack/react-query";
import { RadioIcon, SearchIcon } from "lucide-react";
import { motion } from "motion/react";
import { useState } from "react";
import { Artwork } from "@/components/media/Artwork";
import { EqBars } from "@/components/media/EqBars";
import { CardGrid, CardGridSkeleton } from "@/components/media/Shelf";
import { Input } from "@/components/ui/input";
import { useDebounced } from "@/hooks/use-debounce";
import { playStation } from "@/hooks/use-play";
import { featuredRadioQuery, geoQuery, searchKindQuery, useLanguages } from "@/lib/api/queries";
import { type Card, cardTitle } from "@/lib/api/types";
import { usePlayer } from "@/stores/player";
import { ErrorState, SectionTitle } from "./_shared";

export default function Radio() {
  const languages = useLanguages();
  const geo = useQuery(geoQuery);
  const featured = useQuery({ ...featuredRadioQuery(geo.data, languages), enabled: !geo.isLoading });
  const onRadio = usePlayer((s) => (s.source?.kind === "radio" ? s.source.title : null));
  const playing = usePlayer((s) => s.isPlaying);

  return (
    <div className="flex flex-col gap-10">
      <section className="relative isolate overflow-hidden rounded-3xl bg-linear-to-br from-primary via-fuchsia-600 to-brand-2 p-6 text-white shadow-2xl sm:p-10">
        <motion.div
          aria-hidden
          className="absolute -top-24 -right-24 -z-10 size-80 rounded-full border-[28px] border-white/10"
          animate={{ scale: [1, 1.15, 1], opacity: [0.6, 0.2, 0.6] }}
          transition={{ duration: 4, repeat: Number.POSITIVE_INFINITY, ease: "easeInOut" }}
        />
        <motion.div
          aria-hidden
          className="absolute -top-8 -right-8 -z-10 size-48 rounded-full border-[20px] border-white/10"
          animate={{ scale: [1, 1.2, 1], opacity: [0.7, 0.25, 0.7] }}
          transition={{ duration: 4, delay: 0.6, repeat: Number.POSITIVE_INFINITY, ease: "easeInOut" }}
        />
        <RadioIcon className="size-10" />
        <h1 className="mt-4 font-display text-4xl font-black tracking-tight sm:text-5xl">Radio</h1>
        <p className="mt-2 max-w-lg text-white/80">Endless, hand-picked streams. Start from a station, an artist, or any song (use “Start song radio” in a track's menu).</p>
        {onRadio && (
          <p className="mt-5 inline-flex items-center gap-2 rounded-full bg-black/25 px-4 py-2 text-sm font-semibold backdrop-blur">
            <EqBars playing={playing} className="[&>span]:bg-white" /> On air: {onRadio}
          </p>
        )}
      </section>

      <section>
        <SectionTitle>Featured stations</SectionTitle>
        {featured.isError ? (
          <ErrorState error={featured.error} retry={() => void featured.refetch()} />
        ) : featured.isLoading || geo.isLoading ? (
          <CardGridSkeleton count={6} />
        ) : featured.data?.items.length ? (
          <CardGrid items={featured.data.items} className="-mx-0" />
        ) : (
          <p className="px-3 text-sm text-muted-foreground">No featured stations right now.</p>
        )}
      </section>

      <ArtistStation />
    </div>
  );
}

function ArtistStation() {
  const [q, setQ] = useState("");
  const dq = useDebounced(q.trim(), 300);
  const languages = useLanguages();
  const res = useInfiniteQuery(searchKindQuery("artists", dq));
  const artists = (res.data?.pages[0]?.items ?? []).slice(0, 8);
  const start = (c: Card) => void playStation({ type: "artist", name: cardTitle(c), artistId: c.id, ...(languages[0] ? { lang: languages[0] } : {}) }, { id: `artist:${c.id}`, title: cardTitle(c) });
  return (
    <section>
      <SectionTitle>Start an artist station</SectionTitle>
      <div className="relative px-3">
        <SearchIcon className="absolute top-1/2 left-7 size-4 -translate-y-1/2 text-muted-foreground" />
        <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Type an artist name…" className="max-w-md pl-11" aria-label="Artist name" />
      </div>
      <div className="mt-4 flex flex-wrap gap-3 px-3">
        {artists.map((a, i) => (
          <motion.button
            key={a.id}
            type="button"
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: i * 0.03 }}
            onClick={() => start(a)}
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
