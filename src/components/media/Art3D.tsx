import {
  AnimatePresence,
  motion,
  useAnimationFrame,
  useMotionTemplate,
  useMotionValue,
  useReducedMotion,
  useSpring,
  useTransform,
} from "motion/react";
import { useEffect, useRef } from "react";
import type { Image } from "@/lib/api/types";
import { cn } from "@/lib/utils";
import { Artwork } from "./Artwork";

/** Card thickness: this many thin slices behind the art give it a visible edge as it turns. */
const SLICES = 8;
const RADIUS = 24;
/** Loop speed: one full figure-of-eight takes about 5.8 s. */
const TEMPO = 1.8;

/**
 * Cover art as a thick, glossy card that floats and turns through a 3D loop on its own (Now Playing,
 * album, playlist and song headers).
 * Tilt, height, glare, edge and floor shadow all come from one clock, so they move together. It keeps
 * moving all the time; changing `flipKey` spins the card round to show the new art. Reduce Motion
 * keeps the card still.
 */
export function Art3D({
  image,
  flipKey,
  glow,
  layoutId,
  shrink = false,
  eager,
  alt = "",
  className,
}: {
  image: Image | undefined;
  /** A new value (e.g. the song id) spins the card round to the new art. */
  flipKey: string;
  /** Art colour as "r g b", for the halo behind the card. */
  glow: string;
  /** For a shared-layout morph (Now Playing ↔ queue header). */
  layoutId?: string;
  /** Rest a little smaller (Now Playing while paused). */
  shrink?: boolean;
  eager?: boolean;
  alt?: string;
  className?: string;
}) {
  const reduce = useReducedMotion() ?? false;

  // One clock drives everything. The loop runs whether or not a song is playing; `speed` only
  // springs to 0 under Reduce Motion.
  const speed = useSpring(reduce ? 0 : 1, { stiffness: 30, damping: 14 });
  useEffect(() => speed.set(reduce ? 0 : 1), [reduce, speed]);
  const phase = useRef(0);
  const rx = useMotionValue(0);
  const ry = useMotionValue(0);
  const rz = useMotionValue(0);
  const lift = useMotionValue(0);
  useAnimationFrame((_, dt) => {
    const s = speed.get();
    phase.current += (Math.min(dt, 64) / 1000) * s * TEMPO;
    const t = phase.current;
    // Two slightly different frequencies trace a slow figure-of-eight, so the loop never looks mechanical.
    rx.set(s * 11 * Math.sin(t * 0.9));
    ry.set(s * 22 * Math.sin(t * 0.6 + 0.6));
    rz.set(s * 2.2 * Math.sin(t * 0.45));
    lift.set(s * -3 * Math.sin(t * 1.2)); // % of the card's height
  });

  // Glare slides opposite the tilt, like light caught on a glossy sleeve.
  const gx = useTransform(ry, [-22, 22], [85, 15]);
  const gy = useTransform(rx, [-11, 11], [15, 85]);
  const glare = useMotionTemplate`radial-gradient(120% 90% at ${gx}% ${gy}%, rgb(255 255 255 / 0.38), rgb(255 255 255 / 0.06) 40%, transparent 65%)`;
  const sheen = useTransform(ry, [-22, 0, 22], [0.0, 0.25, 0.0]);
  // The floor shadow shifts against the turn and tightens as the card rises.
  const shadowX = useTransform(ry, [-22, 22], [18, -18]);
  const shadowScale = useTransform(lift, [-3, 0], [0.82, 0.95]);
  const shadowOpacity = useTransform(lift, [-3, 0], [0.35, 0.55]);
  const liftY = useTransform(lift, (v) => `${v}%`);
  const shadowShift = useTransform(shadowX, (v) => `${v / 3}%`);

  return (
    <div className={cn("relative aspect-square w-full [perspective:1000px]", className)}>
      {/* Floor shadow */}
      <motion.div
        aria-hidden
        className="absolute inset-x-[12%] -bottom-[6%] h-[10%] rounded-[50%] bg-black blur-2xl"
        style={{ x: shadowShift, scaleX: shadowScale, opacity: shadowOpacity }}
      />
      <motion.div
        layoutId={layoutId}
        transition={{ type: "spring", stiffness: 320, damping: 34 }}
        // borderRadius in style so motion keeps the corners round while it morphs.
        style={{ borderRadius: RADIUS }}
        className="relative size-full [transform-style:preserve-3d]"
      >
        <motion.div
          initial={false}
          animate={{ scale: shrink ? 0.9 : 1 }}
          transition={{ type: "spring", stiffness: 200, damping: 22 }}
          style={{ rotateX: rx, rotateY: ry, rotateZ: rz, y: liftY }}
          className="relative size-full [transform-style:preserve-3d]"
        >
          {/* Halo in the art's colour, set back in depth */}
          <div
            aria-hidden
            className="absolute inset-[6%] opacity-70 blur-3xl transition-[background] duration-700"
            style={{ background: `rgb(${glow})`, borderRadius: RADIUS, transform: "translateZ(-90px)" }}
          />
          <AnimatePresence mode="popLayout" initial={false}>
            <motion.div
              key={flipKey}
              initial={reduce ? { opacity: 0 } : { rotateY: -180, opacity: 0, scale: 0.85 }}
              animate={{ rotateY: 0, opacity: 1, scale: 1 }}
              exit={reduce ? { opacity: 0 } : { rotateY: 180, opacity: 0, scale: 0.85 }}
              transition={{ type: "spring", stiffness: 90, damping: 16 }}
              className="absolute inset-0 [transform-style:preserve-3d]"
            >
              {/* Edge: thin dark slices behind the art */}
              {Array.from({ length: SLICES }, (_, i) => (
                <div
                  key={i}
                  aria-hidden
                  className="absolute inset-0 bg-[#141018]"
                  style={{ borderRadius: RADIUS, transform: `translateZ(${-(i + 1) * 1.4}px)` }}
                />
              ))}
              {/* Face */}
              <div
                className="absolute inset-0 overflow-hidden bg-muted shadow-[0_30px_60px_-20px_rgb(0_0_0/0.7)] [backface-visibility:hidden]"
                style={{ borderRadius: RADIUS }}
              >
                <Artwork image={image} eager={eager} alt={alt} rounded="rounded-none" className="size-full select-none" />
                <span aria-hidden className="absolute inset-0 ring-1 ring-white/20 ring-inset" style={{ borderRadius: RADIUS }} />
                {!reduce && (
                  <>
                    <motion.span aria-hidden className="absolute inset-0 mix-blend-soft-light" style={{ backgroundImage: glare }} />
                    <motion.span
                      aria-hidden
                      className="absolute inset-0 bg-[linear-gradient(115deg,transparent_30%,rgb(255_255_255/0.5)_48%,transparent_62%)] mix-blend-overlay"
                      style={{ opacity: sheen }}
                    />
                  </>
                )}
              </div>
            </motion.div>
          </AnimatePresence>
        </motion.div>
      </motion.div>
    </div>
  );
}
