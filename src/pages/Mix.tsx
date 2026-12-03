import { useQuery } from "@tanstack/react-query";
import { RefreshCwIcon } from "lucide-react";
import { motion } from "motion/react";
import { Navigate, useParams } from "react-router";
import { MixCover } from "@/components/foryou/MixCard";
import { ActionBar } from "@/components/media/ActionBar";
import { Dot } from "@/components/media/CollectionHeader";
import { TrackList } from "@/components/media/TrackList";
import { mixQuery } from "@/lib/api/queries";
import { mixAccent } from "@/lib/mix";
import { useSignedIn } from "@/stores/auth";
import { ErrorState } from "./_shared";
import { HeaderSkeleton } from "./Album";

const length = (sec: number) => {
  const h = Math.floor(sec / 3600);
  const m = Math.round((sec % 3600) / 60);
  return h ? `${h} hr ${m} min` : `${m} min`;
};

const KIND: Record<string, string> = { daily: "Daily Mix", discover: "Made for you", repeat: "Made for you" };

export default function MixPage() {
  const { id = "" } = useParams();
  const signedIn = useSignedIn();
  const q = useQuery({ ...mixQuery(id), enabled: signedIn });
  if (!signedIn) return <Navigate to="/login" replace />;
  if (q.isError) return <ErrorState error={q.error} retry={() => void q.refetch()} />;
  if (!q.data) return <HeaderSkeleton />;
  const m = q.data;
  const total = m.songs.reduce((t, s) => t + (s.durationSec ?? 0), 0);
  const accent = mixAccent(m);
  return (
    <div>
      <header className="relative isolate -mx-4 -mt-20 overflow-hidden px-4 pt-24 pb-6 sm:-mx-6 sm:px-6 lg:-mx-8 lg:px-8">
        <div className="absolute inset-0 -z-10" style={{ background: `linear-gradient(180deg, ${accent}8c 0%, ${accent}2e 60%, transparent 100%)` }} />
        <div className="flex flex-col items-center gap-6 md:flex-row md:items-end">
          <motion.div initial={{ opacity: 0, scale: 0.92 }} animate={{ opacity: 1, scale: 1 }} transition={{ type: "spring", stiffness: 200, damping: 22 }}>
            <MixCover mix={m} className="w-40 rounded-2xl shadow-2xl shadow-black/50 min-[400px]:w-48 sm:w-56 lg:w-60" titleClass="text-2xl sm:text-3xl" />
          </motion.div>
          <div className="min-w-0 text-center md:text-left">
            <p className="text-xs font-semibold tracking-widest text-foreground/70 uppercase">{KIND[m.kind] ?? "Mix"}</p>
            <motion.h1 initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.05 }} className="mt-2 font-display text-3xl font-extrabold tracking-tight text-balance sm:text-5xl lg:text-7xl">
              {m.title}
            </motion.h1>
            <p className="mt-3 line-clamp-2 max-w-2xl text-sm text-muted-foreground">{m.description}</p>
            <div className="mt-3 flex flex-wrap items-center justify-center gap-x-1.5 text-sm text-foreground/80 md:justify-start">
              <span className="font-semibold">Made for you</span>
              <Dot />
              <span>{m.songs.length} songs</span>
              {total > 0 && (
                <>
                  <Dot />
                  <span>{length(total)}</span>
                </>
              )}
            </div>
          </div>
        </div>
      </header>
      <ActionBar songs={m.songs} source={{ kind: "mix", id: m.id, title: m.title }}>
        <span className="ml-auto inline-flex items-center gap-1.5 text-xs text-muted-foreground">
          <RefreshCwIcon className="size-3.5" /> {m.kind === "discover" ? "New every Monday" : m.kind === "repeat" ? "Updates as you listen" : "New every day"}
        </span>
      </ActionBar>
      <TrackList songs={m.songs} source={{ kind: "mix", id: m.id, title: m.title }} showAlbum hideable />
    </div>
  );
}
