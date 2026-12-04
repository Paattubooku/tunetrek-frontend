import { useQueryClient } from "@tanstack/react-query";
import { BookmarkIcon, Disc3Icon, HistoryIcon, LibraryIcon, ListMusicIcon, MicVocalIcon, PlusIcon, StarIcon, Trash2Icon } from "lucide-react";
import { motion } from "motion/react";
import { Link, useSearchParams } from "react-router";
import { toast } from "sonner";
import { ActionBar } from "@/components/media/ActionBar";
import { CardGrid, CardGridSkeleton } from "@/components/media/Shelf";
import { TrackList, TrackListSkeleton } from "@/components/media/TrackList";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { clearRecent, myPlaylistsQuery, recentQuery, useFavorites, useSignedInQuery } from "@/lib/api/queries";
import { isSong, type ItemType } from "@/lib/api/types";
import { useSignedIn } from "@/stores/auth";
import { useUI } from "@/stores/ui";
import { EmptyState } from "./_shared";

const TABS = [
  ["playlists", "Playlists", ListMusicIcon],
  ["songs", "Liked songs", StarIcon],
  ["albums", "Albums", Disc3Icon],
  ["artists", "Artists", MicVocalIcon],
  ["saved", "Saved playlists", BookmarkIcon],
  ["recent", "Recently played", HistoryIcon],
] as const;

export default function Library() {
  const signedIn = useSignedIn();
  const [params, setParams] = useSearchParams();
  const tab = params.get("tab") ?? "playlists";
  if (!signedIn)
    return (
      <EmptyState icon={<LibraryIcon className="size-7" />} title="Your library lives here">
        <p className="text-sm text-muted-foreground">Log in to like songs, save albums, follow artists and build playlists across devices.</p>
        <div className="mt-2 flex gap-2">
          <Button asChild>
            <Link to="/login" state={{ from: "/library" }}>
              Log in
            </Link>
          </Button>
          <Button asChild variant="secondary">
            <Link to="/register">Create account</Link>
          </Button>
        </div>
      </EmptyState>
    );
  return (
    <div>
      <h1 className="font-display text-[2rem] leading-tight font-extrabold tracking-tight sm:text-4xl">
        Your <span className="text-gradient">library</span>
      </h1>
      <p className="mt-1 mb-5 text-sm text-muted-foreground">Everything you saved, in one place</p>
      <Tabs value={tab} onValueChange={(v) => setParams(v === "playlists" ? {} : { tab: v }, { replace: true })}>
        <TabsList className="mb-6 w-full justify-start">
          {TABS.map(([v, l, Icon]) => (
            <TabsTrigger key={v} value={v}>
              <Icon className="size-4" />
              {l}
            </TabsTrigger>
          ))}
        </TabsList>
        <TabsContent value="playlists">
          <MyPlaylists />
        </TabsContent>
        <TabsContent value="songs">
          <LikedSongs />
        </TabsContent>
        <TabsContent value="albums">
          <Favs type="album" empty="Albums you save show up here." />
        </TabsContent>
        <TabsContent value="artists">
          <Favs type="artist" empty="Artists you follow show up here." />
        </TabsContent>
        <TabsContent value="saved">
          <Favs type="playlist" empty="Playlists you save show up here." />
        </TabsContent>
        <TabsContent value="recent">{tab === "recent" && <Recent />}</TabsContent>
      </Tabs>
    </div>
  );
}

function MyPlaylists() {
  const q = useSignedInQuery(myPlaylistsQuery);
  const fav = useFavorites();
  const openNew = useUI((u) => u.openNewPlaylist);
  const liked = (fav.data ?? []).filter((f) => f.item_type === "song").length;
  return (
    <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
      <motion.div whileHover={{ y: -4 }}>
        <Link
          to="/library?tab=songs"
          className="edge-glow relative isolate flex aspect-square flex-col justify-end overflow-hidden rounded-[1.6rem] bg-brand p-4 text-white shadow-glow-lg"
        >
          <span aria-hidden className="absolute -top-10 -right-10 -z-10 size-36 rounded-full bg-brand-3/40 blur-2xl" />
          <span className="absolute top-4 left-4 grid size-11 place-items-center rounded-full bg-white/20 backdrop-blur">
            <StarIcon className="size-5 fill-white" />
          </span>
          {/* A small waveform, as in the reference tile */}
          <span aria-hidden className="absolute top-6 right-4 flex h-6 items-end gap-[3px] opacity-80">
            {[40, 75, 55, 100, 65, 85, 45].map((h, i) => (
              <span key={i} className="w-[3px] rounded-full bg-white" style={{ height: `${h}%` }} />
            ))}
          </span>
          <p className="font-display text-xl font-bold">Liked songs</p>
          <p className="text-sm text-white/80">{liked} songs</p>
        </Link>
      </motion.div>
      <motion.button
        type="button"
        whileHover={{ y: -4 }}
        onClick={() => openNew()}
        aria-label="New playlist"
        className="flex aspect-square flex-col items-center justify-center gap-3 rounded-[1.6rem] border-2 border-dashed border-primary/40 bg-primary/5 text-muted-foreground transition hover:border-primary hover:text-primary"
      >
        <span className="grid size-12 place-items-center rounded-full bg-brand text-white shadow-glow">
          <PlusIcon className="size-6" />
        </span>
        <span className="font-semibold">New playlist</span>
      </motion.button>
      {q.isLoading &&
        Array.from({ length: 3 }, (_, i) => <div key={i} className="aspect-square animate-pulse rounded-[1.6rem] bg-muted" />)}
      {q.data?.map((p, i) => (
        <motion.div key={p.id} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.04 }} whileHover={{ y: -4 }}>
          <Link to={`/library/playlists/${p.id}`} className="glass flex aspect-square flex-col justify-end rounded-[1.6rem] p-4 transition hover:shadow-glow">
            <span className="mb-auto grid size-11 place-items-center rounded-2xl bg-primary/15 text-primary">
              <ListMusicIcon className="size-5" />
            </span>
            <p className="truncate font-display text-lg font-bold">{p.name}</p>
            <p className="text-xs text-muted-foreground">Created {new Date(p.created_at).toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" })}</p>
          </Link>
        </motion.div>
      ))}
    </div>
  );
}

function LikedSongs() {
  const fav = useFavorites();
  const songs = (fav.data ?? []).filter((f) => f.item_type === "song").map((f) => f.item).filter(isSong);
  if (fav.isLoading) return <TrackListSkeleton />;
  if (!songs.length)
    return (
      <EmptyState icon={<StarIcon className="size-7" />} title="Songs you like appear here">
        <p className="text-sm text-muted-foreground">Tap the heart on any song to save it.</p>
      </EmptyState>
    );
  const source = { kind: "library" as const, id: "liked", title: "Liked songs" };
  return (
    <>
      <ActionBar songs={songs} source={source} shareTitle="Liked songs" sharePath="/library?tab=songs" />
      <TrackList songs={songs} source={source} showAlbum />
    </>
  );
}

function Favs({ type, empty }: { type: Exclude<ItemType, "song">; empty: string }) {
  const fav = useFavorites();
  const items = (fav.data ?? []).filter((f) => f.item_type === type).map((f) => f.item);
  if (fav.isLoading) return <CardGridSkeleton />;
  if (!items.length)
    return (
      <EmptyState icon={<LibraryIcon className="size-7" />} title="Nothing here yet">
        <p className="text-sm text-muted-foreground">{empty}</p>
      </EmptyState>
    );
  return <CardGrid items={items} />;
}

function Recent() {
  const q = useSignedInQuery(recentQuery);
  const qc = useQueryClient();
  if (q.isLoading) return <TrackListSkeleton />;
  if (!q.data?.length)
    return (
      <EmptyState icon={<HistoryIcon className="size-7" />} title="No listening history yet">
        <p className="text-sm text-muted-foreground">Songs you play show up here.</p>
      </EmptyState>
    );
  return (
    <>
      <div className="mb-2 flex justify-end">
        <Button
          variant="ghost"
          size="sm"
          onClick={async () => {
            await clearRecent();
            await qc.invalidateQueries({ queryKey: recentQuery.queryKey });
            toast.success("History cleared");
          }}
        >
          <Trash2Icon /> Clear history
        </Button>
      </div>
      <TrackList songs={q.data} source={{ kind: "library", id: "recent", title: "Recently played" }} showAlbum />
    </>
  );
}
