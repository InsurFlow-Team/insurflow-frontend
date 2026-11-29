import type { PolicyKind, PolicyVerificationResponse } from "../types";

/** Only the policy record is authoritative under the FNOL contract. */
export function resolveVerifiedPolicyKind(response: PolicyVerificationResponse): PolicyKind | null {
  return response.policy.policyKind ?? null;
}

export function formatVerifiedPolicyKind(kind: PolicyKind | null, locale: "ar" | "en"): string {
  if (kind === "UNIFIED_COMPULSORY") return locale === "ar" ? "إلزامي (موحد)" : "Unified compulsory";
  if (kind === "COMPLEMENTARY") return locale === "ar" ? "تكميلي (شامل أضرار)" : "Complementary (comprehensive damage)";
  return locale === "ar" ? "نوع الوثيقة غير محدد" : "Policy kind not specified";
}
