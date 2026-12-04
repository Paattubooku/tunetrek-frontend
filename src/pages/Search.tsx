import { useInfiniteQuery, useQuery } from "@tanstack/react-query";
import { HistoryIcon, PlayIcon, SearchIcon, XIcon } from "lucide-react";
import { motion } from "motion/react";
import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router";
import { Artwork } from "@/components/media/Artwork";
import { CardGrid, CardGridSkeleton, Shelf } from "@/components/media/Shelf";
import { TrackList, TrackListSkeleton } from "@/components/media/TrackList";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useDebounced } from "@/hooks/use-debounce";
import { cardHref, usePlayCard } from "@/hooks/use-play";
import { chartsQuery, type SearchKind, searchKindQuery, searchQuery, topSearchesQuery, useLanguages } from "@/lib/api/queries";
import { type Card, cardSubtitle, cardTitle, isSong } from "@/lib/api/types";
import { clearRecentSearches, pushRecentSearch, recentSearches } from "@/lib/recent-searches";
import { cn } from "@/lib/utils";
import { EmptyState, ErrorState, LoadMore, SectionTitle } from "./_shared";
import { RevealText } from "@/components/motion/RevealText";

const TABS = ["all", "songs", "artists", "albums", "playlists"] as const;
type Tab = (typeof TABS)[number];

export default function Search() {
  const [params, setParams] = useSearchParams();
  const [q, setQ] = useState(params.get("q") ?? "");
  const tab = (TABS as readonly string[]).includes(params.get("tab") ?? "") ? (params.get("tab") as Tab) : "all";
  const dq = useDebounced(q.trim(), 300);

  useEffect(() => {
    const next = new URLSearchParams(params);
    if (dq) next.set("q", dq);
    else next.delete("q");
    if (next.toString() !== params.toString()) setParams(next, { replace: true });
    if (dq.length > 1) {
      const t = setTimeout(() => pushRecentSearch(dq), 1500);
      return () => clearTimeout(t);
    }
  }, [dq, params, setParams]);

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="font-display text-[2rem] leading-tight font-extrabold tracking-tight sm:text-4xl">
          <span className="text-gradient">Search</span>
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">Songs, artists, albums and playlists</p>
      </div>
      <div className="group/search relative">
        <SearchIcon className="absolute top-1/2 left-5 size-5 -translate-y-1/2 text-muted-foreground transition-colors group-focus-within/search:text-primary" />
        <input
          autoFocus
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="What do you want to listen to?"
          aria-label="Search"
          className="glass-strong h-14 w-full rounded-[1.4rem] pr-12 pl-14 text-base font-medium outline-none transition placeholder:text-muted-foreground focus:border-primary focus:shadow-[0_0_0_3px_color-mix(in_oklab,var(--primary)_22%,transparent),0_12px_36px_-12px_var(--glow)]"
        />
        {q && (
          <button type="button" aria-label="Clear search" onClick={() => setQ("")} className="absolute top-1/2 right-4 -translate-y-1/2 rounded-full p-1 text-muted-foreground hover:bg-accent hover:text-foreground">
            <XIcon className="size-5" />
          </button>
        )}
      </div>
      {dq.length < 2 ? (
        <Browse onPick={setQ} />
      ) : (
        <Tabs
          value={tab}
          onValueChange={(v) => {
            const next = new URLSearchParams(params);
            if (v === "all") next.delete("tab");
            else next.set("tab", v);
            setParams(next, { replace: true });
          }}
        >
          <TabsList className="mb-6">
            {TABS.map((t) => (
              <TabsTrigger key={t} value={t} className="capitalize">
                {t}
              </TabsTrigger>
            ))}
          </TabsList>
          <TabsContent value="all">
            <AllResults q={dq} />
          </TabsContent>
          {TABS.slice(1).map((t) => (
            <TabsContent key={t} value={t}>
              {tab === t && <KindResults kind={t as SearchKind} q={dq} />}
            </TabsContent>
          ))}
        </Tabs>
      )}
    </div>
  );
}

function AllResults({ q }: { q: string }) {
  const res = useQuery(searchQuery(q));
  const play = usePlayCard();
  if (res.isError) return <ErrorState error={res.error} retry={() => void res.refetch()} />;
  if (res.isLoading)
    return (
      <div className="grid grid-cols-1 gap-8 lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
        <div className="h-64 animate-pulse rounded-3xl bg-muted" />
        <TrackListSkeleton rows={4} />
      </div>
    );
  const d = res.data;
  if (!d || (!d.top.length && !d.songs.length && !d.albums.length && !d.artists.length && !d.playlists.length))
    return (
      <EmptyState icon={<SearchIcon className="size-7" />} title={`No results for “${q}”`}>
        <p className="text-sm text-muted-foreground">Check the spelling, or try fewer or different keywords.</p>
      </EmptyState>
    );
  const top = d.top[0] ?? d.songs[0] ?? d.artists[0] ?? d.albums[0];
  return (
    <div className="page-stack">
      <div className="grid grid-cols-1 gap-8 lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
        {top && (
          <section>
            <RevealText text="Top result" className="mb-3 font-display text-xl font-bold" />
            <TopResult item={top} onPlay={() => void play(top)} />
          </section>
        )}
        {!!d.songs.length && (
          <section className="min-w-0">
            <RevealText text="Songs" className="mb-3 font-display text-xl font-bold" />
            <TrackList songs={d.songs.slice(0, 5)} source={{ kind: "search", title: `“${q}”` }} />
          </section>
        )}
      </div>
      <div className="page-stack">
        <Shelf title="Artists" items={d.artists} />
        <Shelf title="Albums" items={d.albums} />
        <Shelf title="Playlists" items={d.playlists} />
      </div>
    </div>
  );
}

function TopResult({ item, onPlay }: { item: Card; onPlay: () => void }) {
  const href = cardHref(item);
  return (
    <motion.div initial={{ opacity: 0, scale: 0.97 }} animate={{ opacity: 1, scale: 1 }} className="glass edge-glow group relative rounded-[1.75rem] p-5 transition-shadow hover:shadow-glow">
      <Artwork image={item.image} eager rounded={item.type === "artist" ? "rounded-full" : "rounded-2xl"} className="w-20 shadow-xl sm:w-28" />
      <Link to={href ?? "#"} className="mt-4 block truncate pr-16 font-display text-2xl font-extrabold hover:underline sm:mt-5 sm:text-3xl">
        {cardTitle(item)}
      </Link>
      <p className="mt-1 flex items-center gap-2 text-sm text-muted-foreground">
        <span className="chip-caps rounded-full bg-primary/15 px-2.5 py-0.5 text-[10px] text-primary">{item.type}</span>
        {cardSubtitle(item).toLowerCase() !== item.type && <span className="truncate">{cardSubtitle(item)}</span>}
      </p>
      <button
        type="button"
        aria-label={`Play ${cardTitle(item)}`}
        onClick={onPlay}
        className="absolute right-4 bottom-4 grid size-12 sm:right-5 sm:bottom-5 sm:size-14 translate-y-2 place-items-center rounded-full bg-brand text-white opacity-0 shadow-glow transition-all group-hover:translate-y-0 group-hover:opacity-100 hover:scale-105 focus-visible:opacity-100 max-md:translate-y-0 max-md:opacity-100"
      >
        <PlayIcon className="ml-0.5 size-6 fill-current" />
      </button>
    </motion.div>
  );
}

function KindResults({ kind, q }: { kind: SearchKind; q: string }) {
  const res = useInfiniteQuery(searchKindQuery(kind, q));
  const items = res.data?.pages.flatMap((p) => p.items) ?? [];
  if (res.isError) return <ErrorState error={res.error} retry={() => void res.refetch()} />;
  if (res.isLoading) return kind === "songs" ? <TrackListSkeleton /> : <CardGridSkeleton />;
  if (!items.length) return <EmptyState icon={<SearchIcon className="size-7" />} title={`No ${kind} for “${q}”`} />;
  return (
    <>
      {kind === "songs" ? <TrackList songs={items.filter(isSong)} source={{ kind: "search", title: `“${q}”` }} showAlbum /> : <CardGrid items={items} />}
      <LoadMore onVisible={() => void res.fetchNextPage()} loading={res.isFetchingNextPage} done={!res.hasNextPage} />
    </>
  );
}

const TILE_COLORS = ["from-violet-500 to-indigo-700", "from-fuchsia-500 to-purple-800", "from-rose-500 to-fuchsia-700", "from-indigo-500 to-violet-800", "from-purple-400 to-fuchsia-700", "from-pink-500 to-violet-700", "from-sky-500 to-indigo-700", "from-amber-400 to-rose-600"];

function Browse({ onPick }: { onPick: (q: string) => void }) {
  const languages = useLanguages();
  const top = useQuery(topSearchesQuery(languages));
  const charts = useQuery(chartsQuery);
  const [recent, setRecent] = useState(recentSearches);
  return (
    <div className="page-stack">
      {!!recent.length && (
        <section>
          <SectionTitle
            action={
              <button
                type="button"
                className="text-sm font-medium text-muted-foreground hover:text-foreground"
                onClick={() => {
                  clearRecentSearches();
                  setRecent([]);
                }}
              >
                Clear
              </button>
            }
          >
            Recent searches
          </SectionTitle>
          <div className="flex flex-wrap gap-2">
            {recent.map((r) => (
              <button key={r} type="button" onClick={() => onPick(r)} className="glass inline-flex items-center gap-2 rounded-full px-4 py-2 text-sm font-medium transition hover:border-primary/60">
                <HistoryIcon className="size-4 text-muted-foreground" /> {r}
              </button>
            ))}
          </div>
        </section>
      )}
      {!!top.data?.items.length && (
        <section>
          <SectionTitle>Trending searches</SectionTitle>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
            {top.data.items.slice(0, 10).map((c, i) => (
              <BrowseTile key={c.id} item={c} color={TILE_COLORS[i % TILE_COLORS.length] as string} i={i} />
            ))}
          </div>
        </section>
      )}
      {charts.data && (
        <div>
          <Shelf title={charts.data.title || "Charts"} subtitle="The biggest songs right now" items={charts.data.items} />
        </div>
      )}
    </div>
  );
}

function BrowseTile({ item, color, i }: { item: Card; color: string; i: number }) {
  const play = usePlayCard();
  const href = cardHref(item);
  const inner = (
    <>
      <span className="relative z-10 line-clamp-2 font-display text-lg font-bold">{cardTitle(item)}</span>
      <Artwork image={item.image} size="medium" rounded="rounded-lg" className="absolute -right-3 -bottom-2 w-20 rotate-[24deg] shadow-xl transition-transform duration-300 group-hover:rotate-[16deg] group-hover:scale-110" />
    </>
  );
  const cls = cn("group relative block aspect-[16/10] overflow-hidden rounded-[1.4rem] bg-linear-to-br p-4 text-left text-white shadow-lg shadow-black/25 ring-1 ring-white/15", color);
  return (
    <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.03 }} whileHover={{ y: -3 }}>
      {href && item.type !== "song" ? (
        <Link to={href} className={cls}>
          {inner}
        </Link>
      ) : (
        <button type="button" onClick={() => void play(item)} className={cn(cls, "w-full")}>
          {inner}
        </button>
      )}
    </motion.div>
  );
}
