import { useState, useCallback } from "react";
import { verifyPolicy } from "../api/policy.service";
import {
  parseContractError,
  type ContractErrorInfo,
} from "../api/contractErrors";
import type { PolicyVerificationResponse, VerificationIncidentType } from "../types";

import type { OverrideRequestData } from "../components/accidents/verification/ManagerOverrideModal";

export type CallerRole =
  | "POLICY_HOLDER"
  | "DRIVER"
  | "THIRD_PARTY"
  | "WITNESS";

export interface DateComplianceInfo {
  status: "TODAY" | "WITHIN_GRACE_48H" | "DELAYED_PAST_GRACE" | "FUTURE_INVALID";
  messageAr: string;
  diffDays: number;
  requiresPoliceReport: boolean;
  requiresDelayJustification: boolean;
}

export function evaluateIncidentDateCompliance(incidentDateStr: string): DateComplianceInfo {
  if (!incidentDateStr) {
    return {
      status: "TODAY",
      messageAr: "تاريخ اليوم — بلاغ فوري اعتيادي",
      diffDays: 0,
      requiresPoliceReport: false,
      requiresDelayJustification: false,
    };
  }

  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const target = new Date(incidentDateStr + "T00:00:00");
  const diffMs = today.getTime() - target.getTime();
  const diffDays = Math.round(diffMs / (1000 * 60 * 60 * 24));

  if (diffDays < 0) {
    return {
      status: "FUTURE_INVALID",
      messageAr: "تاريخ مستقبلي غير نظامي! لا يمكن تسجيل حادث بتاريخ لم يقع بعد.",
      diffDays,
      requiresPoliceReport: false,
      requiresDelayJustification: false,
    };
  }

  if (diffDays === 0) {
    return {
      status: "TODAY",
      messageAr: "تاريخ اليوم — بلاغ فوري اعتيادي (0-24 ساعة)",
      diffDays: 0,
      requiresPoliceReport: false,
      requiresDelayJustification: false,
    };
  }

  if (diffDays <= 2) {
    return {
      status: "WITHIN_GRACE_48H",
      messageAr: `ضمن المهلة القانونية المقبولة للإبلاغ (فارق ${diffDays} يوم/أيام) ✓`,
      diffDays,
      requiresPoliceReport: false,
      requiresDelayJustification: false,
    };
  }

  return {
    status: "DELAYED_PAST_GRACE",
    messageAr: `تنبيه رقابي ومكافحة احتيال: الحادث مسجل منذ ${diffDays} يوماً (أكثر من 48 ساعة). يلزم إرفاق رقم محضر الشرطة (الكروكا) وبيان مسوغ التأخير (تنويم مشفى / عطلة) للتدقيق.`,
    diffDays,
    requiresPoliceReport: true,
    requiresDelayJustification: true,
  };
}

export interface OverrideRecord {
  requestId: string;
  plateNumber: string;
  incidentDate: string;
  reasonType: string;
  justification: string;
  requestedAt: string;
  status: "PENDING_ADMIN_APPROVAL";
}

export interface RegulatoryRejectionRecord {
  rejectionId: string;
  plateNumber: string;
  policyNumber?: string;
  incidentDate: string;
  callerRole: CallerRole;
  callerName?: string;
  callerPhone?: string;
  reasonCode: string;
  legalReasonAr: string;
  notes?: string;
  rejectedAt: string;
}

export interface ManagerOverrideRequest {
  plateNumber: string;
  policyNumber?: string;
  incidentDate: string;
  reasonCode: string;
  managerName: string;
  justification: string;
  approvedAt: string;
}

const REJECTIONS_STORAGE_KEY = "insurflow_regulatory_rejections_v1";

export function loadRejectionRecords(): RegulatoryRejectionRecord[] {
  try {
    if (typeof localStorage === "undefined") return [];
    const raw = localStorage.getItem(REJECTIONS_STORAGE_KEY);
    return raw ? (JSON.parse(raw) as RegulatoryRejectionRecord[]) : [];
  } catch {
    return [];
  }
}

export function saveRejectionRecord(record: RegulatoryRejectionRecord): void {
  try {
    if (typeof localStorage === "undefined") return;
    const current = loadRejectionRecords();
    localStorage.setItem(
      REJECTIONS_STORAGE_KEY,
      JSON.stringify([record, ...current]),
    );
  } catch {
    // localstorage fail-safe
  }
}

export interface UsePolicyVerificationGateProps {
  initialPlate?: string;
  initialDate?: string;
  onVerificationSuccess?: (
    result: PolicyVerificationResponse,
    incidentDate: string,
    callerInfo?: { role: CallerRole; name: string; phone: string },
  ) => void;
  onVerificationReset?: () => void;
  /** V3 deliberately omits the optional backend policyKind search filter. */
  allowPolicyKindFilter?: boolean;
  /** Enables a V3-only, officer-selected retry after backend ambiguity. */
  allowAmbiguousPolicyKindRetry?: boolean;
  verificationIncidentType?: VerificationIncidentType;
}

export function usePolicyVerificationGate({
  initialPlate = "",
  initialDate = "",
  onVerificationSuccess,
  onVerificationReset,
  allowPolicyKindFilter = true,
  allowAmbiguousPolicyKindRetry = false,
  verificationIncidentType,
}: UsePolicyVerificationGateProps = {}) {
  const [callerRole, setCallerRole] = useState<CallerRole>("POLICY_HOLDER");
  const [callerName, setCallerName] = useState("");
  const [callerPhone, setCallerPhone] = useState("");
  const [plateNumber, setPlateNumber] = useState(initialPlate);
  const [policyNumber, setPolicyNumber] = useState("");
  const [policyKind, setPolicyKind] = useState<"COMPLEMENTARY" | "UNIFIED_COMPULSORY">("COMPLEMENTARY");
  const [incidentDate, setIncidentDate] = useState(
    initialDate || new Date().toISOString().slice(0, 10),
  );

  const [verifying, setVerifying] = useState(false);
  const [verifiedPolicy, setVerifiedPolicy] =
    useState<PolicyVerificationResponse | null>(null);
  const [contractError, setContractError] = useState<ContractErrorInfo | null>(
    null,
  );
  const [hasAmbiguousPolicySelection, setHasAmbiguousPolicySelection] = useState(false);

  const [showRejectionModal, setShowRejectionModal] = useState(false);
  const [showOverrideModal, setShowOverrideModal] = useState(false);
  const [lastRejectionSaved, setLastRejectionSaved] =
    useState<RegulatoryRejectionRecord | null>(null);
  const [overrideGranted, setOverrideGranted] = useState(false);

  const verify = useCallback(async (policyKindOverride?: "COMPLEMENTARY" | "UNIFIED_COMPULSORY", selection?: { plateNumber: string; policyNumber: string }) => {
    const trimmedPlate = selection?.plateNumber.trim() || plateNumber.trim();
    const trimmedPolicy = selection?.policyNumber.trim() || policyNumber.trim();

    if (callerRole === "DRIVER" && !trimmedPlate) {
      setContractError({
        code: "VALIDATION_ERROR",
        category: "validation",
        titleAr: "رقم اللوحة مطلوب",
        titleEn: "Plate number required",
        messageAr: "يجب إدخال رقم لوحة المركبة قبل التحقق من الوثيقة.",
        messageEn: "Vehicle plate number is required before verifying policy.",
        canRetry: true,
        statusHttp: 400,
      });
      return;
    }

    if (!trimmedPlate && !trimmedPolicy) {
      setContractError({
        code: "VALIDATION_ERROR",
        category: "validation",
        titleAr: "بيانات الإدخال ناقصة",
        titleEn: "Missing input data",
        messageAr: "يجب إدخال رقم لوحة المركبة أو رقم الوثيقة على الأقل للتحقق.",
        messageEn: "Plate number or policy number is required.",
        canRetry: true,
        statusHttp: 400,
      });
      return;
    }

    setVerifying(true);
    setContractError(null);
    setHasAmbiguousPolicySelection(false);
    setOverrideGranted(false);
    setLastRejectionSaved(null);

    try {
      const result = await verifyPolicy({
        plateNumber: trimmedPlate || undefined,
        policyNumber: trimmedPolicy || undefined,
        incidentDate: incidentDate.trim() || undefined,
        ...(verificationIncidentType ? { incidentType: verificationIncidentType } : {}),
        ...((allowPolicyKindFilter || policyKindOverride) && trimmedPlate ? { policyKind: policyKindOverride ?? policyKind } : {}),
      });

      setVerifiedPolicy(result);
      if (result.policy?.policyNumber) {
        setPolicyNumber(result.policy.policyNumber);
      }
      setContractError(null);
      if (onVerificationSuccess) {
        onVerificationSuccess(result, incidentDate.trim(), {
          role: callerRole,
          name: callerName.trim(),
          phone: callerPhone.trim(),
        });
      }
    } catch (err) {
      const parsed = parseContractError(err);
      setContractError(parsed);
      setHasAmbiguousPolicySelection(
        allowAmbiguousPolicyKindRetry && parsed.code === "AMBIGUOUS_POLICY_SELECTION",
      );
      if (parsed.code === "AMBIGUOUS_POLICY_SELECTION") {
        // Diagnostic only: the backend code is intentionally not rendered to officers.
        console.info("Policy verification requires disambiguation", { code: parsed.code });
      }
      setVerifiedPolicy(null);
      if (onVerificationReset) {
        onVerificationReset();
      }
    } finally {
      setVerifying(false);
    }
  }, [
    callerRole,
    callerName,
    callerPhone,
    plateNumber,
    policyNumber,
    policyKind,
    allowPolicyKindFilter,
    allowAmbiguousPolicyKindRetry,
    incidentDate,
    onVerificationSuccess,
    onVerificationReset,
    verificationIncidentType,
  ]);

  const retryWithPolicyKind = useCallback(async (kind: "COMPLEMENTARY" | "UNIFIED_COMPULSORY") => {
    if (!hasAmbiguousPolicySelection || !allowAmbiguousPolicyKindRetry) return;
    setPolicyKind(kind);
    await verify(kind);
  }, [allowAmbiguousPolicyKindRetry, hasAmbiguousPolicySelection, verify]);

  const confirmQuickRejection = useCallback(
    (notes: string) => {
      if (!contractError) return;

      const randomSuffix = Math.floor(1000 + Math.random() * 9000);
      const year = new Date().getFullYear();
      const rejectionRecord: RegulatoryRejectionRecord = {
        rejectionId: `REJ-${year}-${randomSuffix}`,
        plateNumber: plateNumber.trim(),
        policyNumber: policyNumber.trim() || undefined,
        incidentDate,
        callerRole,
        callerName: callerName.trim() || undefined,
        callerPhone: callerPhone.trim() || undefined,
        reasonCode: contractError.code,
        legalReasonAr: contractError.legalReasonAr || contractError.messageAr,
        notes: notes.trim() || undefined,
        rejectedAt: new Date().toISOString(),
      };

      saveRejectionRecord(rejectionRecord);
      setLastRejectionSaved(rejectionRecord);
      setShowRejectionModal(false);
    },
    [
      contractError,
      plateNumber,
      policyNumber,
      incidentDate,
      callerRole,
      callerName,
      callerPhone,
    ],
  );

  const [overrideRecord, setOverrideRecord] = useState<OverrideRecord | null>(
    null,
  );

  const submitOverrideRequest = useCallback(
    (data: OverrideRequestData) => {
      const randomSuffix = Math.floor(1000 + Math.random() * 9000);
      const year = new Date().getFullYear();
      const reqId = `REQ-OVR-${year}-${randomSuffix}`;

      const record: OverrideRecord = {
        requestId: reqId,
        plateNumber: plateNumber.trim(),
        incidentDate,
        reasonType: data.reasonType,
        justification: data.justification,
        requestedAt: new Date().toISOString(),
        status: "PENDING_ADMIN_APPROVAL",
      };

      setOverrideRecord(record);
      setOverrideGranted(true);
      setShowOverrideModal(false);

      const overrideResponse: PolicyVerificationResponse = {
        isEligible: true,
        eligibilityHint: `طلب استثناء إداري معلق (${reqId}): بانتظار قرار المشرف`,
        policy: {
          id: `OVERRIDE-${Date.now()}`,
          policyNumber: policyNumber.trim() || `OVR-${plateNumber.trim()}`,
          status: "ACTIVE",
          startDate: incidentDate,
          expiryDate: incidentDate,
          policyType: "PENDING_OVERRIDE_REVIEW",
          coveredPerils: ["COLLISION"],
          deductibleAmount: 500,
        },
        vehicle: {
          id: `VEH-OVR-${Date.now()}`,
          plateNumber: plateNumber.trim() || "غير محدد",
        },
        customer: {
          id: `CUST-OVR-${Date.now()}`,
          fullName: callerName.trim() || "حامل وثيقة (طلب استثناء قيد التدقيق)",
          phone: callerPhone.trim() || "0500000000",
        },
      };

      setVerifiedPolicy(overrideResponse);
      setContractError(null);
      if (onVerificationSuccess) {
        onVerificationSuccess(overrideResponse, incidentDate.trim());
      }
    },
    [
      plateNumber,
      incidentDate,
      policyNumber,
      callerName,
      callerPhone,
      onVerificationSuccess,
    ],
  );

  const resetGate = useCallback(() => {
    setVerifiedPolicy(null);
    setContractError(null);
    setOverrideGranted(false);
    setLastRejectionSaved(null);
    if (onVerificationReset) {
      onVerificationReset();
    }
  }, [onVerificationReset]);

  return {
    callerRole,
    setCallerRole,
    callerName,
    setCallerName,
    callerPhone,
    setCallerPhone,
    plateNumber,
    setPlateNumber,
    policyNumber,
    setPolicyNumber,
    policyKind,
    setPolicyKind,
    hasAmbiguousPolicySelection,
    retryWithPolicyKind,
    incidentDate,
    setIncidentDate,
    verifying,
    verifiedPolicy,
    contractError,
    overrideGranted,
    lastRejectionSaved,
    overrideRecord,
    showRejectionModal,
    setShowRejectionModal,
    showOverrideModal,
    setShowOverrideModal,
    verify,
    confirmQuickRejection,
    submitOverrideRequest,
    resetGate,
  };
}
