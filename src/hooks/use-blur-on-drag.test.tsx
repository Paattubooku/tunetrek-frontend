import { fireEvent, render } from "@testing-library/react";
import { useRef } from "react";
import { useBlurOnDrag } from "./use-blur-on-drag";

function Field() {
  const ref = useRef<HTMLInputElement>(null);
  useBlurOnDrag(ref);
  return (
    <>
      <input ref={ref} aria-label="q" />
      <div data-testid="list" />
    </>
  );
}

const drag = (el: Element, from: number, to: number) => {
  fireEvent.touchStart(el, { touches: [{ clientX: 0, clientY: from }] });
  fireEvent.touchMove(el, { touches: [{ clientX: 0, clientY: to }] });
};

describe("useBlurOnDrag", () => {
  it("blurs the focused field when the page is dragged", () => {
    const { getByLabelText, getByTestId } = render(<Field />);
    const input = getByLabelText("q");
    input.focus();
    drag(getByTestId("list"), 300, 260);
    expect(document.activeElement).not.toBe(input);
  });

  it("ignores a tap or tiny movement", () => {
    const { getByLabelText, getByTestId } = render(<Field />);
    const input = getByLabelText("q");
    input.focus();
    drag(getByTestId("list"), 300, 295);
    expect(document.activeElement).toBe(input);
  });

  it("ignores drags that start on the field itself", () => {
    const { getByLabelText } = render(<Field />);
    const input = getByLabelText("q");
    input.focus();
    drag(input, 300, 200);
    expect(document.activeElement).toBe(input);
  });
});
