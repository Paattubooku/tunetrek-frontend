import { artCandidates } from "./art";

describe("artCandidates", () => {
  const image = { small: "s.jpg", medium: "m.jpg", large: "l.jpg" };
  it("puts the preferred size first and the rest as fallbacks", () => {
    expect(artCandidates(image, "medium")).toEqual(["m.jpg", "l.jpg", "s.jpg"]);
    expect(artCandidates(image, "small")).toEqual(["s.jpg", "m.jpg", "l.jpg"]);
  });
  it("skips empty and duplicate URLs", () => {
    expect(artCandidates({ small: "a.jpg", medium: "a.jpg", large: "" }, "large")).toEqual(["a.jpg"]);
    expect(artCandidates(undefined, "large")).toEqual([]);
  });
});
