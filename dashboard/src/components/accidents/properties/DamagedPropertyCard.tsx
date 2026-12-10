import { useTranslation } from "../../../i18n/context";
import FormField from "../../ui/FormField";
import Input from "../../ui/Input";
import Select from "../../ui/Select";
import Button from "../../ui/Button";
import type { AccidentDamagedPropertyDraft } from "../../../types/accidents";

interface DamagedPropertyCardProps {
  property: AccidentDamagedPropertyDraft;
  onUpdate: (
    updates: Partial<Omit<AccidentDamagedPropertyDraft, "clientId">>,
  ) => void;
  onRemove: () => void;
}

export const PROPERTY_TYPE_OPTIONS = [
  { value: "VEHICLE", labelEn: "Vehicle", labelAr: "مركبة" },
  { value: "BUILDING", labelEn: "Building / Property", labelAr: "مبنى / عقار" },
  { value: "FENCE", labelEn: "Fence / Pole / Barrier", labelAr: "سياج / رصيف / عمود" },
  { value: "OTHER", labelEn: "Other", labelAr: "أخرى" },
];

export default function DamagedPropertyCard({
  property,
  onUpdate,
  onRemove,
}: DamagedPropertyCardProps) {
  const { locale } = useTranslation();
  const isAr = locale === "ar";
  const L = (en: string, ar: string) => (isAr ? ar : en);

  return (
    <div className="space-y-3 rounded-xl border border-border bg-surface p-4">
      <div className="flex items-center justify-between gap-3">
        <h3 className="text-sm font-medium text-text">
          {L("Damaged property", "ممتلك متضرر")}
        </h3>
        <Button
          type="button"
          variant="destructive"
          size="sm"
          onClick={onRemove}
        >
          {L("Remove", "حذف")}
        </Button>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <FormField
          label={L("Property type", "نوع الممتلك")}
          htmlFor={`prop-type-${property.clientId}`}
        >
          <Select
            id={`prop-type-${property.clientId}`}
            value={property.propertyType}
            onChange={(e) =>
              onUpdate({
                propertyType: e.target.value,
              })
            }
            options={PROPERTY_TYPE_OPTIONS.map((opt) => ({
              value: opt.value,
              label: isAr ? opt.labelAr : opt.labelEn,
            }))}
            placeholder="—"
          />
        </FormField>

        <FormField
          label={L("Owner name", "اسم المالك")}
          htmlFor={`prop-owner-${property.clientId}`}
        >
          <Input
            id={`prop-owner-${property.clientId}`}
            type="text"
            value={property.ownerName ?? ""}
            onChange={(e) =>
              onUpdate({
                ownerName: e.target.value || null,
              })
            }
          />
        </FormField>

        <FormField
          label={L("Estimated damage value", "قيمة الضرر التقديرية")}
          htmlFor={`prop-value-${property.clientId}`}
        >
          <Input
            id={`prop-value-${property.clientId}`}
            type="text"
            value={property.estimatedDamageValue ?? ""}
            onChange={(e) =>
              onUpdate({
                estimatedDamageValue: e.target.value || null,
              })
            }
          />
        </FormField>

        <FormField
          label={L("Description", "الوصف")}
          htmlFor={`prop-desc-${property.clientId}`}
          className="sm:col-span-2"
        >
          <Input
            id={`prop-desc-${property.clientId}`}
            type="text"
            value={property.description}
            onChange={(e) =>
              onUpdate({
                description: e.target.value,
              })
            }
          />
        </FormField>
      </div>
    </div>
  );
}
