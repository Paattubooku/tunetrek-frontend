import { _streamCache, prefetchStreams, streamUrls } from "./stream";

const ok = (streams: unknown[]) =>
  new Response(JSON.stringify({ streams, missing: [] }), { status: 200 });

describe("stream cache", () => {
  beforeEach(() => _streamCache.clear());
  afterEach(() => vi.restoreAllMocks());

  it("orders URLs by preferred quality, then best to worst", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValue(
      ok([
        {
          id: "a",
          urls: { "96": "u96", "160": "u160", "320": "u320" },
          durationSec: 1,
        },
      ]),
    );
    expect(await streamUrls("a", "160")).toEqual(["u160", "u320", "u96"]);
    expect(await streamUrls("a", "320")).toEqual(["u320", "u160", "u96"]);
  });

  it("batches in 20s, de-duplicates and serves repeats from cache", async () => {
    const f = vi
      .spyOn(globalThis, "fetch")
      .mockImplementation(async (input) => {
        const ids =
          new URL(String(input)).searchParams.get("ids")?.split(",") ?? [];
        return ok(
          ids.map((id) => ({ id, urls: { "320": id }, durationSec: 1 })),
        );
      });
    const ids = Array.from({ length: 25 }, (_, i) => `s${i}`);
    await prefetchStreams([...ids, "s1"]);
    expect(f).toHaveBeenCalledTimes(2);
    await prefetchStreams(ids);
    expect(f).toHaveBeenCalledTimes(2);
    expect(await streamUrls("s24", "320")).toEqual(["s24"]);
  });

  it("returns no URLs when the API has no stream", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValue(ok([]));
    expect(await streamUrls("missing", "320")).toEqual([]);
  });

  it("throws when the request never reaches the API, so the player can wait instead of skipping", async () => {
    vi.spyOn(globalThis, "fetch").mockRejectedValue(
      new TypeError("Failed to fetch"),
    );
    await expect(streamUrls("offline", "320")).rejects.toThrow(
      "Failed to fetch",
    );
  });

  it("returns no URLs when the API answers with an error", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValue(
      new Response(JSON.stringify({ title: "Bad" }), { status: 502 }),
    );
    expect(await streamUrls("broken", "320")).toEqual([]);
  });
});
