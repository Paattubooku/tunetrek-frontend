import { ChevronDownIcon, MoreHorizontalIcon, RadioIcon } from "lucide-react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { useEffect } from "react";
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

// Open choreography (transform/opacity only, so it stays cheap on phones): the sheet slides up,
// the artwork pops in with a little overshoot, then the rows rise in one after another.
// Closing just slides the sheet away; children snap back to their start state while hidden.
const pop = {
  closed: {
    scale: 0.62,
    y: 48,
    opacity: 0,
    transition: { duration: 0, delay: 0.35 },
  }, // reset once the sheet is off-screen
  open: {
    scale: 1,
    y: 0,
    opacity: 1,
    transition: {
      type: "spring",
      stiffness: 320,
      damping: 17,
      mass: 0.9,
      delay: 0.12,
    },
  },
} as const;
const stagger = {
  closed: { transition: { staggerChildren: 0 } },
  open: { transition: { delayChildren: 0.2, staggerChildren: 0.045 } },
} as const;
const rise = {
  closed: { y: 22, opacity: 0, transition: { duration: 0, delay: 0.35 } }, // reset once the sheet is off-screen
  open: {
    y: 0,
    opacity: 1,
    transition: { type: "spring", stiffness: 380, damping: 30 },
  },
} as const;

/** Full-screen player sheet: slides up over the app, drag down (or Esc) to close. */
export function NowPlaying() {
  const open = usePlayer((s) => s.nowPlayingOpen);
  const song = usePlayer(current);
  const setOpen = usePlayer((s) => s.setNowPlaying);
  const playing = usePlayer((s) => s.isPlaying);
  const source = usePlayer((s) => s.source);
  const upNext = usePlayer((s) => s.queue[s.index + 1]);
  const reduce = useReducedMotion();
  const [r, g, b] = useArtColor(song ? img(song.image, "medium") : undefined);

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

  // Stays mounted while a song exists and slides with transforms only, so opening never pays for a
  // fresh render or a full-screen opacity fade. When closed it's visibility:hidden (not painted) and inert.
  const ease = [0.32, 0.72, 0, 1] as const; // iOS sheet curve
  return (
    <motion.div
      role="dialog"
      aria-modal="true"
      aria-label="Now playing"
      aria-hidden={!open}
      inert={!open}
      initial={false}
      animate={open ? "open" : "closed"}
      variants={
        reduce
          ? {
              open: { opacity: 1, visibility: "visible" },
              closed: { opacity: 0, transitionEnd: { visibility: "hidden" } },
            }
          : {
              open: { y: 0, visibility: "visible" },
              closed: { y: "100%", transitionEnd: { visibility: "hidden" } },
            }
      }
      style={{ visibility: "hidden" }}
      transition={{ duration: reduce ? 0.15 : open ? 0.42 : 0.32, ease }}
      drag={reduce || !open ? false : "y"}
      dragDirectionLock
      dragConstraints={{ top: 0, bottom: 0 }}
      dragElastic={{ top: 0, bottom: 0.7 }}
      onDragEnd={(_, i) =>
        (i.offset.y > 120 || i.velocity.y > 600) && setOpen(false)
      }
      className="fixed inset-0 z-[60] flex flex-col overflow-hidden bg-background text-white will-change-transform"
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
          <motion.div
            variants={reduce ? undefined : pop}
            className="size-full will-change-transform"
          >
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
          </motion.div>
        </div>

        <motion.div
          variants={reduce ? undefined : stagger}
          className="flex w-full max-w-md flex-col gap-5"
        >
          <motion.div
            variants={reduce ? undefined : rise}
            className="flex items-end justify-between gap-3"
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
          </motion.div>
          <motion.div variants={reduce ? undefined : rise}>
            <SeekBar className="text-white/60 [&_[data-slot=slider]_span]:bg-white/20" />
          </motion.div>
          <motion.div
            variants={reduce ? undefined : rise}
            className="flex items-center justify-between"
          >
            <ShuffleButton className="text-white/70" />
            <PrevButton className="text-white [&_svg]:size-7" />
            <PlayPause size="lg" className="bg-white text-black" />
            <NextButton className="text-white [&_svg]:size-7" />
            <RepeatButton className="text-white/70" />
          </motion.div>
          <motion.div
            variants={reduce ? undefined : rise}
            className="flex items-center justify-between"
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
          </motion.div>
          {upNext && (
            <motion.button
              variants={reduce ? undefined : rise}
              type="button"
              onClick={() => usePlayer.getState().next()}
              className="flex items-center gap-3 rounded-2xl bg-white/10 p-2.5 text-left transition hover:bg-white/15"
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
            </motion.button>
          )}
        </motion.div>
      </div>
    </motion.div>
  );
}
