import { useQueryClient } from "@tanstack/react-query";
import { useEffect, useRef } from "react";
import { toast } from "sonner";
import {
  addRecent,
  continueSongs,
  forYouQuery,
  postListen,
  nextStationSongs,
  recentQuery,
  stationSongs,
} from "@/lib/api/queries";
import { artistNames, img, type Song } from "@/lib/api/types";
import { audio, seek } from "@/lib/audio";
import { classifyListen, tick } from "@/lib/listen";
import { freshSongs } from "@/lib/song-key";
import { prefetchStreams, streamUrls } from "@/lib/stream";
import { useAuth } from "@/stores/auth";
import { current, usePlayer } from "@/stores/player";
import { usePrefs } from "@/stores/prefs";

const PREFETCH = 10;

/**
 * Drives the single <audio> element from the player store. Renders nothing.
 * The store is the source of truth; the element reports back progress and state.
 */
export function AudioEngine() {
  const qc = useQueryClient();
  const loadedId = useRef<string | null>(null);
  const urls = useRef<string[]>([]);
  const attempt = useRef(0);
  const stationSkips = useRef<{ id: string; ids: string[] }>({ id: "", ids: [] });
  const fetchingRadio = useRef(false);
  const autoplayTried = useRef<string | null>(null);
  // The current listening session, reported once it ends (see lib/listen.ts).
  const session = useRef<{ song: Song | null; ms: number; last: number | null }>({ song: null, ms: 0, last: null });

  useEffect(() => {
    const a = audio;
    if (!a) return;
    const P = usePlayer;

    function finishSession(ended: boolean, movedOn: boolean) {
      const { song, ms } = session.current;
      session.current = { song: null, ms: 0, last: null };
      if (!song || !useAuth.getState().user) return;
      const event = classifyListen({
        ms,
        durationSec: song.durationSec ?? (Number.isFinite(a?.duration) ? a?.duration : null),
        ended,
        movedOn,
      });
      if (!event) return;
      // Skips on a station steer its next songs (same artist twice → that artist rests).
      const sid = P.getState().stationId;
      if (sid) {
        if (stationSkips.current.id !== sid) stationSkips.current = { id: sid, ids: [] };
        if (event === "skip") stationSkips.current.ids = [...stationSkips.current.ids, song.id].slice(-50);
      }
      postListen(song, event, ms)
        .then(() => {
          // New listeners: show their mixes as soon as there is enough to go on.
          if (qc.getQueryData(forYouQuery.queryKey)?.coldStart)
            void qc.invalidateQueries({ queryKey: forYouQuery.queryKey });
        })
        .catch(() => undefined);
    }

    async function load(song: Song, startAt: number) {
      if (session.current.song?.id !== song.id) finishSession(false, true);
      session.current = { song, ms: 0, last: null };
      loadedId.current = song.id;
      attempt.current = 0;
      P.getState().setBuffering(true);
      const list = await streamUrls(song.id, usePrefs.getState().quality).catch(
        () => [],
      );
      if (loadedId.current !== song.id || !a) return; // skipped meanwhile
      urls.current = list;
      if (!list.length) {
        toast.error(`Can't play “${song.title}”`, {
          description: "Skipping to the next track.",
        });
        P.getState().next(true);
        return;
      }
      a.src = list[0] as string;
      if (startAt > 0) a.currentTime = startAt;
      if (P.getState().isPlaying) a.play().catch(blocked);
      updateMediaSession(song);
      document.title = `${song.title} · ${artistNames(song, 2)}`;
      if (useAuth.getState().user) {
        addRecent(song)
          .then(() => qc.invalidateQueries({ queryKey: recentQuery.queryKey }))
          .catch(() => undefined);
      }
    }

    // Autoplay blocked (no user gesture yet): reflect it instead of pretending to play.
    function blocked(e: unknown) {
      if (e instanceof DOMException && e.name === "NotAllowedError")
        P.getState().setPlaying(false);
    }

    function prefetchAhead() {
      const { queue, index } = P.getState();
      const ids = queue.slice(index, index + PREFETCH + 1).map((s) => s.id);
      if (ids.length) void prefetchStreams(ids);
    }

    // Autoplay: when a non-radio queue is about to run out, continue with songs picked for the listener.
    async function autoplay() {
      const { queue, index, repeat, stationId } = P.getState();
      const tail = queue[queue.length - 1]?.id;
      if (
        stationId ||
        !tail ||
        repeat !== "off" ||
        index < queue.length - 2 ||
        !usePrefs.getState().autoplay ||
        !useAuth.getState().user ||
        fetchingRadio.current ||
        autoplayTried.current === tail
      )
        return;
      autoplayTried.current = tail;
      fetchingRadio.current = true;
      try {
        const { songs } = await continueSongs(
          queue.slice(-5).map((s) => s.id),
          queue.map((s) => s.id),
        );
        if (P.getState().queue[P.getState().queue.length - 1]?.id === tail)
          P.getState().addToQueue(songs);
      } catch {
        /* autoplay is best-effort */
      } finally {
        fetchingRadio.current = false;
      }
    }

    async function topUpRadio() {
      const { stationId, queue, index } = P.getState();
      if (!stationId) return void autoplay();
      if (fetchingRadio.current || index < queue.length - 3) return;
      fetchingRadio.current = true;
      try {
        const mode = P.getState().radioMode ?? "station";
        const skipped = stationSkips.current.id === stationId ? stationSkips.current.ids : [];
        const songs = useAuth.getState().user
          ? await nextStationSongs({ stationId, mode, exclude: queue.slice(-200).map((s) => s.id), skipped, limit: 15 })
              .then((r) => r.songs)
              .catch(() => stationSongs(stationId).then((r) => r.songs))
          : (await stationSongs(stationId)).songs;
        if (P.getState().stationId === stationId)
          P.getState().addToQueue(freshSongs(P.getState().queue, songs));
      } catch {
        /* radio ended or failed; the queue just stops */
      } finally {
        fetchingRadio.current = false;
      }
    }

    // Initial: restore the persisted track without auto-playing.
    const init = current(P.getState());
    if (init) {
      P.setState({ isPlaying: false });
      void load(init, P.getState().position);
    }
    prefetchAhead();

    const unsub = P.subscribe((s, prev) => {
      const song = current(s);
      const prevSong = current(prev);
      if (song?.id !== prevSong?.id || (song && song.id !== loadedId.current)) {
        if (song) void load(song, 0);
        else {
          a.pause();
          a.removeAttribute("src");
          loadedId.current = null;
          document.title = "TuneTrek";
        }
      } else if (s.seekId !== prev.seekId) {
        // An explicit seek or restart (seek bar, prev, repeat-one, replay). Progress reports never seek,
        // so queue changes can't yank playback back to a stale position.
        seek(s.position);
      }
      if (s.isPlaying !== prev.isPlaying) {
        if (s.isPlaying && a.getAttribute("src")) a.play().catch(blocked);
        else if (!s.isPlaying) a.pause();
      }
      if (s.volume !== prev.volume || s.muted !== prev.muted) {
        a.volume = s.volume;
        a.muted = s.muted;
      }
      if (s.queue !== prev.queue || s.index !== prev.index) {
        prefetchAhead();
        void topUpRadio();
      }
      if ("mediaSession" in navigator)
        navigator.mediaSession.playbackState = s.isPlaying
          ? "playing"
          : "paused";
    });

    a.volume = P.getState().volume;
    a.muted = P.getState().muted;

    let lastTick = 0;
    const onTime = () => {
      if (!a.paused && session.current.song?.id === loadedId.current) {
        session.current.ms += tick(session.current.last, a.currentTime);
        session.current.last = a.currentTime;
      }
      const now = performance.now();
      if (now - lastTick < 250) return;
      lastTick = now;
      P.getState().setProgress(
        a.currentTime,
        Number.isFinite(a.duration) ? a.duration : undefined,
      );
    };
    const onEnded = () => {
      const song = session.current.song;
      finishSession(true, false);
      session.current = { song, ms: 0, last: null };
      if (P.getState().repeat === "one") {
        a.currentTime = 0;
        void a.play();
        return;
      }
      P.getState().next(true);
    };
    const onWaiting = () => P.getState().setBuffering(true);
    const onPlaying = () => {
      P.getState().setBuffering(false);
      if (!P.getState().isPlaying) P.getState().setPlaying(true);
    };
    const onPause = () => {
      // Pauses we didn't ask for (headphones unplugged, OS interruption) update the store.
      // Ignore the pause that a source change causes.
      if (
        !a.ended &&
        a.readyState >= 2 &&
        P.getState().isPlaying &&
        a.getAttribute("src")
      )
        P.getState().setPlaying(false);
    };
    const onCanPlay = () => P.getState().setBuffering(false);
    const onError = () => {
      if (!loadedId.current) return;
      attempt.current += 1;
      const nextUrl = urls.current[attempt.current];
      if (nextUrl) {
        const at = a.currentTime;
        a.src = nextUrl;
        a.currentTime = at;
        if (P.getState().isPlaying) a.play().catch(blocked);
        return;
      }
      toast.error("Playback failed", {
        description: "Skipping to the next track.",
      });
      P.getState().next(true);
    };
    const onMeta = () => {
      if (Number.isFinite(a.duration))
        P.getState().setProgress(a.currentTime, a.duration);
    };

    // Report a long listen when the app is closed mid-song (never a skip).
    const onPageHide = () => finishSession(false, false);
    window.addEventListener("pagehide", onPageHide);
    a.addEventListener("timeupdate", onTime);
    a.addEventListener("ended", onEnded);
    a.addEventListener("waiting", onWaiting);
    a.addEventListener("playing", onPlaying);
    a.addEventListener("pause", onPause);
    a.addEventListener("canplay", onCanPlay);
    a.addEventListener("error", onError);
    a.addEventListener("loadedmetadata", onMeta);

    if ("mediaSession" in navigator) {
      const ms = navigator.mediaSession;
      const set = (
        k: MediaSessionAction,
        h: MediaSessionActionHandler | null,
      ) => {
        try {
          ms.setActionHandler(k, h);
        } catch {
          /* unsupported action */
        }
      };
      set("play", () => P.getState().setPlaying(true));
      set("pause", () => P.getState().setPlaying(false));
      set("previoustrack", () => P.getState().prev());
      set("nexttrack", () => P.getState().next());
      set(
        "seekto",
        (d) => d.seekTime != null && P.getState().seekTo(d.seekTime),
      );
      set("seekbackward", (d) =>
        P.getState().seekTo(a.currentTime - (d.seekOffset ?? 10)),
      );
      set("seekforward", (d) =>
        P.getState().seekTo(a.currentTime + (d.seekOffset ?? 10)),
      );
    }

    return () => {
      unsub();
      window.removeEventListener("pagehide", onPageHide);
      a.removeEventListener("timeupdate", onTime);
      a.removeEventListener("ended", onEnded);
      a.removeEventListener("waiting", onWaiting);
      a.removeEventListener("playing", onPlaying);
      a.removeEventListener("pause", onPause);
      a.removeEventListener("canplay", onCanPlay);
      a.removeEventListener("error", onError);
      a.removeEventListener("loadedmetadata", onMeta);
    };
  }, [qc]);

  // Keep the lock-screen scrubber in sync.
  useEffect(
    () =>
      usePlayer.subscribe((s) => {
        if (
          !("mediaSession" in navigator) ||
          !s.duration ||
          !navigator.mediaSession.setPositionState
        )
          return;
        try {
          navigator.mediaSession.setPositionState({
            duration: s.duration,
            position: Math.min(s.position, s.duration),
            playbackRate: 1,
          });
        } catch {
          /* ignore */
        }
      }),
    [],
  );

  return null;
}

function updateMediaSession(song: Song) {
  if (!("mediaSession" in navigator)) return;
  navigator.mediaSession.metadata = new MediaMetadata({
    title: song.title,
    artist: artistNames(song),
    album: song.album?.name ?? "",
    // Songs without artwork show the app icon on the lock screen / notification.
    artwork: img(song.image)
      ? [
          { src: img(song.image, "small"), sizes: "50x50", type: "image/jpeg" },
          {
            src: img(song.image, "medium"),
            sizes: "150x150",
            type: "image/jpeg",
          },
          {
            src: img(song.image, "large"),
            sizes: "500x500",
            type: "image/jpeg",
          },
        ]
      : [
          { src: "/icon-192.png?v=3", sizes: "192x192", type: "image/png" },
          { src: "/icon-512.png?v=3", sizes: "512x512", type: "image/png" },
        ],
  });
}
