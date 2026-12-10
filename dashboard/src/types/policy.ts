// Lookup domain types + the policy-verification contract.

export type PolicyStatus = "ACTIVE" | "EXPIRED" | "CANCELLED" | "SUSPENDED";
export type PolicyKind = "UNIFIED_COMPULSORY" | "COMPLEMENTARY";
export type VerificationIncidentType = "COLLISION" | "THEFT" | "FIRE" | "NATURAL_DISASTER";

export interface VehicleLookupPolicy {
  id: string;
  policyNumber: string;
  policyKind: PolicyKind;
  status: Exclude<PolicyStatus, "SUSPENDED">;
  startDate: string;
  expiryDate: string;
}

export interface VehicleLookupData {
  vehicle: { id: string; plateNumber: string; make: string; model: string; year: number; color: string };
  customer: { id: string; fullName: string; phone: string } | null;
  policies: { compulsory: VehicleLookupPolicy | null; complementary: VehicleLookupPolicy | null };
  warnings: Array<{ code: string; policyKind?: PolicyKind; details?: string }>;
}

export interface VehicleInfo {
  plateNumber?: string | null;
  vehicleId?: string | null;
  policyId?: string | null;
  customerId?: string | null;
  make?: string | null;
  model?: string | null;
  year?: number | null;
  color?: string | null;
}

export interface CustomerInfo {
  name: string;
  phone: string;
}

export interface PolicyInfo {
  policyNumber?: string | null;
  status?: PolicyStatus | null;
  startDate?: string | null;
  expiryDate?: string | null;
}

export interface PolicyVerificationRequest {
  policyNumber?: string;
  plateNumber?: string;
  incidentDate?: string; // YYYY-MM-DD format
  policyKind?: PolicyKind;
  incidentType?: VerificationIncidentType;
}

export interface PolicyVerificationResponse {
  isEligible: boolean;
  eligibilityHint?: string; // NEW: explanation for ineligibility or special cases
  policy: {
    id: string;
    policyNumber: string;
    status: PolicyStatus;
    startDate: string;
    expiryDate: string;
    /** Backend policy classification. Never infer this from policyType. */
    policyKind?: PolicyKind | null;
    policyType?: string; // NEW: e.g., "COMPREHENSIVE", "THIRD_PARTY"
    coveredPerils?: string[]; // NEW: e.g., ["COLLISION", "THEFT", "FIRE"]
    deductibleAmount?: number; // NEW: deductible amount in policy currency
  };
  // NEW: detailed coverage information - can be null if unavailable
  coverage?: {
    policyKind?: PolicyKind | null;
    policyType: string;
    effectiveFrom: string;
    effectiveTo: string;
    deductible: number;
    incidents: Array<{
      code: string; // e.g., "COLLISION", "THEFT"
      covered: boolean; // true if this incident type is covered
    }>;
  } | null;
  vehicle: {
    id: string;
    plateNumber: string;
    make?: string;
    model?: string;
    year?: number;
    color?: string;
  };
  customer: {
    id: string;
    fullName: string; // verification contract uses customer.fullName
    phone: string;
  };
}

export type PolicyVerificationErrorCode =
  | "VALIDATION_ERROR"
  | "INVALID_INCIDENT_DATE"
  | "POLICY_NOT_FOUND"
  | "VEHICLE_NOT_FOUND"
  | "POLICY_EXPIRED"
  | "POLICY_CANCELLED"
  | "POLICY_NOT_ACTIVE_ON_DATE"
  | "VEHICLE_MISMATCH";
