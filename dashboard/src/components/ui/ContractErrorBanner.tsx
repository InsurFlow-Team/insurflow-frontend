import {
  AlertTriangle,
  RotateCcw,
  ShieldAlert,
  FileX,
  UserCheck,
  Info,
} from "lucide-react";
import Button from "./Button";
import {
  parseContractError,
  type ContractErrorInfo,
} from "../../api/contractErrors";

export interface ContractErrorBannerProps {
  error: unknown | ContractErrorInfo;
  onRetry?: () => void;
  onOverride?: () => void;
  onQuickReject?: () => void;
  className?: string;
}

export default function ContractErrorBanner({
  error,
  onRetry,
  onOverride,
  onQuickReject,
  className = "",
}: ContractErrorBannerProps) {
  if (!error) return null;

  const info: ContractErrorInfo =
    typeof error === "object" && error !== null && "titleAr" in error
      ? (error as ContractErrorInfo)
      : parseContractError(error);

  const isEligibility = info.category === "policy_eligibility";
  const isNotFound = info.category === "not_found";
  const isDuplicate = info.category === "duplicate";

  const containerTheme = isEligibility
    ? "border-red-500/40 bg-red-500/10 text-red-950 dark:text-red-100"
    : isNotFound
    ? "border-amber-500/40 bg-amber-500/10 text-amber-950 dark:text-amber-100"
    : isDuplicate
    ? "border-purple-500/40 bg-purple-500/10 text-purple-950 dark:text-purple-100"
    : "border-slate-400/30 bg-slate-500/10 text-slate-900 dark:text-slate-100";

  const IconComponent = isEligibility
    ? ShieldAlert
    : isNotFound
    ? AlertTriangle
    : isDuplicate
    ? Info
    : AlertTriangle;

  return (
    <div
      role="alert"
      dir="rtl"
      className={`rounded-xl border p-4 shadow-sm transition-all ${containerTheme} ${className}`}
    >
      <div className="flex items-start gap-3">
        <div className="mt-0.5 shrink-0 rounded-lg p-2 bg-surface/60">
          <IconComponent className="h-5 w-5 text-current" />
        </div>

        <div className="flex-1 space-y-1">
          <div className="flex items-center justify-between gap-2">
            <h4 className="font-semibold text-sm sm:text-base leading-snug">
              {info.titleAr}
            </h4>
            <span className="font-mono text-xs opacity-70 px-2 py-0.5 rounded bg-surface/50 border border-current/20">
              {info.code}
            </span>
          </div>

          <p className="text-sm opacity-90 leading-relaxed">{info.messageAr}</p>

          {info.legalReasonAr && (
            <div className="mt-2 rounded-lg bg-surface/80 p-2.5 text-xs border border-current/15">
              <span className="font-semibold text-text">المرجع النظامي للرفض: </span>
              <span className="text-muted-foreground">{info.legalReasonAr}</span>
            </div>
          )}

          {/* Action Triggers */}
          <div className="mt-3 flex flex-wrap items-center gap-2 pt-1">
            {info.canQuickReject && onQuickReject && (
              <Button
                type="button"
                variant="destructive"
                size="sm"
                onClick={onQuickReject}
                className="gap-1.5 shadow-sm"
              >
                <FileX className="h-4 w-4" />
                <span>تسجيل رفض نظامي رسمي (30 ثانية)</span>
              </Button>
            )}

            {info.canRequestOverride && onOverride && (
              <Button
                type="button"
                variant="secondary"
                size="sm"
                onClick={onOverride}
                className="gap-1.5 border-amber-500/40 bg-amber-500/10 hover:bg-amber-500/20 text-amber-900 dark:text-amber-100 font-semibold shadow-xs"
              >
                <UserCheck className="h-4 w-4 text-amber-600 dark:text-amber-400" />
                <span>رفع طلب استثناء وتجاوز إداري</span>
              </Button>
            )}

            {info.canRetry && onRetry && (
              <Button
                type="button"
                variant="secondary"
                size="sm"
                onClick={onRetry}
                className="gap-1.5"
              >
                <RotateCcw className="h-4 w-4" />
                <span>إعادة المحاولة</span>
              </Button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
