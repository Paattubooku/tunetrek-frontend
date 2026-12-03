import { GripVerticalIcon, Trash2Icon, XIcon } from "lucide-react";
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
import { formatDuration } from "@/lib/utils";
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
            className="fixed inset-y-0 right-0 z-[70] flex w-full max-w-md flex-col border-l bg-popover/95 text-popover-foreground shadow-2xl backdrop-blur-2xl"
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
                  <div className="flex items-center gap-3 rounded-xl bg-primary/10 p-2">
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
              {!upcoming.length && (
                <p className="px-2 py-8 text-center text-sm text-muted-foreground">
                  Nothing queued. Add songs with “Play next” or “Add to queue”.
                </p>
              )}
              <Reorder.Group
                axis="y"
                values={upcoming}
                onReorder={reorder}
                className="flex flex-col"
              >
                {upcoming.map((s, i) => (
                  <QueueRow key={s.id} song={s} position={index + 1 + i} />
                ))}
              </Reorder.Group>
            </div>
          </motion.aside>
        </>
      )}
    </AnimatePresence>
  );
}

/** One draggable queue row. Only the grip starts a drag, so touch scrolling the list still works. */
function QueueRow({ song: s, position }: { song: Song; position: number }) {
  const controls = useDragControls();
  return (
    <Reorder.Item
      value={s}
      dragListener={false}
      dragControls={controls}
      className="group flex items-center gap-1 rounded-xl bg-popover p-2 hover:bg-foreground/5"
      whileDrag={{ scale: 1.02, boxShadow: "0 12px 30px rgb(0 0 0 / 0.35)" }}
    >
      <button
        type="button"
        aria-label={`Reorder ${s.title}`}
        onPointerDown={(e) => controls.start(e)}
        className="-m-1 grid size-9 shrink-0 cursor-grab touch-none place-items-center rounded-lg text-muted-foreground/60 active:cursor-grabbing"
      >
        <GripVerticalIcon className="size-4" />
      </button>
      <button
        type="button"
        className="flex min-w-0 flex-1 items-center gap-3 pl-1 text-left"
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
          <p className="truncate text-xs text-muted-foreground">
            {artistNames(s)}
          </p>
        </div>
      </button>
      <span className="text-xs tabular-nums text-muted-foreground [@media(hover:hover)]:group-hover:hidden [@media(hover:none)]:hidden">
        {formatDuration(s.durationSec)}
      </span>
      <Button
        variant="ghost"
        size="icon-sm"
        aria-label={`Remove ${s.title} from queue`}
        className="hidden [@media(hover:hover)]:group-hover:grid [@media(hover:none)]:grid"
        onClick={() => usePlayer.getState().removeAt(position)}
      >
        <Trash2Icon />
      </Button>
    </Reorder.Item>
  );
}
