import type { MessageKey } from "./messages.en";

const STATUS_ACTION_KEYS: Readonly<Record<string, MessageKey>> = {
  "Claim Created": "statusAction.claimCreated",
  "Assignment Pending Acceptance": "statusAction.assignmentPendingAcceptance",
  "Assignment Accepted": "statusAction.assignmentAccepted",
  "Assignment Declined": "statusAction.assignmentDeclined",
  "Inspection Started": "statusAction.inspectionStarted",
  "Inspection Submitted": "statusAction.inspectionSubmitted",
  "Review Started": "statusAction.reviewStarted",
  "Claim Approved": "statusAction.claimApproved",
  "Claim Rejected": "statusAction.claimRejected",
  "Evidence Uploaded": "statusAction.evidenceUploaded",
  "Accident Details Recorded": "statusAction.accidentDetailsRecorded",
  "Location Captured": "statusAction.locationCaptured",
  "Signature Captured": "statusAction.signatureCaptured",
  "Repair Order Created": "statusAction.repairOrderCreated",
  "Repair Order IN_REPAIR": "statusAction.repairOrderInRepair",
  "Repair Order READY": "statusAction.repairOrderReady",
  "Repair Order DELIVERED": "statusAction.repairOrderDelivered",
  "Payment Recorded": "statusAction.paymentRecorded",
  "Claim Closed": "statusAction.claimClosed",
};

export function statusHistoryActionKey(
  action: string | null | undefined,
): MessageKey | null {
  if (!action) return null;
  return STATUS_ACTION_KEYS[action] ?? null;
}

export const KNOWN_STATUS_HISTORY_ACTIONS: readonly string[] = Object.keys(
  STATUS_ACTION_KEYS,
);
