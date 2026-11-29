import { describe, expect, it } from "vitest";
import { getPartyIssues } from "./intakeParties";
import { isValidPhoneNumber } from "./intakeParties";
import type { AccidentPartyDraft } from "../types/accidents";

function party(overrides: Partial<AccidentPartyDraft> = {}): AccidentPartyDraft {
  return {
    clientId: "p-1",
    role: "DRIVER",
    fullName: "John Doe",
    phone: "+1234567890",
    nationalId: "123456789",
    licenseNumber: "D-123456",
    vehicleClientId: "veh-1",
    ...overrides,
  };
}

describe("getPartyIssues", () => {
  it("accepts Palestinian local and imported international mobile formats", () => {
    expect(isValidPhoneNumber("0591234567")).toBe(true);
    expect(isValidPhoneNumber("+970591234567")).toBe(true);
    expect(isValidPhoneNumber("059123456")).toBe(false);
  });
  it("does not require a driver when the incident records no driver", () => {
    expect(getPartyIssues([])).toEqual([]);
    expect(
      getPartyIssues([party({ role: "PASSENGER", clientId: "p-2" })]),
    ).toEqual([]);
  });

  it("returns no issues for a complete driver", () => {
    expect(getPartyIssues([party()])).toEqual([]);
  });

  it("reports every missing driver field", () => {
    expect(
      getPartyIssues([
        party({ fullName: "  ", phone: "", nationalId: "", licenseNumber: "" }),
      ]),
    ).toEqual([
      "driverNameRequired",
      "driverPhoneRequired",
      "driverNationalIdRequired",
      "driverLicenseRequired",
    ]);
  });

  it("demands basic identity fields from additional non-passenger roles (e.g. THIRD_PARTY)", () => {
    expect(
      getPartyIssues([
        party(),
        party({
          clientId: "p-2",
          role: "THIRD_PARTY",
          fullName: "",
          phone: "",
          nationalId: "",
          licenseNumber: "",
        }),
      ]),
    ).toEqual([
      "partyNameRequired",
      "partyPhoneRequired",
      "partyNationalIdRequired",
    ]);
  });

  it("does not demand identity fields from passengers", () => {
    expect(
      getPartyIssues([
        party(),
        party({
          clientId: "p-2",
          role: "PASSENGER",
          fullName: "",
          phone: "",
          nationalId: "",
          licenseNumber: "",
        }),
      ]),
    ).toEqual([]);
  });

  it("reports one issue per code even with several incomplete drivers", () => {
    expect(
      getPartyIssues([
        party({ clientId: "p-1", nationalId: "" }),
        party({ clientId: "p-2", nationalId: "", licenseNumber: "" }),
      ]),
    ).toEqual(["driverNationalIdRequired", "driverLicenseRequired"]);
  });

  it("requires national ID to be exactly 9 numeric digits", () => {
    expect(getPartyIssues([party({ nationalId: "12345" })])).toEqual([
      "driverNationalIdRequired",
    ]);
    expect(getPartyIssues([party({ nationalId: "abcdefghi" })])).toEqual([
      "driverNationalIdRequired",
    ]);
    expect(getPartyIssues([party({ nationalId: "123456789" })])).toEqual([]);
  });

  it("validates phone numbers for drivers and parties", () => {
    expect(getPartyIssues([party({ phone: "12345" })])).toEqual([
      "driverPhoneInvalid",
    ]);
    expect(getPartyIssues([party({ phone: "0123456789" })])).toEqual([
      "driverPhoneInvalid",
    ]);
    expect(getPartyIssues([party({ phone: "0591234567" })])).toEqual([]);
    expect(getPartyIssues([party({ phone: "+970591234567" })])).toEqual([]);
  });
});
