import { useCallback, useRef, useState } from "react";
import { createIncident } from "../../../api/incidents/service";
import { mapDraftToIncidentPayload } from "../../../api/incidents/transform";
import { toV3CreationInput, type V3SubmissionState } from "./submissionAdapter";
import type { AccidentIntakeDraft } from "../../../types/accidents";
import { reporterErrorMessage } from "../../../utils/reporter";

export type V3SubmissionOutcome =
  | { kind: "idle" }
  | { kind: "processing" }
  | { kind: "success"; incidentId: string; incidentNumber?: string }
  | { kind: "unknown"; message: string };

function isAmbiguousNetworkOutcome(error: unknown): boolean {
  return typeof error === "object" && error !== null && !("response" in error);
}

/** V3 writes exactly one incident. Claim opening is an explicit later action. */
export function useV3Submission(draft: AccidentIntakeDraft, state: V3SubmissionState) {
  const enabled = import.meta.env.VITE_FNOL_V3_SUBMISSION === "true";
  const lockRef = useRef(false);
  const [outcome, setOutcome] = useState<V3SubmissionOutcome>({ kind: "idle" });

  const submit = useCallback(async () => {
    if (!enabled || lockRef.current) return;
    const adapted = toV3CreationInput(draft, state);
    if (!adapted.input) return;
    lockRef.current = true;
    setOutcome({ kind: "processing" });
    try {
      const incident = await createIncident(mapDraftToIncidentPayload(adapted.input.draft));
      const incidentId = incident.id || incident._id;
      if (!incidentId) throw new Error("INCIDENT_ID_REQUIRED");
      setOutcome({ kind: "success", incidentId, incidentNumber: incident.incidentNumber || incidentId });
    } catch (error) {
      const ambiguous = isAmbiguousNetworkOutcome(error);
      const code = typeof error === "object" && error !== null && "response" in error
        ? (error as { response?: { data?: { errors?: Array<{ code?: string }> } } }).response?.data?.errors?.[0]?.code
        : undefined;
      setOutcome({ kind: "unknown", message: ambiguous
        ? "تعذّر التأكد من نتيجة الإرسال — قد يكون الخادم بطيئاً أو في حالة بدء تشغيل. لا تُعِد الإرسال؛ تحقق من قائمة الحوادث بعد لحظات وإذا لم يظهر الحادث تواصل مع الدعم."
        : code === "REPORTER_CAPACITY_MISMATCH" || code === "INVALID_REPORTER_REF"
          ? reporterErrorMessage(code, "ar")
          : "تم رفض تسجيل الحادث. صحّح المشكلة المذكورة وأعِد المحاولة." });
      if (!ambiguous) lockRef.current = false;
    }
  }, [draft, enabled, state]);

  return { enabled, outcome, submit };
}
