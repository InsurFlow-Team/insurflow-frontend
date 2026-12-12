import { Search, RefreshCw, Users, MapPin } from "lucide-react";
import Button from "../../components/ui/Button";
import type { ClaimStatus } from "../../types";

export type AssignmentFilter = "ALL" | "ASSIGNED" | "UNASSIGNED" | "AWAITING_ARRIVAL";

export interface CentralClaimsFiltersProps {
  search: string;
  statusFilter: "" | ClaimStatus;
  assignmentFilter: AssignmentFilter;
  cityFilter: string;
  availableCities: string[];
  showInspectorsLayer: boolean;
  totalFiltered: number;
  totalWithCoords: number;
  onSearchChange: (value: string) => void;
  onStatusChange: (value: "" | ClaimStatus) => void;
  onAssignmentChange: (value: AssignmentFilter) => void;
  onCityChange: (value: string) => void;
  onToggleInspectors: (show: boolean) => void;
  onReset: () => void;
}

const STATUS_OPTIONS: Array<{ value: "" | ClaimStatus; label: string }> = [
  { value: "", label: "جميع الحالات" },
  { value: "NEW", label: "جديدة" },
  { value: "PENDING_ACCEPTANCE", label: "بانتظار قبول المعاين" },
  { value: "ASSIGNED", label: "تم التعيين" },
  { value: "IN_PROGRESS", label: "قيد المعاينة" },
  { value: "SUBMITTED", label: "رُفعت من المعاين" },
  { value: "UNDER_REVIEW", label: "تحت المراجعة" },
  { value: "CORRECTION_REQUIRED", label: "تصحيح مطلوب" },
  { value: "APPROVED", label: "معتمدة" },
  { value: "REJECTED", label: "مرفوضة" },
  { value: "CLOSED", label: "مغلقة" },
];

const ASSIGNMENT_OPTIONS: Array<{ value: AssignmentFilter; label: string }> = [
  { value: "ALL", label: "كل التعيينات" },
  { value: "ASSIGNED", label: "معيّن لمعاين" },
  { value: "UNASSIGNED", label: "غير معيّن" },
  { value: "AWAITING_ARRIVAL", label: "بانتظار وصول المعاين" },
];

export default function CentralClaimsFilters({
  search,
  statusFilter,
  assignmentFilter,
  cityFilter,
  availableCities,
  showInspectorsLayer,
  totalFiltered,
  totalWithCoords,
  onSearchChange,
  onStatusChange,
  onAssignmentChange,
  onCityChange,
  onToggleInspectors,
  onReset,
}: CentralClaimsFiltersProps) {
  const isFiltered =
    Boolean(search) ||
    Boolean(statusFilter) ||
    assignmentFilter !== "ALL" ||
    Boolean(cityFilter);

  return (
    <div
      dir="rtl"
      className="bg-surface border border-border rounded-xl p-3 shadow-sm mb-3 space-y-3"
    >
      <div className="flex flex-wrap items-center justify-between gap-2.5">
        <div className="flex flex-wrap items-center gap-2 flex-1 min-w-[280px]">
          <div className="relative flex-1 min-w-[180px]">
            <Search
              size={15}
              className="absolute start-3 top-1/2 -translate-y-1/2 text-text-muted pointer-events-none"
            />
            <input
              type="search"
              value={search}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder="بحث برقم المطالبة، اللوحة، المؤمن له..."
              className="w-full rounded-lg border border-border bg-background py-1.5 ps-9 pe-3 text-xs text-text placeholder:text-text-muted focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary"
            />
          </div>

          <select
            value={statusFilter}
            onChange={(e) => onStatusChange(e.target.value as "" | ClaimStatus)}
            className="rounded-lg border border-border bg-background py-1.5 px-2.5 text-xs text-text focus:border-primary focus:outline-none"
          >
            {STATUS_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>

          <select
            value={assignmentFilter}
            onChange={(e) => onAssignmentChange(e.target.value as AssignmentFilter)}
            className="rounded-lg border border-border bg-background py-1.5 px-2.5 text-xs text-text focus:border-primary focus:outline-none"
          >
            {ASSIGNMENT_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>

          {availableCities.length > 0 && (
            <select
              value={cityFilter}
              onChange={(e) => onCityChange(e.target.value)}
              className="rounded-lg border border-border bg-background py-1.5 px-2.5 text-xs text-text focus:border-primary focus:outline-none"
            >
              <option value="">جميع المدن</option>
              {availableCities.map((city) => (
                <option key={city} value={city}>
                  {city}
                </option>
              ))}
            </select>
          )}

          {isFiltered && (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={onReset}
              className="text-xs text-text-muted hover:text-danger h-8 px-2"
            >
              <RefreshCw size={13} className="me-1" />
              <span>إعادة ضبط</span>
            </Button>
          )}
        </div>

        <div className="flex items-center gap-3">
          <label className="inline-flex items-center gap-2 cursor-pointer text-xs font-medium text-text bg-surface-muted/60 hover:bg-surface-muted px-2.5 py-1.5 rounded-lg border border-border transition-colors">
            <input
              type="checkbox"
              checked={showInspectorsLayer}
              onChange={(e) => onToggleInspectors(e.target.checked)}
              className="rounded text-primary focus:ring-primary h-3.5 w-3.5 cursor-pointer"
            />
            <Users size={14} className="text-primary shrink-0" />
            <span>إظهار المعاينين على الخريطة</span>
          </label>

          <div className="flex items-center gap-1.5 bg-primary/10 text-primary text-xs font-medium px-2.5 py-1.5 rounded-lg border border-primary/20 shrink-0">
            <MapPin size={13} />
            <span>
              عرض {totalFiltered} من أصل {totalWithCoords} موقع
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
