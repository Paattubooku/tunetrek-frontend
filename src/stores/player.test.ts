import { song } from "@/test/fixtures";
import { current, usePlayer } from "./player";

const ids = () => usePlayer.getState().queue.map((s) => s.id);
const cur = () => current(usePlayer.getState())?.id;

beforeEach(() => {
  localStorage.clear();
  usePlayer.setState({ queue: [], index: 0, original: null, isPlaying: false, shuffle: false, repeat: "off", position: 0, stationId: null, source: null });
});

describe("player store", () => {
  const list = ["a", "b", "c", "d"].map((x) => song(x));

  it("plays a list from a start index", () => {
    usePlayer.getState().playList(list, 2, { kind: "album", id: "x" });
    expect(cur()).toBe("c");
    expect(usePlayer.getState().isPlaying).toBe(true);
    expect(usePlayer.getState().source?.id).toBe("x");
  });

  it("next/prev walk the queue and stop at the end without repeat", () => {
    const p = usePlayer.getState();
    p.playList(list, 3);
    p.next();
    expect(usePlayer.getState().isPlaying).toBe(false);
    expect(cur()).toBe("d");
    p.prev();
    expect(cur()).toBe("c");
  });

  it("prev restarts the song after 3 seconds", () => {
    const p = usePlayer.getState();
    p.playList(list, 2);
    p.setProgress(42);
    p.prev();
    expect(cur()).toBe("c");
    expect(usePlayer.getState().position).toBe(0);
  });

  it("repeat all wraps; repeat one repeats on auto-advance only", () => {
    const p = usePlayer.getState();
    p.playList(list, 3);
    p.cycleRepeat(); // all
    p.next();
    expect(cur()).toBe("a");
    p.cycleRepeat(); // one
    p.next(true);
    expect(cur()).toBe("a");
    p.next();
    expect(cur()).toBe("b");
    p.cycleRepeat();
    expect(usePlayer.getState().repeat).toBe("off");
  });

  it("shuffle keeps the current song first and restores the original order", () => {
    const p = usePlayer.getState();
    p.playList(list, 1);
    p.toggleShuffle();
    expect(cur()).toBe("b");
    expect(usePlayer.getState().index).toBe(0);
    expect([...ids()].sort()).toEqual(["a", "b", "c", "d"]);
    p.toggleShuffle();
    expect(ids()).toEqual(["a", "b", "c", "d"]);
    expect(cur()).toBe("b");
  });

  it("addNext inserts after the current track without duplicates", () => {
    const p = usePlayer.getState();
    p.playList(list, 0);
    p.addNext(song("d"));
    expect(ids()).toEqual(["a", "d", "b", "c"]);
    expect(cur()).toBe("a");
  });

  it("addToQueue appends only new songs; starts playback on an empty queue", () => {
    const p = usePlayer.getState();
    p.addToQueue([song("x")]);
    expect(cur()).toBe("x");
    expect(usePlayer.getState().isPlaying).toBe(true);
    p.addToQueue([song("x"), song("y")]);
    expect(ids()).toEqual(["x", "y"]);
  });

  it("move and removeAt keep the current song selected", () => {
    const p = usePlayer.getState();
    p.playList(list, 1);
    p.move(3, 0);
    expect(ids()).toEqual(["d", "a", "b", "c"]);
    expect(cur()).toBe("b");
    p.removeAt(0);
    expect(cur()).toBe("b");
    p.removeAt(usePlayer.getState().index); // can't remove the playing song
    expect(cur()).toBe("b");
  });

  it("playSong jumps to a queued song or inserts it next", () => {
    const p = usePlayer.getState();
    p.playList(list, 0);
    p.playSong(song("c"));
    expect(cur()).toBe("c");
    p.playSong(song("z"));
    expect(ids()).toEqual(["a", "b", "c", "z", "d"]);
    expect(cur()).toBe("z");
  });

  it("clearUpcoming drops everything after the current song", () => {
    const p = usePlayer.getState();
    p.playList(list, 1);
    p.clearUpcoming();
    expect(ids()).toEqual(["a", "b"]);
  });

  it("clamps volume and unmutes on change", () => {
    const p = usePlayer.getState();
    p.toggleMute();
    p.setVolume(2);
    expect(usePlayer.getState().volume).toBe(1);
    expect(usePlayer.getState().muted).toBe(false);
  });
});

describe("startRadioAfterCurrent", () => {
  it("keeps the current song playing and replaces the rest of the queue with radio, deduped", () => {
    const a = song("a"), b = song("b"), c = song("c"), d = song("d");
    usePlayer.getState().playList([d, a, b], 1);
    usePlayer.getState().setProgress(42);
    usePlayer.getState().startRadioAfterCurrent([a, c, d, c], { kind: "radio", id: "x" }, "st1");
    const s = usePlayer.getState();
    expect(s.queue.map((x) => x.id)).toEqual(["a", "c", "d"]);
    expect(s.index).toBe(0);
    expect(s.position).toBe(42);
    expect(s.stationId).toBe("st1");
  });
});

describe("seeking", () => {
  it("progress reports never request a seek; explicit seeks and restarts do", () => {
    usePlayer.getState().playList([song("a"), song("b")], 0);
    const id0 = usePlayer.getState().seekId;
    usePlayer.getState().setProgress(30, 200);
    usePlayer.getState().addToQueue([song("c")]);
    expect(usePlayer.getState().seekId).toBe(id0);
    usePlayer.getState().seekTo(90);
    expect(usePlayer.getState()).toMatchObject({ position: 90, seekId: id0 + 1 });
    usePlayer.getState().prev(); // position > 3 → restart
    expect(usePlayer.getState()).toMatchObject({ position: 0, seekId: id0 + 2 });
  });
});
