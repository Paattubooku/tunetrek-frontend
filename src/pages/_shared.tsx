import { AlertTriangleIcon, Loader2Icon, RotateCcwIcon } from "lucide-react";
import { motion } from "motion/react";
import type * as React from "react";
import { Button } from "@/components/ui/button";
import { ApiError } from "@/lib/api/client";
import { RevealText } from "@/components/motion/RevealText";

export function PageSpinner() {
  return (
    <div className="grid min-h-[50vh] place-items-center">
      <Loader2Icon className="size-7 animate-spin text-primary" />
    </div>
  );
}

export function ErrorState({ error, retry, title }: { error?: unknown; retry?: () => void; title?: string }) {
  const notFound = error instanceof ApiError && error.status === 404;
  return (
    <motion.div initial={{ opacity: 0, scale: 0.97 }} animate={{ opacity: 1, scale: 1 }} className="mx-auto flex max-w-sm flex-col items-center gap-3 py-24 text-center">
      <span className="grid size-14 place-items-center rounded-2xl bg-destructive/10 text-destructive">
        <AlertTriangleIcon className="size-6" />
      </span>
      <h2 className="font-display text-xl font-bold">{title ?? (notFound ? "Not found" : "Something went wrong")}</h2>
      <p className="text-sm text-muted-foreground">{notFound ? "This page doesn't exist or was removed." : "We couldn't load this. Check your connection and try again."}</p>
      {retry && !notFound && (
        <Button variant="secondary" onClick={retry}>
          <RotateCcwIcon /> Try again
        </Button>
      )}
    </motion.div>
  );
}

export function EmptyState({ icon, title, children }: { icon: React.ReactNode; title: string; children?: React.ReactNode }) {
  return (
    <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="mx-auto flex max-w-sm flex-col items-center gap-3 py-20 text-center">
      <span className="grid size-16 place-items-center rounded-3xl bg-linear-to-br from-primary/20 to-brand-2/20 text-primary">{icon}</span>
      <h2 className="font-display text-xl font-bold">{title}</h2>
      {children}
    </motion.div>
  );
}

export function SectionTitle({ children, action }: { children: React.ReactNode; action?: React.ReactNode }) {
  return (
    <div className="mb-3 flex items-end justify-between gap-4">
      {typeof children === "string" ? (
        <RevealText text={children} className="font-display text-xl font-bold tracking-tight sm:text-2xl" />
      ) : (
        <h2 className="font-display text-xl font-bold tracking-tight sm:text-2xl">{children}</h2>
      )}
      {action}
    </div>
  );
}

/** Sentinel that calls `onVisible` when scrolled into view: infinite lists. */
export function LoadMore({ onVisible, loading, done }: { onVisible: () => void; loading: boolean; done: boolean }) {
  if (done) return null;
  return (
    <motion.div onViewportEnter={onVisible} viewport={{ margin: "400px" }} className="grid place-items-center py-8">
      {loading && <Loader2Icon className="size-6 animate-spin text-muted-foreground" />}
    </motion.div>
  );
}
