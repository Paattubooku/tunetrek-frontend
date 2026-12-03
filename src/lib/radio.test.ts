import type { Card } from "@/lib/api/types";
import { stationFor } from "./radio";

const card = (over: Partial<Record<string, string>>): Card =>
  ({ type: "radio_station", id: "x", title: "T", image: { small: "", medium: "", large: "" }, permaUrl: "", ...over }) as Card;

describe("stationFor", () => {
  it("plays artist-radio cards as artist stations with the artist id", () => {
    const c = card({ id: "14477737", title: "Sai Abhyankkar", subtitle: "Artist Radio", permaUrl: "https://www.jiosaavn.com/artist/sai-abhyankkar-songs/94dzZEofI94_" });
    expect(stationFor(c, "tamil")).toEqual({ type: "artist", name: "Sai Abhyankkar", artistId: "14477737", lang: "tamil" });
  });

  it("uses the featured station's own language from its permaUrl, not the user's", () => {
    const c = card({ id: "Rock", title: "Rock", subtitle: "English Radio", permaUrl: "https://www.saavn.com/s/radio/english-featured-station/Rock" });
    expect(stationFor(c, "tamil")).toEqual({ type: "featured", name: "Rock", lang: "english" });
  });

  it("falls back to the subtitle language, then the user's language", () => {
    expect(stationFor(card({ title: "Madras Melodies", subtitle: "Tamil Radio" }), "hindi")).toEqual({ type: "featured", name: "Madras Melodies", lang: "tamil" });
    expect(stationFor(card({ title: "Mystery" }), "hindi")).toEqual({ type: "featured", name: "Mystery", lang: "hindi" });
    expect(stationFor(card({ title: "Mystery" }))).toEqual({ type: "featured", name: "Mystery" });
  });
});
