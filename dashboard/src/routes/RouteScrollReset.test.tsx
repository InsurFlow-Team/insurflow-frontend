// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, useNavigate } from "react-router-dom";
import RouteScrollReset from "./RouteScrollReset";

function Probe() {
  const navigate = useNavigate();
  return (
    <div>
      <button type="button" onClick={() => navigate("/second")}>
        second
      </button>
      <button type="button" onClick={() => navigate("/first#section")}>
        hash
      </button>
    </div>
  );
}

describe("RouteScrollReset", () => {
  beforeEach(() => {
    vi.stubGlobal("scrollTo", vi.fn());
    Object.defineProperty(window.HTMLElement.prototype, "scrollIntoView", {
      configurable: true,
      value: vi.fn(),
    });
  });

  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
    delete (window.HTMLElement.prototype as { scrollIntoView?: unknown }).scrollIntoView;
  });

  it("returns to the top on path navigation and honors hashes", async () => {
    const user = userEvent.setup();
    render(
      <MemoryRouter initialEntries={["/first"]}>
        <RouteScrollReset />
        <Probe />
        <div id="section" />
      </MemoryRouter>,
    );

    expect(window.scrollTo).toHaveBeenCalledWith({
      top: 0,
      left: 0,
      behavior: "instant",
    });

    vi.mocked(window.scrollTo).mockClear();
    await user.click(screen.getByRole("button", { name: "second" }));
    expect(window.scrollTo).toHaveBeenCalledWith({
      top: 0,
      left: 0,
      behavior: "instant",
    });

    vi.mocked(window.scrollTo).mockClear();
    await user.click(screen.getByRole("button", { name: "hash" }));
    expect(window.scrollTo).not.toHaveBeenCalled();
    expect(document.getElementById("section")?.scrollIntoView).toHaveBeenCalledWith({
      behavior: "smooth",
      block: "start",
    });
  });
});
