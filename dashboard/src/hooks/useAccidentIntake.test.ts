// @vitest-environment jsdom
import { describe, expect, it } from "vitest";
import { act, renderHook } from "@testing-library/react";
import { useAccidentIntake } from "./useAccidentIntake";
import type { PolicyVerificationResponse } from "../types";
import type { AccidentIntakeSource } from "../types/accidents";

const verified: PolicyVerificationResponse = {
  isEligible: true,
  policy: {
    id: "p-1",
    policyNumber: "POL-1000",
    status: "ACTIVE",
    startDate: "2025-01-01",
    expiryDate: "2027-12-31",
  },
  vehicle: {
    id: "v-1",
    plateNumber: "ABC-1234",
    make: "Toyota",
    model: "Camry",
    year: 2022,
    color: "White",
  },
  customer: {
    id: "c-1",
    fullName: "John Doe",
    phone: "+1234567890",
  },
};

function setupWithLookup(source: AccidentIntakeSource = "DRIVER_APP") {
  const rendered = renderHook(() => useAccidentIntake());
  act(() => {
    rendered.result.current.applyPreliminaryLookup({
      source,
      incidentDate: "2026-10-21",
      plateNumber: "ABC-1234",
      verifiedPolicy: verified,
    });
  });
  return rendered;
}

describe("useAccidentIntake — auto driver party", () => {
  it("creates one prefilled DRIVER party for a driver-app report", () => {
    const { result } = setupWithLookup("DRIVER_APP");

    expect(result.current.draft.parties).toHaveLength(1);
    const [driver] = result.current.draft.parties;
    expect(driver.role).toBe("DRIVER");
    expect(driver.autoCreated).toBe(true);
    expect(driver.fullName).toBe("John Doe");
    expect(driver.phone).toBe("+1234567890");
    expect(driver.vehicleClientId).toBe(result.current.draft.vehicles[0].clientId);
    expect(driver.nationalId).toBe("");
    expect(driver.licenseNumber).toBe("");
  });

  it("does not create a party for a call-center report", () => {
    const { result } = setupWithLookup("CALL_CENTER");
    expect(result.current.draft.parties).toHaveLength(0);
  });

  it("never creates a second driver when one already exists", () => {
    const { result } = setupWithLookup("DRIVER_APP");
    act(() => {
      result.current.applyPreliminaryLookup({
        source: "DRIVER_APP",
        incidentDate: "2026-10-21",
        plateNumber: "ABC-1234",
        verifiedPolicy: verified,
      });
    });
    expect(result.current.draft.parties).toHaveLength(1);
  });

  it("keeps a manually added driver instead of replacing it", () => {
    const { result } = renderHook(() => useAccidentIntake());
    act(() => {
      result.current.addParty("DRIVER");
    });
    act(() => {
      result.current.applyPreliminaryLookup({
        source: "DRIVER_APP",
        incidentDate: "2026-10-21",
        plateNumber: "ABC-1234",
        verifiedPolicy: verified,
      });
    });

    expect(result.current.draft.parties).toHaveLength(1);
    expect(result.current.draft.parties[0].autoCreated).toBeUndefined();
  });

  it("copies the verified customer into a manually added driver", () => {
    const { result } = setupWithLookup("CALL_CENTER");
    act(() => {
      result.current.addParty("DRIVER");
    });

    const [driver] = result.current.draft.parties;
    expect(driver.fullName).toBe("John Doe");
    expect(driver.phone).toBe("+1234567890");
  });

  it("leaves fields empty when adding a second party", () => {
    const { result } = setupWithLookup("CALL_CENTER");
    act(() => {
      result.current.addParty("DRIVER");
    });
    act(() => {
      result.current.addParty();
    });

    expect(result.current.draft.parties).toHaveLength(2);
    const secondParty = result.current.draft.parties[1];
    expect(secondParty.role).toBe("THIRD_PARTY");
    expect(secondParty.fullName).toBe("");
    expect(secondParty.phone).toBe("");
    expect(secondParty.nationalId).toBe("");
    expect(secondParty.licenseNumber).toBe("");
  });

  it("removes the auto party when the incident date clears verification", () => {
    const { result } = setupWithLookup("DRIVER_APP");
    act(() => {
      result.current.updateDraft({ incidentDate: "2026-10-22" });
    });

    expect(result.current.draft.parties).toHaveLength(0);
    expect(result.current.draft.verifiedPolicy).toBeNull();
  });

  it("removes the auto party when its vehicle plate changes", () => {
    const { result } = setupWithLookup("DRIVER_APP");
    const vehicleClientId = result.current.draft.vehicles[0].clientId;
    act(() => {
      result.current.updateVehicle(vehicleClientId, {
        plateNumber: "9999-XX",
      });
    });

    expect(result.current.draft.parties).toHaveLength(0);
    expect(result.current.draft.vehicles[0].lookupStatus).toBe("idle");
  });

  it("keeps the auto party while a re-check is pending, drops it on failure", () => {
    const { result } = setupWithLookup("DRIVER_APP");
    const vehicleClientId = result.current.draft.vehicles[0].clientId;

    act(() => {
      result.current.beginVehicleLookup(vehicleClientId);
    });
    expect(result.current.draft.parties).toHaveLength(1);

    act(() => {
      result.current.setVehicleLookupFailure(vehicleClientId, "notFound");
    });
    expect(result.current.draft.parties).toHaveLength(0);

    act(() => {
      result.current.setVehicleLookupResult(vehicleClientId, verified);
    });
    expect(result.current.draft.parties).toHaveLength(1);
    expect(result.current.draft.parties[0].fullName).toBe("John Doe");
  });

  it("keeps the auto party when another vehicle is removed", () => {
    const { result } = setupWithLookup("DRIVER_APP");
    act(() => {
      result.current.addVehicle();
    });

    // The auto party belongs to the first vehicle — removing the second one
    // must not touch it.
    act(() => {
      result.current.removeVehicle(result.current.draft.vehicles[1].clientId);
    });
    expect(result.current.draft.parties).toHaveLength(1);
  });

  it("drops the auto party when its own vehicle is removed", () => {
    const { result } = setupWithLookup("DRIVER_APP");
    const linkedVehicleId = result.current.draft.vehicles[0].clientId;
    act(() => {
      result.current.addVehicle();
    });

    act(() => {
      result.current.removeVehicle(linkedVehicleId);
    });
    expect(result.current.draft.vehicles).toHaveLength(1);
    expect(result.current.draft.parties).toHaveLength(0);
  });
});

describe("useAccidentIntake — contextual people", () => {
  it("adds multiple vehicles without changing existing people or references", () => {
    const { result } = setupWithLookup("DRIVER_APP");
    const originalParty = result.current.draft.parties[0];

    act(() => result.current.addVehicle());

    expect(result.current.draft.vehicles).toHaveLength(2);
    expect(result.current.draft.parties[0]).toMatchObject(originalParty);
    expect(result.current.draft.parties[0].vehicleClientId).toBe(originalParty.vehicleClientId);
  });

  it("associates a contextual person with the explicit stable vehicle reference without inferring a driver", () => {
    const { result } = setupWithLookup("CALL_CENTER");
    act(() => result.current.addVehicle());
    const secondVehicleId = result.current.draft.vehicles[1].clientId;

    act(() => result.current.addParty("OTHER", secondVehicleId));

    expect(result.current.draft.parties).toEqual([
      expect.objectContaining({ role: "OTHER", vehicleClientId: secondVehicleId }),
    ]);
  });

  it("keeps witnesses deliberately unassigned", () => {
    const { result } = setupWithLookup("CALL_CENTER");
    act(() => result.current.addParty("WITNESS", ""));
    expect(result.current.draft.parties[0]).toMatchObject({ role: "WITNESS", vehicleClientId: "" });
  });

  it("prefills only supported registered-customer fields and retains their provenance", () => {
    const { result } = setupWithLookup("CALL_CENTER");
    const vehicleId = result.current.draft.vehicles[0].clientId;

    act(() => result.current.addRegisteredParty(vehicleId));

    expect(result.current.draft.parties).toEqual([
      expect.objectContaining({
        role: "OTHER", vehicleClientId: vehicleId, fullName: "John Doe", phone: "+1234567890",
        nationalId: "", licenseNumber: "", registryCustomerId: "c-1", registrySource: "POLICY_VERIFICATION",
      }),
    ]);
  });

  it("does not add a duplicate registered person for the same vehicle", () => {
    const { result } = setupWithLookup("CALL_CENTER");
    const vehicleId = result.current.draft.vehicles[0].clientId;
    act(() => {
      result.current.addRegisteredParty(vehicleId);
      result.current.addRegisteredParty(vehicleId);
    });
    expect(result.current.draft.parties).toHaveLength(1);
  });

  it("does not fabricate a registered person when a vehicle has no registry customer", () => {
    const { result } = renderHook(() => useAccidentIntake());
    const vehicleId = result.current.draft.vehicles[0].clientId;
    act(() => result.current.addRegisteredParty(vehicleId));
    expect(result.current.draft.parties).toEqual([]);
  });
});

describe("useAccidentIntake — registry linkage", () => {
  it("preserves linkage when a lookup applies a canonical plate that differs from the typed plate", () => {
    const { result } = renderHook(() => useAccidentIntake());
    const clientId = result.current.draft.vehicles[0].clientId;

    act(() => result.current.updateVehicle(clientId, { plateNumber: "11000h", role: "INSURED" }));
    act(() => result.current.updateVehicle(clientId, {
      plateNumber: "1-1000-H",
      vehicleId: "db-v1",
      make: "Kia",
      model: "Picanto",
      year: "2021",
      color: "White",
      lookupStatus: "found",
      role: "INSURED",
    }));

    expect(result.current.draft.vehicles[0]).toMatchObject({
      plateNumber: "1-1000-H",
      vehicleId: "db-v1",
      lookupStatus: "found",
    });
  });

  it("invalidates linkage when the plate is edited manually", () => {
    const { result } = renderHook(() => useAccidentIntake());
    const clientId = result.current.draft.vehicles[0].clientId;

    act(() => result.current.updateVehicle(clientId, { plateNumber: "1-1000-H", vehicleId: "db-v1", lookupStatus: "found" }));
    act(() => result.current.updateVehicle(clientId, { plateNumber: "2-2000-H" }));

    expect(result.current.draft.vehicles[0].vehicleId).toBeNull();
    expect(result.current.draft.vehicles[0].lookupStatus).toBe("idle");
  });
});
