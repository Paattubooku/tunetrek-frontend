import { create } from "zustand";
import { toast } from "sonner";
import { persist } from "zustand/middleware";
import { audio } from "@/lib/audio";
import { usePlayer } from "@/stores/player";

/**
 * Sleep timer. Saved in localStorage as the moment to stop (not a countdown), so it keeps
 * running across reloads. "song" stops when the song that is playing finishes.
 */
type Sleep = {
  mode: "time" | "song" | null;
  endsAt: number | null;
  startMinutes: (minutes: number) => void;
  startEndOfSong: () => void;
  clear: () => void;
};

export const useSleep = create<Sleep>()(
  persist(
    (set) => ({
      mode: null,
      endsAt: null,
      startMinutes: (minutes) => set({ mode: "time", endsAt: Date.now() + minutes * 60_000 }),
      startEndOfSong: () => set({ mode: "song", endsAt: null }),
      clear: () => set({ mode: null, endsAt: null }),
    }),
    {
      name: "tunetrek.sleep",
      partialize: ({ mode, endsAt }) => ({ mode, endsAt }),
      // A timer that ran out while the page was closed is simply over.
      onRehydrateStorage: () => (s) => {
        if (s?.mode === "time" && (s.endsAt ?? 0) <= Date.now()) s.clear();
      },
    },
  ),
);

/** Pause for the sleep timer, put the volume back and end the timer. */
export function stopForSleep() {
  usePlayer.getState().setPlaying(false);
  if (audio) audio.volume = usePlayer.getState().volume;
  useSleep.getState().clear();
  toast("Sleep timer stopped playback", { icon: "🌙" });
}
