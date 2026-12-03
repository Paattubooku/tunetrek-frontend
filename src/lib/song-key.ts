import type { Song } from "@/lib/api/types";

/** Same song across uploads: "Thuli Thuli" and "Thuli Thuli (From "Paiya")" by the same lead artist. */
export function songKey(s: Pick<Song, "title" | "artists">): string {
  const title = s.title
    .toLowerCase()
    .replace(/&quot;/g, '"')
    .replace(/\((from|feat\.?|ft\.?)[^)]*\)|\[[^\]]*\]|-\s*(theme|from)\b.*$/g, "")
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .trim();
  const lead = (s.artists?.[0]?.name ?? "").toLowerCase().trim();
  return `${title}|${lead}`;
}

/** Songs not already in the queue, by id or by title and lead artist; also drops repeats within `add`. */
export function freshSongs(queue: Song[], add: Song[]): Song[] {
  const ids = new Set(queue.map((s) => s.id));
  const keys = new Set(queue.map(songKey));
  const out: Song[] = [];
  for (const s of add) {
    const k = songKey(s);
    if (ids.has(s.id) || keys.has(k)) continue;
    ids.add(s.id);
    keys.add(k);
    out.push(s);
  }
  return out;
}
