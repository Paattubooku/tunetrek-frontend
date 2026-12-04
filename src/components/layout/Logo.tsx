import { Link } from "react-router";
import { cn } from "@/lib/utils";

/** The TuneTrek mark: headphones with a sound wave between the ear cups (same shape as public/favicon.svg). */
export function BrandMark({ className }: { className?: string }) {
  return (
    <svg
      viewBox="96 96 320 320"
      className={className}
      fill="currentColor"
      aria-hidden
    >
      <path
        d="M141 300V258a115 115 0 0 1 230 0v42"
        fill="none"
        stroke="currentColor"
        strokeWidth="32"
        strokeLinecap="round"
      />
      <rect x="104" y="250" width="74" height="136" rx="34" />
      <rect x="334" y="250" width="74" height="136" rx="34" />
      {[
        [181, 56],
        [213, 112],
        [245, 168],
        [277, 112],
        [309, 56],
      ].map(([x = 0, h = 0]) => (
        <rect key={x} x={x} y={312 - h / 2} width="22" height={h} rx="11" />
      ))}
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
      <span className="relative grid size-10 shrink-0 place-items-center overflow-hidden rounded-[0.8rem] bg-linear-to-b from-[#2b1e40] to-[#120b1e] shadow-glow ring-1 ring-white/10">
        <span
          aria-hidden
          className="absolute inset-0 bg-[radial-gradient(circle_at_25%_18%,rgb(255_255_255/0.08),transparent_70%)]"
        />
        <BrandMark className="relative size-6 text-[#b58cff] drop-shadow-[0_0_6px_rgb(168_85_247/0.6)]" />
      </span>
      {!compact && (
        <span className="font-display text-xl font-extrabold tracking-tight">
          Tune<span className="text-primary">Trek</span>
        </span>
      )}
    </Link>
  );
}
