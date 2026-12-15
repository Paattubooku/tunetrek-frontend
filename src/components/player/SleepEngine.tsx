import { useEffect } from "react";
import { audio } from "@/lib/audio";
import { fadeGain, sleepLeft } from "@/lib/sleep";
import { usePlayer } from "@/stores/player";
import { stopForSleep, useSleep } from "@/stores/sleep";

const P = usePlayer;

/**
 * Runs the timed sleep timer: fades the music out over the last seconds, then pauses it.
 * Checked on every progress tick (these keep coming while audio plays in the background)
 * and once a second as a backup. "End of this song" is handled by AudioEngine's ended handler.
 */
export function SleepEngine() {
  useEffect(() => {
    const a = audio;
    if (!a) return;
    let faded = false;
    const check = () => {
      const { mode, endsAt } = useSleep.getState();
      const vol = P.getState().volume;
      if (mode === "time" && endsAt) {
        const left = sleepLeft(endsAt, Date.now());
        if (left <= 0) {
          // Put the volume back even if playback was already paused mid-fade.
          if (faded) a.volume = vol;
          faded = false;
          if (P.getState().isPlaying) stopForSleep();
          else useSleep.getState().clear();
          return;
        }
        const gain = fadeGain(left);
        if (gain < 1 && !a.paused) {
          a.volume = vol * gain;
          faded = true;
          return;
        }
      }
      if (faded) {
        a.volume = vol;
        faded = false;
      }
    };
    a.addEventListener("timeupdate", check);
    const id = setInterval(check, 1000);
    const off = useSleep.subscribe(check);
    check();
    return () => {
      a.removeEventListener("timeupdate", check);
      clearInterval(id);
      off();
    };
  }, []);
  return null;
}
