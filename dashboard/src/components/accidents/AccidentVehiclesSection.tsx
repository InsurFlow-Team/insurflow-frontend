import { AlertCircle } from "lucide-react";
import { useTranslation } from "../../i18n/context";
import Button from "../ui/Button";
import AccidentVehicleCard from "./AccidentVehicleCard";
import { getDuplicatePlateClientIds } from "../../utils/intakeVehicles";
import type {
  AccidentVehicleDraft,
  AccidentVehicleDraftUpdates,
  AccidentVehicleInvolvement,
  AccidentVehicleLookupStatus,
} from "../../types/accidents";
import type { PolicyVerificationResponse } from "../../types";

type LookupFailureStatus = Extract<
  AccidentVehicleLookupStatus,
  "notFound" | "ambiguous" | "unavailable"
>;

interface AccidentVehiclesSectionProps {
  visualVariant?: "default" | "v3";
  vehicleInvolvement: AccidentVehicleInvolvement | "";
  vehicles: AccidentVehicleDraft[];
  incidentDate?: string;
  onInvolvementChange: (value: AccidentVehicleInvolvement) => void;
  onAddVehicle: () => void;
  onUpdateVehicle: (clientId: string, updates: AccidentVehicleDraftUpdates) => void;
  onRemoveVehicle: (clientId: string) => void;
  onBeginLookup?: (clientId: string) => void;
  onLookupResult?: (
    clientId: string,
    response: PolicyVerificationResponse,
  ) => void;
  onLookupFailure?: (
    clientId: string,
    status: LookupFailureStatus,
  ) => void;
}

export default function AccidentVehiclesSection({
  visualVariant = "default",
  vehicleInvolvement,
  vehicles,
  incidentDate,
  onInvolvementChange,
  onAddVehicle,
  onUpdateVehicle,
  onRemoveVehicle,
  onBeginLookup,
  onLookupResult,
  onLookupFailure,
}: AccidentVehiclesSectionProps) {
  const { t, locale } = useTranslation();
  const L = (en: string, ar: string) => locale === "ar" ? ar : en;

  const visibleVehicles =
    vehicleInvolvement === "MULTI_VEHICLE"
      ? vehicles
      : vehicles.slice(0, 1);

  const canRemove =
    vehicleInvolvement === "MULTI_VEHICLE" && vehicles.length > 1;

  const duplicateClientIds = getDuplicatePlateClientIds(vehicles);
  const hasDuplicates = duplicateClientIds.size > 0;

  return (
    <div className="space-y-4">
      {hasDuplicates && (
        <div className="rounded-xl border border-destructive/40 bg-destructive/10 p-3.5 flex items-center gap-2.5 text-xs text-destructive font-medium shadow-xs animate-in fade-in slide-in-from-top-2">
          <AlertCircle className="h-4 w-4 shrink-0" />
          <span>
            تنبيه: تم رصد تكرار في أرقام لوحات المركبات! لا يمكن تسجيل مركبة بنفس لوحة المركبة المؤمّنة أو مركبة أخرى في نفس الحادث.
          </span>
        </div>
      )}

      <fieldset className="space-y-3">
        <legend className="block text-sm font-medium text-text">
          {t("intake.fields.vehicleInvolvement")}
        </legend>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <label className="flex cursor-pointer items-center gap-3 rounded-lg border border-border p-3 has-[:checked]:border-primary has-[:checked]:bg-primary/5">
            <input
              type="radio"
              name="vehicleInvolvement"
              value="SINGLE_VEHICLE"
              checked={vehicleInvolvement === "SINGLE_VEHICLE"}
              onChange={() => onInvolvementChange("SINGLE_VEHICLE")}
            />
            <span className="text-sm text-text">
              {t("intake.vehicleInvolvement.single")}
            </span>
          </label>

          <label className="flex cursor-pointer items-center gap-3 rounded-lg border border-border p-3 has-[:checked]:border-primary has-[:checked]:bg-primary/5">
            <input
              type="radio"
              name="vehicleInvolvement"
              value="MULTI_VEHICLE"
              checked={vehicleInvolvement === "MULTI_VEHICLE"}
              onChange={() => onInvolvementChange("MULTI_VEHICLE")}
            />
            <span className="text-sm text-text">
              {t("intake.vehicleInvolvement.multiple")}
            </span>
          </label>
        </div>
      </fieldset>

      {visibleVehicles.length > 0 ? (
        <div className="space-y-4">
          <h3 className="text-base font-semibold text-text">
            {t("intake.vehicles.title")}
          </h3>

          {visibleVehicles.map((vehicle, index) => {
            const summary = `${vehicle.plateNumber || `${t("intake.vehicles.title")} ${index + 1}`} · ${vehicle.make || "—"} ${vehicle.model || ""}`;
            const card = <AccidentVehicleCard
              key={vehicle.clientId}
              vehicle={vehicle}
              index={index + 1}
              canRemove={canRemove}
              isDuplicatePlate={duplicateClientIds.has(vehicle.clientId)}
              incidentDate={incidentDate}
              visualVariant={visualVariant}
              onUpdate={(updates) => onUpdateVehicle(vehicle.clientId, updates)}
              onRemove={() => onRemoveVehicle(vehicle.clientId)}
              onBeginLookup={onBeginLookup}
              onLookupResult={onLookupResult}
              onLookupFailure={onLookupFailure}
            />;
            return visualVariant === "v3" ? <details key={vehicle.clientId} className="v3-vehicle-details" open><summary><span><strong>{summary}</strong><small>{index === 0 ? L("Insured vehicle record", "سجل المركبة المؤمنة") : L("Other involved vehicle", "مركبة أخرى مشتركة")}</small></span><span className={`v3-status ${vehicle.lookupStatus === "found" ? "v3-status-verified" : "v3-status-pending"}`}>{vehicle.lookupStatus === "found" ? L("Verified", "موثقة") : L("Details", "التفاصيل")}</span></summary><div>{card}</div></details> : card;
          })}

          {vehicleInvolvement === "MULTI_VEHICLE" && vehicles.length < 2 && (
            <div className="rounded-xl border border-primary/30 bg-primary/5 p-4 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs">
              <span className="text-text font-medium">
                تم اختيار حادث متعدد المركبات: يرجى إضافة بيانات مركبة الطرف الآخر للمتابعة.
              </span>
              <Button type="button" variant="primary" size="sm" onClick={onAddVehicle}>
                + إضافة المركبة الثانية
              </Button>
            </div>
          )}

          {vehicleInvolvement === "MULTI_VEHICLE" && vehicles.length >= 2 && (
            <Button
              type="button"
              variant="secondary"
              onClick={onAddVehicle}
            >
              + {t("intake.vehicles.add")}
            </Button>
          )}

          {vehicleInvolvement === "SINGLE_VEHICLE" && vehicles.length > 1 && (
            <p className="text-xs text-text-muted">
              {t("intake.vehicles.extraDraftPreserved")}
            </p>
          )}
        </div>
      ) : (
        <p className="text-sm text-text-muted">
          {t("intake.vehicles.selectInvolvementFirst")}
        </p>
      )}
    </div>
  );
}
