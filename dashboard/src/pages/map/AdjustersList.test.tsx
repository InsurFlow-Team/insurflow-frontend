// @vitest-environment jsdom
import { afterEach, describe, expect, it } from "vitest";
import { cleanup, render, screen } from "@testing-library/react";
import AdjustersList from "./AdjustersList";
import I18nProvider from "../../i18n/I18nProvider";
import { translate } from "../../i18n";
import type { FieldAdjuster } from "../../types";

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

const FAR = makeAdjuster({
  id: "adj-far",
  name: "Aya",
  employeeCode: "FA-001",
  distanceKm: 12.3,
});
const NEAR = makeAdjuster({
  id: "adj-near",
  name: "Faris",
  employeeCode: "FA-003",
  distanceKm: 1.5,
});
const NO_DISTANCE = makeAdjuster({
  id: "adj-none",
  name: "Basil",
  employeeCode: "FA-004",
});
const ADJUSTERS = [FAR, NEAR, NO_DISTANCE];

interface ListOptions {
  hasClaimCoordinates: boolean;
  loading?: boolean;
  demo?: boolean;
  locale?: "en" | "ar";
}

function renderList({
  hasClaimCoordinates,
  loading = false,
  demo,
  locale = "en",
}: ListOptions) {
  if (locale === "ar") window.localStorage.setItem("sawn.locale", "ar");
  return render(
    <I18nProvider>
      <AdjustersList
        adjusters={ADJUSTERS}
        loading={loading}
        demo={demo}
        hasClaimCoordinates={hasClaimCoordinates}
      />
    </I18nProvider>,
  );
}

const rowOrder = () =>
  screen
    .getAllByText(/FA-00\d/)
    .map((element) => element.textContent?.match(/FA-\d+/)?.[0]);

afterEach(() => {
  cleanup();
  window.localStorage.clear();
  document.documentElement.dir = "ltr";
  document.documentElement.lang = "en";
});

describe("AdjustersList coordinate-aware proximity display", () => {
  it("keeps backend order with no proximity language or distances when the claim has no coordinates", () => {
    renderList({ hasClaimCoordinates: false, loading: true });

    expect(screen.queryByText("Sorting by proximity...")).toBeNull();
    expect(screen.queryByText(/\d+\.\d{2} km/)).toBeNull();
    expect(screen.queryByText("Location unavailable")).toBeNull();
    expect(rowOrder()).toEqual(["FA-001", "FA-003", "FA-004"]);
  });

  it("shows proximity sorting and distances only while claim coordinates exist", () => {
    renderList({ hasClaimCoordinates: true, loading: true });
    expect(screen.getByText("Sorting by proximity...")).toBeTruthy();

    cleanup();
    renderList({ hasClaimCoordinates: true });
    expect(screen.queryByText("Sorting by proximity...")).toBeNull();
    expect(rowOrder()).toEqual(["FA-003", "FA-001", "FA-004"]);
    expect(screen.getByText("1.50 km")).toBeTruthy();
    expect(screen.getByText("12.30 km")).toBeTruthy();
    expect(screen.getByText("Location unavailable")).toBeTruthy();
  });

  it("preserves DEMO marking with coordinates and hides simulated distances without them", () => {
    renderList({ hasClaimCoordinates: false, demo: true });
    expect(screen.getByText("DEMO")).toBeTruthy();
    expect(screen.queryByText(/\d+\.\d{2} km/)).toBeNull();

    cleanup();
    renderList({ hasClaimCoordinates: true, demo: true });
    expect(screen.getByText("DEMO")).toBeTruthy();
    expect(screen.getByText("1.50 km · DEMO")).toBeTruthy();
    expect(screen.getByText("12.30 km · DEMO")).toBeTruthy();
  });

  it("localizes the proximity label and distance-unavailable state in Arabic (RTL)", () => {
    renderList({ hasClaimCoordinates: true, loading: true, locale: "ar" });
    expect(document.documentElement.dir).toBe("rtl");
    expect(
      screen.getByText(translate("ar", "map.sortingByProximity")),
    ).toBeTruthy();
    expect(screen.getByText(translate("ar", "map.noLocation"))).toBeTruthy();

    cleanup();
    renderList({ hasClaimCoordinates: false, loading: true, locale: "ar" });
    expect(
      screen.queryByText(translate("ar", "map.sortingByProximity")),
    ).toBeNull();
    expect(screen.queryByText(translate("ar", "map.noLocation"))).toBeNull();
  });
});
