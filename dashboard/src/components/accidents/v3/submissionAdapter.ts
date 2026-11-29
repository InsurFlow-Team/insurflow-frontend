import { toConfirmedMapCoordinates } from "../../../utils/map";
import { getPartyIssues } from "../../../utils/intakeParties";
import { getInsuredVehicle, getVehicleIssues } from "../../../utils/intakeVehicles";
import { MIN_INCIDENT_DESC_LENGTH } from "../AccidentBasicInfoFields";
import type { AccidentIntakeDraft } from "../../../types/accidents";
import type { DuplicateCheckState } from "../../../hooks/useDuplicateCheck";
import type { AccidentCreationInput } from "../../../services/accidentCreationOrchestration";
import { isCompatibleReporter } from "../../../utils/reporter";

export type V3ReadinessStatus = "ready" | "missing" | "attention" | "unavailable";

export type V3Locale = "en" | "ar";

export interface V3ReadinessItem {
  id: string;
  status: V3ReadinessStatus;
  message: string;
  step: 1 | 2 | 3 | 4;
}

export interface V3SubmissionState {
  duplicateState: DuplicateCheckState;
  duplicateBlocked: boolean;
  duplicateUnavailable: boolean;
  duplicateCandidateCount?: number;
}

/** A restored vehicle whose previous registry linkage must be revalidated. */
export interface RestorableLinkedVehicle {
  clientId: string;
  plateNumber: string;
  isInsured: boolean;
}

/**
 * Captures the linkage that existed when the draft was saved so it can be
 * revalidated against the vehicle lookup endpoint after restoration. Nothing
 * here is trusted as-is: the identifiers are cleared by the sanitizer and only
 * re-applied when the server returns the same canonical plate.
 */
export function getRestorableLinkedVehicles(
  draft: AccidentIntakeDraft,
): RestorableLinkedVehicle[] {
  const insured = getInsuredVehicle(draft.vehicles, draft.insuredVehicleClientId);
  return draft.vehicles
    .filter((vehicle) => Boolean(vehicle.vehicleId) && Boolean(vehicle.plateNumber?.trim()))
    .map((vehicle) => ({
      clientId: vehicle.clientId,
      plateNumber: vehicle.plateNumber.trim(),
      isInsured: vehicle.clientId === insured?.clientId,
    }));
}

export function sanitizeRestoredV3Draft(draft: AccidentIntakeDraft): AccidentIntakeDraft {
  return {
    ...draft,
    verifiedPolicy: null,
    insuredVehicleClientId: null,
    vehicles: draft.vehicles.map((vehicle) => ({
      ...vehicle,
      lookupStatus: "idle",
      verifiedPolicy: null,
      vehicleId: null,
      policyId: null,
      customerId: null,
      registryCustomer: null,
    })),
  };
}

function duplicateReadiness(
  state: V3SubmissionState,
  locale: V3Locale,
): { status: V3ReadinessStatus; message: string } {
  const count = state.duplicateCandidateCount ?? 0;
  const unavailable = state.duplicateUnavailable || state.duplicateState === "error";
  if (unavailable) {
    return {
      status: "unavailable",
      message:
        locale === "ar"
          ? "تعذر التحقق من تكرار الحوادث؛ أي تشابه محلي يبقى غير مؤكد ولا يمنع حفظ الحادث."
          : "Authoritative duplicate verification is unavailable; any local similarity remains unverified and non-blocking.",
    };
  }
  if (state.duplicateState !== "done") {
    return {
      status: "unavailable",
      message:
        locale === "ar"
          ? "لم يُجرَ فحص تكرار الحوادث بعد؛ الفحص استشاري ولا يمنع حفظ الحادث."
          : "Duplicate verification has not been run; it is advisory and does not block incident registration.",
    };
  }
  if (count === 0) {
    return {
      status: "ready",
      message:
        locale === "ar"
          ? "اكتمل فحص التكرار ولم يتم العثور على حوادث مشابهة."
          : "Duplicate verification completed and found no similar incidents.",
    };
  }
  return {
    status: "ready",
    message:
      locale === "ar"
        ? `عثر فحص التكرار على ${count} حادث مشابه محتمل؛ النتيجة استشارية ولا تمنع حفظ الحادث.`
        : `Duplicate verification found ${count} potential similar incident(s); this remains advisory and does not block registration.`,
  };
}

export function getV3Readiness(
  draft: AccidentIntakeDraft,
  state: V3SubmissionState,
  locale: V3Locale = "en",
): V3ReadinessItem[] {
  const ar = locale === "ar";
  const coordinates = toConfirmedMapCoordinates(draft.location.latitude, draft.location.longitude, draft.location.pinConfirmed);
  const vehicleIssues = getVehicleIssues(draft.vehicles, draft.vehicleInvolvement || "SINGLE_VEHICLE");
  const partyIssues = getPartyIssues(draft.parties);
  const reporterParty = draft.parties.find((party) => party.clientId === draft.reporterPartyClientId);
  const insuredVehicle = getInsuredVehicle(draft.vehicles, draft.insuredVehicleClientId);
  const vehicleLinked = Boolean(insuredVehicle?.vehicleId);
  const duplicate = duplicateReadiness(state, locale);
  return [
    {
      id: "vehicleLink",
      step: 1,
      status: vehicleLinked ? "ready" : "unavailable",
      message: vehicleLinked
        ? ar
          ? "المركبة المؤمّنة مرتبطة بسجل الشركة. اختيار الوثيقة مؤجل إلى فتح المطالبة."
          : "An insured vehicle is linked to the company registry. Policy selection is deferred to claim opening."
        : ar
          ? "لا توجد مركبة مؤمّنة مرتبطة بسجل الشركة. يمكن حفظ الحادث، لكن لا يمكن فتح مطالبة أضرار للمركبة على المركبة المحفوظة حتى يتم ربطها."
          : "No insured vehicle is linked to the company registry. The incident can be saved, but an own-damage claim cannot be opened until a vehicle is linked.",
    },
    {
      id: "reporter",
      step: 3,
      status: draft.reporterCapacity && reporterParty && isCompatibleReporter(reporterParty, draft.vehicles, draft.reporterCapacity) ? "ready" : "missing",
      message: ar
        ? "اختر الشخص المبلّغ الفعلي بما يتوافق مع صفة المبلّغ والمركبة المرتبطة به."
        : "Select an actual reporting person whose role and vehicle association match the reporting capacity.",
    },
    {
      id: "facts",
      step: 2,
      status: draft.incidentDate && draft.incidentTime && draft.incidentType && draft.description.trim().length >= MIN_INCIDENT_DESC_LENGTH ? "ready" : "missing",
      message: ar
        ? "تاريخ ووقت ونوع الحادث ووصف من 15 حرفاً على الأقل مطلوبة."
        : "Occurrence date, time, type, and a 15-character description are required.",
    },
    {
      id: "location",
      step: 2,
      status: coordinates ? "ready" : "missing",
      message: ar
        ? "يجب اختيار موقع صالح وتأكيده من الخريطة."
        : "A valid location must be selected and confirmed from the map.",
    },
    {
      id: "duplicate",
      step: 4,
      status: duplicate.status,
      message: duplicate.message,
    },
    {
      id: "vehiclesPeople",
      step: 3,
      status: vehicleIssues.length || partyIssues.length ? "attention" : "ready",
      message: vehicleIssues.length || partyIssues.length
        ? ar
          ? "أكمل حقول المركبات والأشخاص المرتبطين المطلوبة."
          : "Complete required vehicle and associated-person fields."
        : ar
          ? "بيانات المركبات والأشخاص متوافقة مع حمولة الحادث الحالية."
          : "Vehicle and person data is compatible with the current incident payload.",
    },
  ];
}

/** Maps only parity-safe V3 data to the shared V2 creation input. */
export function toV3CreationInput(
  draft: AccidentIntakeDraft,
  state: V3SubmissionState,
  locale: V3Locale = "en",
): { input?: Omit<AccidentCreationInput, "selectedSurveyorId" | "createdIncident" | "missingIdentifiersMessage">; issues: V3ReadinessItem[] } {
  const issues = getV3Readiness(draft, state, locale);
  if (issues.some((item) => item.status === "missing" || item.status === "attention")) {
    return { issues };
  }
  return { input: { draft }, issues };
}
