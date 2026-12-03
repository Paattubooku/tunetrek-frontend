import { useBackToClose } from "@/hooks/use-back-to-close";
import { ChevronDownIcon, MoreHorizontalIcon, RadioIcon } from "lucide-react";
import {
  AnimatePresence,
  animate,
  motion,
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
  SeekBar,
  ShuffleButton,
  VolumeControl,
} from "./controls";

// Open/close motion is plain CSS (see .np-* in index.css): transitions run on the compositor, so they
// stay smooth even while React or the audio engine keeps the main thread busy. Only the drag gesture
// (which follows the finger) uses motion.
const delay = (sec: number) => ({ "--np-d": `${sec}s` }) as CSSProperties;

/** Full-screen player sheet: slides up over the app, drag down (or Esc) to close. */
export function NowPlaying() {
  const open = usePlayer((s) => s.nowPlayingOpen);
  const song = usePlayer(current);
  const setOpen = usePlayer((s) => s.setNowPlaying);
  const playing = usePlayer((s) => s.isPlaying);
  const source = usePlayer((s) => s.source);
  const upNext = usePlayer((s) => s.queue[s.index + 1]);
  const reduce = useReducedMotion();
  const dragY = useMotionValue(0);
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
            <p className="text-[11px] font-semibold tracking-widest text-white/60 uppercase">
              {source?.kind === "radio"
                ? "Radio"
                : source
                  ? `Playing from ${source.kind}`
                  : "Now playing"}
            </p>
            <p className="truncate text-sm font-semibold">
              {source?.title ?? song.album?.name}
            </p>
          </div>
          <SongMenu
            song={song}
            trigger={
              <Button variant="glass" size="icon" aria-label="More options">
                <MoreHorizontalIcon className="size-5" />
              </Button>
            }
          />
        </div>

        <div className="mx-auto flex w-full max-w-6xl flex-1 flex-col items-center justify-center gap-6 px-6 pb-[max(1.5rem,env(safe-area-inset-bottom))] sm:gap-8 lg:flex-row lg:gap-16">
          <div className="aspect-square w-full max-w-[min(80vw,40dvh,26rem)] lg:max-w-[min(30rem,60dvh)]">
            <div className="np-pop size-full">
              <motion.div
                initial={false}
                animate={{ scale: playing ? 1 : 0.9 }}
                transition={{ type: "spring", stiffness: 260, damping: 22 }}
                className="size-full"
              >
                <Artwork
                  image={song.image}
                  eager
                  rounded="rounded-3xl"
                  className="size-full shadow-[0_30px_80px_-20px_rgb(0_0_0/0.7)]"
                />
              </motion.div>
            </div>
          </div>

          <div className="flex w-full max-w-md flex-col gap-5">
            <div
              className="np-rise flex items-end justify-between gap-3"
              style={delay(0.05)}
            >
              <AnimatePresence mode="wait">
                <motion.div
                  key={song.id}
                  initial={{ opacity: 0, x: 20 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -20 }}
                  className="min-w-0"
                >
                  <Link
                    to={`/song/${song.id}`}
                    onClick={() => setOpen(false)}
                    className="block truncate font-display text-2xl font-bold hover:underline sm:text-3xl"
                  >
                    {song.title}
                  </Link>
                  <p className="truncate text-white/70">{artistNames(song)}</p>
                </motion.div>
              </AnimatePresence>
              <LikeButton item={song} size="size-6" className="text-white/70" />
            </div>
            <div className="np-rise" style={delay(0.085)}>
              <SeekBar tone="light" bars={56} />
            </div>
            <div
              className="np-rise flex items-center justify-between"
              style={delay(0.12)}
            >
              <ShuffleButton className="text-white/70" />
              <PrevButton className="text-white [&_svg]:size-7" />
              <PlayPause size="lg" className="bg-white text-black" />
              <NextButton className="text-white [&_svg]:size-7" />
              <RepeatButton className="text-white/70" />
            </div>
            <div
              className="np-rise flex items-center justify-between"
              style={delay(0.155)}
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
              </div>
            </div>
            {upNext && (
              <button
                style={delay(0.19)}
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
