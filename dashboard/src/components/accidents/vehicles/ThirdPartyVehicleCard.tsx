import { useRef, useState } from "react";
import {
  Car,
  Trash2,
  Building2,
  AlertCircle,
  Search,
  ShieldCheck,
  CheckCircle2,
  RotateCcw,
  Loader2,
} from "lucide-react";
import FormField from "../../ui/FormField";
import Input from "../../ui/Input";
import Select from "../../ui/Select";
import Button from "../../ui/Button";
import { verifyPolicy } from "../../../api/policy.service";
import { parseContractError } from "../../../api/contractErrors";
import { toast } from "../../../contexts/ToastContext";
import { useTranslation } from "../../../i18n/context";
import type {
  AccidentVehicleDraft,
  AccidentVehicleDraftUpdates,
  AccidentVehicleLookupStatus,
} from "../../../types/accidents";
import type { PolicyVerificationResponse, VehicleLookupPolicy } from "../../../types";
import VehiclePolicyDiscovery from "./VehiclePolicyDiscovery";

type LookupFailureStatus = Extract<
  AccidentVehicleLookupStatus,
  "notFound" | "ambiguous" | "unavailable"
>;

export interface ThirdPartyVehicleCardProps {
  vehicle: AccidentVehicleDraft;
  index: number;
  canRemove: boolean;
  isDuplicatePlate?: boolean;
  incidentDate?: string;
  vehicleDiscoveryEnabled?: boolean;
  onUpdate: (updates: AccidentVehicleDraftUpdates) => void;
  onRemove: () => void;
  onBeginLookup?: (clientId: string) => void;
  onLookupResult?: (
    clientId: string,
    response: PolicyVerificationResponse,
  ) => void;
  onLookupFailure?: (clientId: string, status: LookupFailureStatus) => void;
}

const THIRD_PARTY_INSURERS = [
  { value: "UNKNOWN", label: "قيد الانتظار / غير محدد بعد" },
  { value: "MASHREQ", label: "شركة المشرق للتأمين" },
  { value: "TRUST", label: "شركة ترست العالمية للتأمين" },
  { value: "PALESTINE", label: "شركة فلسطين للتأمين" },
  { value: "TAKAFUL", label: "شركة التكافل للتأمين" },
  { value: "NIC", label: "شركة التأمين الوطنية (NIC)" },
  { value: "AHLIA", label: "المجموعة الأهلية للتأمين" },
  { value: "TAMKEEN", label: "شركة تمكين للتأمين" },
  { value: "BARAKA", label: "شركة البركة للتأمين" },
  { value: "ISRAELI", label: "تأمين إسرائيلي" },
  { value: "WALAA", label: "شركة ولاء للتأمين" },
  { value: "TAWUNIYA", label: "شركة التعاونية للتأمين" },
  { value: "UNINSURED", label: "غير مؤمن / بدون وثيقة تأمين" },
  { value: "OTHER", label: "شركة تأمين أخرى" },
];

export default function ThirdPartyVehicleCard({
  vehicle,
  index,
  canRemove,
  isDuplicatePlate,
  incidentDate,
  vehicleDiscoveryEnabled = false,
  onUpdate,
  onRemove,
  onBeginLookup,
  onLookupResult,
  onLookupFailure,
}: ThirdPartyVehicleCardProps) {
  const id = vehicle.clientId;
  const { locale } = useTranslation();
  const L = (en: string, ar: string) => (locale === "ar" ? ar : en);

  // The incident role is independent of a company-policy lookup. Secondary
  // vehicles remain third parties unless a future supported workflow says so.
  const isInsured = vehicle.role === "INSURED";

  const policyNumber =
    vehicle.verifiedPolicy?.policy?.policyNumber || vehicle.policyId || "";

  const [isChecking, setIsChecking] = useState(false);
  const [policyInput, setPolicyInput] = useState("");
  const [companyPolicies, setCompanyPolicies] = useState<VehicleLookupPolicy[] | null>(null);
  const [showExternalInsurer, setShowExternalInsurer] = useState(false);
  const lookupGeneration = useRef(0);
  const [lookupFeedback, setLookupFeedback] = useState<{
    type: "found" | "notFound" | "ambiguous" | "unavailable" | "error";
    message: string;
  } | null>(null);

  const handleCheckCompanyPolicy = async (selected?: { plateNumber: string; policyNumber: string }) => {
    const plate = selected?.plateNumber?.trim() || vehicle.plateNumber?.trim();
    const policy = selected?.policyNumber?.trim() || policyInput.trim();

    if (!plate && !policy) {
      setLookupFeedback({
        type: "error",
        message: "يرجى إدخال رقم اللوحة أو رقم الوثيقة لإجراء الفحص في سجلات شركتنا.",
      });
      return;
    }

    setIsChecking(true);
    setLookupFeedback(null);
    onBeginLookup?.(id);
    const requestGeneration = ++lookupGeneration.current;

    try {
      const response = await verifyPolicy({
        plateNumber: plate || undefined,
        policyNumber: policy || undefined,
        incidentDate: incidentDate || undefined,
      });

      if (response && response.policy) {
        if (requestGeneration !== lookupGeneration.current) return;
        setLookupFeedback({
          type: "found",
          message: `تم العثور على وثيقة سارية للمركبة في شركتنا! رقم الوثيقة: (${response.policy.policyNumber}) - ${response.policy.status}`,
        });

        onLookupResult?.(id, response);

        onUpdate({
          role: "THIRD_PARTY",
          lookupStatus: "found",
          verifiedPolicy: response,
          vehicleId: response.vehicle?.id ?? null,
          policyId: response.policy?.id ?? null,
          customerId: response.customer?.id ?? null,
          plateNumber: response.vehicle?.plateNumber ?? vehicle.plateNumber,
          make: response.vehicle?.make ?? vehicle.make,
          model: response.vehicle?.model ?? vehicle.model,
          year:
            response.vehicle?.year !== undefined && response.vehicle?.year !== null
              ? String(response.vehicle.year)
              : vehicle.year,
          color: response.vehicle?.color ?? vehicle.color,
          thirdPartyInsurer: "",
        });

        toast(
          "success",
          `تم التحقق بنجاح! المركبة مؤمّنة لدينا بالشركة (وثيقة: ${response.policy.policyNumber})`,
        );
      }
    } catch (err) {
      if (requestGeneration !== lookupGeneration.current) return;
      console.warn("Policy verification failed for vehicle 2:", err);
      const parsed = parseContractError(err);
      const status: LookupFailureStatus =
        parsed.code === "AMBIGUOUS_POLICY_SELECTION"
          ? "ambiguous"
          : parsed.category === "not_found"
            ? "notFound"
            : "unavailable";
      const message = status === "ambiguous"
        ? L(
            "Multiple policies found for this vehicle; no specific policy has been verified yet.",
            "تم العثور على عدة وثائق لهذه المركبة؛ لم يتم التحقق من وثيقة محددة بعد.",
          )
        : status === "notFound"
          ? L(
              "No policy found in our company's records.",
              "لم يتم العثور على وثيقة في سجلات شركتنا.",
            )
          : L("Verification unavailable.", "خدمة التحقق غير متاحة حالياً.");

      setLookupFeedback({ type: status, message });
      onLookupFailure?.(id, status);

      onUpdate({
        role: "THIRD_PARTY",
        lookupStatus: status,
        verifiedPolicy: null,
        vehicleId: null,
        policyId: null,
      });
    } finally {
      if (requestGeneration === lookupGeneration.current) setIsChecking(false);
    }
  };

  const invalidateLookup = () => {
    lookupGeneration.current += 1;
    setIsChecking(false);
    setLookupFeedback(null);
  };

  const handleResetToThirdParty = () => {
    setLookupFeedback(null);
    onUpdate({
      role: "THIRD_PARTY",
      lookupStatus: "idle",
      verifiedPolicy: null,
      vehicleId: null,
      policyId: null,
    });
  };
  const hasCompanyPolicies = Boolean(companyPolicies?.length);
  const hasExternalInsurer = Boolean(
    vehicle.thirdPartyInsurer && vehicle.thirdPartyInsurer !== "UNKNOWN",
  );

  return (
    <div
      className={`rounded-xl border p-4.5 space-y-4 shadow-2xs transition-all ${
        isDuplicatePlate
          ? "border-destructive/60 bg-destructive/[0.03]"
          : isInsured
            ? "border-emerald-500/30 bg-emerald-500/[0.02]"
            : "border-amber-500/25 bg-amber-500/[0.02]"
      }`}
    >
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border/60 pb-3">
        <div className="flex items-center gap-2.5">
          <div
            className={`flex h-8 w-8 items-center justify-center rounded-lg ${
              isInsured
                ? "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400"
                : "bg-amber-500/15 text-amber-600 dark:text-amber-400"
            }`}
          >
            {isInsured ? (
              <ShieldCheck className="h-4 w-4" />
            ) : (
              <Car className="h-4 w-4" />
            )}
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h4 className="text-sm font-bold text-text">
                {isInsured
                  ? `المركبة ${index}: مؤمّنة لدينا في الشركة`
                  : `المركبة ${index}: مركبة مشاركة في الحادث`}
              </h4>
              <span
                className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                  isInsured
                    ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300"
                    : "bg-amber-500/15 text-amber-700 dark:text-amber-300"
                }`}
              >
                {isInsured ? (
                  <>
                    <CheckCircle2 className="h-3 w-3" />
                    <span>مؤمّنة لدينا (Dual-Insured) | وثيقة {policyNumber}</span>
                  </>
                ) : (
                  <span>مركبة مشاركة</span>
                )}
              </span>
            </div>
            <p className="text-xs text-muted-foreground">
              {isInsured
                ? "المركبة الثانية تتبع وثيقة تأمين سارية لدى شركتنا ومشمولة بالتغطية"
                : "بيانات مركبة مشاركة في الحادث؛ لا تُثبت مسؤولية أو حق استرداد."}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {isInsured && (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={handleResetToThirdParty}
              className="text-xs gap-1.5 text-muted-foreground hover:text-text"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>تحويل إلى طرف ثالث</span>
            </Button>
          )}

          {canRemove && (
            <Button
              type="button"
              variant="destructive"
              size="sm"
              onClick={onRemove}
              className="text-xs gap-1.5 h-8 px-2.5"
            >
              <Trash2 className="h-3.5 w-3.5" />
              <span>حذف المركبة</span>
            </Button>
          )}
        </div>
      </div>

      {/* ── Internal Policy Lookup Tool (When NOT verified as insured) ── */}
      {!isInsured && (
        <div className="rounded-xl border border-primary/20 bg-primary/[0.03] p-3.5 space-y-3">
          {vehicleDiscoveryEnabled && <VehiclePolicyDiscovery
            plateNumber={vehicle.plateNumber}
            onPlateChange={(plateNumber) => {
              invalidateLookup();
              setCompanyPolicies(null);
              setShowExternalInsurer(false);
              onUpdate({ plateNumber });
            }}
            plateLabel={{ en: "Vehicle plate to search", ar: "رقم لوحة المركبة للفحص" }}
            actionLabel={{ en: "Check our records", ar: "فحص سجلاتنا" }}
            onFound={(data) => {
              invalidateLookup();
              setCompanyPolicies([data.policies.compulsory, data.policies.complementary].filter((policy): policy is VehicleLookupPolicy => Boolean(policy)));
              setShowExternalInsurer(false);
              onUpdate({
                plateNumber: data.vehicle.plateNumber,
                make: vehicle.make || data.vehicle.make,
                model: vehicle.model || data.vehicle.model,
                year: vehicle.year || String(data.vehicle.year),
                color: vehicle.color || data.vehicle.color,
                role: "THIRD_PARTY",
                lookupStatus: "idle",
                verifiedPolicy: null,
                vehicleId: null,
                policyId: null,
                registryCustomer: data.customer ? {
                  customerId: data.customer.id,
                  fullName: data.customer.fullName,
                  phone: data.customer.phone,
                  source: "VEHICLE_LOOKUP",
                } : null,
              });
            }}
            onUnavailable={() => { setCompanyPolicies(null); setShowExternalInsurer(false); }}
          />}
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-xs font-semibold text-text">
              <Search className="h-3.5 w-3.5 text-primary" />
              <span>فحص معلوماتي في سجلات الشركة</span>
            </div>
            <span className="text-[11px] text-muted-foreground">
              اختياري: لا يغيّر دور المركبة ولا يثبت التغطية
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5 items-end">
            {!vehicleDiscoveryEnabled && <div className="sm:col-span-5">
              <FormField label="رقم لوحة المركبة للفحص" htmlFor={`lookup-plate-${id}`}>
                <Input
                  id={`lookup-plate-${id}`}
                  type="text"
                  value={vehicle.plateNumber}
                  onChange={(e) => {
                    invalidateLookup();
                    setCompanyPolicies(null);
                    setShowExternalInsurer(false);
                    onUpdate({ plateNumber: e.target.value });
                  }}
                  placeholder="مثال: 123490"
                  className={`font-mono text-text ${
                    isDuplicatePlate
                      ? "border-destructive focus-visible:ring-destructive text-destructive font-bold"
                      : ""
                  }`}
                  dir="ltr"
                />
              </FormField>
            </div>}

            {!vehicleDiscoveryEnabled && <div className="sm:col-span-4">
              <FormField label="رقم الوثيقة (إن توفر)" htmlFor={`lookup-policy-${id}`}>
                <Input
                  id={`lookup-policy-${id}`}
                  type="text"
                  value={policyInput}
                  onChange={(e) => {
                    setPolicyInput(e.target.value);
                    invalidateLookup();
                    onUpdate({
                      role: "THIRD_PARTY",
                      lookupStatus: "idle",
                      verifiedPolicy: null,
                      vehicleId: null,
                      policyId: null,
                      customerId: null,
                    });
                  }}
                  placeholder="مثال: POL-1002"
                  className="font-mono text-text"
                  dir="ltr"
                />
              </FormField>
            </div>}

            {!vehicleDiscoveryEnabled && <div className="sm:col-span-3">
              <Button
                type="button"
                variant="primary"
                onClick={() => void handleCheckCompanyPolicy()}
                disabled={isChecking || !vehicle.plateNumber.trim()}
                className="w-full justify-center h-10 gap-1.5 text-xs font-semibold shadow-xs"
              >
                {isChecking ? (
                  <>
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    <span>جارٍ الفحص...</span>
                  </>
                ) : (
                  <>
                    <Search className="h-3.5 w-3.5" />
                    <span>فحص بسجلاتنا</span>
                  </>
                )}
              </Button>
            </div>}
          </div>

          {/* Feedback banner */}
          {lookupFeedback && (
            <div
              className={`rounded-lg p-2.5 text-xs font-medium flex items-center gap-2 animate-in fade-in ${
                lookupFeedback.type === "found"
                  ? "bg-emerald-500/10 border border-emerald-500/30 text-emerald-700 dark:text-emerald-300"
                  : lookupFeedback.type === "notFound"
                    ? "bg-amber-500/10 border border-amber-500/30 text-amber-700 dark:text-amber-300"
                    : "bg-destructive/10 border border-destructive/30 text-destructive"
              }`}
            >
              {lookupFeedback.type === "found" ? (
                <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
              ) : (
                <AlertCircle className="h-4 w-4 shrink-0" />
              )}
              <span>{lookupFeedback.message}</span>
            </div>
          )}
        </div>
      )}

      {/* Duplicate Plate inline alert */}
      {isDuplicatePlate && (
        <div className="rounded-lg bg-destructive/10 border border-destructive/30 p-2.5 text-xs text-destructive font-medium flex items-center gap-2">
          <AlertCircle className="h-4 w-4 shrink-0" />
          <span>
            رقم اللوحة مكرر! لا يمكن استخدام نفس لوحة المركبة المؤمّنة أو مركبة أخرى في نفس الحادث.
          </span>
        </div>
      )}

      {/* Missing Plate inline alert */}
      {!vehicle.plateNumber.trim() && !isDuplicatePlate && (
        <div className="rounded-lg bg-amber-500/10 border border-amber-500/30 p-2.5 text-xs text-amber-700 dark:text-amber-300 font-medium flex items-center gap-2">
          <AlertCircle className="h-4 w-4 shrink-0 text-amber-600" />
          <span>
            رقم لوحة هذه المركبة إلزامي للمتابعة إلى الخطوة التالية وتأكيد البلاغ.
          </span>
        </div>
      )}

      {/* Vehicle Specs Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
        <FormField label="رقم اللوحة *" htmlFor={`plate-${id}`}>
          <Input
            id={`plate-${id}`}
            type="text"
            value={vehicle.plateNumber}
            readOnly={isInsured}
            onChange={(e) => onUpdate({ plateNumber: e.target.value })}
            placeholder="مثال: 5678-BB أو 1234-AA"
            className={`font-mono text-text ${
              isInsured
                ? "bg-surface-muted/60 font-bold cursor-default"
                : isDuplicatePlate
                  ? "border-destructive focus-visible:ring-destructive text-destructive font-bold"
                  : !vehicle.plateNumber.trim()
                    ? "border-amber-500/60 focus-visible:ring-amber-500 font-medium"
                    : ""
            }`}
          />
          {!vehicle.plateNumber.trim() && (
            <p className="text-[11px] text-amber-600 dark:text-amber-400 font-medium mt-1">
              * حقل إلزامي
            </p>
          )}
        </FormField>

        <FormField label="الشركة الصانعة" htmlFor={`make-${id}`}>
          <Input
            id={`make-${id}`}
            type="text"
            value={vehicle.make}
            readOnly={isInsured}
            onChange={(e) => onUpdate({ make: e.target.value })}
            placeholder="مثال: هيونداي"
            className={`text-text ${isInsured ? "bg-surface-muted/60 font-medium cursor-default" : ""}`}
          />
        </FormField>

        <FormField label="الطراز" htmlFor={`model-${id}`}>
          <Input
            id={`model-${id}`}
            type="text"
            value={vehicle.model}
            readOnly={isInsured}
            onChange={(e) => onUpdate({ model: e.target.value })}
            placeholder="مثال: سوناتا"
            className={`text-text ${isInsured ? "bg-surface-muted/60 font-medium cursor-default" : ""}`}
          />
        </FormField>

        <FormField label="سنة الصنع" htmlFor={`year-${id}`}>
          <Input
            id={`year-${id}`}
            type="number"
            value={vehicle.year}
            readOnly={isInsured}
            onChange={(e) => onUpdate({ year: e.target.value })}
            placeholder="2022"
            className={`text-text ${isInsured ? "bg-surface-muted/60 font-medium cursor-default" : ""}`}
          />
        </FormField>

        <FormField label="اللون" htmlFor={`color-${id}`}>
          <Input
            id={`color-${id}`}
            type="text"
            value={vehicle.color}
            onChange={(e) => onUpdate({ color: e.target.value })}
            placeholder="مثال: فضي"
            className="text-text"
          />
        </FormField>
      </div>

      {/* If INSURED: show policy and customer summary */}
      {isInsured && vehicle.verifiedPolicy && (
        <div className="rounded-lg bg-emerald-500/10 border border-emerald-500/25 p-3 flex flex-wrap items-center justify-between gap-2 text-xs">
          <div className="flex items-center gap-2">
            <ShieldCheck className="h-4 w-4 text-emerald-600" />
            <span className="font-semibold text-text">
              المؤمّن له: {vehicle.verifiedPolicy.customer?.fullName || "عميل الشركة"}
            </span>
            <span className="text-muted-foreground font-mono">
              ({vehicle.verifiedPolicy.customer?.phone || "هاتف مسجل"})
            </span>
          </div>
          <span className="font-semibold text-emerald-700 dark:text-emerald-300">
            الوثيقة: {vehicle.verifiedPolicy.policy?.policyNumber} (سارية ومؤهلة)
          </span>
        </div>
      )}

      {/* Incident role stays THIRD_PARTY. Company-record discovery only controls
          insurance presentation; it never changes the role or confirms coverage. */}
      {!isInsured && (
        <div className="space-y-3 pt-1 border-t border-border/40">
           {hasCompanyPolicies && !vehicleDiscoveryEnabled && <div className="rounded-lg border border-emerald-500/25 bg-emerald-500/10 p-3 text-xs space-y-2">
            <p className="font-bold text-emerald-800 dark:text-emerald-200">المركبة مسجلة لدى شركتنا</p>
            {companyPolicies!.map((policy) => <p key={policy.id} className="text-text"><bdi dir="ltr" className="font-mono">{policy.policyNumber}</bdi> · {policy.policyKind} · {policy.status}</p>)}
            <p className="text-muted-foreground">سجل الوثيقة لا يشكل قراراً نهائياً بتغطية هذا الحادث.</p>
            {hasExternalInsurer && !showExternalInsurer && <div className="flex flex-wrap items-center gap-2 border-t border-emerald-500/20 pt-2"><span className="text-amber-800 dark:text-amber-100">تم الاحتفاظ بشركة التأمين الخارجية المدخلة للمراجعة.</span><Button type="button" size="sm" variant="secondary" onClick={() => setShowExternalInsurer(true)}>مراجعة شركة التأمين الخارجية</Button></div>}
          </div>}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
           {(!hasCompanyPolicies || showExternalInsurer) && <FormField
             label="شركة تأمين المركبة المشاركة"
            htmlFor={`tp-insurer-${id}`}
          >
            <Select
              id={`tp-insurer-${id}`}
              value={vehicle.thirdPartyInsurer || "UNKNOWN"}
              onChange={(e) => onUpdate({ thirdPartyInsurer: e.target.value })}
              options={THIRD_PARTY_INSURERS}
            />
          </FormField>}

           </div>
           {hasCompanyPolicies && hasExternalInsurer && !showExternalInsurer && <div className="rounded-lg border border-amber-500/25 bg-amber-500/10 p-3 text-xs"><p className="text-amber-800 dark:text-amber-100">تم الاحتفاظ بشركة التأمين الخارجية المدخلة للمراجعة؛ سجلات الشركة معلوماتية ولا تؤكد تغطية الحادث.</p><Button type="button" size="sm" variant="secondary" className="mt-2" onClick={() => setShowExternalInsurer(true)}>مراجعة شركة التأمين الخارجية</Button></div>}
        </div>
      )}

      {/* Guide Note */}
      <div className="rounded-lg bg-surface/70 border border-border/60 px-3 py-2 flex items-center justify-between text-xs text-muted-foreground">
        <span className="flex items-center gap-1.5">
          <Building2 className="h-3.5 w-3.5 text-primary shrink-0" />
          <span>
            {isInsured
               ? "سجل المركبة متاح لدى الشركة. يدعم عقد الحادث الحالي مركبة مؤمّنة أساسية واحدة فقط."
               : "يُسجّل اشتراك هذه المركبة في الحادث فقط؛ تبقى معلومات التأمين استشارية."}
          </span>
        </span>
      </div>
    </div>
  );
}
