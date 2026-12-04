import { useBackToClose } from "@/hooks/use-back-to-close";
import {
  InfinityIcon,
  MoreHorizontalIcon,
  RadioIcon,
  Repeat1Icon,
  RepeatIcon,
  ShuffleIcon,
} from "lucide-react";
import {
  AnimatePresence,
  animate,
  motion,
  useDragControls,
  useMotionValue,
  useReducedMotion,
} from "motion/react";
import {
  type CSSProperties,
  type ReactNode,
  useEffect,
  useRef,
  useState,
} from "react";
import { Link } from "react-router";
import { LikeButton } from "@/components/media/LikeButton";
import { SongMenu } from "@/components/media/SongMenu";
import { Button } from "@/components/ui/button";
import { useArtColor } from "@/hooks/use-art-color";
import { artistNames, img } from "@/lib/api/types";
import { cn } from "@/lib/utils";
import { current, usePlayer } from "@/stores/player";
import { usePrefs } from "@/stores/prefs";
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
import { Dial } from "./Dial";
import { QueueList } from "./QueuePanel";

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
  const shuffle = usePlayer((s) => s.shuffle);
  const repeat = usePlayer((s) => s.repeat);
  const autoplay = usePrefs((p) => p.autoplay);
  const setAutoplay = usePrefs((p) => p.setAutoplay);
  // The queue opens inside the sheet: the cover shrinks into the header and the list takes its place.
  const [showQueue, setShowQueue] = useState(false);
  // Once the queue has been closed, the title row fades back in instead of just appearing.
  const [queueClosed, setQueueClosed] = useState(false);
  const [headerHidden, setHeaderHidden] = useState(false);
  const headerLock = useRef(0);
  const touchY = useRef(0);
  const closeQueue = () => {
    setHeaderHidden(false);
    setShowQueue(false);
    setQueueClosed(true);
  };
  const radio = source?.kind === "radio";
  const toggleQueue = () => (showQueue ? closeQueue() : setShowQueue(true));
  // Reopening the sheet starts from the cover again.
  const [wasOpen, setWasOpen] = useState(open);
  if (open !== wasOpen) {
    setWasOpen(open);
    if (!open) {
      setHeaderHidden(false);
      setShowQueue(false);
      setQueueClosed(false);
    }
  }
  const dragY = useMotionValue(0);
  const sheetDrag = useDragControls();
  const [r, g, b] = useArtColor(song ? img(song.image, "medium") : undefined);
  useBackToClose(open, () => setOpen(false));
  // Back closes the queue first, then the player.
  useBackToClose(open && showQueue, closeQueue);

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
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape" || e.defaultPrevented) return;
      if (showQueue) {
        setHeaderHidden(false);
        setShowQueue(false);
        setQueueClosed(true);
      } else setOpen(false);
    };
    addEventListener("keydown", onKey);
    return () => removeEventListener("keydown", onKey);
  }, [open, setOpen, showQueue]);

  if (!song) return null;

  const menu = (icon: string) => (
    <SongMenu
      song={song}
      trigger={
        <Button
          variant="ghost"
          size="icon"
          aria-label="More options"
          className="text-ink hover:bg-ink/10 hover:text-ink"
        >
          <MoreHorizontalIcon className={icon} />
        </Button>
      }
    />
  );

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
      style={{ "--np-art": `${r} ${g} ${b}` } as CSSProperties}
    >
      <motion.div
        style={{ y: dragY }}
        drag={reduce || !open ? false : "y"}
        dragControls={sheetDrag}
        dragListener={false}
        onPointerDown={(e) => {
          // Dragging the progress ring seeks; anywhere else pulls the sheet down.
          if (!(e.target as Element).closest("[data-ring],[data-no-sheet-drag]"))
            sheetDrag.start(e);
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
        className="relative flex size-full flex-col overflow-hidden bg-background text-ink"
      >
        {/* Background: a tiny blurred copy of the artwork + colour wash. Static, so it's rasterised once. */}
        <div className="absolute inset-0 -z-10 overflow-hidden" aria-hidden>
          <img
            key={song.id}
            src={img(song.image, "small")}
            alt=""
            className="absolute inset-0 size-full scale-125 object-cover opacity-(--np-blur) blur-2xl saturate-150"
          />
          <div
            className="absolute inset-0 transition-[background] duration-700"
            style={{
              background: `radial-gradient(120% 80% at 50% 0%, rgb(${r} ${g} ${b} / var(--np-wash)), transparent 65%), linear-gradient(180deg, rgb(var(--np-shade) / var(--np-shade-top)), rgb(var(--np-shade) / var(--np-shade-end)))`,
            }}
          />
        </div>

        <div className="flex flex-col items-center gap-2 px-6 pt-[max(0.5rem,env(safe-area-inset-top))]">
          {/* Grab handle doubles as the close button: tap it, or drag the sheet down. */}
          <button
            type="button"
            aria-label="Close now playing"
            onClick={() => setOpen(false)}
            className="group grid h-7 w-24 place-items-center rounded-full outline-none focus-visible:ring-2 focus-visible:ring-ink/40"
          >
            <span className="h-[5px] w-10 rounded-full bg-ink/45 transition group-hover:bg-ink/70 group-active:scale-x-90" />
          </button>
          {!showQueue && (
            <div className="w-full min-w-0 text-center">
              <p className="text-[10px] font-semibold tracking-[0.32em] text-ink/55 uppercase">
                {source?.kind === "radio"
                  ? "Radio"
                  : source
                    ? `Playing from ${source.kind}`
                    : "Now playing"}
              </p>
              <p className="mx-auto mt-0.5 max-w-xs truncate font-serif text-lg font-semibold italic">
                {source?.title ?? song.album?.name}
              </p>
            </div>
          )}
        </div>

        <div
          className={cn(
            "mx-auto flex min-h-0 w-full flex-1 flex-col items-center gap-6 px-6 pb-[max(2rem,calc(env(safe-area-inset-bottom)+1rem))]",
            showQueue
              ? "max-w-md gap-5 pt-2"
              : // pt matches the gap below, so the dial sits midway between the header and the title.
                "max-w-6xl pt-6 lg:flex-row lg:justify-center lg:gap-16",
          )}
        >
          {showQueue ? (
            <div className="flex min-h-0 w-full flex-1 flex-col gap-4 pt-2">
              {/* Scrolling the list tucks this row away for more room; back at the top it returns. */}
              <motion.div
                initial={false}
                animate={
                  headerHidden
                    ? { height: 0, opacity: 0, marginBottom: -16 }
                    : { height: "auto", opacity: 1, marginBottom: 0 }
                }
                transition={{ type: "spring", stiffness: 380, damping: 38 }}
                // Clip only while tucked away: the cover must be free to fly in from the dial.
                className={cn("shrink-0", headerHidden && "overflow-hidden")}
              >
                <div className="flex items-center gap-3 rounded-[1.4rem] border border-ink/15 bg-ink/[0.08] p-2 pr-3 shadow-[0_12px_36px_-14px_rgb(var(--np-art)/0.8)] backdrop-blur-md">
                  <motion.div
                    layoutId="np-art"
                    transition={{ type: "spring", stiffness: 320, damping: 34 }}
                    // borderRadius in style so motion keeps the corners round while it scales.
                    style={{ borderRadius: 14 }}
                    className="size-16 shrink-0 overflow-hidden bg-ink/10 shadow-lg shadow-black/20 dark:shadow-black/40"
                  >
                    <img
                      // Same size the dial already loaded, so the morph never shows a blank box.
                      src={img(song.image, "large")}
                      alt=""
                      className="size-full object-cover"
                      draggable={false}
                    />
                  </motion.div>
                  <motion.div
                    initial={{ opacity: 0, x: -10 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: 0.12, duration: 0.3 }}
                    className="flex min-w-0 flex-1 items-center gap-1"
                  >
                    <div className="min-w-0 flex-1">
                      <p className="truncate font-display font-bold">{song.title}</p>
                      <p className="truncate text-sm text-ink/55">
                        {artistNames(song)}
                      </p>
                    </div>
                    <LikeButton item={song} tone="light" size="size-5" />
                    <div className="-mr-2">{menu("size-5")}</div>
                  </motion.div>
                </div>
              </motion.div>
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.16, duration: 0.3 }}
                className={cn("grid gap-2", radio ? "grid-cols-2" : "grid-cols-3")}
              >
                <QueuePill
                  label="Shuffle"
                  on={shuffle}
                  onClick={() => usePlayer.getState().toggleShuffle()}
                >
                  <ShuffleIcon className="size-[18px]" />
                </QueuePill>
                <QueuePill
                  label={`Repeat: ${repeat}`}
                  on={repeat !== "off"}
                  onClick={() => usePlayer.getState().cycleRepeat()}
                >
                  {repeat === "one" ? (
                    <Repeat1Icon className="size-[18px]" />
                  ) : (
                    <RepeatIcon className="size-[18px]" />
                  )}
                </QueuePill>
                {/* A station always tops itself up, so the switch would do nothing there. */}
                {!radio && (
                  <QueuePill
                    label="Keep playing similar songs"
                    on={autoplay}
                    disabled={repeat !== "off"}
                    onClick={() => setAutoplay(!autoplay)}
                  >
                    <InfinityIcon className="size-5" />
                  </QueuePill>
                )}
              </motion.div>
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.2, duration: 0.3 }}
              >
                <p className="font-display font-bold">Continue Playing</p>
                <p className="truncate text-xs text-ink/55">
                  {repeat === "one"
                    ? "Repeating this song"
                    : repeat === "all"
                      ? "Repeating this queue"
                      : radio
                        ? "Radio keeps going with similar songs"
                        : autoplay
                          ? "Autoplaying similar music"
                          : source?.title
                            ? `From ${source.title}`
                            : "Up next"}
                </p>
              </motion.div>
              <motion.div
                data-no-sheet-drag
                onScroll={(e) => {
                  const el = e.currentTarget;
                  if (!headerHidden) {
                    if (el.scrollTop > 12) {
                      setHeaderHidden(true);
                      // The list grows as the row tucks away, which can clamp scrollTop back to 0:
                      // don't read that as "back at the top" while the row animates.
                      headerLock.current = performance.now() + 450;
                    }
                  } else if (el.scrollTop <= 0 && performance.now() > headerLock.current)
                    setHeaderHidden(false);
                }}
                // At the top a short list can't scroll any further, so a pull down or wheel up brings
                // the row back too.
                onWheel={(e) => {
                  if (headerHidden && e.deltaY < 0 && e.currentTarget.scrollTop <= 0)
                    setHeaderHidden(false);
                }}
                onTouchStart={(e) => {
                  touchY.current = e.touches[0]?.clientY ?? 0;
                }}
                onTouchMove={(e) => {
                  const y = e.touches[0]?.clientY ?? 0;
                  if (
                    headerHidden &&
                    e.currentTarget.scrollTop <= 0 &&
                    y - touchY.current > 24 &&
                    performance.now() > headerLock.current
                  )
                    setHeaderHidden(false);
                }}
                initial={{ opacity: 0, y: 24 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.22, type: "spring", stiffness: 260, damping: 30 }}
                className="-mx-4 min-h-0 flex-1 overflow-y-auto overscroll-contain [mask-image:linear-gradient(to_bottom,transparent,black_14px,black_calc(100%-28px),transparent)] py-2"
              >
                <QueueList tone="light" />
              </motion.div>
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ delay: 0.18 }}
              >
                <SeekBar tone="light" size="sm" bars={48} />
              </motion.div>
            </div>
          ) : (
            <div className="flex w-full flex-1 items-center justify-center lg:w-auto lg:flex-none">
              <div className="np-pop w-full max-w-[min(76vw,44dvh,25rem)] lg:w-[min(30rem,60dvh)] lg:max-w-none">
                <Dial song={song} layoutId="np-art" />
              </div>
            </div>
          )}

          <div className="flex w-full max-w-md flex-col gap-5">
            {!showQueue && (
              <motion.div
                initial={queueClosed ? { opacity: 0, y: 8 } : false}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.1, duration: 0.3 }}
              >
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
                        className="block truncate font-serif text-[1.65rem] leading-tight font-bold hover:underline sm:text-3xl"
                      >
                        {song.title}
                      </Link>
                      <p className="mt-1 truncate text-xs font-semibold tracking-[0.28em] text-ink/60 uppercase sm:text-sm">
                        {artistNames(song)}
                      </p>
                    </motion.div>
                  </AnimatePresence>
                  <LikeButton item={song} tone="light" size="size-6" />
                  <div className="-mr-2">{menu("size-6")}</div>
                </div>
              </motion.div>
            )}
            <div
              className={cn(
                "np-rise grid items-center justify-items-center",
                // Edge toggles sit flush with the title's edges; prev/next centre in the space either side of play.
                showQueue
                  ? "grid-cols-[1fr_auto_1fr]"
                  : "-mx-2 mt-3 grid-cols-[auto_1fr_auto_1fr_auto]",
              )}
              style={delay(0.1)}
            >
              {/* In the queue the pills above already hold shuffle and repeat. */}
              {!showQueue && <RepeatButton className="text-ink/70" />}
              <PrevButton className="text-ink [&_svg]:size-9" />
              <PlayPause
                size="xl"
                className="bg-ink text-background shadow-[0_0_44px_-6px_rgb(var(--np-art)/0.75)] dark:bg-[#f6ead8] dark:text-[#1b1022]"
              />
              <NextButton className="text-ink [&_svg]:size-9" />
              {!showQueue && <ShuffleButton className="text-ink/70" />}
            </div>
            <div
              className={cn(
                "np-rise grid grid-cols-[1fr_auto_1fr] items-center",
                !showQueue && "mt-2",
              )}
              style={delay(0.14)}
            >
              <VolumeControl className="text-ink/70 max-sm:hidden" />
              <QueueButton
                pill
                active={showQueue}
                onToggle={toggleQueue}
                className="col-start-2"
              />
              {source?.kind === "radio" && (
                <RadioIcon
                  className="col-start-3 size-4 justify-self-end text-ink/60"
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

/** Shuffle / repeat / keep-playing toggles above the inline queue. */
function QueuePill({
  label,
  on,
  disabled = false,
  onClick,
  children,
}: {
  label: string;
  on: boolean;
  /** Shown dimmed when another setting (repeat) overrides it. */
  disabled?: boolean;
  onClick: () => void;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      aria-pressed={on}
      disabled={disabled}
      onClick={onClick}
      className={cn(
        "grid h-9 place-items-center rounded-full transition active:scale-95 disabled:pointer-events-none disabled:opacity-35",
        on
          ? "bg-brand text-white shadow-glow hover:brightness-110"
          : "border border-ink/15 bg-ink/[0.07] text-ink/80 backdrop-blur-md hover:bg-ink/15",
      )}
    >
      {children}
    </button>
  );
}
