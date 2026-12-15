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
  startStation,
  stationSongs,
} from "@/lib/api/queries";
import { artistNames, img, type Song } from "@/lib/api/types";
import { audio, seek } from "@/lib/audio";
import { classifyListen, tick } from "@/lib/listen";
import {
  GIVE_UP_AFTER_MS,
  isNetworkFailure,
  MAX_SKIPS_IN_A_ROW,
  retryDelay,
  STALL_MS,
} from "@/lib/playback-recovery";
import { freshSongs } from "@/lib/song-key";
import { prefetchStreams, streamUrls } from "@/lib/stream";
import { useAuth } from "@/stores/auth";
import { current, usePlayer } from "@/stores/player";
import { usePrefs } from "@/stores/prefs";
import { stopForSleep, useSleep } from "@/stores/sleep";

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
  const stationSkips = useRef<{ id: string; ids: string[] }>({
    id: "",
    ids: [],
  });
  const fetchingRadio = useRef(false);
  const autoplayTried = useRef<string | null>(null);
  // Which song `urls` belongs to.
  const urlsFor = useRef<string | null>(null);
  // Riding out a dropped connection: the song and second to resume at, and how long we've tried.
  const recovery = useRef<{
    songId: string;
    at: number;
    tries: number;
    since: number;
    timer: number | null;
  } | null>(null);
  const stallTimer = useRef<number | null>(null);
  const skipsInARow = useRef(0);
  // The current listening session, reported once it ends (see lib/listen.ts).
  const session = useRef<{
    song: Song | null;
    ms: number;
    last: number | null;
  }>({ song: null, ms: 0, last: null });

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
        durationSec:
          song.durationSec ??
          (Number.isFinite(a?.duration) ? a?.duration : null),
        ended,
        movedOn,
      });
      if (!event) return;
      // Skips on a station steer its next songs (same artist twice → that artist rests).
      const sid = P.getState().stationId;
      if (sid) {
        if (stationSkips.current.id !== sid)
          stationSkips.current = { id: sid, ids: [] };
        if (event === "skip")
          stationSkips.current.ids = [
            ...stationSkips.current.ids,
            song.id,
          ].slice(-50);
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
      if (recovery.current && recovery.current.songId !== song.id)
        endRecovery();
      if (session.current.song?.id !== song.id) {
        finishSession(false, true);
        session.current = { song, ms: 0, last: null };
      }
      loadedId.current = song.id;
      attempt.current = 0;
      P.getState().setBuffering(true);
      let list: string[];
      try {
        list = await streamUrls(song.id, usePrefs.getState().quality);
      } catch {
        // Couldn't reach the API (offline, dropped connection): wait for the network, don't skip.
        if (loadedId.current === song.id) reconnect(startAt);
        return;
      }
      if (loadedId.current !== song.id || !a) return; // skipped meanwhile
      urls.current = list;
      urlsFor.current = song.id;
      if (!list.length) {
        skipUnplayable(`Can't play “${song.title}”`);
        return;
      }
      setSource(list[0] as string, startAt);
      updateMediaSession(song);
      registerMediaActions(a);
      document.title = `${song.title} · ${artistNames(song, 2)}`;
      if (useAuth.getState().user) {
        addRecent(song)
          .then(() => qc.invalidateQueries({ queryKey: recentQuery.queryKey }))
          .catch(() => undefined);
      }
    }

    /** Point the element at `url` and continue from `at` seconds once it knows the duration. */
    function setSource(url: string, at: number) {
      if (!a) return;
      a.src = url;
      if (at > 0) {
        const el = a;
        el.addEventListener("loadedmetadata", () => (el.currentTime = at), {
          once: true,
        });
      }
      if (P.getState().isPlaying) a.play().catch(blocked);
    }

    /** A song that genuinely can't play: skip it, but stop after a few in a row. */
    function skipUnplayable(title: string) {
      skipsInARow.current += 1;
      if (skipsInARow.current >= MAX_SKIPS_IN_A_ROW) {
        skipsInARow.current = 0;
        P.getState().setPlaying(false);
        toast.error("Playback stopped", {
          description: `${MAX_SKIPS_IN_A_ROW} songs in a row couldn't play. Try again in a moment.`,
        });
        return;
      }
      toast.error(title, { description: "Skipping to the next track." });
      P.getState().next(true);
    }

    function clearStall() {
      if (stallTimer.current != null) window.clearTimeout(stallTimer.current);
      stallTimer.current = null;
    }

    function endRecovery() {
      const r = recovery.current;
      if (r?.timer != null) window.clearTimeout(r.timer);
      recovery.current = null;
      toast.dismiss("connection");
    }

    /**
     * The connection dropped: keep this song and resume where it stopped once the network is back.
     * Each call schedules the next attempt (quickly at first, then every 30 s; immediately when the
     * phone reports it is online again). After two minutes, pause and let the listener press play.
     */
    function reconnect(at: number) {
      const id = loadedId.current;
      if (!id) return;
      clearStall();
      let r = recovery.current;
      if (!r || r.songId !== id) {
        endRecovery();
        r = { songId: id, at, tries: 0, since: Date.now(), timer: null };
        recovery.current = r;
        toast.loading("Connection lost", {
          id: "connection",
          description: "Resuming when you're back online.",
        });
      }
      if (r.timer != null) window.clearTimeout(r.timer);
      if (Date.now() - r.since > GIVE_UP_AFTER_MS) {
        const resumeAt = r.at;
        endRecovery();
        P.getState().setPlaying(false);
        P.getState().setBuffering(false);
        P.getState().setProgress(resumeAt);
        toast.error("Still offline", {
          description: "Playback paused. Press play when you're back online.",
        });
        return;
      }
      r.timer = window.setTimeout(resume, retryDelay(r.tries));
      r.tries += 1;
    }

    /** One reconnect attempt: reload the same source (or re-fetch its URLs) at the saved second. */
    function resume() {
      const r = recovery.current;
      if (!r || !a) return;
      if (r.timer != null) window.clearTimeout(r.timer);
      r.timer = null;
      const song = current(P.getState());
      if (!song || song.id !== r.songId || loadedId.current !== r.songId)
        return endRecovery();
      const url =
        urlsFor.current === song.id
          ? (urls.current[attempt.current] ?? urls.current[0])
          : undefined;
      if (url) setSource(url, r.at);
      else void load(song, r.at);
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

    /**
     * Add more songs after the last one: picks for the listener when signed in, otherwise (or if those
     * fail) a radio built from the last song. Returns whether anything was added.
     */
    async function extendQueue(): Promise<boolean> {
      const { queue } = P.getState();
      const tail = queue[queue.length - 1];
      if (!tail || fetchingRadio.current) return false;
      fetchingRadio.current = true;
      try {
        let songs: Song[] = [];
        if (useAuth.getState().user) {
          songs = await continueSongs(
            queue.slice(-5).map((s) => s.id),
            queue.map((s) => s.id),
          )
            .then((r) => r.songs)
            .catch(() => []);
        }
        if (!freshSongs(queue, songs).length) {
          songs = await startStation({ type: "song", songId: tail.id })
            .then((r) => r.songs)
            .catch(() => []);
        }
        const now = P.getState().queue;
        if (now[now.length - 1]?.id !== tail.id) return true; // the listener changed the queue meanwhile
        const add = freshSongs(now, songs);
        if (!add.length) return false;
        P.getState().addToQueue(add);
        return true;
      } finally {
        fetchingRadio.current = false;
      }
    }

    // Autoplay: when a non-radio queue is about to run out, keep going with similar songs, signed in
    // or not, until the listener presses pause (or turns "Keep playing" off in Settings).
    async function autoplay() {
      const { queue, index, repeat, stationId } = P.getState();
      const tail = queue[queue.length - 1]?.id;
      if (
        stationId ||
        !tail ||
        repeat !== "off" ||
        index < queue.length - 2 ||
        !usePrefs.getState().autoplay ||
        autoplayTried.current === tail
      )
        return;
      autoplayTried.current = tail;
      // Failed (e.g. offline): allow another try; the end-of-queue fallback keeps retrying anyway.
      if (!(await extendQueue())) autoplayTried.current = null;
    }

    /** Resolve after `ms`, or as soon as the phone reports it is back online. */
    function waitOnlineOr(ms: number) {
      return new Promise<void>((done) => {
        const finish = () => {
          window.clearTimeout(t);
          window.removeEventListener("online", finish);
          done();
        };
        const t = window.setTimeout(finish, ms);
        window.addEventListener("online", finish);
      });
    }

    /**
     * The last song ended and nothing was queued after it (the early top-up failed, e.g. on a weak
     * signal): keep the player "playing" while fetching more, retrying for a while, then continue.
     */
    async function continueAtEnd() {
      const start = P.getState();
      const startLen = start.queue.length;
      const since = Date.now();
      P.getState().setBuffering(true);
      for (let n = 0; Date.now() - since < GIVE_UP_AFTER_MS; n++) {
        const s = P.getState();
        // The listener paused or picked something else meanwhile: leave it to them.
        if (
          !s.isPlaying ||
          s.index !== start.index ||
          s.queue[s.index]?.id !== start.queue[start.index]?.id
        )
          return;
        const grown =
          s.queue.length > startLen ||
          (s.stationId
            ? (await topUpRadio(), P.getState().queue.length > startLen)
            : await extendQueue());
        if (grown) return P.getState().next(true);
        await waitOnlineOr(retryDelay(n));
      }
      P.getState().setBuffering(false);
      toast.error("Couldn't find more songs", {
        description: "Playback stopped. Check your connection and press play.",
      });
      P.getState().next(true);
    }

    async function topUpRadio() {
      const { stationId, queue, index } = P.getState();
      if (!stationId) return void autoplay();
      if (fetchingRadio.current || index < queue.length - 3) return;
      fetchingRadio.current = true;
      try {
        const mode = P.getState().radioMode ?? "station";
        const skipped =
          stationSkips.current.id === stationId ? stationSkips.current.ids : [];
        const songs = useAuth.getState().user
          ? await nextStationSongs({
              stationId,
              mode,
              exclude: queue.slice(-200).map((s) => s.id),
              skipped,
              limit: 15,
            })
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
        if (s.isPlaying && recovery.current) resume();
        else if (
          s.isPlaying &&
          a.error &&
          song &&
          urlsFor.current === song.id
        ) {
          // The element gave up earlier (e.g. after a long time offline): reload at the saved spot.
          setSource(
            urls.current[attempt.current] ?? (urls.current[0] as string),
            s.position,
          );
        } else if (s.isPlaying && a.getAttribute("src"))
          a.play().catch(blocked);
        else if (!s.isPlaying) {
          a.pause();
          clearStall();
        }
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
      // Sleep timer set to "End of this song": stop here instead of moving on.
      if (useSleep.getState().mode === "song") {
        stopForSleep();
        return;
      }
      if (P.getState().repeat === "one") {
        a.currentTime = 0;
        void a.play();
        return;
      }
      const { index, queue, repeat } = P.getState();
      // Last song done and nothing after it: fetch more instead of stopping.
      if (
        index >= queue.length - 1 &&
        repeat === "off" &&
        (usePrefs.getState().autoplay || P.getState().stationId)
      ) {
        void continueAtEnd();
        return;
      }
      P.getState().next(true);
    };
    const onWaiting = () => {
      P.getState().setBuffering(true);
      // Stuck buffering while it should be playing (the connection went quiet without an error):
      // reload the song at the same spot.
      clearStall();
      stallTimer.current = window.setTimeout(() => {
        stallTimer.current = null;
        if (P.getState().isPlaying && loadedId.current && a.readyState < 3)
          reconnect(recovery.current?.at ?? a.currentTime);
      }, STALL_MS);
    };
    const onPlaying = () => {
      clearStall();
      skipsInARow.current = 0;
      if (recovery.current) endRecovery();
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
    const onCanPlay = () => {
      clearStall();
      P.getState().setBuffering(false);
    };
    const onError = () => {
      if (!loadedId.current) return;
      const at = recovery.current?.at ?? a.currentTime;
      // A dropped connection: wait it out on this song instead of skipping through the queue.
      if (isNetworkFailure(a.error?.code, navigator.onLine))
        return reconnect(at);
      attempt.current += 1;
      const nextUrl = urls.current[attempt.current];
      if (nextUrl) return setSource(nextUrl, at);
      endRecovery();
      skipUnplayable("Playback failed");
    };
    // Back online: retry straight away rather than waiting for the next scheduled attempt.
    const onOnline = () => {
      if (recovery.current) resume();
    };
    const onMeta = () => {
      if (Number.isFinite(a.duration))
        P.getState().setProgress(a.currentTime, a.duration);
    };

    // Report a long listen when the app is closed mid-song (never a skip).
    const onPageHide = () => finishSession(false, false);
    window.addEventListener("pagehide", onPageHide);
    window.addEventListener("online", onOnline);
    a.addEventListener("timeupdate", onTime);
    a.addEventListener("ended", onEnded);
    a.addEventListener("waiting", onWaiting);
    a.addEventListener("playing", onPlaying);
    a.addEventListener("pause", onPause);
    a.addEventListener("canplay", onCanPlay);
    a.addEventListener("error", onError);
    a.addEventListener("loadedmetadata", onMeta);

    registerMediaActions(a);
    // Safari can reset the lock-screen buttons when a new track starts, so apply them again.
    const onPlayingActions = () => registerMediaActions(a);
    a.addEventListener("playing", onPlayingActions);

    return () => {
      unsub();
      window.removeEventListener("pagehide", onPageHide);
      window.removeEventListener("online", onOnline);
      clearStall();
      endRecovery();
      a.removeEventListener("timeupdate", onTime);
      a.removeEventListener("ended", onEnded);
      a.removeEventListener("waiting", onWaiting);
      a.removeEventListener("playing", onPlaying);
      a.removeEventListener("pause", onPause);
      a.removeEventListener("canplay", onCanPlay);
      a.removeEventListener("error", onError);
      a.removeEventListener("loadedmetadata", onMeta);
      a.removeEventListener("playing", onPlayingActions);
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

/**
 * Lock-screen and headphone actions. Previous/next only: iOS shows ±10 s skip buttons instead of
 * track buttons while it thinks skipping is supported, and Safari treats skipping as supported by
 * default. Clearing a handler only turns that off if one was set first, so each skip handler is set
 * and then cleared. The scrubber still seeks through "seekto".
 */
function registerMediaActions(a: HTMLAudioElement) {
  if (!("mediaSession" in navigator)) return;
  const ms = navigator.mediaSession;
  const P = usePlayer;
  const set = (k: MediaSessionAction, h: MediaSessionActionHandler | null) => {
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
  set("seekto", (d) => d.seekTime != null && P.getState().seekTo(d.seekTime));
  for (const k of ["seekbackward", "seekforward"] as const) {
    set(k, () => P.getState().seekTo(a.currentTime));
    set(k, null);
  }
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
          { src: "/icon-192.png?v=6", sizes: "192x192", type: "image/png" },
          { src: "/icon-512.png?v=6", sizes: "512x512", type: "image/png" },
        ],
  });
}
