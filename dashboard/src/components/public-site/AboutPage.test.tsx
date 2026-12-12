// @vitest-environment jsdom
import { afterEach, describe, expect, it } from "vitest";
import { cleanup, render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import I18nProvider from "../../i18n/I18nProvider";
import { AboutPage } from "./PublicPages";

afterEach(() => { cleanup(); window.localStorage.clear(); });

function renderAbout(locale: "en" | "ar" = "en") {
  window.localStorage.setItem("sawn.locale", locale);
  return render(<I18nProvider><MemoryRouter initialEntries={["/about"]}><AboutPage /></MemoryRouter></I18nProvider>);
}

describe("AboutPage", () => {
  it("renders the compact English project narrative without a CTA or imagery", () => {
    renderAbout();
    expect(screen.getByRole("heading", { level: 1, name: "Improving the insurance claims experience" })).toBeTruthy();
    expect(screen.getByRole("heading", { level: 2, name: "Why SAWN?" })).toBeTruthy();
    expect(document.querySelector(".about-page img")).toBeNull();
    expect(document.querySelector(".about-page .public-cta")).toBeNull();
    expect(document.querySelectorAll(".about-principles article")).toHaveLength(3);
  });

  it("renders the approved Arabic copy", () => {
    renderAbout("ar");
    expect(screen.getByRole("heading", { level: 1, name: "نطور تجربة إدارة مطالبات التأمين" })).toBeTruthy();
    expect(screen.getByText("لماذا صَوْن؟")).toBeTruthy();
    expect(screen.getByText("تبسيط إدارة المطالبات وتنظيم إجراءاتها.")).toBeTruthy();
  });
});
