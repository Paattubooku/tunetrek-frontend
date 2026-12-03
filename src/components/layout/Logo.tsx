import { Link } from "react-router";
import { cn } from "@/lib/utils";

export function Logo({ compact, className }: { compact?: boolean; className?: string }) {
  return (
    <Link to="/" aria-label="TuneTrek home" className={cn("flex items-center gap-2.5", className)}>
      <span className="relative grid size-9 shrink-0 place-items-center rounded-xl bg-linear-to-br from-primary to-brand-2 shadow-lg shadow-primary/30">
        <svg viewBox="0 0 24 24" className="size-5 text-white" fill="currentColor" aria-hidden>
          <path d="M9 18.5a2.5 2.5 0 1 1-2.5-2.5c.53 0 1.02.17 1.42.45V5.8a1 1 0 0 1 .76-.97l9-2.25A1 1 0 0 1 19 3.55V16a2.5 2.5 0 1 1-2.5-2.5c.53 0 1.02.17 1.42.45V7.3L9 9.53z" />
        </svg>
      </span>
      {!compact && <span className="font-display text-xl font-extrabold tracking-tight">TuneTrek</span>}
    </Link>
  );
}
