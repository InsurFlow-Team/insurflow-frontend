import { describe, expect, it } from "vitest";
import { getV3Readiness, sanitizeRestoredV3Draft, toV3CreationInput } from "./submissionAdapter";
import type { AccidentIntakeDraft } from "../../../types/accidents";

const DRAFT: AccidentIntakeDraft = {
  source: "CALL_CENTER",
  callerRelationship: "INSURED",
  incidentType: "COLLISION",
  vehicleInvolvement: "SINGLE_VEHICLE",
  incidentDate: "2026-11-17",
  incidentTime: "10:30",
  description: "A sufficiently detailed accident description.",
  location: { description: "Ramallah", latitude: "31.9", longitude: "35.2", pinConfirmed: true },
  estimatedSpeedKph: "",
  vehicles: [{ clientId: "vehicle-1", role: "INSURED", plateNumber: "ABC-1234", make: "Toyota", model: "Camry", year: "2022", color: "White", vehicleId: "vehicle-1", policyId: "policy-1", customerId: "customer-1", lookupStatus: "found", verifiedPolicy: null }],
  parties: [{ clientId: "party-1", vehicleClientId: "vehicle-1", role: "POLICYHOLDER", fullName: "Amina", phone: "0599000000", nationalId: "123456789", licenseNumber: "LIC-1" }, { clientId: "party-2", vehicleClientId: "vehicle-1", role: "DRIVER", fullName: "Driver", phone: "0599000001", nationalId: "123456780", licenseNumber: "B" }],
  reporterCapacity: "POLICYHOLDER",
  reporterPartyClientId: "party-1",
  evidence: [],
  insuredVehicleClientId: "vehicle-1",
  damagedProperties: [],
  verifiedPolicy: { isEligible: true, policy: { id: "policy-1", policyNumber: "POL-1", status: "ACTIVE", startDate: "2026-01-01", expiryDate: "2026-12-31" }, vehicle: { id: "vehicle-1", plateNumber: "ABC-1234", make: "Toyota", model: "Camry" }, customer: { id: "customer-1", fullName: "Amina", phone: "0599000000" } },
  duplicateOverrideReason: null,
};

describe("V3 submission adapter", () => {
  it("invalidates stale server verification while retaining a confirmed local map pin", () => {
    const restored = sanitizeRestoredV3Draft(DRAFT);
    expect(restored.verifiedPolicy).toBeNull();
    expect(restored.vehicles[0].policyId).toBeNull();
    expect(restored.location.pinConfirmed).toBe(true);
    expect(restored.vehicles[0].plateNumber).toBe("ABC-1234");
    expect(restored.description).toBe(DRAFT.description);
  });

  it("clears restored registry linkage until it is revalidated against the lookup endpoint", () => {
    const restored = sanitizeRestoredV3Draft(DRAFT);
    expect(restored.vehicles[0].vehicleId).toBeNull();
    expect(restored.insuredVehicleClientId).toBeNull();
    expect(restored.vehicles[0].registryCustomer).toBeNull();
  });

  it("treats the first vehicle as insured before any role is assigned", () => {
    const draft: AccidentIntakeDraft = {
      ...DRAFT,
      insuredVehicleClientId: null,
      vehicles: [{ ...DRAFT.vehicles[0], role: undefined }],
    };
    const readiness = getV3Readiness(draft, { duplicateState: "done", duplicateBlocked: false, duplicateUnavailable: false });
    expect(readiness.find((item) => item.id === "vehicleLink")?.status).toBe("ready");
  });

  it("distinguishes and localizes every advisory duplicate state in Arabic", () => {
    const notChecked = getV3Readiness(DRAFT, { duplicateState: "idle", duplicateBlocked: false, duplicateUnavailable: false }, "ar");
    const unavailable = getV3Readiness(DRAFT, { duplicateState: "error", duplicateBlocked: false, duplicateUnavailable: true }, "ar");
    const noMatches = getV3Readiness(DRAFT, { duplicateState: "done", duplicateBlocked: false, duplicateUnavailable: false, duplicateCandidateCount: 0 }, "ar");
    const matches = getV3Readiness(DRAFT, { duplicateState: "done", duplicateBlocked: false, duplicateUnavailable: false, duplicateCandidateCount: 2 }, "ar");

    for (const readiness of [notChecked, unavailable, noMatches, matches]) {
      const duplicate = readiness.find((item) => item.id === "duplicate")!;
      expect(duplicate.status).not.toBe("missing");
      expect(duplicate.status).not.toBe("attention");
    }
    expect(notChecked.find((item) => item.id === "duplicate")?.message).toContain("لم يُجرَ");
    expect(unavailable.find((item) => item.id === "duplicate")?.message).toContain("تعذر التحقق");
    expect(noMatches.find((item) => item.id === "duplicate")?.message).toContain("لم يتم العثور");
    expect(matches.find((item) => item.id === "duplicate")?.message).toContain("2");
    expect(matches.find((item) => item.id === "duplicate")?.message).toContain("استشارية");
  });

  it("keeps duplicate checks advisory when unavailable", () => {
    const state = { duplicateState: "done" as const, duplicateBlocked: true, duplicateUnavailable: false };
    const readiness = getV3Readiness(DRAFT, state);
    expect(readiness.find((item) => item.id === "duplicate")?.status).toBe("ready");
  });

  it("maps incident-only draft input without claim-scope requirements", () => {
    const state = { duplicateState: "done" as const, duplicateBlocked: false, duplicateUnavailable: false };
    const result = toV3CreationInput(DRAFT, state);
    expect(result.input?.draft).toBe(DRAFT);
  });

  it("blocks V3 creation readiness when a restored or stale location pin is unconfirmed", () => {
    const draft = { ...DRAFT, location: { ...DRAFT.location, pinConfirmed: false } };
    const result = toV3CreationInput(draft, { duplicateState: "done", duplicateBlocked: false, duplicateUnavailable: false });
    expect(result.input).toBeUndefined();
    expect(result.issues.find((item) => item.id === "location")?.status).toBe("missing");
  });
});
