// @vitest-environment jsdom
import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import I18nProvider from "../../i18n/I18nProvider";
import AcceptanceWindow from "./AcceptanceWindow";

describe("AcceptanceWindow", () => {
  it("uses backend expiration as authoritative", () => {
    render(<I18nProvider><AcceptanceWindow dueAt="2099-01-01T00:00:00.000Z" expired /></I18nProvider>);
    expect(screen.getByText("انتهت مهلة القبول")).toBeTruthy();
  });

  it("shows a presentation countdown when the backend has not marked it expired", () => {
    render(<I18nProvider><AcceptanceWindow dueAt="2099-01-01T00:00:00.000Z" expired={false} /></I18nProvider>);
    expect(screen.getByText(/مهلة القبول المتبقية/)).toBeTruthy();
  });
});
