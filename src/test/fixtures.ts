import type { Song } from "@/lib/api/types";

export const song = (id: string, extra: Partial<Song> = {}): Song => ({
  id,
  type: "song",
  title: `Song ${id}`,
  subtitle: "",
  album: { id: `al-${id}`, name: `Album ${id}` },
  artists: [{ id: `ar-${id}`, name: `Artist ${id}`, role: "primary_artists", permaUrl: "" }],
  language: "tamil",
  year: 2024,
  durationSec: 200,
  explicit: false,
  image: { small: "s.jpg", medium: "m.jpg", large: "l.jpg" },
  permaUrl: "",
  ...extra,
});
