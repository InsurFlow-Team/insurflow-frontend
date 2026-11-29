import { useEffect, useRef, useState } from "react";
import { Search } from "lucide-react";
import Button from "../../ui/Button";
import Input from "../../ui/Input";
import FormField from "../../ui/FormField";
import { lookupVehicleByPlate } from "../../../api/vehicleLookup.service";
import { useTranslation } from "../../../i18n/context";
import type { VehicleLookupData, VehicleLookupPolicy } from "../../../types";

export interface VehiclePolicyDiscoveryProps {
  plateNumber: string;
  onPlateChange: (plateNumber: string) => void;
  plateLabel?: { en: string; ar: string };
  onFound?: (data: VehicleLookupData) => void;
  onUnavailable?: () => void;
  onSelect?: (policy: VehicleLookupPolicy, canonicalPlate: string) => void;
  selectedPolicyNumber?: string | null;
  verifiedPolicyNumber?: string | null;
  actionLabel?: { en: string; ar: string };
}

/** Displays only records returned by the read-only vehicle lookup endpoint. */
export default function VehiclePolicyDiscovery({ plateNumber, onPlateChange, plateLabel, onFound, onUnavailable, onSelect, selectedPolicyNumber, verifiedPolicyNumber, actionLabel }: VehiclePolicyDiscoveryProps) {
  const { locale } = useTranslation();
  const L = (en: string, ar: string) => locale === "ar" ? ar : en;
  const [data, setData] = useState<VehicleLookupData | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const generation = useRef(0);
  const canonicalPlate = useRef<string | null>(null);
  useEffect(() => {
    if (canonicalPlate.current === plateNumber) return;
    canonicalPlate.current = null;
    generation.current += 1;
    setData(null);
    setError(null);
    setLoading(false);
  }, [plateNumber]);
  const search = async () => {
    const plate = plateNumber.trim();
    if (!plate) return;
    const request = ++generation.current;
    setLoading(true); setError(null); setData(null);
    try {
      const result = await lookupVehicleByPlate(plate);
      if (request !== generation.current) return;
      canonicalPlate.current = result.vehicle.plateNumber;
      setData(result); onFound?.(result);
    } catch {
      if (request !== generation.current) return;
      onUnavailable?.();
      setError(L("Vehicle record lookup is unavailable. You may continue with manual vehicle details.", "تعذر استعلام سجل المركبة. يمكنك متابعة إدخال بيانات المركبة يدوياً."));
    } finally { if (request === generation.current) setLoading(false); }
  };
  const policies = data ? [data.policies.compulsory, data.policies.complementary].filter((p): p is VehicleLookupPolicy => Boolean(p)) : [];
  const policyKindLabel = (kind: VehicleLookupPolicy["policyKind"]) => kind === "UNIFIED_COMPULSORY" ? L("Unified compulsory insurance", "تأمين إلزامي موحد") : L("Complementary comprehensive insurance", "تأمين تكميلي شامل");
  const statusLabel = (status: string) => status === "ACTIVE" ? L("Active", "سارية") : status === "EXPIRED" ? L("Expired", "منتهية") : status;
  return <section className="rounded-xl border border-primary/20 bg-primary/[0.03] p-3 space-y-3">
    <FormField label={L(plateLabel?.en ?? "Vehicle plate", plateLabel?.ar ?? "رقم لوحة المركبة")}>
      <Input value={plateNumber} onChange={(event) => onPlateChange(event.target.value)} placeholder="1-1000-H" className="font-mono" dir="ltr" />
    </FormField>
    <div className="flex items-center justify-between gap-2"><span className="text-xs font-semibold">{L("Company vehicle records", "سجلات المركبة لدى الشركة")}</span><Button type="button" size="sm" variant="secondary" disabled={loading || !plateNumber.trim()} onClick={() => void search()}><Search className="h-3.5 w-3.5" /> {loading ? L("Searching", "جارٍ البحث") : L(actionLabel?.en ?? "Search records", actionLabel?.ar ?? "بحث السجلات")}</Button></div>
    {error && <p role="alert" className="text-xs text-destructive">{error}</p>}
    {data && <div className="space-y-2 text-xs"><p className="font-bold text-emerald-800 dark:text-emerald-200">{L("Vehicle is registered with our company", "المركبة مسجلة لدى شركتنا")}</p>
      <p><bdi dir="ltr" className="font-mono">{data.vehicle.plateNumber}</bdi> · {data.vehicle.make} {data.vehicle.model} · {data.vehicle.year}</p>
      {data.customer && <p>{L("Customer", "العميل")}: {data.customer.fullName}</p>}
      {!data.customer && <p className="text-muted-foreground">{L("No customer record returned.", "لم يتم إرجاع سجل عميل.")}</p>}
      {data.warnings.map((warning, i) => <p key={`${warning.code}-${i}`} className="text-amber-700">{warning.code}{warning.details ? `: ${warning.details}` : ""}</p>)}
      {!policies.length && <p className="text-muted-foreground">{L("No company policy records were returned.", "لم يتم إرجاع وثائق للشركة.")}</p>}
      {policies.map((policy) => {
        const selected = policy.policyNumber === selectedPolicyNumber;
        const verified = policy.policyNumber === verifiedPolicyNumber;
        return <div key={policy.id} className={`rounded-lg border p-2 flex flex-wrap items-center justify-between gap-2 ${selected ? "border-primary/40 bg-primary/5" : "border-border bg-surface"}`}><span><bdi dir="ltr" className="font-mono">{policy.policyNumber}</bdi> · {policyKindLabel(policy.policyKind)} · {statusLabel(policy.status)} · {policy.startDate} — {policy.expiryDate}</span>{onSelect && (verified ? <span className="text-xs font-semibold text-emerald-700">{L("Verified", "تم التحقق")}</span> : <Button type="button" size="sm" variant={selected ? "secondary" : "primary"} onClick={() => onSelect(policy, data.vehicle.plateNumber)}>{selected ? L("Verify again", "إعادة التحقق") : selectedPolicyNumber ? L("Choose another policy", "اختيار وثيقة أخرى") : L("Select and verify", "اختيار والتحقق")}</Button>)}</div>;
      })}
    </div>}
  </section>;
}
