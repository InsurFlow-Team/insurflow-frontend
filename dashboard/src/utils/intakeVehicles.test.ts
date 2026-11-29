import { describe, expect, it } from "vitest";
import {
  normalizePlate,
  getDuplicatePlateClientIds,
  hasDuplicatePlates,
  getVehicleIssues,
} from "./intakeVehicles";
import type { AccidentVehicleDraft } from "../types/accidents";

function makeVehicle(clientId: string, plateNumber: string): AccidentVehicleDraft {
  return {
    clientId,
    plateNumber,
    make: "Toyota",
    model: "Corolla",
    year: "2022",
    color: "White",
    vehicleId: null,
    policyId: null,
    customerId: null,
    lookupStatus: "idle",
    verifiedPolicy: null,
  };
}

describe("intakeVehicles utilities", () => {
  it("normalizes plates by removing spaces, hyphens, and casing", () => {
    expect(normalizePlate("1234 - AA")).toBe("1234AA");
    expect(normalizePlate("1234/aa")).toBe("1234AA");
    expect(normalizePlate(" 5678-bb ")).toBe("5678BB");
    expect(normalizePlate("")).toBe("");
    expect(normalizePlate(null)).toBe("");
  });

  it("detects no duplicates when plates are different or empty", () => {
    const v1 = makeVehicle("v1", "1234-AA");
    const v2 = makeVehicle("v2", "5678-BB");
    const v3 = makeVehicle("v3", "");

    expect(hasDuplicatePlates([v1, v2, v3])).toBe(false);
    expect(getDuplicatePlateClientIds([v1, v2, v3]).size).toBe(0);
  });

  it("detects duplicate plates between insured and third party vehicles", () => {
    const v1 = makeVehicle("v1", "1234-AA");
    const v2 = makeVehicle("v2", "1234 AA"); // same normalized plate!

    expect(hasDuplicatePlates([v1, v2])).toBe(true);
    const duplicates = getDuplicatePlateClientIds([v1, v2]);
    expect(duplicates.has("v1")).toBe(true);
    expect(duplicates.has("v2")).toBe(true);
  });

  describe("getVehicleIssues", () => {
    it("returns no issues for SINGLE_VEHICLE even if an extra empty vehicle was left in draft", () => {
      const v1 = makeVehicle("v1", "1234-AA");
      const v2 = makeVehicle("v2", "");
      const issues = getVehicleIssues([v1, v2], "SINGLE_VEHICLE");
      expect(issues).toEqual([]);
    });

    it("flags multipleVehiclesRequired when MULTI_VEHICLE is chosen but only 1 vehicle exists", () => {
      const v1 = makeVehicle("v1", "1234-AA");
      const issues = getVehicleIssues([v1], "MULTI_VEHICLE");
      expect(issues).toContain("multipleVehiclesRequired");
    });

    it("flags secondaryPlateRequired when MULTI_VEHICLE has a secondary vehicle without plate", () => {
      const v1 = makeVehicle("v1", "1234-AA");
      const v2 = makeVehicle("v2", "   ");
      const issues = getVehicleIssues([v1, v2], "MULTI_VEHICLE");
      expect(issues).toContain("secondaryPlateRequired");
    });

    it("flags duplicatePlate when vehicles share the same plate", () => {
      const v1 = makeVehicle("v1", "1234-AA");
      const v2 = makeVehicle("v2", "1234-aa");
      const issues = getVehicleIssues([v1, v2], "MULTI_VEHICLE");
      expect(issues).toContain("duplicatePlate");
    });

    it("passes with no issues when MULTI_VEHICLE has distinct valid plates", () => {
      const v1 = makeVehicle("v1", "1234-AA");
      const v2 = makeVehicle("v2", "5678-BB");
      const issues = getVehicleIssues([v1, v2], "MULTI_VEHICLE");
      expect(issues).toEqual([]);
    });
  });
});
