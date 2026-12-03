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
import { NextButton, PlayPause, PrevButton, QueueButton, RepeatButton, SeekBar, ShuffleButton, VolumeControl } from "./controls";

/** Full-screen player. The artwork morphs in from the mini player (shared layoutId); drag down to close. */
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

  return (
    <AnimatePresence>
      {open && song && (
        <motion.div
          key="np"
          role="dialog"
          aria-modal="true"
          aria-label="Now playing"
          initial={{ opacity: 0, y: reduce ? 0 : 40 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: reduce ? 0 : 60 }}
          transition={{ type: "spring", stiffness: 300, damping: 34 }}
          drag={reduce ? false : "y"}
          dragConstraints={{ top: 0, bottom: 0 }}
          dragElastic={{ top: 0, bottom: 0.6 }}
          onDragEnd={(_, i) => (i.offset.y > 120 || i.velocity.y > 600) && setOpen(false)}
          className="fixed inset-0 z-[60] flex flex-col overflow-hidden bg-background text-white"
        >
          {/* Living background: blurred artwork + colour wash */}
          <div className="absolute inset-0 -z-10">
            <motion.img
              key={song.id}
              src={img(song.image, "medium")}
              alt=""
              aria-hidden
              initial={{ opacity: 0 }}
              animate={{ opacity: 0.55, scale: playing && !reduce ? [1.25, 1.4, 1.25] : 1.25 }}
              transition={{ opacity: { duration: 0.8 }, scale: { duration: 24, repeat: Number.POSITIVE_INFINITY, ease: "easeInOut" } }}
              className="size-full object-cover blur-3xl saturate-150"
            />
            <div className="absolute inset-0" style={{ background: `radial-gradient(120% 80% at 50% 0%, rgb(${r} ${g} ${b} / 0.55), transparent 60%), linear-gradient(180deg, rgb(0 0 0 / 0.25), rgb(0 0 0 / 0.75))` }} />
          </div>

          <div className="flex items-center justify-between px-4 pt-[max(1rem,env(safe-area-inset-top))] sm:px-8">
            <Button variant="glass" size="icon" aria-label="Close now playing" onClick={() => setOpen(false)}>
              <ChevronDownIcon className="size-5" />
            </Button>
            <div className="min-w-0 px-4 text-center">
              <p className="text-[11px] font-semibold tracking-widest text-white/60 uppercase">{source?.kind === "radio" ? "Radio" : source ? `Playing from ${source.kind}` : "Now playing"}</p>
              <p className="truncate text-sm font-semibold">{source?.title ?? song.album?.name}</p>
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
            <motion.div layoutId="np-art" className="aspect-square w-full max-w-[min(80vw,40dvh,26rem)] lg:max-w-[min(30rem,60dvh)]" transition={{ type: "spring", stiffness: 260, damping: 30 }}>
              <motion.div animate={{ scale: playing ? 1 : 0.9 }} transition={{ type: "spring", stiffness: 200, damping: 20 }} className="size-full">
                <Artwork image={song.image} eager rounded="rounded-3xl" className="size-full shadow-[0_30px_80px_-20px_rgb(0_0_0/0.7)]" />
              </motion.div>
            </motion.div>

            <div className="flex w-full max-w-md flex-col gap-5">
              <div className="flex items-end justify-between gap-3">
                <AnimatePresence mode="wait">
                  <motion.div key={song.id} initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }} className="min-w-0">
                    <Link to={`/song/${song.id}`} onClick={() => setOpen(false)} className="block truncate font-display text-2xl font-bold hover:underline sm:text-3xl">
                      {song.title}
                    </Link>
                    <p className="truncate text-white/70">{artistNames(song)}</p>
                  </motion.div>
                </AnimatePresence>
                <LikeButton item={song} size="size-6" className="text-white/70" />
              </div>
              <SeekBar className="text-white/60 [&_[data-slot=slider]_span]:bg-white/20" />
              <div className="flex items-center justify-between">
                <ShuffleButton className="text-white/70" />
                <PrevButton className="text-white [&_svg]:size-7" />
                <PlayPause size="lg" className="bg-white text-black" />
                <NextButton className="text-white [&_svg]:size-7" />
                <RepeatButton className="text-white/70" />
              </div>
              <div className="flex items-center justify-between">
                <VolumeControl className="text-white/70 max-sm:hidden" />
                <div className="ml-auto flex items-center gap-1">
                  {source?.kind === "radio" && <RadioIcon className="size-4 text-white/60" aria-label="Radio" />}
                  <QueueButton className="text-white/70" />
                </div>
              </div>
              {upNext && (
                <button
                  type="button"
                  onClick={() => usePlayer.getState().next()}
                  className="flex items-center gap-3 rounded-2xl bg-white/10 p-2.5 text-left backdrop-blur-md transition hover:bg-white/15"
                >
                  <Artwork image={upNext.image} size="small" rounded="rounded-lg" className="size-10" />
                  <div className="min-w-0">
                    <p className="text-[11px] font-semibold tracking-wider text-white/60 uppercase">Up next</p>
                    <p className="truncate text-sm font-medium">
                      {upNext.title} <span className="text-white/60">· {artistNames(upNext, 1)}</span>
                    </p>
                  </div>
                </button>
              )}
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
