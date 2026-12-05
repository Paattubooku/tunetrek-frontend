import {
  AnimatePresence,
  motion,
  useMotionTemplate,
  useReducedMotion,
  useSpring,
  useTransform,
} from "motion/react";
import type { PointerEvent } from "react";
import { img, type Song } from "@/lib/api/types";
import { cn } from "@/lib/utils";
import { usePlayer } from "@/stores/player";

const MAX_TILT = 14; // degrees
const SPRING = { stiffness: 180, damping: 18, mass: 0.6 };

/**
 * Now Playing cover: a rounded square that lives in 3D. It tilts towards the pointer or finger, with a
 * light glare that slides across it; drifts slowly while a song plays; settles back when paused; and
 * flips round like a card when the song changes. All motion is off under Reduce Motion.
 */
export function Cover3D({
  song,
  glow,
  layoutId,
  className,
}: {
  song: Song;
  /** Art colour as "r g b", used for the halo under the cover. */
  glow: string;
  /** Shared with the queue header so the cover can morph between the two. */
  layoutId?: string;
  className?: string;
}) {
  const playing = usePlayer((s) => s.isPlaying);
  const reduce = useReducedMotion() ?? false;
  const rx = useSpring(0, SPRING);
  const ry = useSpring(0, SPRING);
  // The glare sits opposite the tilt, like light caught on a glossy sleeve.
  const gx = useTransform(ry, [-MAX_TILT, MAX_TILT], [80, 20]);
  const gy = useTransform(rx, [-MAX_TILT, MAX_TILT], [20, 80]);
  const glare = useMotionTemplate`radial-gradient(circle at ${gx}% ${gy}%, rgb(255 255 255 / 0.32), transparent 55%)`;

  const onMove = (e: PointerEvent<HTMLDivElement>) => {
    if (reduce) return;
    const box = e.currentTarget.getBoundingClientRect();
    const x = (e.clientX - box.left) / box.width - 0.5;
    const y = (e.clientY - box.top) / box.height - 0.5;
    ry.set(Math.max(-1, Math.min(1, x * 2)) * MAX_TILT);
    rx.set(Math.max(-1, Math.min(1, -y * 2)) * MAX_TILT);
  };
  const reset = () => {
    rx.set(0);
    ry.set(0);
  };

  return (
    <div
      className={cn("aspect-square w-full [perspective:1100px]", className)}
      onPointerMove={onMove}
      onPointerLeave={reset}
      onPointerUp={reset}
      onPointerCancel={reset}
    >
      <motion.div
        layoutId={layoutId}
        transition={{ type: "spring", stiffness: 320, damping: 34 }}
        // borderRadius in style so motion keeps the corners round while it morphs.
        style={{ borderRadius: 24 }}
        className="relative size-full [transform-style:preserve-3d]"
      >
        {/* Slow idle drift while playing; rests flat and a little smaller when paused. */}
        <motion.div
          className="size-full [transform-style:preserve-3d]"
          initial={false}
          animate={
            reduce
              ? { scale: playing ? 1 : 0.92 }
              : playing
                ? { scale: 1, rotateY: [-5, 5, -5], rotateX: [3, -3, 3], y: [0, -8, 0] }
                : { scale: 0.9, rotateY: 0, rotateX: 0, y: 0 }
          }
          transition={
            playing && !reduce
              ? {
                  scale: { type: "spring", stiffness: 260, damping: 22 },
                  default: { duration: 9, ease: "easeInOut", repeat: Number.POSITIVE_INFINITY },
                }
              : { type: "spring", stiffness: 260, damping: 22 }
          }
        >
          {/* Pointer / finger tilt */}
          <motion.div style={{ rotateX: rx, rotateY: ry }} className="relative size-full [transform-style:preserve-3d]">
            {/* Coloured halo that sits behind the cover in depth */}
            <div
              aria-hidden
              className="absolute inset-[8%] rounded-[24px] opacity-70 blur-3xl transition-[background] duration-700"
              style={{ background: `rgb(${glow})`, transform: "translateZ(-80px)" }}
            />
            <AnimatePresence mode="popLayout" initial={false}>
              <motion.div
                key={song.id}
                initial={reduce ? { opacity: 0 } : { rotateY: 100, opacity: 0, scale: 0.9 }}
                animate={{ rotateY: 0, opacity: 1, scale: 1 }}
                exit={reduce ? { opacity: 0 } : { rotateY: -100, opacity: 0, scale: 0.9 }}
                transition={{ type: "spring", stiffness: 140, damping: 20 }}
                className="absolute inset-0 overflow-hidden rounded-[24px] bg-muted shadow-[0_30px_60px_-18px_rgb(0_0_0/0.65)] [backface-visibility:hidden]"
              >
                <img
                  src={img(song.image, "large")}
                  alt=""
                  draggable={false}
                  className="size-full object-cover select-none"
                />
                {/* Glossy edge and moving glare */}
                <span aria-hidden className="absolute inset-0 rounded-[24px] ring-1 ring-white/15 ring-inset" />
                {!reduce && (
                  <motion.span aria-hidden className="absolute inset-0 mix-blend-soft-light" style={{ backgroundImage: glare }} />
                )}
              </motion.div>
            </AnimatePresence>
          </motion.div>
        </motion.div>
      </motion.div>
    </div>
  );
}
