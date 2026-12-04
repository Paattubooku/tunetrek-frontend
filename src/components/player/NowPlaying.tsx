import { useBackToClose } from "@/hooks/use-back-to-close";
import { MoreHorizontalIcon, RadioIcon } from "lucide-react";
import {
  AnimatePresence,
  animate,
  motion,
  useDragControls,
  useMotionValue,
  useReducedMotion,
} from "motion/react";
import { type CSSProperties, useEffect } from "react";
import { Link } from "react-router";
import { LikeButton } from "@/components/media/LikeButton";
import { SongMenu } from "@/components/media/SongMenu";
import { Button } from "@/components/ui/button";
import { useArtColor } from "@/hooks/use-art-color";
import { artistNames, img } from "@/lib/api/types";
import { current, usePlayer } from "@/stores/player";
import {
  NextButton,
  PlayPause,
  PrevButton,
  QueueButton,
  RepeatButton,
  ShuffleButton,
  VolumeControl,
} from "./controls";
import { Dial } from "./Dial";

// Open/close motion is plain CSS (see .np-* in index.css): transitions run on the compositor, so they
// stay smooth even while React or the audio engine keeps the main thread busy. Only the drag gesture
// (which follows the finger) uses motion.
const delay = (sec: number) => ({ "--np-d": `${sec}s` }) as CSSProperties;

/** Full-screen player sheet: slides up over the app, drag down (or Esc) to close. */
export function NowPlaying() {
  const open = usePlayer((s) => s.nowPlayingOpen);
  const song = usePlayer(current);
  const setOpen = usePlayer((s) => s.setNowPlaying);
  const source = usePlayer((s) => s.source);
  const reduce = useReducedMotion();
  const dragY = useMotionValue(0);
  const sheetDrag = useDragControls();
  const [r, g, b] = useArtColor(song ? img(song.image, "medium") : undefined);
  useBackToClose(open, () => setOpen(false));

  useEffect(() => {
    document.body.style.overflow = open ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [open]);
  useEffect(() => {
    if (!song) setOpen(false);
  }, [song, setOpen]);
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) =>
      e.key === "Escape" && !e.defaultPrevented && setOpen(false);
    addEventListener("keydown", onKey);
    return () => removeEventListener("keydown", onKey);
  }, [open, setOpen]);

  if (!song) return null;

  // Always mounted and painted off-screen while a song exists, so opening never waits for a render or a
  // first paint. Inert + aria-hidden while closed.
  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Now playing"
      aria-hidden={!open}
      inert={!open}
      data-open={open || undefined}
      className="np-sheet dark fixed inset-0 z-[60]"
    >
      <motion.div
        style={{ y: dragY }}
        drag={reduce || !open ? false : "y"}
        dragControls={sheetDrag}
        dragListener={false}
        onPointerDown={(e) => {
          // Dragging the progress ring seeks; anywhere else pulls the sheet down.
          if (!(e.target as Element).closest("[data-ring]")) sheetDrag.start(e);
        }}
        dragDirectionLock
        dragMomentum={false}
        dragConstraints={{ top: 0 }}
        dragElastic={{ top: 0, bottom: 1 }}
        onDragEnd={(_, i) => {
          if (i.offset.y > 120 || i.velocity.y > 600) {
            setOpen(false); // the sheet slides away from where the finger left it
            setTimeout(() => dragY.jump(0), 450);
          } else {
            void animate(dragY, 0, {
              type: "spring",
              stiffness: 500,
              damping: 40,
            });
          }
        }}
        className="relative flex size-full flex-col overflow-hidden bg-background text-white"
      >
        {/* Background: a tiny blurred copy of the artwork + colour wash. Static, so it's rasterised once. */}
        <div className="absolute inset-0 -z-10 overflow-hidden" aria-hidden>
          <img
            key={song.id}
            src={img(song.image, "small")}
            alt=""
            className="absolute inset-0 size-full scale-125 object-cover opacity-50 blur-2xl saturate-150"
          />
          <div
            className="absolute inset-0 transition-[background] duration-700"
            style={{
              background: `radial-gradient(120% 80% at 50% 0%, rgb(${r} ${g} ${b} / 0.6), transparent 65%), linear-gradient(180deg, rgb(0 0 0 / 0.2), rgb(0 0 0 / 0.78))`,
            }}
          />
        </div>

        <div className="flex flex-col items-center gap-2 px-6 pt-[max(0.5rem,env(safe-area-inset-top))]">
          {/* Grab handle doubles as the close button: tap it, or drag the sheet down. */}
          <button
            type="button"
            aria-label="Close now playing"
            onClick={() => setOpen(false)}
            className="group grid h-7 w-24 place-items-center rounded-full outline-none focus-visible:ring-2 focus-visible:ring-white/40"
          >
            <span className="h-[5px] w-10 rounded-full bg-white/45 transition group-hover:bg-white/70 group-active:scale-x-90" />
          </button>
          <div className="w-full min-w-0 text-center">
            <p className="text-[10px] font-semibold tracking-[0.2em] text-white/50 uppercase">
              {source?.kind === "radio"
                ? "Radio"
                : source
                  ? `Playing from ${source.kind}`
                  : "Now playing"}
            </p>
            <p className="mx-auto max-w-xs truncate text-sm font-semibold">
              {source?.title ?? song.album?.name}
            </p>
          </div>
        </div>

        <div className="mx-auto flex w-full max-w-6xl flex-1 flex-col items-center gap-6 px-6 pt-2 pb-[max(2rem,calc(env(safe-area-inset-bottom)+1rem))] lg:flex-row lg:justify-center lg:gap-16">
          <div className="flex w-full flex-1 items-center justify-center lg:flex-none lg:w-auto">
            <div className="np-pop w-full max-w-[min(76vw,44dvh,25rem)] lg:w-[min(30rem,60dvh)] lg:max-w-none">
              <Dial song={song} />
            </div>
          </div>

          <div className="flex w-full max-w-md flex-col gap-5">
            <div
              className="np-rise flex items-center gap-3"
              style={delay(0.05)}
            >
              <AnimatePresence mode="wait">
                <motion.div
                  key={song.id}
                  initial={{ opacity: 0, x: 16 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -16 }}
                  className="min-w-0 flex-1"
                >
                  <Link
                    to={`/song/${song.id}`}
                    onClick={() => setOpen(false)}
                    className="block truncate font-display text-xl font-bold hover:underline sm:text-2xl"
                  >
                    {song.title}
                  </Link>
                  <p className="truncate text-lg text-white/55 sm:text-xl">
                    {artistNames(song)}
                  </p>
                </motion.div>
              </AnimatePresence>
              <LikeButton item={song} tone="light" size="size-6" />
              <SongMenu
                song={song}
                trigger={
                  <Button
                    variant="ghost"
                    size="icon"
                    aria-label="More options"
                    className="text-white hover:bg-white/10 hover:text-white"
                  >
                    <MoreHorizontalIcon className="size-6" />
                  </Button>
                }
              />
            </div>
            <div
              className="np-rise mt-3 flex items-center justify-between px-1"
              style={delay(0.1)}
            >
              <RepeatButton className="text-white/70" />
              <PrevButton className="text-white [&_svg]:size-9" />
              <PlayPause size="xl" className="bg-white text-black" />
              <NextButton className="text-white [&_svg]:size-9" />
              <ShuffleButton className="text-white/70" />
            </div>
            <div
              className="np-rise grid grid-cols-[1fr_auto_1fr] items-center"
              style={delay(0.14)}
            >
              <VolumeControl className="text-white/70 max-sm:hidden" />
              <QueueButton pill className="col-start-2" />
              {source?.kind === "radio" && (
                <RadioIcon
                  className="col-start-3 size-4 justify-self-end text-white/60"
                  aria-label="Radio"
                />
              )}
            </div>
          </div>
        </div>
      </motion.div>
    </div>
  );
}
