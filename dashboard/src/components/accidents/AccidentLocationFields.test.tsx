// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import I18nProvider from "../../i18n/I18nProvider";
import AccidentLocationFields from "./AccidentLocationFields";

vi.mock("../claim-form/LocationMapPicker", () => ({
  default: ({ onSelect }: { onSelect: (latitude: number, longitude: number) => void }) => (
    <button type="button" onClick={() => onSelect(0, 35.2)}>Place map pin</button>
  ),
}));

afterEach(() => {
  cleanup();
  window.localStorage.clear();
  document.documentElement.dir = "ltr";
  document.documentElement.lang = "en";
});

describe("AccidentLocationFields required map pin", () => {
  it("uses clear English required-pin copy and confirms only map-picker selection", () => {
    const onChange = vi.fn();
    render(
      <I18nProvider>
        <AccidentLocationFields
          location={{ description: "", latitude: "", longitude: "" }}
          onChange={onChange}
        />
      </I18nProvider>,
    );

    expect(screen.getByText("A map pin is required before registration and dispatch.")).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Select required map pin" }));
    fireEvent.click(screen.getByRole("button", { name: "Place map pin" }));
    expect(onChange).toHaveBeenCalledWith({
      latitude: "0",
      longitude: "35.2",
      pinConfirmed: true,
    });
  });

  it("warns English users when a legacy draft has coordinates without confirmation", () => {
    render(
      <I18nProvider>
        <AccidentLocationFields
          location={{ description: "Saved", latitude: "31.9", longitude: "35.2" }}
          onChange={vi.fn()}
        />
      </I18nProvider>,
    );
    expect(
      screen.getByText("Saved coordinates must be confirmed by selecting the map pin."),
    ).toBeTruthy();
  });

  it("uses Arabic required-pin copy in RTL", () => {
    window.localStorage.setItem("sawn.locale", "ar");
    render(
      <I18nProvider>
        <AccidentLocationFields
          location={{ description: "", latitude: "", longitude: "" }}
          onChange={vi.fn()}
        />
      </I18nProvider>,
    );
    expect(document.documentElement.dir).toBe("rtl");
    expect(screen.getByText("تحديد دبوس على الخريطة إلزامي قبل تسجيل البلاغ وتوجيه المعاين.")).toBeTruthy();
  });
});
