import { useState } from "react";
import { useTranslation } from "../../../i18n/context";
import FormField from "../../ui/FormField";
import Input from "../../ui/Input";
import Select from "../../ui/Select";
import Button from "../../ui/Button";
import type {
  AccidentPartyDraft,
  AccidentPartyRole,
} from "../../../types/accidents";
import type { MessageKey } from "../../../i18n";
import { isValidPhoneNumber } from "../../../utils/intakeParties";

interface AccidentPartyCardProps {
  party: AccidentPartyDraft;
  vehicleOptions: { value: string; label: string }[];
  contextualVehicleClientId?: string;
  onUpdate: (updates: Partial<Omit<AccidentPartyDraft, "clientId">>) => void;
  onRemove: () => void;
}

const PARTY_ROLES: AccidentPartyRole[] = [
  "DRIVER",
  "POLICYHOLDER",
  "OWNER",
  "PASSENGER",
  "PEDESTRIAN",
  "THIRD_PARTY",
  "WITNESS",
  "AUTHORIZED_REPRESENTATIVE",
  "OTHER",
];

const PARTY_ROLE_KEYS: Record<AccidentPartyRole, MessageKey> = {
  DRIVER: "partyRole.driver",
  POLICYHOLDER: "partyRole.owner",
  AUTHORIZED_REPRESENTATIVE: "partyRole.other",
  WITNESS: "partyRole.other",
  OWNER: "partyRole.owner",
  PASSENGER: "partyRole.passenger",
  PEDESTRIAN: "partyRole.other",
  THIRD_PARTY: "partyRole.thirdParty",
  OTHER: "partyRole.other",
};

export default function AccidentPartyCard({
  party,
  vehicleOptions,
  contextualVehicleClientId,
  onUpdate,
  onRemove,
}: AccidentPartyCardProps) {
  const { locale, t } = useTranslation();
  const isAr = locale === "ar";
  const L = (en: string, ar: string) => (isAr ? ar : en);
  const [editingVehicle, setEditingVehicle] = useState(false);
  const showVehicleSelector = !contextualVehicleClientId || editingVehicle;
  const partyRoleLabel = (role: AccidentPartyRole) => role === "POLICYHOLDER"
    ? L("Policyholder", "حامل الوثيقة")
    : role === "PEDESTRIAN"
      ? L("Pedestrian", "مشاة")
    : role === "WITNESS"
    ? L("Witness", "شاهد")
    : role === "AUTHORIZED_REPRESENTATIVE"
      ? L("Authorized representative", "ممثل مفوض")
        : t(PARTY_ROLE_KEYS[role]);

  return (
    <div id={`party-card-${party.clientId}`} className="scroll-mt-24 space-y-3 rounded-xl border border-border bg-surface p-4">
      <div className="flex items-center justify-between gap-3">
        <div><h3 className="text-sm font-medium text-text">{L("Party", "طرف")}</h3><p className="mt-0.5 text-[11px] text-text-muted">{L("Accident role: ", "دور الحادث: ")}{partyRoleLabel(party.role)} · {L("Insurance relationship is determined only from verified policy data.", "تحدد العلاقة التأمينية من بيانات الوثيقة الموثقة فقط.")}</p></div>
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
          label={L("Role", "الدور")}
          htmlFor={`party-role-${party.clientId}`}
        >
          <Select
            id={`party-role-${party.clientId}`}
            value={party.role}
            onChange={(e) =>
              onUpdate({
                role: e.target.value as AccidentPartyRole,
              })
            }
            options={PARTY_ROLES.map((role) => ({
              value: role,
               label: partyRoleLabel(role),
            }))}
          />
        </FormField>

        <FormField
          label={L("Full name", "الاسم الكامل")}
          htmlFor={`party-name-${party.clientId}`}
          required={party.role === "DRIVER"}
          error={
            party.role === "DRIVER" && !party.fullName.trim()
              ? L("Name is required", "الاسم مطلوب")
              : undefined
          }
        >
          <Input
            id={`party-name-${party.clientId}`}
            type="text"
            value={party.fullName}
            onChange={(e) => onUpdate({ fullName: e.target.value })}
          />
        </FormField>

        <FormField
          label={L("Phone", "رقم الجوال الفلسطيني (05XXXXXXXX أو +9705XXXXXXXX)")}
          htmlFor={`party-phone-${party.clientId}`}
          required={party.role === "DRIVER"}
          error={
            party.role === "DRIVER" && !party.phone.trim()
              ? L("Phone is required", "رقم الجوال مطلوب للتواصل")
              : party.phone.trim() && !isValidPhoneNumber(party.phone)
              ? L(
                   "Use 05XXXXXXXX or +9705XXXXXXXX",
                   "استخدم 05XXXXXXXX أو +9705XXXXXXXX",
                )
              : undefined
          }
        >
          <Input
            id={`party-phone-${party.clientId}`}
            type="tel"
            inputMode="tel"
            maxLength={14}
            placeholder="0591234567 أو +970591234567"
            value={party.phone}
            onChange={(e) => {
              const val = e.target.value;
              const filtered = val.startsWith("+")
                ? "+" + val.slice(1).replace(/\D/g, "").slice(0, 12)
                : val.replace(/\D/g, "").slice(0, 10);
              onUpdate({ phone: filtered });
            }}
          />
        </FormField>

        <FormField
          label={L("National ID", "رقم الهوية الوطنية (9 أرقام)")}
          htmlFor={`party-nid-${party.clientId}`}
          required={party.role !== "PASSENGER"}
          error={
            party.role !== "PASSENGER"
              ? !party.nationalId.trim()
                ? L("National ID is required", "رقم الهوية إلزامي")
                : party.nationalId.trim().length !== 9
                ? L("Must be exactly 9 digits", "رقم الهوية يجب أن يتكون من 9 أرقام")
                : undefined
              : undefined
          }
        >
          <Input
            id={`party-nid-${party.clientId}`}
            type="text"
            inputMode="numeric"
            maxLength={9}
            placeholder="900123456"
            value={party.nationalId}
            onChange={(e) => {
              const digitsOnly = e.target.value.replace(/\D/g, "").slice(0, 9);
              onUpdate({ nationalId: digitsOnly });
            }}
          />
        </FormField>

        {party.role === "DRIVER" && <FormField
          label={L("License number", "رقم رخصة القيادة")}
          htmlFor={`party-license-${party.clientId}`}
          required={party.role === "DRIVER"}
          error={
            party.role === "DRIVER" && !party.licenseNumber.trim()
              ? L("License number is required", "رخصة القيادة مطلوبة للسائق")
              : undefined
          }
        >
          <Input
            id={`party-license-${party.clientId}`}
            type="text"
            value={party.licenseNumber}
            required={party.role === "DRIVER"}
            onChange={(e) =>
              onUpdate({
                licenseNumber: e.target.value,
              })
            }
          />
        </FormField>}

        {showVehicleSelector && <FormField
          label={L("Linked vehicle", "المركبة المرتبطة")}
          htmlFor={`party-vehicle-${party.clientId}`}
        >
          <Select
            id={`party-vehicle-${party.clientId}`}
            value={party.vehicleClientId}
            onChange={(e) =>
              onUpdate({
                vehicleClientId: e.target.value,
              })
            }
            options={vehicleOptions}
            placeholder="—"
          />
        </FormField>}
      </div>
      {contextualVehicleClientId && !editingVehicle && <button type="button" className="text-xs font-semibold text-primary hover:underline" onClick={() => setEditingVehicle(true)}>{L("Reassign to another vehicle", "تغيير المركبة المرتبطة")}</button>}
    </div>
  );
}
