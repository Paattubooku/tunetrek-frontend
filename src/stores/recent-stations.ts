import { create } from "zustand";
import { persist } from "zustand/middleware";
import type { StationReq } from "@/lib/api/queries";
import type { Image } from "@/lib/api/types";

/** What it takes to start a station again: a JioSaavn station request, or one of the personal stations. */
export type StationTarget = { kind: "saavn"; req: StationReq } | { kind: "personal"; mode: "mine" | "discovery" };
export type RecentStation = { id: string; title: string; image?: Image; color?: string; target: StationTarget; at: number };

type State = {
  stations: RecentStation[];
  remember: (s: Omit<RecentStation, "at">) => void;
};

/** The last stations this listener tuned in to, newest first (kept on this device). */
export const useRecentStations = create<State>()(
  persist(
    (set) => ({
      stations: [],
      remember: (s) => set((st) => ({ stations: [{ ...s, at: Date.now() }, ...st.stations.filter((x) => x.id !== s.id)].slice(0, 10) })),
    }),
    { name: "tunetrek.recent-stations" },
  ),
);
