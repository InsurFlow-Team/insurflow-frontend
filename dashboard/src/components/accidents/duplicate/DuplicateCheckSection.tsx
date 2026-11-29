import { ExternalLink, Link2, Search, AlertCircle, ShieldCheck, GitCompareArrows } from "lucide-react";
import { useEffect, useState } from "react";
import Button from "../../ui/Button";
import Textarea from "../../ui/Textarea";
import StatusBadge from "../../ui/StatusBadge";
import AlertCard from "../../ui/AlertCard";
import ContractErrorBanner from "../../ui/ContractErrorBanner";
import ConfirmDialog from "../../ui/ConfirmDialog";
import { useTranslation } from "../../../i18n/context";
import {
  useDuplicateCheck,
  type UseDuplicateCheckProps,
} from "../../../hooks/useDuplicateCheck";
import type { DuplicateClaimCandidate } from "../../../types/accidents";
import type { DuplicateCheckPreviewResult } from "../../../hooks/useDuplicateCheck";

export default function DuplicateCheckSection(props: UseDuplicateCheckProps & { visualVariant?: "default" | "v3"; previewResult?: DuplicateCheckPreviewResult }) {
  const { onCheckResultChange } = props;
  const { locale, dir } = useTranslation();
  const isAr = locale === "ar";
  const L = (en: string, ar: string) => (isAr ? ar : en);
  const [openCandidate, setOpenCandidate] = useState<DuplicateClaimCandidate | null>(null);
  const {
    state,
    candidates,
    contractError,
    verificationUnavailable,
    truncated,
    linkError,
    overrideReason,
    setOverrideReason,
    overrideConfirmed,
    linkingId,
    plates,
    canCheck,
    incompleteReason,
    inputKey,
    hasHighMatch,
    performCheck,
    linkClaim,
    confirmOverride,
  } = useDuplicateCheck(props);

  useEffect(() => {
    onCheckResultChange?.({
      state,
      verificationUnavailable,
      candidateCount: candidates.length,
      inputKey,
    });
  }, [candidates.length, inputKey, onCheckResultChange, state, verificationUnavailable]);

  return (
    <div
      dir={dir}
      className={`${props.visualVariant === "v3" ? "v3-lookup-panel" : "border-border bg-surface shadow-sm"} rounded-2xl border p-5 space-y-5`}
    >
      <div className="flex items-center justify-between border-b border-border pb-3">
        <div className="flex items-center gap-2">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary/10 text-primary">
              <GitCompareArrows className="h-4 w-4" />
          </span>
          <div>
            {props.visualVariant === "v3" && <p className="v3-eyebrow">Evidence review</p>}<h3 className="font-semibold text-text text-base">
              فحص التكرار والازدواجية في الحوادث
            </h3>
            <p className="text-xs text-muted-foreground">
              التحقق التلقائي من عدم وجود بلاغات مطابقة لنفس المركبات والموقع
            </p>
          </div>
        </div>

        <Button
          type="button"
          variant="secondary"
          size="sm"
          disabled={!canCheck || state === "checking"}
          loading={state === "checking"}
          onClick={performCheck}
          className="gap-1.5 text-xs"
        >
          <Search className="h-3.5 w-3.5" />
          <span>إعادة الفحص الآن</span>
        </Button>
      </div>

      {/* Summary grid */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs bg-surface-muted/50 p-3 rounded-xl border border-border">
        <div>
          <span className="text-muted-foreground block text-[11px]">تاريخ الحادث:</span>
          <span className="font-semibold text-text font-mono">
            {props.draft.incidentDate || "—"}
          </span>
        </div>
        <div>
          <span className="text-muted-foreground block text-[11px]">وقت الحادث:</span>
          <span className="font-semibold text-text font-mono">
            {props.draft.incidentTime || "—"}
          </span>
        </div>
        <div>
          <span className="text-muted-foreground block text-[11px]">اللوحات المشمولة:</span>
          <span className="font-semibold text-text font-mono truncate block">
            {plates.length ? plates.join(", ") : "—"}
          </span>
        </div>
        <div>
          <span className="text-muted-foreground block text-[11px]">وصف الموقع:</span>
          <span className="font-semibold text-text truncate block">
            {props.draft.location.description || "—"}
          </span>
        </div>
      </div>

      {/* Error banner via Central Layer */}
      {contractError && (
        <ContractErrorBanner
          error={contractError}
          onRetry={performCheck}
          className="my-2"
        />
      )}

      {verificationUnavailable && (
        <AlertCard
          variant="warning"
          title={L("Incident duplicate check is currently unavailable", "فحص تكرار الحوادث غير متاح حاليًا")}
        >
          {incompleteReason === "plateLimit"
            ? L("This incident has more than 10 participating plates. No incomplete request was sent.", "يتضمن الحادث أكثر من 10 لوحات مشاركة. لم يُرسل فحص ناقص.")
            : incompleteReason === "location"
              ? L("Location coordinates must be complete and valid before they can be checked.", "يجب أن تكون إحداثيات الموقع مكتملة وصالحة قبل فحصها.")
              : incompleteReason === "time"
                ? L("The actual incident time is required before duplicate checking.", "وقت الحادث الفعلي مطلوب قبل فحص التكرار.")
                : L("The server verification did not complete. This does not block this incident.", "لم يكتمل التحقق من الخادم. لا يمنع ذلك متابعة هذا الحادث.")}
        </AlertCard>
      )}

      {linkError && (
        <AlertCard variant="danger" title={L("Could not link this report", "تعذر ربط هذا البلاغ")}>
          {L("The current draft has been kept. ", "تم الاحتفاظ بالمسودة الحالية. ")}{linkError}
        </AlertCard>
      )}

      {/* Candidates List */}
      {state === "done" && candidates.length > 0 && (
        <div className="space-y-3 pt-2">
          <AlertCard
            variant={hasHighMatch ? "danger" : "warning"}
            title={L("Potential similar incidents", "حوادث مشابهة محتملة")}
          >
            {verificationUnavailable
              ? L("Possible similarity found locally. Server verification is still required.", "تم العثور على تشابه محتمل محلياً، وما زال تحقق الخادم مطلوباً.")
              : "يوجد تطابق في لوحة المركبة أو التاريخ مع بلاغات مسجلة مسبقاً في النظام."}
          </AlertCard>
          {truncated && <AlertCard variant="warning" title={L("Results are truncated", "النتائج غير مكتملة")}>{L("Additional similar incidents exist; refine or repeat the review before relying on this list.", "توجد حوادث مشابهة إضافية؛ هذه القائمة غير مكتملة.")}</AlertCard>}

          <div className="space-y-2">
            {candidates.map((cand) => (
              <CandidateCard
                key={cand.claimId}
                candidate={cand}
                isLinking={linkingId === cand.claimId}
                onLink={() => linkClaim(cand)}
                onOpen={() => setOpenCandidate(cand)}
                unverified={verificationUnavailable}
                incidentDate={props.draft.incidentDate}
                incidentTime={props.draft.incidentTime}
                currentPlate={plates.join(", ")}
                currentLocation={props.draft.location.description}
                visualVariant={props.visualVariant}
              />
            ))}
          </div>

           {/* Legacy claim checks may require a documented override. Incident matches are advisory. */}
           {props.visualVariant !== "v3" && hasHighMatch && !overrideConfirmed && (
            <div className="rounded-xl border border-red-500/30 bg-red-500/10 p-4 space-y-3">
              <div className="flex items-start gap-2">
                <AlertCircle className="h-5 w-5 text-red-600 shrink-0 mt-0.5" />
                <div className="space-y-1">
                  <h4 className="font-semibold text-sm text-red-950 dark:text-red-100">
                    يلزم حسم التكرار للمتابعة كحادث مستقل
                  </h4>
                  <p className="text-xs text-muted-foreground">
                    نظراً لوجود تطابق قوي، يجب تدوين مبرر صريح للمتابعة لتجنب الازدواجية في التعويضات.
                  </p>
                </div>
              </div>

              <Textarea
                rows={2}
                value={overrideReason}
                onChange={(e) => setOverrideReason(e.target.value)}
                placeholder="اذكر سبب اعتبار هذا الحادث منفصلاً (مثال: حادث مختلف في نفس اليوم، أو أضرار جديدة في طرف آخر)..."
              />

              <Button
                type="button"
                variant="primary"
                size="sm"
                disabled={!overrideReason.trim()}
                onClick={confirmOverride}
              >
                تأكيد المبرر والمتابعة كحادث جديد
              </Button>
            </div>
          )}

           {props.visualVariant !== "v3" && overrideConfirmed && (
            <div className="flex items-center gap-2 rounded-lg bg-emerald-500/10 p-3 text-xs text-emerald-800 dark:text-emerald-200 border border-emerald-500/30">
              <ShieldCheck className="h-4 w-4 shrink-0" />
              <span>تم اعتماد مبرر الفصل: {overrideReason}</span>
            </div>
          )}
        </div>
      )}

      {/* Done with zero matches */}
      {state === "done" && candidates.length === 0 && !verificationUnavailable && (
        <div className="flex items-center gap-2 rounded-xl bg-emerald-500/10 p-3.5 text-xs text-emerald-800 dark:text-emerald-200 border border-emerald-500/30">
          <ShieldCheck className="h-5 w-5 text-emerald-600 dark:text-emerald-400 shrink-0" />
          <div>
            <span className="font-bold block">لم يتم العثور على حوادث مشابهة</span>
            <span>لم يتم العثور على حوادث مشابهة ضمن نافذة التحقق.</span>
          </div>
        </div>
      )}

      <ConfirmDialog
        isOpen={openCandidate !== null}
        title={L("Open existing claim?", "فتح المطالبة الحالية؟")}
        message={L(
          "Your current intake draft is not saved. Opening the existing claim will leave this draft behind.",
          "مسودة البلاغ الحالية غير محفوظة. فتح المطالبة الحالية سيترك هذه المسودة دون حفظ.",
        )}
        confirmLabel={L("Open existing claim", "فتح المطالبة الحالية")}
        cancelLabel={L("Stay in intake", "البقاء في التسجيل")}
        confirmVariant="primary"
        onCancel={() => setOpenCandidate(null)}
        onConfirm={() => {
          if (openCandidate) window.location.href = `/claims/${openCandidate.claimId}`;
        }}
      />
    </div>
  );
}

function CandidateCard({
  candidate,
  isLinking,
  onLink,
  onOpen,
  unverified,
  incidentDate,
  incidentTime,
  currentPlate,
  currentLocation,
  visualVariant,
}: {
  candidate: DuplicateClaimCandidate;
  isLinking: boolean;
  onLink: () => void;
  onOpen: () => void;
  unverified: boolean;
  incidentDate: string;
  incidentTime: string;
  currentPlate: string;
  currentLocation: string;
  visualVariant?: "default" | "v3";
}) {
  const { locale } = useTranslation();
  const isAr = locale === "ar";
  const matchLabels = {
    HIGH: "تطابق عالي جداً",
    MEDIUM: "تطابق متوسط",
    LOW: "تطابق ضعيف",
  };
  const evidence = [
    candidate.signals.plate
      ? { state: "match", en: "Plate matches", ar: "اللوحة متطابقة" }
      : { state: "unknown", en: "Plate evidence unavailable", ar: "دليل اللوحة غير متاح" },
    candidate.signals.date
      ? { state: "match", en: "Date matches", ar: "التاريخ متطابق" }
      : candidate.source !== "LOCAL_FALLBACK" && candidate.incidentDate && incidentDate && candidate.incidentDate !== incidentDate
        ? { state: "conflict", en: "Reported date differs", ar: "تاريخ البلاغ مختلف" }
        : { state: "unknown", en: "Date evidence unavailable", ar: "دليل التاريخ غير متاح" },
    candidate.signals.time
      ? { state: "match", en: "Time matches", ar: "الوقت متطابق" }
      : candidate.source !== "LOCAL_FALLBACK" && candidate.incidentTime && incidentTime && candidate.incidentTime !== incidentTime
        ? { state: "conflict", en: "Reported time differs", ar: "وقت البلاغ مختلف" }
        : { state: "unknown", en: "Time evidence unavailable", ar: "دليل الوقت غير متاح" },
    candidate.signals.location
      ? { state: "match", en: "Location matches", ar: "الموقع متطابق" }
      : { state: "unknown", en: "Location evidence unavailable", ar: "دليل الموقع غير متاح" },
  ];

  if (visualVariant === "v3") return (
    <article className="v3-compare">
      <section className="v3-compare-column"><div className="v3-compare-label"><span>{isAr ? "الحادث الحالي" : "Current accident"}</span><span>{isAr ? "مسودة" : "Draft"}</span></div><dl className="v3-fact-grid p-3"><div className="v3-fact"><dt>{isAr ? "التاريخ والوقت" : "Date and time"}</dt><dd>{incidentDate || "—"} · {incidentTime || "—"}</dd></div><div className="v3-fact"><dt>{isAr ? "اللوحة" : "Plate"}</dt><dd>{currentPlate || "—"}</dd></div><div className="v3-fact col-span-full"><dt>{isAr ? "الموقع" : "Location"}</dt><dd>{currentLocation || "—"}</dd></div></dl></section>
      <section className="v3-compare-column"><div className="v3-compare-label"><span>{isAr ? "حادث سابق محتمل" : "Potential previous incident"}</span><span>{candidate.timeBasis === "DATE_ONLY" ? (isAr ? "تاريخ فقط" : "Date only") : (isAr ? "وقت دقيق" : "Exact time")}</span></div><div className="p-3"><strong className="font-mono text-sm text-text" dir="ltr">{candidate.claimNumber}</strong><dl className="v3-fact-grid mt-3"><div className="v3-fact"><dt>{isAr ? "التاريخ والوقت" : "Date and time"}</dt><dd>{candidate.incidentDate}{candidate.timeBasis === "EXACT" && candidate.incidentTime ? ` · ${candidate.incidentTime}` : ` · ${isAr ? "الوقت غير متاح" : "Time unavailable"}`}</dd></div><div className="v3-fact"><dt>{isAr ? "المحافظة" : "Governorate"}</dt><dd>{candidate.governorate || "—"}</dd></div><div className="v3-fact"><dt>{isAr ? "المطالبات" : "Claims"}</dt><dd>{candidate.claimsCount ?? "—"}</dd></div>{candidate.distanceKm !== null && candidate.distanceKm !== undefined && <div className="v3-fact"><dt>{isAr ? "المسافة" : "Distance"}</dt><dd>{candidate.distanceKm} {isAr ? "كم" : "km"}</dd></div>}<div className="v3-fact col-span-full"><dt>{isAr ? "اللوحات المتطابقة" : "Matched plates"}</dt><dd className="flex flex-wrap gap-2">{(candidate.matchedPlates ?? []).map((plate) => <span key={`${plate.plateNumber}-${plate.vehicleRole}`}><bdi dir="ltr" className="font-mono">{plate.plateNumber}</bdi> · {plate.vehicleRole}</span>)}</dd></div></dl></div></section>
    </article>
  );

  return (
    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-xl border border-border bg-surface p-3.5">
      <div className="space-y-1">
        <div className="flex items-center gap-2">
          <span className="font-mono font-bold text-sm text-text">
            {candidate.claimNumber}
          </span>
          <StatusBadge status={candidate.status} />
          <span className="text-[11px] px-2 py-0.5 rounded font-medium bg-purple-500/10 text-purple-700 dark:text-purple-300">
            {unverified
              ? isAr
                ? "تشابه محتمل غير مؤكد"
                : "Potential similarity (unverified)"
              : matchLabels[candidate.matchStrength]}
          </span>
        </div>
        <div className="text-xs text-muted-foreground flex flex-wrap items-center gap-3">
          <span>التاريخ: {candidate.incidentDate}</span>
          <span>اللوحات: {candidate.plateNumbers.join(", ")}</span>
          {candidate.locationAddress && <span>الموقع: {candidate.locationAddress}</span>}
        </div>
        <div className="flex flex-wrap gap-1.5 pt-1" aria-label={isAr ? "أدلة المقارنة" : "Comparison evidence"}>
          {evidence.map((item) => (
            <span key={item.en} className={`rounded-full border px-2 py-0.5 text-[10px] font-medium ${
              item.state === "match"
                ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-700"
                : item.state === "conflict"
                  ? "border-amber-500/30 bg-amber-500/10 text-amber-800"
                  : "border-border bg-surface-muted text-muted-foreground"
            }`}>
              {isAr ? item.ar : item.en}
            </span>
          ))}
        </div>
      </div>

      <div className="flex items-center gap-2 shrink-0">
        <Button
          type="button"
          variant="ghost"
          size="sm"
          className="gap-1 text-xs"
          onClick={onOpen}
        >
          <ExternalLink className="h-3.5 w-3.5" />
          <span>فتح البلاغ</span>
        </Button>

        <Button
          type="button"
          variant="secondary"
          size="sm"
          loading={isLinking}
          onClick={onLink}
          className="gap-1 text-xs"
        >
          <Link2 className="h-3.5 w-3.5" />
          <span>ربط بهذا الحادث</span>
        </Button>
      </div>
    </div>
  );
}
