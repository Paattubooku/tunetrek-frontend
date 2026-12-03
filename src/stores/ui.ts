import { create } from "zustand";
import type { Song } from "@/lib/api/types";

type UI = {
  searchOpen: boolean;
  setSearchOpen: (o: boolean) => void;
  /** Songs to seed a new playlist with; `null` when the dialog is closed. */
  newPlaylist: Song[] | null;
  openNewPlaylist: (seed?: Song[]) => void;
  closeNewPlaylist: () => void;
};

export const useUI = create<UI>((set) => ({
  searchOpen: false,
  setSearchOpen: (searchOpen) => set({ searchOpen }),
  newPlaylist: null,
  openNewPlaylist: (seed = []) => set({ newPlaylist: seed }),
  closeNewPlaylist: () => set({ newPlaylist: null }),
}));
