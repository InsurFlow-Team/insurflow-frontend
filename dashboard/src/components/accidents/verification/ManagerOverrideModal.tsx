import { useState } from "react";
import { UserCheck, ShieldAlert, Send, Building2 } from "lucide-react";
import Modal from "../../ui/Modal";
import Button from "../../ui/Button";
import Input from "../../ui/Input";
import Select from "../../ui/Select";
import Textarea from "../../ui/Textarea";

export type OverrideReasonType =
  | "RENEWAL_GRACE_PERIOD"
  | "FLEET_COMMERCIAL_ACCOUNT"
  | "OTHER_MANAGERIAL";

export interface OverrideRequestData {
  reasonType: OverrideReasonType;
  fleetAccount?: string;
  justification: string;
}

export interface ManagerOverrideModalProps {
  isOpen: boolean;
  onClose: () => void;
  plateNumber: string;
  incidentDate: string;
  onConfirm: (data: OverrideRequestData) => void;
}

export default function ManagerOverrideModal({
  isOpen,
  onClose,
  plateNumber,
  incidentDate,
  onConfirm,
}: ManagerOverrideModalProps) {
  const [reasonType, setReasonType] =
    useState<OverrideReasonType>("RENEWAL_GRACE_PERIOD");
  const [fleetAccount, setFleetAccount] = useState("");
  const [justification, setJustification] = useState("");

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!justification.trim()) return;

    onConfirm({
      reasonType,
      fleetAccount: fleetAccount.trim() || undefined,
      justification: justification.trim(),
    });
  };

  const reasonOptions = [
    {
      value: "RENEWAL_GRACE_PERIOD",
      label: "فترة سماح تجديد نظامية (سداد خلال المهلة الممنوحة)",
    },
    {
      value: "FLEET_COMMERCIAL_ACCOUNT",
      label: "حساب أسطول تجاري / شركات (اتفاقية دفع آجل)",
    },
    {
      value: "OTHER_MANAGERIAL",
      label: "استثناء إداري خاص من مدير عام المطالبات",
    },
  ];

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={
        <div className="flex items-center gap-2 text-amber-600 dark:text-amber-400" dir="rtl">
          <UserCheck className="h-5 w-5" />
          <span>رفع طلب استثناء وتجاوز إداري (حوكمة وتدقيق)</span>
        </div>
      }
      size="lg"
    >
      <form onSubmit={handleSubmit} dir="rtl" className="space-y-4 text-text">
        {/* Governance warning */}
        <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-3 text-xs text-amber-950 dark:text-amber-100 flex items-start gap-2.5">
          <ShieldAlert className="h-5 w-5 shrink-0 text-amber-600 dark:text-amber-400 mt-0.5" />
          <div className="space-y-1">
            <span className="font-bold block">إجراءات الحوكمة وفصل المهام:</span>
            <p className="leading-relaxed text-[11px] opacity-90">
              كموظف مطالبات، لا تملك صلاحية التجاوز المباشر. يتم توجيه هذا الطلب إلى مدير عام المطالبات للبت فيه واعتماده نظامياً.
            </p>
          </div>
        </div>

        {/* Claim Reference metadata */}
        <div className="grid grid-cols-2 gap-2 text-xs bg-surface-muted/50 p-2.5 rounded-lg border border-border">
          <div>
            <span className="text-muted-foreground block text-[11px]">رقم لوحة المركبة:</span>
            <span className="font-semibold text-text font-mono">{plateNumber || "—"}</span>
          </div>
          <div>
            <span className="text-muted-foreground block text-[11px]">تاريخ وقوع الحادث:</span>
            <span className="font-semibold text-text font-mono">{incidentDate || "—"}</span>
          </div>
        </div>

        {/* Reason Type Selector */}
        <div>
          <label className="block text-xs font-medium mb-1.5 text-text">
            سبب طلب الاستثناء والتجاوز <span className="text-red-500">*</span>:
          </label>
          <Select
            value={reasonType}
            onChange={(e) => setReasonType(e.target.value as OverrideReasonType)}
            options={reasonOptions}
          />
        </div>

        {/* Conditional inputs for Fleet account */}
        {reasonType === "FLEET_COMMERCIAL_ACCOUNT" && (
          <div className="rounded-xl border border-border bg-surface-muted/40 p-3 space-y-2">
            <div className="flex items-center gap-1.5 text-xs font-semibold text-text">
              <Building2 className="h-4 w-4" />
              <span>بيانات حساب الأسطول أو الشركة:</span>
            </div>
            <div>
              <label className="block text-[11px] font-medium mb-1 text-muted-foreground">
                اسم الشركة أو رقم العقد التجاري:
              </label>
              <Input
                value={fleetAccount}
                onChange={(e) => setFleetAccount(e.target.value)}
                placeholder="مثال: شركة النقل السريع - عقد تجاري رقم 4022"
                className="text-xs"
              />
            </div>
          </div>
        )}

        {/* Detailed justification */}
        <div>
          <label className="block text-xs font-medium mb-1.5 text-text">
            مبررات وتفاصيل طلب الاستثناء <span className="text-red-500">*</span>:
          </label>
          <Textarea
            required
            rows={3}
            value={justification}
            onChange={(e) => setJustification(e.target.value)}
            placeholder="اذكر بالتفصيل مبررات التجاوز الإداري وحيثيات الحالة لعرضها على مدير الدائرة..."
          />
        </div>

        {/* Actions */}
        <div className="flex items-center justify-between pt-2 border-t border-border">
          <span className="text-xs text-muted-foreground">
            مسار التوجيه: إدارة المطالبات المركزية
          </span>
          <div className="flex items-center gap-2">
            <Button type="button" variant="secondary" onClick={onClose}>
              إلغاء
            </Button>
            <Button
              type="submit"
              variant="primary"
              disabled={!justification.trim()}
              className="gap-1.5 shadow-sm"
            >
              <Send className="h-4 w-4" />
              <span>إرسال الطلب للاعتماد الإداري</span>
            </Button>
          </div>
        </div>
      </form>
    </Modal>
  );
}
