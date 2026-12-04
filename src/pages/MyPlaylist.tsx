import { useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowUpDownIcon, CheckIcon, GripVerticalIcon, ListMusicIcon, MoreHorizontalIcon, PencilIcon, SearchIcon, Trash2Icon } from "lucide-react";
import { Reorder } from "motion/react";
import { useState } from "react";
import { Link, useNavigate, useParams } from "react-router";
import { toast } from "sonner";
import { ActionBar } from "@/components/media/ActionBar";
import { Artwork } from "@/components/media/Artwork";
import { Dot } from "@/components/media/CollectionHeader";
import { TrackList } from "@/components/media/TrackList";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import { deletePlaylist, myPlaylistQuery, myPlaylistsQuery, removeFromPlaylist, renamePlaylist, reorderPlaylist } from "@/lib/api/queries";
import { artistNames, type Song } from "@/lib/api/types";
import { totalDuration } from "@/lib/utils";
import { useSignedIn } from "@/stores/auth";
import { useUI } from "@/stores/ui";
import { EmptyState, ErrorState } from "./_shared";
import { HeaderSkeleton } from "./Album";
import { RevealText } from "@/components/motion/RevealText";

export default function MyPlaylist() {
  const { id = "" } = useParams();
  const signedIn = useSignedIn();
  const q = useQuery({ ...myPlaylistQuery(id), enabled: signedIn });
  const qc = useQueryClient();
  const nav = useNavigate();
  const [renaming, setRenaming] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [ordering, setOrdering] = useState<Song[] | null>(null);
  const openSearch = useUI((u) => u.setSearchOpen);

  if (!signedIn) return <ErrorState title="Log in to see your playlists" />;
  if (q.isError) return <ErrorState error={q.error} retry={() => void q.refetch()} />;
  if (!q.data) return <HeaderSkeleton />;
  const { playlist, items } = q.data;
  const songs = [...items].sort((a, b) => a.position - b.position).map((i) => i.item);
  const source = { kind: "library" as const, id: playlist.id, title: playlist.name };
  const refresh = () => Promise.all([qc.invalidateQueries({ queryKey: ["me", "playlists", id] }), qc.invalidateQueries({ queryKey: myPlaylistsQuery.queryKey })]);

  const remove = async (s: Song) => {
    qc.setQueryData(myPlaylistQuery(id).queryKey, (old) => (old ? { ...old, items: old.items.filter((i) => i.song_id !== s.id) } : old));
    try {
      await removeFromPlaylist(id, s.id);
      toast.success(`Removed “${s.title}”`);
    } catch {
      toast.error("Couldn't remove the song");
    }
    void refresh();
  };
  const saveOrder = async () => {
    if (!ordering) return;
    const ids = ordering.map((s) => s.id);
    setOrdering(null);
    qc.setQueryData(myPlaylistQuery(id).queryKey, (old) => (old ? { ...old, items: ids.map((sid, position) => ({ ...(old.items.find((i) => i.song_id === sid) as (typeof old.items)[number]), position })) } : old));
    try {
      await reorderPlaylist(id, ids);
      toast.success("Order saved");
    } catch {
      toast.error("Couldn't save the order");
    }
    void refresh();
  };

  return (
    <div>
      <header className="relative isolate -mx-4 -mt-20 overflow-hidden px-4 pt-24 pb-2 sm:-mx-6 sm:px-6 lg:-mx-8 lg:px-8">
        <div className="absolute inset-0 -z-10 bg-linear-to-b from-primary/40 via-brand-2/10 to-transparent" />
        <div className="flex flex-col items-center gap-6 md:flex-row md:items-end">
          <Mosaic songs={songs} />
          <div className="min-w-0 text-center md:text-left">
            <p className="text-xs font-semibold tracking-widest text-foreground/70 uppercase">Your playlist</p>
            <button type="button" onClick={() => setRenaming(true)} className="group mt-2 flex items-center gap-3 text-left" aria-label="Rename playlist">
              <RevealText as="h1" onLoad text={playlist.name} className="font-display text-4xl font-extrabold tracking-tight sm:text-6xl" />
              <PencilIcon className="size-5 opacity-0 transition group-hover:opacity-60" />
            </button>
            <p className="mt-3 text-sm text-foreground/80">
              {songs.length} songs
              {!!songs.length && (
                <>
                  {" "}
                  <Dot /> {totalDuration(songs.map((s) => s.durationSec))}
                </>
              )}
            </p>
          </div>
        </div>
      </header>

      <ActionBar songs={songs} source={source} shareTitle={playlist.name} sharePath={`/library/playlists/${playlist.id}`}>
        {songs.length > 1 &&
          (ordering ? (
            <Button onClick={saveOrder}>
              <CheckIcon /> Done
            </Button>
          ) : (
            <Button variant="secondary" onClick={() => setOrdering(songs)}>
              <ArrowUpDownIcon /> Reorder
            </Button>
          ))}
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" size="icon" aria-label="Playlist options">
              <MoreHorizontalIcon className="size-5" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="start">
            <DropdownMenuItem onSelect={() => setRenaming(true)}>
              <PencilIcon /> Rename
            </DropdownMenuItem>
            <DropdownMenuItem onSelect={() => setConfirmDelete(true)} className="text-destructive">
              <Trash2Icon /> Delete playlist
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </ActionBar>

      {ordering ? (
        <Reorder.Group axis="y" values={ordering} onReorder={setOrdering} className="flex flex-col gap-1">
          {ordering.map((s) => (
            <Reorder.Item key={s.id} value={s} className="flex cursor-grab items-center gap-3 rounded-xl bg-secondary/60 p-2 active:cursor-grabbing" whileDrag={{ scale: 1.02, boxShadow: "0 12px 30px rgb(0 0 0 / 0.3)" }}>
              <GripVerticalIcon className="size-4 text-muted-foreground" />
              <Artwork image={s.image} size="small" rounded="rounded-lg" className="size-10" />
              <div className="min-w-0">
                <p className="truncate font-medium">{s.title}</p>
                <p className="truncate text-sm text-muted-foreground">{artistNames(s)}</p>
              </div>
            </Reorder.Item>
          ))}
        </Reorder.Group>
      ) : songs.length ? (
        <TrackList songs={songs} source={source} showAlbum onRemove={(s) => void remove(s)} />
      ) : (
        <EmptyState icon={<ListMusicIcon className="size-7" />} title="Let's find something for your playlist">
          <p className="text-sm text-muted-foreground">Use “Add to playlist” in any song's menu.</p>
          <Button onClick={() => openSearch(true)}>
            <SearchIcon /> Find songs
          </Button>
        </EmptyState>
      )}

      <RenameDialog
        open={renaming}
        initial={playlist.name}
        onClose={() => setRenaming(false)}
        onSave={async (name) => {
          try {
            await renamePlaylist(id, name);
            await refresh();
            toast.success("Renamed");
          } catch {
            toast.error("Couldn't rename");
          }
        }}
      />
      <Dialog open={confirmDelete} onOpenChange={setConfirmDelete}>
        <DialogContent>
          <DialogTitle>Delete “{playlist.name}”?</DialogTitle>
          <DialogDescription>This removes the playlist from your library. The songs stay on TuneTrek.</DialogDescription>
          <div className="flex justify-end gap-2">
            <Button variant="ghost" onClick={() => setConfirmDelete(false)}>
              Cancel
            </Button>
            <Button
              variant="destructive"
              onClick={async () => {
                try {
                  await deletePlaylist(id);
                  await qc.invalidateQueries({ queryKey: myPlaylistsQuery.queryKey });
                  toast.success("Playlist deleted");
                  nav("/library");
                } catch {
                  toast.error("Couldn't delete");
                }
              }}
            >
              Delete
            </Button>
          </div>
        </DialogContent>
      </Dialog>
      <p className="mt-10 text-center text-sm text-muted-foreground">
        <Link to="/library" className="hover:underline">
          ← Back to your library
        </Link>
      </p>
    </div>
  );
}

function Mosaic({ songs }: { songs: Song[] }) {
  const arts = songs.slice(0, 4);
  if (arts.length < 4)
    return arts[0] ? (
      <Artwork image={arts[0].image} rounded="rounded-2xl" className="w-48 shadow-2xl sm:w-56" />
    ) : (
      <div className="grid size-48 place-items-center rounded-2xl bg-linear-to-br from-primary to-brand-2 shadow-2xl sm:size-56">
        <ListMusicIcon className="size-16 text-white/90" />
      </div>
    );
  return (
    <div className="grid size-48 grid-cols-2 overflow-hidden rounded-2xl shadow-2xl sm:size-56">
      {arts.map((s) => (
        <Artwork key={s.id} image={s.image} size="medium" rounded="rounded-none" className="size-full" />
      ))}
    </div>
  );
}

function RenameDialog({ open, initial, onClose, onSave }: { open: boolean; initial: string; onClose: () => void; onSave: (n: string) => Promise<void> }) {
  const [name, setName] = useState(initial);
  return (
    <Dialog open={open} onOpenChange={(o) => (o ? setName(initial) : onClose())}>
      <DialogContent>
        <DialogTitle>Rename playlist</DialogTitle>
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            if (!name.trim()) return;
            await onSave(name.trim());
            onClose();
          }}
          className="flex flex-col gap-4"
        >
          <Input autoFocus defaultValue={initial} onChange={(e) => setName(e.target.value)} maxLength={100} aria-label="Playlist name" />
          <div className="flex justify-end gap-2">
            <Button type="button" variant="ghost" onClick={onClose}>
              Cancel
            </Button>
            <Button type="submit">Save</Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
