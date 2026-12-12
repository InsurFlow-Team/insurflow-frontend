import { useState, useEffect, useCallback } from "react";
import {
  Wrench,
  Clock,
  CheckCircle2,
  Building2,
  Phone,
  FileText,
  LogIn,
  LogOut,
  DollarSign,
  AlertCircle,
  Plus,
  RefreshCw,
  History,
} from "lucide-react";
import DetailSection from "../DetailSection";
import Button from "../../ui/Button";
import Modal from "../../ui/Modal";
import Select from "../../ui/Select";
import Textarea from "../../ui/Textarea";
import type { ClaimDetails } from "../../../types";
import type {
  RepairOrder,
  RepairOrderStatus,
  Garage,
} from "../../../types/repair";
import {
  getRepairOrders,
  createRepairOrder,
  updateRepairOrderStatus,
  getGarages,
} from "../../../api/claims.service";
import { useAuth } from "../../../contexts/AuthContext";
import { toast } from "../../../contexts/ToastContext";
import { getApiErrorMessage } from "../../../api/client";
import {
  REPAIR_ORDER_STATUS_CONFIG,
  getAllowedNextStatuses,
  validateStatusChangeNotes,
  extractRepairTimestamps,
  formatExactTimestamp,
  calculateTurnaroundDuration,
} from "../../../utils/repairTracker";

interface GarageRepairSectionProps {
  claim: ClaimDetails;
  initialOrders?: RepairOrder[];
  initialGarages?: Garage[];
  onOrderUpdated?: () => void;
}

export default function GarageRepairSection({
  claim,
  initialOrders,
  initialGarages,
  onOrderUpdated,
}: GarageRepairSectionProps) {
  const { user } = useAuth();

  const effectiveClaimId =
    claim.id ||
    (claim as unknown as { _id?: string })._id ||
    "";

  const [orders, setOrders] = useState<RepairOrder[]>(() => {
    if (initialOrders) return initialOrders;
    const possibleBackendOrder = (
      claim as unknown as { repairOrder?: RepairOrder }
    ).repairOrder;
    if (possibleBackendOrder) return [possibleBackendOrder];
    if (claim.repair) return [claim.repair];
    return [];
  });
  const [garages, setGarages] = useState<Garage[]>(() => initialGarages || []);
  const [loading, setLoading] = useState(false);
  const [fetchingGarages, setFetchingGarages] = useState(false);

  const [showCreateModal, setShowCreateModal] = useState(false);
  const [selectedGarageId, setSelectedGarageId] = useState("");
  const [createNotes, setCreateNotes] = useState("");
  const [createError, setCreateError] = useState("");
  const [creating, setCreating] = useState(false);

  const [showUpdateModal, setShowUpdateModal] = useState(false);
  const [targetStatus, setTargetStatus] = useState<RepairOrderStatus | "">("");
  const [statusNotes, setStatusNotes] = useState("");
  const [statusError, setStatusError] = useState("");
  const [updating, setUpdating] = useState(false);

  const activeOrder: RepairOrder | null = orders.length > 0 ? orders[0] : null;

  const loadOrders = useCallback(async () => {
    if (!effectiveClaimId) return;
    setLoading(true);
    try {
      const data = await getRepairOrders(effectiveClaimId);
      if (Array.isArray(data)) {
        setOrders(data);
      }
    } catch {
    } finally {
      setLoading(false);
    }
  }, [effectiveClaimId]);

  const loadGaragesList = useCallback(async () => {
    if (garages.length > 0) {
      if (!selectedGarageId) {
        setSelectedGarageId(
          garages[0].id ||
            (garages[0] as unknown as { _id?: string })._id ||
            "",
        );
      }
      return;
    }
    setFetchingGarages(true);
    setCreateError("");
    try {
      const data = await getGarages();
      if (Array.isArray(data)) {
        setGarages(data);
        if (data.length > 0 && !selectedGarageId) {
          setSelectedGarageId(
            data[0].id ||
              (data[0] as unknown as { _id?: string })._id ||
              "",
          );
        }
      }
    } catch (err: unknown) {
      setCreateError(getApiErrorMessage(err));
    } finally {
      setFetchingGarages(false);
    }
  }, [garages, selectedGarageId]);

  useEffect(() => {
    if (!initialOrders) {
      void loadOrders();
    }
  }, [loadOrders, initialOrders]);

  const role = (user?.role || "").toUpperCase();
  const canDirectToGarage =
    (role === "ADMIN" || role === "CLAIMS_OFFICER") &&
    (claim.status === "APPROVED" || claim.status === "CLOSED");

  const allowedNextStatuses = activeOrder
    ? getAllowedNextStatuses(activeOrder.status, role)
    : [];

  const canUpdateStatus = activeOrder && allowedNextStatuses.length > 0;

  const handleOpenCreateModal = () => {
    setCreateNotes("");
    setCreateError("");
    const defaultGarageId =
      selectedGarageId ||
      (garages.length > 0
        ? garages[0].id ||
          (garages[0] as unknown as { _id?: string })._id ||
          ""
        : "");
    if (defaultGarageId) {
      setSelectedGarageId(defaultGarageId);
    }
    setShowCreateModal(true);
    void loadGaragesList();
  };

  const handleCreateSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setCreateError("");

    const effectiveGarageId =
      selectedGarageId ||
      (garages.length > 0
        ? garages[0].id ||
          (garages[0] as unknown as { _id?: string })._id ||
          ""
        : "");

    if (!effectiveGarageId) {
      const msg = "يرجى اختيار كراج معتمد من القائمة";
      setCreateError(msg);
      toast("error", msg);
      return;
    }

    setCreating(true);
    try {
      const newOrder = await createRepairOrder(effectiveClaimId, {
        garageId: effectiveGarageId,
        notes: createNotes.trim() || undefined,
      });

      toast(
        "success",
        `تم إصدار أمر الإصلاح بنجاح برقم: ${newOrder.orderNumber || "جديد"}`,
      );
      setShowCreateModal(false);
      setOrders((prev) => [newOrder, ...prev]);
      onOrderUpdated?.();
    } catch (err: unknown) {
      const msg = err instanceof Error && err.message ? err.message : getApiErrorMessage(err);
      setCreateError(msg);
      toast("error", msg);
    } finally {
      setCreating(false);
    }
  };

  const handleOpenUpdateModal = () => {
    if (!activeOrder) return;
    const defaultNext = allowedNextStatuses[0] || "";
    setTargetStatus(defaultNext);
    setStatusNotes("");
    setStatusError("");
    setShowUpdateModal(true);
  };

  const handleUpdateSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeOrder || !targetStatus) return;

    const validation = validateStatusChangeNotes(
      targetStatus as RepairOrderStatus,
      statusNotes,
    );
    if (!validation.isValid) {
      setStatusError(validation.error || "خطأ في الملاحظات");
      return;
    }

    setUpdating(true);
    setStatusError("");
    try {
      const updated = await updateRepairOrderStatus(
        effectiveClaimId,
        activeOrder.orderNumber,
        {
          status: targetStatus as RepairOrderStatus,
          notes: statusNotes.trim() || undefined,
        },
      );

      toast("success", "تم تحديث حالة أمر الإصلاح بنجاح");
      setShowUpdateModal(false);
      setOrders((prev) =>
        prev.map((o) =>
          o.orderNumber === updated.orderNumber ? updated : o,
        ),
      );
      onOrderUpdated?.();
    } catch (err: unknown) {
      const msg = getApiErrorMessage(err);
      setStatusError(msg);
      toast("error", msg);
    } finally {
      setUpdating(false);
    }
  };

  const { entryTimestamp, exitTimestamp } = extractRepairTimestamps(activeOrder);
  const entryFormatted = formatExactTimestamp(entryTimestamp);
  const exitFormatted = formatExactTimestamp(exitTimestamp);
  const turnaround = calculateTurnaroundDuration(entryTimestamp, exitTimestamp);

  const currentConfig = activeOrder
    ? REPAIR_ORDER_STATUS_CONFIG[activeOrder.status]
    : null;
  const isDelivered = activeOrder?.status === "DELIVERED";
  const isInRepair = activeOrder?.status === "IN_REPAIR";

  if (!activeOrder) {
    return (
      <DetailSection
        title="توجيه ومتابعة الكراج (Garage Repair Tracking)"
        action={
          canDirectToGarage ? (
            <Button
              type="button"
              variant="primary"
              size="sm"
              onClick={handleOpenCreateModal}
              className="text-xs gap-1.5 shadow-sm"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>توجيه للكراج المعتمد (أمر إصلاح)</span>
            </Button>
          ) : (
            <span className="rounded-full px-3 py-1 text-xs font-semibold border bg-surface-muted text-muted-foreground border-border">
              بانتظار توجيه الكراج
            </span>
          )
        }
      >
        <div
          dir="rtl"
          className="rounded-xl border border-dashed border-border p-6 text-center space-y-3 bg-surface-muted/20"
        >
          <div className="flex justify-center">
            <span className="flex h-12 w-12 items-center justify-center rounded-full bg-primary/10 text-primary">
              <Building2 className="h-6 w-6" />
            </span>
          </div>

          <div className="space-y-1">
            <h4 className="text-sm font-bold text-text">
              لم يتم توجيه المركبة لكراج معتمد حتى الآن
            </h4>
            <p className="text-xs text-muted-foreground max-w-lg mx-auto leading-relaxed">
              تختص هذه المرحلة باختيار الكراج المعتمد وإصدار أمر الإصلاح الرسمي وتتبع مراحل العمل وتوثيق توقيت الدخول والخروج.
            </p>
          </div>

          {canDirectToGarage ? (
            <div className="pt-2">
              <Button
                type="button"
                variant="primary"
                size="sm"
                onClick={handleOpenCreateModal}
                className="gap-1.5 text-xs"
              >
                <Plus className="h-4 w-4" />
                <span>إصدار أمر الإصلاح وتوجيه المركبة الآن</span>
              </Button>
            </div>
          ) : (
            <div className="inline-flex items-center gap-1.5 rounded-lg bg-surface px-3 py-1.5 text-xs text-muted-foreground border border-border">
              <AlertCircle className="h-3.5 w-3.5 shrink-0 text-amber-500" />
              <span>
                {claim.status === "APPROVED" || claim.status === "CLOSED"
                  ? "يتاح إصدار أمر الإصلاح لموظف المطالبات أو المدير."
                  : "يتاح توجيه المركبة للكراج المعتمد فور اعتماد المطالبة من الإدارة."}
              </span>
            </div>
          )}
        </div>

        <Modal
          isOpen={showCreateModal}
          onClose={() => setShowCreateModal(false)}
          title={
            <div className="flex items-center gap-2 text-primary" dir="rtl">
              <Wrench className="h-5 w-5" />
              <span>توجيه المركبة وإصدار أمر إصلاح</span>
            </div>
          }
          size="md"
        >
          <form
            onSubmit={handleCreateSubmit}
            dir="rtl"
            className="space-y-4 text-text text-xs"
          >
            <div>
              <label className="block font-semibold mb-1 text-text">
                الكراج المعتمد:
              </label>
              {fetchingGarages ? (
                <div className="flex items-center gap-2 p-2.5 text-muted-foreground border border-border rounded-lg bg-surface-muted/30">
                  <RefreshCw className="h-4 w-4 animate-spin text-primary" />
                  <span>جاري تحميل قائمة الكراجات المعتمدة من الخادم...</span>
                </div>
              ) : garages.length === 0 ? (
                <div className="rounded-lg p-3 bg-amber-500/10 text-amber-700 dark:text-amber-300 border border-amber-500/20">
                  لا توجد كراجات معتمدة متوفرة حالياً بالخادم.
                </div>
              ) : (
                <Select
                  value={
                    selectedGarageId ||
                    (garages[0]?.id ??
                      (garages[0] as unknown as { _id?: string })?._id ??
                      "")
                  }
                  onChange={(e) => {
                    setSelectedGarageId(e.target.value);
                    setCreateError("");
                  }}
                  options={garages.map((g) => ({
                    value:
                      g.id ||
                      (g as unknown as { _id?: string })._id ||
                      "",
                    label: `${g.name} (${g.city})`,
                  }))}
                />
              )}
            </div>

            <div>
              <label className="block font-semibold mb-1 text-text">
                ملاحظات وتوجيهات أمر الإصلاح (اختياري):
              </label>
              <Textarea
                value={createNotes}
                onChange={(e) => setCreateNotes(e.target.value)}
                placeholder="أدخل أي ملاحظات خاصة بالقطع المطلوبة أو تعليمات السمكرة والدهان..."
                rows={3}
                className="text-xs"
              />
              <p className="mt-1 text-[11px] text-muted-foreground">
                رقم أمر الإصلاح سيتم توليده آلياً بواسطة النظام عند التأكيد.
              </p>
            </div>

            {createError && (
              <div className="rounded-lg p-2.5 bg-red-500/10 text-red-700 dark:text-red-400 border border-red-500/20 text-xs flex items-start gap-2">
                <AlertCircle className="h-4 w-4 shrink-0 mt-0.5 text-red-600 dark:text-red-400" />
                <span>{createError}</span>
              </div>
            )}

            <div className="flex items-center justify-between pt-3 border-t border-border">
              <Button
                type="button"
                variant="secondary"
                size="sm"
                onClick={() => setShowCreateModal(false)}
                disabled={creating}
              >
                إلغاء
              </Button>
              <Button
                type="submit"
                variant="primary"
                size="sm"
                loading={creating}
                disabled={creating || (garages.length === 0 && !fetchingGarages)}
                className="gap-1.5 shadow-sm"
              >
                {!creating && <CheckCircle2 className="h-3.5 w-3.5" />}
                <span>
                  {creating ? "جاري إصدار أمر الإصلاح..." : "تأكيد وإصدار أمر الإصلاح"}
                </span>
              </Button>
            </div>
          </form>
        </Modal>
      </DetailSection>
    );
  }

  return (
    <DetailSection
      title="توجيه ومتابعة الكراج (Garage Repair Tracking)"
      action={
        <div className="flex items-center gap-2" dir="rtl">
          <span
            className={`rounded-full px-3 py-1 text-xs font-bold border ${currentConfig?.badgeBg} ${currentConfig?.color} ${currentConfig?.borderBg}`}
          >
            {currentConfig?.labelAr || activeOrder.status}
          </span>

          {canUpdateStatus && (
            <Button
              type="button"
              variant="secondary"
              size="sm"
              onClick={handleOpenUpdateModal}
              className="text-xs gap-1 border-primary/20 text-primary hover:bg-primary/5"
            >
              <Clock className="h-3.5 w-3.5" />
              <span>تحديث حالة أمر الإصلاح</span>
            </Button>
          )}

          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => void loadOrders()}
            title="تحديث البيانات من السيرفر"
            className="p-1.5 text-muted-foreground hover:text-text"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} />
          </Button>
        </div>
      }
    >
      <div className="space-y-5" dir="rtl">
        <div className="rounded-xl border border-border bg-surface-muted/30 p-3.5 flex flex-wrap items-center justify-between gap-3 text-xs">
          <div className="flex items-center gap-2.5">
            <Building2 className="h-5 w-5 text-primary shrink-0" />
            <div>
              <p className="font-bold text-text text-sm">
                {activeOrder.garage.name}
              </p>
              <p className="text-muted-foreground text-[11px]">
                {activeOrder.garage.city}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3 text-muted-foreground flex-wrap">
            <span className="flex items-center gap-1 font-mono bg-surface px-2.5 py-1 rounded-lg border border-border font-bold text-text">
              <FileText className="h-3.5 w-3.5 text-primary" />
              <span>أمر الإصلاح: {activeOrder.orderNumber}</span>
            </span>

            {activeOrder.garage.phone && (
              <span className="flex items-center gap-1 font-mono bg-surface px-2.5 py-1 rounded-lg border border-border">
                <Phone className="h-3.5 w-3.5 text-primary" />
                <span dir="ltr">{activeOrder.garage.phone}</span>
              </span>
            )}
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          <div className="rounded-xl border border-blue-500/25 bg-blue-500/5 p-3.5 space-y-1.5">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-blue-700 dark:text-blue-300 font-bold text-xs">
                <LogIn className="h-4 w-4" />
                <span>متى دخلت الكراج؟ (بدء التصليح)</span>
              </div>
              <span className="rounded-full bg-blue-500/15 px-2 py-0.5 text-xs font-mono font-bold text-blue-700 dark:text-blue-300">
                {entryTimestamp ? entryFormatted.timePart : "بانتظار الدخول"}
              </span>
            </div>
            <p className="text-sm font-bold text-text">
              {entryTimestamp
                ? entryFormatted.datePart
                : "المركبة مصرّح لها وبانتظار الدخول لبدء التصليح"}
            </p>
            <p className="text-[11px] text-muted-foreground font-mono">
              {entryTimestamp ? entryFormatted.fullReadable : "الحالة: " + (currentConfig?.labelAr || activeOrder.status)}
            </p>
          </div>

          <div
            className={`rounded-xl border p-3.5 space-y-1.5 ${
              isDelivered
                ? "border-emerald-500/25 bg-emerald-500/5"
                : isInRepair
                ? "border-amber-500/25 bg-amber-500/5"
                : "border-border bg-surface-muted/20"
            }`}
          >
            <div className="flex items-center justify-between">
              <div
                className={`flex items-center gap-2 font-bold text-xs ${
                  isDelivered
                    ? "text-emerald-700 dark:text-emerald-300"
                    : isInRepair
                    ? "text-amber-700 dark:text-amber-300"
                    : "text-muted-foreground"
                }`}
              >
                <LogOut className="h-4 w-4" />
                <span>متى طلعت من الكراج؟ (توقيت التسليم)</span>
              </div>
              <span
                className={`rounded-full px-2 py-0.5 text-xs font-mono font-bold ${
                  isDelivered
                    ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300"
                    : isInRepair
                    ? "bg-amber-500/15 text-amber-700 dark:text-amber-300"
                    : "bg-surface-muted text-muted-foreground"
                }`}
              >
                {isDelivered
                  ? exitFormatted.timePart
                  : isInRepair
                  ? "قيد التصليح"
                  : currentConfig?.labelAr}
              </span>
            </div>
            <p className="text-sm font-bold text-text">
              {isDelivered
                ? exitFormatted.datePart
                : isInRepair
                ? "المركبة قيد العمل داخل الكراج حالياً"
                : "لم تخرج المركبة بعد"}
            </p>
            <p className="text-[11px] text-muted-foreground">
              {isDelivered
                ? exitFormatted.fullReadable
                : entryTimestamp
                ? `المدة المستغرقة حتى الآن: ${turnaround}`
                : "بانتظار إتمام مراحل التصليح والتسليم"}
            </p>
          </div>
        </div>

        {(() => {
          const hasEntered =
            activeOrder.status === "IN_REPAIR" ||
            activeOrder.status === "SUPPLEMENT_REQUESTED" ||
            activeOrder.status === "READY" ||
            activeOrder.status === "DELIVERED";
          const isRepairActive =
            activeOrder.status === "IN_REPAIR" ||
            activeOrder.status === "SUPPLEMENT_REQUESTED";
          const isRepairCompleted =
            activeOrder.status === "READY" || activeOrder.status === "DELIVERED";
          const isDeliveredState = activeOrder.status === "DELIVERED";
          const isReadyWaiting = activeOrder.status === "READY";

          const step1Time = formatExactTimestamp(
            activeOrder.statusHistory?.[0]?.at ||
              (activeOrder as unknown as { createdAt?: string }).createdAt,
          );
          const step2Time = formatExactTimestamp(entryTimestamp);
          const step3Time = formatExactTimestamp(
            activeOrder.statusHistory?.find(
              (h) =>
                h.status === "IN_REPAIR" ||
                h.status === "SUPPLEMENT_REQUESTED",
            )?.at,
          );
          const step4Time = formatExactTimestamp(exitTimestamp);

          const steps = [
            {
              num: "1.",
              title: "إصدار أمر التوجيه للكراج",
              statusText:
                step1Time.fullReadable !== "غير محدد"
                  ? `${step1Time.datePart} — ${step1Time.timePart}`
                  : "تم الإصدار",
              completed: true,
              active: false,
            },
            {
              num: "2.",
              title: "دخول المركبة للكراج",
              statusText: hasEntered
                ? step2Time.fullReadable !== "غير محدد"
                  ? `${step2Time.datePart} — ${step2Time.timePart}`
                  : "تم الدخول"
                : "بانتظار الدخول",
              completed: hasEntered,
              active: false,
            },
            {
              num: "3.",
              title: "قيد أعمال الإصلاح والسمكرة",
              statusText: isRepairCompleted
                ? "اكتمل الإصلاح"
                : isRepairActive
                ? step3Time.fullReadable !== "غير محدد"
                  ? `${step3Time.datePart} — ${step3Time.timePart}`
                  : "العمل جاري حالياً"
                : "بانتظار البدء",
              completed: isRepairCompleted,
              active: isRepairActive,
            },
            {
              num: "4.",
              title: "خروج المركبة وتسليمها للعميل",
              statusText: isDeliveredState
                ? step4Time.fullReadable !== "غير محدد"
                  ? `${step4Time.datePart} — ${step4Time.timePart}`
                  : "تم التسليم"
                : isReadyWaiting
                ? "جاهزة للتسليم"
                : "بانتظار الإتمام",
              completed: isDeliveredState,
              active: isReadyWaiting,
            },
          ];

          return (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
              {steps.map((st, idx) => {
                const isCurrent = st.active;
                const isDone = st.completed && !st.active;

                return (
                  <div
                    key={idx}
                    className={`rounded-xl p-3 border transition-all text-xs flex flex-col justify-between min-h-[72px] ${
                      isCurrent
                        ? "border-2 border-primary bg-primary/5 shadow-sm"
                        : isDone
                        ? "border-border bg-surface"
                        : "border-border/60 bg-surface-muted/20 text-muted-foreground"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-1.5">
                      <span
                        className={`font-bold ${
                          isCurrent
                            ? "text-primary"
                            : isDone
                            ? "text-text"
                            : "text-muted-foreground"
                        }`}
                      >
                        {st.num} {st.title}
                      </span>
                      {isDone && (
                        <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
                      )}
                      {isCurrent && (
                        <span className="h-2 w-2 rounded-full bg-primary animate-pulse shrink-0" />
                      )}
                    </div>
                    <span className="text-[11px] text-muted-foreground font-mono mt-2 block">
                      {st.statusText}
                    </span>
                  </div>
                );
              })}
            </div>
          );
        })()}

        {(() => {
          const partsCost =
            claim.lossAssessment?.estimatedPartsCost ??
            (activeOrder.authorizedAmount !== undefined
              ? activeOrder.authorizedAmount
              : undefined);
          const laborCost = claim.lossAssessment?.laborCost ?? 0;
          const deductible =
            activeOrder.deductibleToCollect ??
            claim.lossAssessment?.deductibleApplied ??
            0;
          const repairTotal =
            activeOrder.repairTotal ??
            (partsCost !== undefined
              ? Math.max(0, partsCost + laborCost - deductible)
              : undefined);

          const hasFinancialData =
            activeOrder.authorizedAmount !== undefined ||
            activeOrder.repairTotal !== undefined ||
            activeOrder.deductibleToCollect !== undefined ||
            Boolean(claim.lossAssessment);

          if (!hasFinancialData) return null;

          const approvalTimestamp = formatExactTimestamp(
            (claim as unknown as { decision?: { decidedAt?: string; approvedAt?: string } })
              .decision?.decidedAt ||
              (claim as unknown as { decision?: { decidedAt?: string; approvedAt?: string } })
                .decision?.approvedAt ||
              claim.updatedAt ||
              (activeOrder as unknown as { createdAt?: string }).createdAt,
          );

          return (
            <div className="rounded-xl border border-border bg-surface p-4 space-y-3.5">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border/60 pb-2.5">
                <div className="flex items-center gap-2">
                  <DollarSign className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
                  <h4 className="font-bold text-sm text-text">
                    المبالغ المالية لأمر الإصلاح
                  </h4>
                </div>
                {approvalTimestamp.fullReadable !== "غير محدد" && (
                  <span className="text-[11px] text-muted-foreground font-mono">
                    تاريخ الاعتماد المالي: {approvalTimestamp.fullReadable}
                  </span>
                )}
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                <div className="rounded-lg bg-surface-muted/40 p-2.5 border border-border/60">
                  <span className="text-muted-foreground text-[11px] block">
                    المبلغ المصرّح به:
                  </span>
                  <span className="text-[10px] text-muted-foreground/75 block">
                    قطع الغيار المعتمدة:
                  </span>
                  <span className="font-bold font-mono text-sm text-text">
                    {partsCost !== undefined
                      ? `${partsCost.toLocaleString("en-US")} ₪`
                      : "—"}
                  </span>
                </div>

                <div className="rounded-lg bg-surface-muted/40 p-2.5 border border-border/60">
                  <span className="text-muted-foreground text-[11px] block">
                    أجور المصنعية والسمكرة:
                  </span>
                  <span className="font-bold font-mono text-sm text-text">
                    {laborCost > 0
                      ? `${laborCost.toLocaleString("en-US")} ₪`
                      : "—"}
                  </span>
                </div>

                <div className="rounded-lg bg-amber-500/5 p-2.5 border border-amber-500/20">
                  <span className="text-amber-800 dark:text-amber-200 text-[11px] block">
                    مبلغ التحمل المطلوب تحصيله:
                  </span>
                  <span className="text-[10px] text-amber-700/75 dark:text-amber-300/75 block">
                    نسبة التحمل (تخصم):
                  </span>
                  <span className="font-bold font-mono text-sm text-amber-700 dark:text-amber-300">
                    {deductible > 0
                      ? `- ${deductible.toLocaleString("en-US")} ₪`
                      : "0 ₪"}
                  </span>
                </div>

                <div className="rounded-lg bg-primary/10 p-2.5 border border-primary/20">
                  <span className="text-primary text-[11px] block font-semibold">
                    إجمالي تكلفة أمر الإصلاح:
                  </span>
                  <span className="text-[10px] text-primary/75 block">
                    صافي المستحق للكراج:
                  </span>
                  <span className="font-bold font-mono text-base text-primary">
                    {repairTotal !== undefined
                      ? `${repairTotal.toLocaleString("en-US")} ₪`
                      : "—"}
                  </span>
                </div>
              </div>
            </div>
          );
        })()}

        {activeOrder.statusHistory && activeOrder.statusHistory.length > 0 && (
          <div className="rounded-xl border border-border bg-surface p-4 space-y-3">
            <div className="flex items-center gap-2 border-b border-border/60 pb-2.5">
              <History className="h-4 w-4 text-primary" />
              <h4 className="font-bold text-sm text-text">
                سجل وتواريخ مراحل التصليح (Status History)
              </h4>
            </div>

            <div className="space-y-2">
              {activeOrder.statusHistory.map((item, idx) => {
                const conf = REPAIR_ORDER_STATUS_CONFIG[item.status];
                const formatted = formatExactTimestamp(item.at);

                return (
                  <div
                    key={idx}
                    className="flex flex-wrap items-center justify-between gap-2 p-2.5 rounded-lg border border-border/50 bg-surface-muted/20 text-xs"
                  >
                    <div className="flex items-center gap-2">
                      <span
                        className={`rounded-full px-2 py-0.5 text-[11px] font-bold border ${conf?.badgeBg} ${conf?.color} ${conf?.borderBg}`}
                      >
                        {conf?.labelAr || item.status}
                      </span>
                      {item.notes && (
                        <span className="text-muted-foreground text-xs">
                          «{item.notes}»
                        </span>
                      )}
                    </div>

                    <div className="flex items-center gap-2 text-muted-foreground font-mono text-[11px]">
                      {item.by && <span>بواسطة: {item.by}</span>}
                      <span>•</span>
                      <span>{formatted.fullReadable}</span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>

      <Modal
        isOpen={showUpdateModal}
        onClose={() => setShowUpdateModal(false)}
        title={
          <div className="flex items-center gap-2 text-primary" dir="rtl">
            <Clock className="h-5 w-5" />
            <span>تحديث حالة أمر الإصلاح ({activeOrder.orderNumber})</span>
          </div>
        }
        size="md"
      >
        <form
          onSubmit={handleUpdateSubmit}
          dir="rtl"
          className="space-y-4 text-text text-xs"
        >
          <div>
            <label className="block font-semibold mb-1 text-text">
              الحالة الجديدة المطلوبة:
            </label>
            <Select
              value={targetStatus}
              onChange={(e) => {
                setTargetStatus(e.target.value as RepairOrderStatus);
                setStatusError("");
              }}
              options={allowedNextStatuses.map((st) => ({
                value: st,
                label: `${REPAIR_ORDER_STATUS_CONFIG[st].labelAr} — ${REPAIR_ORDER_STATUS_CONFIG[st].descriptionAr}`,
              }))}
            />
          </div>

          <div>
            <label className="block font-semibold mb-1 text-text">
              ملاحظات الحالة:
              {(targetStatus === "CANCELLED" ||
                targetStatus === "SUPPLEMENT_REQUESTED") && (
                <span className="text-red-500 font-bold mr-1">
                  *(إلزامية من 10 إلى 300 حرف)
                </span>
              )}
            </label>
            <Textarea
              value={statusNotes}
              onChange={(e) => {
                setStatusNotes(e.target.value);
                setStatusError("");
              }}
              placeholder={
                targetStatus === "SUPPLEMENT_REQUESTED"
                  ? "وضح بالتفصيل سبب طلب الملحق والأضرار الجديدة المكتشفة..."
                  : targetStatus === "CANCELLED"
                  ? "وضح سبب إلغاء أمر الإصلاح..."
                  : "ملاحظات وتفاصيل إضافية (اختياري)..."
              }
              rows={3}
              className="text-xs"
            />
            {statusError && (
              <p className="mt-1 text-xs text-red-600 dark:text-red-400 font-medium">
                {statusError}
              </p>
            )}
          </div>

          <div className="flex items-center justify-between pt-3 border-t border-border">
            <Button
              type="button"
              variant="secondary"
              size="sm"
              onClick={() => setShowUpdateModal(false)}
              disabled={updating}
            >
              إلغاء
            </Button>
            <Button
              type="submit"
              variant="primary"
              size="sm"
              disabled={updating || !targetStatus}
              className="gap-1.5 shadow-sm"
            >
              {updating ? (
                <RefreshCw className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <CheckCircle2 className="h-3.5 w-3.5" />
              )}
              <span>{updating ? "جاري التحديث..." : "تأكيد وتثبيت الحالة"}</span>
            </Button>
          </div>
        </form>
      </Modal>
    </DetailSection>
  );
}
