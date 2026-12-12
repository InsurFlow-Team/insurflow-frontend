// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import DispatchPanel from "./DispatchPanel";
import I18nProvider from "../../i18n/I18nProvider";
import { translate } from "../../i18n";
import { calculateDistanceKm } from "../../utils/arrivalTracking";
import type { ClaimSummary, FieldAdjuster, UserSummary } from "../../types";

function makeClaim(
  overrides: Partial<ClaimSummary> & { claimNumber: string },
): ClaimSummary {
  return {
    id: `id-${overrides.claimNumber}`,
    status: "NEW",
    customerName: "Ahmed Ibrahim",
    initialPlateNumber: "ABC-1234",
    createdAt: "2026-09-10T10:00:00.000Z",
    ...overrides,
  };
}

const LOCATED_CLAIM = makeClaim({
  claimNumber: "CLM-PIN-1",
  incidentCoordinates: { latitude: 21.4, longitude: 39.1 },
});

const UNLOCATED_CLAIM = makeClaim({
  claimNumber: "CLM-NO-PIN",
  incidentCoordinates: null,
});

function makeAdjuster(
  overrides: Partial<FieldAdjuster> & {
    id: string;
    name: string;
    employeeCode: string;
  },
): FieldAdjuster {
  return {
    role: "FIELD_ADJUSTER",
    organizationId: "org-1",
    organizationName: "InsurFlow",
    status: "ACTIVE",
    availability: "AVAILABLE",
    activeTasksCount: 0,
    capacityLimit: 3,
    location: null,
    distanceKm: null,
    ...overrides,
  };
}

const NEAR = makeAdjuster({
  id: "adj-near",
  name: "Faris",
  employeeCode: "FA-003",
  location: { latitude: 21.5, longitude: 39.2 },
  distanceKm: 1.5,
});
const FAR = makeAdjuster({
  id: "adj-far",
  name: "Aya",
  employeeCode: "FA-001",
  location: { latitude: 25.0, longitude: 45.0 },
  distanceKm: 12.3,
});

const ASSIGNED_TO: UserSummary = {
  id: "adj-near",
  name: "Faris",
  employeeCode: "FA-003",
};

interface PanelOptions {
  claim: ClaimSummary;
  adjusters?: FieldAdjuster[];
  adjustersLoading?: boolean;
  canAssign?: boolean;
  locale?: "en" | "ar";
}

function renderPanel({
  claim,
  adjusters = [FAR, NEAR],
  adjustersLoading = false,
  canAssign = true,
  locale = "en",
}: PanelOptions) {
  if (locale === "ar") window.localStorage.setItem("sawn.locale", "ar");
  return render(
    <MemoryRouter>
      <I18nProvider>
        <DispatchPanel
          claim={claim}
          adjusters={adjusters}
          adjustersLoading={adjustersLoading}
          canAssign={canAssign}
          onAssign={vi.fn()}
        />
      </I18nProvider>
    </MemoryRouter>,
  );
}

afterEach(() => {
  cleanup();
  window.localStorage.clear();
  document.documentElement.dir = "ltr";
  document.documentElement.lang = "en";
});

describe("DispatchPanel coordinate-aware proximity display", () => {
  it("shows no nearest recommendation, distance or proximity sorting without claim coordinates", () => {
    renderPanel({ claim: UNLOCATED_CLAIM, adjustersLoading: true });

    expect(screen.queryByText(/Nearest Adjuster/)).toBeNull();
    expect(screen.queryByText(/\d+\.\d{2} km/)).toBeNull();
    expect(screen.queryByText("Sorting by proximity...")).toBeNull();

    expect(screen.getByText("Incident coordinates unavailable")).toBeTruthy();

    const assignButton = screen.getByRole("button", {
      name: "Assign Field Adjuster",
    }) as HTMLButtonElement;
    expect(assignButton.disabled).toBe(false);
  });

  it("recommends the nearest adjuster with distances when the claim has coordinates", () => {
    renderPanel({ claim: LOCATED_CLAIM });

    expect(screen.getByText("Nearest Adjuster:")).toBeTruthy();
    expect(screen.getByText(/FA-003\) · 1\.50 km/)).toBeTruthy();
    expect(screen.queryByText("Incident coordinates unavailable")).toBeNull();
  });

  it("shows the assigned adjuster's distance to the accident while coordinates exist", () => {
    const assigned = makeClaim({
      claimNumber: "CLM-ASGN",
      status: "ASSIGNED",
      incidentCoordinates: { latitude: 21.4, longitude: 39.1 },
      assignedTo: ASSIGNED_TO,
    });
    renderPanel({ claim: assigned, adjusters: [NEAR] });

    const expected = calculateDistanceKm(
      { latitude: 21.5, longitude: 39.2 },
      { latitude: 21.4, longitude: 39.1 },
    ).toFixed(1);
    expect(screen.getByText(`${expected} كم`)).toBeTruthy();
  });

  it("never presents a distance-to-accident for a coordinate-less claim, even from the backend fallback", () => {
    const assigned = makeClaim({
      claimNumber: "CLM-ASGN-NO-PIN",
      status: "ASSIGNED",
      incidentCoordinates: null,
      assignedTo: ASSIGNED_TO,
    });
    renderPanel({ claim: assigned, adjusters: [NEAR] });

    expect(screen.queryByText(/\d+\.\d+ كم/)).toBeNull();
    expect(
      screen.getByText("الموقع المباشر غير متوفر للمعاين حالياً"),
    ).toBeTruthy();
  });

  it("does not offer reassignment controls for an active assignment", () => {
    const assigned = makeClaim({
      claimNumber: "CLM-ACTIVE",
      status: "ASSIGNED",
      incidentCoordinates: { latitude: 21.4, longitude: 39.1 },
      assignedTo: ASSIGNED_TO,
    });
    renderPanel({ claim: assigned, adjusters: [NEAR] });

    expect(screen.queryByText("إعادة الإسناد")).toBeNull();
    expect(screen.queryByText("إعادة التوجيه لمعاين آخر")).toBeNull();
  });

  it("localizes the nearest recommendation in Arabic and omits it without coordinates (RTL)", () => {
    renderPanel({ claim: LOCATED_CLAIM, locale: "ar" });
    expect(document.documentElement.dir).toBe("rtl");
    expect(
      screen.getByText(`${translate("ar", "map.nearestAdjuster")}:`),
    ).toBeTruthy();

    cleanup();
    renderPanel({ claim: UNLOCATED_CLAIM, locale: "ar" });
    expect(
      screen.queryByText(new RegExp(translate("ar", "map.nearestAdjuster"))),
    ).toBeNull();
    expect(
      screen.getByText(translate("ar", "map.noCoordinates")),
    ).toBeTruthy();
  });
});
