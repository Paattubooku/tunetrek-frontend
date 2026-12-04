import { GripVerticalIcon, Trash2Icon, XIcon } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import {
  AnimatePresence,
  motion,
  Reorder,
  useDragControls,
} from "motion/react";
import { Artwork } from "@/components/media/Artwork";
import { EqBars } from "@/components/media/EqBars";
import { Button } from "@/components/ui/button";
import { artistNames, type Song } from "@/lib/api/types";
import { cn, formatDuration } from "@/lib/utils";
import { useBackToClose } from "@/hooks/use-back-to-close";
import { current, usePlayer } from "@/stores/player";

/** Slide-over queue: now playing + drag-to-reorder "Next up". */
export function QueuePanel() {
  const open = usePlayer((s) => s.queueOpen);
  const setOpen = usePlayer((s) => s.setQueueOpen);
  const queue = usePlayer((s) => s.queue);
  const index = usePlayer((s) => s.index);
  const song = usePlayer(current);
  const playing = usePlayer((s) => s.isPlaying);
  const source = usePlayer((s) => s.source);
  const upcoming = queue.slice(index + 1, index + 101);
  useBackToClose(open, () => setOpen(false));

  return (
    <AnimatePresence>
      {open && (
        <>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setOpen(false)}
            className="fixed inset-0 z-[65] bg-black/40 backdrop-blur-[2px]"
          />
          <motion.aside
            role="dialog"
            aria-label="Queue"
            initial={{ x: "100%" }}
            animate={{ x: 0 }}
            exit={{ x: "100%" }}
            transition={{ type: "spring", stiffness: 320, damping: 36 }}
            className="fixed inset-y-0 right-0 z-[70] flex w-full max-w-md flex-col border-l border-glass-line bg-popover/90 text-popover-foreground shadow-glow-lg backdrop-blur-2xl"
          >
            <div className="flex items-center justify-between px-5 pt-[max(1.25rem,env(safe-area-inset-top))] pb-3">
              <h2 className="font-display text-xl font-bold">Queue</h2>
              <Button
                variant="ghost"
                size="icon-sm"
                aria-label="Close queue"
                onClick={() => setOpen(false)}
              >
                <XIcon />
              </Button>
            </div>
            <div className="flex-1 overflow-y-auto overscroll-contain px-3 pb-8">
              {song && (
                <>
                  <p className="px-2 pt-2 pb-2 text-xs font-semibold tracking-wider text-muted-foreground uppercase">
                    Now playing
                  </p>
                  <div className="edge-glow flex items-center gap-3 rounded-2xl bg-linear-to-r from-primary/30 via-primary/15 to-primary/5 p-2 shadow-[0_10px_30px_-14px_var(--glow)]">
                    <Artwork
                      image={song.image}
                      eager
                      size="small"
                      rounded="rounded-lg"
                      className="size-11"
                    />
                    <div className="min-w-0 flex-1">
                      <p className="truncate font-medium text-primary">
                        {song.title}
                      </p>
                      <p className="truncate text-sm text-muted-foreground">
                        {artistNames(song)}
                      </p>
                    </div>
                    <EqBars playing={playing} className="mr-2" />
                  </div>
                </>
              )}
              <div className="flex items-center justify-between px-2 pt-6 pb-2">
                <p className="text-xs font-semibold tracking-wider text-muted-foreground uppercase">
                  Next up{source?.title ? ` · from ${source.title}` : ""}
                </p>
                {!!upcoming.length && (
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => usePlayer.getState().clearUpcoming()}
                  >
                    Clear
                  </Button>
                )}
              </div>
              <QueueList />
            </div>
          </motion.aside>
        </>
      )}
    </AnimatePresence>
  );
}

/**
 * The upcoming songs, drag to reorder. `tone="light"` draws it in ink for the Now Playing sheet.
 */
export function QueueList({ tone = "default" }: { tone?: "default" | "light" }) {
  const queue = usePlayer((s) => s.queue);
  const index = usePlayer((s) => s.index);
  const upcoming = queue.slice(index + 1, index + 101);
  const reorder = (next: Song[]) => {
    const p = usePlayer.getState();
    // Map the new visual order back to store moves (one item moves per drag frame).
    for (let i = 0; i < next.length; i++) {
      const want = next[i];
      const at = p.queue.findIndex((x, j) => j > p.index && x.id === want?.id);
      const target = p.index + 1 + i;
      if (at !== -1 && at !== target) {
        p.move(at, target);
        break;
      }
    }
  };

  if (!upcoming.length)
    return (
      <p
        className={cn(
          "px-2 py-8 text-center text-sm",
          tone === "light" ? "text-ink/55" : "text-muted-foreground",
        )}
      >
        Nothing queued. Add songs with “Play next” or “Add to queue”.
      </p>
    );
  return (
    <Reorder.Group
      axis="y"
      values={upcoming}
      onReorder={reorder}
      className="flex flex-col"
    >
      {upcoming.map((s, i) => (
        <QueueRow key={s.id} song={s} position={index + 1 + i} tone={tone} />
      ))}
    </Reorder.Group>
  );
}

const LONG_PRESS_MS = 380;
const MOVE_TOLERANCE = 8;

/**
 * One draggable queue row. Two ways to reorder: the grip drags straight away, and a long press
 * anywhere on the row picks it up. A quick swipe still scrolls the list and a tap still plays.
 */
function QueueRow({
  song: s,
  position,
  tone,
}: {
  song: Song;
  position: number;
  tone: "default" | "light";
}) {
  const light = tone === "light";
  const controls = useDragControls();
  const ref = useRef<HTMLLIElement>(null);
  const [lifted, setLifted] = useState(false);
  const press = useRef<{ timer: number; x: number; y: number } | null>(null);
  const active = useRef(false);
  const justDragged = useRef(false);

  const cancelPress = () => {
    if (press.current) clearTimeout(press.current.timer);
    press.current = null;
  };

  // While a long-press drag is active, stop the list from scrolling under the finger.
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const block = (e: TouchEvent) => {
      if (active.current && e.cancelable) e.preventDefault();
    };
    el.addEventListener("touchmove", block, { passive: false });
    return () => el.removeEventListener("touchmove", block);
  }, []);
  useEffect(() => cancelPress, []);

  const onPointerDown = (e: React.PointerEvent) => {
    if (e.button !== 0 || (e.target as HTMLElement).closest("[data-no-press]"))
      return;
    const native = e.nativeEvent;
    cancelPress();
    press.current = {
      x: e.clientX,
      y: e.clientY,
      timer: window.setTimeout(() => {
        press.current = null;
        active.current = true;
        justDragged.current = true;
        setLifted(true);
        navigator.vibrate?.(12);
        controls.start(native);
      }, LONG_PRESS_MS),
    };
  };
  const onPointerMove = (e: React.PointerEvent) => {
    const p = press.current;
    if (p && Math.hypot(e.clientX - p.x, e.clientY - p.y) > MOVE_TOLERANCE)
      cancelPress();
  };
  const release = () => {
    cancelPress();
    if (active.current) {
      active.current = false;
      setLifted(false);
    }
  };

  return (
    <Reorder.Item
      ref={ref}
      value={s}
      dragListener={false}
      dragControls={controls}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={release}
      onPointerCancel={release}
      onDragEnd={release}
      onContextMenu={(e) => e.preventDefault()}
      // A long press that turned into a drag shouldn't also count as a tap on the row.
      onClickCapture={(e) => {
        if (justDragged.current) {
          justDragged.current = false;
          e.preventDefault();
          e.stopPropagation();
        }
      }}
      className={cn(
        "group flex items-center gap-1 rounded-2xl p-2 select-none [-webkit-touch-callout:none]",
        light ? "bg-transparent hover:bg-ink/10" : "bg-popover hover:bg-foreground/5",
        lifted && "relative z-10 ring-2 ring-primary/60",
      )}
      whileDrag={{ scale: 1.03, boxShadow: "0 12px 30px rgb(0 0 0 / 0.35)" }}
    >
      <button
        type="button"
        data-no-press
        aria-label={`Reorder ${s.title}`}
        onPointerDown={(e) => {
          justDragged.current = false;
          controls.start(e);
        }}
        className={cn("-m-1 grid size-9 shrink-0 cursor-grab touch-none place-items-center rounded-lg active:cursor-grabbing", light ? "text-ink/40" : "text-muted-foreground/60")}
      >
        <GripVerticalIcon className="size-4" />
      </button>
      <button
        type="button"
        className="flex min-w-0 flex-1 items-center gap-3 pl-1 text-left"
        onPointerDown={() => {
          justDragged.current = false;
        }}
        onClick={() => usePlayer.getState().jumpTo(position)}
        aria-label={`Play ${s.title}`}
      >
        <Artwork
          image={s.image}
          size="small"
          rounded="rounded-lg"
          className="size-10"
        />
        <div className="min-w-0">
          <p className="truncate text-sm font-medium">{s.title}</p>
          <p
            className={cn(
              "truncate text-xs",
              light ? "text-ink/55" : "text-muted-foreground",
            )}
          >
            {artistNames(s)}
          </p>
        </div>
      </button>
      <span className={cn("text-xs tabular-nums [@media(hover:hover)]:group-hover:hidden [@media(hover:none)]:hidden", light ? "text-ink/55" : "text-muted-foreground")}>
        {formatDuration(s.durationSec)}
      </span>
      <Button
        variant="ghost"
        size="icon-sm"
        data-no-press
        aria-label={`Remove ${s.title} from queue`}
        className={cn(
          "hidden [@media(hover:hover)]:group-hover:grid [@media(hover:none)]:grid",
          light && "text-ink/60 hover:bg-ink/10 hover:text-ink",
        )}
        onClick={() => usePlayer.getState().removeAt(position)}
      >
        <Trash2Icon />
      </Button>
    </Reorder.Item>
  );
}
