// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, render, screen } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import I18nProvider from "../i18n/I18nProvider";
import DevV3VisualPreview from "./DevV3VisualPreview";

vi.mock("../components/accidents/V3AccidentIntakeWizard", () => ({
  default: ({ preview }: { preview: { initialStep: number } }) => <p>Production wizard stage {preview.initialStep}</p>,
}));

function renderPreview(entry: string) {
  return render(<I18nProvider><MemoryRouter initialEntries={[entry]}><Routes><Route path="/__dev/fnol-v3-preview" element={<DevV3VisualPreview />} /><Route path="/login" element={<p>Login</p>} /></Routes></MemoryRouter></I18nProvider>);
}

describe("DevV3VisualPreview", () => {
  afterEach(() => {
    cleanup();
    vi.unstubAllEnvs();
  });

  it("requires the explicit preview query gate", () => {
    vi.stubEnv("DEV", true);
    renderPreview("/__dev/fnol-v3-preview");
    expect(screen.getByText("Login")).toBeTruthy();
  });

  it("renders the actual wizard entry with deterministic stage data", () => {
    vi.stubEnv("DEV", true);
    renderPreview("/__dev/fnol-v3-preview?v3Preview=1&stage=4");
    expect(screen.getByText("Development-only V3 visual preview")).toBeTruthy();
    expect(screen.getByText("Production wizard stage 4")).toBeTruthy();
  });
});
