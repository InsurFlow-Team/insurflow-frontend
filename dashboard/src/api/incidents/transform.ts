import type { AccidentIntakeDraft } from "../../types/accidents";
import type {
  CreateIncidentPayload,
  BackendVehicleItem,
  BackendPartyItem,
  IncidentType,
  Governorate,
} from "./types";
import { toConfirmedMapCoordinates } from "../../utils/map";
import { isCompatibleReporter } from "../../utils/reporter";


export function mapDraftToIncidentPayload(
  draft: AccidentIntakeDraft,
): CreateIncidentPayload {
  const time = draft.incidentTime?.trim() || "12:00";
  const formattedTime = time.length === 5 ? `${time}:00` : time;
  const dateStr =
    draft.incidentDate?.trim() || new Date().toISOString().slice(0, 10);
  const incidentAt = `${dateStr}T${formattedTime}+02:00`;

  const isMultiVehicle = draft.vehicleInvolvement === "MULTI_VEHICLE";
  const effectiveVehicles = isMultiVehicle
    ? draft.vehicles.filter(
        (v, index) => index === 0 || Boolean(v.plateNumber?.trim()),
      )
    : draft.vehicles.slice(0, 1);
  const coordinates = toConfirmedMapCoordinates(
    draft.location.latitude,
    draft.location.longitude,
    draft.location.pinConfirmed,
  );
  if (!coordinates) throw new Error("CONFIRMED_ACCIDENT_LOCATION_REQUIRED");

  const vehicles: BackendVehicleItem[] = effectiveVehicles.map((v, index) => {
    const isInsured = index === 0 || v.role === "INSURED" || v.clientId === draft.insuredVehicleClientId;

    const plate =
      v.plateNumber?.trim() ||
      (isInsured ? draft.verifiedPolicy?.vehicle.plateNumber : "") ||
      "";

    return {
      vehicleRole: isInsured ? "INSURED" : "THIRD_PARTY",
      plateRegion: "PALESTINIAN",
      plateNumber: plate || "UNKNOWN",
      vehicleId: isInsured && v.vehicleId ? v.vehicleId : undefined,
      make: v.make?.trim() || null,
      model: v.model?.trim() || null,
      year: v.year ? Number(v.year) : null,
      insurerName:
        !isInsured && v.thirdPartyInsurer ? v.thirdPartyInsurer : null,
    };
  });

  if (vehicles.length === 0) {
    vehicles.push({
      vehicleRole: "INSURED",
      plateRegion: "PALESTINIAN",
      plateNumber:
        draft.verifiedPolicy?.vehicle.plateNumber || "UNKNOWN",
    });
  }

  const partyClientIds: string[] = [];
  const parties: BackendPartyItem[] = draft.parties.map((p) => {
    const vIndex = effectiveVehicles.findIndex(
      (v) => v.clientId === p.vehicleClientId,
    );
    const vehicleIndex = vIndex >= 0 ? vIndex : 0;
    const vehicle = effectiveVehicles[vehicleIndex];
    const isInsuredVehicle =
      vehicleIndex === 0 ||
      vehicle?.role === "INSURED";

    let role: BackendPartyItem["role"] = "PASSENGER";
    if (p.role === "PEDESTRIAN") {
      role = "PEDESTRIAN";
    } else if (p.role === "PASSENGER") {
      role = "PASSENGER";
    } else if (p.role === "POLICYHOLDER") {
      role = "POLICYHOLDER";
    } else if (p.role === "OWNER") {
      role = "OWNER";
    } else if (p.role === "AUTHORIZED_REPRESENTATIVE") {
      role = "AUTHORIZED_REPRESENTATIVE";
    } else if (p.role === "WITNESS") {
      role = "WITNESS";
    } else if (p.role === "DRIVER" && isInsuredVehicle) {
      role = "INSURED_DRIVER";
    } else if (!isInsuredVehicle) {
      role = "THIRD_PARTY_DRIVER";
    }

    const hasId = Boolean(p.nationalId && p.nationalId.trim().length > 0);

    partyClientIds.push(p.clientId);
    return {
      partyType: "PERSON",
      role,
      fullName:
        p.fullName?.trim() || (isInsuredVehicle ? "المؤمن له" : "طرف ثالث"),
      phone: p.phone?.trim() || undefined,
      ...(hasId
        ? {
            idType: "PALESTINIAN_ID",
            idNumber: p.nationalId.trim(),
          }
        : {}),
      licenseClass:
        role === "THIRD_PARTY_DRIVER"
          ? p.licenseNumber?.trim() || undefined
          : undefined,
      vehicleIndex,
    };
  });

  if (!parties.length) throw new Error("PARTY_REQUIRED");
  const reporterPartyIndex = partyClientIds.findIndex((clientId) => clientId === draft.reporterPartyClientId);
  const reporterParty = reporterPartyIndex >= 0 ? draft.parties[reporterPartyIndex] : undefined;
  if (!draft.reporterCapacity || !reporterParty || !isCompatibleReporter(reporterParty, effectiveVehicles, draft.reporterCapacity)) {
    throw new Error("INVALID_REPORTER_REF");
  }

  const damagedItems = (draft.damagedProperties || []).map((item) => ({
    itemType: (item.propertyType === "BUILDING" ? "BUILDING" : "OTHER") as
      | "BUILDING"
      | "OTHER",
    description:
      item.description?.trim() || item.propertyType || "ممتلكات متضررة",
  }));

  return {
    incidentType: (draft.incidentType as IncidentType) || "COLLISION",
    incidentLocation: draft.location.description?.trim() || "غير محدد",
    incidentAt,
    governorate:
      (draft.location.governorate as Governorate) || "RAMALLAH_AL_BIREH",
    reportSource: "AGREED_STATEMENT",
    injuriesReported: false,
    description: draft.duplicateOverrideReason?.trim()
      ? `${draft.description?.trim() || ""}\n[مبرر متابعة الحادث كحادث مستقل وتجاوز التكرار]: ${draft.duplicateOverrideReason.trim()}`.trim()
      : draft.description?.trim() || undefined,
    latitude: coordinates.latitude,
    longitude: coordinates.longitude,
    vehicles,
    parties,
    reporter: { partyIndex: reporterPartyIndex, capacity: draft.reporterCapacity },
    ...(damagedItems.length > 0 ? { damagedItems } : {}),
  };
}
