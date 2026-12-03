import type { Image } from "@/lib/api/types";

const ORDER = { small: ["small", "medium", "large"], medium: ["medium", "large", "small"], large: ["large", "medium", "small"] } as const;

/** URLs to try for an artwork, preferred size first, without duplicates. */
export function artCandidates(image: Image | undefined, size: "small" | "medium" | "large"): string[] {
  return [...new Set(ORDER[size].map((k) => image?.[k]).filter((u): u is string => !!u))];
}
