import { useState, useMemo } from "react";
import { Link } from "react-router-dom";
import {
  MapPin,
  UserCheck,
  Clock,
  CheckCircle2,
  AlertTriangle,
  RefreshCw,
  ExternalLink,
  Navigation,
  Car,
  Calendar,
  Compass,
} from "lucide-react";
import Button from "../../components/ui/Button";
import StatusBadge from "../../components/ui/StatusBadge";
import { useAuth } from "../../contexts/AuthContext";
import { toast } from "../../contexts/ToastContext";
import {
  confirmArrival,
  getArrivalRecord,
  getInspectionProgress,
  isNearAccident,
} from "../../utils/arrivalTracking";
import type { ClaimSummary, ClaimDetails, FieldAdjuster } from "../../types";

interface FocusedClaimPanelProps {
  claim: ClaimSummary;
  claimDetails?: ClaimDetails | null;
  assignedAdjuster?: FieldAdjuster | null;
  nearbyAdjusters: FieldAdjuster[];
  canAssign: boolean;
  onOpenAssign: (claim: ClaimSummary) => void;
  onRefreshData?: () => void;
}

export default function FocusedClaimPanel({
  claim,
  claimDetails,
  assignedAdjuster,
  nearbyAdjusters,
  canAssign,
  onOpenAssign,
  onRefreshData,
}: FocusedClaimPanelProps) {
  const { user } = useAuth();
  const [confirmingArrival, setConfirmingArrival] = useState(false);
  const [arrivalRecord, setArrivalRecord] = useState(() =>
    getArrivalRecord(claim.id),
  );

  const inspectionProgress = useMemo(
    () => getInspectionProgress(claimDetails || claim, arrivalRecord),
    [claim, claimDetails, arrivalRecord],
  );

  const incidentCoords =
    claim.incidentCoordinates || claimDetails?.incidentCoordinates;
  const hasCoordinates = Boolean(
    incidentCoords?.latitude != null && incidentCoords?.longitude != null,
  );

  const proximityInfo = useMemo(() => {
    if (!assignedAdjuster?.location || !incidentCoords) return null;
    return isNearAccident(assignedAdjuster.location, incidentCoords, 100);
  }, [assignedAdjuster, incidentCoords]);

  const handleConfirmArrival = () => {
    if (!user) return;
    setConfirmingArrival(true);
    try {
      const inspectorId = assignedAdjuster?.id || claim.assignedTo?.id || user.id;
      const inspectorName =
        assignedAdjuster?.name || claim.assignedTo?.name || user.name || "معاين";

      const record = confirmArrival(
        claim.id,
        inspectorId,
        inspectorName,
        {
          id: user.id,
          name: user.name || "مستخدم النظام",
          role: user.role,
        },
        proximityInfo?.distanceMeters ?? null,
      );

      setArrivalRecord(record);
      toast("success", "تم تسجيل وتأكيد وصول المعاين إلى موقع الحادث بنجاح.");
      onRefreshData?.();
    } catch {
      toast("error", "حدث خطأ أثناء تسجيل الوصول.");
    } finally {
      setConfirmingArrival(false);
    }
  };

  const isAssigned = Boolean(
    claim.assignedTo?.name ||
      claimDetails?.assignment?.assignedTo?.name ||
      assignedAdjuster,
  );

  const assignedName =
    assignedAdjuster?.name ||
    claim.assignedTo?.name ||
    claimDetails?.assignment?.assignedTo?.name ||
    "";

  const directionsUrl =
    hasCoordinates && assignedAdjuster?.location
      ? `https://www.google.com/maps/dir/?api=1&origin=${assignedAdjuster.location.latitude},${assignedAdjuster.location.longitude}&destination=${incidentCoords!.latitude},${incidentCoords!.longitude}`
      : hasCoordinates
      ? `https://www.google.com/maps/search/?api=1&query=${incidentCoords!.latitude},${incidentCoords!.longitude}`
      : null;

  return (
    <div
      className="rounded-xl border border-border bg-surface shadow-sm overflow-hidden flex flex-col text-xs"
      dir="rtl"
    >
      <div className="p-3.5 border-b border-border bg-surface-muted/30 flex items-center justify-between gap-2">
        <div>
          <div className="flex items-center gap-1.5">
            <span className="font-bold text-sm text-text font-mono">
              {claim.claimNumber}
            </span>
            <StatusBadge status={claim.status} />
          </div>
          <p className="text-[11px] text-text-muted mt-0.5">
            {claim.customerName}
          </p>
        </div>

        <Link
          to={`/claims/${claim.id}`}
          className="text-primary font-bold text-[11px] hover:underline flex items-center gap-1"
          title="فتح تفاصيل المطالبة الكاملة"
        >
          <span>التفاصيل</span>
          <ExternalLink size={12} />
        </Link>
      </div>

      <div className="p-3.5 space-y-3.5 flex-1 overflow-y-auto max-h-[calc(100dvh-15rem)]">
        <div className="rounded-lg border border-border p-2.5 bg-surface-soft/40 space-y-1.5">
          <div className="flex items-center justify-between text-text-muted">
            <span className="flex items-center gap-1">
              <Car size={13} className="text-primary" />
              رقم اللوحة:
            </span>
            <span className="font-bold font-mono text-text">
              {claim.initialPlateNumber || "—"}
            </span>
          </div>

          <div className="flex items-center justify-between text-text-muted">
            <span className="flex items-center gap-1">
              <Calendar size={13} className="text-primary" />
              تاريخ الحادث:
            </span>
            <span className="font-medium text-text">
              {claimDetails?.accident?.accidentDate ||
                new Date(claim.createdAt).toLocaleDateString("ar-EG")}
            </span>
          </div>

          <div className="pt-1 border-t border-border/60">
            <span className="text-text-muted block text-[11px]">موقع الحادث:</span>
            <p className="font-medium text-text text-[11px] mt-0.5">
              {claimDetails?.incidentLocation || "موقع الحادث المسجل"}
            </p>
            {hasCoordinates ? (
              <span className="inline-flex items-center gap-1 text-[10px] text-emerald-600 font-medium mt-0.5">
                <MapPin size={11} />
                إحداثيات جغرافية دقيقة مثبتة على الخريطة
              </span>
            ) : (
              <div className="flex items-center gap-1 text-[10px] text-amber-600 bg-amber-500/10 p-1.5 rounded mt-1 border border-amber-500/20">
                <AlertTriangle size={12} className="shrink-0" />
                <span>لا تتوفر إحداثيات GPS لهذا الحادث. يرجى مراجعة بيانات البلاغ.</span>
              </div>
            )}
          </div>
        </div>

        <div className="rounded-lg border border-border p-2.5 bg-surface-soft/40 space-y-2">
          <div className="flex items-center justify-between">
            <span className="font-semibold text-text flex items-center gap-1.5">
              <Clock size={13} className="text-primary" />
              مراحل الاستجابة للمعاينة:
            </span>
            <span
              className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${inspectionProgress.colorClass}`}
            >
              {inspectionProgress.labelAr}
            </span>
          </div>

          <div className="grid grid-cols-4 gap-1 text-center text-[10px] pt-1">
            <div
              className={`p-1 rounded font-medium border ${
                inspectionProgress.step >= 1
                  ? "bg-primary text-white border-primary"
                  : "bg-surface-muted text-text-muted border-border"
              }`}
            >
              1. التعيين
            </div>
            <div
              className={`p-1 rounded font-medium border ${
                inspectionProgress.step >= 2
                  ? "bg-primary text-white border-primary"
                  : "bg-surface-muted text-text-muted border-border"
              }`}
            >
              2. في الطريق
            </div>
            <div
              className={`p-1 rounded font-medium border ${
                inspectionProgress.step >= 3
                  ? "bg-primary text-white border-primary"
                  : "bg-surface-muted text-text-muted border-border"
              }`}
            >
              3. الوصول
            </div>
            <div
              className={`p-1 rounded font-medium border ${
                inspectionProgress.step >= 4
                  ? "bg-primary text-white border-primary"
                  : "bg-surface-muted text-text-muted border-border"
              }`}
            >
              4. المعاينة
            </div>
          </div>

          {arrivalRecord && (
            <div className="rounded p-2 bg-emerald-500/10 border border-emerald-500/20 text-[11px] text-emerald-800 dark:text-emerald-300 flex items-start gap-1.5">
              <CheckCircle2 size={14} className="text-emerald-600 shrink-0 mt-0.5" />
              <div>
                <p className="font-bold">تم تأكيد الوصول إلى الموقع</p>
                <p className="text-[10px] text-emerald-700/80">
                  الوقت: {new Date(arrivalRecord.confirmedAt).toLocaleTimeString("ar-EG")}{" "}
                  بواسطة {arrivalRecord.confirmedBy.name}
                </p>
              </div>
            </div>
          )}

          {isAssigned && !arrivalRecord && inspectionProgress.step < 4 && (
            <Button
              type="button"
              variant="secondary"
              size="sm"
              loading={confirmingArrival}
              onClick={handleConfirmArrival}
              className="w-full text-xs gap-1 border-primary/30 text-primary hover:bg-primary/5 font-bold"
            >
              <CheckCircle2 size={14} />
              <span>وصلت إلى الموقع (تأكيد الوصول الميداني)</span>
            </Button>
          )}
        </div>

        <div className="rounded-lg border border-border p-2.5 bg-surface space-y-2">
          <div className="flex items-center justify-between border-b border-border pb-1.5">
            <span className="font-bold text-text flex items-center gap-1.5">
              <UserCheck size={14} className="text-primary" />
              المعاين المعيّن:
            </span>
            {canAssign && (
              <button
                type="button"
                onClick={() => onOpenAssign(claim)}
                className="text-primary font-bold text-[11px] hover:underline"
              >
                {isAssigned ? "إعادة التعيين" : "تعيين معاين"}
              </button>
            )}
          </div>

          {isAssigned ? (
            <div className="space-y-1.5 text-[11px]">
              <div className="flex justify-between items-center">
                <span className="text-text-muted">الاسم:</span>
                <span className="font-bold text-text">{assignedName}</span>
              </div>

              {assignedAdjuster?.employeeCode && (
                <div className="flex justify-between items-center">
                  <span className="text-text-muted">الرمز الوظيفي:</span>
                  <span className="font-mono text-text">
                    {assignedAdjuster.employeeCode}
                  </span>
                </div>
              )}

              <div className="flex justify-between items-center">
                <span className="text-text-muted">مصدر الموقع:</span>
                <span className="font-semibold text-text">
                  {assignedAdjuster?.locationStale
                    ? "GPS قديم (يحتاج تحديث)"
                    : assignedAdjuster?.location?.capturedAt
                    ? "GPS مباشر (Live)"
                    : "موقع المركز المسجل"}
                </span>
              </div>

              {typeof assignedAdjuster?.distanceKm === "number" && (
                <div className="flex justify-between items-center">
                  <span className="text-text-muted">المسافة عن الحادث:</span>
                  <span className="font-bold font-mono text-primary">
                    {assignedAdjuster.distanceKm.toFixed(2)} كم
                  </span>
                </div>
              )}

              {proximityInfo?.isNear && (
                <div className="p-1.5 rounded bg-emerald-500/10 text-emerald-700 text-[10px] font-bold flex items-center gap-1 border border-emerald-500/20">
                  <Compass size={12} />
                  <span>المعاين قريب من موقع الحادث (ضمن نطاق 100م)</span>
                </div>
              )}

              {assignedAdjuster?.location?.capturedAt && (
                <p className="text-[10px] text-text-muted">
                  آخر تحديث GPS:{" "}
                  {new Date(assignedAdjuster.location.capturedAt).toLocaleTimeString("ar-EG")}
                </p>
              )}
            </div>
          ) : (
            <div className="p-2.5 rounded bg-amber-500/10 border border-amber-500/20 text-amber-800 dark:text-amber-300 text-center space-y-2">
              <p className="font-bold">لم يتم تعيين معاين لهذه المطالبة بعد</p>
              {canAssign && (
                <Button
                  type="button"
                  variant="primary"
                  size="sm"
                  onClick={() => onOpenAssign(claim)}
                  className="w-full text-xs font-bold gap-1"
                >
                  <UserCheck size={13} />
                  <span>تعيين أقرب معاين متاح الآن</span>
                </Button>
              )}
            </div>
          )}
        </div>

        {nearbyAdjusters.length > 0 && (
          <div className="rounded-lg border border-border p-2.5 bg-surface space-y-2">
            <span className="font-bold text-text block text-[11px]">
              معاينون قريبون متاحون ({nearbyAdjusters.length}):
            </span>
            <div className="space-y-1.5 max-h-36 overflow-y-auto">
              {nearbyAdjusters.slice(0, 4).map((adj) => (
                <div
                  key={adj.id}
                  className="p-1.5 rounded border border-border/70 flex items-center justify-between text-[11px]"
                >
                  <div>
                    <span className="font-medium block text-text">{adj.name}</span>
                    <span className="text-[10px] text-text-muted">
                      {adj.availability === "UNAVAILABLE" ? "مشغول" : "متاح"} · مهام:{" "}
                      {adj.activeTasksCount}
                    </span>
                  </div>
                  {typeof adj.distanceKm === "number" && (
                    <span className="font-mono font-bold text-primary text-[11px]">
                      {adj.distanceKm.toFixed(1)} كم
                    </span>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}

        <div className="flex flex-col gap-2 pt-1 border-t border-border">
          {directionsUrl && (
            <a
              href={directionsUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center justify-center gap-1.5 w-full rounded-lg border border-border bg-surface px-3 py-1.5 text-xs font-medium text-text hover:bg-background transition-colors"
            >
              <Navigation size={13} className="text-primary" />
              <span>عرض الاتجاهات الملاحية (Google Maps)</span>
            </a>
          )}

          {onRefreshData && (
            <button
              type="button"
              onClick={onRefreshData}
              className="text-xs text-text-muted hover:text-text flex items-center justify-center gap-1 py-1"
            >
              <RefreshCw size={12} />
              <span>تحديث مواقع المعاينين وبيانات الحادث</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
