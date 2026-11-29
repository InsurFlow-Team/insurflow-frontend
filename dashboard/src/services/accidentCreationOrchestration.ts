import { createIncident, createIncidentClaim } from "../api/incidents/service";
import { mapDraftToIncidentPayload } from "../api/incidents/transform";
import { assignClaim } from "../api/claims.assign";
import { getApiErrorMessage } from "../api/client";
import type { AccidentIntakeDraft } from "../types/accidents";
import { toConfirmedMapCoordinates } from "../utils/map";

export interface CreatedIncidentContext {
  id: string;
  incidentNumber?: string;
  subjectRef?: string;
  claimantPartyId?: string;
  plateNumber?: string;
}

export interface AccidentCreationInput {
  draft: AccidentIntakeDraft;
  selectedSurveyorId: string | null;
  createdIncident: CreatedIncidentContext | null;
  missingIdentifiersMessage: string;
  missingConfirmedLocationMessage?: string;
  onIncidentCreated?: (context: CreatedIncidentContext) => void;
}

export interface AccidentCreationResult {
  createdIncident: CreatedIncidentContext;
  incidentNumber?: string;
  claimId?: string;
  claimNumber?: string;
  assignmentError: string;
}

/**
 * The single incident → OWN_DAMAGE claim → optional assignment sequence.
 * It intentionally has no UI, navigation, storage, or retry lock concerns;
 * callers retain those lifecycle safeguards around this deterministic core.
 */
export async function createAccidentClaim(
  input: AccidentCreationInput,
): Promise<AccidentCreationResult> {
  const { draft, selectedSurveyorId, missingIdentifiersMessage } = input;
  let createdIncident = input.createdIncident;

  if (!createdIncident) {
    if (!toConfirmedMapCoordinates(draft.location.latitude, draft.location.longitude, draft.location.pinConfirmed)) {
      throw new Error(input.missingConfirmedLocationMessage ?? "CONFIRMED_ACCIDENT_LOCATION_REQUIRED");
    }
    const incident = await createIncident(mapDraftToIncidentPayload(draft));
    const insuredVehicle =
      incident.vehicles?.find((vehicle) => vehicle.vehicleRole === "INSURED") ||
      incident.vehicles?.[0];
    const claimantParty =
      incident.parties?.find((party) => party.role === "POLICYHOLDER") ||
      incident.parties?.find(
        (party) => (party.role as string) === "AUTHORIZED_REPRESENTATIVE",
      ) ||
      incident.parties?.[0];
    const id = incident.id || incident._id;
    const subjectRef = insuredVehicle?.id || insuredVehicle?._id;
    const claimantPartyId = claimantParty?.id || claimantParty?._id;

    if (!id || !subjectRef || !claimantPartyId) {
      throw new Error(missingIdentifiersMessage);
    }

    createdIncident = {
      id,
      incidentNumber: incident.incidentNumber || id,
      subjectRef,
      claimantPartyId,
      plateNumber: insuredVehicle?.plateNumber || draft.vehicles[0]?.plateNumber || undefined,
    };
    // Persist the identity before claim creation so a claim failure retries the
    // existing incident rather than creating a duplicate incident.
    input.onIncidentCreated?.(createdIncident);
  }

  const policyId = draft.verifiedPolicy?.policy.id || draft.vehicles[0]?.policyId;
  if (!policyId) {
    throw new Error("POLICY_ID_REQUIRED");
  }

  const subClaim = await createIncidentClaim(createdIncident.id, {
    claimType: "OWN_DAMAGE",
    policyId,
    subjectRef: createdIncident.subjectRef!,
    claimantPartyId: createdIncident.claimantPartyId!,
    plateNumber: createdIncident.plateNumber,
  });

  const claimId = subClaim.id || subClaim._id;
  let assignmentError = "";
  if (selectedSurveyorId && claimId) {
    try {
      await assignClaim(claimId, {
        adjusterId: selectedSurveyorId,
        priority: "MEDIUM",
        notes: "تم الإسناد أثناء تسجيل البلاغ الميداني",
      });
    } catch (error) {
      assignmentError = getApiErrorMessage(error);
    }
  }

  return {
    createdIncident,
    incidentNumber: createdIncident.incidentNumber,
    claimId,
    claimNumber: subClaim.claimNumber || claimId,
    assignmentError,
  };
}
