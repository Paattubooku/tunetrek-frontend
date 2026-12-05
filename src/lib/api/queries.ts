import {
  infiniteQueryOptions,
  type QueryKey,
  queryOptions,
  type UseQueryOptions,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import { toast } from "sonner";
import { useAuth } from "@/stores/auth";
import { usePrefs } from "@/stores/prefs";
import { api, qs } from "./client";
import { tokenUser } from "@/lib/auth-link";
import { clearSession, readSession, saveSession } from "./session";
import type {
  Album,
  Artist,
  Card,
  Favorite,
  Home,
  Image,
  ItemType,
  MyPlaylist,
  Paged,
  Playlist,
  Prefs,
  Section,
  Session,
  Song,
} from "./types";

const MIN = 60_000;
const lang = (l: string[]) => (l.length ? l.join(",") : undefined);

// ---------- geo + home ----------
export type Geo = {
  city: string;
  state: string;
  stateCode: string;
  country: string;
  source: string;
};
export const geoQuery = queryOptions({
  queryKey: ["geo"],
  queryFn: () => api<Geo>("/v1/geo"),
  staleTime: Infinity,
  gcTime: Infinity,
});

/** City comes from /v1/geo once; the home URL then carries it so the CDN can share it per city. */
export const homeQuery = (geo: Geo | undefined, languages: string[]) =>
  queryOptions({
    queryKey: [
      "home",
      geo?.country === "IN" ? geo.city : "-",
      geo?.stateCode,
      languages,
    ],
    queryFn: () =>
      api<Home>(
        `/v1/home${qs({
          city: geo?.country === "IN" ? geo.city : undefined,
          state: geo?.country === "IN" ? geo.stateCode : undefined,
          lang: lang(languages),
        })}`,
      ),
    staleTime: 10 * MIN,
  });

export const trendingQuery = (languages: string[]) =>
  queryOptions({
    queryKey: ["trending", languages],
    queryFn: () => api<Card[]>(`/v1/trending${qs({ lang: lang(languages) })}`),
    staleTime: 10 * MIN,
  });
export const chartsQuery = queryOptions({
  queryKey: ["charts"],
  queryFn: () => api<Section>("/v1/charts"),
  staleTime: 30 * MIN,
});
export const topSearchesQuery = (languages: string[]) =>
  queryOptions({
    queryKey: ["top-searches", languages],
    queryFn: () =>
      api<Section>(`/v1/top-searches${qs({ lang: lang(languages) })}`),
    staleTime: 30 * MIN,
  });

// ---------- search ----------
export type SearchAll = {
  top: Card[];
  songs: Song[];
  albums: Album[];
  artists: Artist[];
  playlists: Playlist[];
};
export const searchQuery = (q: string) =>
  queryOptions({
    queryKey: ["search", q],
    queryFn: ({ signal }) =>
      api<SearchAll>(`/v1/search${qs({ q })}`, { signal }),
    enabled: q.length > 1,
    staleTime: 10 * MIN,
  });
export type SearchKind = "songs" | "albums" | "artists" | "playlists";
export const searchKindQuery = (kind: SearchKind, q: string) =>
  infiniteQueryOptions({
    queryKey: ["search", kind, q],
    queryFn: ({ pageParam, signal }) =>
      api<Paged<Card>>(
        `/v1/search/${kind}${qs({ q, page: pageParam, limit: 30 })}`,
        { signal },
      ),
    initialPageParam: 1,
    getNextPageParam: (last) => (last.hasMore ? last.page + 1 : undefined),
    enabled: q.length > 1,
    staleTime: 10 * MIN,
  });

// ---------- catalog ----------
export const albumQuery = (id: string) =>
  queryOptions({
    queryKey: ["album", id],
    queryFn: () => api<Album>(`/v1/albums/${encodeURIComponent(id)}`),
    staleTime: 60 * MIN,
  });
export type PlaylistPage = {
  playlist: Playlist;
  page: number;
  limit: number;
  total?: number;
  hasMore: boolean;
};
export const playlistQuery = (id: string) =>
  infiniteQueryOptions({
    queryKey: ["playlist", id],
    queryFn: ({ pageParam }) =>
      api<PlaylistPage>(
        `/v1/playlists/${encodeURIComponent(id)}${qs({ page: pageParam, limit: 50 })}`,
      ),
    initialPageParam: 1,
    getNextPageParam: (last) => (last.hasMore ? last.page + 1 : undefined),
    staleTime: 30 * MIN,
  });
export const artistQuery = (id: string) =>
  queryOptions({
    queryKey: ["artist", id],
    queryFn: () => api<Artist>(`/v1/artists/${encodeURIComponent(id)}`),
    staleTime: 60 * MIN,
  });
export type ArtistSort = "popularity" | "latest" | "alphabetical";
export const artistListQuery = (
  id: string,
  kind: "songs" | "albums",
  sort: ArtistSort,
) =>
  infiniteQueryOptions({
    queryKey: ["artist", id, kind, sort],
    queryFn: ({ pageParam }) =>
      api<{ items: Card[]; page: number; hasMore: boolean }>(
        `/v1/artists/${encodeURIComponent(id)}/${kind}${qs({ page: pageParam, sort })}`,
      ),
    initialPageParam: 1,
    getNextPageParam: (last) => (last.hasMore ? last.page + 1 : undefined),
    staleTime: 60 * MIN,
  });
export const songQuery = (id: string) =>
  queryOptions({
    queryKey: ["song", id],
    queryFn: async () =>
      (await api<{ songs: Song[] }>(`/v1/songs/${encodeURIComponent(id)}`))
        .songs[0] ?? null,
    staleTime: 60 * MIN,
  });
export const relatedQuery = (
  type: "albums" | "playlists" | "songs",
  id: string,
  languages: string[] = [],
) =>
  queryOptions({
    queryKey: ["related", type, id, type === "playlists" ? languages[0] : ""],
    queryFn: () =>
      api<{ sections: Section[] }>(
        `/v1/${type}/${encodeURIComponent(id)}/related${qs({ lang: type === "playlists" ? languages[0] : undefined })}`,
      ),
    staleTime: 60 * MIN,
  });
export const suggestionsQuery = (id: string) =>
  queryOptions({
    queryKey: ["suggestions", id],
    queryFn: () =>
      api<Song[]>(
        `/v1/songs/${encodeURIComponent(id)}/suggestions${qs({ limit: 20 })}`,
      ),
    staleTime: 30 * MIN,
  });

// ---------- radio ----------
export const featuredRadioQuery = (geo: Geo | undefined, languages: string[]) =>
  queryOptions({
    queryKey: ["radio", "featured", geo?.city, languages],
    queryFn: () =>
      api<Section | null>(
        `/v1/radio/featured${qs({ city: geo?.country === "IN" ? geo.city : undefined, lang: lang(languages) })}`,
      ),
    staleTime: 30 * MIN,
  });
export type StationReq =
  | { type: "song"; songId: string }
  | { type: "featured"; name: string; lang?: string }
  | { type: "artist"; name: string; artistId?: string; lang?: string };
export const startStation = (req: StationReq) =>
  api<{ stationId: string; songs: Song[] }>("/v1/radio/stations", {
    method: "POST",
    body: req,
  });
export const stationSongs = (stationId: string, limit = 20) =>
  api<{ stationId: string; songs: Song[] }>(
    `/v1/radio/${encodeURIComponent(stationId)}/songs${qs({ limit, next: 1 })}`,
  );

export type RadioMode = "mine" | "discovery" | "station";
export type StationCategory = "moods" | "decades" | "artists" | "devotional" | "kids";
export type DirectoryStation = {
  id: string;
  kind: "featured" | "artist";
  name: string;
  lang: string;
  description: string;
  color: string;
  image: Image;
  category: StationCategory;
};
export type StationShelf = { key: StationCategory; title: string; stations: DirectoryStation[] };
export const radioBrowseQuery = (languages: string[]) =>
  queryOptions({
    queryKey: ["radio", "browse", languages],
    queryFn: () => api<{ shelves: StationShelf[] }>(`/v1/radio/browse${qs({ lang: lang(languages) })}`),
    staleTime: 60 * MIN,
  });
export type PersonalStation = { id: "mine" | "discovery"; title: string; subtitle: string; covers: Image[] };
export type MyRadio = { coldStart: boolean; stations: PersonalStation[]; artists: { id: string; name: string; image: Image }[]; languages: string[] };
export const myRadioQuery = queryOptions({
  queryKey: ["me", "radio"],
  queryFn: () => api<MyRadio>("/v1/me/radio", { auth: true }),
  staleTime: 15 * MIN,
});
export const startPersonalStation = (mode: "mine" | "discovery") =>
  api<{ stationId: string; songs: Song[] }>("/v1/me/radio/stations", { method: "POST", body: { mode }, auth: true });
export const nextStationSongs = (body: { stationId: string; mode: RadioMode; exclude: string[]; skipped: string[]; limit?: number }) =>
  api<{ stationId: string; songs: Song[] }>("/v1/me/radio/next", { method: "POST", body, auth: true });

// ---------- auth ----------
export async function login(identifier: string, password: string) {
  const { session } = await api<{ session: Session }>("/v1/auth/login", {
    method: "POST",
    body: { identifier, password },
  });
  saveSession(session);
  const profile = await api<{ userId: string; username: string | null }>(
    "/v1/me/profile",
    { auth: true },
  ).catch(() => null);
  useAuth
    .getState()
    .setUsername(
      profile?.username ??
        session.user?.user_metadata?.username ??
        session.user?.email ??
        null,
    );
}
/** Signs in with the session a confirmation email link put in the URL hash. */
export async function loginWithLink(link: {
  access_token: string;
  refresh_token: string;
  expires_at?: number;
  expires_in?: number;
}) {
  saveSession({ ...link, user: tokenUser(link.access_token) ?? undefined });
  const profile = await api<{ userId: string; username: string | null }>(
    "/v1/me/profile",
    { auth: true },
  );
  useAuth
    .getState()
    .setUsername(profile.username ?? readSession()?.user.email ?? null);
}
export const register = (username: string, email: string, password: string) =>
  api<{ userId: string | null; needsConfirmation: boolean }>(
    "/v1/auth/register",
    {
      method: "POST",
      body: {
        username,
        email,
        password,
        redirectTo: `${location.origin}/login`,
      },
    },
  );
export const usernameAvailable = (username: string) =>
  api<{ available: boolean }>(`/v1/auth/username-available${qs({ username })}`);
export const forgotPassword = (email: string) =>
  api<{ ok: true }>("/v1/auth/forgot-password", {
    method: "POST",
    body: { email, redirectTo: `${location.origin}/reset-password` },
  });
export const setPassword = (password: string, token?: string) =>
  api<{ ok: true }>("/v1/me/password", {
    method: "PUT",
    body: { password },
    ...(token ? { token } : { auth: true }),
  });
export async function logout() {
  await api("/v1/auth/logout", { method: "POST", auth: true }).catch(
    () => undefined,
  );
  clearSession();
}

// ---------- me ----------
export const favoritesQuery = queryOptions({
  queryKey: ["me", "favorites"],
  queryFn: () => api<Favorite[]>("/v1/me/favorites", { auth: true }),
  staleTime: 5 * MIN,
});
export const recentQuery = queryOptions({
  queryKey: ["me", "recent"],
  queryFn: async () =>
    (
      await api<{ song_id: string; item: Song; played_at: string }[]>(
        "/v1/me/recent?limit=50",
        { auth: true },
      )
    ).map((r) => r.item),
  staleTime: MIN,
});
export const myPlaylistsQuery = queryOptions({
  queryKey: ["me", "playlists"],
  queryFn: () => api<MyPlaylist[]>("/v1/me/playlists", { auth: true }),
  staleTime: 5 * MIN,
});
export const myPlaylistQuery = (id: string) =>
  queryOptions({
    queryKey: ["me", "playlists", id],
    queryFn: () =>
      api<{
        playlist: MyPlaylist;
        items: { song_id: string; item: Song; position: number }[];
      }>(`/v1/me/playlists/${id}`, { auth: true }),
  });
export const prefsQuery = queryOptions({
  queryKey: ["me", "prefs"],
  queryFn: () => api<Prefs>("/v1/me/preferences", { auth: true }),
});

export function useSignedInQuery<TData, TKey extends QueryKey>(
  opts: UseQueryOptions<TData, Error, TData, TKey>,
) {
  const signedIn = useAuth((a) => !!a.user);
  return useQuery({ ...opts, enabled: signedIn });
}

export function useFavorites() {
  const signedIn = useAuth((a) => !!a.user);
  const q = useQuery({ ...favoritesQuery, enabled: signedIn });
  const ids = new Set((q.data ?? []).map((f) => `${f.item_type}:${f.item_id}`));
  return {
    ...q,
    has: (type: ItemType, id: string) => ids.has(`${type}:${id}`),
  };
}

export function useToggleFavorite() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({
      item,
      type,
      on,
    }: {
      item: Card;
      type: ItemType;
      on: boolean;
    }) =>
      on
        ? api("/v1/me/favorites", {
            method: "POST",
            auth: true,
            body: { itemId: item.id, type, item },
          })
        : api(`/v1/me/favorites/${type}/${encodeURIComponent(item.id)}`, {
            method: "DELETE",
            auth: true,
          }),
    onMutate: async ({ item, type, on }) => {
      await qc.cancelQueries({ queryKey: favoritesQuery.queryKey });
      const prev = qc.getQueryData(favoritesQuery.queryKey);
      qc.setQueryData<Favorite[]>(favoritesQuery.queryKey, (old = []) =>
        on
          ? [
              {
                item_id: item.id,
                item_type: type,
                item,
                created_at: new Date().toISOString(),
              },
              ...old,
            ]
          : old.filter((f) => !(f.item_type === type && f.item_id === item.id)),
      );
      return { prev };
    },
    onError: (_e, _v, ctx) => {
      qc.setQueryData(favoritesQuery.queryKey, ctx?.prev);
      toast.error("Couldn't update your library");
    },
    onSuccess: (_d, { on }) =>
      toast.success(on ? "Added to your library" : "Removed from your library"),
    onSettled: () =>
      qc.invalidateQueries({ queryKey: favoritesQuery.queryKey }),
  });
}

export const addRecent = (s: Song) =>
  api("/v1/me/recent", {
    method: "POST",
    auth: true,
    body: { songId: s.id, item: s },
  });
export const clearRecent = () =>
  api("/v1/me/recent", { method: "DELETE", auth: true });
export const createPlaylist = (name: string, songs: Song[] = []) =>
  api<MyPlaylist>("/v1/me/playlists", {
    method: "POST",
    auth: true,
    body: { name, songs: songs.map((s) => ({ songId: s.id, item: s })) },
  });
export const renamePlaylist = (id: string, name: string) =>
  api(`/v1/me/playlists/${id}`, {
    method: "PATCH",
    auth: true,
    body: { name },
  });
export const deletePlaylist = (id: string) =>
  api(`/v1/me/playlists/${id}`, { method: "DELETE", auth: true });
export const addToPlaylist = (id: string, s: Song) =>
  api(`/v1/me/playlists/${id}/items`, {
    method: "POST",
    auth: true,
    body: { songId: s.id, item: s },
  });
export const removeFromPlaylist = (id: string, songId: string) =>
  api(`/v1/me/playlists/${id}/items/${encodeURIComponent(songId)}`, {
    method: "DELETE",
    auth: true,
  });
export const reorderPlaylist = (id: string, songIds: string[]) =>
  api(`/v1/me/playlists/${id}/order`, {
    method: "PUT",
    auth: true,
    body: { songIds },
  });
export const savePrefs = (p: Prefs) =>
  api<Prefs>("/v1/me/preferences", { method: "PUT", auth: true, body: p });

export const useLanguages = () => usePrefs((p) => p.languages);

// ---------- for you (recommendations) ----------
export type MixKind = "daily" | "discover" | "repeat";
export type MixSummary = {
  id: string;
  kind: MixKind;
  title: string;
  subtitle: string;
  description: string;
  image: Song["image"];
  covers: Song["image"][];
  updatedAt: string;
  songCount: number;
};
export type Mix = Omit<MixSummary, "songCount"> & { songs: Song[] };
export type ForYou = {
  coldStart: boolean;
  mixes: MixSummary[];
  sections: Section[];
  updatedAt: string;
};
export const forYouQuery = queryOptions({
  queryKey: ["me", "for-you"],
  queryFn: () => api<ForYou>("/v1/me/for-you", { auth: true }),
  staleTime: 15 * MIN,
});
export const mixQuery = (id: string) =>
  queryOptions({
    queryKey: ["me", "mix", id],
    queryFn: () => api<Mix>(`/v1/me/mixes/${encodeURIComponent(id)}`, { auth: true }),
    staleTime: 15 * MIN,
  });

export type ListenEvent = "complete" | "play" | "skip";
export const postListen = (s: Song, event: ListenEvent, ms: number) =>
  api("/v1/me/listen", {
    method: "POST",
    auth: true,
    keepalive: true,
    body: { songId: s.id, item: s, event, ms: Math.round(ms) },
  });
export const continueSongs = (seedIds: string[], exclude: string[]) =>
  api<{ songs: Song[] }>("/v1/me/continue", {
    method: "POST",
    auth: true,
    body: { seedIds: seedIds.slice(-20), exclude: exclude.slice(-500) },
  });

export type Hidden = { type: "song" | "artist"; id: string; name: string | null };
export const hiddenQuery = queryOptions({
  queryKey: ["me", "not-interested"],
  queryFn: () => api<Hidden[]>("/v1/me/not-interested", { auth: true }),
  staleTime: 5 * MIN,
});
export const hideFromRecs = (type: Hidden["type"], id: string, name?: string) =>
  api("/v1/me/not-interested", {
    method: "POST",
    auth: true,
    body: { type, id, ...(name ? { name: name.slice(0, 200) } : {}) },
  });
export const allowInRecs = (type: Hidden["type"], id: string) =>
  api(`/v1/me/not-interested/${type}/${encodeURIComponent(id)}`, {
    method: "DELETE",
    auth: true,
  });

// ---- Apple Music import (iPhone Shortcut uploads; the app matches songs step by step) ----
export type ImportJob = {
  id: string;
  kind: "library" | "favourites" | "playlist";
  name: string;
  total: number;
  done: number;
  matched: number;
  unmatched: number;
  status: "pending" | "running" | "done";
  createdAt: string;
};
export const importCodeQuery = queryOptions({
  queryKey: ["me", "import-code"],
  queryFn: () =>
    api<{ exists: boolean; createdAt: string | null; lastUsedAt: string | null }>("/v1/me/import-code", { auth: true }),
});
export const importsQuery = queryOptions({
  queryKey: ["me", "imports"],
  queryFn: () => api<{ items: ImportJob[] }>("/v1/me/imports", { auth: true }),
});
export const importUnmatchedQuery = (id: string) =>
  queryOptions({
    queryKey: ["me", "imports", id, "unmatched"],
    queryFn: () => api<{ items: { title: string; artist: string }[] }>(`/v1/me/imports/${id}/unmatched`, { auth: true }),
  });
export const newImportCode = () => api<{ code: string }>("/v1/me/import-code", { method: "POST", auth: true });
export const deleteImportCode = () => api("/v1/me/import-code", { method: "DELETE", auth: true });
export const deleteImport = (id: string) => api(`/v1/me/imports/${id}`, { method: "DELETE", auth: true });
export const importStep = () =>
  api<{ job: ImportJob | null; pending: number }>("/v1/me/imports/step", { method: "POST", auth: true });
