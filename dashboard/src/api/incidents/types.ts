export type IncidentType =
  | "COLLISION"
  | "REAR_END_COLLISION"
  | "SIDE_IMPACT"
  | "PARKING_DAMAGE"
  | "OTHER"
  | "THEFT"
  | "FIRE"
  | "NATURAL_DISASTER";

export type Governorate =
  | "JENIN"
  | "TUBAS"
  | "TULKARM"
  | "NABLUS"
  | "QALQILYA"
  | "SALFIT"
  | "RAMALLAH_AL_BIREH"
  | "JERICHO"
  | "JERUSALEM"
  | "BETHLEHEM"
  | "HEBRON"
  | "NORTH_GAZA"
  | "GAZA"
  | "DEIR_AL_BALAH"
  | "KHAN_YUNIS"
  | "RAFAH";

export interface SubClaimResponseData {
  id: string;
  _id?: string;
  claimNumber: string;
  incidentId: string;
  incidentNumber: string;
  claimType: "OWN_DAMAGE";
  status: string;
  trackingToken?: string;
  trackingUrl?: string;
  claimantPartyId: string;
  subjectRef: string;
  createdAt?: string;
}
export type ReportSource =
  | "PALESTINIAN_POLICE_EKROKA"
  | "PALESTINIAN_POLICE_PAPER"
  | "ISRAELI_POLICE"
  | "AGREED_STATEMENT"
  | "NONE";

export interface BackendVehicleItem {
  vehicleRole: "INSURED" | "THIRD_PARTY" | "OTHER";
  plateRegion: "PALESTINIAN" | "ISRAELI" | "OTHER" | "UNKNOWN";
  plateNumber: string | null;
  vehicleId?: string | null;
  make?: string | null;
  model?: string | null;
  year?: number | null;
  insurerName?: string | null;
}

export interface BackendPartyItem {
  partyType: "PERSON" | "COMPANY";
  role:
    | "POLICYHOLDER"
    | "AUTHORIZED_REPRESENTATIVE"
    | "INSURED_DRIVER"
    | "THIRD_PARTY_DRIVER"
    | "OWNER"
    | "PASSENGER"
    | "PEDESTRIAN"
    | "WITNESS";
  fullName: string;
  idType?: "PALESTINIAN_ID" | "ISRAELI_ID" | "PASSPORT" | "COMPANY_REGISTRATION";
  idNumber?: string;
  phone?: string;
  licenseClass?: string;
  vehicleIndex: number;
}

export interface BackendDamagedItem {
  itemType: "BUILDING" | "OTHER";
  description: string;
}

export interface IncidentDetailsVehicle {
  id: string;
  vehicleRole: "INSURED" | "THIRD_PARTY" | "OTHER";
  plateRegion: "PALESTINIAN" | "ISRAELI" | "OTHER" | "UNKNOWN";
  plateNumber: string | null;
  vehicleId: string | null;
  make: string | null;
  model: string | null;
  year: number | null;
  insurerName: string | null;
  vehicleUse: string | null;
  lienholderBank: string | null;
}

export interface IncidentDetailsParty {
  id: string;
  role: "INSURED_DRIVER" | "OWNER" | "THIRD_PARTY_DRIVER" | "PASSENGER" | "PEDESTRIAN" | "WITNESS" | "GUARDIAN" | "HEIR" | "POLICYHOLDER" | "AUTHORIZED_REPRESENTATIVE" | "LIENHOLDER";
  partyType: "PERSON" | "COMPANY";
  fullName: string | null;
  idType: "PALESTINIAN_ID" | "ISRAELI_ID" | "PASSPORT" | "COMPANY_REGISTRATION" | null;
  idNumber: string | null;
  phone: string | null;
  licenseClass: string | null;
  licenseExpiry: string | null;
  vehicleRef: string | null;
}

export interface IncidentDetailsData {
  id: string;
  incidentNumber: string | null;
  incidentDate: string | null;
  incidentAt: string | null;
  reportedAt: string | null;
  incidentType: string | null;
  incidentLocation: string | null;
  incidentDescription: string | null;
  incidentCoordinates: { latitude: number | null; longitude: number | null; capturedAt: string | null } | null;
  governorate: string | null;
  reportSource: string | null;
  eKrokaReference: string | null;
  policeReportNumber: string | null;
  injuriesReported: boolean | null;
  accidentArea: string | null;
  vehicles: IncidentDetailsVehicle[];
  parties: IncidentDetailsParty[];
  damagedItems: Array<{ id: string; itemType: "BUILDING" | "OTHER"; description: string | null }>;
  reporter: { partyRef: string; capacity: "POLICYHOLDER" | "DRIVER_AT_TIME" | "OTHER_PARTY" | "EYEWITNESS" } | null;
  createdAt: string | null;
  claims: Array<{ id: string; claimNumber: string | null; claimType: "OWN_DAMAGE" | "THIRD_PARTY_PD"; status: string; plateNumber: string | null }>;
}

export type OwnDamageSuggestion = { claimType: "OWN_DAMAGE"; result: "ALLOWED" | "NOT_APPLICABLE" | "BLOCKED" | "ALREADY_OPEN"; reason: string | null; policyId: string | null; claimantPartyIds: string[]; warnings: string[] };
export type UnsupportedThirdPartySuggestion = { claimType: "THIRD_PARTY_PD"; result: "NOT_SUPPORTED"; reason: "CLAIM_TYPE_NOT_SUPPORTED"; policyId: string | null; dependsOnLiability: true };
export interface CoverageSuggestionsData {
  incidentId: string; incidentNumber: string | null; incidentAt: string | null; incidentDate: string | null; accidentArea: string | null; governorate: string | null; injuriesReported: boolean | null;
  flags: Array<{ code: string; details: string }>;
  vehicles: Array<{ vehicleRef: string; vehicleRole: "INSURED" | "THIRD_PARTY" | "OTHER"; plateRegion: string; plateNumber: string | null; vehicleId: string | null; insurerName: string | null; inOurBook: boolean; policies: { compulsory: CoveragePolicy | null; complementary: CoveragePolicy | null }; suggestions: Array<OwnDamageSuggestion | UnsupportedThirdPartySuggestion>; bodilyInjury: { cover: string; policyId: string | null; dependsOnFault: false; fundMayApply: boolean } }>;
}
export interface CoveragePolicy { id: string | null; policyNumber: string | null; policyKind: "UNIFIED_COMPULSORY" | "COMPLEMENTARY" | null; status: "ACTIVE" | "EXPIRED" | "CANCELLED" | null; check: "VALID" | "POLICY_NOT_FOUND" | "POLICY_CANCELLED" | "POLICY_KIND_MISSING" | "BEFORE_POLICY_START" | "AFTER_POLICY_EXPIRY"; }

export interface CreateIncidentPayload {
  incidentType: IncidentType;
  incidentLocation: string;
  incidentAt: string; 
  governorate: Governorate;
  reportSource: ReportSource;
  injuriesReported: boolean;
  description?: string;
  latitude: number;
  longitude: number;
  vehicles: BackendVehicleItem[];
  parties: BackendPartyItem[];
  reporter: { partyIndex: number; capacity: "POLICYHOLDER" | "DRIVER_AT_TIME" | "OTHER_PARTY" | "EYEWITNESS" };
  damagedItems?: BackendDamagedItem[];
}

export interface IncidentResponseData {
  id: string;
  _id?: string;
  incidentNumber: string;
  incidentAt: string;
  vehicles: Array<BackendVehicleItem & { _id?: string; id?: string }>;
  parties: Array<BackendPartyItem & { _id?: string; id?: string }>;
}

export interface CreateSubClaimPayload {
  claimType: "OWN_DAMAGE";
  policyId: string;
  plateNumber?: string;
  claimantPartyId: string;
  subjectRef: string;
}
