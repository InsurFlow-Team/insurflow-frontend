import { describe, it, expect } from "vitest";
import { mapDraftToIncidentPayload } from "./transform";
import type { AccidentIntakeDraft } from "../../types/accidents";

describe("mapDraftToIncidentPayload", () => {
  const baseDraft: AccidentIntakeDraft = {
    incidentDate: "2026-10-25",
    incidentTime: "14:30",
    source: "CALL_CENTER",
    callerRelationship: "OWNER",
    incidentType: "COLLISION",
    vehicleInvolvement: "MULTI_VEHICLE",
    location: {
      description: "رام الله - الماصيون",
      latitude: "31.9038",
      longitude: "35.2034",
      pinConfirmed: true,
    },
    description: "حادث تصادم بين مركبتين عند التقاطع مما أدى لأضرار أمامية",
    estimatedSpeedKph: "40",
    insuredVehicleClientId: "veh-1",
    verifiedPolicy: null,
    reporterCapacity: "DRIVER_AT_TIME",
    reporterPartyClientId: "party-1",
    vehicles: [
      {
        clientId: "veh-1",
        role: "INSURED",
        plateNumber: "123490",
        vehicleId: "veh-db-1",
        make: "Hyundai",
        model: "Tucson",
        year: "2022",
        color: "فضي",
      },
      {
        clientId: "veh-2",
        role: "THIRD_PARTY",
        plateNumber: "654321",
        make: "Kia",
        model: "Sportage",
        year: "2021",
        color: "أبيض",
        thirdPartyInsurer: "شركة المشرق للتأمين",
      },
    ],
    parties: [
      {
        clientId: "party-1",
        role: "DRIVER",
        vehicleClientId: "veh-1",
        fullName: "أحمد محمد",
        nationalId: "900123456",
        phone: "+970599123456",
        licenseNumber: "",
      },
      {
        clientId: "party-2",
        role: "THIRD_PARTY",
        vehicleClientId: "veh-2",
        fullName: "خالد سعيد",
        nationalId: "900654321",
        phone: "+970599654321",
        licenseNumber: "C1",
      },
    ],
    damagedProperties: [
      {
        clientId: "prop-1",
        propertyType: "BUILDING",
        description: "عمود إنارة متضرر",
        ownerName: null,
        estimatedDamageValue: null,
      },
    ],
    evidence: [],
  };

  it("maps vehicles with INSURED and THIRD_PARTY roles and details", () => {
    const payload = mapDraftToIncidentPayload(baseDraft);

    expect(payload.vehicles).toHaveLength(2);
    expect(payload.vehicles[0]).toEqual({
      vehicleRole: "INSURED",
      plateRegion: "PALESTINIAN",
      plateNumber: "123490",
      vehicleId: "veh-db-1",
      make: "Hyundai",
      model: "Tucson",
      year: 2022,
      insurerName: null,
    });

    expect(payload.vehicles[1]).toEqual({
      vehicleRole: "THIRD_PARTY",
      plateRegion: "PALESTINIAN",
      plateNumber: "654321",
      vehicleId: undefined,
      make: "Kia",
      model: "Sportage",
      year: 2021,
      insurerName: "شركة المشرق للتأمين",
    });
  });

  it("preserves canonical hyphenated plates without RTL reordering", () => {
    const payload = mapDraftToIncidentPayload({
      ...baseDraft,
      vehicles: [
        { ...baseDraft.vehicles[0], plateNumber: "1-1000-H" },
        { ...baseDraft.vehicles[1], plateNumber: "1-1001-H" },
      ],
    });

    expect(payload.vehicles.map((vehicle) => vehicle.plateNumber)).toEqual([
      "1-1000-H",
      "1-1001-H",
    ]);
  });

  it("maps parties and associates vehicleIndex and roles accurately", () => {
    const payload = mapDraftToIncidentPayload(baseDraft);

    expect(payload.parties).toHaveLength(2);
    // Insured driver remains distinct from policyholder with vehicleIndex 0
    expect(payload.parties[0]).toEqual({
      partyType: "PERSON",
      role: "INSURED_DRIVER",
      fullName: "أحمد محمد",
      idType: "PALESTINIAN_ID",
      idNumber: "900123456",
      phone: "+970599123456",
      licenseClass: undefined,
      vehicleIndex: 0,
    });

    // Second vehicle party maps to THIRD_PARTY_DRIVER with vehicleIndex 1
    expect(payload.parties[1]).toEqual({
      partyType: "PERSON",
      role: "THIRD_PARTY_DRIVER",
      fullName: "خالد سعيد",
      idType: "PALESTINIAN_ID",
      idNumber: "900654321",
      phone: "+970599654321",
      licenseClass: "C1",
      vehicleIndex: 1,
    });
  });

  it("formats incidentAt as a valid ISO string with location coordinates", () => {
    const payload = mapDraftToIncidentPayload(baseDraft);

    expect(payload.incidentAt).toContain("2026-10-25");
    expect(payload.incidentLocation).toBe("رام الله - الماصيون");
    expect(payload.latitude).toBeCloseTo(31.9038);
    expect(payload.longitude).toBeCloseTo(35.2034);
    expect(payload.damagedItems).toHaveLength(1);
    expect(payload.damagedItems?.[0].description).toBe("عمود إنارة متضرر");
  });

  it("rejects missing, invalid, or unconfirmed coordinates instead of fabricating an incident location", () => {
    expect(() => mapDraftToIncidentPayload({ ...baseDraft, location: { ...baseDraft.location, pinConfirmed: false } })).toThrow("CONFIRMED_ACCIDENT_LOCATION_REQUIRED");
    expect(() => mapDraftToIncidentPayload({ ...baseDraft, location: { ...baseDraft.location, latitude: "91" } })).toThrow("CONFIRMED_ACCIDENT_LOCATION_REQUIRED");
    expect(() => mapDraftToIncidentPayload({ ...baseDraft, location: { ...baseDraft.location, longitude: "" } })).toThrow("CONFIRMED_ACCIDENT_LOCATION_REQUIRED");
  });

  it("supports dual-insured scenarios where both vehicles belong to our company", () => {
    const dualDraft: AccidentIntakeDraft = {
      ...baseDraft,
      vehicles: [
        baseDraft.vehicles[0],
        {
          ...baseDraft.vehicles[1],
          role: "INSURED",
          vehicleId: "veh-db-2",
          verifiedPolicy: {
            isEligible: true,
            policy: {
              id: "pol-2",
              policyNumber: "POL-2000",
              status: "ACTIVE",
              startDate: "2026-01-01",
              expiryDate: "2027-01-01",
            },
            vehicle: {
              id: "veh-db-2",
              plateNumber: "654321",
              make: "Kia",
              model: "Sportage",
            },
            customer: {
              id: "cust-2",
              fullName: "خالد سعيد",
              phone: "+970599654321",
            },
          },
        },
      ],
    };

    const payload = mapDraftToIncidentPayload(dualDraft);
    expect(payload.vehicles[0].vehicleRole).toBe("INSURED");
    expect(payload.vehicles[1].vehicleRole).toBe("INSURED");
    expect(payload.vehicles[1].vehicleId).toBe("veh-db-2");
  });

  it("registers a manually involved third-party vehicle without requiring or using its policy lookup", () => {
    const draft: AccidentIntakeDraft = {
      ...baseDraft,
      vehicles: [
        baseDraft.vehicles[0],
        {
          ...baseDraft.vehicles[1],
          role: "THIRD_PARTY",
          lookupStatus: "ambiguous",
          vehicleId: "company-vehicle-id",
          policyId: "company-policy-id",
          verifiedPolicy: baseDraft.verifiedPolicy,
          thirdPartyInsurer: "OTHER",
        },
      ],
    };
    const payload = mapDraftToIncidentPayload(draft);
    expect(payload.vehicles[1]).toMatchObject({ vehicleRole: "THIRD_PARTY", plateNumber: "654321", insurerName: "OTHER" });
    expect(payload.vehicles[1].vehicleId).toBeUndefined();
  });

  it("serializes the canonical insured plate and registry vehicleId even before role is assigned", () => {
    const draft: AccidentIntakeDraft = {
      ...baseDraft,
      vehicles: [{ ...baseDraft.vehicles[0], role: undefined }],
    };
    const payload = mapDraftToIncidentPayload(draft);
    expect(payload.vehicles[0]).toMatchObject({
      vehicleRole: "INSURED",
      plateNumber: "123490",
      vehicleId: "veh-db-1",
    });
  });
});
