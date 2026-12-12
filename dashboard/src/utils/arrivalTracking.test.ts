// @vitest-environment jsdom
import { describe, it, expect, beforeEach } from "vitest";
import {
  calculateDistanceKm,
  isNearAccident,
  confirmArrival,
  getArrivalRecord,
  getAllArrivalRecords,
  clearArrivalRecord,
  getInspectionProgress,
} from "./arrivalTracking";
import type { ClaimSummary } from "../types";

describe("arrivalTracking utilities", () => {
  beforeEach(() => {
    localStorage.clear();
  });

  describe("calculateDistanceKm", () => {
    it("returns 0 for identical coordinates", () => {
      const p = { latitude: 31.9038, longitude: 35.2034 };
      expect(calculateDistanceKm(p, p)).toBe(0);
    });

    it("calculates realistic distance between Ramallah and Jerusalem (~15km)", () => {
      const ramallah = { latitude: 31.9038, longitude: 35.2034 };
      const jerusalem = { latitude: 31.7683, longitude: 35.2137 };
      const dist = calculateDistanceKm(ramallah, jerusalem);
      expect(dist).toBeGreaterThan(13);
      expect(dist).toBeLessThan(17);
    });
  });

  describe("isNearAccident (100m proximity check)", () => {
    it("returns true when distance is less than 100m", () => {
      const loc1 = { latitude: 31.9038, longitude: 35.2034 };
      const loc2 = { latitude: 31.904, longitude: 35.2034 };
      const res = isNearAccident(loc1, loc2, 100);
      expect(res.isNear).toBe(true);
      expect(res.distanceMeters).toBeLessThan(100);
    });

    it("returns false when distance is over 100m", () => {
      const loc1 = { latitude: 31.9038, longitude: 35.2034 };
      const loc2 = { latitude: 31.91, longitude: 35.2034 };
      const res = isNearAccident(loc1, loc2, 100);
      expect(res.isNear).toBe(false);
      expect(res.distanceMeters).toBeGreaterThan(100);
    });
  });

  describe("confirmArrival & persistence", () => {
    it("stores and retrieves arrival record by claimId", () => {
      expect(getArrivalRecord("claim-1")).toBeNull();

      const user = { id: "user-1", name: "Ahmad Inspector", role: "FIELD_ADJUSTER" };
      const record = confirmArrival(
        "claim-1",
        "adj-1",
        "Ahmad Inspector",
        user,
      );

      expect(record.claimId).toBe("claim-1");
      expect(record.inspectorId).toBe("adj-1");
      expect(record.inspectorName).toBe("Ahmad Inspector");
      expect(record.confirmedBy.id).toBe("user-1");
      expect(record.confirmedAt).toBeTruthy();

      const retrieved = getArrivalRecord("claim-1");
      expect(retrieved).toEqual(record);

      const all = getAllArrivalRecords();
      expect(all["claim-1"]).toEqual(record);

      clearArrivalRecord("claim-1");
      expect(getArrivalRecord("claim-1")).toBeNull();
    });
  });

  describe("getInspectionProgress", () => {
    const baseClaim: ClaimSummary = {
      id: "claim-100",
      claimNumber: "CLM-100",
      status: "NEW",
      customerName: "Omar",
      initialPlateNumber: "1234",
      createdAt: new Date().toISOString(),
    };

    it("returns UNASSIGNED step 0 when claim has no assignedTo", () => {
      const progress = getInspectionProgress(baseClaim);
      expect(progress.step).toBe(0);
      expect(progress.status).toBe("UNASSIGNED");
    });

    it("returns ASSIGNED step 1 when assignedTo exists with NEW or PENDING status", () => {
      const assigned = {
        ...baseClaim,
        status: "NEW" as const,
        assignedTo: { id: "adj-1", name: "Ahmad", employeeCode: "EMP-001" },
      };
      const progress = getInspectionProgress(assigned);
      expect(progress.step).toBe(1);
      expect(progress.status).toBe("ASSIGNED");
    });

    it("returns ON_THE_WAY step 2 when status is IN_PROGRESS and no arrival record", () => {
      const inProgress = {
        ...baseClaim,
        status: "IN_PROGRESS" as const,
        assignedTo: { id: "adj-1", name: "Ahmad", employeeCode: "EMP-001" },
      };
      const progress = getInspectionProgress(inProgress);
      expect(progress.step).toBe(2);
      expect(progress.status).toBe("ON_THE_WAY");
    });

    it("returns ARRIVED step 3 when arrival has been confirmed", () => {
      const user = { id: "adj-1", name: "Ahmad", role: "FIELD_ADJUSTER" };
      confirmArrival("claim-100", "adj-1", "Ahmad", user);
      const inProgress = {
        ...baseClaim,
        status: "IN_PROGRESS" as const,
        assignedTo: { id: "adj-1", name: "Ahmad", employeeCode: "EMP-001" },
      };
      const progress = getInspectionProgress(inProgress);
      expect(progress.step).toBe(3);
      expect(progress.status).toBe("ARRIVED");
    });

    it("returns COMPLETED step 4 when claim is SUBMITTED or APPROVED", () => {
      const submitted = {
        ...baseClaim,
        status: "SUBMITTED" as const,
        assignedTo: { id: "adj-1", name: "Ahmad", employeeCode: "EMP-001" },
      };
      const progress = getInspectionProgress(submitted);
      expect(progress.step).toBe(4);
      expect(progress.status).toBe("COMPLETED");
    });
  });
});
