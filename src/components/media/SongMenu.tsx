import { useQueryClient } from "@tanstack/react-query";
import {
  DiscIcon,
  InfoIcon,
  ListEndIcon,
  ListMinusIcon,
  ListPlusIcon,
  ListStartIcon,
  MicVocalIcon,
  MoreHorizontalIcon,
  PlusIcon,
  RadioIcon,
  Share2Icon,
} from "lucide-react";
import type * as React from "react";
import { useLocation, useNavigate } from "react-router";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { songRadio } from "@/hooks/use-play";
import {
  addToPlaylist,
  myPlaylistsQuery,
  useSignedInQuery,
} from "@/lib/api/queries";
import type { Song } from "@/lib/api/types";
import { useSignedIn } from "@/stores/auth";
import { usePlayer } from "@/stores/player";
import { share } from "@/lib/share";
import { useUI } from "@/stores/ui";

/** The "…" menu on every track: queue, playlists, radio, navigation, share. */
export function SongMenu({
  song,
  onRemove,
  removeLabel = "Remove from this playlist",
  trigger,
}: {
  song: Song;
  onRemove?: () => void;
  removeLabel?: string;
  trigger?: React.ReactNode;
}) {
  const nav = useNavigate();
  const { pathname } = useLocation();
  const qc = useQueryClient();
  const signedIn = useSignedIn();
  const mine = useSignedInQuery(myPlaylistsQuery);
  const openNew = useUI((u) => u.openNewPlaylist);
  const primary =
    song.artists.find(
      (a) => !a.role || a.role.includes("primary") || a.role === "singer",
    ) ?? song.artists[0];

  return (
    <DropdownMenu modal={false}>
      <DropdownMenuTrigger asChild onClick={(e) => e.stopPropagation()}>
        {trigger ?? (
          <Button
            variant="ghost"
            size="icon-sm"
            aria-label={`More options for ${song.title}`}
            className="text-muted-foreground hover:text-foreground"
          >
            <MoreHorizontalIcon />
          </Button>
        )}
      </DropdownMenuTrigger>
      <DropdownMenuContent
        align="end"
        className="w-56"
        onClick={(e) => e.stopPropagation()}
      >
        <DropdownMenuItem
          onSelect={() => {
            usePlayer.getState().addNext(song);
            toast.success("Playing next", { description: song.title });
          }}
        >
          <ListStartIcon /> Play next
        </DropdownMenuItem>
        <DropdownMenuItem
          onSelect={() => {
            usePlayer.getState().addToQueue([song]);
            toast.success("Added to queue", { description: song.title });
          }}
        >
          <ListEndIcon /> Add to queue
        </DropdownMenuItem>
        <DropdownMenuSub>
          <DropdownMenuSubTrigger>
            <ListPlusIcon className="size-4 text-muted-foreground" /> Add to
            playlist
          </DropdownMenuSubTrigger>
          <DropdownMenuSubContent className="w-52">
            <DropdownMenuItem
              onSelect={() => (signedIn ? openNew([song]) : nav("/login"))}
            >
              <PlusIcon /> New playlist
            </DropdownMenuItem>
            {!!mine.data?.length && <DropdownMenuSeparator />}
            {mine.data?.map((p) => (
              <DropdownMenuItem
                key={p.id}
                onSelect={async () => {
                  try {
                    await addToPlaylist(p.id, song);
                    await qc.invalidateQueries({
                      queryKey: ["me", "playlists", p.id],
                    });
                    toast.success(`Added to ${p.name}`);
                  } catch {
                    toast.error("Couldn't add to playlist");
                  }
                }}
              >
                <span className="truncate">{p.name}</span>
              </DropdownMenuItem>
            ))}
          </DropdownMenuSubContent>
        </DropdownMenuSub>
        {onRemove && (
          <DropdownMenuItem onSelect={onRemove}>
            <ListMinusIcon /> {removeLabel}
          </DropdownMenuItem>
        )}
        <DropdownMenuSeparator />
        <DropdownMenuItem onSelect={() => void songRadio(song)}>
          <RadioIcon /> Start song radio
        </DropdownMenuItem>
        {primary && (
          <DropdownMenuItem onSelect={() => nav(`/artist/${primary.id}`)}>
            <MicVocalIcon /> Go to artist
          </DropdownMenuItem>
        )}
        {song.album && (
          <DropdownMenuItem onSelect={() => nav(`/album/${song.album?.id}`)}>
            <DiscIcon /> Go to album
          </DropdownMenuItem>
        )}
        {pathname !== `/song/${song.id}` && (
          <DropdownMenuItem onSelect={() => nav(`/song/${song.id}`)}>
            <InfoIcon /> View song details
          </DropdownMenuItem>
        )}
        <DropdownMenuItem
          onSelect={() => void share(song.title, `/song/${song.id}`)}
        >
          <Share2Icon /> Share
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
