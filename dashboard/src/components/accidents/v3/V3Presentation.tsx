import type { ReactNode } from "react";
import { CheckCircle2, CircleAlert, CircleDashed, Info } from "lucide-react";
import { useTranslation } from "../../../i18n/context";
import type { V3ReadinessStatus } from "./submissionAdapter";

export function V3SectionHeader({ eyebrow, title, description, action }: { eyebrow?: string; title: string; description: string; action?: ReactNode }) {
  return <div className="v3-section-header"><div><p className="v3-eyebrow">{eyebrow}</p><h3>{title}</h3><p>{description}</p></div>{action && <div className="shrink-0">{action}</div>}</div>;
}

export function V3StatusPill({ status }: { status: V3ReadinessStatus | "verified" | "pending" }) {
  const { locale } = useTranslation();
  const L = (en: string, ar: string) => locale === "ar" ? ar : en;
  const settings = status === "ready" || status === "verified"
    ? { label: L("Ready", "جاهز"), Icon: CheckCircle2 }
    : status === "attention" ? { label: L("Needs attention", "يحتاج متابعة"), Icon: CircleAlert }
      : status === "missing" ? { label: L("Missing", "ناقص"), Icon: CircleAlert }
        : status === "pending" ? { label: L("Pending", "قيد الانتظار"), Icon: CircleDashed }
          : { label: L("Unavailable", "غير متاح"), Icon: Info };
  return <span className={`v3-status v3-status-${status}`}><settings.Icon aria-hidden="true" />{settings.label}</span>;
}
