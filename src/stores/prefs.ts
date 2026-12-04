import { create } from "zustand";
import { persist } from "zustand/middleware";

export type Quality = "96" | "160" | "320";
export type Theme = "dark" | "light" | "system";

type Prefs = {
  languages: string[];
  quality: Quality;
  theme: Theme;
  crossfadeHint: boolean;
  autoplay: boolean;
  setAutoplay: (on: boolean) => void;
  setLanguages: (l: string[]) => void;
  setQuality: (q: Quality) => void;
  setTheme: (t: Theme) => void;
};

export const LANGUAGES = [
  "tamil", "hindi", "english", "telugu", "malayalam", "kannada", "punjabi", "marathi", "bengali", "gujarati", "bhojpuri", "urdu", "haryanvi", "rajasthani", "odia", "assamese",
] as const;

export const usePrefs = create<Prefs>()(
  persist(
    (set) => ({
      languages: [],
      quality: "320",
      theme: "dark",
      crossfadeHint: true,
      autoplay: true,
      setAutoplay: (autoplay) => set({ autoplay }),
      setLanguages: (languages) => set({ languages: languages.slice(0, 5) }),
      setQuality: (quality) => set({ quality }),
      setTheme: (theme) => set({ theme }),
    }),
    { name: "tunetrek.prefs" },
  ),
);

export function applyTheme(t: Theme) {
  const dark = t === "dark" || (t === "system" && matchMedia("(prefers-color-scheme: dark)").matches);
  document.documentElement.classList.toggle("dark", dark);
  document.documentElement.style.colorScheme = dark ? "dark" : "light";
  document.querySelector('meta[name="theme-color"]')?.setAttribute("content", dark ? "#0b0b10" : "#fafafa");
}
