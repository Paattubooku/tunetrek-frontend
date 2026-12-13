import { useQueryClient } from "@tanstack/react-query";
import {
  ChevronLeftIcon,
  ChevronRightIcon,
  DiscIcon,
  EyeOffIcon,
  InfoIcon,
  ListEndIcon,
  ListMinusIcon,
  ListPlusIcon,
  ListStartIcon,
  MicVocalIcon,
  MoonIcon,
  MoreHorizontalIcon,
  PlusIcon,
  RadioIcon,
  Share2Icon,
  XIcon,
} from "lucide-react";
import { useState } from "react";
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
  allowInRecs,
  hideFromRecs,
  type Mix,
  myPlaylistsQuery,
  useSignedInQuery,
} from "@/lib/api/queries";
import type { Song } from "@/lib/api/types";
import { formatLeft, SLEEP_MINUTES, sleepLeft } from "@/lib/sleep";
import { useSignedIn } from "@/stores/auth";
import { usePlayer } from "@/stores/player";
import { share } from "@/lib/share";
import { useSleep } from "@/stores/sleep";
import { useUI } from "@/stores/ui";

/** The "…" menu on every track: queue, playlists, radio, navigation, share. */
export function SongMenu({
  song,
  onRemove,
  removeLabel = "Remove from this playlist",
  trigger,
  hideable,
  sleepTimer,
}: {
  song: Song;
  onRemove?: () => void;
  removeLabel?: string;
  trigger?: React.ReactNode;
  /** In recommendations: offer "Hide this song" and "Don't recommend <artist>". */
  hideable?: boolean;
  /** In Now Playing: offer the sleep timer. */
  sleepTimer?: boolean;
}) {
  const nav = useNavigate();
  const { pathname } = useLocation();
  const qc = useQueryClient();
  const signedIn = useSignedIn();
  const mine = useSignedInQuery(myPlaylistsQuery);
  const openNew = useUI((u) => u.openNewPlaylist);
  // On phones a side submenu has no room and runs off the screen, so the
  // playlist list replaces the menu's items instead.
  const [compact, setCompact] = useState(false);
  const [view, setView] = useState<"main" | "playlists" | "sleep">("main");
  const sleep = useSleep();
  const [now, setNow] = useState(() => Date.now());
  const sleepLabel =
    sleep.mode === "time" && sleep.endsAt
      ? formatLeft(sleepLeft(sleep.endsAt, now))
      : sleep.mode === "song"
        ? "End of song"
        : null;
  const sleepItems = (
    <>
      {SLEEP_MINUTES.map((m) => (
        <DropdownMenuItem
          key={m}
          aria-label={`Stop playing in ${m} minutes`}
          onSelect={() => {
            sleep.startMinutes(m);
            toast(`Sleep timer set for ${m} min`, { icon: "🌙" });
          }}
        >
          {m} minutes
        </DropdownMenuItem>
      ))}
      <DropdownMenuItem
        aria-label="Stop playing at the end of this song"
        onSelect={() => {
          sleep.startEndOfSong();
          toast("Music will stop after this song", { icon: "🌙" });
        }}
      >
        End of this song
      </DropdownMenuItem>
      {sleep.mode && (
        <>
          <DropdownMenuSeparator />
          <DropdownMenuItem
            aria-label="Turn off the sleep timer"
            onSelect={() => {
              sleep.clear();
              toast("Sleep timer off");
            }}
          >
            <XIcon /> Turn off timer
          </DropdownMenuItem>
        </>
      )}
    </>
  );
  // "Not for me": hide now from every mix in the cache, tell the API, offer Undo.
  const hide = async (type: "song" | "artist", id: string, name: string) => {
    const drop = (x: Song) =>
      type === "song" ? x.id !== id : !x.artists.some((a) => a.id === id);
    qc.setQueriesData<Mix>({ queryKey: ["me", "mix"] }, (m) =>
      m ? { ...m, songs: m.songs.filter(drop) } : m,
    );
    try {
      await hideFromRecs(type, id, name);
      void qc.invalidateQueries({ queryKey: ["me", "for-you"] });
      toast.success(
        type === "song"
          ? "We won't recommend this song"
          : `We won't recommend ${name}`,
        {
          action: {
            label: "Undo",
            onClick: () =>
              void allowInRecs(type, id).then(() =>
                qc.invalidateQueries({ queryKey: ["me"] }),
              ),
          },
        },
      );
    } catch {
      toast.error("Couldn't update your recommendations");
      void qc.invalidateQueries({ queryKey: ["me", "mix"] });
    }
  };
  const primary =
    song.artists.find(
      (a) => !a.role || a.role.includes("primary") || a.role === "singer",
    ) ?? song.artists[0];

  const playlistItems = (
    <>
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
    </>
  );

  return (
    <DropdownMenu
      modal={false}
      onOpenChange={(open) => {
        if (open) {
          setCompact(matchMedia("(max-width: 639px)").matches);
          setNow(Date.now());
        }
        setView("main");
      }}
    >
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
        className="max-h-(--radix-dropdown-menu-content-available-height) w-56 overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        {view === "sleep" ? (
          <>
            <DropdownMenuItem
              onSelect={(e) => {
                e.preventDefault();
                setView("main");
              }}
              className="font-medium"
            >
              <ChevronLeftIcon /> Sleep timer
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            {sleepItems}
          </>
        ) : view === "playlists" ? (
          <>
            <DropdownMenuItem
              onSelect={(e) => {
                e.preventDefault();
                setView("main");
              }}
              className="font-medium"
            >
              <ChevronLeftIcon /> Add to playlist
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            {playlistItems}
          </>
        ) : (
          <>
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
            {compact ? (
              <DropdownMenuItem
                onSelect={(e) => {
                  e.preventDefault();
                  setView("playlists");
                }}
              >
                <ListPlusIcon /> Add to playlist
                <ChevronRightIcon className="ml-auto" />
              </DropdownMenuItem>
            ) : (
              <DropdownMenuSub>
                <DropdownMenuSubTrigger>
                  <ListPlusIcon className="size-4 text-muted-foreground" /> Add
                  to playlist
                </DropdownMenuSubTrigger>
                <DropdownMenuSubContent className="w-52">
                  {playlistItems}
                </DropdownMenuSubContent>
              </DropdownMenuSub>
            )}
            {hideable && signedIn && (
              <>
                <DropdownMenuSeparator />
                <DropdownMenuItem
                  onSelect={() => void hide("song", song.id, song.title)}
                >
                  <EyeOffIcon /> Hide this song
                </DropdownMenuItem>
                {primary && (
                  <DropdownMenuItem
                    onSelect={() =>
                      void hide("artist", primary.id, primary.name)
                    }
                  >
                    <EyeOffIcon />{" "}
                    <span className="truncate">
                      Don't recommend {primary.name}
                    </span>
                  </DropdownMenuItem>
                )}
              </>
            )}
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
              <DropdownMenuItem
                onSelect={() => nav(`/album/${song.album?.id}`)}
              >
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
            {sleepTimer && (
              <>
                <DropdownMenuSeparator />
                {compact ? (
                  <DropdownMenuItem
                    onSelect={(e) => {
                      e.preventDefault();
                      setView("sleep");
                    }}
                  >
                    <MoonIcon /> Sleep timer
                    <span className="ml-auto flex items-center gap-1 text-xs text-primary tabular-nums">
                      {sleepLabel}
                      <ChevronRightIcon className="text-muted-foreground" />
                    </span>
                  </DropdownMenuItem>
                ) : (
                  <DropdownMenuSub>
                    <DropdownMenuSubTrigger>
                      <MoonIcon className="size-4 text-muted-foreground" /> Sleep timer
                      {sleepLabel && <span className="ml-auto text-xs text-primary tabular-nums">{sleepLabel}</span>}
                    </DropdownMenuSubTrigger>
                    <DropdownMenuSubContent className="w-48">{sleepItems}</DropdownMenuSubContent>
                  </DropdownMenuSub>
                )}
              </>
            )}
          </>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
