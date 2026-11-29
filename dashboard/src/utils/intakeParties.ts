import type { AccidentPartyDraft } from "../types/accidents";

/**
 * Step 2 → Step 3 gate for accident parties.
 *
 * 1. At least one DRIVER party must exist with complete details
 *    (full name, phone, national ID, license number).
 * 2. Any additional non-passenger party (OWNER, THIRD_PARTY, OTHER)
 *    must also have complete basic identity fields (full name, phone, national ID)
 *    if they are added to the claim.
 * 3. PASSENGER roles stay optional and do not block progress.
 */
export type PartyIssueCode =
  | "driverNameRequired"
  | "driverPhoneRequired"
  | "driverPhoneInvalid"
  | "driverNationalIdRequired"
  | "driverLicenseRequired"
  | "partyNameRequired"
  | "partyPhoneRequired"
  | "partyPhoneInvalid"
  | "partyNationalIdRequired";

export function isValidPhoneNumber(phone: string): boolean {
  const cleaned = phone.trim().replace(/[\s\-()]/g, "");
  // Palestinian mobile: local 05XXXXXXXX or imported international +9705XXXXXXXX.
  if (/^05\d{8}$/.test(cleaned)) return true;
  if (/^\+9705\d{8}$/.test(cleaned)) return true;
  // Existing imports may retain another E.164 number; preserve that supported contract.
  if (/^\+\d{10,12}$/.test(cleaned)) return true;
  return false;
}

export function getPartyIssues(
  parties: AccidentPartyDraft[],
): PartyIssueCode[] {
  const issues = new Set<PartyIssueCode>();
  const isValidNationalId = (id: string) => /^\d{9}$/.test(id.trim());

  for (const party of parties) {
    if (party.role === "DRIVER") {
      if (!party.fullName.trim()) issues.add("driverNameRequired");
      if (!party.phone.trim()) {
        issues.add("driverPhoneRequired");
      } else if (!isValidPhoneNumber(party.phone)) {
        issues.add("driverPhoneInvalid");
      }
      if (!isValidNationalId(party.nationalId)) issues.add("driverNationalIdRequired");
      if (!party.licenseNumber.trim()) issues.add("driverLicenseRequired");
    } else if (party.role !== "PASSENGER") {
      if (!party.fullName.trim()) issues.add("partyNameRequired");
      if (!party.phone.trim()) {
        issues.add("partyPhoneRequired");
      } else if (!isValidPhoneNumber(party.phone)) {
        issues.add("partyPhoneInvalid");
      }
      if (!isValidNationalId(party.nationalId)) issues.add("partyNationalIdRequired");
    }
  }

  return [...issues];
}
