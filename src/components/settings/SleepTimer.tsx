import { MoonIcon } from "lucide-react";
import { motion } from "motion/react";
import { useEffect, useState } from "react";
import { formatLeft, SLEEP_MINUTES, sleepLeft } from "@/lib/sleep";
import { cn } from "@/lib/utils";
import { current, usePlayer } from "@/stores/player";
import { useSleep } from "@/stores/sleep";

/** Settings → Sleep timer: pick a time or "end of this song"; shows the countdown while running. */
export function SleepTimer() {
  const { mode, endsAt, startMinutes, startEndOfSong, clear } = useSleep();
  const song = usePlayer(current);
  const [now, setNow] = useState(() => Date.now());
  const [picked, setPicked] = useState<number | null>(null);

  useEffect(() => {
    if (mode !== "time") return;
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, [mode]);

  const chip = (on: boolean) =>
    cn(
      "rounded-full border px-4 py-2 text-sm font-medium transition-colors disabled:opacity-40",
      on ? "border-transparent bg-primary text-primary-foreground" : "hover:bg-accent",
    );

  return (
    <div className="flex flex-col gap-4">
      {mode && (
        <div className="flex items-center justify-between gap-3 rounded-2xl bg-primary/10 px-4 py-3">
          <div className="flex min-w-0 items-center gap-2.5">
            <MoonIcon className="size-4 shrink-0 text-primary" />
            <p className="truncate text-sm font-medium">
              {mode === "time" && endsAt ? (
                <>
                  Stops in <span className="font-semibold tabular-nums">{formatLeft(sleepLeft(endsAt, now))}</span>
                </>
              ) : song ? (
                <>Stops after {song.title}</>
              ) : (
                "Stops after this song"
              )}
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              clear();
              setPicked(null);
            }}
            aria-label="Turn off the sleep timer"
            className="shrink-0 rounded-full border px-3 py-1.5 text-xs font-semibold hover:bg-accent"
          >
            Turn off
          </button>
        </div>
      )}
      <div className="flex flex-wrap gap-2">
        {SLEEP_MINUTES.map((m) => (
          <motion.button
            key={m}
            type="button"
            whileTap={{ scale: 0.94 }}
            aria-label={`Stop playing in ${m} minutes`}
            aria-pressed={mode === "time" && picked === m}
            onClick={() => {
              startMinutes(m);
              setPicked(m);
              setNow(Date.now());
            }}
            className={chip(mode === "time" && picked === m)}
          >
            {m} min
          </motion.button>
        ))}
        <motion.button
          type="button"
          whileTap={{ scale: 0.94 }}
          disabled={!song}
          aria-label="Stop playing at the end of this song"
          aria-pressed={mode === "song"}
          onClick={() => {
            startEndOfSong();
            setPicked(null);
          }}
          className={chip(mode === "song")}
        >
          End of this song
        </motion.button>
      </div>
    </div>
  );
}
