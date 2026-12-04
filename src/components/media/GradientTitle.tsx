import { motion } from "motion/react";
import { cn } from "@/lib/utils";

/** A display title whose last word glows in the brand gradient ("The Beautiful & *Damned*"). */
export function GradientTitle({ text, className, as = "h1" }: { text: string; className?: string; as?: "h1" | "h2" }) {
  const words = text.trim().split(/\s+/);
  const last = words.length > 1 ? words.pop() : undefined;
  const Tag = motion[as];
  return (
    <Tag
      initial={{ opacity: 0, y: 14, filter: "blur(6px)" }}
      animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
      transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1], delay: 0.05 }}
      className={cn("font-display font-extrabold tracking-tight text-balance", className)}
    >
      {words.join(" ")}
      {last && (
        <>
          {" "}
          <span className="text-gradient">{last}</span>
        </>
      )}
    </Tag>
  );
}
