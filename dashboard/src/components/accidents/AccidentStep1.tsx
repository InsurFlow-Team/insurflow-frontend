import { CheckCircle2, ShieldCheck, MapPin, FileText } from "lucide-react";
import PolicyVerificationGate from "./verification/PolicyVerificationGate";
import AccidentBasicInfoFields from "./AccidentBasicInfoFields";
import AccidentLocationFields from "./AccidentLocationFields";
import DuplicateCheckSection from "./duplicate/DuplicateCheckSection";
import { useTranslation } from "../../i18n/context";
import type {
  AccidentIntakeDraft,
  AccidentIntakeDraftUpdates,
  AccidentLocationDraftUpdates,
} from "../../types/accidents";
import type { PolicyVerificationResponse } from "../../types";

export interface AccidentStep1Props {
  draft: AccidentIntakeDraft;
  onDraftChange: (updates: AccidentIntakeDraftUpdates) => void;
  onLocationChange: (updates: AccidentLocationDraftUpdates) => void;
  onPolicyGateVerified?: (
    response: PolicyVerificationResponse,
    incidentDate: string,
    callerInfo?: { role: string; name: string; phone: string },
  ) => void;
  onDuplicateGateChange?: (blocked: boolean) => void;
  onDuplicateOverrideReasonChange?: (reason: string) => void;
}

export default function AccidentStep1({
  draft,
  onDraftChange,
  onLocationChange,
  onPolicyGateVerified,
  onDuplicateGateChange,
  onDuplicateOverrideReasonChange,
}: AccidentStep1Props) {
  const { dir } = useTranslation();
  const isPolicyVerified = Boolean(draft.verifiedPolicy);

  const handleVerificationSuccess = (
    result: PolicyVerificationResponse,
    verifiedDate?: string,
    callerInfo?: { role: string; name: string; phone: string },
  ) => {
    const incDate =
      verifiedDate ||
      draft.incidentDate ||
      new Date().toISOString().slice(0, 10);
    if (onPolicyGateVerified) {
      onPolicyGateVerified(result, incDate, callerInfo);
    } else {
      onDraftChange({
        verifiedPolicy: result,
        incidentDate: incDate,
      });
    }
  };

  const handleVerificationReset = () => {
    onDraftChange({
      verifiedPolicy: null,
    });
  };

  return (
    <div className="space-y-6" dir={dir}>
      {/* ── ترويسة المرحلة الأولى — التحقق وتفاصيل الحادث ── */}
      <div className="rounded-2xl border border-primary/25 bg-primary/5 p-4.5 flex flex-wrap items-center justify-between gap-3 shadow-2xs">
        <div>
          <div className="flex items-center gap-2">
            <span className="flex h-7 w-7 items-center justify-center rounded-full bg-primary text-white font-bold text-xs shadow-xs">
              1
            </span>
            <h2 className="text-base font-bold text-text">
              المرحلة الأولى: التحقق وتفاصيل الحادث
            </h2>
          </div>
          <p className="text-xs text-muted-foreground mt-1 max-w-2xl leading-relaxed">
            التحقق من سريان وثيقة التأمين، فحص عدم تكرار البلاغ مسبقاً، وتوثيق توقيت وموقع وطبيعة الحادث.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <span className="text-xs font-semibold px-3 py-1 rounded-full bg-surface border border-border text-text shadow-2xs">
            الخطوة 1 من 3
          </span>
        </div>
      </div>

      {/* ── بوابة التحقق من الوثيقة (Gatekeeper) ── */}
      <PolicyVerificationGate
        initialPlate={draft.vehicles[0]?.plateNumber || ""}
        initialDate={draft.incidentDate || ""}
        onVerificationSuccess={handleVerificationSuccess}
        onVerificationReset={handleVerificationReset}
      />

      {/* ── المرحلة 2: تفتح فور التحقق من سريان الوثيقة ── */}
      {isPolicyVerified ? (
        <div className="space-y-6 animate-in fade-in slide-in-from-top-4 duration-500">
          <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-3.5 flex items-center gap-2.5 text-xs text-emerald-950 dark:text-emerald-100 shadow-xs">
            <CheckCircle2 className="h-4 w-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
            <span className="font-semibold">
              تم التحقق من بيانات الوثيقة والأهلية الأولية. تم فتح أقسام تفاصيل الحادث والموقع أدناه، ويخضع قرار التغطية النهائي لتقييم المطالبة.
            </span>
          </div>

          {/* قسم بيانات وتفاصيل الحادث */}
          <div className="rounded-2xl border border-border bg-surface p-5 shadow-sm space-y-4">
            <div className="flex items-center gap-2 border-b border-border pb-3">
              <span className="flex h-7 w-7 items-center justify-center rounded-full bg-primary/10 text-primary font-bold text-sm">
                <FileText className="h-4 w-4" />
              </span>
              <div>
                <h3 className="font-semibold text-text text-base">
                  تفاصيل وبيانات الحادث
                </h3>
                <p className="text-xs text-muted-foreground">
                  نوع الحادث، التوقيت، ووصف مجريات الحادث
                </p>
              </div>
            </div>

            <AccidentBasicInfoFields
              draft={draft}
              onChange={onDraftChange}
            />
          </div>

          {/* قسم موقع الحادث والمحافظة */}
          <div className="rounded-2xl border border-border bg-surface p-5 shadow-sm space-y-4">
            <div className="flex items-center gap-2 border-b border-border pb-3">
              <span className="flex h-7 w-7 items-center justify-center rounded-full bg-primary/10 text-primary font-bold text-sm">
                <MapPin className="h-4 w-4" />
              </span>
              <div>
                <h3 className="font-semibold text-text text-base">
                  الموقع الجغرافي للحادث
                </h3>
                <p className="text-xs text-muted-foreground">
                  تحديد المحافظة والشارع ودبوس موقع الحادث الإلزامي للتوزيع الميداني
                </p>
              </div>
            </div>

            <AccidentLocationFields
              location={draft.location}
              onChange={onLocationChange}
            />
          </div>

          {/* فحص التكرار التلقائي في الخلفية */}
          <DuplicateCheckSection
            draft={draft}
            onDuplicateGateChange={onDuplicateGateChange}
            onOverrideReasonChange={onDuplicateOverrideReasonChange}
          />
        </div>
      ) : (
        <div className="rounded-2xl border border-dashed border-border bg-surface-muted/40 p-8 text-center space-y-2">
          <ShieldCheck className="h-8 w-8 text-muted-foreground/60 mx-auto" />
          <p className="font-medium text-text text-sm">
            يرجى إتمام التحقق من سريان وثيقة التأمين أولاً
          </p>
          <p className="text-xs text-muted-foreground max-w-md mx-auto">
            بمجرد التحقق من بيانات الوثيقة والأهلية الأولية برقم اللوحة أعلاه، ستفتح حقول إدخال تفاصيل الحادث والموقع تلقائياً. قرار التغطية النهائي يخضع لتقييم المطالبة.
          </p>
        </div>
      )}
    </div>
  );
}
