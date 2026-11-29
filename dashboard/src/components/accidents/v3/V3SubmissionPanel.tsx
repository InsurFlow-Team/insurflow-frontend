import { CheckCircle2, Clock3, LockKeyhole, ShieldAlert } from "lucide-react";
import { Link } from "react-router-dom";
import Button from "../../ui/Button";
import { useTranslation } from "../../../i18n/context";
import type { V3ReadinessItem } from "./submissionAdapter";
import type { V3SubmissionOutcome } from "./useV3Submission";

interface Props {
  readiness: V3ReadinessItem[];
  enabled: boolean;
  outcome: V3SubmissionOutcome;
  onSubmit: () => void;
  vehicleLinkWarning?: string | null;
}

export default function V3SubmissionPanel({ readiness, enabled, outcome, onSubmit, vehicleLinkWarning }: Props) {
  const { locale } = useTranslation();
  const L = (en: string, ar: string) => (locale === "ar" ? ar : en);
  const blocking = readiness.some((item) => item.status === "missing" || item.status === "attention");

  if (outcome.kind === "success") return <div role="status" className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-5 text-emerald-950"><CheckCircle2 className="mb-2 h-5 w-5" /><p className="font-bold">{L("Incident registered successfully", "تم تسجيل الحادث بنجاح")}</p><p className="mt-1 text-sm">{L(`Incident ${outcome.incidentNumber || "—"}`, `رقم الحادث ${outcome.incidentNumber || "—"}`)}</p><div className="mt-4 flex flex-wrap gap-2"><Link to={`/incidents/${outcome.incidentId}/claims/new`}><Button>{L("Open claim", "فتح مطالبة")}</Button></Link><Link to={`/incidents/${outcome.incidentId}`}><Button variant="secondary">{L("View incident details", "عرض تفاصيل الحادث")}</Button></Link><Link to="/claims"><Button variant="secondary">{L("Back to incidents", "العودة للحوادث")}</Button></Link></div></div>;
  if (outcome.kind === "unknown") return <div role="alert" className="rounded-xl border border-red-500/30 bg-red-500/10 p-5 text-red-950"><ShieldAlert className="mb-2 h-5 w-5" /><p className="font-bold">{L("Unknown submission outcome", "نتيجة الإرسال غير معروفة")}</p><p className="mt-1 text-sm">{L(outcome.message, "لا تعِد الإرسال. تحقق من السجل أو تواصل مع الدعم قبل إنشاء بلاغ آخر.")}</p></div>;

  return <div className="rounded-2xl border border-primary/25 bg-primary/5 p-5"><div className="flex gap-3"><div className="rounded-lg bg-primary/10 p-2 text-primary">{enabled ? <Clock3 className="h-5 w-5" /> : <LockKeyhole className="h-5 w-5" />}</div><div><h3 className="font-bold text-text">{L("Incident readiness", "جاهزية حفظ الحادث")}</h3><p className="mt-1 text-sm text-text-muted">{enabled ? L("This action registers the incident only. Claim opening is an explicit later action.", "يحفظ هذا الإجراء الحادث فقط. فتح المطالبة إجراء صريح لاحق.") : L("V3 submission is disabled in this build. No write request can be sent.", "إرسال V3 معطل في هذه النسخة. لا يمكن إرسال طلب كتابة.")}</p></div></div>{blocking && <p className="mt-4 text-sm text-amber-900">{L("Resolve the missing or attention items above before saving.", "عالج العناصر الناقصة أو التي تحتاج متابعة قبل الحفظ.")}</p>}{vehicleLinkWarning && <p role="alert" data-testid="save-vehicle-link-warning" className="mt-4 rounded-lg border border-amber-500/30 bg-amber-500/10 p-3 text-sm text-amber-950">{vehicleLinkWarning}</p>}<Button className="mt-4" loading={outcome.kind === "processing"} disabled={!enabled || blocking || outcome.kind === "processing"} onClick={onSubmit}>{outcome.kind === "processing" ? L("Saving incident…", "جارٍ حفظ الحادث…") : L("Save incident", "حفظ الحادث")}</Button></div>;
}
