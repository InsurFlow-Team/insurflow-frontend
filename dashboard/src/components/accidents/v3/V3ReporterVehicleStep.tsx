import { Car, UserRound } from "lucide-react";
import VehiclePolicyDiscovery from "../vehicles/VehiclePolicyDiscovery";
import type { AccidentIntakeDraft, AccidentIntakeDraftUpdates, AccidentVehicleDraftUpdates } from "../../../types/accidents";
import { useTranslation } from "../../../i18n/context";

interface Props {
  draft: AccidentIntakeDraft;
  onDraftChange: (updates: AccidentIntakeDraftUpdates) => void;
  onUpdateVehicle: (clientId: string, updates: AccidentVehicleDraftUpdates) => void;
}

export default function V3ReporterVehicleStep({ draft, onDraftChange, onUpdateVehicle }: Props) {
  const { locale } = useTranslation();
  const L = (en: string, ar: string) => locale === "ar" ? ar : en;
  const vehicle = draft.vehicles[0];
  if (!vehicle) return null;
  const linked = Boolean(vehicle.vehicleId);

  return <div className="space-y-5">
    <section className="v3-lookup-panel rounded-2xl p-5 space-y-4">
      <div className="flex items-center gap-2"><UserRound className="h-5 w-5 text-primary"/><div><p className="v3-eyebrow">Reporter</p><h2 className="font-bold text-text">{L("Reporter capacity", "صفة المبلّغ")}</h2></div></div>
      <select aria-label={L("Reporter capacity", "صفة المبلّغ")} value={draft.reporterCapacity ?? ""} onChange={(event) => onDraftChange({ reporterCapacity: (event.target.value || null) as AccidentIntakeDraft["reporterCapacity"] })} className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm">
        <option value="">{L("Select reporting capacity", "اختر صفة المبلّغ")}</option>
        <option value="POLICYHOLDER">{L("Policyholder / authorized representative", "حامل الوثيقة / ممثل مفوض")}</option>
        <option value="DRIVER_AT_TIME">{L("Driver at time of accident", "السائق وقت الحادث")}</option>
        <option value="OTHER_PARTY">{L("Other party", "طرف آخر")}</option>
        <option value="EYEWITNESS">{L("Eyewitness", "شاهد عيان")}</option>
      </select>
      <p className="text-xs text-text-muted">{L("You will select the actual reporting person from the recorded people in the vehicles and people step.", "ستختار الشخص المبلّغ الفعلي من الأشخاص المسجلين في خطوة المركبات والأشخاص.")}</p>
    </section>
    <section className="v3-lookup-panel rounded-2xl p-5 space-y-4">
      <div className="flex items-center gap-2"><Car className="h-5 w-5 text-primary"/><div><p className="v3-eyebrow">Vehicle</p><h2 className="font-bold text-text">{L("Insured vehicle lookup", "البحث عن المركبة المؤمّنة")}</h2></div></div>
      <VehiclePolicyDiscovery plateNumber={vehicle.plateNumber} onPlateChange={(plateNumber) => onUpdateVehicle(vehicle.clientId, { plateNumber, vehicleId: null, policyId: null, customerId: null, registryCustomer: null, verifiedPolicy: null, lookupStatus: "idle", role: "INSURED" })} plateLabel={{ en: "Primary vehicle plate", ar: "لوحة المركبة الأساسية" }} actionLabel={{ en: "Search company records", ar: "بحث سجلات الشركة" }} onFound={(data) => onUpdateVehicle(vehicle.clientId, { role: "INSURED", plateNumber: data.vehicle.plateNumber, vehicleId: data.vehicle.id, policyId: null, customerId: data.customer?.id ?? null, make: data.vehicle.make, model: data.vehicle.model, year: String(data.vehicle.year), color: data.vehicle.color, lookupStatus: "found", verifiedPolicy: null, registryCustomer: data.customer ? { customerId: data.customer.id, fullName: data.customer.fullName, phone: data.customer.phone, source: "VEHICLE_LOOKUP" } : null })} onUnavailable={() => onUpdateVehicle(vehicle.clientId, { role: "INSURED", lookupStatus: "unavailable", vehicleId: null, policyId: null, customerId: null, registryCustomer: null })}/>
      {linked ? <p className="rounded-lg bg-emerald-500/10 p-3 text-xs text-emerald-800">{L("This insured vehicle is linked to the company registry. Policies above are informational; a policy is selected only when opening a claim.", "تم ربط المركبة المؤمّنة بسجل الشركة. الوثائق أعلاه معلوماتية؛ اختيار الوثيقة يتم فقط عند فتح مطالبة.")}</p> : <p className="rounded-lg bg-amber-500/10 p-3 text-xs text-amber-900">{L("You can register the incident without a company vehicle link. Opening an own-damage claim later requires an insured vehicle linked to company records.", "يمكنك تسجيل الحادث دون ربط مركبة الشركة. فتح مطالبة أضرار للمركبة لاحقاً يتطلب مركبة مؤمّنة مرتبطة بسجلات الشركة.")}</p>}
    </section>
  </div>;
}
