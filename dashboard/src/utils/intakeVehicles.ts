import type { AccidentVehicleDraft } from "../types/accidents";

export function normalizePlate(plate?: string | null): string {
  if (!plate) return "";
  return plate.replace(/[\s\-_/\\.]/g, "").toUpperCase();
}

export function getDuplicatePlateClientIds(
  vehicles: AccidentVehicleDraft[],
): Set<string> {
  const duplicateIds = new Set<string>();
  const seenPlates = new Map<string, string>();

  for (const vehicle of vehicles) {
    const norm = normalizePlate(vehicle.plateNumber);
    if (!norm) continue;

    if (seenPlates.has(norm)) {
      duplicateIds.add(seenPlates.get(norm)!);
      duplicateIds.add(vehicle.clientId);
    } else {
      seenPlates.set(norm, vehicle.clientId);
    }
  }

  return duplicateIds;
}

export function hasDuplicatePlates(vehicles: AccidentVehicleDraft[]): boolean {
  return getDuplicatePlateClientIds(vehicles).size > 0;
}

export type VehicleIssueCode =
  | "duplicatePlate"
  | "secondaryPlateRequired"
  | "multipleVehiclesRequired"
  | "invalidPlateFormat";

export function getInsuredVehicle(
  vehicles: AccidentVehicleDraft[],
  insuredVehicleClientId?: string | null,
): AccidentVehicleDraft | undefined {
  return (
    vehicles.find((vehicle) => vehicle.clientId === insuredVehicleClientId) ??
    vehicles.find((vehicle) => vehicle.role === "INSURED") ??
    vehicles[0]
  );
}

export function isRegistryLinked(vehicle?: AccidentVehicleDraft | null): boolean {
  // Use the authoritative lookupStatus from the backend response.
  // A successful lookup sets lookupStatus = "found", which is the only state
  // that confirms the vehicle is in the company's insurance registry.
  // Falling back to vehicleId alone is insufficient: a lookup can succeed
  // and set lookupStatus = "found" even when vehicleId is null (e.g. the
  // backend omits the id from the response but the vehicle is verified).
  if (vehicle?.lookupStatus === "found") return true;
  // Legacy fallback: if lookupStatus was never set but vehicleId is present,
  // treat as linked (preserves backward-compat with older draft states).
  if (!vehicle?.lookupStatus && Boolean(vehicle?.vehicleId)) return true;
  return false;
}

export function getVehicleIssues(
  vehicles: AccidentVehicleDraft[],
  involvement: string = "SINGLE_VEHICLE",
): VehicleIssueCode[] {
  const issues = new Set<VehicleIssueCode>();

  if (hasDuplicatePlates(vehicles)) {
    issues.add("duplicatePlate");
  }

  if (involvement === "MULTI_VEHICLE") {
    if (vehicles.length < 2) {
      issues.add("multipleVehiclesRequired");
    }

    const secondaryVehicles = vehicles.slice(1);
    const hasMissingPlate = secondaryVehicles.some(
      (v) => !v.plateNumber || !v.plateNumber.trim(),
    );
    if (hasMissingPlate) {
      issues.add("secondaryPlateRequired");
    }

    const hasTooShortPlate = secondaryVehicles.some(
      (v) =>
        v.plateNumber &&
        v.plateNumber.trim().length > 0 &&
        v.plateNumber.trim().length < 2,
    );
    if (hasTooShortPlate) {
      issues.add("invalidPlateFormat");
    }
  }

  return [...issues];
}
