import { motion, type Variants } from "motion/react";
import { cn } from "@/lib/utils";

/**
 * Titles that rise in word by word, from soft blur to sharp. Page titles play on load; section
 * titles play once as they scroll into view. Reduced Motion (MotionConfig "user") keeps only the fade.
 */
const tags = { h1: motion.h1, h2: motion.h2, h3: motion.h3, p: motion.p, span: motion.span } as const;

const container: Variants = {
  hidden: {},
  show: (delay: number) => ({ transition: { staggerChildren: 0.045, delayChildren: delay } }),
};
const word: Variants = {
  hidden: { opacity: 0, y: "0.45em", filter: "blur(8px)" },
  show: { opacity: 1, y: 0, filter: "blur(0px)", transition: { type: "spring", stiffness: 260, damping: 26, mass: 0.7 } },
};

export function RevealText({
  text,
  as = "h2",
  className,
  wordClassName,
  delay = 0,
  onLoad = false,
}: {
  text: string;
  as?: keyof typeof tags;
  className?: string;
  /** Classes for each word (e.g. a text gradient, which must sit on the moving element). */
  wordClassName?: string;
  delay?: number;
  /** Play on mount (page titles) instead of when scrolled into view (section titles). */
  onLoad?: boolean;
}) {
  const Tag = tags[as];
  const words = text.split(/\s+/).filter(Boolean);
  const play = onLoad ? { animate: "show" } : { whileInView: "show", viewport: { once: true, margin: "0px 0px -8% 0px" } };
  return (
    <Tag className={cn(className)} variants={container} custom={delay} initial="hidden" {...play} aria-label={text}>
      {words.map((w, i) => (
        <span key={`${w}-${i}`} aria-hidden>
          <motion.span variants={word} className={cn("inline-block", wordClassName)}>
            {w}
          </motion.span>
          {i < words.length - 1 ? " " : null}
        </span>
      ))}
    </Tag>
  );
}
