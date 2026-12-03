import { useQueryClient } from "@tanstack/react-query";
import { HeartIcon, HistoryIcon, LibraryIcon, ListMusicIcon, PlusIcon, Trash2Icon } from "lucide-react";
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
import { RevealText } from "@/components/motion/RevealText";

const TABS = [
  ["playlists", "Playlists"],
  ["songs", "Liked songs"],
  ["albums", "Albums"],
  ["artists", "Artists"],
  ["saved", "Saved playlists"],
  ["recent", "Recently played"],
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
      <RevealText as="h1" onLoad text="Your library" className="mb-6 font-display text-3xl font-extrabold tracking-tight sm:text-4xl" />
      <Tabs value={tab} onValueChange={(v) => setParams(v === "playlists" ? {} : { tab: v }, { replace: true })}>
        <TabsList className="mb-6 w-full justify-start">
          {TABS.map(([v, l]) => (
            <TabsTrigger key={v} value={v}>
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
        <Link to="/library?tab=songs" className="relative flex aspect-square flex-col justify-end overflow-hidden rounded-2xl bg-linear-to-br from-primary via-fuchsia-600 to-brand-2 p-4 text-white shadow-xl">
          <HeartIcon className="absolute top-4 left-4 size-8 fill-white" />
          <p className="font-display text-xl font-bold">Liked songs</p>
          <p className="text-sm text-white/80">{liked} songs</p>
        </Link>
      </motion.div>
      <motion.button
        type="button"
        whileHover={{ y: -4 }}
        onClick={() => openNew()}
        className="flex aspect-square flex-col items-center justify-center gap-3 rounded-2xl border-2 border-dashed text-muted-foreground transition hover:border-primary hover:text-primary"
      >
        <PlusIcon className="size-8" />
        <span className="font-semibold">New playlist</span>
      </motion.button>
      {q.isLoading &&
        Array.from({ length: 3 }, (_, i) => <div key={i} className="aspect-square animate-pulse rounded-2xl bg-muted" />)}
      {q.data?.map((p, i) => (
        <motion.div key={p.id} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.04 }} whileHover={{ y: -4 }}>
          <Link to={`/library/playlists/${p.id}`} className="flex aspect-square flex-col justify-end rounded-2xl bg-secondary p-4 shadow-lg transition hover:bg-accent">
            <ListMusicIcon className="mb-auto size-8 text-primary" />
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
      <EmptyState icon={<HeartIcon className="size-7" />} title="Songs you like appear here">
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
