import { boost } from "@/hooks/use-art-color";
import { cardHref } from "@/hooks/use-play";
import { cardSubtitle, cardTitle, img } from "@/lib/api/types";
import { song } from "@/test/fixtures";
import { strength } from "./password";
import { clearRecentSearches, pushRecentSearch, recentSearches } from "./recent-searches";
import { formatCount, formatDuration, greeting, totalDuration } from "./utils";

describe("format helpers", () => {
  it("formats durations", () => {
    expect(formatDuration(0)).toBe("0:00");
    expect(formatDuration(null)).toBe("0:00");
    expect(formatDuration(65)).toBe("1:05");
    expect(formatDuration(3725)).toBe("1:02:05");
  });
  it("totals durations", () => {
    expect(totalDuration([600, 300, null])).toBe("15 min");
    expect(totalDuration([3600, 1800])).toBe("1 hr 30 min");
  });
  it("compacts counts", () => {
    expect(formatCount(0)).toBe("0");
    expect(formatCount(1500)).toMatch(/1\.5\s?K/i);
  });
  it("greets by time of day", () => {
    expect(greeting(new Date(2026, 0, 1, 9))).toBe("Good morning");
    expect(greeting(new Date(2026, 0, 1, 14))).toBe("Good afternoon");
    expect(greeting(new Date(2026, 0, 1, 20))).toBe("Good evening");
    expect(greeting(new Date(2026, 0, 1, 2))).toBe("Late night vibes");
  });
});

describe("card helpers", () => {
  it("builds titles, subtitles, links and image fallbacks", () => {
    const s = song("1");
    expect(cardTitle(s)).toBe("Song 1");
    expect(cardSubtitle(s)).toBe("Artist 1");
    expect(cardHref(s)).toBe("/song/1");
    expect(cardHref({ ...s, type: "radio_station" } as never)).toBeNull();
    expect(img({ small: "", medium: "m", large: "" }, "small")).toBe("m");
  });
});

describe("password strength", () => {
  it("scores 0–4", () => {
    expect(strength("abc")).toBe(0);
    expect(strength("abcdefgh")).toBe(1);
    expect(strength("Abcdefgh1234")).toBe(3);
    expect(strength("Abcdefgh12$4")).toBe(4);
  });
});

describe("artwork colour boost", () => {
  it("lifts dark colours and tames near-white ones", () => {
    expect(Math.max(...boost([10, 20, 30]))).toBe(90);
    expect(boost([250, 250, 250])).toEqual([213, 213, 213]);
    expect(boost([200, 50, 80])).toEqual([200, 50, 80]);
  });
});

describe("recent searches", () => {
  it("keeps the newest 8, de-duplicated case-insensitively", () => {
    clearRecentSearches();
    for (let i = 0; i < 10; i++) pushRecentSearch(`q${i}`);
    pushRecentSearch("Q9");
    pushRecentSearch("x");
    const r = recentSearches();
    expect(r).toHaveLength(8);
    expect(r[0]).toBe("Q9");
    expect(r.filter((x) => x.toLowerCase() === "q9")).toHaveLength(1);
  });
});
