import { useInfiniteQuery, useQuery } from "@tanstack/react-query";
import { BadgeCheckIcon, PauseIcon, PlayIcon, RadioIcon } from "lucide-react";
import { motion, useReducedMotion, useScroll, useTransform } from "motion/react";
import { useState } from "react";
import { useParams, useSearchParams } from "react-router";
import { LikeButton } from "@/components/media/LikeButton";
import { CardGrid, CardGridSkeleton, Shelf } from "@/components/media/Shelf";
import { TrackList, TrackListSkeleton } from "@/components/media/TrackList";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useArtColor } from "@/hooks/use-art-color";
import { playStation } from "@/hooks/use-play";
import { type ArtistSort, artistListQuery, artistQuery, useLanguages } from "@/lib/api/queries";
import { type Artist, img, isSong } from "@/lib/api/types";
import { cn, formatCount } from "@/lib/utils";
import { usePlayer } from "@/stores/player";
import { ErrorState, LoadMore, SectionTitle } from "./_shared";
import { HeaderSkeleton } from "./Album";
import { RevealText } from "@/components/motion/RevealText";

export default function ArtistPage() {
  const { id = "" } = useParams();
  const [params, setParams] = useSearchParams();
  const tab = params.get("tab") ?? "overview";
  const q = useQuery(artistQuery(id));
  if (q.isError) return <ErrorState error={q.error} retry={() => void q.refetch()} />;
  if (!q.data) return <HeaderSkeleton round />;
  const a = q.data;
  return (
    <div>
      <ArtistHero artist={a} />
      <Tabs value={tab} onValueChange={(v) => setParams(v === "overview" ? {} : { tab: v }, { replace: true })} className="mt-2">
        <TabsList className="mb-6">
          <TabsTrigger value="overview">Overview</TabsTrigger>
          <TabsTrigger value="songs">Songs</TabsTrigger>
          <TabsTrigger value="albums">Albums</TabsTrigger>
          {a.bio && <TabsTrigger value="about">About</TabsTrigger>}
        </TabsList>
        <TabsContent value="overview">
          <Overview artist={a} onMore={() => setParams({ tab: "songs" }, { replace: true })} />
        </TabsContent>
        <TabsContent value="songs">{tab === "songs" && <ArtistList id={a.id} kind="songs" name={a.name} />}</TabsContent>
        <TabsContent value="albums">{tab === "albums" && <ArtistList id={a.id} kind="albums" name={a.name} />}</TabsContent>
        {a.bio && (
          <TabsContent value="about">
            <p className="max-w-3xl leading-relaxed whitespace-pre-line text-muted-foreground">{a.bio}</p>
          </TabsContent>
        )}
      </Tabs>
    </div>
  );
}

function ArtistHero({ artist: a }: { artist: Artist }) {
  const [r, g, b] = useArtColor(img(a.image, "medium"));
  const { scrollY } = useScroll();
  const scale = useTransform(scrollY, [0, 400], [1, 1.15]);
  const fade = useTransform(scrollY, [0, 300], [1, 0.4]);
  const languages = useLanguages();
  const source = { kind: "artist" as const, id: a.id, title: a.name };
  const active = usePlayer((s) => s.source?.kind === "artist" && s.source.id === a.id);
  const playing = usePlayer((s) => s.isPlaying) && active;
  const top = a.topSongs ?? [];
  const reduce = useReducedMotion();
  return (
    <header className="relative isolate -mx-4 -mt-20 overflow-hidden sm:-mx-6 lg:-mx-8">
      {/* Backdrop: the photo blurred into a colour field, so its low resolution never shows. */}
      <motion.div style={{ scale, opacity: fade }} className="absolute inset-0 -z-10" aria-hidden>
        <img src={img(a.image, "medium")} alt="" className="size-full scale-125 object-cover blur-3xl saturate-150" />
        <div
          className="absolute inset-0 transition-[background] duration-700"
          style={{ background: `radial-gradient(90% 70% at 50% 30%, rgb(${r} ${g} ${b} / 0.45), transparent 70%), linear-gradient(180deg, rgb(0 0 0 / 0.25) 0%, rgb(0 0 0 / 0.35) 50%, var(--hero-end) 100%)` }}
        />
      </motion.div>
      <div className="flex flex-col items-center gap-6 px-4 pt-24 pb-6 text-center sm:px-6 md:flex-row md:items-end md:gap-8 md:text-left lg:px-8">
        {/* Portrait at its real size, with a slowly turning glow ring and a gentle float. */}
        <motion.div
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ type: "spring", stiffness: 200, damping: 22 }}
          className="relative shrink-0"
        >
          <div aria-hidden className="absolute -inset-6 rounded-full opacity-70 blur-2xl transition-[background] duration-700" style={{ background: `rgb(${r} ${g} ${b})` }} />
          <motion.div
            animate={reduce ? undefined : { y: [0, -6, 0] }}
            transition={{ duration: 5, ease: "easeInOut", repeat: Number.POSITIVE_INFINITY }}
            className="relative grid size-44 place-items-center rounded-full p-[3px] min-[400px]:size-48 sm:size-56"
          >
            <motion.span
              aria-hidden
              className="absolute inset-0 rounded-full"
              style={{ background: `conic-gradient(from 0deg, rgb(${r} ${g} ${b}), rgb(255 255 255 / 0.85), rgb(${r} ${g} ${b}), rgb(255 255 255 / 0.15), rgb(${r} ${g} ${b}))` }}
              animate={reduce ? undefined : { rotate: 360 }}
              transition={{ duration: 8, ease: "linear", repeat: Number.POSITIVE_INFINITY }}
            />
            <img
              src={img(a.image)}
              alt={a.name}
              className="relative size-full rounded-full border-4 border-black/40 object-cover object-[50%_25%] shadow-2xl shadow-black/50"
            />
          </motion.div>
        </motion.div>
        <div className="min-w-0">
          {a.isVerified && (
            <p className="flex items-center justify-center gap-1.5 text-sm font-semibold text-white md:justify-start">
              <BadgeCheckIcon className="size-5 fill-sky-500 text-white" /> Verified artist
            </p>
          )}
          <RevealText as="h1" onLoad delay={0.05} text={a.name} className="mt-1 font-display text-4xl font-black tracking-tight text-balance text-white drop-shadow-lg sm:text-6xl lg:text-7xl" />
          {!!a.followers && <p className="mt-2 text-sm font-medium text-white/80">{formatCount(a.followers)} followers</p>}
          <div className="mt-5 flex items-center justify-center gap-3 md:justify-start">
            <motion.div whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.94 }}>
              <Button
                size="icon-lg"
                variant="gradient"
                aria-label={playing ? "Pause" : "Play top songs"}
                disabled={!top.length}
                onClick={() => (active ? usePlayer.getState().toggle() : usePlayer.getState().playList(top, 0, source))}
              >
                {playing ? <PauseIcon className="size-6 fill-current" /> : <PlayIcon className="ml-0.5 size-6 fill-current" />}
              </Button>
            </motion.div>
            <Button variant="glass" onClick={() => void playStation({ type: "artist", name: a.name, artistId: a.id, ...(languages.length ? { lang: languages.join(",") } : {}) }, { id: `artist:${a.id}`, title: a.name })}>
              <RadioIcon /> Artist radio
            </Button>
            <LikeButton item={a} size="size-6" className="text-white/80" />
          </div>
        </div>
      </div>
    </header>
  );
}

function Overview({ artist: a, onMore }: { artist: Artist; onMore: () => void }) {
  const [all, setAll] = useState(false);
  const top = a.topSongs ?? [];
  return (
    <div className="page-stack">
      {!!top.length && (
        <section>
          <SectionTitle>Popular</SectionTitle>
          <TrackList songs={all ? top : top.slice(0, 5)} source={{ kind: "artist", id: a.id, title: a.name }} showPlays />
          <button type="button" onClick={() => (all ? onMore() : setAll(true))} className="mt-2 text-sm font-semibold text-muted-foreground hover:text-foreground">
            {all ? "See all songs" : "Show more"}
          </button>
        </section>
      )}
      <div className="page-stack">
        <Shelf title="Albums" items={a.topAlbums} />
        <Shelf title="Fans also like" items={a.similar} />
      </div>
    </div>
  );
}

const SORTS: [ArtistSort, string][] = [
  ["popularity", "Popular"],
  ["latest", "Latest"],
  ["alphabetical", "A–Z"],
];

function ArtistList({ id, kind, name }: { id: string; kind: "songs" | "albums"; name: string }) {
  const [sort, setSort] = useState<ArtistSort>("popularity");
  const q = useInfiniteQuery(artistListQuery(id, kind, sort));
  const items = q.data?.pages.flatMap((p) => p.items) ?? [];
  return (
    <div>
      <div className="mb-4 flex gap-2">
        {SORTS.map(([v, label]) => (
          <button
            key={v}
            type="button"
            onClick={() => setSort(v)}
            className={cn("rounded-full px-3.5 py-1.5 text-sm font-medium transition", sort === v ? "bg-primary text-primary-foreground" : "bg-secondary text-muted-foreground hover:text-foreground")}
          >
            {label}
          </button>
        ))}
      </div>
      {q.isError ? (
        <ErrorState error={q.error} retry={() => void q.refetch()} />
      ) : q.isLoading ? (
        kind === "songs" ? (
          <TrackListSkeleton />
        ) : (
          <CardGridSkeleton />
        )
      ) : kind === "songs" ? (
        <TrackList songs={items.filter(isSong)} source={{ kind: "artist", id: `${id}:${sort}`, title: name }} showAlbum />
      ) : (
        <CardGrid items={items} />
      )}
      <LoadMore onVisible={() => void q.fetchNextPage()} loading={q.isFetchingNextPage} done={!q.hasNextPage} />
    </div>
  );
}
