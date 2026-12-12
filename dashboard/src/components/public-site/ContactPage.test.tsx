// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import I18nProvider from "../../i18n/I18nProvider";
import { ContactPage } from "./PublicPages";

afterEach(() => { cleanup(); window.localStorage.clear(); vi.unstubAllGlobals(); });

function renderContact(path = "/contact", locale: "en" | "ar" = "en") {
  window.localStorage.setItem("sawn.locale", locale);
  return render(<I18nProvider><MemoryRouter initialEntries={[path]}><ContactPage /></MemoryRouter></I18nProvider>);
}

function completeForm() {
  fireEvent.change(document.querySelector<HTMLInputElement>("[name=fullName]")!, { target: { value: "Amina Ali" } });
  fireEvent.change(document.querySelector<HTMLInputElement>("[name=company]")!, { target: { value: "SAWN Co" } });
  fireEvent.change(document.querySelector<HTMLInputElement>("[name=email]")!, { target: { value: "amina@example.com" } });
  fireEvent.change(document.querySelector<HTMLSelectElement>("[name=reason]")!, { target: { value: "general" } });
  fireEvent.change(document.querySelector<HTMLTextAreaElement>("[name=message]")!, { target: { value: "Please contact me." } });
}

describe("ContactPage", () => {
  it("validates required fields and email before submitting", () => {
    const fetchMock = vi.fn(); vi.stubGlobal("fetch", fetchMock); renderContact();
    fireEvent.click(screen.getByRole("button", { name: "Send message" }));
    expect(screen.getAllByText("Please complete all required fields.").length).toBeGreaterThan(0);
    expect(fetchMock).not.toHaveBeenCalled();
    fireEvent.change(document.querySelector<HTMLInputElement>("[name=email]")!, { target: { value: "invalid" } });
    fireEvent.click(screen.getByRole("button", { name: "Send message" }));
    expect(screen.getByText("Enter a valid email address.")).toBeTruthy();
  });

  it("submits Formspree data once and clears only after success", async () => {
    const fetchMock = vi.fn().mockResolvedValue({ ok: true }); vi.stubGlobal("fetch", fetchMock); renderContact(); completeForm();
    fireEvent.submit(screen.getByRole("button", { name: "Send message" }).closest("form")!);
    await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(1));
    expect(fetchMock).toHaveBeenCalledWith("https://formspree.io/f/xnpdkege", expect.objectContaining({ method: "POST", headers: expect.objectContaining({ Accept: "application/json" }) }));
    expect(JSON.parse(fetchMock.mock.calls[0][1].body).language).toBe("en");
    expect((await screen.findByRole("status")).textContent).toContain("Your message has been sent successfully");
    expect(document.querySelector<HTMLInputElement>("[name=fullName]")!.value).toBe("");
  });

  it("keeps values after a failed submission and prevents duplicates while pending", async () => {
    let resolve!: (response: { ok: boolean }) => void; const fetchMock = vi.fn().mockImplementation(() => new Promise(response => { resolve = response; })); vi.stubGlobal("fetch", fetchMock); renderContact(); completeForm();
    const form = screen.getByRole("button", { name: "Send message" }).closest("form")!;
    fireEvent.submit(form); fireEvent.submit(form);
    expect(fetchMock).toHaveBeenCalledTimes(1); expect((screen.getByRole("button", { name: "Sending..." }) as HTMLButtonElement).disabled).toBe(true);
    resolve({ ok: false });
    expect((await screen.findByRole("alert")).textContent).toContain("Your message could not be sent");
    expect(document.querySelector<HTMLInputElement>("[name=fullName]")!.value).toBe("Amina Ali");
  });

  it("preselects the demo reason from the query string and renders Arabic", () => {
    renderContact("/contact?reason=demo", "ar");
    expect(document.querySelector<HTMLSelectElement>("[name=reason]")!.value).toBe("demo");
    expect(screen.getByRole("heading", { level: 1, name: "تواصل معنا" })).toBeTruthy();
  });
});
