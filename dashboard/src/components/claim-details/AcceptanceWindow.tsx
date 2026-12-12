import { useEffect, useState } from "react";
import { formatDateTime } from "../../utils/claims";
import { useTranslation } from "../../i18n/context";

interface AcceptanceWindowProps {
  dueAt?: string | null;
  expired?: boolean | null;
}

export default function AcceptanceWindow({ dueAt, expired }: AcceptanceWindowProps) {
  const { locale } = useTranslation();
  const [, setNow] = useState(Date.now());

  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 30_000);
    return () => window.clearInterval(timer);
  }, []);

  if (expired) {
    return <span className="font-semibold text-danger">انتهت مهلة القبول</span>;
  }

  const dueMs = dueAt ? Date.parse(dueAt) : Number.NaN;
  if (!Number.isFinite(dueMs)) return null;
  const remainingMinutes = Math.max(0, Math.ceil((dueMs - Date.now()) / 60_000));
  const formatter = new Intl.NumberFormat(locale === "ar" ? "ar-PS" : "en-US");

  return (
    <span className="text-text-muted">
      مهلة القبول المتبقية: {formatter.format(remainingMinutes)} دقيقة · {formatDateTime(dueAt)}
    </span>
  );
}
