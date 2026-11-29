import { Info, AlertCircle, CheckCircle2 } from "lucide-react";
import { useTranslation } from "../../i18n/context";
import FormField from "../ui/FormField";
import Input from "../ui/Input";
import Select from "../ui/Select";
import Textarea from "../ui/Textarea";
import { evaluateIncidentDateCompliance } from "../../hooks/usePolicyVerificationGate";
import type {
  AccidentIntakeDraft,
  AccidentIntakeDraftUpdates,
} from "../../types/accidents";

interface AccidentBasicInfoFieldsProps {
  draft: Pick<
    AccidentIntakeDraft,
    | "source"
    | "incidentType"
    | "incidentDate"
    | "incidentTime"
    | "description"
    | "estimatedSpeedKph"
  >;
  onChange: (updates: AccidentIntakeDraftUpdates) => void;
}

export const MIN_INCIDENT_DESC_LENGTH = 15;

export default function AccidentBasicInfoFields({
  draft,
  onChange,
}: AccidentBasicInfoFieldsProps) {
  const { t } = useTranslation();

  const sourceOptions = [
    { value: "DRIVER_APP", label: t("intake.sources.driverApp") },
    { value: "CALL_CENTER", label: t("intake.sources.callCenter") },
  ];

  const incidentTypeOptions = [
    { value: "COLLISION", label: t("intake.incidentTypes.collision") },
    { value: "REAR_END_COLLISION", label: t("intake.incidentTypes.rearEnd") },
    { value: "SIDE_IMPACT", label: t("intake.incidentTypes.sideImpact") },
    { value: "PARKING_DAMAGE", label: t("intake.incidentTypes.parkingDamage") },
    { value: "OTHER", label: t("intake.incidentTypes.other") },
  ];

  const descTrimmed = (draft.description || "").trim();
  const charCount = descTrimmed.length;
  const isDescComplete = charCount >= MIN_INCIDENT_DESC_LENGTH;
  const isDescTooShort = charCount > 0 && !isDescComplete;

  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
      <FormField
        label={t("intake.fields.source")}
        htmlFor="intake-source"
      >
        <Select
          id="intake-source"
          value={draft.source}
          onChange={(e) =>
            onChange({
              source: e.target.value as AccidentIntakeDraft["source"],
            })
          }
          placeholder="—"
          options={sourceOptions}
        />
      </FormField>

      <FormField
        label={t("intake.fields.incidentType")}
        htmlFor="intake-type"
      >
        <Select
          id="intake-type"
          value={draft.incidentType}
          onChange={(e) =>
            onChange({
              incidentType:
                e.target.value as AccidentIntakeDraft["incidentType"],
            })
          }
          placeholder="—"
          options={incidentTypeOptions}
        />
      </FormField>

      <div className="space-y-1">
        <FormField
          label={t("intake.fields.incidentDate")}
          htmlFor="intake-date"
        >
          <Input
            id="intake-date"
            type="date"
            value={draft.incidentDate}
            max={new Date().toISOString().slice(0, 10)}
            onChange={(e) => onChange({ incidentDate: e.target.value })}
          />
        </FormField>
        {evaluateIncidentDateCompliance(draft.incidentDate).status === "DELAYED_PAST_GRACE" && (
          <div className="rounded-lg bg-amber-500/10 border border-amber-500/25 p-2 text-[11px] text-amber-700 dark:text-amber-300 flex items-start gap-1.5 leading-snug">
            <AlertCircle className="h-3.5 w-3.5 shrink-0 mt-0.5 text-amber-600" />
            <span>
              تنبيه تدقيق ومكافحة احتيال: الحادث مسجل بتاريخ قديم (&gt; 48 ساعة) - يتطلب إرفاق رقم محضر الشرطة (الكروكا) وإثبات سبب التأخير (تنويم مشفى / عطلة) للتدقيق الرقابي.
            </span>
          </div>
        )}
      </div>

      <FormField
        label={t("intake.fields.incidentTime")}
        htmlFor="intake-time"
      >
        <Input
          id="intake-time"
          type="time"
          value={draft.incidentTime}
          onChange={(e) => onChange({ incidentTime: e.target.value })}
        />
      </FormField>

      <FormField
        label={`${t("intake.fields.estimatedSpeedKph")} (اختياري)`}
        htmlFor="intake-speed"
      >
        <Input
          id="intake-speed"
          type="number"
          min="0"
          step="1"
          placeholder="مثال: 50"
          value={draft.estimatedSpeedKph}
          onChange={(e) => onChange({ estimatedSpeedKph: e.target.value })}
        />
      </FormField>

      {/* Description Field with Character Counter & Strict Validation Warning */}
      <div className="sm:col-span-2 space-y-1.5">
        <div className="flex items-center justify-between">
          <label
            htmlFor="intake-description"
            className="block text-sm font-semibold text-text"
          >
            وصف تفصيلي لوقائع الحادث{" "}
            <span className="text-destructive font-bold" title="حقل إلزامي">
              *
            </span>
          </label>

          <span
            className={`text-[11px] font-mono font-medium px-2 py-0.5 rounded-full transition-colors ${
              charCount === 0
                ? "bg-surface-muted text-muted-foreground"
                : isDescTooShort
                ? "bg-amber-500/15 text-amber-700 dark:text-amber-300"
                : "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300"
            }`}
          >
            {charCount >= MIN_INCIDENT_DESC_LENGTH ? "مستوفٍ للحد الأدنى ✓" : `${charCount} / ${MIN_INCIDENT_DESC_LENGTH} حرفاً`}
          </span>
        </div>

        <Textarea
          id="intake-description"
          rows={3}
          value={draft.description}
          onChange={(e) => onChange({ description: e.target.value })}
          placeholder="اكتب وصفاً دقيقاً لكيفية وقوع الحادث والأضرار الظاهرة وموقع التصادم (مثال: اصطدام في الجهة الأمامية اليمنى أثناء الدوران في التقاطع...)"
          className={`transition-colors ${
            isDescTooShort
              ? "border-amber-500/80 focus-visible:ring-amber-500/30"
              : isDescComplete
              ? "border-emerald-500/60 focus-visible:ring-emerald-500/30"
              : ""
          }`}
        />

        {charCount === 0 ? (
          <p className="text-xs text-muted-foreground flex items-center gap-1.5">
            <Info className="h-3.5 w-3.5 text-primary shrink-0" />
            <span>
              الوصف إلزامي لفتح المطالبة (15 حرفاً على الأقل).
            </span>
          </p>
        ) : isDescTooShort ? (
          <p className="text-xs text-amber-600 dark:text-amber-400 font-medium flex items-center gap-1.5">
            <AlertCircle className="h-3.5 w-3.5 shrink-0" />
            <span>
              متبقي {MIN_INCIDENT_DESC_LENGTH - charCount} أحرف للمتابعة إلى الخطوة التالية.
            </span>
          </p>
        ) : (
          <p className="text-xs text-emerald-600 dark:text-emerald-400 font-medium flex items-center gap-1.5">
            <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
            <span>تم استيفاء وصف الحادث بنجاح ({charCount} حرفاً) ✓</span>
          </p>
        )}
      </div>
    </div>
  );
}
