import { useQueryClient } from "@tanstack/react-query";
import { useCallback } from "react";
import { toast } from "sonner";
import { albumQuery, artistQuery, playlistQuery, startPersonalStation, startStation, type StationReq } from "@/lib/api/queries";
import { type Card, cardTitle, type Image, isSong, type Song } from "@/lib/api/types";
import { type RecentStation, useRecentStations } from "@/stores/recent-stations";
import { current, usePlayer } from "@/stores/player";
import { usePrefs } from "@/stores/prefs";
import { stationFor } from "@/lib/radio";

/** Where a card links to, or null when it has no page of its own. */
export function cardHref(c: Card): string | null {
  switch (c.type) {
    case "song":
      return `/song/${c.id}`;
    case "album":
      return `/album/${c.id}`;
    case "playlist":
      return `/playlist/${c.id}`;
    case "artist":
      return `/artist/${c.id}`;
    default:
      return null;
  }
}

/** Is this card the one currently feeding the player? */
export function useIsCardActive(c: Card): boolean {
  return usePlayer((s) => {
    if (c.type === "song") return s.queue[s.index]?.id === c.id;
    return !!s.source && s.source.id === c.id;
  });
}

/** Play any card: fetches the tracks it stands for, then starts the queue. */
export function usePlayCard() {
  const qc = useQueryClient();
  return useCallback(
    async (c: Card) => {
      const p = usePlayer.getState();
      if (c.type !== "song" && p.source?.id === c.id && p.queue.length) return p.toggle();
      try {
        if (isSong(c)) return p.playList([c], 0, { kind: "song", id: c.id, title: c.title });
        if (c.type === "album") {
          const a = await qc.fetchQuery(albumQuery(c.id));
          return p.playList(a.songs ?? [], 0, { kind: "album", id: c.id, title: a.title });
        }
        if (c.type === "playlist") {
          const pl = await qc.fetchInfiniteQuery(playlistQuery(c.id));
          const songs = pl.pages.flatMap((x) => x.playlist.songs ?? []);
          return p.playList(songs, 0, { kind: "playlist", id: c.id, title: pl.pages[0]?.playlist.title });
        }
        if (c.type === "artist") {
          const a = await qc.fetchQuery(artistQuery(c.id));
          return p.playList(a.topSongs ?? [], 0, { kind: "artist", id: c.id, title: a.name });
        }
        // Radio cards: artist stations by artist, featured stations in their own language.
        return playStation(stationFor(c, usePrefs.getState().languages.join(",")), { id: c.id, title: cardTitle(c) });
      } catch {
        toast.error(`Couldn't play “${cardTitle(c)}”`);
      }
    },
    [qc],
  );
}

type StationMeta = { id: string; title: string; image?: Image; color?: string };

export async function playStation(req: StationReq, meta: StationMeta, keepCurrentId?: string) {
  const t = toast.loading(`Tuning in to ${meta.title}…`);
  try {
    const { stationId, songs } = await startStation(req);
    if (!songs.length) throw new Error("empty");
    if (req.type === "song" && songs.length <= 1) {
      toast.info(`No radio for “${meta.title}” yet`, { id: t, description: "JioSaavn has no similar songs for this track." });
      return;
    }
    const p = usePlayer.getState();
    const source = { kind: "radio", id: meta.id, title: meta.title } as const;
    // Radio seeded from the song that's already playing: keep it playing, just queue the rest.
    if (keepCurrentId && current(p)?.id === keepCurrentId) p.startRadioAfterCurrent(songs, source, stationId);
    else p.playList(songs, 0, source, stationId);
    toast.success(`${meta.title} radio`, { id: t, description: "Endless songs, picked for you." });
    useRecentStations.getState().remember({ ...meta, image: meta.image ?? songs[0]?.image, target: { kind: "saavn", req } });
  } catch {
    toast.error("That station isn't available right now", { id: t });
  }
}

/** My Radio and Discovery Radio: endless stations built from the listener's own taste. */
export async function playPersonal(mode: "mine" | "discovery", meta: StationMeta) {
  const t = toast.loading(`Tuning in to ${meta.title}…`);
  try {
    const { stationId, songs } = await startPersonalStation(mode);
    if (!songs.length) throw new Error("empty");
    usePlayer.getState().playList(songs, 0, { kind: "radio", id: meta.id, title: meta.title }, stationId);
    usePlayer.setState({ radioMode: mode });
    toast.success(meta.title, { id: t, description: mode === "discovery" ? "Only songs you haven't played yet." : "Your favourites and songs like them." });
    useRecentStations.getState().remember({ ...meta, image: meta.image ?? songs[0]?.image, target: { kind: "personal", mode } });
  } catch {
    toast.error("That station isn't available right now", { id: t });
  }
}

/** Start a station again from the "Recently played" row. */
export const replayStation = (s: RecentStation) =>
  s.target.kind === "personal" ? playPersonal(s.target.mode, s) : playStation(s.target.req, s);

export const songRadio = (s: Song) => playStation({ type: "song", songId: s.id }, { id: `song:${s.id}`, title: s.title }, s.id);
