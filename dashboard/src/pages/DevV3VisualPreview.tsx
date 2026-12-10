import { Navigate, useSearchParams } from "react-router-dom";
import { Eye, Languages } from "lucide-react";
import V3AccidentIntakeWizard, { type V3VisualPreviewData } from "../components/accidents/V3AccidentIntakeWizard";
import Button from "../components/ui/Button";
import { useTranslation } from "../i18n/context";

const POLICY = {
  isEligible: true,
  policy: { id: "preview-policy-001", policyNumber: "SAWN-CMP-2026-00418", status: "ACTIVE" as const, startDate: "2026-01-01", expiryDate: "2026-12-31", policyKind: "COMPLEMENTARY" as const, policyType: "COMPREHENSIVE" },
  vehicle: { id: "preview-vehicle-001", plateNumber: "4-21876-12", make: "Toyota", model: "Camry", year: 2023, color: "Pearl White" },
  customer: { id: "preview-customer-001", fullName: "ليان أحمد الخطيب", phone: "0599123456" },
};

const PREVIEW_DATA: Omit<V3VisualPreviewData, "initialStep"> = {
  draft: {
    source: "CALL_CENTER", callerRelationship: "POLICY_HOLDER", vehicleInvolvement: "MULTI_VEHICLE", incidentType: "COLLISION", incidentDate: "2026-11-17", incidentTime: "10:30", description: "اصطدام أمامي محدود عند تقاطع الإرسال. المركبات متوقفة بانتظار المعاينة.", location: { description: "دوار المنارة، رام الله", latitude: "31.9038", longitude: "35.2034", pinConfirmed: true }, estimatedSpeedKph: "35",
    vehicles: [
      { clientId: "vehicle-insured", plateNumber: "4-21876-12", make: "Toyota", model: "Camry", year: "2023", color: "Pearl White", vehicleId: "preview-vehicle-001", policyId: "preview-policy-001", customerId: "preview-customer-001", lookupStatus: "found", verifiedPolicy: POLICY, thirdPartyInsurer: "", reportReference: "" },
      { clientId: "vehicle-third-party", plateNumber: "6-44102-15", make: "Hyundai", model: "Elantra", year: "2021", color: "Silver", vehicleId: null, policyId: null, customerId: null, lookupStatus: "idle", verifiedPolicy: null, thirdPartyInsurer: "شركة التأمين المتحدة", reportReference: "" },
    ],
    parties: [
      { clientId: "party-driver", vehicleClientId: "vehicle-insured", role: "DRIVER", fullName: "ليان أحمد الخطيب", phone: "0599123456", nationalId: "401234567", licenseNumber: "RAM-88219" },
      { clientId: "party-passenger", vehicleClientId: "vehicle-insured", role: "PASSENGER", fullName: "سارة محمود", phone: "0599345678", nationalId: "402345678", licenseNumber: "" },
      { clientId: "party-third", vehicleClientId: "vehicle-third-party", role: "THIRD_PARTY", fullName: "محمد عوض", phone: "0599456789", nationalId: "403456789", licenseNumber: "NBL-33491" },
    ], evidence: [], insuredVehicleClientId: "vehicle-insured", damagedProperties: [], verifiedPolicy: POLICY, duplicateOverrideReason: "المطابقة السابقة تشير إلى موقع مختلف؛ تم توثيق الحادث الحالي بموقع ودليل منفصلين.",
  },
  duplicateCandidates: [{ claimId: "preview-claim-219", claimNumber: "CLM-2026-00219", status: "UNDER_REVIEW", incidentDate: "2026-11-17", incidentTime: "10:30", locationAddress: "شارع الإرسال، رام الله", plateNumbers: ["4-21876-12"], matchStrength: "MEDIUM", score: 72, signals: { plate: true, date: true, time: false, location: false }, source: "AUTHORITATIVE" }],
};

export default function DevV3VisualPreview() {
  const [params, setParams] = useSearchParams();
  const { locale, setLocale } = useTranslation();
  if (!import.meta.env.DEV || params.get("v3Preview") !== "1") return <Navigate to="/login" replace />;
  const activeStep = Math.min(5, Math.max(1, Number(params.get("stage") || "1"))) as 1 | 2 | 3 | 4 | 5;
  return <div className="min-h-screen bg-background p-4 sm:p-6"><div className="mx-auto mb-4 flex max-w-7xl flex-wrap items-center justify-between gap-3 rounded-xl border border-info-border bg-info-bg p-3 text-sm text-info-deep"><div className="flex items-center gap-2"><Eye className="h-4 w-4" /><strong>Development-only V3 visual preview</strong><span className="text-xs">Synthetic demonstration data · no API requests · not a policy decision</span></div><div className="flex flex-wrap gap-2">{([1, 2, 3, 4, 5] as const).map((stage) => <Button key={stage} type="button" size="sm" variant={stage === activeStep ? "primary" : "secondary"} onClick={() => setParams({ v3Preview: "1", stage: String(stage) })}>Stage {stage}</Button>)}<Button type="button" size="sm" variant="ghost" onClick={() => setLocale(locale === "ar" ? "en" : "ar")}><Languages className="me-1 h-4 w-4" />{locale === "ar" ? "English" : "العربية"}</Button></div></div><V3AccidentIntakeWizard key={`${activeStep}-${locale}`} preview={{ ...PREVIEW_DATA, initialStep: activeStep }} /></div>;
}
