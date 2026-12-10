import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { AlertCircle, CheckCircle2, UsersRound } from "lucide-react";
import { useAccidentIntake } from "../../hooks/useAccidentIntake";
import { useTranslation } from "../../i18n/context";
import { accidentTypeKey } from "../../i18n/accidentTypes";
import { toConfirmedMapCoordinates } from "../../utils/map";
import { getPartyIssues } from "../../utils/intakeParties";
import { getInsuredVehicle, getVehicleIssues, normalizePlate } from "../../utils/intakeVehicles";
import { isCompatibleReporter } from "../../utils/reporter";
import { lookupVehicleByPlate } from "../../api/vehicleLookup.service";
import { MIN_INCIDENT_DESC_LENGTH } from "./AccidentBasicInfoFields";
import AccidentBasicInfoFields from "./AccidentBasicInfoFields";
import AccidentLocationFields from "./AccidentLocationFields";
import AccidentStep2 from "./AccidentStep2";
import DuplicateCheckSection from "./duplicate/DuplicateCheckSection";
import V3WizardShell, { type V3StepDefinition } from "./v3/V3WizardShell";
import type { DuplicateCheckState } from "../../hooks/useDuplicateCheck";
import { getV3Readiness, getRestorableLinkedVehicles, sanitizeRestoredV3Draft, type V3ReadinessStatus } from "./v3/submissionAdapter";
import { useV3Submission } from "./v3/useV3Submission";
import V3SubmissionPanel from "./v3/V3SubmissionPanel";
import V3ReporterVehicleStep from "./v3/V3ReporterVehicleStep";
import { V3SectionHeader, V3StatusPill } from "./v3/V3Presentation";
import type { AccidentIntakeDraft, DuplicateClaimCandidate } from "../../types/accidents";
import type { PartyIssueCode } from "../../utils/intakeParties";
import type { VehicleIssueCode } from "../../utils/intakeVehicles";

const V3_DRAFT_KEY = "sawn.fnol_v3_delivery_1_draft";
type V3Step = 1 | 2 | 3 | 4 | 5;
const partyBlockerMessage: Record<PartyIssueCode, string> = {
  driverNameRequired: "أدخل الاسم الكامل لكل سائق مسجل.",
  driverPhoneRequired: "أدخل رقم هاتف السائق.",
  driverPhoneInvalid: "استخدم رقم هاتف سائق صالحاً مثل 05XXXXXXXX أو +9705XXXXXXXX.",
  driverNationalIdRequired: "أدخل رقم هوية السائق من 9 أرقام.",
  driverLicenseRequired: "أدخل رقم رخصة القيادة للسائق.",
  partyNameRequired: "أدخل الاسم الكامل لكل شخص مشارك غير راكب.",
  partyPhoneRequired: "أدخل رقم هاتف لكل شخص مشارك غير راكب.",
  partyPhoneInvalid: "صحح رقم هاتف الشخص المشارك إلى صيغة مدعومة.",
  partyNationalIdRequired: "أدخل رقم هوية من 9 أرقام لكل شخص مشارك غير راكب.",
};
const vehicleBlockerMessage: Record<VehicleIssueCode, string> = {
  duplicatePlate: "لا يمكن تسجيل لوحة مركبة مكررة في الحادث نفسه.",
  secondaryPlateRequired: "أدخل لوحة كل مركبة مشاركة إضافية.",
  multipleVehiclesRequired: "أضف مركبة مشاركة ثانية أو غيّر نوع المشاركة إلى مركبة واحدة.",
  invalidPlateFormat: "تحقق من صيغة لوحة المركبة المشاركة.",
};
export interface V3VisualPreviewData { draft: AccidentIntakeDraft; initialStep: V3Step; duplicateCandidates: DuplicateClaimCandidate[]; }
function ReviewCard({ title, status, children }: { title: string; status: V3ReadinessStatus; children: ReactNode }) { return <section className="v3-review-card"><div className="flex items-center justify-between gap-3"><h3 className="text-sm font-bold text-text">{title}</h3><V3StatusPill status={status} /></div><div className="mt-3 text-sm leading-6 text-text-muted">{children}</div></section>; }

export default function V3AccidentIntakeWizard({ preview }: { preview?: V3VisualPreviewData }) {
  const { locale, t } = useTranslation(); const L = (en: string, ar: string) => locale === "ar" ? ar : en;
  const intake = useAccidentIntake(preview?.draft); const { draft, restoreDraft, updateDraft, updateLocation, addVehicle, updateVehicle, removeVehicle, beginVehicleLookup, setVehicleLookupResult, setVehicleLookupFailure, addParty, addRegisteredParty, updateParty, removeParty, addDamagedProperty, updateDamagedProperty, removeDamagedProperty } = intake;
  const [step, setStep] = useState<V3Step>(preview?.initialStep ?? 1); const [saved, setSaved] = useState(false); const [restored, setRestored] = useState(false); const [duplicateState, setDuplicateState] = useState<DuplicateCheckState>(preview ? "done" : "idle"); const [duplicateUnavailable, setDuplicateUnavailable] = useState(false); const [duplicateCandidateCount, setDuplicateCandidateCount] = useState(preview?.duplicateCandidates.length ?? 0); const [duplicateBlocked, setDuplicateBlocked] = useState(false); const [checkedKey, setCheckedKey] = useState<string | null>(null); const [reviewEditStep, setReviewEditStep] = useState<V3Step | null>(null); const restoredRef = useRef(false);
  const confirmedLocation = toConfirmedMapCoordinates(draft.location.latitude, draft.location.longitude, draft.location.pinConfirmed);
  const factsComplete = Boolean(draft.incidentType && draft.incidentDate && draft.incidentTime && confirmedLocation) && draft.description.trim().length >= MIN_INCIDENT_DESC_LENGTH;
  const vehicleIssues = getVehicleIssues(draft.vehicles, draft.vehicleInvolvement || "SINGLE_VEHICLE");
  const partyIssues = getPartyIssues(draft.parties);
  const reporter = draft.parties.find((party) => party.clientId === draft.reporterPartyClientId);
  const reporterComplete = Boolean(draft.reporterCapacity && reporter && isCompatibleReporter(reporter, draft.vehicles, draft.reporterCapacity));
  const vehiclesAndPeopleComplete = vehicleIssues.length === 0 && partyIssues.length === 0;
  const primaryVehicle = getInsuredVehicle(draft.vehicles, draft.insuredVehicleClientId);
  const vehicleLinked = Boolean(primaryVehicle?.vehicleId) || primaryVehicle?.lookupStatus === "found";
  const stepOneComplete = Boolean(
    draft.reporterCapacity &&
    primaryVehicle?.plateNumber?.trim() &&
    primaryVehicle?.lookupStatus !== "idle" &&
    primaryVehicle?.lookupStatus !== "checking" &&
    primaryVehicle?.lookupStatus !== undefined
  );
  const stepThreeComplete = vehiclesAndPeopleComplete && reporterComplete;
  const stepThreeBlockers = step !== 3 ? [] : [
    ...vehicleIssues.map((issue) => vehicleBlockerMessage[issue]),
    ...partyIssues.map((issue) => partyBlockerMessage[issue]),
    ...(reporterComplete ? [] : ["اختر المبلّغ الفعلي المتوافق مع الصفة المحددة في الخطوة الأولى."]),
  ];
  const duplicateKey = [draft.incidentDate.trim(), draft.incidentTime.trim(), draft.vehicles.map((vehicle) => vehicle.plateNumber.trim().toUpperCase()).filter(Boolean).sort().join(","), draft.location.latitude.trim(), draft.location.longitude.trim()].join("|");
  useEffect(() => {
    if (preview || restoredRef.current) return;
    restoredRef.current = true;
    let cancelled = false;
    const restore = async () => {
      try {
        const value = JSON.parse(localStorage.getItem(V3_DRAFT_KEY) || "null");
        const savedDraft = value?.draft as AccidentIntakeDraft | undefined;
        if (!savedDraft) return;
        const linkedVehicles = getRestorableLinkedVehicles(savedDraft);
        restoreDraft(sanitizeRestoredV3Draft(savedDraft));
        setRestored(true);
        // Registry linkage is never trusted from local storage. Revalidate each
        // previously linked vehicle through the read-only lookup endpoint and
        // only re-apply identifiers when the canonical plate is unchanged.
        for (const target of linkedVehicles) {
          if (cancelled) return;
          try {
            const result = await lookupVehicleByPlate(target.plateNumber);
            if (cancelled) return;
            if (normalizePlate(result.vehicle.plateNumber) !== normalizePlate(target.plateNumber)) continue;
            updateVehicle(target.clientId, {
              plateNumber: result.vehicle.plateNumber,
              vehicleId: result.vehicle.id,
              make: result.vehicle.make,
              model: result.vehicle.model,
              year: String(result.vehicle.year),
              color: result.vehicle.color,
              lookupStatus: "found",
              registryCustomer: result.customer ? { customerId: result.customer.id, fullName: result.customer.fullName, phone: result.customer.phone, source: "VEHICLE_LOOKUP" } : null,
            });
            if (target.isInsured) updateDraft({ insuredVehicleClientId: target.clientId });
          } catch {
            // Lookup unavailable: the vehicle stays explicitly unlinked.
          }
        }
      } catch {
        // malformed local state is non-blocking
      }
    };
    void restore();
    return () => { cancelled = true; };
  }, [preview, restoreDraft, updateVehicle, updateDraft]);
  useEffect(() => { if (checkedKey && checkedKey !== duplicateKey) { setDuplicateState("idle"); setDuplicateUnavailable(false); } }, [checkedKey, duplicateKey]);
  const onDuplicateResult = useCallback((result: { state: DuplicateCheckState; verificationUnavailable: boolean; candidateCount?: number; inputKey: string }) => { setDuplicateState(result.state); setDuplicateUnavailable(result.verificationUnavailable); setDuplicateCandidateCount(result.candidateCount ?? 0); if (result.state === "done" || result.state === "error") setCheckedKey(result.inputKey); }, []);
  const steps: V3StepDefinition[] = [
    { id: 1, title: L("Reporter and vehicle", "المبلّغ والمركبة"), description: L("Set reporting capacity and locate the primary insured vehicle.", "حدد صفة المبلّغ وابحث عن المركبة المؤمّنة الأساسية."), available: true },
    { id: 2, title: L("Accident facts and location", "وقائع الحادث والموقع"), description: L("Record facts and confirm the map pin.", "سجّل الوقائع وأكّد دبوس الخريطة."), available: true },
    { id: 3, title: L("Vehicles and people", "المركبات والأشخاص"), description: L("Record participants and identify the actual reporter.", "وثّق المشاركين وحدد المبلّغ الفعلي."), available: factsComplete },
    { id: 4, title: L("Duplicate comparison", "فحص الحوادث المشابهة"), description: L("Check all participating vehicle plates.", "افحص لوحات جميع المركبات المشاركة."), available: stepThreeComplete },
    { id: 5, title: L("Review and save incident", "المراجعة وحفظ الحادث"), description: L("Review and save the incident only.", "راجع واحفظ الحادث فقط."), available: stepThreeComplete },
  ];
  const canContinue = (step === 1 && stepOneComplete) || (step === 2 && factsComplete) || (step === 3 && stepThreeComplete) || step === 4;
  const submissionState = { duplicateState, duplicateBlocked, duplicateUnavailable, duplicateCandidateCount };
  const readiness = getV3Readiness(draft, submissionState, locale); const readinessFor = (id: string) => readiness.find((item) => item.id === id)!;
  const reporterCardStatus: V3ReadinessStatus = readinessFor("reporter").status === "ready" && !vehicleLinked ? "unavailable" : readinessFor("reporter").status;
  const submission = useV3Submission(draft, submissionState); const incidentTypeLabel = accidentTypeKey(draft.incidentType) ? t(accidentTypeKey(draft.incidentType)!) : draft.incidentType; const reporterCapacityLabel = draft.reporterCapacity === "POLICYHOLDER" ? L("Policyholder / authorized representative", "حامل الوثيقة / ممثل مفوض") : draft.reporterCapacity === "DRIVER_AT_TIME" ? L("Driver at time of accident", "السائق وقت الحادث") : draft.reporterCapacity === "OTHER_PARTY" ? L("Other party", "طرف آخر") : draft.reporterCapacity === "EYEWITNESS" ? L("Eyewitness", "شاهد عيان") : "—";
  const beginReviewEdit = (target: V3Step) => { setReviewEditStep(target); setStep(target); }; const goNext = () => { if (step < 5 && canContinue) { if (reviewEditStep === step) { setReviewEditStep(null); setStep(5); } else setStep((step + 1) as V3Step); } }; const goPrevious = () => { if (reviewEditStep) { setReviewEditStep(null); setStep(5); } else if (step > 1) setStep((step - 1) as V3Step); };
  const saveDraft = () => { try { localStorage.setItem(V3_DRAFT_KEY, JSON.stringify({ draft, savedAt: new Date().toISOString() })); setSaved(true); } catch { setSaved(false); } };
  const updateStepThreeDraft = (updates: Parameters<typeof updateDraft>[0]) => {
    const { reporterCapacity: _reporterCapacity, ...allowedUpdates } = updates;
    void _reporterCapacity;
    updateDraft(allowedUpdates);
  };
  return <V3WizardShell steps={steps} currentStep={step} completedSteps={[stepOneComplete ? 1 : 0, factsComplete ? 2 : 0, stepThreeComplete ? 3 : 0, duplicateState === "done" || duplicateState === "error" ? 4 : 0].filter(Boolean)} canContinue={canContinue} isLastStep={step === 5} continueBlockers={stepThreeBlockers} onStepChange={(next) => { if (steps[next - 1]?.available) setStep(next as V3Step); }} onPrevious={goPrevious} onNext={goNext} onSaveDraft={saveDraft} nextLabel={reviewEditStep ? L("Save changes and return to review", "حفظ التعديل والعودة للمراجعة") : undefined} previousLabel={reviewEditStep ? L("Cancel and return to review", "إلغاء والعودة للمراجعة") : undefined}>
    <span className="sr-only" data-testid="v3-presentation-version">V3 shared presentation 2026.11</span>{restored && <div role="status">{L("A locally saved V3 draft was restored.", "تمت استعادة مسودة V3 محلية.")}</div>}{saved && <div role="status"><CheckCircle2 className="inline h-4 w-4" />{L("Draft saved locally.", "تم حفظ المسودة محلياً.")}</div>}
    {step === 1 && <V3ReporterVehicleStep draft={draft} onDraftChange={updateDraft} onUpdateVehicle={updateVehicle} />}
    {step === 2 && <div id="v3-review-edit-step-2" tabIndex={-1} className="space-y-7"><div className="v3-lookup-panel rounded-2xl p-5"><V3SectionHeader eyebrow={L("Occurrence", "الوقوع")} title={L("Accident facts", "وقائع الحادث")} description={L("Capture the reportable facts exactly as known at intake.", "سجل الوقائع القابلة للإبلاغ كما هي معروفة عند التسجيل.")} /><div className="mt-5"><AccidentBasicInfoFields draft={draft} onChange={updateDraft} /></div></div><div className="v3-lookup-panel rounded-2xl p-5"><V3SectionHeader eyebrow={L("Location", "الموقع")} title={L("Confirmed accident location", "موقع الحادث المؤكد")} description={L("A map pin is mandatory.", "دبوس الخريطة إلزامي.")} /><div className="mt-5"><AccidentLocationFields location={draft.location} onChange={updateLocation} /></div></div>{!factsComplete && <div role="alert"><AlertCircle className="inline h-4 w-4" />{L("Provide facts and a confirmed map pin to continue.", "أدخل الوقائع ودبوس خريطة مؤكداً للمتابعة.")}</div>}</div>}
    {step === 3 && <div id="v3-review-edit-step-3" tabIndex={-1} className="space-y-5"><div className="rounded-2xl border border-info-border bg-info-bg p-5 text-sm text-info-deep"><UsersRound className="me-2 inline h-5 w-5" />{L("Record every involved vehicle and person, then select the actual reporting person.", "وثق كل مركبة وشخص مشارك، ثم اختر الشخص المبلّغ الفعلي.")}</div><AccidentStep2 visualVariant="v3" draft={draft} onDraftChange={updateStepThreeDraft} onEditReporterStep={() => setStep(1)} onAddVehicle={addVehicle} onUpdateVehicle={updateVehicle} onRemoveVehicle={removeVehicle} onBeginLookup={beginVehicleLookup} onLookupResult={setVehicleLookupResult} onLookupFailure={setVehicleLookupFailure} onAddParty={addParty} onAddRegisteredParty={addRegisteredParty} onUpdateParty={updateParty} onRemoveParty={removeParty} onAddDamagedProperty={addDamagedProperty} onUpdateDamagedProperty={updateDamagedProperty} onRemoveDamagedProperty={removeDamagedProperty} /></div>}
    {step === 4 && <div id="v3-review-edit-step-4" tabIndex={-1} className="space-y-5"><div className="rounded-2xl border border-info-border bg-info-bg p-4 text-sm text-info-deep">{L("Potential matches are advisory and never prevent a valid incident registration.", "الحوادث المحتملة متشابهة استشارية ولا تمنع تسجيل حادث صالح.")}</div><DuplicateCheckSection visualVariant="v3" previewResult={preview ? { candidates: preview.duplicateCandidates } : undefined} draft={draft} onDuplicateGateChange={setDuplicateBlocked} onOverrideReasonChange={(reason) => updateDraft({ duplicateOverrideReason: reason })} onCheckResultChange={onDuplicateResult} /></div>}
    {step === 5 && <div className="space-y-5"><V3SectionHeader eyebrow={L("Final review", "المراجعة النهائية")} title={L("Incident readiness summary", "ملخص جاهزية الحادث")} description={L("Review the incident before saving it. Claim opening is separate.", "راجع الحادث قبل حفظه. فتح المطالبة منفصل.")} /><div className="v3-review-grid"><ReviewCard title={L("Reporter and primary vehicle", "المبلّغ والمركبة الأساسية")} status={reporterCardStatus}><p data-testid="review-reporter">{reporter ? `${reporter.fullName || L("Unnamed person", "شخص دون اسم")} · ${reporterCapacityLabel}` : readinessFor("reporter").message}</p><p><bdi dir="ltr" className="font-mono">{primaryVehicle?.plateNumber || "—"}</bdi> · {vehicleLinked ? L("Linked to company registry", "مرتبطة بسجل الشركة") : L("Not linked to company registry", "غير مرتبطة بسجل الشركة")}</p>{!vehicleLinked && <p role="alert" data-testid="review-vehicle-link-warning" className="mt-2 rounded-lg border border-amber-500/30 bg-amber-500/10 p-2 text-xs text-amber-950">{readinessFor("vehicleLink").message}</p>}<button type="button" className="mt-2 text-xs font-semibold text-primary" onClick={() => beginReviewEdit(3)}>{L("Edit reporter and people", "تعديل المبلّغ والأشخاص")}</button></ReviewCard><ReviewCard title={L("Accident facts and confirmed location", "وقائع الحادث والموقع المؤكد")} status={factsComplete ? "ready" : "missing"}><p>{draft.incidentDate} {draft.incidentTime} · {incidentTypeLabel}</p><p>{draft.description || "—"}</p><p>{confirmedLocation ? L(`Confirmed map pin: ${confirmedLocation.latitude.toFixed(6)}, ${confirmedLocation.longitude.toFixed(6)}`, `دبوس الخريطة مؤكد: ${confirmedLocation.latitude.toFixed(6)}، ${confirmedLocation.longitude.toFixed(6)}`) : readinessFor("location").message}</p><button type="button" className="mt-2 text-xs font-semibold text-primary" onClick={() => beginReviewEdit(2)}>{L("Edit facts", "تعديل الوقائع")}</button></ReviewCard><ReviewCard title={L("Vehicles and people", "المركبات والأشخاص")} status={readinessFor("vehiclesPeople").status}><p>{L(`${draft.vehicles.length} vehicle(s) and ${draft.parties.length} person(s) recorded.`, `تم تسجيل ${draft.vehicles.length} مركبة و${draft.parties.length} شخص.`)}</p><button type="button" className="mt-2 text-xs font-semibold text-primary" onClick={() => beginReviewEdit(3)}>{L("Edit vehicles and people", "تعديل المركبات والأشخاص")}</button></ReviewCard><ReviewCard title={L("Similar incident check", "فحص الحوادث المشابهة")} status={readinessFor("duplicate").status}><p>{readinessFor("duplicate").message}</p><button type="button" className="mt-2 text-xs font-semibold text-primary" onClick={() => beginReviewEdit(4)}>{L("Edit duplicate check", "تعديل فحص التشابه")}</button></ReviewCard></div><V3SubmissionPanel readiness={readiness} enabled={submission.enabled} outcome={submission.outcome} onSubmit={submission.submit} vehicleLinkWarning={vehicleLinked ? null : readinessFor("vehicleLink").message} /></div>}
  </V3WizardShell>;
}
