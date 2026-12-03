import { type ClassValue, clsx } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatDuration(sec: number | null | undefined): string {
  if (!sec || sec < 0 || !Number.isFinite(sec)) return "0:00";
  const s = Math.floor(sec);
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const r = String(s % 60).padStart(2, "0");
  return h ? `${h}:${String(m).padStart(2, "0")}:${r}` : `${m}:${r}`;
}

export function formatCount(n: number | null | undefined): string {
  if (!n) return "0";
  return new Intl.NumberFormat("en-IN", { notation: "compact", maximumFractionDigits: 1 }).format(n);
}

export function totalDuration(secs: (number | null | undefined)[]): string {
  const t = secs.reduce<number>((a, b) => a + (b ?? 0), 0);
  const h = Math.floor(t / 3600);
  const m = Math.round((t % 3600) / 60);
  return h ? `${h} hr ${m} min` : `${m} min`;
}

export function greeting(d = new Date()): string {
  const h = d.getHours();
  if (h < 5) return "Late night vibes";
  if (h < 12) return "Good morning";
  if (h < 17) return "Good afternoon";
  return "Good evening";
}

export const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
