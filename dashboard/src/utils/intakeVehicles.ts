import type { AccidentVehicleDraft } from "../types/accidents";

/**
 * Normalizes a license plate number for duplicate comparison by
 * stripping all spaces, hyphens, slashes, and dots and converting to uppercase.
 * Example: "1234 - AA" -> "1234AA"
 * Example: "1234/AA" -> "1234AA"
 */
export function normalizePlate(plate?: string | null): string {
  if (!plate) return "";
  return plate.replace(/[\s\-_/\\.]/g, "").toUpperCase();
}

/**
 * Returns a Set of vehicle clientIds that have duplicate plate numbers.
 * An empty plate number is ignored and not flagged as a duplicate.
 */
export function getDuplicatePlateClientIds(
  vehicles: AccidentVehicleDraft[],
): Set<string> {
  const duplicateIds = new Set<string>();
  const seenPlates = new Map<string, string>(); // normalizedPlate -> clientId

  for (const vehicle of vehicles) {
    const norm = normalizePlate(vehicle.plateNumber);
    if (!norm) continue;

    if (seenPlates.has(norm)) {
      // Both the first vehicle and the current duplicate vehicle get flagged
      duplicateIds.add(seenPlates.get(norm)!);
      duplicateIds.add(vehicle.clientId);
    } else {
      seenPlates.set(norm, vehicle.clientId);
    }
  }

  return duplicateIds;
}

/**
 * Helper to check if any duplicate plate numbers exist across vehicles.
 */
export function hasDuplicatePlates(vehicles: AccidentVehicleDraft[]): boolean {
  return getDuplicatePlateClientIds(vehicles).size > 0;
}

export type VehicleIssueCode =
  | "duplicatePlate"
  | "secondaryPlateRequired"
  | "multipleVehiclesRequired"
  | "invalidPlateFormat";

/**
 * Resolves the single insured/primary vehicle without relying on the optional
 * `role` field. Drafts created by the hook only gain `role` after a lookup, so
 * the explicit insured reference and the first vehicle are authoritative.
 */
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

/** Registry linkage exists only when a backend vehicle identifier was returned. */
export function isRegistryLinked(vehicle?: AccidentVehicleDraft | null): boolean {
  return Boolean(vehicle?.vehicleId);
}


/**
 * Validates vehicles for Step 2 of the accident intake wizard.
 * If MULTI_VEHICLE is chosen, ensures all secondary vehicles have non-empty valid plates,
 * at least 2 vehicles exist, and no duplicates are present.
 */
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
