import { useRef, useState } from "react";
import {
  Car,
  ShieldCheck,
  Calendar,
  User,
  Upload,
  Trash2,
  ChevronDown,
  ChevronUp,
} from "lucide-react";
import { useTranslation } from "../../i18n/context";
import FormField from "../ui/FormField";
import Select from "../ui/Select";
import Button from "../ui/Button";
import type {
  AccidentEvidenceDraft,
  AccidentEvidenceType,
  AccidentIntakeDraft,
} from "../../types/accidents";
import SurveyorDispatchCard from "./dispatch/SurveyorDispatchCard";

interface AccidentStep3Props {
  draft: AccidentIntakeDraft;
  onAddEvidence: (file: File, type: AccidentEvidenceType) => void;
  onRemoveEvidence: (clientId: string) => void;
  selectedSurveyorId: string | null;
  onSelectSurveyor: (id: string | null) => void;
}

const EVIDENCE_TYPES: AccidentEvidenceType[] = [
  "ACCIDENT_PHOTO",
  "DRIVER_LICENSE",
  "NATIONAL_ID",
  "VEHICLE_DOCUMENT",
  "POLICY_DOCUMENT",
  "OTHER",
];

export default function AccidentStep3({
  draft,
  onAddEvidence,
  onRemoveEvidence,
  selectedSurveyorId,
  onSelectSurveyor,
}: AccidentStep3Props) {
  const { locale } = useTranslation();
  const isAr = locale === "ar";
  const L = (en: string, ar: string) => (isAr ? ar : en);
  const [evidenceType, setEvidenceType] =
    useState<AccidentEvidenceType>("ACCIDENT_PHOTO");
  const [showDocs, setShowDocs] = useState(draft.evidence.length > 0);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const files = event.target.files;
    if (!files) return;
    Array.from(files).forEach((file) => onAddEvidence(file, evidenceType));
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  const insuredVehicle = draft.vehicles[0];
  const policyholder =
    draft.parties.find((p) => p.role === "OWNER" || p.role === "DRIVER") ||
    draft.parties[0];

  return (
    <div className="space-y-6" dir="rtl">
      {/* ── ترويسة المرحلة الثالثة — المعاينة الميدانية والاعتماد ── */}
      <div className="rounded-2xl border border-emerald-500/25 bg-emerald-500/5 p-4.5 flex flex-wrap items-center justify-between gap-3 shadow-2xs">
        <div>
          <div className="flex items-center gap-2">
            <span className="flex h-7 w-7 items-center justify-center rounded-full bg-emerald-600 text-white font-bold text-xs shadow-xs">
              3
            </span>
            <h2 className="text-base font-bold text-text">
              المرحلة الثالثة: المعاينة الميدانية والاعتماد
            </h2>
          </div>
          <p className="text-xs text-muted-foreground mt-1 max-w-2xl leading-relaxed">
            مراجعة الملخص التنفيذي للبلاغ، تعيين المعاين الميداني المتاح للمهمة، وإرفاق الأدلة أو الصور الأولية، ثم اعتماد وتسجيل البلاغ والمطالبة.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <span className="text-xs font-semibold px-3 py-1 rounded-full bg-surface border border-border text-emerald-700 dark:text-emerald-300 shadow-2xs">
            الخطوة 3 من 3
          </span>
        </div>
      </div>

      {/* ── البطاقة 1: الملخص التنفيذي للبلاغ ── */}
      <div className="rounded-2xl border border-border bg-surface p-5 shadow-sm space-y-4">
        <div className="flex items-center justify-between border-b border-border pb-3">
          <div className="flex items-center gap-2">
            <span className="flex h-7 w-7 items-center justify-center rounded-full bg-emerald-500/10 text-emerald-600 font-bold text-sm">
              <ShieldCheck className="h-4 w-4" />
            </span>
            <div>
              <h3 className="font-semibold text-text text-base">
                ملخص بيانات البلاغ والوثيقة
              </h3>
              <p className="text-xs text-muted-foreground">
                مراجعة نهائية لبيانات الحادث والمركبة قبل الاعتماد وإصدار رقم المطالبة
              </p>
            </div>
          </div>

          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border border-emerald-500/20">
            <span className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />
            <span>جاهز للاعتماد</span>
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {/* كارت المركبة المؤمنة */}
          <div className="rounded-xl border border-primary/20 bg-primary/5 p-3.5 space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-text-muted flex items-center gap-1.5">
                <Car className="h-3.5 w-3.5 text-primary" />
                <span>مركبة المؤمن له</span>
              </span>
              <span className="font-mono font-bold text-xs bg-surface px-2 py-0.5 rounded border border-border">
                {insuredVehicle?.plateNumber || draft.verifiedPolicy?.vehicle.plateNumber || "—"}
              </span>
            </div>
            <p className="text-sm font-bold text-text truncate">
              {insuredVehicle?.make || insuredVehicle?.model
                ? `${insuredVehicle.make || ""} ${insuredVehicle.model || ""}`.trim()
                : draft.verifiedPolicy?.vehicle.model || "مركبة صَوْن"}
            </p>
            <p className="text-[11px] text-muted-foreground">
              سنة الصنع: {insuredVehicle?.year || draft.verifiedPolicy?.vehicle.year || "2023"}
            </p>
          </div>

          {/* كارت المؤمن له / السائق */}
          <div className="rounded-xl border border-border bg-surface-muted/30 p-3.5 space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-text-muted flex items-center gap-1.5">
                <User className="h-3.5 w-3.5 text-primary" />
                <span>المؤمن له / المبلّغ</span>
              </span>
              <span className="text-[11px] text-muted-foreground">
                {policyholder?.role === "DRIVER" ? "السائق" : "حامل الوثيقة"}
              </span>
            </div>
            <p className="text-sm font-bold text-text truncate">
              {policyholder?.fullName || draft.verifiedPolicy?.customer.fullName || "المؤمن له"}
            </p>
            <p className="text-[11px] text-muted-foreground font-mono">
              {policyholder?.phone || draft.verifiedPolicy?.customer.phone || "—"}
            </p>
          </div>

          {/* كارت موقع وزمان الحادث */}
          <div className="rounded-xl border border-border bg-surface-muted/30 p-3.5 space-y-2 sm:col-span-2 lg:col-span-1">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-text-muted flex items-center gap-1.5">
                <Calendar className="h-3.5 w-3.5 text-primary" />
                <span>التوقيت والموقع</span>
              </span>
              <span className="text-[11px] text-muted-foreground font-mono">
                {draft.incidentTime || "12:00"}
              </span>
            </div>
            <p className="text-sm font-bold text-text truncate">
              {draft.location.description || "رام الله والبيرة"}
            </p>
            <p className="text-[11px] text-muted-foreground">
              {draft.incidentDate || new Date().toISOString().slice(0, 10)}
            </p>
          </div>
        </div>

        {/* وصف الحادث السريع */}
        {draft.description && (
          <div className="rounded-xl bg-surface-muted/40 p-3 border border-border/60 text-xs">
            <span className="font-semibold text-text block mb-1">وصف الحادث:</span>
            <p className="text-muted-foreground leading-relaxed">{draft.description}</p>
          </div>
        )}
      </div>

      {/* ── البطاقة 2: التوجيه الميداني واختيار المعاين ── */}
      <SurveyorDispatchCard
        selectedSurveyorId={selectedSurveyorId}
        onSelectSurveyor={onSelectSurveyor}
      />

      {/* ── البطاقة 3: المرفقات والمستندات (اختياري وقابل للطي) ── */}
      <div className="rounded-2xl border border-border bg-surface p-5 shadow-sm space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="flex h-7 w-7 items-center justify-center rounded-full bg-primary/10 text-primary font-bold text-sm">
              <Upload className="h-4 w-4" />
            </span>
            <div>
              <h3 className="font-semibold text-text text-sm">
                المستندات والصور الداعمة (اختياري)
              </h3>
              <p className="text-xs text-muted-foreground">
                يمكن إرفاق صور الحادث إن وجدت، أو تركها للمعاين الميداني لرفعها أثناء المعاينة
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setShowDocs(!showDocs)}
            className="inline-flex items-center gap-1 text-xs font-semibold text-primary hover:underline cursor-pointer"
          >
            <span>
              {showDocs
                ? L("Hide uploads", "طي القسم")
                : `${L("Open", "إرفاق ملفات")} (${draft.evidence.length})`}
            </span>
            {showDocs ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
          </button>
        </div>

        {showDocs && (
          <div className="space-y-4 pt-3 border-t border-border animate-in fade-in duration-300">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <FormField
                label={L("Document type", "نوع المستند")}
                htmlFor="evidence-type"
              >
                <Select
                  id="evidence-type"
                  value={evidenceType}
                  onChange={(e) =>
                    setEvidenceType(e.target.value as AccidentEvidenceType)
                  }
                  options={EVIDENCE_TYPES.map((type) => ({
                    value: type,
                    label: type,
                  }))}
                />
              </FormField>

              <FormField label={L("Files", "الملفات")} htmlFor="evidence-files">
                <input
                  id="evidence-files"
                  ref={fileInputRef}
                  type="file"
                  multiple
                  onChange={handleFileChange}
                  className="block w-full text-xs text-text-muted file:me-3 file:rounded-lg file:border file:border-border file:bg-surface file:px-3 file:py-1.5 file:text-xs file:font-medium file:text-text cursor-pointer"
                />
              </FormField>
            </div>

            {draft.evidence.length > 0 && (
              <ul className="space-y-2">
                {draft.evidence.map((item: AccidentEvidenceDraft) => (
                  <li
                    key={item.clientId}
                    className="flex items-center justify-between gap-3 rounded-lg border border-border bg-surface p-2.5 text-xs"
                  >
                    <span className="truncate text-text font-mono">
                      {item.file.name} ({item.type})
                    </span>
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={() => onRemoveEvidence(item.clientId)}
                      className="text-red-500 hover:text-red-600 hover:bg-red-500/10 text-xs gap-1"
                    >
                      <Trash2 size={13} />
                      <span>{L("Remove", "حذف")}</span>
                    </Button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
