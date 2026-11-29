import {
  Clock,
  MapPin,
  ShieldAlert,
  ShieldCheck,
  CheckCircle2,
  Sparkles,
  Loader2,
  FileText,
  AlertCircle,
  Car,
} from "lucide-react";
import Button from "../ui/Button";
import type { AccidentIntakeDraft } from "../../types/accidents";
import { hasDuplicatePlates, type VehicleIssueCode } from "../../utils/intakeVehicles";
import type { PartyIssueCode } from "../../utils/intakeParties";

export interface IntakeSidebarSummaryProps {
  draft: AccidentIntakeDraft;
  currentStep: number;
  duplicateBlocked: boolean;
  canProceed: boolean;
  vehicleIssues?: VehicleIssueCode[];
  partyIssues?: PartyIssueCode[];
  onNext: () => void;
  onPrevious: () => void;
  onSaveDraft?: () => void;
  onSubmit: () => void | Promise<void>;
  isSubmitting?: boolean;
}

export default function IntakeSidebarSummary({
  draft,
  currentStep,
  duplicateBlocked,
  canProceed,
  vehicleIssues = [],
  partyIssues = [],
  onNext,
  onPrevious,
  onSaveDraft,
  onSubmit,
  isSubmitting = false,
}: IntakeSidebarSummaryProps) {
  const isVerified = Boolean(draft.verifiedPolicy);
  const hasLocation = Boolean(
    draft.location.latitude && draft.location.longitude,
  );
  const descLength = (draft.description || "").trim().length;
  const hasDescription = descLength >= 15;
  const duplicatePlatesDetected = hasDuplicatePlates(draft.vehicles);

  let completedCount = 0;
  if (isVerified) completedCount += 35;
  if (draft.incidentType && draft.incidentDate) completedCount += 20;
  if (hasDescription) completedCount += 25;
  if (hasLocation) completedCount += 20;

  const insuredPlate =
    draft.verifiedPolicy?.vehicle?.plateNumber ||
    draft.vehicles[0]?.plateNumber ||
    "—";

  const secondVehicle = draft.vehicles[1];

  return (
    <aside className="space-y-4" dir="rtl">
      <div className="rounded-2xl border border-border bg-surface p-5 shadow-sm space-y-4 sticky top-6 transition-all duration-300">
        <div className="flex items-center justify-between border-b border-border pb-3">
          <div className="flex items-center gap-1.5">
            <h4 className="font-semibold text-text text-sm">
              ملخص الجاهزية والاعتماد
            </h4>
            {isVerified && (
              <span className="flex h-2 w-2 rounded-full bg-emerald-500 animate-ping" />
            )}
          </div>

          <span
            className={`font-mono text-xs font-bold px-2.5 py-1 rounded-full transition-all duration-500 ${
              isVerified
                ? "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border border-emerald-500/30 shadow-xs"
                : "bg-surface-muted text-muted-foreground"
            }`}
          >
            {completedCount}%
          </span>
        </div>

        <div className="space-y-1.5">
          <div className="h-2.5 w-full rounded-full bg-surface-muted overflow-hidden">
            <div
              className={`h-full rounded-full transition-all duration-700 ease-out ${
                isVerified ? "bg-emerald-500" : "bg-primary"
              }`}
              style={{ width: `${completedCount}%` }}
            />
          </div>
          <div className="flex items-center justify-between text-[11px] text-muted-foreground">
            <span>
              {isVerified
                ? "تم التحقق من الوثيقة بنجاح ✅"
                : "التحقق من الوثيقة مطلوب أولاً"}
            </span>
            {isVerified && (
              <span className="text-emerald-600 dark:text-emerald-400 font-semibold flex items-center gap-1">
                <Sparkles className="h-3 w-3" />
                <span>+{completedCount}% مكتمل</span>
              </span>
            )}
          </div>
        </div>

        {/* Duplicate Plate Warning Banner */}
        {duplicatePlatesDetected && (
          <div className="rounded-xl border border-destructive/40 bg-destructive/10 p-3 text-xs text-destructive font-medium flex items-center gap-2 shadow-xs animate-in fade-in">
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>
              خطأ: توجد لوحة مركبة مكررة! يرجى تصحيح لوحة الطرف الآخر.
            </span>
          </div>
        )}

        {/* Missing Secondary Vehicle Plate Warning */}
        {currentStep === 2 && vehicleIssues.includes("secondaryPlateRequired") && (
          <div className="rounded-xl border border-destructive/40 bg-destructive/10 p-3 text-xs text-destructive font-medium flex items-center gap-2 shadow-xs animate-in fade-in">
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>
              رقم لوحة المركبة (2) إلزامي للمتابعة إلى الخطوة التالية.
            </span>
          </div>
        )}

        {/* Missing Multiple Vehicles Warning */}
        {currentStep === 2 && vehicleIssues.includes("multipleVehiclesRequired") && (
          <div className="rounded-xl border border-amber-500/40 bg-amber-500/10 p-3 text-xs text-amber-700 dark:text-amber-300 font-medium flex items-center gap-2 shadow-xs animate-in fade-in">
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>
              اخترت حادثاً متعدد الأطراف: يرجى إضافة المركبة الثانية.
            </span>
          </div>
        )}

        {/* Incomplete Party Information in Step 2 */}
        {currentStep === 2 && partyIssues.length > 0 && (
          <div className="rounded-xl border border-amber-500/40 bg-amber-500/10 p-3 text-xs text-amber-800 dark:text-amber-200 font-medium space-y-1 shadow-xs animate-in fade-in">
            <div className="flex items-center gap-1.5 font-bold">
              <AlertCircle className="h-4 w-4 text-amber-600 shrink-0" />
              <span>بيانات أطراف الحادث غير مكتملة:</span>
            </div>
            <ul className="list-disc list-inside space-y-0.5 text-[11px] ps-1">
              {partyIssues.includes("driverNameRequired") && <li>اسم السائق مطلوب.</li>}
              {partyIssues.includes("driverPhoneRequired") && <li>هاتف السائق مطلوب.</li>}
              {partyIssues.includes("driverPhoneInvalid") && <li>هاتف السائق غير صالح (10 أرقام تبدأ بـ 05).</li>}
              {partyIssues.includes("driverNationalIdRequired") && <li>الرقم الوطني للسائق مطلوب (9 أرقام).</li>}
              {partyIssues.includes("driverLicenseRequired") && <li>رقم رخصة القيادة مطلوب.</li>}
              {partyIssues.includes("partyNameRequired") && <li>اسم الطرف الإضافي مطلوب.</li>}
              {partyIssues.includes("partyNationalIdRequired") && <li>الرقم الوطني للطرف الإضافي مطلوب.</li>}
            </ul>
          </div>
        )}

        <div className="space-y-2.5 pt-1 text-xs">
          {/* Policy verification status */}
          <div
            className={`flex items-center justify-between p-2 rounded-lg transition-all duration-300 ${
              isVerified
                ? "bg-emerald-500/10 border border-emerald-500/20"
                : "bg-surface-muted/30"
            }`}
          >
            <span className="text-muted-foreground flex items-center gap-1.5">
              {isVerified ? (
                <ShieldCheck className="h-4 w-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
              ) : (
                <ShieldAlert className="h-4 w-4 text-amber-500 shrink-0" />
              )}
              <span className={isVerified ? "font-semibold text-text" : ""}>
                سريان الوثيقة:
              </span>
            </span>
            <span className="font-semibold">
              {isVerified ? (
                <span className="flex items-center gap-1 text-emerald-700 dark:text-emerald-300 font-bold">
                  <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
                  <span>سارية ومؤهلة</span>
                </span>
              ) : (
                <span className="text-amber-600 dark:text-amber-400">
                  بانتظار التحقق
                </span>
              )}
            </span>
          </div>

          {/* Description status */}
          <div className="flex items-center justify-between px-1">
            <span className="text-muted-foreground flex items-center gap-1.5">
              <FileText className="h-4 w-4 text-muted-foreground" />
              <span>وصف الحادث:</span>
            </span>
            <span className="font-medium text-text">
              {hasDescription ? (
                <span className="text-emerald-600 dark:text-emerald-400 font-medium">
                  مستوفٍ ({descLength} حرفاً) ✓
                </span>
              ) : descLength > 0 ? (
                <span className="text-amber-600 dark:text-amber-400 font-medium">
                  قصير (متبقي {15 - descLength})
                </span>
              ) : (
                <span className="text-destructive font-medium">إلزامي *</span>
              )}
            </span>
          </div>

          {/* Location status */}
          <div className="flex items-center justify-between px-1">
            <span className="text-muted-foreground flex items-center gap-1.5">
              <MapPin className="h-4 w-4 text-muted-foreground" />
              <span>موقع الحادث:</span>
            </span>
            <span className="font-medium text-text">
              {hasLocation ? (
                <span className="text-emerald-600 font-medium">
                  محدد على الخريطة ✓
                </span>
              ) : (
                "غير محدد"
              )}
            </span>
          </div>

          {/* Incident Time */}
          <div className="flex items-center justify-between px-1">
            <span className="text-muted-foreground flex items-center gap-1.5">
              <Clock className="h-4 w-4 text-muted-foreground" />
              <span>وقت البلاغ:</span>
            </span>
            <span className="font-medium text-text font-mono">
              {draft.incidentTime || "الآن"}
            </span>
          </div>

          {/* Vehicle Cards in Sidebar */}
          {draft.verifiedPolicy && (
            <div className="space-y-2 pt-1 border-t border-border/60">
              {/* Insured Vehicle Card */}
              <div className="rounded-xl bg-surface-muted/70 p-2.5 space-y-1 text-[11px] border border-border">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-text flex items-center gap-1">
                    <Car className="h-3.5 w-3.5 text-emerald-600" />
                    <span>المركبة 1 (المؤمَّنة)</span>
                  </span>
                  <span className="font-mono text-emerald-600 dark:text-emerald-400 font-bold">
                    {insuredPlate}
                  </span>
                </div>
                <div className="text-muted-foreground flex justify-between">
                  <span>
                    {draft.verifiedPolicy.vehicle.make}{" "}
                    {draft.verifiedPolicy.vehicle.model}
                  </span>
                  <span>وثيقة: {draft.verifiedPolicy.policy.policyNumber}</span>
                </div>
              </div>

              {/* Second / Third Party Vehicle Card (if multi-vehicle) */}
              {draft.vehicleInvolvement === "MULTI_VEHICLE" && secondVehicle && (() => {
                const isSecondInsured =
                  secondVehicle.role === "INSURED" ||
                  Boolean(secondVehicle.vehicleId && secondVehicle.verifiedPolicy);

                return (
                  <div
                    className={`rounded-xl p-2.5 space-y-1 text-[11px] border ${
                      isSecondInsured
                        ? "bg-emerald-500/5 border-emerald-500/25"
                        : "bg-amber-500/5 border-amber-500/25"
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span
                        className={`font-bold flex items-center gap-1 ${
                          isSecondInsured
                            ? "text-emerald-700 dark:text-emerald-300"
                            : "text-amber-700 dark:text-amber-300"
                        }`}
                      >
                        <Car
                          className={`h-3.5 w-3.5 ${
                            isSecondInsured ? "text-emerald-600" : "text-amber-600"
                          }`}
                        />
                        <span>
                          {isSecondInsured
                            ? "المركبة 2 (مؤمّنة لدينا)"
                            : "المركبة 2 (طرف ثالث)"}
                        </span>
                      </span>
                      <span
                        className={`font-mono font-bold ${
                          isSecondInsured
                            ? "text-emerald-600 dark:text-emerald-400"
                            : "text-amber-600 dark:text-amber-400"
                        }`}
                      >
                        {secondVehicle.plateNumber.trim() ? (
                          secondVehicle.plateNumber.trim()
                        ) : (
                          <span className="text-destructive font-bold bg-destructive/10 px-1.5 py-0.5 rounded text-[10px]">
                            اللوحة مطلوبة *
                          </span>
                        )}
                      </span>
                    </div>
                    <div className="text-muted-foreground flex justify-between">
                      <span>
                        {secondVehicle.make || secondVehicle.model
                          ? `${secondVehicle.make || ""} ${secondVehicle.model || ""}`.trim()
                          : "لم تُحدد المواصفات"}
                      </span>
                      <span
                        className="truncate max-w-[110px]"
                        title={
                          secondVehicle.verifiedPolicy?.policy?.policyNumber ||
                          secondVehicle.thirdPartyInsurer ||
                          ""
                        }
                      >
                        {secondVehicle.verifiedPolicy?.policy?.policyNumber
                          ? `وثيقة: ${secondVehicle.verifiedPolicy.policy.policyNumber}`
                          : secondVehicle.thirdPartyInsurer || "تأمين غير محدد"}
                      </span>
                    </div>
                  </div>
                );
              })()}
            </div>
          )}
        </div>

        <div className="space-y-2 pt-2 border-t border-border">
          {currentStep < 3 ? (
            <Button
              type="button"
              variant="primary"
              onClick={onNext}
              disabled={!canProceed || duplicateBlocked || duplicatePlatesDetected}
              className="w-full justify-center shadow-sm py-2.5 font-semibold"
            >
              <span>المتابعة إلى الخطوة التالية</span>
              <span className="rtl:rotate-180">→</span>
            </Button>
          ) : (
            <Button
              type="button"
              variant="primary"
              onClick={onSubmit}
              disabled={isSubmitting || !canProceed || duplicateBlocked || duplicatePlatesDetected}
              className="w-full justify-center shadow-sm py-2.5 font-semibold bg-emerald-600 hover:bg-emerald-700 text-white"
            >
              {isSubmitting ? (
                <span className="flex items-center gap-2">
                  <Loader2 className="h-5 w-5 animate-spin" />
                  <span>جارٍ تسجيل البلاغ...</span>
                </span>
              ) : (
                <span>اعتماد وتسجيل البلاغ</span>
              )}
            </Button>
          )}

          {!canProceed && currentStep === 2 && (
            <p className="text-[11px] text-amber-600 dark:text-amber-400 text-center font-medium leading-tight">
              يرجى استكمال الحقول المطلوبة للمركبات وأطراف الحادث للمتابعة.
            </p>
          )}

          <div className="flex items-center gap-2">
            {currentStep > 1 && (
              <Button
                type="button"
                variant="secondary"
                size="sm"
                onClick={onPrevious}
                className="flex-1 justify-center"
              >
                السابق
              </Button>
            )}

            {onSaveDraft && (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={onSaveDraft}
                className="flex-1 justify-center text-xs"
              >
                حفظ كمسودة
              </Button>
            )}
          </div>
        </div>
      </div>
    </aside>
  );
}
