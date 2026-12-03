import type { components } from "./schema";

type S = components["schemas"];
export type Image = S["Image"];
export type ArtistRef = S["ArtistRef"];
export type Song = S["Song"];
export type Album = S["Album"];
export type Playlist = S["Playlist"];
export type Artist = S["Artist"];
export type GenericCard = S["GenericCard"];
export type Card = S["Card"];
export type Section = NonNullable<S["Section"]>;
export type Home = S["Home"];
export type Location = S["Location"];

export type Paged<T> = { items: T[]; page: number; limit: number; total?: number; hasMore: boolean };
export type Stream = { id: string; urls: Partial<Record<"96" | "160" | "320", string>>; durationSec: number | null };
export type Session = {
  access_token: string;
  refresh_token: string;
  expires_at?: number;
  expires_in?: number;
  user?: { id: string; email?: string; user_metadata?: { username?: string } };
};
export type ItemType = "song" | "album" | "playlist" | "artist";
export type Favorite = { item_id: string; item_type: ItemType; item: Card; created_at: string };
export type MyPlaylist = { id: string; name: string; created_at: string };
export type Prefs = { languages: string[]; city?: string | null; state?: string | null };

export const isSong = (c: Card): c is Song => c.type === "song" && "durationSec" in c;
export const cardTitle = (c: Card): string => ("title" in c ? c.title : "name" in c ? c.name : "");
export const artistNames = (s: { artists?: ArtistRef[] }, max = 3): string =>
  (s.artists ?? [])
    .filter((a) => !a.role || a.role.includes("primary") || a.role === "singer")
    .slice(0, max)
    .map((a) => a.name)
    .join(", ") || (s.artists ?? []).slice(0, max).map((a) => a.name).join(", ");
export const cardSubtitle = (c: Card): string => {
  if (c.type === "song" && "artists" in c) return artistNames(c) || ("subtitle" in c ? (c.subtitle ?? "") : "");
  if (c.type === "album" && "artists" in c) return [artistNames(c as Album), (c as Album).year].filter(Boolean).join(" • ");
  if (c.type === "artist") return "Artist";
  return "subtitle" in c ? (c.subtitle ?? "") : "";
};
export const img = (i: Image | undefined, size: "small" | "medium" | "large" = "large") => i?.[size] || i?.large || i?.medium || "";
