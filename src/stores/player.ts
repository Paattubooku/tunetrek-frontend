import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import type { Song } from "@/lib/api/types";
import { enterPlayerFullscreen, exitPlayerFullscreen } from "@/lib/fullscreen";

export type Repeat = "off" | "all" | "one";
export type QueueSource = { kind: "album" | "playlist" | "artist" | "radio" | "search" | "home" | "library" | "song" | "mix"; id?: string; title?: string };

type State = {
  queue: Song[];
  index: number;
  /** Original order, kept so shuffle can be undone. */
  original: Song[] | null;
  isPlaying: boolean;
  shuffle: boolean;
  repeat: Repeat;
  volume: number;
  muted: boolean;
  position: number;
  duration: number;
  buffering: boolean;
  /** Bumped on every explicit seek or restart; the audio engine seeks only when it changes. */
  seekId: number;
  stationId: string | null;
  /** How the station's next songs are filtered: My Radio, Discovery Radio, or any other station. */
  radioMode: "mine" | "discovery" | "station" | null;
  source: QueueSource | null;
  nowPlayingOpen: boolean;
  queueOpen: boolean;
};

type Actions = {
  playList: (songs: Song[], start?: number, source?: QueueSource, stationId?: string | null) => void;
  playSong: (song: Song, source?: QueueSource) => void;
  /** Replace the whole queue with the current track followed by a station's songs, without touching playback. */
  startRadioAfterCurrent: (songs: Song[], source: QueueSource, stationId: string) => void;
  toggle: () => void;
  setPlaying: (p: boolean) => void;
  next: (auto?: boolean) => void;
  prev: () => void;
  jumpTo: (i: number) => void;
  addNext: (s: Song) => void;
  addToQueue: (s: Song[]) => void;
  removeAt: (i: number) => void;
  move: (from: number, to: number) => void;
  clearUpcoming: () => void;
  toggleShuffle: () => void;
  cycleRepeat: () => void;
  setVolume: (v: number) => void;
  toggleMute: () => void;
  /** Report playback progress (from the audio element). Never moves playback. */
  setProgress: (position: number, duration?: number) => void;
  /** Move playback to a position in the current track. */
  seekTo: (position: number) => void;
  setBuffering: (b: boolean) => void;
  setNowPlaying: (o: boolean) => void;
  setQueueOpen: (o: boolean) => void;
};

export const current = (s: Pick<State, "queue" | "index">): Song | null => s.queue[s.index] ?? null;

const shuffled = <T,>(a: T[]): T[] => {
  const b = [...a];
  for (let i = b.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [b[i], b[j]] = [b[j] as T, b[i] as T];
  }
  return b;
};

export const usePlayer = create<State & Actions>()(
  persist(
    (set, get) => ({
      queue: [],
      index: 0,
      original: null,
      isPlaying: false,
      shuffle: false,
      repeat: "off",
      volume: 0.9,
      muted: false,
      position: 0,
      duration: 0,
      buffering: false,
      seekId: 0,
      stationId: null,
      radioMode: null,
      source: null,
      nowPlayingOpen: false,
      queueOpen: false,

      playList: (songs, start = 0, source, stationId = null) => {
        if (!songs.length) return;
        const first = songs[start] as Song;
        if (get().shuffle) {
          const rest = shuffled(songs.filter((_, i) => i !== start));
          set({ queue: [first, ...rest], original: songs, index: 0 });
        } else {
          set({ queue: songs, original: null, index: start });
        }
        set({ seekId: get().seekId + 1, isPlaying: true, position: 0, duration: first.durationSec ?? 0, source: source ?? null, stationId, radioMode: stationId ? "station" : null });
      },
      playSong: (song, source) => {
        const { queue, index } = get();
        const at = queue.findIndex((s) => s.id === song.id);
        if (at >= 0) return set((st) => ({ index: at, isPlaying: true, position: 0, seekId: st.seekId + 1 }));
        // Insert after the current track so the rest of the queue survives.
        const q = queue.length ? [...queue.slice(0, index + 1), song, ...queue.slice(index + 1)] : [song];
        set({ queue: q, index: queue.length ? index + 1 : 0, isPlaying: true, position: 0, source: source ?? get().source });
      },
      startRadioAfterCurrent: (songs, source, stationId) =>
        set((st) => {
          const cur = current(st);
          if (!cur) return {};
          const seen = new Set<string>();
          seen.add(cur.id);
          const add = songs.filter((x) => !seen.has(x.id) && seen.add(x.id));
          const queue = [cur, ...add];
          return { queue, index: 0, original: st.shuffle ? queue : null, source, stationId, radioMode: "station" as const };
        }),
      toggle: () => set((s) => ({ isPlaying: s.queue.length ? !s.isPlaying : false })),
      setPlaying: (isPlaying) => set({ isPlaying }),
      next: (auto = false) => {
        const { index, queue, repeat } = get();
        if (auto && repeat === "one") return set((st) => ({ position: 0, isPlaying: true, seekId: st.seekId + 1 }));
        if (index + 1 < queue.length) return set({ index: index + 1, position: 0, isPlaying: true });
        if (repeat === "all" && queue.length) return set({ index: 0, position: 0, isPlaying: true });
        set({ isPlaying: false, position: 0 });
      },
      prev: () => {
        const { index, position } = get();
        if (position > 3 || index === 0) return set((st) => ({ position: 0, isPlaying: true, seekId: st.seekId + 1 }));
        set({ index: index - 1, position: 0, isPlaying: true });
      },
      jumpTo: (i) => set((st) => ({ index: i, position: 0, isPlaying: true, seekId: st.seekId + 1 })),
      addNext: (s) =>
        set((st) => {
          if (!st.queue.length) return { queue: [s], index: 0, isPlaying: true };
          const q = st.queue.filter((x, i) => x.id !== s.id || i === st.index);
          const at = q.findIndex((x) => x.id === current(st)?.id);
          q.splice(at + 1, 0, s);
          return { queue: q, index: at };
        }),
      addToQueue: (songs) =>
        set((st) => {
          const have = new Set(st.queue.map((x) => x.id));
          const add = songs.filter((x) => !have.has(x.id));
          return st.queue.length ? { queue: [...st.queue, ...add] } : { queue: add, index: 0, isPlaying: true };
        }),
      removeAt: (i) =>
        set((st) => {
          if (i === st.index) return {};
          const q = st.queue.filter((_, j) => j !== i);
          return { queue: q, index: i < st.index ? st.index - 1 : st.index };
        }),
      move: (from, to) =>
        set((st) => {
          const q = [...st.queue];
          const [m] = q.splice(from, 1);
          if (!m) return {};
          q.splice(to, 0, m);
          const cur = current(st);
          return { queue: q, index: q.findIndex((x) => x.id === cur?.id) };
        }),
      clearUpcoming: () => set((st) => ({ queue: st.queue.slice(0, st.index + 1) })),
      toggleShuffle: () =>
        set((st) => {
          const cur = current(st);
          if (!cur) return { shuffle: !st.shuffle };
          if (!st.shuffle) {
            const rest = shuffled(st.queue.filter((_, i) => i !== st.index));
            return { shuffle: true, original: st.queue, queue: [cur, ...rest], index: 0 };
          }
          const orig = st.original ?? st.queue;
          return { shuffle: false, original: null, queue: orig, index: Math.max(0, orig.findIndex((x) => x.id === cur.id)) };
        }),
      cycleRepeat: () => set((s) => ({ repeat: s.repeat === "off" ? "all" : s.repeat === "all" ? "one" : "off" })),
      setVolume: (volume) => set({ volume: Math.min(1, Math.max(0, volume)), muted: false }),
      toggleMute: () => set((s) => ({ muted: !s.muted })),
      setProgress: (position, duration) => set(duration ? { position, duration } : { position }),
      seekTo: (position) => set((st) => ({ position: Math.max(0, position), seekId: st.seekId + 1 })),
      setBuffering: (buffering) => set({ buffering }),
      setNowPlaying: (nowPlayingOpen) => {
        // Runs inside the tap that opens the player, which full-screen requires.
        if (nowPlayingOpen) enterPlayerFullscreen();
        else exitPlayerFullscreen();
        set({ nowPlayingOpen });
      },
      setQueueOpen: (queueOpen) => set({ queueOpen }),
    }),
    {
      name: "tunetrek.player",
      storage: createJSONStorage(() => localStorage),
      // Restore the queue and settings, never auto-play on load.
      partialize: (s) => ({
        queue: s.queue.slice(0, 300),
        index: s.index,
        shuffle: s.shuffle,
        repeat: s.repeat,
        volume: s.volume,
        muted: s.muted,
        stationId: s.stationId,
        radioMode: s.radioMode,
        source: s.source,
        position: s.position,
      }),
    },
  ),
);
