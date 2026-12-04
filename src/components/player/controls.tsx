import {
  ListMusicIcon,
  PauseIcon,
  PlayIcon,
  Repeat1Icon,
  RepeatIcon,
  ShuffleIcon,
  SkipBackIcon,
  SkipForwardIcon,
  Volume1Icon,
  Volume2Icon,
  VolumeXIcon,
} from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useMemo, useState } from "react";
import { Slider } from "@/components/ui/slider";
import { Tip } from "@/components/ui/tooltip";
import { cn, formatDuration } from "@/lib/utils";
import { waveform } from "@/lib/waveform";
import { usePlayer } from "@/stores/player";

export function PlayPause({
  size = "md",
  className,
}: {
  size?: "sm" | "md" | "lg" | "xl";
  className?: string;
}) {
  const playing = usePlayer((s) => s.isPlaying);
  const buffering = usePlayer((s) => s.buffering);
  const toggle = usePlayer((s) => s.toggle);
  const dim = { sm: "size-9", md: "size-10", lg: "size-16", xl: "size-20" }[size];
  const icon = { sm: "size-4", md: "size-5", lg: "size-7", xl: "size-9" }[size];
  return (
    <Tip label={playing ? "Pause" : "Play"} shortcut="Space">
      <motion.button
        type="button"
        whileTap={{ scale: 0.88 }}
        whileHover={{ scale: 1.06 }}
        onClick={(e) => {
          e.stopPropagation();
          toggle();
        }}
        aria-label={playing ? "Pause" : "Play"}
        className={cn(
          "relative grid place-items-center rounded-full bg-foreground text-background shadow-lg",
          dim,
          className,
        )}
      >
        {buffering && playing && (
          <span className="absolute inset-0 animate-spin rounded-full border-2 border-transparent border-t-primary" />
        )}
        <AnimatePresence mode="popLayout" initial={false}>
          <motion.span
            key={playing ? "pause" : "play"}
            initial={{ scale: 0.5, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            exit={{ scale: 0.5, opacity: 0 }}
            transition={{ duration: 0.15 }}
          >
            {playing ? (
              <PauseIcon className={cn(icon, "fill-current")} />
            ) : (
              <PlayIcon className={cn(icon, "ml-0.5 fill-current")} />
            )}
          </motion.span>
        </AnimatePresence>
      </motion.button>
    </Tip>
  );
}

const iconBtn =
  "grid place-items-center rounded-full p-2 text-foreground/70 transition hover:text-foreground active:scale-90 disabled:opacity-40";

export function PrevButton({ className }: { className?: string }) {
  const prev = usePlayer((s) => s.prev);
  return (
    <Tip label="Previous" shortcut="⇧←">
      <button
        type="button"
        aria-label="Previous"
        onClick={(e) => (e.stopPropagation(), prev())}
        className={cn(iconBtn, className)}
      >
        <SkipBackIcon className="size-5 fill-current" />
      </button>
    </Tip>
  );
}
export function NextButton({ className }: { className?: string }) {
  const next = usePlayer((s) => s.next);
  const can = usePlayer(
    (s) => s.index + 1 < s.queue.length || s.repeat === "all" || !!s.stationId,
  );
  return (
    <Tip label="Next" shortcut="⇧→">
      <button
        type="button"
        aria-label="Next"
        disabled={!can}
        onClick={(e) => (e.stopPropagation(), next())}
        className={cn(iconBtn, className)}
      >
        <SkipForwardIcon className="size-5 fill-current" />
      </button>
    </Tip>
  );
}
export function ShuffleButton({ className }: { className?: string }) {
  const on = usePlayer((s) => s.shuffle);
  const t = usePlayer((s) => s.toggleShuffle);
  return (
    <Tip label={on ? "Shuffle on" : "Shuffle off"} shortcut="S">
      <button
        type="button"
        aria-label="Shuffle"
        aria-pressed={on}
        onClick={t}
        className={cn(
          iconBtn,
          "relative",
          className,
          on && "text-primary hover:text-primary",
        )}
      >
        <ShuffleIcon className="size-[18px]" />
        {on && (
          <span className="absolute bottom-0 size-1 rounded-full bg-primary" />
        )}
      </button>
    </Tip>
  );
}
export function RepeatButton({ className }: { className?: string }) {
  const r = usePlayer((s) => s.repeat);
  const t = usePlayer((s) => s.cycleRepeat);
  return (
    <Tip
      label={
        r === "off" ? "Repeat off" : r === "all" ? "Repeat all" : "Repeat one"
      }
      shortcut="R"
    >
      <button
        type="button"
        aria-label={`Repeat: ${r}`}
        onClick={t}
        className={cn(
          iconBtn,
          "relative",
          className,
          r !== "off" && "text-primary hover:text-primary",
        )}
      >
        {r === "one" ? (
          <Repeat1Icon className="size-[18px]" />
        ) : (
          <RepeatIcon className="size-[18px]" />
        )}
        {r !== "off" && (
          <span className="absolute bottom-0 size-1 rounded-full bg-primary" />
        )}
      </button>
    </Tip>
  );
}
export function QueueButton({
  className,
  pill = false,
  active,
  onToggle,
}: {
  className?: string;
  /** Labelled pill (Now Playing) instead of a bare icon. */
  pill?: boolean;
  /** Override the global slide-over (Now Playing shows its queue inline). */
  active?: boolean;
  onToggle?: () => void;
}) {
  const globalOpen = usePlayer((s) => s.queueOpen);
  const setGlobal = usePlayer((s) => s.setQueueOpen);
  const open = active ?? globalOpen;
  const set = (o: boolean) => (onToggle ? onToggle() : setGlobal(o));
  return (
    <Tip label="Queue" shortcut="Q">
      <button
        type="button"
        aria-label="Queue"
        aria-pressed={open}
        onClick={(e) => (e.stopPropagation(), set(!open))}
        className={cn(
          pill
            ? "inline-flex h-10 items-center gap-2 rounded-full bg-ink/10 px-5 text-sm font-semibold text-ink/85 backdrop-blur-md transition hover:bg-ink/15 hover:text-ink active:scale-95"
            : iconBtn,
          open && (pill ? "bg-primary text-primary-foreground shadow-lg shadow-primary/25 hover:bg-primary hover:text-primary-foreground" : "text-primary hover:text-primary"),
          className,
        )}
      >
        <ListMusicIcon className="size-[18px]" />
        {pill && "Queue"}
      </button>
    </Tip>
  );
}

export function VolumeControl({ className }: { className?: string }) {
  const volume = usePlayer((s) => s.volume);
  const muted = usePlayer((s) => s.muted);
  const setVolume = usePlayer((s) => s.setVolume);
  const toggleMute = usePlayer((s) => s.toggleMute);
  const v = muted ? 0 : volume;
  const Icon = v === 0 ? VolumeXIcon : v < 0.5 ? Volume1Icon : Volume2Icon;
  return (
    <div className={cn("flex items-center gap-1", className)}>
      <Tip label={muted ? "Unmute" : "Mute"} shortcut="M">
        <button
          type="button"
          aria-label={muted ? "Unmute" : "Mute"}
          onClick={toggleMute}
          className={iconBtn}
        >
          <Icon className="size-[18px]" />
        </button>
      </Tip>
      <Slider
        aria-label="Volume"
        className="w-24"
        value={[v]}
        max={1}
        step={0.01}
        onValueChange={([x]) => setVolume(x ?? 0)}
      />
    </div>
  );
}

/** Seek bar that only commits on release, so dragging doesn't stutter the audio. */
/** Seek bar drawn as the song's sound wave: the played part lights up, a glowing playhead rides on top. */
export function SeekBar({
  className,
  tone = "brand",
  size = "md",
  bars = 64,
}: {
  className?: string;
  tone?: "brand" | "light";
  size?: "sm" | "md";
  bars?: number;
}) {
  const position = usePlayer((s) => s.position);
  const duration = usePlayer(
    (s) => s.duration || s.queue[s.index]?.durationSec || 0,
  );
  const songId = usePlayer((s) => s.queue[s.index]?.id ?? "");
  const playing = usePlayer((s) => s.isPlaying);
  const seekTo = usePlayer((s) => s.seekTo);
  const [drag, setDrag] = useState<number | null>(null);
  const shown = drag ?? position;
  const pct = duration
    ? Math.min(100, (Math.min(shown, duration) / duration) * 100)
    : 0;
  const shape = useMemo(
    () => waveform(songId || "tunetrek", bars),
    [songId, bars],
  );
  const light = tone === "light";
  const wave = (played: boolean) => (
    <div
      aria-hidden
      className={cn(
        "absolute inset-0 flex items-center gap-[2px]",
        played && "seek-played",
        played && drag === null && "seek-ease",
      )}
      style={played ? { clipPath: `inset(0 ${100 - pct}% 0 0)` } : undefined}
    >
      {shape.map((h, i) => (
        <span
          key={i}
          className={cn(
            "min-w-0 flex-1 rounded-full",
            played
              ? light
                ? "bg-ink"
                : "bg-linear-to-t from-primary to-brand-2"
              : light
                ? "bg-ink/35"
                : "bg-foreground/25 dark:bg-foreground/15",
          )}
          style={{ height: `${Math.round(h * 100)}%` }}
        />
      ))}
    </div>
  );
  return (
    <div
      className={cn(
        "flex w-full items-center gap-3 text-[11px] tabular-nums",
        light ? "text-ink/70" : "text-muted-foreground",
        className,
      )}
    >
      {/* On the sheet the times sit flush with the content edges; in the bar they keep a fixed width. */}
      <span className={light ? "shrink-0" : "w-10 text-right"}>
        {formatDuration(shown)}
      </span>
      <div
        className={cn(
          "group/seek relative flex-1",
          size === "sm" ? "h-6" : "h-9",
          drag !== null && "is-seeking",
          playing && "is-playing",
        )}
      >
        {wave(false)}
        {wave(true)}
        <Slider
          aria-label="Seek"
          value={[Math.min(shown, duration || 1)]}
          max={duration || 1}
          step={1}
          disabled={!duration}
          onValueChange={([x]) => setDrag(x ?? 0)}
          onValueCommit={([x]) => {
            seekTo(x ?? 0);
            setDrag(null);
          }}
          className="absolute inset-0 h-full"
          trackClassName="h-full bg-transparent group-hover:h-full"
          rangeClassName="hidden"
          thumbClassName={cn(
            "seek-thumb w-1 rounded-full opacity-100 shadow-[0_0_12px_2px] focus-visible:ring-2",
            size === "sm" ? "h-6" : "h-9",
            light
              ? "bg-ink shadow-ink/70"
              : "bg-primary shadow-brand-2/60 dark:bg-ink dark:shadow-brand-2/80",
          )}
        />
      </div>
      <span className={light ? "shrink-0" : "w-10"}>
        {formatDuration(duration)}
      </span>
    </div>
  );
}
