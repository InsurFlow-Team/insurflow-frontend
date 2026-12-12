import type {
  ClaimDetails,
  ClaimSummary,
  FieldAdjuster,
  GeoPoint,
} from "../types";

export interface ResolvedClaimAssignment {
  isAssigned: boolean;
  assignedId: string | null;
  assignedName: string | null;
  assignedCode: string | null;
  adjuster: FieldAdjuster | null;
}

export function resolveClaimAssignment(
  claim: ClaimSummary | null | undefined,
  claimDetails: ClaimDetails | null | undefined,
  adjusters: FieldAdjuster[] = [],
): ResolvedClaimAssignment {
  if (!claim) {
    return {
      isAssigned: false,
      assignedId: null,
      assignedName: null,
      assignedCode: null,
      adjuster: null,
    };
  }

  const rawAssigned =
    claim.assignedTo ??
    claimDetails?.assignment?.assignedTo ??
    (claimDetails as unknown as { assignedTo?: unknown })?.assignedTo ??
    (claimDetails as unknown as { adjuster?: unknown })?.adjuster ??
    (claimDetails as unknown as { fieldAdjuster?: unknown })?.fieldAdjuster ??
    (claimDetails as unknown as { adjusterId?: string })?.adjusterId;

  let assignedId: string | null = null;
  let assignedName: string | null = null;
  let assignedCode: string | null = null;

  if (typeof rawAssigned === "string") {
    assignedId = rawAssigned;
  } else if (rawAssigned && typeof rawAssigned === "object") {
    const obj = rawAssigned as Record<string, unknown>;
    assignedId = (obj.id as string) || (obj._id as string) || null;
    assignedName = (obj.name as string) || null;
    assignedCode = (obj.employeeCode as string) || null;
  }

  const matchedAdjuster =
    adjusters.find((adj) => {
      const adjId = adj.id || (adj as unknown as { _id?: string })._id;
      if (
        assignedId &&
        (adjId === assignedId ||
          adj.employeeCode === assignedId ||
          adj.id === assignedId)
      ) {
        return true;
      }
      if (assignedName && adj.name === assignedName) {
        return true;
      }
      return false;
    }) ?? null;

  if (matchedAdjuster) {
    assignedId = matchedAdjuster.id;
    assignedName = matchedAdjuster.name;
    assignedCode = matchedAdjuster.employeeCode;
  }

  const isAssigned =
    claim.status !== "NEW" ||
    Boolean(assignedId || assignedName || matchedAdjuster);

  return {
    isAssigned,
    assignedId,
    assignedName:
      assignedName ||
      (isAssigned ? "المعاين الميداني المكلف" : null),
    assignedCode: assignedCode || (matchedAdjuster?.employeeCode ?? null),
    adjuster: matchedAdjuster,
  };
}

export interface ClaimArrivalInfo {
  claimId: string;
  inspectorId: string;
  inspectorName: string;
  confirmedAt: string;
  confirmedBy: {
    id: string;
    name: string;
    role?: string;
  };
  proximityMeters?: number | null;
  method: "MANUAL" | "MANUAL_WITH_PROXIMITY";
}

export type InspectionProgressStatus =
  | "UNASSIGNED"
  | "ASSIGNED"
  | "ON_THE_WAY"
  | "ARRIVED"
  | "COMPLETED";

export interface InspectionProgress {
  step: 0 | 1 | 2 | 3 | 4;
  status: InspectionProgressStatus;
  labelAr: string;
  labelEn: string;
  colorClass: string;
  timestamp?: string | null;
  confirmedBy?: string | null;
}

const STORAGE_KEY = "insurflow_claim_arrival_records";

export function getAllArrivalRecords(): Record<string, ClaimArrivalInfo> {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return {};
    return JSON.parse(raw);
  } catch {
    return {};
  }
}

export function getArrivalRecord(claimId: string): ClaimArrivalInfo | null {
  const records = getAllArrivalRecords();
  return records[claimId] ?? null;
}

export function confirmArrival(
  claimId: string,
  inspectorId: string,
  inspectorName: string,
  user: { id: string; name: string; role?: string },
  proximityMeters?: number | null,
): ClaimArrivalInfo {
  const records = getAllArrivalRecords();
  const newRecord: ClaimArrivalInfo = {
    claimId,
    inspectorId,
    inspectorName,
    confirmedAt: new Date().toISOString(),
    confirmedBy: {
      id: user.id,
      name: user.name || "معاين ميداني",
      role: user.role,
    },
    proximityMeters: proximityMeters ?? null,
    method: proximityMeters !== undefined ? "MANUAL_WITH_PROXIMITY" : "MANUAL",
  };

  records[claimId] = newRecord;
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(records));
  } catch {
  }

  return newRecord;
}

export function clearArrivalRecord(claimId: string): void {
  const records = getAllArrivalRecords();
  delete records[claimId];
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(records));
  } catch {
  }
}

export function calculateDistanceKm(
  point1OrLat1: number | { latitude: number; longitude: number },
  lon1OrPoint2: number | { latitude: number; longitude: number },
  lat2?: number,
  lon2?: number,
): number {
  let latA: number;
  let lonA: number;
  let latB: number;
  let lonB: number;

  if (typeof point1OrLat1 === "object" && typeof lon1OrPoint2 === "object") {
    latA = point1OrLat1.latitude;
    lonA = point1OrLat1.longitude;
    latB = lon1OrPoint2.latitude;
    lonB = lon1OrPoint2.longitude;
  } else {
    latA = Number(point1OrLat1);
    lonA = Number(lon1OrPoint2);
    latB = Number(lat2);
    lonB = Number(lon2);
  }

  const R = 6371;
  const dLat = ((latB - latA) * Math.PI) / 180;
  const dLon = ((lonB - lonA) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((latA * Math.PI) / 180) *
      Math.cos((latB * Math.PI) / 180) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}

export function isNearAccident(
  inspectorLoc: GeoPoint | null | undefined,
  accidentLoc: GeoPoint | null | undefined,
  thresholdMeters = 100,
): { isNear: boolean; distanceMeters: number | null } {
  if (
    !inspectorLoc ||
    inspectorLoc.latitude == null ||
    inspectorLoc.longitude == null ||
    !accidentLoc ||
    accidentLoc.latitude == null ||
    accidentLoc.longitude == null
  ) {
    return { isNear: false, distanceMeters: null };
  }

  const distKm = calculateDistanceKm(
    inspectorLoc.latitude,
    inspectorLoc.longitude,
    accidentLoc.latitude,
    accidentLoc.longitude,
  );
  const distanceMeters = Math.round(distKm * 1000);

  return {
    isNear: distanceMeters <= thresholdMeters,
    distanceMeters,
  };
}

export function getInspectionProgress(
  claim: ClaimSummary | ClaimDetails,
  arrivalRecord?: ClaimArrivalInfo | null,
): InspectionProgress {
  const arrival = arrivalRecord ?? getArrivalRecord(claim.id);

  const isCompleted =
    claim.status === "SUBMITTED" ||
    claim.status === "UNDER_REVIEW" ||
    claim.status === "CORRECTION_REQUIRED" ||
    claim.status === "APPROVED" ||
    claim.status === "REJECTED" ||
    claim.status === "CLOSED";

  if (isCompleted) {
    return {
      step: 4,
      status: "COMPLETED",
      labelAr: "اكتملت المعاينة",
      labelEn: "Inspection Completed",
      colorClass: "bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border-emerald-500/20",
      timestamp: (claim as ClaimDetails).location?.capturedAt || arrival?.confirmedAt,
      confirmedBy: arrival?.confirmedBy.name,
    };
  }

  const hasInspectionLocation =
    (claim as ClaimDetails).location?.latitude != null &&
    (claim as ClaimDetails).location?.longitude != null;

  if (arrival || hasInspectionLocation) {
    return {
      step: 3,
      status: "ARRIVED",
      labelAr: "وصل إلى الموقع",
      labelEn: "Arrived at Scene",
      colorClass: "bg-blue-500/10 text-blue-700 dark:text-blue-300 border-blue-500/20",
      timestamp: arrival?.confirmedAt || (claim as ClaimDetails).location?.capturedAt,
      confirmedBy: arrival?.confirmedBy.name,
    };
  }

  const isAssigned =
    "assignedTo" in claim
      ? Boolean(claim.assignedTo?.name)
      : Boolean((claim as ClaimDetails).assignment?.assignedTo?.name);

  if (claim.status === "IN_PROGRESS") {
    return {
      step: 2,
      status: "ON_THE_WAY",
      labelAr: "في الطريق للموقع",
      labelEn: "On the Way",
      colorClass: "bg-amber-500/10 text-amber-700 dark:text-amber-300 border-amber-500/20",
    };
  }

  if (isAssigned || claim.status === "ASSIGNED" || claim.status === "PENDING_ACCEPTANCE") {
    return {
      step: 1,
      status: "ASSIGNED",
      labelAr: "تم التعيين",
      labelEn: "Assigned",
      colorClass: "bg-purple-500/10 text-purple-700 dark:text-purple-300 border-purple-500/20",
    };
  }

  return {
    step: 0,
    status: "UNASSIGNED",
    labelAr: "لم يتم التعيين",
    labelEn: "Unassigned",
    colorClass: "bg-gray-500/10 text-gray-700 dark:text-gray-300 border-gray-500/20",
  };
}
