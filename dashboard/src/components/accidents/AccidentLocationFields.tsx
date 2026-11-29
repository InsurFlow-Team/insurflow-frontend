import { useState } from "react";
import { CheckCircle2, MapPin, ChevronDown, ChevronUp } from "lucide-react";
import { useTranslation } from "../../i18n/context";
import FormField from "../ui/FormField";
import Input from "../ui/Input";
import Select from "../ui/Select";
import LocationMapPicker from "../claim-form/LocationMapPicker";
import { toMapCoordinates } from "../../utils/map";
import type {
  AccidentLocationDraft,
  AccidentLocationDraftUpdates,
} from "../../types/accidents";

const DEFAULT_CENTER: [number, number] = [31.9, 35.3];

const PALESTINIAN_GOVERNORATES = [
  { value: "RAMALLAH_AL_BIREH", label: "رام الله والبيرة" },
  { value: "JERUSALEM", label: "القدس" },
  { value: "NABLUS", label: "نابلس" },
  { value: "HEBRON", label: "الخليل" },
  { value: "BETHLEHEM", label: "بيت لحم" },
  { value: "JENIN", label: "جنين" },
  { value: "TULKARM", label: "طولكرم" },
  { value: "QALQILYA", label: "قلقيلية" },
  { value: "JERICHO", label: "أريحا والأغوار" },
  { value: "SALFIT", label: "سلفيت" },
  { value: "TUBAS", label: "طوباس" },
  { value: "GAZA", label: "غزة" },
  { value: "NORTH_GAZA", label: "شمال غزة" },
  { value: "DEIR_AL_BALAH", label: "دير البلح" },
  { value: "KHAN_YUNIS", label: "خان يونس" },
  { value: "RAFAH", label: "رفح" },
];

interface AccidentLocationFieldsProps {
  location: AccidentLocationDraft;
  onChange: (updates: AccidentLocationDraftUpdates) => void;
}

export default function AccidentLocationFields({
  location,
  onChange,
}: AccidentLocationFieldsProps) {
  const { locale } = useTranslation();
  const isAr = locale === "ar";
  const L = (en: string, ar: string) => (isAr ? ar : en);
  const [showMap, setShowMap] = useState(() => Boolean(toMapCoordinates(location.latitude, location.longitude) && location.pinConfirmed));

  const coords = toMapCoordinates(location.latitude, location.longitude);
  const position: [number, number] | null = coords
    ? [coords.latitude, coords.longitude]
    : null;
  const hasConfirmedPin = Boolean(location.pinConfirmed) && position !== null;

  const handleSelect = (latitude: number, longitude: number) => {
    const formattedLat = Number(latitude.toFixed(6));
    const formattedLng = Number(longitude.toFixed(6));

    onChange({
      latitude: String(formattedLat),
      longitude: String(formattedLng),
      pinConfirmed: true,
    });
  };

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <FormField
          label={L("Governorate", "المحافظة")}
          htmlFor="intake-governorate"
        >
          <Select
            id="intake-governorate"
            value={location.governorate || "RAMALLAH_AL_BIREH"}
            onChange={(e) => onChange({ governorate: e.target.value })}
            options={PALESTINIAN_GOVERNORATES}
          />
        </FormField>

        <FormField
          label={L("Street / Location details", "الشارع / الحي / تفاصيل المكان")}
          htmlFor="intake-location"
        >
          <Input
            id="intake-location"
            type="text"
            placeholder={L("e.g. Al-Irsal St, near clock roundabout", "مثال: شارع الإرسال، بالقرب من دوار الساعة")}
            value={location.description}
            onChange={(e) => onChange({ description: e.target.value })}
          />
        </FormField>
      </div>

      <div className="rounded-xl border border-border bg-surface-muted/40 p-3.5 space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2 text-xs">
            {hasConfirmedPin ? (
              <span className="inline-flex items-center gap-1.5 text-emerald-600 dark:text-emerald-400 font-medium">
                <CheckCircle2 size={15} />
                <span>
                  {L(
                    `Map pin selected (${coords?.latitude.toFixed(3)}, ${coords?.longitude.toFixed(3)})`,
                    `تم تحديد دبوس الخريطة (${coords?.latitude.toFixed(3)}, ${coords?.longitude.toFixed(3)})`,
                  )}
                </span>
              </span>
            ) : position ? (
              <span className="inline-flex items-center gap-1.5 text-warning font-medium">
                <MapPin size={15} />
                <span>
                  {L(
                    "Saved coordinates must be confirmed by selecting the map pin.",
                    "يجب تأكيد الإحداثيات المحفوظة بتحديد الدبوس على الخريطة.",
                  )}
                </span>
              </span>
            ) : (
              <span className="inline-flex items-center gap-1.5 text-muted-foreground">
                <MapPin size={15} />
                <span>
                  {L(
                    "A map pin is required before registration and dispatch.",
                    "تحديد دبوس على الخريطة إلزامي قبل تسجيل البلاغ وتوجيه المعاين.",
                  )}
                </span>
              </span>
            )}
          </div>

          <button
            type="button"
            onClick={() => setShowMap(!showMap)}
            className="inline-flex items-center gap-1 text-xs font-semibold text-primary hover:underline cursor-pointer"
          >
            <span>
              {showMap
                ? L("Hide map preview", "إخفاء معاينة الخريطة")
                : hasConfirmedPin ? L("Inspect or correct pin", "فحص الدبوس أو تصحيحه") : L("Select required map pin", "تحديد الدبوس الإلزامي على الخريطة")}
            </span>
            {showMap ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
          </button>
        </div>

        {showMap && (
            <div className="pt-2 animate-in fade-in duration-300" aria-label={L("Confirmed incident location map", "خريطة موقع الحادث المؤكد")}>
            <LocationMapPicker
              center={position ?? DEFAULT_CENTER}
              selected={position}
              onSelect={handleSelect}
            />
          </div>
        )}
      </div>
    </div>
  );
}
