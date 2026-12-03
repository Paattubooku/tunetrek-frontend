import { Link } from "react-router";
import { cn } from "@/lib/utils";

/** The TuneTrek mark: a map pin with a play button cut out (same shape as public/favicon.svg). */
export function BrandMark({ className }: { className?: string }) {
  return (
    <svg
      viewBox="112 76 288 356"
      className={className}
      fill="currentColor"
      aria-hidden
    >
      <path
        fillRule="evenodd"
        d="M155.2 296.2A128 128 0 1 1 356.8 296.2L267 406.4Q256 421 245 406.4ZM239.87 169.97Q226 162 226 178L226 254Q226 270 239.87 262.03L306.13 223.97Q320 216 306.13 208.03Z"
      />
    </svg>
  );
}

export function Logo({
  compact,
  className,
}: {
  compact?: boolean;
  className?: string;
}) {
  return (
    <Link
      to="/"
      aria-label="TuneTrek home"
      className={cn("flex items-center gap-2.5", className)}
    >
      <span className="relative grid size-9 shrink-0 place-items-center overflow-hidden rounded-[0.7rem] bg-linear-to-br from-[#864bf7] to-[#f44dab] shadow-lg shadow-primary/30">
        <span
          aria-hidden
          className="absolute inset-0 bg-[radial-gradient(circle_at_25%_18%,rgb(255_255_255/0.28),transparent_70%)]"
        />
        <BrandMark className="relative size-[1.4rem] text-white" />
      </span>
      {!compact && (
        <span className="font-display text-xl font-extrabold tracking-tight">
          Tune<span className="text-gradient">Trek</span>
        </span>
      )}
    </Link>
  );
}
