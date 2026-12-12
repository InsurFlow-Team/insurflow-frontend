import { Link } from "react-router-dom";
import {
  UserCheck,
  Calendar,
  Car,
  ExternalLink,
  Target,
} from "lucide-react";
import StatusBadge from "../../components/ui/StatusBadge";
import { getInspectionProgress } from "../../utils/arrivalTracking";
import type { ClaimSummary } from "../../types";

interface CompactClaimCardProps {
  claim: ClaimSummary;
  incidentLocationText?: string;
  onOpenFocusedMode?: (claim: ClaimSummary) => void;
}

export default function CompactClaimCard({
  claim,
  incidentLocationText,
  onOpenFocusedMode,
}: CompactClaimCardProps) {
  const progress = getInspectionProgress(claim);
  const assignedName = claim.assignedTo?.name;

  return (
    <div className="space-y-2 min-w-[220px] text-xs text-right" dir="rtl">
      <div className="flex items-center justify-between border-b border-border pb-1.5">
        <span className="font-bold font-mono text-sm text-text">
          {claim.claimNumber}
        </span>
        <StatusBadge status={claim.status} />
      </div>

      <div className="space-y-1 text-[11px]">
        <div className="flex justify-between items-center text-text-muted">
          <span className="flex items-center gap-1">
            <Car size={12} className="text-primary" />
            المركبة / اللوحة:
          </span>
          <span className="font-mono font-bold text-text">
            {claim.initialPlateNumber || "—"}
          </span>
        </div>

        <div className="flex justify-between items-center text-text-muted">
          <span className="flex items-center gap-1">
            <Calendar size={12} className="text-primary" />
            تاريخ التسجيل:
          </span>
          <span className="text-text">
            {new Date(claim.createdAt).toLocaleDateString("ar-EG")}
          </span>
        </div>

        {incidentLocationText && (
          <div className="pt-0.5">
            <span className="text-text-muted block">الموقع:</span>
            <span className="text-text font-medium line-clamp-1">
              {incidentLocationText}
            </span>
          </div>
        )}

        <div className="flex justify-between items-center pt-1 border-t border-border/50">
          <span className="flex items-center gap-1 text-text-muted">
            <UserCheck size={12} className="text-primary" />
            المعاين المعيّن:
          </span>
          <span className="font-medium text-text">
            {assignedName || <span className="text-text-muted">غير معيّن</span>}
          </span>
        </div>

        {assignedName && (
          <div className="flex justify-between items-center">
            <span className="text-text-muted">حالة الاستجابة:</span>
            <span
              className={`px-1.5 py-0.5 rounded text-[10px] font-bold ${progress.colorClass}`}
            >
              {progress.labelAr}
            </span>
          </div>
        )}
      </div>

      <div className="pt-2 border-t border-border flex items-center justify-between gap-2">
        <Link
          to={`/claims/${claim.id}`}
          className="text-xs font-semibold text-text hover:text-primary flex items-center gap-1"
        >
          <span>التفاصيل الكاملة</span>
          <ExternalLink size={12} />
        </Link>

        {onOpenFocusedMode ? (
          <button
            type="button"
            onClick={() => onOpenFocusedMode(claim)}
            className="text-xs font-bold text-primary hover:text-primary-dark flex items-center gap-1 cursor-pointer bg-primary/5 px-2 py-1 rounded border border-primary/20"
          >
            <Target size={12} />
            <span>الخريطة المركزة</span>
          </button>
        ) : (
          <Link
            to={`/map?claim=${encodeURIComponent(claim.id)}&mode=focused`}
            className="text-xs font-bold text-primary hover:text-primary-dark flex items-center gap-1 bg-primary/5 px-2 py-1 rounded border border-primary/20"
          >
            <Target size={12} />
            <span>الخريطة المركزة</span>
          </Link>
        )}
      </div>
    </div>
  );
}
