import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { RevealText } from "./RevealText";

describe("RevealText", () => {
  it("keeps the full title for screen readers and splits words for the animation", () => {
    render(<RevealText as="h1" onLoad text="Good evening, friend" />);
    const h = screen.getByRole("heading", { level: 1, name: "Good evening, friend" });
    expect(h.textContent).toBe("Good evening, friend");
    expect(h.querySelectorAll(".inline-block")).toHaveLength(3);
  });
});
