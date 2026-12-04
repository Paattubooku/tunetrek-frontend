import { useBackToClose } from "@/hooks/use-back-to-close";
import { ChevronDownIcon, MoreHorizontalIcon, RadioIcon } from "lucide-react";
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
import { Artwork } from "@/components/media/Artwork";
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
  const upNext = usePlayer((s) => s.queue[s.index + 1]);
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
      className="np-sheet fixed inset-0 z-[60]"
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

        <div className="flex items-center justify-between px-4 pt-[max(1rem,env(safe-area-inset-top))] sm:px-8">
          <Button
            variant="glass"
            size="icon"
            aria-label="Close now playing"
            onClick={() => setOpen(false)}
          >
            <ChevronDownIcon className="size-5" />
          </Button>
          <div className="min-w-0 px-4 text-center">
            <p className="text-sm font-semibold">Now Playing</p>
            <p className="truncate text-[11px] text-white/55">
              {source?.kind === "radio"
                ? "Radio"
                : (source?.title ?? song.album?.name)}
            </p>
          </div>
          <LikeButton
            item={song}
            size="size-5"
            className="size-10 rounded-full bg-white/10 backdrop-blur-md hover:bg-white/15"
          />
        </div>

        <div className="mx-auto flex w-full max-w-6xl flex-1 flex-col items-center justify-center gap-5 px-6 pb-[max(1.5rem,env(safe-area-inset-bottom))] sm:gap-7 lg:flex-row lg:gap-16">
          <div className="w-full max-w-[min(78vw,42dvh,26rem)] lg:max-w-[min(30rem,60dvh)]">
            <div className="np-pop">
              <Dial song={song} />
            </div>
          </div>

          <div className="flex w-full max-w-md flex-col gap-5">
            <div className="np-rise text-center" style={delay(0.05)}>
              <AnimatePresence mode="wait">
                <motion.div
                  key={song.id}
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -8 }}
                  className="min-w-0"
                >
                  <Link
                    to={`/song/${song.id}`}
                    onClick={() => setOpen(false)}
                    className="block truncate font-display text-2xl font-bold tracking-wide uppercase hover:underline sm:text-3xl"
                  >
                    {song.title}
                  </Link>
                  <p className="mt-1 truncate text-sm text-white/60">
                    {artistNames(song)}
                  </p>
                </motion.div>
              </AnimatePresence>
            </div>
            <div
              className="np-rise flex items-center justify-between px-1"
              style={delay(0.1)}
            >
              <RepeatButton className="text-white/70" />
              <PrevButton className="text-white [&_svg]:size-7" />
              <PlayPause size="lg" className="bg-white text-black" />
              <NextButton className="text-white [&_svg]:size-7" />
              <ShuffleButton className="text-white/70" />
            </div>
            <div
              className="np-rise flex items-center justify-between"
              style={delay(0.14)}
            >
              <VolumeControl className="text-white/70 max-sm:hidden" />
              <div className="ml-auto flex items-center gap-1">
                {source?.kind === "radio" && (
                  <RadioIcon
                    className="size-4 text-white/60"
                    aria-label="Radio"
                  />
                )}
                <QueueButton className="text-white/70" />
                <SongMenu
                  song={song}
                  trigger={
                    <Button
                      variant="ghost"
                      size="icon"
                      aria-label="More options"
                      className="text-white/70 hover:bg-white/10 hover:text-white"
                    >
                      <MoreHorizontalIcon className="size-5" />
                    </Button>
                  }
                />
              </div>
            </div>
            {upNext && (
              <button
                style={delay(0.18)}
                type="button"
                onClick={() => usePlayer.getState().next()}
                className="np-rise flex items-center gap-3 rounded-2xl bg-white/10 p-2.5 text-left transition hover:bg-white/15"
              >
                <Artwork
                  image={upNext.image}
                  size="small"
                  rounded="rounded-lg"
                  className="size-10"
                />
                <div className="min-w-0">
                  <p className="text-[11px] font-semibold tracking-wider text-white/60 uppercase">
                    Up next
                  </p>
                  <p className="truncate text-sm font-medium">
                    {upNext.title}{" "}
                    <span className="text-white/60">
                      · {artistNames(upNext, 1)}
                    </span>
                  </p>
                </div>
              </button>
            )}
          </div>
        </div>
      </motion.div>
    </div>
  );
}
