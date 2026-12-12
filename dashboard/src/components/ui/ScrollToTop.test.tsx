// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import ScrollToTop from "./ScrollToTop";

beforeEach(() => {
  Object.defineProperty(window, "scrollY", { configurable: true, writable: true, value: 0 });
  vi.stubGlobal("scrollTo", vi.fn());
});
afterEach(() => { cleanup(); vi.restoreAllMocks(); vi.unstubAllGlobals(); });

describe("ScrollToTop", () => {
  it("preserves the landing window threshold, appearance, label and keyboard behavior", async () => {
    const user = userEvent.setup();
    render(<ScrollToTop />);
    const button = screen.getByLabelText("العودة إلى أعلى الصفحة") as HTMLButtonElement;
    expect(button.tabIndex).toBe(-1);
    expect(button.parentElement?.className).toContain("invisible");
    expect(button.parentElement?.className).toContain("bottom-6 end-6 z-40");
    expect(button.querySelector("svg")?.getAttribute("aria-hidden")).toBe("true");
    await user.tab();
    expect(document.activeElement).not.toBe(button);
    for (const y of [399, 400]) {
      window.scrollY = y;
      fireEvent.scroll(window);
      expect(button.tabIndex).toBe(-1);
    }
    window.scrollY = 401;
    fireEvent.scroll(window);
    expect(button.tabIndex).toBe(0);
    expect(button.parentElement?.className).toContain("opacity-100");
    expect(button.className).toContain("focus-visible:outline");
    await user.tab();
    expect(document.activeElement).toBe(button);
    await user.keyboard("{Enter}");
    expect(window.scrollTo).toHaveBeenCalledWith({ top: 0, behavior: "smooth" });
  });

  it("initializes from the element, replaces listeners and never falls back from null", () => {
    const first = document.createElement("main");
    const second = document.createElement("main");
    first.scrollTop = 500;
    const firstScroll = vi.fn();
    first.scrollTo = firstScroll;
    const secondScroll = vi.fn();
    second.scrollTo = secondScroll;
    const remove = vi.spyOn(first, "removeEventListener");
    const { rerender, unmount } = render(<ScrollToTop target={first} label="Back to top" dashboard />);
    const button = screen.getByLabelText("Back to top") as HTMLButtonElement;
    expect(button.tabIndex).toBe(0);
    expect(button.parentElement?.className).toContain("z-20");
    fireEvent.click(button);
    expect(firstScroll).toHaveBeenCalledWith({ top: 0, behavior: "smooth" });
    rerender(<ScrollToTop target={second} label="Back to top" dashboard />);
    expect(remove).toHaveBeenCalledWith("scroll", expect.any(Function));
    expect(button.tabIndex).toBe(-1);
    first.scrollTop = 900;
    fireEvent.scroll(first);
    expect(button.tabIndex).toBe(-1);
    second.scrollTop = 401;
    fireEvent.scroll(second);
    fireEvent.click(button);
    expect(secondScroll).toHaveBeenCalledTimes(1);
    rerender(<ScrollToTop target={null} label="Back to top" dashboard />);
    expect(button.tabIndex).toBe(-1);
    fireEvent.click(button);
    expect(window.scrollTo).not.toHaveBeenCalled();
    const removeSecond = vi.spyOn(second, "removeEventListener");
    rerender(<ScrollToTop target={second} label="Back to top" dashboard />);
    unmount();
    expect(removeSecond).toHaveBeenCalledWith("scroll", expect.any(Function));
  });

  it.each(["window", "element"])("uses reduced motion with the %s target", (kind) => {
    vi.stubGlobal("matchMedia", vi.fn(() => ({ matches: true })));
    const element = document.createElement("main");
    element.scrollTop = 401;
    element.scrollTo = vi.fn();
    window.scrollY = 401;
    render(<ScrollToTop {...(kind === "element" ? { target: element } : {})} />);
    fireEvent.click(screen.getByLabelText("العودة إلى أعلى الصفحة"));
    expect(kind === "element" ? element.scrollTo : window.scrollTo).toHaveBeenCalledWith({ top: 0, behavior: "auto" });
  });
});
