import type { ClaimStatus } from "./core";
import type { PolicyVerificationResponse } from "./policy";

export type AccidentIncidentType =
  | "COLLISION"
  | "REAR_END_COLLISION"
  | "SIDE_IMPACT"
  | "PARKING_DAMAGE"
  | "OTHER";

export type AccidentVehicleInvolvement = "SINGLE_VEHICLE" | "MULTI_VEHICLE";

export type AccidentIntakeSource = "DRIVER_APP" | "CALL_CENTER";

export type AccidentPartyRole =
  | "DRIVER"
  | "POLICYHOLDER"
  | "AUTHORIZED_REPRESENTATIVE"
  | "WITNESS"
  | "OWNER"
  | "PASSENGER"
  | "PEDESTRIAN"
  | "THIRD_PARTY"
  | "OTHER";

export type AccidentEvidenceType =
  | "ACCIDENT_PHOTO"
  | "DRIVER_LICENSE"
  | "NATIONAL_ID"
  | "VEHICLE_DOCUMENT"
  | "POLICY_DOCUMENT"
  | "OTHER";

/**
 * Lifecycle of a per-vehicle policy lookup against the existing
 * `POST /policies/verify` contract. Mirrors the UI states required by the
 * preliminary lookup flow without inventing backend statuses.
 *
 * - "idle"      : no lookup attempted yet
 * - "checking"  : lookup in flight
 * - "found"     : verify returned a PolicyVerificationResponse
 * - "notFound"  : verify failed with POLICY_NOT_FOUND / VEHICLE_NOT_FOUND
 * - "ambiguous" : more than one company policy matched; none was selected
 * - "unavailable": lookup failed for a service, permission, or network reason
 */
export type AccidentVehicleLookupStatus =
  | "idle"
  | "checking"
  | "found"
  | "notFound"
  | "ambiguous"
  | "unavailable";

export interface AccidentLocationDraft {
  description: string;
  governorate?: string;
  latitude: string;
  longitude: string;
  /** Set only by the officer selecting a pin in LocationMapPicker. */
  pinConfirmed?: boolean;
}

export interface AccidentVehicleDraft {
  clientId: string;
  plateNumber: string;
  make: string;
  model: string;
  year: string;
  color: string;
  // Per-vehicle identifiers reused from a successful `POST /policies/verify`
  // so an existing company vehicle/policy/customer record is never duplicated.
  // All optional: a vehicle may be unknown or manually entered.
  vehicleId?: string | null;
  policyId?: string | null;
  customerId?: string | null;
  // Result of the per-vehicle preliminary lookup (idle until attempted).
  lookupStatus?: AccidentVehicleLookupStatus;
  // Full verification payload returned for this vehicle, when found.
  verifiedPolicy?: PolicyVerificationResponse | null;
  /** Optional third-party insurance company for other vehicles involved */
  thirdPartyInsurer?: string;
  /** Optional accident / Najm / Traffic police reference number */
  reportReference?: string;
  /** Read-only customer data returned by an existing company lookup. */
  registryCustomer?: {
    customerId: string;
    fullName: string;
    phone: string;
    source: "POLICY_VERIFICATION" | "VEHICLE_LOOKUP";
  } | null;
  /** Role of vehicle (INSURED if verified with our company, otherwise THIRD_PARTY) */
  role?: "INSURED" | "THIRD_PARTY" | "OTHER";
}

export interface AccidentPartyDraft {
  clientId: string;
  role: AccidentPartyRole;
  fullName: string;
  phone: string;
  nationalId: string;
  licenseNumber: string;
  vehicleClientId: string;
  /**
   * True when this party was seeded automatically from a successful policy
   * verification (DRIVER_APP source) instead of typed by the officer. Such a
   * party is editable — the driver may differ from the policy owner — and is
   * removed together with the lookup result that produced it.
   */
  autoCreated?: boolean;
  /** Registry provenance is retained independently from editable intake fields. */
  registryCustomerId?: string;
  registrySource?: "POLICY_VERIFICATION" | "VEHICLE_LOOKUP";
}

export interface AccidentEvidenceDraft {
  clientId: string;
  type: AccidentEvidenceType;
  file: File;
}

export interface AccidentDamagedPropertyDraft {
  clientId: string;
  propertyType: string;
  description: string;
  ownerName: string | null;
  estimatedDamageValue: string | null;
}

export interface AccidentIntakeDraft {
  source: AccidentIntakeSource | "";
  callerRelationship: string | null;
  incidentType: AccidentIncidentType | "";
  vehicleInvolvement: AccidentVehicleInvolvement | "";
  incidentDate: string;
  incidentTime: string;
  description: string;
  location: AccidentLocationDraft;
  estimatedSpeedKph: string;
  vehicles: AccidentVehicleDraft[];
  parties: AccidentPartyDraft[];
  evidence: AccidentEvidenceDraft[];
  insuredVehicleClientId: string | null;
  damagedProperties: AccidentDamagedPropertyDraft[];
  verifiedPolicy: PolicyVerificationResponse | null;
  duplicateOverrideReason?: string | null;
  reporterCapacity?: "POLICYHOLDER" | "DRIVER_AT_TIME" | "OTHER_PARTY" | "EYEWITNESS" | null;
  reporterPartyClientId?: string | null;
}


export type AccidentIntakeDraftUpdates = Partial<
  Pick<
    AccidentIntakeDraft,
    | "source"
    | "incidentType"
    | "vehicleInvolvement"
    | "incidentDate"
    | "incidentTime"
    | "description"
    | "estimatedSpeedKph"
    | "insuredVehicleClientId"
    | "verifiedPolicy"
    | "duplicateOverrideReason"
    | "reporterCapacity"
    | "reporterPartyClientId"
  >
>;

export type AccidentLocationDraftUpdates = Partial<AccidentLocationDraft>;

export type AccidentVehicleDraftUpdates = Partial<
  Omit<AccidentVehicleDraft, "clientId">
>;

export type AccidentDamagedPropertyDraftUpdates = Partial<
  Omit<AccidentDamagedPropertyDraft, "clientId">
>;


export interface DuplicateCheckLocation {
  latitude: number;
  longitude: number;
  address?: string;
}

export interface DuplicateCheckRequest {
  incidentDate: string;
  incidentTime?: string;
  plateNumbers: string[];
  location?: DuplicateCheckLocation;
  excludeClaimId?: string;
}

export type DuplicateMatchStrength = "HIGH" | "MEDIUM" | "LOW";

export interface DuplicateMatchSignals {
  plate: boolean;
  date: boolean;
  time: boolean;
  location: boolean;
}

export interface DuplicateClaimCandidate {
  claimId: string;
  claimNumber: string;
  status: ClaimStatus;
  incidentDate: string;
  incidentTime: string | null;
  locationAddress: string | null;
  plateNumbers: string[];
  matchStrength: DuplicateMatchStrength;
  /** Present only when supplied by the authoritative duplicate service. */
  score?: number;
  signals: DuplicateMatchSignals;
  /** Client fallback candidates are similarity hints, never a decision. */
  source?: "AUTHORITATIVE" | "LOCAL_FALLBACK";
  timeBasis?: "EXACT" | "DATE_ONLY";
  governorate?: string | null;
  distanceKm?: number | null;
  claimsCount?: number;
  matchedPlates?: Array<{
    plateNumber: string;
    vehicleRole: "INSURED" | "THIRD_PARTY" | "OTHER";
  }>;
}

export interface DuplicateCheckResponse {
  hasDuplicates: boolean;
  candidates: DuplicateClaimCandidate[];
}
export interface IncidentDuplicateCheckRequest {
  incidentAt: string;
  plateNumbers: string[];
  latitude?: number;
  longitude?: number;
  excludeIncidentId?: string;
}
export interface IncidentDuplicateCheckResponse {
  windowHours: number;
  checkedAt: string;
  matches: Array<{
    incidentId: string;
    incidentNumber: string;
    incidentAt: string | null;
    incidentDate: string;
    timeBasis: "EXACT" | "DATE_ONLY";
    governorate: string | null;
    matchedPlates: Array<{ plateNumber: string; vehicleRole: "INSURED" | "THIRD_PARTY" | "OTHER" }>;
    distanceKm: number | null;
    claimsCount: number;
  }>;
  truncated: boolean;
}

export interface LinkedReportInput {
  source: AccidentIntakeSource;
  callerRelationship: string | null;
  incidentDate: string;
  incidentTime: string | null;
  description: string | null;
  location: DuplicateCheckLocation | null;
  plateNumbers: string[];
}

export interface LinkedReport extends LinkedReportInput {
  id: string;
  claimId: string;
  createdAt: string;
  createdBy: { _id: string; name: string } | null;
}
