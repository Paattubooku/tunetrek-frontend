import { motion, useReducedMotion } from "motion/react";
import type * as React from "react";
import { Logo } from "@/components/layout/Logo";

/** Split layout: animated aurora panel on the left (desktop), form on the right. */
export function AuthLayout({ title, subtitle, children }: { title: string; subtitle?: React.ReactNode; children: React.ReactNode }) {
  const reduce = useReducedMotion();
  const blob = (cls: string, d: number) => (
    <motion.div
      aria-hidden
      className={`absolute rounded-full blur-3xl ${cls}`}
      animate={reduce ? {} : { x: [0, 40, -30, 0], y: [0, -30, 30, 0], scale: [1, 1.15, 0.95, 1] }}
      transition={{ duration: d, repeat: Number.POSITIVE_INFINITY, ease: "easeInOut" }}
    />
  );
  return (
    <div className="grid min-h-dvh lg:grid-cols-2">
      <div className="relative isolate hidden overflow-hidden bg-[oklch(0.12_0.03_290)] p-12 text-white lg:flex lg:flex-col">
        {blob("-top-20 -left-20 size-96 bg-primary/60", 16)}
        {blob("top-1/3 right-0 size-80 bg-brand-2/50", 20)}
        {blob("bottom-0 left-1/4 size-96 bg-sky-500/30", 24)}
        <Logo className="relative" />
        <div className="relative mt-auto max-w-md">
          <motion.h2 initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="font-display text-5xl leading-tight font-black tracking-tight">
            Every song.
            <br />
            <span className="bg-linear-to-r from-white to-white/50 bg-clip-text text-transparent">Every mood.</span>
          </motion.h2>
          <p className="mt-4 text-lg text-white/70">Millions of tracks across 16 languages, tuned to your city and your taste.</p>
          <div className="mt-10 flex items-end gap-1.5" aria-hidden>
            {Array.from({ length: 28 }, (_, i) => (
              <motion.span
                key={i}
                className="w-2 rounded-full bg-white/70"
                animate={reduce ? { height: 24 } : { height: [12, 20 + ((i * 37) % 60), 16, 40 + ((i * 13) % 30), 12] }}
                transition={{ duration: 2.4, repeat: Number.POSITIVE_INFINITY, delay: i * 0.07, ease: "easeInOut" }}
              />
            ))}
          </div>
        </div>
      </div>
      <div className="flex flex-col items-center justify-center px-6 py-12">
        <Logo className="mb-10 lg:hidden" />
        <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.35 }} className="w-full max-w-sm">
          <h1 className="font-display text-3xl font-extrabold tracking-tight">{title}</h1>
          {subtitle && <p className="mt-2 text-sm text-muted-foreground">{subtitle}</p>}
          <div className="mt-8">{children}</div>
        </motion.div>
      </div>
    </div>
  );
}

export function Field({ label, error, hint, children, htmlFor }: { label: string; error?: string | undefined; hint?: React.ReactNode; children: React.ReactNode; htmlFor: string }) {
  return (
    <div className="flex flex-col gap-2">
      <label htmlFor={htmlFor} className="text-sm font-medium">
        {label}
      </label>
      {children}
      {error ? (
        <motion.p initial={{ opacity: 0, y: -4 }} animate={{ opacity: 1, y: 0 }} className="text-xs text-destructive" role="alert">
          {error}
        </motion.p>
      ) : (
        hint && <div className="text-xs text-muted-foreground">{hint}</div>
      )}
    </div>
  );
}
