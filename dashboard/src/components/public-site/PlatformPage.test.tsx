// @vitest-environment jsdom
import { afterEach, describe, expect, it } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import I18nProvider from "../../i18n/I18nProvider";
import { PlatformPage } from "./PublicPages";

afterEach(() => { cleanup(); window.localStorage.clear(); });

function renderPlatform(locale: "en" | "ar" = "en") {
  window.localStorage.setItem("sawn.locale", locale);
  return render(<I18nProvider><MemoryRouter initialEntries={["/platform"]}><PlatformPage /></MemoryRouter></I18nProvider>);
}

describe("PlatformPage", () => {
  it("renders the product hero, working CTAs and the independent incident relationship", () => {
    renderPlatform();
    expect(screen.getByRole("heading", { level: 1, name: "An integrated platform for motor claims management" })).toBeTruthy();
    expect(screen.getAllByRole("link", { name: "Request a Demo" }).every(link => link.getAttribute("href") === "/contact?reason=demo")).toBe(true);
    expect(screen.getByRole("link", { name: "Explore Platform Capabilities" }).getAttribute("href")).toBe("#capabilities");
    expect(screen.getByText("From incident registration to claim review")).toBeTruthy();
    expect(screen.getByText(/Incident registration is independent of claim creation/i)).toBeTruthy();
    expect(document.querySelector('.platform-editorial__row--office img')?.getAttribute("src")).toBe("/images/platform/office-field-integration.webp");
    expect(document.querySelector(".platform-final-cta")).toBeNull();
  });

  it("updates the capability explorer through its accessible tabs", () => {
    renderPlatform("ar");
    const assessment = screen.getByRole("tab", { name: "المعاينة وتوثيق الأضرار" });
    fireEvent.click(assessment);
    expect(assessment.getAttribute("aria-selected")).toBe("true");
    expect(screen.getByRole("tabpanel").textContent).toContain("توثيق أعمال المعاينة والأدلة الداعمة");
    expect(screen.getByRole("tabpanel").querySelector("img")).toBeNull();
    expect(screen.getByRole("tabpanel").querySelector("svg")).toBeTruthy();
  });
});
