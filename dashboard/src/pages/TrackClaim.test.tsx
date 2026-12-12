// @vitest-environment jsdom
import { describe, expect, it, vi, afterEach } from "vitest";
import { render, screen, cleanup } from "@testing-library/react";
import { MemoryRouter, Routes, Route } from "react-router-dom";
import TrackClaim from "./TrackClaim";
import I18nProvider from "../i18n/I18nProvider";

vi.mock("../api/publicTracking.service", () => ({
  getClaimByToken: vi.fn(),
  isValidTrackingToken: vi.fn(),
}));

import { getClaimByToken, isValidTrackingToken } from "../api/publicTracking.service";

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

const mockClaim = {
  claimNumber: "CLM-2026-9999",
  status: "IN_PROGRESS" as const,
  statusDescription: "المعاينة جارية",
  vehicleMake: "Toyota",
  vehicleModel: "Corolla",
  plateNumber: "123-***",
  incidentType: "اصطدام",
  incidentDate: "2026-10-01",
  timeline: [],
  createdAt: "2026-10-01T10:00:00.000Z",
  lastUpdatedAt: "2026-10-02T12:00:00.000Z",
};

describe("TrackClaim public route (P0-5, T-01, T-03)", () => {
  it("renders claim details publicly without auth when token is valid", async () => {
    vi.mocked(isValidTrackingToken).mockReturnValue(true);
    vi.mocked(getClaimByToken).mockResolvedValue(mockClaim);

    render(
      <I18nProvider>
        <MemoryRouter initialEntries={["/track/valid-token-123"]}>
          <Routes>
            <Route path="/track/:token" element={<TrackClaim />} />
          </Routes>
        </MemoryRouter>
      </I18nProvider>,
    );

    expect((await screen.findAllByText("CLM-2026-9999")).length).toBeGreaterThan(0);
    expect(screen.getByText("تتبع المطالبة")).toBeTruthy();
  });

  it("renders error state when tracking token is invalid", async () => {
    vi.mocked(isValidTrackingToken).mockReturnValue(false);

    render(
      <I18nProvider>
        <MemoryRouter initialEntries={["/track/invalid-token"]}>
          <Routes>
            <Route path="/track/:token" element={<TrackClaim />} />
          </Routes>
        </MemoryRouter>
      </I18nProvider>,
    );

    expect(
      await screen.findByText(/رابط التتبع غير صالح أو منتهي الصلاحية/),
    ).toBeTruthy();
  });
});
