import { describe, expect, it } from "vitest";
import { isCompatibleReporter, reporterCompatibilityReason, reporterErrorMessage } from "./reporter";
import type { AccidentIntakeDraft, AccidentPartyDraft, AccidentPartyRole } from "../types/accidents";

const vehicles: AccidentIntakeDraft["vehicles"] = [
  { clientId: "insured", role: "INSURED", plateNumber: "", make: "", model: "", year: "", color: "" },
  { clientId: "other", role: "THIRD_PARTY", plateNumber: "", make: "", model: "", year: "", color: "" },
];
const party = (role: AccidentPartyRole, vehicleClientId: string): AccidentPartyDraft => ({ clientId: "p", role, vehicleClientId, fullName: "Person", phone: "", nationalId: "", licenseNumber: "" });

describe("reporter compatibility", () => {
  it("supports all four backend capacities", () => {
    expect(isCompatibleReporter(party("POLICYHOLDER", "insured"), vehicles, "POLICYHOLDER")).toBe(true);
    expect(isCompatibleReporter(party("AUTHORIZED_REPRESENTATIVE", "insured"), vehicles, "POLICYHOLDER")).toBe(true);
    expect(isCompatibleReporter(party("DRIVER", "insured"), vehicles, "DRIVER_AT_TIME")).toBe(true);
    expect(isCompatibleReporter(party("THIRD_PARTY", "other"), vehicles, "OTHER_PARTY")).toBe(true);
    expect(isCompatibleReporter(party("PEDESTRIAN", ""), vehicles, "OTHER_PARTY")).toBe(true);
    expect(isCompatibleReporter(party("WITNESS", ""), vehicles, "EYEWITNESS")).toBe(true);
  });
  it("rejects incompatible roles and insured owners as other parties", () => {
    expect(isCompatibleReporter(party("OWNER", "insured"), vehicles, "POLICYHOLDER")).toBe(false);
    expect(isCompatibleReporter(party("OWNER", "insured"), vehicles, "OTHER_PARTY")).toBe(false);
    expect(isCompatibleReporter(party("DRIVER", "other"), vehicles, "DRIVER_AT_TIME")).toBe(false);
  });
  it("explains why a preserved single-role person cannot report", () => {
    expect(reporterCompatibilityReason(party("OWNER", "insured"), vehicles, "POLICYHOLDER", "en")).toContain("policyholder");
    expect(reporterCompatibilityReason(party("DRIVER", "other"), vehicles, "DRIVER_AT_TIME", "ar")).toContain("سائق");
  });
  it("localizes backend reporter errors", () => {
    expect(reporterErrorMessage("REPORTER_CAPACITY_MISMATCH", "ar")).toContain("صفة المبلّغ");
    expect(reporterErrorMessage("INVALID_REPORTER_REF", "en")).toContain("invalid");
  });
});
