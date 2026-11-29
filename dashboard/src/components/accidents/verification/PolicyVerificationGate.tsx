import {
  CheckCircle2,
  RotateCcw,
  Search,
  ShieldCheck,
  AlertTriangle,
} from "lucide-react";
import Button from "../../ui/Button";
import Input from "../../ui/Input";
import StatusBadge from "../../ui/StatusBadge";
import ContractErrorBanner from "../../ui/ContractErrorBanner";
import { useTranslation } from "../../../i18n/context";
import QuickRejectionModal from "./QuickRejectionModal";
import ManagerOverrideModal from "./ManagerOverrideModal";
import {
  usePolicyVerificationGate,
  evaluateIncidentDateCompliance,
  type CallerRole,
  type UsePolicyVerificationGateProps,
} from "../../../hooks/usePolicyVerificationGate";
import type { PolicyVerificationResponse } from "../../../types";
import { formatVerifiedPolicyKind, resolveVerifiedPolicyKind } from "../../../utils/policyKind";
import VehiclePolicyDiscovery from "../vehicles/VehiclePolicyDiscovery";

const CALLER_ROLES: Array<{ id: CallerRole; label: string }> = [
  { id: "POLICY_HOLDER", label: "حامل الوثيقة" },
  { id: "DRIVER", label: "السائق وقت الحادث" },
  { id: "THIRD_PARTY", label: "الطرف الآخر (متضرر)" },
  { id: "WITNESS", label: "شاهد عيان" },
];

export interface PolicyVerificationGateProps extends UsePolicyVerificationGateProps {
  className?: string;
  visualVariant?: "default" | "v3";
  previewVerifiedPolicy?: PolicyVerificationResponse;
  policyKindFilterEnabled?: boolean;
  ambiguousPolicyKindRetryEnabled?: boolean;
}

export default function PolicyVerificationGate(props: PolicyVerificationGateProps) {
  const { dir, locale } = useTranslation();
  const L = (en: string, ar: string) => locale === "ar" ? ar : en;
  const gate = usePolicyVerificationGate({ ...props, allowPolicyKindFilter: props.policyKindFilterEnabled, allowAmbiguousPolicyKindRetry: props.ambiguousPolicyKindRetryEnabled });
  const displayPolicy = props.previewVerifiedPolicy ?? gate.verifiedPolicy;
  const isPreviewPolicy = Boolean(props.previewVerifiedPolicy);
  const verifiedPolicyKind = displayPolicy ? resolveVerifiedPolicyKind(displayPolicy) : null;
  const dateCompliance = evaluateIncidentDateCompliance(gate.incidentDate);

  const setQuickDate = (daysAgo: number) => {
    const d = new Date();
    d.setDate(d.getDate() - daysAgo);
    gate.setIncidentDate(d.toISOString().slice(0, 10));
  };

  return (
    <div
      dir={dir}
      className={`${props.visualVariant === "v3" ? "v3-lookup-panel" : "border-border bg-surface shadow-sm"} rounded-2xl border p-5 space-y-5 ${
        props.className || ""
      }`}
    >
      <div className="flex items-center justify-between border-b border-border pb-4">
        <div className="flex items-center gap-2">
          <span className="flex h-7 w-7 items-center justify-center rounded-full bg-primary/10 text-primary font-bold text-sm">
            1
          </span>
          <div>
            {props.visualVariant === "v3" && <p className="v3-eyebrow">Policy lookup</p>}
            <h3 className="font-semibold text-text text-base">
              التحقق من الوثيقة (بوابة الدخول)
            </h3>
            <p className="text-xs text-muted-foreground">
              التحقق من بيانات الوثيقة وأهليتها الأولية؛ قرار التغطية النهائي يخضع للتقييم.
            </p>
          </div>
        </div>

        {displayPolicy && !props.previewVerifiedPolicy && (
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={gate.resetGate}
            className="text-xs gap-1"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span>إعادة فحص / تغيير</span>
          </Button>
        )}
      </div>

      <div>
        <label className="block text-xs font-medium text-muted-foreground mb-2">
          ما صفة الشخص الذي يُبلّغ عن الحادث؟
        </label>
        <div className="flex flex-wrap gap-2">
          {CALLER_ROLES.map((role) => (
            <button
              key={role.id}
              type="button"
               disabled={Boolean(displayPolicy)}
              onClick={() => gate.setCallerRole(role.id)}
              className={`rounded-lg px-3 py-1.5 text-xs font-medium transition-all ${
                gate.callerRole === role.id
                  ? "bg-primary text-white shadow-sm"
                  : "bg-surface-muted text-muted-foreground hover:bg-surface-muted/80 border border-border"
              }`}
            >
              {role.label}
            </button>
          ))}
        </div>
      </div>

      {!displayPolicy && gate.callerRole === "DRIVER" && (
        <div className="rounded-xl border border-sky-500/20 bg-sky-500/10 p-3 text-xs text-sky-950 dark:text-sky-100 flex items-start gap-2.5 shadow-xs">
          <div>
            <span className="font-bold block text-sm mb-0.5">تسجيل البلاغ بواسطة السائق</span>
            <span className="text-sky-900/90 dark:text-sky-200">
              كـسائق، يكفي إدخال رقم اللوحة وتاريخ الحادث للبحث في سجلات المركبة. اختر وثيقة فعلية من النتائج قبل التحقق؛ لا يحدد ذلك هوية المطالب أو قرار التغطية.
            </span>
          </div>
        </div>
      )}

      {!displayPolicy && (
        <div className="space-y-4 pt-1">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 rounded-xl border border-border bg-surface p-4">
            {props.visualVariant !== "v3" && <div>
              <label className="block text-xs font-medium text-text mb-1">
                {gate.callerRole === "DRIVER"
                  ? "رقم لوحة المركبة (إلزامي للسائق) *"
                  : gate.callerRole === "THIRD_PARTY"
                  ? "لوحة المركبة المشتركة في الحادث *"
                  : "رقم لوحة المركبة *"}
              </label>
              <Input
                value={gate.plateNumber}
                onChange={(e) => {
                  gate.setPlateNumber(e.target.value);
                  gate.resetGate();
                }}
                placeholder="مثال: 1-1000-H أو 1234-AA"
                className="font-mono" dir="ltr"
              />
            </div>}

            <div>
              <label className="block text-xs font-medium text-text mb-1">
                بحث متقدم برقم الوثيقة:
              </label>
              {props.visualVariant !== "v3" && <Input
                value={gate.policyNumber}
                onChange={(e) => gate.setPolicyNumber(e.target.value)}
                placeholder="اتركه فارغاً للبحث باللوحة فقط"
                className="font-mono"
              />}
              {props.visualVariant === "v3" && <p className="text-xs text-muted-foreground">اختر وثيقة فعلية من نتائج البحث باللوحة للتحقق.</p>}
            </div>

            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="text-xs font-medium text-text">
                  تاريخ الحادث <span className="text-red-500">*</span>:
                </label>
                <div className="flex items-center gap-1 text-[11px] text-primary">
                  <button
                    type="button"
                    onClick={() => setQuickDate(0)}
                    className="hover:underline font-semibold"
                  >
                    اليوم
                  </button>
                  <span>·</span>
                  <button
                    type="button"
                    onClick={() => setQuickDate(1)}
                    className="hover:underline"
                  >
                    أمس
                  </button>
                </div>
              </div>
              <Input
                type="date"
                value={gate.incidentDate}
                onChange={(e) => gate.setIncidentDate(e.target.value)}
                max={new Date().toISOString().slice(0, 10)}
              />
              <div className="mt-1 text-[11px]">
                {dateCompliance.status === "TODAY" && (
                  <span className="text-emerald-600 dark:text-emerald-400 font-medium">
                    اليوم — بلاغ مباشر اعتيادي ✓
                  </span>
                )}
                {dateCompliance.status === "WITHIN_GRACE_48H" && (
                  <span className="text-sky-600 dark:text-sky-400 font-medium">
                    ضمن المهلة القانونية للإبلاغ (خلال 48 ساعة) ✓
                  </span>
                )}
                {dateCompliance.status === "DELAYED_PAST_GRACE" && (
                  <span className="text-amber-600 dark:text-amber-400 font-medium flex items-center gap-1">
                    <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
                    <span>تأخير (&gt; 48 ساعة) - يتطلب كروكا الشرطة</span>
                  </span>
                )}
                {dateCompliance.status === "FUTURE_INVALID" && (
                  <span className="text-red-600 dark:text-red-400 font-semibold">
                    {dateCompliance.messageAr}
                  </span>
                )}
              </div>
            </div>
          </div>

          {props.visualVariant === "v3" && <VehiclePolicyDiscovery
            plateNumber={gate.plateNumber}
            onPlateChange={(plateNumber) => { gate.setPlateNumber(plateNumber); gate.resetGate(); }}
            plateLabel={{ en: "Vehicle plate", ar: "رقم لوحة المركبة" }}
            onSelect={(policy, canonicalPlate) => {
              gate.setPlateNumber(canonicalPlate);
              gate.setPolicyNumber(policy.policyNumber);
              void gate.verify(undefined, { plateNumber: canonicalPlate, policyNumber: policy.policyNumber });
            }}
          />}

          {props.policyKindFilterEnabled !== false && <><div className="flex items-center gap-2 text-xs text-muted-foreground pt-1">
            <span className="font-medium text-text">نوع الوثيقة للبحث (إن كان معروفاً):</span>
            <div className="inline-flex rounded-lg border border-border p-0.5 bg-surface-muted">
              <button
                type="button"
                onClick={() => gate.setPolicyKind("COMPLEMENTARY")}
                className={`px-2.5 py-1 rounded-md text-xs font-medium transition ${
                  gate.policyKind === "COMPLEMENTARY"
                    ? "bg-primary text-white shadow-xs"
                    : "text-muted-foreground hover:text-text"
                }`}
              >
                تكميلي (شامل أضرار)
              </button>
              <button
                type="button"
                onClick={() => gate.setPolicyKind("UNIFIED_COMPULSORY")}
                className={`px-2.5 py-1 rounded-md text-xs font-medium transition ${
                  gate.policyKind === "UNIFIED_COMPULSORY"
                    ? "bg-primary text-white shadow-xs"
                    : "text-muted-foreground hover:text-text"
                }`}
              >
                إلزامي (موحد)
              </button>
            </div>
          </div>
          <p className="text-[11px] text-muted-foreground">
            هذا معيار بحث للتحقق من الوثيقة وليس اختياراً لتغطية المطالبة أو قراراً نهائياً بالتعويض.
          </p></>}

          {gate.callerRole === "DRIVER" && (
            <div className="max-w-xs">
              <label className="block text-xs font-medium text-text mb-1">
                رقم جوال السائق للتواصل الميداني (اختياري):
              </label>
              <Input
                type="tel"
                inputMode="tel"
                maxLength={13}
                value={gate.callerPhone}
                onChange={(e) => {
                  const val = e.target.value;
                  const filtered = val.startsWith("+")
                    ? "+" + val.slice(1).replace(/\D/g, "").slice(0, 12)
                    : val.replace(/\D/g, "").slice(0, 10);
                  gate.setCallerPhone(filtered);
                }}
                placeholder="مثال: 0591234567"
                className="font-mono text-sm"
              />
            </div>
          )}

          {props.visualVariant !== "v3" && <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border pt-4">
            <span className="text-xs text-muted-foreground">
              يتم استعلام السجلات مباشرة عبر الربط التقني لقاعدة بيانات الوثائق.
            </span>
            <Button
              type="button"
              variant="primary"
              loading={gate.verifying}
              disabled={
                gate.verifying ||
                (!gate.plateNumber.trim() && !gate.policyNumber.trim())
              }
               onClick={() => void gate.verify()}
              className="gap-2 px-6 shadow-sm"
            >
              <Search className="h-4 w-4" />
              <span>التحقق من سريان الوثيقة</span>
            </Button>
          </div>}
        </div>
      )}

      {displayPolicy && (
        <div className="rounded-2xl border border-emerald-500/30 bg-emerald-500/10 p-5 space-y-4 shadow-xs">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-emerald-500/20 pb-3">
            <div className="flex items-center gap-2">
              <ShieldCheck className="h-6 w-6 text-emerald-600 dark:text-emerald-400" />
              <div>
                <div className="flex items-center gap-2">
                   <span className="font-bold text-text text-sm">
                     {isPreviewPolicy ? L("Synthetic preview policy — not verified", "وثيقة تجريبية للمعاينة — غير موثقة") : L("Policy data and preliminary eligibility verified", "تم التحقق من بيانات الوثيقة والأهلية الأولية")}
                   </span>
                  <StatusBadge
                    status={gate.overrideRecord ? "PENDING_ACCEPTANCE" : "ACTIVE"}
                     label={isPreviewPolicy ? L("Synthetic", "تجريبي") : gate.overrideRecord ? L("Management exception pending", "استثناء قيد اعتماد الإدارة") : L("Active", "سارية")}
                  />
                </div>
                <span className="text-xs text-muted-foreground">
                   رقم الوثيقة: {displayPolicy.policy.policyNumber}
                </span>
              </div>
            </div>

            <div className="flex items-center gap-2 text-xs">
              <span className="rounded-md bg-surface px-2.5 py-1 font-semibold text-text shadow-xs">
                 {displayPolicy.vehicle.make} {displayPolicy.vehicle.model} (
                 {displayPolicy.vehicle.plateNumber})
              </span>
            </div>
          </div>

          {gate.overrideRecord && (
            <div className="rounded-lg border border-amber-500/30 bg-amber-500/10 p-2.5 text-xs text-amber-950 dark:text-amber-100 flex items-center justify-between">
              <div className="space-y-0.5">
                <span className="font-bold block">
                  طلب استثناء إداري معلق: {gate.overrideRecord.requestId}
                </span>
                <span className="text-[11px] opacity-90 block">
                  الطلب موجه لمدير عام المطالبات، ويُسمح بحفظ البلاغ تحت التجميد الشرطي لحين البت فيه.
                </span>
              </div>
            </div>
          )}

          <div className="v3-fact-grid text-xs pt-1">
            <div className="rounded-lg bg-surface/70 p-2 border border-emerald-500/15">
              <span className="text-muted-foreground block text-[11px]">حامل الوثيقة</span>
              <span className="font-semibold text-text truncate block">
                 {displayPolicy.customer.fullName}
              </span>
            </div>
            <div className="rounded-lg bg-surface/70 p-2 border border-emerald-500/15">
               <span className="text-muted-foreground block text-[11px]">{L("Policy kind", "نوع الوثيقة")}</span>
               <span className="font-semibold text-emerald-600 dark:text-emerald-400 block">
                   {formatVerifiedPolicyKind(verifiedPolicyKind, locale)}
              </span>
            </div>
            <div className="rounded-lg bg-surface/70 p-2 border border-emerald-500/15">
                <span className="text-muted-foreground block text-[11px]">{L("Final claim coverage", "التغطية النهائية للمطالبة")}</span>
                <span className="font-semibold text-emerald-600 dark:text-emerald-400 block">
                   {L("Assessed during claim review", "تخضع للتقييم عند مراجعة المطالبة")}
              </span>
            </div>
            <div className="rounded-lg bg-surface/70 p-2 border border-emerald-500/15">
                <span className="text-muted-foreground block text-[11px]">{L("Deductible (if returned)", "قيمة التحمل (إن وردت)")}</span>
                <span className="font-semibold text-text block">
                   {typeof displayPolicy.policy.deductibleAmount === "number"
                     ? `${displayPolicy.policy.deductibleAmount} ر.س`
                     : L("Unavailable", "غير متوفر")}
              </span>
            </div>
          </div>
        </div>
      )}

      {gate.hasAmbiguousPolicySelection && !displayPolicy && props.visualVariant !== "v3" ? (
        <section role="alert" className="rounded-2xl border border-warning-border bg-warning-bg p-4" aria-labelledby="policy-ambiguity-title">
          <h4 id="policy-ambiguity-title" className="font-bold text-warning-deep">{L("More than one policy is recorded for this vehicle", "توجد أكثر من وثيقة مسجلة لهذه المركبة")}</h4>
          <p className="mt-2 text-sm leading-6 text-warning-ink">{L("Choose a policy type to narrow the backend verification. This does not approve coverage or decide the claim.", "اختر نوع الوثيقة لتضييق التحقق من الخلفية. لا يعتمد ذلك التغطية ولا يقرر المطالبة.")}</p>
          <div className="mt-4 grid gap-2 sm:grid-cols-2"><button type="button" disabled={gate.verifying} onClick={() => void gate.retryWithPolicyKind("COMPLEMENTARY")} className="rounded-xl border border-warning-border bg-surface p-3 text-start text-sm font-bold text-text transition hover:border-primary focus-visible:ring-2 focus-visible:ring-primary/30">{L("Complementary / comprehensive", "تكميلي / شامل")}</button><button type="button" disabled={gate.verifying} onClick={() => void gate.retryWithPolicyKind("UNIFIED_COMPULSORY")} className="rounded-xl border border-warning-border bg-surface p-3 text-start text-sm font-bold text-text transition hover:border-primary focus-visible:ring-2 focus-visible:ring-primary/30">{L("Unified compulsory", "إلزامي موحد")}</button></div>
          <p className="mt-3 text-xs text-warning-text">{L("If neither result identifies the policy, correct the plate or policy number and retry; candidate policy records are not supplied by the current verification response.", "إذا لم تحدد أي نتيجة الوثيقة، صحح اللوحة أو رقم الوثيقة وأعد المحاولة؛ لا توفر استجابة التحقق الحالية سجلات وثائق مرشحة.")}</p>
        </section>
      ) : gate.contractError && !displayPolicy && (
        <ContractErrorBanner
          error={gate.contractError}
          onRetry={() => void gate.verify()}
          onQuickReject={() => gate.setShowRejectionModal(true)}
          onOverride={() => gate.setShowOverrideModal(true)}
        />
      )}

      {gate.lastRejectionSaved && (
        <div className="rounded-xl border border-red-500/30 bg-red-500/10 p-3.5 text-xs text-red-950 dark:text-red-100 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="h-5 w-5 text-red-600 dark:text-red-400" />
            <div>
              <p className="font-bold">
                تم تسجيل الرفض النظامي بنجاح: {gate.lastRejectionSaved.rejectionId}
              </p>
              <p className="text-muted-foreground text-[11px]">
                تم توثيق السبب وإبلاغ المراجع، وحفظ المحضر في سجل الرفض النظامي.
              </p>
            </div>
          </div>
          <Button
            type="button"
            variant="secondary"
            size="sm"
            onClick={gate.resetGate}
          >
            بدء فحص جديد
          </Button>
        </div>
      )}

      <QuickRejectionModal
        isOpen={gate.showRejectionModal}
        onClose={() => gate.setShowRejectionModal(false)}
        plateNumber={gate.plateNumber}
        incidentDate={gate.incidentDate}
        errorInfo={gate.contractError}
        onConfirm={gate.confirmQuickRejection}
      />

      <ManagerOverrideModal
        isOpen={gate.showOverrideModal}
        onClose={() => gate.setShowOverrideModal(false)}
        plateNumber={gate.plateNumber}
        incidentDate={gate.incidentDate}
        onConfirm={gate.submitOverrideRequest}
      />
    </div>
  );
}
