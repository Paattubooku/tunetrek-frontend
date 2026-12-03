import { describe, expect, it } from "vitest";
import type { Song } from "@/lib/api/types";
import { freshSongs, songKey } from "./song-key";

const s = (id: string, title: string, artist = "Anirudh Ravichander") => ({ id, title, artists: [{ id: "a", name: artist }] }) as unknown as Song;

describe("songKey / freshSongs", () => {
  it("matches the same song across uploads", () => {
    expect(songKey(s("1", "Raavana Mavandaa"))).toBe(songKey(s("2", 'Raavana Mavandaa (From "Jana Nayagan")')));
    expect(songKey(s("1", "Thuli Thuli"))).not.toBe(songKey(s("2", "Thuli Thuli", "Someone Else")));
  });
  it("drops songs already queued and repeats within the batch", () => {
    const queue = [s("1", "Raavana Mavandaa")];
    const out = freshSongs(queue, [s("2", 'Raavana Mavandaa (From "Jana Nayagan")'), s("3", "Hukum"), s("4", "Hukum"), s("1", "x")]);
    expect(out.map((x) => x.id)).toEqual(["3"]);
  });
});
