// @vitest-environment jsdom
import { describe, expect, it, vi, beforeEach, afterEach } from "vitest";
import { render, cleanup } from "@testing-library/react";
import { screen } from "@testing-library/dom";
import { MemoryRouter, Routes, Route, useParams, useLocation } from "react-router-dom";
import { fillClaimForm, setupUserEvent } from "../test/test-utils";
import { getDefaultFnolEntryRoute } from "../utils/fnolEntryRoute";

// DOM tests exercise full-form typing through React act(); give them room.
vi.setConfig({ testTimeout: 20000 });

vi.mock("react-leaflet", () => ({
  MapContainer: ({ children }: { children: React.ReactNode }) => (
    <div data-testid="map-container">{children}</div>
  ),
  TileLayer: () => <div data-testid="tile-layer" />,
  Marker: () => <div data-testid="marker" />,
  useMapEvents: () => ({}),
  useMap: () => ({
    flyTo: vi.fn(),
    getZoom: () => 14,
  }),
}));

vi.mock("leaflet", () => ({
  default: {
    divIcon: vi.fn(() => ({})),
  },
  divIcon: vi.fn(() => ({})),
}));

const { authRole } = vi.hoisted(() => ({
  authRole: { value: "CLAIMS_OFFICER" as string },
}));

vi.mock("../contexts/AuthContext", () => ({
  useAuth: () => ({ user: { role: authRole.value } }),
}));

vi.mock("../contexts/ToastContext", () => ({
  toast: vi.fn(),
}));

vi.mock("../api/users.service", () => ({
  getUsers: vi.fn(),
  getFieldAdjusters: vi.fn(),
}));

vi.mock("../api/claims.service", async (importOriginal) => {
  const actual = await importOriginal<typeof import("../api/claims.service")>();
  return {
    ...actual,
    getClaims: vi.fn(),
    createClaim: vi.fn(),
    assignClaim: vi.fn(),
  };
});

vi.mock("../api/policy.service", () => ({
  verifyPolicy: vi.fn(),
}));

import { getClaims, createClaim } from "../api/claims.service";
import { verifyPolicy } from "../api/policy.service";
import I18nProvider from "../i18n/I18nProvider";
import ClaimsList from "./ClaimsList";
import type { ClaimStatus, ClaimSummary, PolicyVerificationResponse } from "../types";

const VERIFIED_POLICY: PolicyVerificationResponse = {
  isEligible: true,
  policy: {
    id: "policy-uuid-123",
    policyNumber: "POL-1000203",
    status: "ACTIVE",
    startDate: "2026-01-01T00:00:00.000Z",
    expiryDate: "2026-12-31T23:59:59.000Z",
  },
  vehicle: {
    id: "vehicle-uuid-456",
    plateNumber: "ABC-1234",
    make: "Toyota",
    model: "Camry",
    year: 2022,
    color: "White",
  },
  customer: {
    id: "customer-uuid-789",
    fullName: "Ahmed Ibrahim",
    phone: "0512345678",
  },
};

const FULL_ROW: ClaimSummary = {
  id: "clm-1",
  claimNumber: "CLM-2026-0001",
  status: "NEW",
  customerName: "Ahmed Ibrahim",
  initialPlateNumber: "ABC-1234",
  createdAt: "2026-08-26T15:00:00.000Z",
  updatedAt: "2026-08-26T16:00:00.000Z",
};

const CREATED_ROW: ClaimSummary = {
  id: "clm-new",
  claimNumber: "CLM-2026-0099",
  status: "NEW",
  customerName: "Ahmed Ibrahim",
  initialPlateNumber: "ABC-1234",
  createdAt: "2026-09-09T10:00:00.000Z",
};

const CLAIM_NUMBER_TEXT = "CLM-2026-0001";

function makeRow(id: string, claimNumber: string, status: ClaimStatus): ClaimSummary {
  return {
    id,
    claimNumber,
    status,
    customerName: "Ahmed Ibrahim",
    initialPlateNumber: "ABC-1234",
    createdAt: "2026-08-26T15:00:00.000Z",
  };
}

beforeEach(() => {
  vi.mocked(getClaims).mockReset();
  vi.mocked(verifyPolicy).mockReset();
  vi.mocked(verifyPolicy).mockResolvedValue(VERIFIED_POLICY);
});

afterEach(() => {
  cleanup();
  window.localStorage.clear();
  document.documentElement.dir = "ltr";
  document.documentElement.lang = "en";
});

function DetailsStub() {
  const { claimId } = useParams<{ claimId: string }>();
  return <div>Details for {claimId}</div>;
}

// The list's Assign action deep-links to the dispatch map with ?claim=<id>;
// this stub records the target path+search instead of rendering the real map.
function MapStub() {
  const location = useLocation();
  return <div>map-stub:{location.pathname}{location.search}</div>;
}

const daysAgo = (days: number) =>
  new Date(Date.now() - days * 86_400_000).toISOString();

async function renderPage(options: { locale?: "ar" } = {}) {
  const utils = render(
    <MemoryRouter initialEntries={["/claims"]}>
      {options.locale ? (
        <I18nProvider>
          <RoutesWithStubs />
        </I18nProvider>
      ) : (
        <RoutesWithStubs />
      )}
    </MemoryRouter>,
  );
  return utils;
}

function RoutesWithStubs() {
  return (
    <Routes>
      <Route path="/claims" element={<ClaimsList useModalIntake />} />
      <Route path="/claims/:claimId" element={<DetailsStub />} />
      <Route path="/map" element={<MapStub />} />
    </Routes>
  );
}

async function renderPageAt(path: string) {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <Routes>
        <Route path="/claims" element={<ClaimsList useModalIntake />} />
        <Route path="/claims/:claimId" element={<DetailsStub />} />
        <Route path="/map" element={<MapStub />} />
      </Routes>
    </MemoryRouter>,
  );
}

// The claim intake flow is gated by policy verification: Add Claim → verify a
// policy → only then does the existing intake form open.
async function openCreateModal(policyNumber = "POL-1000203", plateNumber = "ABC-1234") {
  const user = setupUserEvent();
  await user.click(await screen.findByRole("button", { name: "Add Claim" }));

  const policyInput = await screen.findByPlaceholderText("POL-1234567");
  await user.type(policyInput, policyNumber);

  const plateInput = await screen.findByPlaceholderText("ABC-1234");
  await user.type(plateInput, plateNumber);

  await user.click(screen.getByRole("button", { name: /التحقق من البوليصة/i }));

  await user.click(
    await screen.findByRole("button", { name: /المتابعة لإنشاء المطالبة/i }),
  );
  await screen.findByText("Create New Claim");
}

describe("ClaimsList", () => {
  it("navigates to the centralized FNOL entry route when Add Claim is clicked", async () => {
    vi.mocked(getClaims).mockResolvedValue([]);
    render(
      <MemoryRouter initialEntries={["/claims"]}>
        <Routes>
          <Route path="/claims" element={<ClaimsList />} />
          <Route path="/claims/intake-v3" element={<div data-testid="intake-target">Intake V3 Target</div>} />
        </Routes>
      </MemoryRouter>,
    );

    const user = setupUserEvent();
    await user.click(await screen.findByRole("button", { name: "Add Claim" }));

    expect(await screen.findByTestId("intake-target")).toBeTruthy();
    expect(getDefaultFnolEntryRoute()).toBe("/claims/intake-v3");
  });

  it("opens the modal intake when useModalIntake prop is explicitly set to true", async () => {
    vi.mocked(getClaims).mockResolvedValue([]);
    render(
      <MemoryRouter initialEntries={["/claims"]}>
        <Routes>
          <Route path="/claims" element={<ClaimsList useModalIntake />} />
        </Routes>
      </MemoryRouter>,
    );

    const user = setupUserEvent();
    await user.click(await screen.findByRole("button", { name: "Add Claim" }));

    expect(await screen.findByPlaceholderText("POL-1234567")).toBeTruthy();
    expect(screen.getByRole("button", { name: /التحقق من البوليصة/i })).toBeTruthy();
  });

  it("loads claims from GET /claims and renders them (no render loop)", async () => {
    vi.mocked(getClaims).mockResolvedValue([FULL_ROW]);

    await renderPage();

    expect(await screen.findByText(CLAIM_NUMBER_TEXT)).toBeTruthy();
    expect(screen.getByText("Ahmed Ibrahim")).toBeTruthy();
    expect(screen.getByText("ABC-1234")).toBeTruthy();
    expect(screen.getAllByRole("link", { name: /View Claim/i }).length).toBe(1);
    expect(screen.getByRole("button", { name: /Assign/i })).toBeTruthy();
  });

  it("after creating a claim, navigates directly to its details page using the created id", async () => {
    vi.mocked(getClaims).mockResolvedValue([]);
    vi.mocked(createClaim).mockResolvedValue({
      id: "clm-new",
      claimNumber: "CLM-2026-0099",
      status: "NEW",
      customerName: "Ahmed Ibrahim",
      initialPlateNumber: "ABC-1234",
      createdAt: "2026-09-09T10:00:00.000Z",
    });

    const { container } = await renderPage();
    await openCreateModal();
    await fillClaimForm(container);

    // The intake flow is gated: the policy was verified before the form opened.
    expect(verifyPolicy).toHaveBeenCalledWith({
      policyNumber: "POL-1000203",
      plateNumber: expect.any(String),
      incidentDate: undefined,
    });

    const user = setupUserEvent();
    await user.click(screen.getByRole("button", { name: /Create Claim/i }));

    // The user lands directly on the Claim Details page for the created claim.
    expect(await screen.findByText("Details for clm-new", undefined, { timeout: 5000 })).toBeTruthy();

    // POST payload contains ONLY the verified contract fields from policy
    // verification plus incident details. The officer pins the incident on the
    // intake map, so latitude/longitude travel as numbers (2026-09-24 ruling
    // restore: coordinates MANDATORY).
    expect(createClaim).toHaveBeenCalledWith({
      policyId: "policy-uuid-123",
      plateNumber: "ABC-1234",
      incidentType: "COLLISION",
      incidentLocation: "Riyadh - King Fahd Road",
      incidentDate: expect.any(String),
      latitude: 24.7136,
      longitude: 46.6753,
    });

    // Exactly one create request — no duplicate submission.
    expect(createClaim).toHaveBeenCalledTimes(1);
  });

  it("does not return to policy verification once the intake form is open, and verifies exactly once", async () => {
    vi.mocked(getClaims).mockResolvedValue([]);

    await renderPage();
    await openCreateModal();

    expect(screen.getByText("Create New Claim")).toBeTruthy();

    // The verification step is gone while the intake form is open — the fixed
    // regression: Continue must never bounce the user back to the verification
    // modal.
    expect(
      screen.queryByRole("button", { name: /التحقق من البوليصة/i }),
    ).toBeNull();
    expect(
      screen.queryByRole("button", { name: /المتابعة لإنشاء المطالبة/i }),
    ).toBeNull();

    // Verification ran exactly once in the whole flow.
    expect(verifyPolicy).toHaveBeenCalledTimes(1);

    // Verified customer/vehicle data is carried into the intake (read-only).
    expect(screen.getAllByText("Ahmed Ibrahim").length).toBeGreaterThanOrEqual(1);
    expect(screen.getAllByText("ABC-1234").length).toBeGreaterThanOrEqual(1);
  });

  it("builds the create payload only from the verified policy and incident fields (never customer/vehicle form input)", async () => {
    vi.mocked(getClaims).mockResolvedValue([]);
    vi.mocked(createClaim).mockResolvedValue(CREATED_ROW);

    const { container } = await renderPage();
    await openCreateModal();
    await fillClaimForm(container);

    const user = setupUserEvent();
    await user.click(screen.getByRole("button", { name: /Create Claim/i }));

    // Success navigates straight to the claim details (id from the response).
    await screen.findByText("Details for clm-new", undefined, { timeout: 5000 });

    expect(createClaim).toHaveBeenCalledTimes(1);
    expect(createClaim).toHaveBeenCalledWith(
      expect.not.objectContaining({ customerName: expect.anything() }),
    );
    expect(createClaim).toHaveBeenCalledWith(
      expect.not.objectContaining({ customerPhone: expect.anything() }),
    );
    expect(createClaim).toHaveBeenCalledWith(
      expect.not.objectContaining({ initialPlateNumber: expect.anything() }),
    );
    expect(createClaim).toHaveBeenCalledWith(
      expect.not.objectContaining({ vehicleMake: expect.anything() }),
    );
    expect(createClaim).toHaveBeenCalledWith(
      expect.not.objectContaining({ vehicleModel: expect.anything() }),
    );
    expect(createClaim).toHaveBeenCalledWith(
      expect.not.objectContaining({ vehicleYear: expect.anything() }),
    );
    expect(createClaim).toHaveBeenCalledWith(
      expect.not.objectContaining({ vehicleColor: expect.anything() }),
    );
  });

  it("keeps a successful create a success when the post-create list refresh fails", async () => {
    vi.mocked(getClaims)
      .mockResolvedValueOnce([FULL_ROW])
      .mockRejectedValueOnce(
        Object.assign(new Error("Request failed with status code 500"), {
          isAxiosError: true,
          response: {
            status: 500,
            data: { success: false, message: "Server exploded" },
          },
        }),
      );
    vi.mocked(createClaim).mockResolvedValue(CREATED_ROW);

    const { container } = await renderPage();
    await openCreateModal();
    await fillClaimForm(container);

    const user = setupUserEvent();
    await user.click(screen.getByRole("button", { name: /Create Claim/i }));

    // Creation is committed: the user is taken straight to the claim details
    // even though the background list refresh failed.
    expect(await screen.findByText("Details for clm-new", undefined, { timeout: 5000 })).toBeTruthy();
    // …exactly one create request was made (no duplicate-creating retry)…
    expect(createClaim).toHaveBeenCalledTimes(1);
    // …and no "creation failed" message ever appears.
    expect(screen.queryByText("Create New Claim")).toBeNull();
  });

  it("shows the backend error and keeps the modal open when POST /claims returns 400 (unsupported fields)", async () => {
    vi.mocked(getClaims).mockResolvedValue([]);
    const backendError = Object.assign(
      new Error("Request failed with status code 400"),
      {
        isAxiosError: true,
        response: {
          status: 400,
          data: {
            message:
              "Only fields [customerName, customerPhone, initialPlateNumber, incidentType, incidentLocation] are accepted",
          },
        },
      },
    );
    vi.mocked(createClaim).mockRejectedValue(backendError);

    const { container } = await renderPage();
    await openCreateModal();
    await fillClaimForm(container);

    const user = setupUserEvent();
    await user.click(screen.getByRole("button", { name: /Create Claim/i }));

    // The backend's 400 message is shown both in the page feedback banner
    // and inside the modal, keeping the reason visible.
    const errorBanners = await screen.findAllByText(
      /Only fields \[customerName, customerPhone/i,
    );
    expect(errorBanners.length).toBeGreaterThanOrEqual(1);

    // Modal must stay open so the user can correct the form.
    expect(screen.getByText("Create New Claim")).toBeTruthy();

    expect(getClaims).toHaveBeenCalledTimes(1);
  });

  it("renders gracefully when a row is malformed (missing customer/createdAt)", async () => {
    vi.mocked(getClaims).mockResolvedValue([
      { id: "clm-x", claimNumber: "CLM-X" } as unknown as ClaimSummary,
    ]);

    await renderPage();

    expect(await screen.findByText("CLM-X")).toBeTruthy();
    // Missing customer/vehicle/date render as dashes instead of crashing.
    expect(screen.getAllByText("—").length).toBeGreaterThan(0);
  });

  it("does not reach the claim intake form when policy verification fails", async () => {
    vi.mocked(getClaims).mockResolvedValue([]);
    vi.mocked(verifyPolicy).mockRejectedValue(
      Object.assign(new Error("Policy not found. Check the number and try again."), {
        isAxiosError: true,
        response: {
          status: 404,
          data: {
            success: false,
            message: "Policy not found. Check the number and try again.",
            errors: [
              {
                code: "POLICY_NOT_FOUND",
                details: "Policy not found. Check the number and try again.",
              },
            ],
          },
        },
      }),
    );

    const user = setupUserEvent();
    await renderPage();

    await user.click(await screen.findByRole("button", { name: "Add Claim" }));
    await user.type(
      await screen.findByPlaceholderText("POL-1234567"),
      "00000000",
    );
    await user.click(screen.getByRole("button", { name: /التحقق من البوليصة/i }));

    const alert = await screen.findByRole("alert");
    expect(alert.textContent).toMatch(/غير موجودة/);

    // The gate holds: no continue action, no intake form, and no claim API call.
    expect(
      screen.queryByRole("button", { name: /المتابعة لإنشاء المطالبة/i }),
    ).toBeNull();
    expect(screen.queryByText("Create New Claim")).toBeNull();
    expect(createClaim).not.toHaveBeenCalled();
  });

  it("renders an empty list message when GET /claims returns no rows", async () => {
    vi.mocked(getClaims).mockResolvedValue([]);

    await renderPage();

    expect(await screen.findByText("No claims found.")).toBeTruthy();
  });

  it("deep-links a CLAIMS_OFFICER to the dispatch map when Assign is pressed", async () => {
    authRole.value = "CLAIMS_OFFICER";
    vi.mocked(getClaims).mockResolvedValue([FULL_ROW]);

    const user = setupUserEvent();
    await renderPage();

    const assignButton = await screen.findByRole("button", { name: /Assign/i });
    await user.click(assignButton);

    // Assignment happens on the Dispatch Map, taking the claim with it.
    expect(
      await screen.findByText(/map-stub:\/map\?claim=clm-1/),
    ).toBeTruthy();
    expect(screen.queryByText("Assign Field Adjuster")).toBeNull();
  });

  it("deep-links an ADMIN to the dispatch map when Assign is pressed", async () => {
    authRole.value = "ADMIN";
    vi.mocked(getClaims).mockResolvedValue([FULL_ROW]);

    const user = setupUserEvent();
    await renderPage();

    const assignButton = await screen.findByRole("button", { name: /Assign/i });
    await user.click(assignButton);

    expect(
      await screen.findByText(/map-stub:\/map\?claim=clm-1/),
    ).toBeTruthy();
    expect(screen.queryByText("Assign Field Adjuster")).toBeNull();
  });

  it("applies ?status= from the URL so the dashboard attention queue drill-down works", async () => {
    vi.mocked(getClaims).mockResolvedValue([
      makeRow("clm-n1", "CLM-N1", "NEW"),
      makeRow("clm-n2", "CLM-N2", "NEW"),
      makeRow("clm-r1", "CLM-R1", "UNDER_REVIEW"),
    ]);

    await renderPageAt("/claims?status=NEW");

    await screen.findByText("CLM-N1");

    // Only the linked status is listed.
    expect(screen.queryByText("CLM-R1")).toBeNull();
    expect(screen.getByText("CLM-N2")).toBeTruthy();
  });

  it("ignores an unknown ?status= instead of rendering an empty table", async () => {
    vi.mocked(getClaims).mockResolvedValue([
      makeRow("clm-n1", "CLM-N1", "NEW"),
      makeRow("clm-r1", "CLM-R1", "UNDER_REVIEW"),
    ]);

    await renderPageAt("/claims?status=NOT_A_STATUS");

    expect(await screen.findByText("CLM-N1")).toBeTruthy();
    expect(screen.getByText("CLM-R1")).toBeTruthy();
  });

  it("keeps ?status= in the URL when the officer changes the filter", async () => {
    vi.mocked(getClaims).mockResolvedValue([
      makeRow("clm-n1", "CLM-N1", "NEW"),
      makeRow("clm-r1", "CLM-R1", "UNDER_REVIEW"),
    ]);

    const user = setupUserEvent();
    await renderPageAt("/claims?status=NEW");

    await screen.findByText("CLM-N1");
    expect(screen.queryByText("CLM-R1")).toBeNull();

    await user.selectOptions(
      screen.getByLabelText(/filter by status/i),
      "UNDER_REVIEW",
    );

    expect(await screen.findByText("CLM-R1")).toBeTruthy();
  });

  it("applies ?sla=overdue from the URL so the Overview metric drill-down works", async () => {
    vi.mocked(getClaims).mockResolvedValue([
      { ...makeRow("clm-od", "CLM-OD", "NEW"), createdAt: daysAgo(7) },
      { ...makeRow("clm-fresh", "CLM-FRESH", "NEW"), createdAt: daysAgo(0) },
      { ...makeRow("clm-closed", "CLM-CLOSED", "CLOSED"), createdAt: daysAgo(30) },
    ]);

    await renderPageAt("/claims?sla=overdue");

    expect(await screen.findByText("CLM-OD")).toBeTruthy();
    // A fresh claim is inside the 3-day threshold…
    expect(screen.queryByText("CLM-FRESH")).toBeNull();
    // …and a final status is never "overdue", however old it is.
    expect(screen.queryByText("CLM-CLOSED")).toBeNull();
  });

  it("ignores an unknown ?sla= instead of rendering an empty table", async () => {
    vi.mocked(getClaims).mockResolvedValue([
      makeRow("clm-n1", "CLM-N1", "NEW"),
      makeRow("clm-r1", "CLM-R1", "UNDER_REVIEW"),
    ]);

    await renderPageAt("/claims?sla=whatever");

    expect(await screen.findByText("CLM-N1")).toBeTruthy();
    expect(screen.getByText("CLM-R1")).toBeTruthy();
  });

  it("toggles the stale-only chip on and off without losing the data", async () => {
    vi.mocked(getClaims).mockResolvedValue([
      { ...makeRow("clm-od", "CLM-OD", "NEW"), createdAt: daysAgo(7) },
      { ...makeRow("clm-fresh", "CLM-FRESH", "NEW"), createdAt: daysAgo(0) },
    ]);

    const user = setupUserEvent();
    await renderPage();

    expect(await screen.findByText("CLM-FRESH")).toBeTruthy();

    const chip = screen.getByRole("button", {
      name: "Stale only (3+ days old)",
    });
    expect(chip.getAttribute("aria-pressed")).toBe("false");

    await user.click(chip);

    expect(screen.queryByText("CLM-FRESH")).toBeNull();
    expect(screen.getByText("CLM-OD")).toBeTruthy();
    expect(
      screen
        .getByRole("button", { name: "Stale only (3+ days old)" })
        .getAttribute("aria-pressed"),
    ).toBe("true");

    await user.click(
      screen.getByRole("button", { name: "Stale only (3+ days old)" }),
    );

    expect(await screen.findByText("CLM-FRESH")).toBeTruthy();
  });

  it("offers each row its next workflow action for a CLAIMS_OFFICER", async () => {
    authRole.value = "CLAIMS_OFFICER";
    vi.mocked(getClaims).mockResolvedValue([
      makeRow("clm-new", "CLM-NEW", "NEW"),
      makeRow("clm-sub", "CLM-SUB", "SUBMITTED"),
      makeRow("clm-ur", "CLM-UR", "UNDER_REVIEW"),
    ]);

    await renderPage();

    expect(await screen.findByText("CLM-SUB")).toBeTruthy();

    // NEW → assign on the dispatch map.
    expect(screen.getByRole("button", { name: "Assign Adjuster" })).toBeTruthy();
    // SUBMITTED → start the review from the claim details page.
    expect(
      screen.getByRole("link", { name: "Start Review" }).getAttribute("href"),
    ).toBe("/claims/clm-sub");
    // UNDER_REVIEW → a CO cannot decide; only View Claim is offered.
    expect(screen.queryByText("Make Decision")).toBeNull();
    expect(
      screen.getAllByRole("link", { name: "View Claim" }).length,
    ).toBe(3);
  });

  it("offers Make Decision to an ADMIN on an UNDER_REVIEW row", async () => {
    authRole.value = "ADMIN";
    vi.mocked(getClaims).mockResolvedValue([
      makeRow("clm-ur", "CLM-UR", "UNDER_REVIEW"),
    ]);

    await renderPage();

    expect(
      (await screen.findByRole("link", { name: "Make Decision" })).getAttribute(
        "href",
      ),
    ).toBe("/claims/clm-ur");
  });

  it("renders the filters, columns and badges in Arabic with RTL", async () => {
    authRole.value = "CLAIMS_OFFICER";
    window.localStorage.setItem("sawn.locale", "ar");
    vi.mocked(getClaims).mockResolvedValue([FULL_ROW]);

    await renderPage({ locale: "ar" });

    expect(await screen.findByText("رقم المطالبة")).toBeTruthy();
    expect(document.documentElement.dir).toBe("rtl");
    expect(screen.getByLabelText("تصفية حسب الحالة")).toBeTruthy();
    expect(screen.getByText("كل الحالات")).toBeTruthy();
    // Once in the status <select>, once in the row's status badge.
    expect(screen.getAllByText("جديدة").length).toBeGreaterThanOrEqual(2);
    expect(screen.getByRole("link", { name: "عرض المطالبة" })).toBeTruthy();
    expect(
      screen.getByRole("button", {
        name: "المتقادمة فقط (3 أيام فأكثر)",
      }),
    ).toBeTruthy();
  });
});
