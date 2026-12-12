import type {
  RepairOrder,
  RepairOrderStatus,
} from "../types/repair";

export const REPAIR_ORDER_STATUS_CONFIG: Record<
  RepairOrderStatus,
  {
    labelAr: string;
    descriptionAr: string;
    color: string;
    badgeBg: string;
    borderBg: string;
    order: number;
  }
> = {
  AUTHORIZED: {
    labelAr: "مصرّح به (أمر إصلاح)",
    descriptionAr: "تم إصدار أمر التوجيه للكراج وتخصيص الميزانية",
    color: "text-blue-700 dark:text-blue-300",
    badgeBg: "bg-blue-500/15",
    borderBg: "border-blue-500/25",
    order: 1,
  },
  IN_REPAIR: {
    labelAr: "قيد التصليح والسمكرة",
    descriptionAr: "المركبة داخل الكراج والعمل جاري على إصلاحها",
    color: "text-amber-700 dark:text-amber-300",
    badgeBg: "bg-amber-500/15",
    borderBg: "border-amber-500/25",
    order: 2,
  },
  SUPPLEMENT_REQUESTED: {
    labelAr: "طلب ملحق (أضرار إضافية)",
    descriptionAr: "الكراج طلب ملحق مالي لأضرار جديدة ظهرت أثناء الفك",
    color: "text-purple-700 dark:text-purple-300",
    badgeBg: "bg-purple-500/15",
    borderBg: "border-purple-500/25",
    order: 3,
  },
  READY: {
    labelAr: "جاهز للاستلام",
    descriptionAr: "اكتملت أعمال الإصلاح وفحص الجودة والمركبة جاهزة للتسليم",
    color: "text-cyan-700 dark:text-cyan-300",
    badgeBg: "bg-cyan-500/15",
    borderBg: "border-cyan-500/25",
    order: 4,
  },
  DELIVERED: {
    labelAr: "تم التسليم للعميل",
    descriptionAr: "تم تسليم المركبة للعميل وتوقيع براءة الذمة",
    color: "text-emerald-700 dark:text-emerald-300",
    badgeBg: "bg-emerald-500/15",
    borderBg: "border-emerald-500/25",
    order: 5,
  },
  CANCELLED: {
    labelAr: "أمر ملغي",
    descriptionAr: "تم إلغاء أمر الإصلاح لسبب قانوني أو تسوية خاصة",
    color: "text-red-700 dark:text-red-300",
    badgeBg: "bg-red-500/15",
    borderBg: "border-red-500/25",
    order: 0,
  },
};

export const STAGE_CONFIG = REPAIR_ORDER_STATUS_CONFIG;

export function getAllowedNextStatuses(
  currentStatus: RepairOrderStatus,
  userRole?: string,
): RepairOrderStatus[] {
  if (currentStatus === "DELIVERED" || currentStatus === "CANCELLED") {
    return [];
  }

  const role = (userRole || "").toUpperCase();
  const isSurveyor = role === "ADJUSTER" || role === "SURVEYOR";

  const allPossible: RepairOrderStatus[] = [
    "AUTHORIZED",
    "IN_REPAIR",
    "SUPPLEMENT_REQUESTED",
    "READY",
    "DELIVERED",
    "CANCELLED",
  ].filter((s) => s !== currentStatus) as RepairOrderStatus[];

  if (isSurveyor) {
    return allPossible.filter((s) =>
      ["IN_REPAIR", "SUPPLEMENT_REQUESTED", "READY"].includes(s),
    );
  }

  return allPossible;
}

export function validateStatusChangeNotes(
  status: RepairOrderStatus,
  notes?: string,
): { isValid: boolean; error?: string } {
  const trimmed = (notes || "").trim();

  if (status === "CANCELLED" || status === "SUPPLEMENT_REQUESTED") {
    if (!trimmed) {
      return {
        isValid: false,
        error: "يجب كتابة سبب أو ملاحظة توضيحية عند طلب ملحق أو إلغاء أمر الإصلاح.",
      };
    }
    if (trimmed.length < 10) {
      return {
        isValid: false,
        error: "الملاحظة يجب ألا تقل عن 10 أحرف للتوضيح.",
      };
    }
    if (trimmed.length > 300) {
      return {
        isValid: false,
        error: "الملاحظة يجب ألا تزيد عن 300 حرف.",
      };
    }
  }

  return { isValid: true };
}

export function extractRepairTimestamps(order?: RepairOrder | null): {
  entryTimestamp: string | null;
  exitTimestamp: string | null;
} {
  if (!order || !order.statusHistory || !Array.isArray(order.statusHistory)) {
    return { entryTimestamp: null, exitTimestamp: null };
  }

  const inRepairEntry = order.statusHistory.find(
    (h) => h.status === "IN_REPAIR",
  );

  const deliveredEntry = order.statusHistory.find(
    (h) => h.status === "DELIVERED",
  );

  return {
    entryTimestamp: inRepairEntry ? inRepairEntry.at : null,
    exitTimestamp: deliveredEntry ? deliveredEntry.at : null,
  };
}

export function formatExactTimestamp(isoString: string | null | undefined): {
  datePart: string;
  timePart: string;
  fullReadable: string;
} {
  if (!isoString) {
    return {
      datePart: "—",
      timePart: "—",
      fullReadable: "غير محدد",
    };
  }

  try {
    const d = new Date(isoString);
    if (isNaN(d.getTime())) {
      return { datePart: "—", timePart: "—", fullReadable: "تاريخ غير صالح" };
    }

    const datePart = d.toLocaleDateString("ar-EG", {
      year: "numeric",
      month: "long",
      day: "numeric",
    });

    const timePart = d.toLocaleTimeString("ar-EG", {
      hour: "2-digit",
      minute: "2-digit",
      hour12: true,
    });

    return {
      datePart,
      timePart,
      fullReadable: `${datePart} — الساعة ${timePart}`,
    };
  } catch {
    return { datePart: "—", timePart: "—", fullReadable: "—" };
  }
}

export function calculateTurnaroundDuration(
  startIso: string | null | undefined,
  endIso?: string | null | undefined,
): string {
  if (!startIso) return "بانتظار الدخول";

  const start = new Date(startIso).getTime();
  const end = endIso ? new Date(endIso).getTime() : Date.now();

  const diffMs = Math.max(0, end - start);
  const diffHours = Math.floor(diffMs / (1000 * 60 * 60));
  const days = Math.floor(diffHours / 24);
  const remainingHours = diffHours % 24;

  if (days === 0 && remainingHours === 0) {
    return "أقل من ساعة";
  }

  if (days === 0) {
    return `${remainingHours} ساعة`;
  }

  if (remainingHours === 0) {
    return `${days} ${days === 1 ? "يوم" : days === 2 ? "يومان" : "أيام"}`;
  }

  return `${days} ${days === 1 ? "يوم" : "أيام"} و ${remainingHours} ساعة`;
}
