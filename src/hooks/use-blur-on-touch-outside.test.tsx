import { fireEvent, render } from "@testing-library/react";
import { useRef } from "react";
import { useBlurOnTouchOutside } from "./use-blur-on-touch-outside";

function Box() {
  const field = useRef<HTMLInputElement>(null);
  const box = useRef<HTMLDivElement>(null);
  useBlurOnTouchOutside(field, box);
  return (
    <>
      <div ref={box}>
        <input ref={field} aria-label="q" />
        <button type="button">clear</button>
      </div>
      <div data-testid="list" />
    </>
  );
}

const touch = (el: Element) => fireEvent.touchStart(el, { touches: [{ clientX: 0, clientY: 0 }] });

describe("useBlurOnTouchOutside", () => {
  it("blurs the field on a touch outside the box (tap or start of a scroll)", () => {
    const { getByLabelText, getByTestId } = render(<Box />);
    const input = getByLabelText("q");
    input.focus();
    touch(getByTestId("list"));
    expect(document.activeElement).not.toBe(input);
  });

  it("keeps focus for touches on the field or inside the box", () => {
    const { getByLabelText, getByText } = render(<Box />);
    const input = getByLabelText("q");
    input.focus();
    touch(input);
    touch(getByText("clear"));
    expect(document.activeElement).toBe(input);
  });

  it("does nothing when the field is not focused", () => {
    const { getByLabelText, getByTestId } = render(<Box />);
    const other = document.createElement("input");
    document.body.append(other);
    other.focus();
    touch(getByTestId("list"));
    expect(document.activeElement).toBe(other);
    expect(getByLabelText("q")).not.toBe(document.activeElement);
    other.remove();
  });
});
