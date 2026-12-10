// @vitest-environment jsdom
import { beforeEach, describe, expect, it, vi } from "vitest";
import { act, renderHook } from "@testing-library/react";
import { useV3Submission } from "./useV3Submission";
import * as incidents from "../../../api/incidents/service";
import type { AccidentIntakeDraft } from "../../../types/accidents";

vi.mock("../../../api/incidents/service", () => ({ createIncident: vi.fn() }));

const DRAFT = {
  source: "CALL_CENTER", callerRelationship: "INSURED", incidentType: "COLLISION", vehicleInvolvement: "SINGLE_VEHICLE", incidentDate: "2026-11-17", incidentTime: "10:30", description: "A sufficiently detailed accident description.", location: { description: "Ramallah", latitude: "31.9", longitude: "35.2", pinConfirmed: true }, estimatedSpeedKph: "", vehicles: [{ clientId: "vehicle-1", role: "INSURED", plateNumber: "ABC-1234", make: "Toyota", model: "Camry", year: "2022", color: "White", vehicleId: "vehicle-1", policyId: "policy-1", customerId: "customer-1", lookupStatus: "found", verifiedPolicy: null }], parties: [{ clientId: "party-1", vehicleClientId: "vehicle-1", role: "DRIVER", fullName: "Amina", phone: "0599000000", nationalId: "123456789", licenseNumber: "LIC-1" }], reporterCapacity: "DRIVER_AT_TIME", reporterPartyClientId: "party-1", evidence: [], insuredVehicleClientId: "vehicle-1", damagedProperties: [], verifiedPolicy: null, duplicateOverrideReason: null,
} satisfies AccidentIntakeDraft;
const STATE = { duplicateState: "done" as const, duplicateBlocked: false, duplicateUnavailable: false };

describe("useV3Submission", () => {
  beforeEach(() => { vi.clearAllMocks(); vi.stubEnv("VITE_FNOL_V3_SUBMISSION", "true"); });
  it("stays disabled by default", async () => { vi.stubEnv("VITE_FNOL_V3_SUBMISSION", "false"); const { result } = renderHook(() => useV3Submission(DRAFT, STATE)); await act(async () => { await result.current.submit(); }); expect(incidents.createIncident).not.toHaveBeenCalled(); });
  it("creates an incident only when enabled", async () => { vi.mocked(incidents.createIncident).mockResolvedValue({ id: "inc-1", incidentNumber: "INC-1", incidentAt: "", vehicles: [], parties: [] }); const { result } = renderHook(() => useV3Submission(DRAFT, STATE)); await act(async () => { await result.current.submit(); }); expect(incidents.createIncident).toHaveBeenCalledOnce(); expect(result.current.outcome).toMatchObject({ kind: "success", incidentId: "inc-1", incidentNumber: "INC-1" }); });
  it("keeps ambiguous outcomes locked against retry", async () => { vi.mocked(incidents.createIncident).mockRejectedValue(new Error("network")); const { result } = renderHook(() => useV3Submission(DRAFT, STATE)); await act(async () => { await result.current.submit(); }); await act(async () => { await result.current.submit(); }); expect(result.current.outcome.kind).toBe("unknown"); expect(incidents.createIncident).toHaveBeenCalledOnce(); });
});
