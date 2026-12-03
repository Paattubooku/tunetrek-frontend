import type { StationReq } from "@/lib/api/queries";
import { type Card, cardTitle } from "@/lib/api/types";

const str = (c: Card, k: "subtitle" | "permaUrl"): string => (k in c ? String((c as Record<string, unknown>)[k] ?? "") : "");

/**
 * How JioSaavn starts a station from a card:
 * - Artist stations ("Artist Radio", permaUrl /artist/…, id = artist id): webradio.createArtistStation by artist name,
 *   in the listener's languages (`prefLang` may be a comma list; the API sends them as JioSaavn's language cookie).
 * - Featured stations ("Tamil Radio", permaUrl /radio/tamil-featured-station/…): webradio.createFeaturedStation
 *   by name in the station's *own* language. Any other language returns an empty station.
 */
export function stationFor(c: Card, prefLang?: string): StationReq {
  const name = cardTitle(c);
  const sub = str(c, "subtitle");
  const url = str(c, "permaUrl");
  if (c.type === "artist" || /artist radio/i.test(sub) || /\/artist\//.test(url)) {
    return { type: "artist", name, ...(/^\d+$/.test(c.id) ? { artistId: c.id } : {}), ...(prefLang ? { lang: prefLang } : {}) };
  }
  const lang = /\/radio\/([a-z]+)-featured-station\//i.exec(url)?.[1] ?? /^([a-z]+) radio$/i.exec(sub.trim())?.[1] ?? prefLang;
  return { type: "featured", name, ...(lang ? { lang: lang.toLowerCase() } : {}) };
}
