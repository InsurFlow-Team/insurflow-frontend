import { describe, expect, it } from "vitest";
import { formatVerifiedPolicyKind, resolveVerifiedPolicyKind } from "./policyKind";
import type { PolicyKind, PolicyVerificationResponse } from "../types";

function response(policyKind: PolicyKind | null | undefined, coverageKind?: PolicyKind | null): PolicyVerificationResponse {
  return { isEligible: true, policy: { id: "p1", policyNumber: "POL-1", status: "ACTIVE", startDate: "2026-01-01", expiryDate: "2026-12-31", policyKind, policyType: "COMPREHENSIVE" }, coverage: coverageKind === undefined ? null : { policyKind: coverageKind, policyType: "COMPREHENSIVE", effectiveFrom: "2026-01-01", effectiveTo: "2026-12-31", deductible: 0, incidents: [] }, vehicle: { id: "v1", plateNumber: "ABC-1234", make: "Toyota", model: "Camry", year: 2024, color: "White" }, customer: { id: "c1", fullName: "Amina", phone: "0599000000" } };
}

describe("verified backend policy kind", () => {
  it("uses UNIFIED_COMPULSORY exactly as returned", () => {
    expect(formatVerifiedPolicyKind(resolveVerifiedPolicyKind(response("UNIFIED_COMPULSORY")), "ar")).toBe("إلزامي (موحد)");
  });
  it("uses COMPLEMENTARY exactly as returned", () => {
    expect(formatVerifiedPolicyKind(resolveVerifiedPolicyKind(response("COMPLEMENTARY")), "en")).toBe("Complementary (comprehensive damage)");
  });
  it("labels null as an unspecified policy kind", () => {
    expect(formatVerifiedPolicyKind(resolveVerifiedPolicyKind(response(null)), "ar")).toBe("نوع الوثيقة غير محدد");
  });
  it("does not derive kind from policyType", () => {
    expect(resolveVerifiedPolicyKind(response(undefined))).toBeNull();
  });
  it("does not fall back to coverage.policyKind", () => {
    expect(resolveVerifiedPolicyKind(response(null, "COMPLEMENTARY"))).toBeNull();
  });
});
