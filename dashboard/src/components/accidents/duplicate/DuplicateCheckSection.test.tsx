// @vitest-environment jsdom
import { describe, it, expect, vi, afterEach } from "vitest";
import { render, screen, cleanup, waitFor } from "@testing-library/react";
import DuplicateCheckSection from "./DuplicateCheckSection";
import * as accidentsService from "../../../api/accidents.service";
import type { AccidentIntakeDraft, IncidentDuplicateCheckResponse } from "../../../types/accidents";
import I18nProvider from "../../../i18n/I18nProvider";

vi.mock("../../../api/accidents.service", () => ({
  checkForDuplicateIncident: vi.fn(),
  linkReportToClaim: vi.fn(),
}));

const draft = (overrides: Partial<AccidentIntakeDraft> = {}): AccidentIntakeDraft => ({
  source: "CALL_CENTER", callerRelationship: "INSURED", incidentType: "COLLISION", vehicleInvolvement: "MULTI_VEHICLE",
  incidentDate: "2026-07-01", incidentTime: "10:30", description: "حادث تصادم على الطريق الرئيسي",
  location: { description: "رام الله", latitude: "31.9", longitude: "35.2" }, estimatedSpeedKph: "60",
  vehicles: [
    { clientId: "veh-1", plateNumber: "1-1000-H", make: "Toyota", model: "Camry", year: "2022", color: "White", vehicleId: "v-1", policyId: "p-1", customerId: "c-1", lookupStatus: "found", verifiedPolicy: null },
    { clientId: "veh-2", plateNumber: "123-45-678", make: "Kia", model: "Rio", year: "2021", color: "Gray", vehicleId: null, policyId: null, customerId: null, lookupStatus: "idle", verifiedPolicy: null, role: "THIRD_PARTY" },
  ],
  parties: [], evidence: [], insuredVehicleClientId: "veh-1", damagedProperties: [], verifiedPolicy: null, duplicateOverrideReason: null,
  ...overrides,
});

const response = (matches: IncidentDuplicateCheckResponse["matches"] = [], truncated = false): IncidentDuplicateCheckResponse => ({
  windowHours: 24, checkedAt: "2026-07-01T07:31:00.000Z", matches, truncated,
});

const match: IncidentDuplicateCheckResponse["matches"][number] = {
  incidentId: "incident-12", incidentNumber: "INC-SAWN-DEMO-0012", incidentAt: "2026-07-01T06:10:00.000Z", incidentDate: "2026-07-01", timeBasis: "EXACT", governorate: "RAMALLAH_AL_BIREH",
  matchedPlates: [{ plateNumber: "1-1000-H", vehicleRole: "INSURED" }, { plateNumber: "123-45-678", vehicleRole: "THIRD_PARTY" }], distanceKm: 0.4, claimsCount: 1,
};

function renderSection(input = draft()) {
  return render(<I18nProvider><DuplicateCheckSection visualVariant="v3" draft={input} /></I18nProvider>);
}

afterEach(() => { cleanup(); window.localStorage.clear(); vi.clearAllMocks(); });

describe("DuplicateCheckSection incident contract", () => {
  it("sends the deployed request using every participating plate, paired coordinates, and Palestine summer offset", async () => {
    vi.mocked(accidentsService.checkForDuplicateIncident).mockResolvedValue(response());
    renderSection();
    await waitFor(() => expect(accidentsService.checkForDuplicateIncident).toHaveBeenCalledOnce());
    expect(accidentsService.checkForDuplicateIncident).toHaveBeenCalledWith({
      incidentAt: "2026-07-01T10:30:00+03:00", plateNumbers: ["1-1000-H", "123-45-678"], latitude: 31.9, longitude: 35.2,
    });
    expect(await screen.findByText("لم يتم العثور على حوادث مشابهة")).toBeTruthy();
  });

  it("renders returned incidents including DATE_ONLY, nullable distance, roles, and truncation", async () => {
    vi.mocked(accidentsService.checkForDuplicateIncident).mockResolvedValue(response([{ ...match, timeBasis: "DATE_ONLY", incidentAt: null, distanceKm: null, claimsCount: 2 }], true));
    renderSection();
    expect(await screen.findByText("Potential similar incidents")).toBeTruthy();
    expect(screen.getByText("INC-SAWN-DEMO-0012")).toBeTruthy();
    expect(screen.getByText("RAMALLAH_AL_BIREH")).toBeTruthy();
    expect(screen.getByText(/Time unavailable/)).toBeTruthy();
    expect(screen.getByText("Date only")).toBeTruthy();
    expect(screen.getByText(/INSURED/)).toBeTruthy();
    expect(screen.getByText(/THIRD_PARTY/)).toBeTruthy();
    expect(screen.queryByText(/0.4 كم/)).toBeNull();
    expect(screen.getByText("Results are truncated")).toBeTruthy();
    expect(screen.queryByRole("button", { name: /ربط بهذا الحادث/i })).toBeNull();
  });

  it("shows unavailable rather than an empty result after an API failure or malformed response", async () => {
    vi.mocked(accidentsService.checkForDuplicateIncident).mockRejectedValueOnce(new Error("offline"));
    const view = renderSection();
    expect(await screen.findByText("Incident duplicate check is currently unavailable")).toBeTruthy();
    expect(screen.queryByText("No similar incidents were found")).toBeNull();
    view.unmount();
    vi.mocked(accidentsService.checkForDuplicateIncident).mockResolvedValueOnce({ matches: [] } as never);
    renderSection();
    expect(await screen.findByText("Incident duplicate check is currently unavailable")).toBeTruthy();
  });

  it("invalidates a stale response when the participating vehicle set changes", async () => {
    let resolveFirst: (value: IncidentDuplicateCheckResponse) => void;
    vi.mocked(accidentsService.checkForDuplicateIncident).mockImplementationOnce(() => new Promise((resolve) => { resolveFirst = resolve; }));
    const view = renderSection(draft({ vehicles: [draft().vehicles[0]] }));
    await waitFor(() => expect(accidentsService.checkForDuplicateIncident).toHaveBeenCalledOnce());
    view.rerender(<I18nProvider><DuplicateCheckSection visualVariant="v3" draft={draft()} /></I18nProvider>);
    resolveFirst!(response([match]));
    vi.mocked(accidentsService.checkForDuplicateIncident).mockResolvedValueOnce(response());
    await waitFor(() => expect(accidentsService.checkForDuplicateIncident).toHaveBeenCalledTimes(2));
    expect(await screen.findByText("لم يتم العثور على حوادث مشابهة")).toBeTruthy();
    expect(screen.queryByText("INC-SAWN-DEMO-0012")).toBeNull();
  });

  it("does not send a partial check for more than ten plates or partial coordinates", async () => {
    const manyVehicles = Array.from({ length: 11 }, (_, index) => ({ ...draft().vehicles[0], clientId: `v-${index}`, plateNumber: `${index}-1000-H` }));
    renderSection(draft({ vehicles: manyVehicles }));
    expect(await screen.findByText(/more than 10 participating plates/)).toBeTruthy();
    expect(accidentsService.checkForDuplicateIncident).not.toHaveBeenCalled();
    cleanup();
    renderSection(draft({ vehicleInvolvement: "SINGLE_VEHICLE", location: { description: "رام الله", latitude: "31.9", longitude: "" } }));
    expect(await screen.findByText(/Location coordinates must be complete/)).toBeTruthy();
    expect(accidentsService.checkForDuplicateIncident).not.toHaveBeenCalled();
  });

  it("keeps duplicate results advisory and allows the operator to continue", async () => {
    vi.mocked(accidentsService.checkForDuplicateIncident).mockResolvedValue(response([match]));
    const onGateChange = vi.fn();
    render(<I18nProvider><DuplicateCheckSection visualVariant="v3" draft={draft()} onDuplicateGateChange={onGateChange} /></I18nProvider>);
    await screen.findByText("INC-SAWN-DEMO-0012");
    expect(onGateChange).toHaveBeenCalledWith(false);
    expect(screen.queryByText(/يلزم حسم التكرار/)).toBeNull();
  });
});
