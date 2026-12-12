// @vitest-environment jsdom
import { afterEach, describe, expect, it } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import I18nProvider from "../../i18n/I18nProvider";
import { PublicFooter, PublicHeader } from "./PublicLayout";

afterEach(() => { cleanup(); window.localStorage.clear(); });

function renderHeader(path: string, locale: "en" | "ar" = "en") {
  window.localStorage.setItem("sawn.locale", locale);
  return render(<I18nProvider><MemoryRouter initialEntries={[path]}><PublicHeader /></MemoryRouter></I18nProvider>);
}

describe("PublicHeader navigation", () => {
  it.each([["/", "Home"], ["/platform", "Platform"], ["/about", "About"], ["/contact", "Contact"]])("marks only %s as active", (path, label) => {
    renderHeader(path);
    expect(screen.getByRole("link", { name: label }).getAttribute("aria-current")).toBe("page");
    expect(screen.getByRole("link", { name: "Home" }).getAttribute("aria-current")).toBe(path === "/" ? "page" : null);
    expect(document.querySelectorAll(".public-nav a.active")).toHaveLength(1);
  });

  it("keeps the platform route active after language switching and in the mobile navigation", () => {
    renderHeader("/platform");
    fireEvent.click(screen.getByRole("button", { name: "العربية" }));
    expect(screen.getByRole("link", { name: "المنصة" }).getAttribute("aria-current")).toBe("page");
    fireEvent.click(screen.getByRole("button", { name: "فتح قائمة التنقل" }));
    expect(screen.getAllByRole("link", { name: "المنصة" }).every(link => link.getAttribute("aria-current") === "page")).toBe(true);
  });
});

describe("PublicFooter", () => {
  it("renders the brand, quick links and real contact routes", () => {
    render(<I18nProvider><MemoryRouter><PublicFooter /></MemoryRouter></I18nProvider>);
    expect(screen.getByRole("heading", { name: "Quick links" })).toBeTruthy();
    expect(screen.getByRole("heading", { name: "Contact the team" })).toBeTruthy();
    expect(screen.getByRole("link", { name: "sawn.claims@gmail.com" }).getAttribute("href")).toBe("mailto:sawn.claims@gmail.com");
    expect(screen.getByRole("link", { name: "Contact us" }).getAttribute("href")).toBe("/contact");
  });
});
