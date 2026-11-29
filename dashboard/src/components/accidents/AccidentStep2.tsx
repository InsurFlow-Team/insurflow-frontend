import { useEffect, useState } from "react";
import { useTranslation } from "../../i18n/context";
import { Car, Users, Building2, ChevronDown, ChevronUp, Plus } from "lucide-react";
import Button from "../ui/Button";
import AccidentVehiclesSection from "./AccidentVehiclesSection";
import AccidentVehicleCard from "./AccidentVehicleCard";
import AccidentPartyCard from "./parties/AccidentPartyCard";
import DamagedPropertyCard from "./properties/DamagedPropertyCard";
import { getDuplicatePlateClientIds } from "../../utils/intakeVehicles";
import { isCompatibleReporter, reporterCompatibilityReason } from "../../utils/reporter";
import type {
  AccidentIntakeDraft,
  AccidentIntakeDraftUpdates,
  AccidentVehicleDraftUpdates,
  AccidentPartyDraft,
  AccidentPartyRole,
  AccidentDamagedPropertyDraft,
  AccidentVehicleLookupStatus,
} from "../../types/accidents";
import type { PolicyVerificationResponse } from "../../types";

type LookupFailureStatus = Extract<
  AccidentVehicleLookupStatus,
  "notFound" | "ambiguous" | "unavailable"
>;

interface AccidentStep2Props {
  visualVariant?: "default" | "v3";
  draft: AccidentIntakeDraft;
  onDraftChange?: (updates: AccidentIntakeDraftUpdates) => void;
  onAddVehicle?: () => string | void;
  onUpdateVehicle?: (clientId: string, updates: AccidentVehicleDraftUpdates) => void;
  onRemoveVehicle?: (clientId: string) => void;
  onBeginLookup?: (clientId: string) => void;
  onLookupResult?: (
    clientId: string,
    response: PolicyVerificationResponse,
  ) => void;
  onLookupFailure?: (
    clientId: string,
    status: LookupFailureStatus,
  ) => void;
  onSetInsuredVehicle?: (clientId: string | null) => void;
  onSetVerifiedPolicy?: (
    verifiedPolicy: PolicyVerificationResponse | null,
  ) => void;
  onAddParty: (role?: AccidentPartyRole, vehicleClientId?: string) => string | void;
  onAddRegisteredParty?: (vehicleClientId: string) => string | void;
  onUpdateParty: (
    clientId: string,
    updates: Partial<Omit<AccidentPartyDraft, "clientId">>,
  ) => void;
  onRemoveParty: (clientId: string) => void;
  onAddDamagedProperty: () => void;
  onUpdateDamagedProperty: (
    clientId: string,
    updates: Partial<Omit<AccidentDamagedPropertyDraft, "clientId">>,
  ) => void;
  onRemoveDamagedProperty: (clientId: string) => void;
  onEditReporterStep?: () => void;
}

export default function AccidentStep2({
  visualVariant = "default",
  draft,
  onDraftChange,
  onAddVehicle,
  onUpdateVehicle,
  onRemoveVehicle,
  onBeginLookup,
  onLookupResult,
  onLookupFailure,
  onAddParty,
  onAddRegisteredParty,
  onUpdateParty,
  onRemoveParty,
  onAddDamagedProperty,
  onUpdateDamagedProperty,
  onRemoveDamagedProperty,
  onEditReporterStep,
}: AccidentStep2Props) {
  const { locale, dir } = useTranslation();
  const isAr = locale === "ar";
  const L = (en: string, ar: string) => (isAr ? ar : en);
  const [showProperties, setShowProperties] = useState(
    draft.damagedProperties.length > 0,
  );
  const [pendingFocus, setPendingFocus] = useState<{ kind: "vehicle" | "party"; clientId: string } | null>(null);

  const vehicleOptions = draft.vehicles.map((vehicle, index) => ({
    value: vehicle.clientId,
    label:
      vehicle.plateNumber.trim() || `${L("Vehicle", "مركبة")} ${index + 1}`,
  }));
  const isV3 = visualVariant === "v3";
  const duplicatePlates = getDuplicatePlateClientIds(draft.vehicles);
  const compatibleReporters = draft.parties.filter((party) => isCompatibleReporter(party, draft.vehicles, draft.reporterCapacity));
  const selectedReporterIsCompatible = Boolean(draft.reporterPartyClientId && compatibleReporters.some((party) => party.clientId === draft.reporterPartyClientId));
  const reporterCapacityLabel = draft.reporterCapacity === "POLICYHOLDER" ? L("Policyholder / authorized representative", "حامل الوثيقة / ممثل مفوض") : draft.reporterCapacity === "DRIVER_AT_TIME" ? L("Driver at time of accident", "السائق وقت الحادث") : draft.reporterCapacity === "OTHER_PARTY" ? L("Other involved person", "شخص آخر مشارك") : draft.reporterCapacity === "EYEWITNESS" ? L("Eyewitness", "شاهد عيان") : "—";

  useEffect(() => {
    if (draft.reporterPartyClientId && !selectedReporterIsCompatible) onDraftChange?.({ reporterPartyClientId: null });
  }, [draft.reporterPartyClientId, onDraftChange, selectedReporterIsCompatible]);

  useEffect(() => {
    if (!pendingFocus) return;
    const card = document.getElementById(`${pendingFocus.kind}-card-${pendingFocus.clientId}`);
    const control = document.getElementById(pendingFocus.kind === "vehicle" ? `plate-${pendingFocus.clientId}` : `party-role-${pendingFocus.clientId}`) as HTMLElement | null;
    if (!card || !control) return;
    const reducedMotion = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    card.scrollIntoView({ behavior: reducedMotion ? "auto" : "smooth", block: "center" });
    control.focus();
    setPendingFocus(null);
  }, [draft.vehicles, draft.parties, pendingFocus]);

  if (isV3) return (
    <div className="space-y-6" dir={dir} id="v3-vehicles-section">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div><p className="v3-eyebrow">Vehicle-centred record</p><h3 className="text-lg font-bold text-text">{L("Vehicles and associated people", "المركبات والأشخاص المرتبطون")}</h3><p className="mt-1 text-sm text-text-muted">{L("Record each vehicle and the people associated with it. Drivers and owners are distinct people.", "سجّل كل مركبة والأشخاص المرتبطين بها. السائق والمالك شخصان ودوران مستقلان.")}</p></div>
        <Button type="button" variant="primary" onClick={() => { onDraftChange?.({ vehicleInvolvement: "MULTI_VEHICLE" }); const clientId = onAddVehicle?.(); if (clientId) setPendingFocus({ kind: "vehicle", clientId }); }} className="gap-1.5"><Plus className="h-4 w-4" />{L("Add another vehicle", "إضافة مركبة أخرى")}</Button>
      </div>
      <section className="rounded-xl border border-info-border bg-info-bg p-4 text-sm"><div className="flex flex-wrap items-center justify-between gap-3"><div><p className="font-semibold">{L("Reporting capacity", "صفة المبلّغ")}: {reporterCapacityLabel}</p><p className="mt-1 text-xs text-text-muted">{L("Set in step 1 and shown here for reference.", "تم تحديدها في الخطوة الأولى وتعرض هنا للرجوع إليها.")}</p></div><Button type="button" size="sm" variant="secondary" onClick={onEditReporterStep}>{L("Edit step 1", "تعديل الخطوة الأولى")}</Button></div>{draft.reporterCapacity && draft.parties.filter((party) => !isCompatibleReporter(party, draft.vehicles, draft.reporterCapacity)).map((party) => <p key={party.clientId} className="mt-2 text-xs text-amber-800">{party.fullName || L("Unnamed person", "شخص دون اسم")}: {reporterCompatibilityReason(party, draft.vehicles, draft.reporterCapacity, locale)}</p>)}</section>
      {draft.vehicles.map((vehicle, index) => {
        const people = draft.parties.filter((party) => party.vehicleClientId === vehicle.clientId);
        const registeredCustomer = vehicle.registryCustomer ?? (vehicle.verifiedPolicy?.customer ? { customerId: vehicle.verifiedPolicy.customer.id, fullName: vehicle.verifiedPolicy.customer.fullName, phone: vehicle.verifiedPolicy.customer.phone, source: "POLICY_VERIFICATION" as const } : vehicle.clientId === draft.insuredVehicleClientId && draft.verifiedPolicy?.customer ? { customerId: draft.verifiedPolicy.customer.id, fullName: draft.verifiedPolicy.customer.fullName, phone: draft.verifiedPolicy.customer.phone, source: "POLICY_VERIFICATION" as const } : null);
        const registeredAlreadyAdded = Boolean(registeredCustomer && people.some((party) => party.registryCustomerId === registeredCustomer.customerId));
        const addPerson = (registered = false) => { const clientId = registered ? onAddRegisteredParty?.(vehicle.clientId) : onAddParty("OTHER", vehicle.clientId); if (clientId) setPendingFocus({ kind: "party", clientId }); };
        return <section id={`vehicle-card-${vehicle.clientId}`} key={vehicle.clientId} className="v3-lookup-panel scroll-mt-24 rounded-2xl p-5 space-y-4"><header className="flex flex-wrap items-center justify-between gap-3 border-b border-border pb-3"><div><p className="v3-eyebrow">{index === 0 ? L("Insured vehicle", "المركبة المؤمّنة") : L("Other involved vehicle", "مركبة أخرى مشتركة")}</p><p className="font-bold text-text"><bdi dir="ltr">{vehicle.plateNumber || `${L("Vehicle", "مركبة")} ${index + 1}`}</bdi></p></div><span className="v3-status v3-status-pending">{vehicle.role === "INSURED" || index === 0 ? L("Insured", "مؤمّنة") : L("Third party", "طرف ثالث")}</span></header><AccidentVehicleCard vehicle={vehicle} index={index + 1} canRemove={draft.vehicles.length > 1} isDuplicatePlate={duplicatePlates.has(vehicle.clientId)} incidentDate={draft.incidentDate} visualVariant="v3" onUpdate={(updates) => onUpdateVehicle?.(vehicle.clientId, updates)} onRemove={() => onRemoveVehicle?.(vehicle.clientId)} onBeginLookup={onBeginLookup} onLookupResult={onLookupResult} onLookupFailure={onLookupFailure} /><div className="border-t border-border pt-4 space-y-3"><div className="flex flex-wrap items-center justify-between gap-2"><div><h4 className="text-sm font-bold text-text">{L("Associated people", "الأشخاص المرتبطون")}</h4><p className="text-xs text-text-muted">{L("People added here are linked to this vehicle. Reassignment is available from their edit action.", "الأشخاص المضافون هنا مرتبطون بهذه المركبة. تتاح إعادة الربط من إجراء التعديل.")}</p></div><div className="flex flex-wrap gap-2"><Button type="button" variant="secondary" size="sm" onClick={() => addPerson()}>{L("Add person to this vehicle", "إضافة شخص لهذه المركبة")}</Button>{registeredCustomer && <Button type="button" variant="secondary" size="sm" disabled={registeredAlreadyAdded} onClick={() => addPerson(true)}>{registeredAlreadyAdded ? L("Registered person already added", "تمت إضافة الشخص المسجل") : L("Add registered person", "إضافة الشخص المسجل")}</Button>}</div></div>{registeredCustomer && <p className="text-xs text-text-muted">{L("Registered customer data: name and phone only. Confirm any accident role manually.", "بيانات العميل المسجل: الاسم والهاتف فقط. أكّد أي دور في الحادث يدوياً.")}</p>}{people.length ? people.map((party) => <AccidentPartyCard key={party.clientId} party={party} vehicleOptions={vehicleOptions} contextualVehicleClientId={vehicle.clientId} onUpdate={(updates) => onUpdateParty(party.clientId, updates)} onRemove={() => onRemoveParty(party.clientId)} />) : <p className="rounded-lg border border-dashed border-border p-3 text-xs text-text-muted">{L("No one is associated with this vehicle yet.", "لا يوجد أشخاص مرتبطون بهذه المركبة بعد.")}</p>}</div></section>;
      })}
      <section className="v3-lookup-panel rounded-2xl p-5 space-y-3"><div className="flex flex-wrap items-center justify-between gap-3"><div><p className="v3-eyebrow">Other people</p><h4 className="font-bold text-text">{L("Witnesses and people not tied to a vehicle", "الشهود والأشخاص غير المرتبطين بمركبة")}</h4></div><Button type="button" variant="secondary" size="sm" onClick={() => { const clientId = onAddParty("WITNESS", ""); if (clientId) setPendingFocus({ kind: "party", clientId }); }}>{L("Add witness or other person", "إضافة شاهد أو شخص آخر")}</Button></div>{draft.parties.filter((party) => !party.vehicleClientId || !draft.vehicles.some((vehicle) => vehicle.clientId === party.vehicleClientId)).map((party) => <AccidentPartyCard key={party.clientId} party={party} vehicleOptions={vehicleOptions} onUpdate={(updates) => onUpdateParty(party.clientId, updates)} onRemove={() => onRemoveParty(party.clientId)} />)}</section>
      <section className="v3-lookup-panel rounded-2xl p-5 space-y-3"><p className="v3-eyebrow">Reporter</p><h4 className="font-bold text-text">{L("Actual reporting person", "الشخص المبلّغ الفعلي")}</h4><p className="text-xs text-text-muted">{L("Select an existing compatible person. Reporter identity is saved with the incident and cannot be changed later.", "اختر شخصاً متوافقاً موجوداً. تُحفظ هوية المبلّغ مع الحادث ولا يمكن تغييرها لاحقاً.")}</p><div className="grid gap-3 sm:grid-cols-2"><select aria-label={L("Reporter", "المبلّغ")} disabled={!draft.reporterCapacity} value={selectedReporterIsCompatible ? draft.reporterPartyClientId ?? "" : ""} onChange={(event) => onDraftChange?.({ reporterPartyClientId: event.target.value || null })} className="rounded-lg border border-border bg-background px-3 py-2 text-sm"><option value="">{draft.reporterCapacity ? L("Select compatible person", "اختر شخصاً متوافقاً") : L("Select capacity first", "اختر الصفة أولاً")}</option>{compatibleReporters.map((party) => <option key={party.clientId} value={party.clientId}>{party.fullName || L("Unnamed person", "شخص دون اسم")} — {party.role}</option>)}</select><select aria-label={L("Reporter capacity", "صفة المبلّغ")} value={draft.reporterCapacity ?? ""} disabled className="rounded-lg border border-border bg-background px-3 py-2 text-sm"><option value="">{L("Select capacity", "اختر الصفة")}</option><option value="POLICYHOLDER">{L("Policyholder / representative", "حامل الوثيقة / ممثل مفوض")}</option><option value="DRIVER_AT_TIME">{L("Driver at time", "السائق وقت الحادث")}</option><option value="OTHER_PARTY">{L("Other party", "طرف آخر")}</option><option value="EYEWITNESS">{L("Eyewitness", "شاهد عيان")}</option></select></div>{draft.reporterCapacity && !compatibleReporters.length && <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-amber-500/30 bg-amber-500/10 p-3 text-xs text-amber-950"><span>{L("No compatible person has been recorded for this capacity.", "لم يُسجّل شخص متوافق مع هذه الصفة.")}</span><Button type="button" size="sm" variant="secondary" onClick={() => { const role: AccidentPartyRole = draft.reporterCapacity === "EYEWITNESS" ? "WITNESS" : draft.reporterCapacity === "DRIVER_AT_TIME" ? "DRIVER" : draft.reporterCapacity === "POLICYHOLDER" ? "AUTHORIZED_REPRESENTATIVE" : "THIRD_PARTY"; const target = draft.reporterCapacity === "OTHER_PARTY" ? (draft.vehicles.find((vehicle) => vehicle.role === "THIRD_PARTY" || vehicle.role === "OTHER")?.clientId ?? "") : draft.vehicles.find((vehicle) => vehicle.role === "INSURED")?.clientId ?? ""; const clientId = onAddParty(role, target); if (clientId) setPendingFocus({ kind: "party", clientId }); }}>{L("Add reporting person", "إضافة الشخص المبلّغ")}</Button></div>}</section>
    </div>
  );

  return (
    <div className="space-y-6" dir={dir}>
      {/* ── ترويسة المرحلة الثانية — المركبات وأطراف الحادث ── */}
      {!isV3 && <div className="rounded-2xl border border-primary/25 bg-primary/5 p-4.5 flex flex-wrap items-center justify-between gap-3 shadow-2xs">
        <div>
          <div className="flex items-center gap-2">
            <span className="flex h-7 w-7 items-center justify-center rounded-full bg-primary text-white font-bold text-xs shadow-xs">
              2
            </span>
            <h2 className="text-base font-bold text-text">
              المرحلة الثانية: المركبات وأطراف الحادث
            </h2>
          </div>
          <p className="text-xs text-muted-foreground mt-1 max-w-2xl leading-relaxed">
            {L(
              "Record every vehicle involved (one vehicle or several), along with drivers, passengers, and damaged property.",
              "توثيق جميع المركبات المشتركة (طرف واحد أو أطراف متعددة)، وتحديد بيانات السائقين والركاب والممتلكات المتضررة.",
            )}
            <span className="text-primary font-semibold block sm:inline sm:ms-1">
              {L(
                "(Field-surveyor assignment happens later in step three.)",
                "(ملاحظة: إسناد المعاين الميداني يتم لاحقاً في المرحلة الثالثة).",
              )}
            </span>
            <span className="text-xs text-muted-foreground block mt-1">
              {L(
                "Adding a vehicle records its involvement; it does not automatically create an insurance claim.",
                "إضافة مركبة توثق مشاركتها في الحادث ولا تنشئ مطالبة تأمينية تلقائياً.",
              )}
            </span>
          </p>
        </div>
        <div className="flex items-center gap-2">
          <span className="text-xs font-semibold px-3 py-1 rounded-full bg-surface border border-border text-text shadow-2xs">
            الخطوة 2 من 3
          </span>
        </div>
      </div>}

      {/* ── قسم المركبات المشتركة وطبيعة الحادث ── */}
      <div className={`${isV3 ? "v3-lookup-panel" : "border-border bg-surface shadow-sm"} rounded-2xl border p-5 space-y-4`}>
        <div className="flex items-center gap-2 border-b border-border pb-3">
          <span className="flex h-7 w-7 items-center justify-center rounded-full bg-primary/10 text-primary font-bold text-sm">
            <Car className="h-4 w-4" />
          </span>
          <div>
            {isV3 && <p className="v3-eyebrow">Vehicle register</p>}
            <h3 className="font-semibold text-text text-base">
              المركبات المشتركة في الحادث
            </h3>
            <p className="text-xs text-muted-foreground">
              تحديد ما إذا كان الحادث طرفاً واحداً (أضرار ذاتية) أو مشتركاً مع مركبات أخرى
            </p>
          </div>
        </div>

        {onUpdateVehicle && onRemoveVehicle && (
          <AccidentVehiclesSection
            visualVariant={isV3 ? "v3" : "default"}
            vehicleInvolvement={draft.vehicleInvolvement || "SINGLE_VEHICLE"}
            vehicles={draft.vehicles}
            incidentDate={draft.incidentDate}
            onInvolvementChange={(value) =>
              onDraftChange?.({ vehicleInvolvement: value })
            }
            onAddVehicle={onAddVehicle || (() => {})}
            onUpdateVehicle={onUpdateVehicle}
            onRemoveVehicle={onRemoveVehicle}
            onBeginLookup={onBeginLookup}
            onLookupResult={onLookupResult}
            onLookupFailure={onLookupFailure}
          />
        )}
      </div>

      {/* ── قسم أطراف الحادث (السائقون، الملاك، والركاب) ── */}
      <div className={`${isV3 ? "v3-lookup-panel" : "border-border bg-surface shadow-sm"} rounded-2xl border p-5 space-y-4`}>
        <div className="flex items-center justify-between border-b border-border pb-3">
          <div className="flex items-center gap-2">
            <span className="flex h-7 w-7 items-center justify-center rounded-full bg-primary/10 text-primary font-bold text-sm">
              <Users className="h-4 w-4" />
            </span>
              <div>
                {isV3 && <p className="v3-eyebrow">People by vehicle</p>}
              <h3 className="font-semibold text-text text-base">
                أطراف الحادث والأشخاص المعنيين
              </h3>
              <p className="text-xs text-muted-foreground">
                بيانات السائق، حامل الوثيقة، والركاب المرتبطين بالمركبات
              </p>
              <p className="text-xs text-muted-foreground mt-1">
                {L(
                  "Driver, owner, policyholder, passenger, and third party are distinct roles and may be different people.",
                  "السائق والمالك وحامل الوثيقة والراكب والطرف الآخر أدوار مستقلة وقد تنطبق على أشخاص مختلفين.",
                )}
              </p>
            </div>
          </div>

          <Button
            type="button"
            variant="secondary"
            size="sm"
            onClick={() => onAddParty()}
            className="text-xs gap-1"
          >
            + {L("Add party", "إضافة طرف جديد")}
          </Button>
        </div>

        {draft.parties.length === 0 ? (
          <div className="rounded-xl border border-dashed border-border bg-surface-muted/40 p-6 text-center text-xs text-muted-foreground">
            {L("No parties added yet.", "لم تُضف أطراف بعد.")}
          </div>
        ) : (
          <div className={isV3 ? "v3-vehicle-people" : "space-y-4"}>
            {isV3 ? draft.vehicles.map((vehicle, index) => {
              const people = draft.parties.filter((party) => party.vehicleClientId === vehicle.clientId);
              return <section key={vehicle.clientId} className="v3-vehicle-people-card"><header><div><p className="text-xs font-bold text-text">{vehicle.plateNumber || `${L("Vehicle", "مركبة")} ${index + 1}`}</p><p className="mt-0.5 text-[11px] text-text-muted">{vehicle.make} {vehicle.model} · {people.length} {L("associated people", "أشخاص مرتبطين")}</p></div><span className="v3-status v3-status-pending">{people.length ? L("Recorded", "مسجل") : L("No people", "لا يوجد أشخاص")}</span></header><div className="space-y-3">{people.length ? people.map((party) => <AccidentPartyCard key={party.clientId} party={party} vehicleOptions={vehicleOptions} onUpdate={(updates) => onUpdateParty(party.clientId, updates)} onRemove={() => onRemoveParty(party.clientId)} />) : <p className="rounded-lg border border-dashed border-border p-3 text-xs text-text-muted">{L("No people are associated with this vehicle yet.", "لا يوجد أشخاص مرتبطون بهذه المركبة بعد.")}</p>}</div></section>;
            }) : draft.parties.map((party) => (
              <AccidentPartyCard key={party.clientId} party={party} vehicleOptions={vehicleOptions} onUpdate={(updates) => onUpdateParty(party.clientId, updates)} onRemove={() => onRemoveParty(party.clientId)} />
            ))}
            {isV3 && draft.parties.some((party) => !draft.vehicles.some((vehicle) => vehicle.clientId === party.vehicleClientId)) && <section className="v3-vehicle-people-card"><header><div><p className="text-xs font-bold text-text">{L("Unassigned people", "أشخاص غير مرتبطين")}</p><p className="mt-0.5 text-[11px] text-text-muted">{L("Associate each person with a vehicle before review.", "اربط كل شخص بمركبة قبل المراجعة.")}</p></div><span className="v3-status v3-status-attention">{L("Needs attention", "يحتاج متابعة")}</span></header><div className="space-y-3">{draft.parties.filter((party) => !draft.vehicles.some((vehicle) => vehicle.clientId === party.vehicleClientId)).map((party) => <AccidentPartyCard key={party.clientId} party={party} vehicleOptions={vehicleOptions} onUpdate={(updates) => onUpdateParty(party.clientId, updates)} onRemove={() => onRemoveParty(party.clientId)} />)}</div></section>}
          </div>
        )}
      </div>

      {/* ── قسم الممتلكات المتضررة (اختياري وقابل للطي) ── */}
      <div className="rounded-2xl border border-border bg-surface p-5 shadow-sm space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="flex h-7 w-7 items-center justify-center rounded-full bg-amber-500/10 text-amber-600 font-bold text-sm">
              <Building2 className="h-4 w-4" />
            </span>
            <div>
              <h3 className="font-semibold text-text text-sm">
                الممتلكات العامة أو الخاصة المتضررة (اختياري)
              </h3>
              <p className="text-xs text-muted-foreground">
                أسوار، أعمدة إنارة، واجهات محلات أو منشآت متضررة من الحادث
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setShowProperties(!showProperties)}
            className="inline-flex items-center gap-1 text-xs font-semibold text-primary hover:underline cursor-pointer"
          >
            <span>
              {showProperties
                ? L("Hide section", "طي القسم")
                : `${L("Show", "ط¹ط±ط¶")} (${draft.damagedProperties.length})`}
            </span>
            {showProperties ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
          </button>
        </div>

        {showProperties && (
          <div className="space-y-4 pt-3 border-t border-border animate-in fade-in duration-300">
            <div className="flex justify-end">
              <Button
                type="button"
                variant="secondary"
                size="sm"
                onClick={onAddDamagedProperty}
                className="text-xs"
              >
                + {L("Add property", "إضافة ملكية متضررة")}
              </Button>
            </div>

            {draft.damagedProperties.length === 0 ? (
              <p className="text-xs text-muted-foreground text-center py-4">
                لا توجد ممتلكات متضررة مضافة.
              </p>
            ) : (
              <div className="space-y-3">
                {draft.damagedProperties.map((property) => (
                  <DamagedPropertyCard
                    key={property.clientId}
                    property={property}
                    onUpdate={(updates) =>
                      onUpdateDamagedProperty(property.clientId, updates)
                    }
                    onRemove={() => onRemoveDamagedProperty(property.clientId)}
                  />
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
