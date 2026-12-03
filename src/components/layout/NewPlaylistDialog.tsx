import { useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { useNavigate } from "react-router";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { createPlaylist, myPlaylistsQuery } from "@/lib/api/queries";
import { useUI } from "@/stores/ui";

export function NewPlaylistDialog() {
  const seed = useUI((u) => u.newPlaylist);
  const close = useUI((u) => u.closeNewPlaylist);
  const [name, setName] = useState("");
  const [busy, setBusy] = useState(false);
  const qc = useQueryClient();
  const nav = useNavigate();
  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    setBusy(true);
    try {
      const p = await createPlaylist(name.trim(), seed ?? []);
      await qc.invalidateQueries({ queryKey: myPlaylistsQuery.queryKey });
      toast.success(`Created “${p.name}”`);
      close();
      setName("");
      nav(`/library/playlists/${p.id}`);
    } catch {
      toast.error("Couldn't create the playlist");
    } finally {
      setBusy(false);
    }
  };
  return (
    <Dialog open={seed !== null} onOpenChange={(o) => !o && close()}>
      <DialogContent>
        <DialogTitle>New playlist</DialogTitle>
        <DialogDescription>{seed?.length ? `Starts with “${seed[0]?.title}”.` : "Give it a name. You can add songs from any track's menu."}</DialogDescription>
        <form onSubmit={submit} className="flex flex-col gap-4">
          <Input autoFocus placeholder="My playlist" value={name} maxLength={100} onChange={(e) => setName(e.target.value)} aria-label="Playlist name" />
          <div className="flex justify-end gap-2">
            <Button type="button" variant="ghost" onClick={close}>
              Cancel
            </Button>
            <Button type="submit" disabled={busy || !name.trim()}>
              Create
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
