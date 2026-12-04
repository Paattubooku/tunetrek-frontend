import { HeartIcon, StarIcon } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useNavigate } from "react-router";
import { useFavorites, useToggleFavorite } from "@/lib/api/queries";
import type { Card, ItemType } from "@/lib/api/types";
import { cn } from "@/lib/utils";
import { useSignedIn } from "@/stores/auth";

/**
 * Heart toggle with a burst animation. Sends signed-out users to log in.
 * `variant="star"` is the white, glowing star used on the Now Playing sheet.
 */
export function LikeButton({
  item,
  className,
  size = "size-5",
  variant = "heart",
}: {
  item: Card;
  className?: string;
  size?: string;
  variant?: "heart" | "star";
}) {
  const star = variant === "star";
  const Icon = star ? StarIcon : HeartIcon;
  const signedIn = useSignedIn();
  const nav = useNavigate();
  const fav = useFavorites();
  const toggle = useToggleFavorite();
  const type = item.type as ItemType;
  const on = fav.has(type, item.id);
  return (
    <button
      type="button"
      aria-label={on ? "Remove from library" : "Save to library"}
      aria-pressed={on}
      onClick={(e) => {
        e.stopPropagation();
        if (!signedIn) return nav("/login", { state: { from: location.pathname } });
        toggle.mutate({ item, type, on: !on });
      }}
      className={cn(
        "relative grid place-items-center rounded-full p-1.5 transition-colors",
        star
          ? on
            ? "text-white drop-shadow-[0_0_8px_rgb(255_255_255/0.55)]"
            : "text-white/80 hover:text-white"
          : on
            ? "text-primary hover:text-foreground"
            : "text-muted-foreground hover:text-foreground",
        className,
      )}
    >
      <motion.span key={String(on)} initial={{ scale: on ? 0.4 : 1 }} animate={{ scale: 1 }} transition={{ type: "spring", stiffness: 500, damping: 15 }}>
        <Icon className={cn(size, on && "fill-current")} />
      </motion.span>
      <AnimatePresence>
        {on && (
          <motion.span
            key="ring"
            className={cn("pointer-events-none absolute inset-0 rounded-full border-2", star ? "border-white" : "border-primary")}
            initial={{ scale: 0.3, opacity: 0.9 }}
            animate={{ scale: 1.6, opacity: 0 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.5 }}
          />
        )}
      </AnimatePresence>
    </button>
  );
}
