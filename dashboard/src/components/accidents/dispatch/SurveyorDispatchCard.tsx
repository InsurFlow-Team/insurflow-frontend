import { Car, X, RefreshCw, CheckCircle2, UserCheck } from "lucide-react";
import { useTranslation } from "../../../i18n/context";
import { useFieldAdjusters } from "../../../hooks/useFieldAdjusters";
import type { FieldAdjuster } from "../../../types";
import InlineError from "../../ui/InlineError";
import Button from "../../ui/Button";

interface SurveyorDispatchCardProps {
  selectedSurveyorId: string | null;
  onSelectSurveyor: (surveyorId: string | null) => void;
  adjusters?: FieldAdjuster[];
  loading?: boolean;
}

export default function SurveyorDispatchCard({
  selectedSurveyorId,
  onSelectSurveyor,
  adjusters: preloadedAdjusters,
  loading: preloadedLoading,
}: SurveyorDispatchCardProps) {
  const { t, locale } = useTranslation();
  const isAr = locale === "ar";
  const L = (en: string, ar: string) => (isAr ? ar : en);

  const hasPreloaded = preloadedAdjusters !== undefined;
  const {
    adjusters: fetchedAdjusters,
    loading: fetchedLoading,
    error,
    reload,
  } = useFieldAdjusters(undefined, !hasPreloaded);

  const allAdjusters = hasPreloaded ? preloadedAdjusters : fetchedAdjusters;
  const isLoading = hasPreloaded ? (preloadedLoading ?? false) : fetchedLoading;

  const activeAdjusters = allAdjusters
    .filter((a) => a.status === "ACTIVE")
    .sort((a, b) => {
      // Prioritize AVAILABLE over BUSY/OFFLINE
      if (a.availability === "AVAILABLE" && b.availability !== "AVAILABLE") return -1;
      if (a.availability !== "AVAILABLE" && b.availability === "AVAILABLE") return 1;
      // Then prioritize lowest workload
      return a.activeTasksCount - b.activeTasksCount;
    });

  const availableCount = activeAdjusters.filter(
    (surveyor) => surveyor.availability === "AVAILABLE",
  ).length;

  const currentSelected = activeAdjusters.find(
    (surveyor) => surveyor.id === selectedSurveyorId,
  );

  const recommended =
    activeAdjusters.find((s) => s.availability === "AVAILABLE") || activeAdjusters[0];

  return (
    <div className="rounded-2xl border border-border bg-surface p-5 shadow-xs space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border/60 pb-3">
        <div className="flex items-center gap-3">
          <Car className="text-primary h-5 w-5" />
          <h3 className="text-base font-bold text-text">
            {L("Assign Field Surveyor", "تعيين معاين ميداني")}
          </h3>
        </div>
        <div className="flex items-center gap-2">
          {isLoading ? (
            <span className="inline-flex items-center gap-1.5 text-xs text-text-muted">
              <RefreshCw className="h-3.5 w-3.5 animate-spin" />
              <span>{L("Loading adjusters...", "جارٍ تحميل المعاينين...")}</span>
            </span>
          ) : (
            <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/10 border border-emerald-500/20 px-3 py-1 text-xs font-semibold text-emerald-700 dark:text-emerald-300">
              <span className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />
              <span>
                {availableCount}{" "}
                {L("available surveyors", "معاين متاح حالياً")}
              </span>
            </span>
          )}
        </div>
      </div>

      {error && !hasPreloaded && (
        <div className="space-y-2">
          <InlineError message={error} />
          <Button type="button" variant="secondary" size="sm" onClick={() => void reload()}>
            <RefreshCw size={14} className="me-1.5" />
            {t("common.retry")}
          </Button>
        </div>
      )}

      {isLoading ? (
        <div className="rounded-xl border border-border bg-surface-muted/30 p-6 text-center text-sm text-text-muted flex items-center justify-center gap-2">
          <RefreshCw className="h-4 w-4 animate-spin text-primary" />
          <span>{L("Fetching active field surveyors...", "جارٍ جلب قائمة المعاينين الميدانيين النشطين...")}</span>
        </div>
      ) : activeAdjusters.length === 0 ? (
        <div className="rounded-xl border border-dashed border-border bg-surface-muted/30 p-4 text-xs text-text-muted space-y-1">
          <span className="font-bold text-text block">
            {L("No active surveyors available", "لا يوجد معاينون نشطون حالياً")}
          </span>
          <p>
            {L(
              "You can proceed to register the incident now and assign a surveyor later from the claims list.",
              "يمكنك المتابعة واعتماد تسجيل البلاغ الآن، ثم إسناد المعاين لاحقاً من قائمة المطالبات.",
            )}
          </p>
        </div>
      ) : currentSelected ? (
        <div className="rounded-xl border border-primary bg-primary/5 p-4 space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <UserCheck className="h-5 w-5 text-primary" />
              <div>
                <span className="font-bold text-sm text-text block">
                  {currentSelected.name}
                </span>
                <span className="text-xs text-text-muted font-mono">
                  {L("Code", "كود")}: {currentSelected.employeeCode}
                </span>
              </div>
            </div>

            <button
              type="button"
              onClick={() => onSelectSurveyor(null)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-danger/20 bg-danger/5 px-3 py-1.5 text-xs font-medium text-danger transition-colors hover:bg-danger/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-danger/40 cursor-pointer"
            >
              <X size={15} strokeWidth={2} />
              <span>{L("Unassign (Assign later)", "إلغاء التعيين (إسناد لاحقاً)")}</span>
            </button>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 text-xs py-2 border-y border-border/50 text-text-muted">
            <div>
              {L("Status", "الحالة")}:{" "}
              <span className="font-semibold text-text">
                {currentSelected.availability === "AVAILABLE"
                  ? L("Available", "متاح")
                  : L("Busy / Unavailable", "مشغول / غير متاح")}
              </span>
            </div>
            <div>
              {L("Active tasks", "المهام الحالية")}:{" "}
              <span className="font-semibold text-text">
                {currentSelected.activeTasksCount}
              </span>
            </div>
            {currentSelected.distanceKm !== undefined && currentSelected.distanceKm !== null && (
              <div>
                {L("Distance", "المسافة")}:{" "}
                <span className="font-semibold text-text">
                  {currentSelected.distanceKm} {L("km", "كم")}
                </span>
              </div>
            )}
          </div>
        </div>
      ) : (
        <div className="rounded-xl border border-dashed border-border bg-surface-muted/30 p-4 flex flex-wrap items-center justify-between gap-3 text-xs">
          <div>
            <span className="font-bold text-text block">
              {L("No surveyor assigned yet (optional)", "لم يتم تعيين معاين بعد (اختياري)")}
            </span>
            {recommended && (
              <span className="text-text-muted">
                {L("Recommended surveyor", "المعاين المقترح")}: {recommended.name} (
                {recommended.availability === "AVAILABLE" ? L("Available", "متاح") : L("Busy", "مشغول")} ·{" "}
                {recommended.activeTasksCount} {L("active tasks", "مهام نشطة")})
              </span>
            )}
          </div>
          {recommended && (
            <button
              type="button"
              onClick={() => onSelectSurveyor(recommended.id)}
              className="rounded-lg bg-primary text-white px-3 py-1.5 text-xs font-semibold hover:bg-primary-dark cursor-pointer inline-flex items-center gap-1"
            >
              <CheckCircle2 size={14} />
              <span>{L("Assign recommended", "تعيين المعاين المقترح")}</span>
            </button>
          )}
        </div>
      )}

      {activeAdjusters.length > 0 && (
        <div className="space-y-1.5 pt-2 border-t border-border/60">
          <label
            htmlFor="surveyor-select"
            className="block text-xs font-medium text-text-muted"
          >
            {L(
              `Or select another surveyor from the list (${activeAdjusters.length} active):`,
              `أو اختر معاين آخر من القائمة المتاحة (${activeAdjusters.length} معاين نشط):`,
            )}
          </label>
          <select
            id="surveyor-select"
            value={selectedSurveyorId || ""}
            onChange={(e) => onSelectSurveyor(e.target.value || null)}
            className="w-full rounded-lg border border-border bg-surface px-3 py-2 text-sm text-text focus:outline-none focus:border-primary cursor-pointer"
          >
            <option value="">
              {L("— Assign later (no immediate dispatch) —", "— بدون إسناد فوري (تعيين لاحقاً) —")}
            </option>
            {activeAdjusters.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name} ({s.employeeCode}) —{" "}
                {s.availability === "AVAILABLE" ? L("Available", "متاح") : L("Busy", "مشغول")}{" "}
                · {s.activeTasksCount} {L("tasks", "مهام")}
                {s.distanceKm ? ` · ${s.distanceKm} km` : ""}
              </option>
            ))}
          </select>
        </div>
      )}
    </div>
  );
}
