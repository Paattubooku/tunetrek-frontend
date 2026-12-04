import { useId } from "react";
import { cn } from "@/lib/utils";

/**
 * The glowing violet ribbons and light leaks behind every screen. Pure SVG + CSS, fixed to the
 * viewport, never intercepts taps. `--aurora` dims it in the light theme.
 */
export function Aurora({ className }: { className?: string }) {
  return (
    <div aria-hidden className={cn("pointer-events-none fixed inset-0 -z-10 overflow-hidden", className)} style={{ opacity: "var(--aurora)" }}>
      {/* Light leaks */}
      <div className="absolute -top-40 left-1/2 h-[28rem] w-[46rem] -translate-x-1/2 rounded-full bg-primary/25 blur-[120px]" />
      <div className="absolute -right-40 top-1/3 h-[24rem] w-[24rem] rounded-full bg-brand-2/20 blur-[110px]" />
      <div className="absolute -bottom-32 -left-32 h-[22rem] w-[22rem] rounded-full bg-brand-3/10 blur-[110px]" />
      {/* Ribbons */}
      <Ribbons className="absolute -right-24 -top-6 h-72 w-[46rem] max-w-none sm:right-0" />
      <Ribbons className="absolute -bottom-10 -left-40 h-64 w-[40rem] max-w-none rotate-180 opacity-60" />
    </div>
  );
}

/** Three glowing strands that swoop like the reference art. Reused inside hero cards. */
export function Ribbons({ className }: { className?: string }) {
  const id = useId().replace(/:/g, "");
  return (
    <svg viewBox="0 0 800 300" preserveAspectRatio="none" className={className} fill="none">
      <defs>
        <linearGradient id={`${id}a`} x1="0" x2="1" y1="0" y2="0">
          <stop offset="0" stopColor="var(--primary)" stopOpacity="0" />
          <stop offset="0.45" stopColor="var(--primary)" stopOpacity="0.9" />
          <stop offset="0.8" stopColor="var(--brand-3)" stopOpacity="0.7" />
          <stop offset="1" stopColor="var(--brand-3)" stopOpacity="0" />
        </linearGradient>
        <filter id={`${id}g`} x="-20%" y="-50%" width="140%" height="200%">
          <feGaussianBlur stdDeviation="6" result="b" />
          <feMerge>
            <feMergeNode in="b" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
      </defs>
      <g filter={`url(#${id}g)`} stroke={`url(#${id}a)`} strokeLinecap="round">
        <path d="M0 230 C 180 250, 300 120, 460 140 S 700 60, 800 20" strokeWidth="2.2" />
        <path d="M0 255 C 200 270, 320 150, 480 165 S 710 90, 800 55" strokeWidth="1.2" opacity="0.7" />
        <path d="M40 280 C 230 285, 350 185, 500 195 S 720 125, 800 95" strokeWidth="0.8" opacity="0.5" />
      </g>
    </svg>
  );
}
