import { motion } from "motion/react";
import {
  type KeyboardEvent,
  type PointerEvent,
  useId,
  useMemo,
  useRef,
  useState,
} from "react";
import { img, type Song } from "@/lib/api/types";
import { fractionAt, wavePath, wavePoint } from "@/lib/ring";
import { cn, formatDuration } from "@/lib/utils";
import { usePlayer } from "@/stores/player";

const SIZE = 200;
const ART = { c: SIZE / 2, r: 80, amp: 3.2, lobes: 10 };
const RING = { c: SIZE / 2, r: 91, amp: 3.2, lobes: 10 };

/**
 * Now Playing centrepiece: the cover cut into a scalloped disc, with the progress line running round its
 * edge. Drag the ring (or the dot) to seek; the slider role keeps it usable from the keyboard.
 */
export function Dial({
  song,
  className,
  layoutId,
}: {
  song: Song;
  className?: string;
  /** Shared with <WavyArt> so the cover can morph between the dial and the queue header. */
  layoutId?: string;
}) {
  const position = usePlayer((s) => s.position);
  const duration = usePlayer((s) => s.duration || song.durationSec || 0);
  const playing = usePlayer((s) => s.isPlaying);
  const seekTo = usePlayer((s) => s.seekTo);
  const [drag, setDrag] = useState<number | null>(null);
  const svg = useRef<SVGSVGElement>(null);
  const clip = useId();

  const shown = drag ?? Math.min(position, duration || position);
  const f = duration ? Math.min(1, shown / duration) : 0;
  const track = useMemo(() => wavePath(RING), []);
  const outline = useMemo(() => wavePath(ART), []);
  const done = wavePath(RING, f);
  const [dx, dy] = wavePoint(RING, f);

  const at = (e: PointerEvent) => {
    const box = svg.current?.getBoundingClientRect();
    if (!box) return null;
    const x = e.clientX - box.left - box.width / 2;
    const y = e.clientY - box.top - box.height / 2;
    return { f: fractionAt(x, y), d: Math.hypot(x, y) / (box.width / 2) };
  };
  const onDown = (e: PointerEvent<SVGSVGElement>) => {
    const p = at(e);
    // Only the ring seeks; a press on the cover is left to the sheet's drag-to-close.
    if (!p || !duration || p.d < 0.72) return;
    e.stopPropagation();
    e.currentTarget.setPointerCapture(e.pointerId);
    setDrag(p.f * duration);
  };
  const onMove = (e: PointerEvent<SVGSVGElement>) => {
    if (drag === null) return;
    const p = at(e);
    if (p) setDrag(p.f * duration);
  };
  const onUp = () => {
    if (drag === null) return;
    seekTo(drag);
    setDrag(null);
  };
  const onKey = (e: KeyboardEvent) => {
    if (!duration) return;
    const step =
      { ArrowRight: 5, ArrowUp: 5, ArrowLeft: -5, ArrowDown: -5 }[e.key] ?? 0;
    const to =
      e.key === "Home"
        ? 0
        : e.key === "End"
          ? duration - 1
          : step
            ? position + step
            : null;
    if (to === null) return;
    e.preventDefault();
    seekTo(Math.max(0, Math.min(duration - 1, to)));
  };

  return (
    <div className={cn("flex w-full flex-col items-center gap-4", className)}>
      <p className="font-display text-sm font-semibold tabular-nums">
        <span>{formatDuration(shown)}</span>
        <span className="mx-2 text-white/35">|</span>
        <span className="text-white/55">{formatDuration(duration)}</span>
      </p>
      <motion.div
        layoutId={layoutId}
        transition={ART_MORPH}
        role="slider"
        tabIndex={0}
        aria-label="Seek"
        aria-valuemin={0}
        aria-valuemax={Math.round(duration)}
        aria-valuenow={Math.round(shown)}
        aria-valuetext={`${formatDuration(shown)} of ${formatDuration(duration)}`}
        onKeyDown={onKey}
        className="aspect-square w-full rounded-full outline-none focus-visible:ring-2 focus-visible:ring-white/30"
      >
        <motion.svg
          ref={svg}
          viewBox={`0 0 ${SIZE} ${SIZE}`}
          className="size-full touch-none overflow-visible select-none"
          initial={false}
          animate={{ scale: playing ? 1 : 0.94 }}
          transition={{ type: "spring", stiffness: 260, damping: 22 }}
          onPointerDown={onDown}
          onPointerMove={onMove}
          onPointerUp={onUp}
          onPointerCancel={() => setDrag(null)}
          aria-hidden
        >
          <defs>
            <clipPath id={clip}>
              <path d={outline} />
            </clipPath>
          </defs>
          <path
            d={outline}
            className="fill-white/10"
            style={{ filter: "drop-shadow(0 18px 30px rgb(0 0 0 / 0.55))" }}
          />
          <image
            key={song.id}
            href={img(song.image, "large")}
            x={ART.c - ART.r - ART.amp}
            y={ART.c - ART.r - ART.amp}
            width={(ART.r + ART.amp) * 2}
            height={(ART.r + ART.amp) * 2}
            preserveAspectRatio="xMidYMid slice"
            clipPath={`url(#${clip})`}
          />
          <path
            d={track}
            fill="none"
            className="stroke-white/20"
            strokeWidth={1.4}
          />
          <path
            d={done}
            fill="none"
            className="stroke-white"
            strokeWidth={1.8}
            strokeLinecap="round"
          />
          {/* Wide invisible band so the ring is easy to grab with a thumb. */}
          <path
            d={track}
            fill="none"
            stroke="transparent"
            strokeWidth={18}
            data-ring
            className="cursor-pointer"
          />
          <circle
            cx={dx}
            cy={dy}
            r={drag === null ? 4.2 : 5.6}
            data-ring
            className="fill-white transition-[r]"
            style={{ filter: "drop-shadow(0 0 4px rgb(255 255 255 / 0.7))" }}
          />
        </motion.svg>
      </motion.div>
    </div>
  );
}

const ART_MORPH = {
  type: "spring",
  stiffness: 320,
  damping: 34,
} as const;

/** Just the scalloped cover (no ring), drawn on the same grid as the dial so a morph lines up. */
export function WavyArt({
  song,
  className,
  layoutId,
}: {
  song: Song;
  className?: string;
  layoutId?: string;
}) {
  const clip = useId();
  const outline = useMemo(() => wavePath(ART), []);
  return (
    <motion.div
      layoutId={layoutId}
      transition={ART_MORPH}
      className={cn("aspect-square", className)}
    >
      <svg viewBox={`0 0 ${SIZE} ${SIZE}`} className="size-full" aria-hidden>
        <defs>
          <clipPath id={clip}>
            <path d={outline} />
          </clipPath>
        </defs>
        <path d={outline} className="fill-white/10" />
        <image
          href={img(song.image, "large")}
          x={ART.c - ART.r - ART.amp}
          y={ART.c - ART.r - ART.amp}
          width={(ART.r + ART.amp) * 2}
          height={(ART.r + ART.amp) * 2}
          preserveAspectRatio="xMidYMid slice"
          clipPath={`url(#${clip})`}
        />
      </svg>
    </motion.div>
  );
}
