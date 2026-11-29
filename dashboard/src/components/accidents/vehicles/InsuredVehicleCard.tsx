import { ShieldCheck, CheckCircle2, Car } from "lucide-react";
import FormField from "../../ui/FormField";
import Input from "../../ui/Input";
import type {
  AccidentVehicleDraft,
  AccidentVehicleDraftUpdates,
} from "../../../types/accidents";

interface InsuredVehicleCardProps {
  vehicle: AccidentVehicleDraft;
  index: number;
  onUpdate: (updates: AccidentVehicleDraftUpdates) => void;
}

export default function InsuredVehicleCard({
  vehicle,
  index,
  onUpdate,
}: InsuredVehicleCardProps) {
  const linked = Boolean(vehicle.vehicleId);
  return (
    <div className="rounded-xl border border-emerald-500/25 bg-emerald-500/[0.02] p-4.5 space-y-4 shadow-2xs transition-all">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border/60 pb-3">
        <div className="flex items-center gap-2.5">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-500/15 text-emerald-600 dark:text-emerald-400">
            <Car className="h-4 w-4" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h4 className="text-sm font-bold text-text">
                المركبة {index}: المركبة الأساسية
              </h4>
              <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${linked ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300" : "bg-amber-500/15 text-amber-800 dark:text-amber-200"}`}>
                <ShieldCheck className="h-3 w-3" />
                {linked ? "مرتبطة بسجل الشركة" : "غير مرتبطة بسجل الشركة"}
              </span>
            </div>
            <p className="text-xs text-muted-foreground">
              {linked
                ? "بيانات المركبة مرتبطة بسجل الشركة. تبقى الوثائق المكتشفة معلوماتية حتى فتح مطالبة مستقلة."
                : "لا يوجد ربط لسجل الشركة. يمكن حفظ الحادث، لكن لا يمكن فتح مطالبة أضرار على هذه المركبة حتى يتم ربطها."}
            </p>
          </div>
        </div>

        <span className={`inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs font-medium ${linked ? "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400" : "bg-amber-500/10 text-amber-800 dark:text-amber-200"}`}>
          <CheckCircle2 className="h-3.5 w-3.5" />
          {linked ? "معتمدة من السجلات" : "بانتظار الربط"}
        </span>
      </div>

      {/* Vehicle Specs Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
        <FormField label="رقم اللوحة" htmlFor={`plate-${vehicle.clientId}`}>
          <Input
            id={`plate-${vehicle.clientId}`}
            type="text"
            value={vehicle.plateNumber}
            readOnly
            dir="ltr"
            className="bg-surface-muted/60 font-mono font-bold text-text cursor-default"
          />
        </FormField>

        <FormField label="الشركة الصانعة" htmlFor={`make-${vehicle.clientId}`}>
          <Input
            id={`make-${vehicle.clientId}`}
            type="text"
            value={vehicle.make}
            readOnly
            className="bg-surface-muted/60 font-medium text-text cursor-default"
          />
        </FormField>

        <FormField label="الطراز" htmlFor={`model-${vehicle.clientId}`}>
          <Input
            id={`model-${vehicle.clientId}`}
            type="text"
            value={vehicle.model}
            readOnly
            className="bg-surface-muted/60 font-medium text-text cursor-default"
          />
        </FormField>

        <FormField label="سنة الصنع" htmlFor={`year-${vehicle.clientId}`}>
          <Input
            id={`year-${vehicle.clientId}`}
            type="text"
            value={vehicle.year}
            readOnly
            className="bg-surface-muted/60 font-medium text-text cursor-default"
          />
        </FormField>

        <FormField label="اللون" htmlFor={`color-${vehicle.clientId}`}>
          <Input
            id={`color-${vehicle.clientId}`}
            type="text"
            value={vehicle.color}
            onChange={(e) => onUpdate({ color: e.target.value })}
            placeholder="مثال: أبيض"
            className="font-medium text-text"
          />
        </FormField>
      </div>

      {/* Reassurance Banner */}
      <div className="rounded-lg bg-surface/80 border border-emerald-500/20 px-3 py-2 flex items-center justify-between text-xs text-muted-foreground">
        <span className="flex items-center gap-1.5">
          <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" />
          <span>
            تم استيراد مواصفات المركبة من سجل المركبات لدى الشركة.
          </span>
        </span>
        <span className="text-[11px] text-text-muted hidden sm:inline">
          ربط سجل المركبة
        </span>
      </div>
    </div>
  );
}
