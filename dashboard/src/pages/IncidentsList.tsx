import { useNavigate } from "react-router-dom";
import { AlertTriangle, Plus } from "lucide-react";
import Button from "../components/ui/Button";
import { useTranslation } from "../i18n/context";

export default function IncidentsList() {
  const navigate = useNavigate();
  const { t } = useTranslation();

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-text">{t("incidents.pageTitle")}</h1>
          <p className="mt-1 text-sm text-text-muted">{t("incidents.registerNew")}</p>
        </div>
        <Button
          variant="primary"
          icon={<Plus size={15} />}
          onClick={() => navigate("/claims/intake-v3")}
        >
          {t("incidents.registerNew")}
        </Button>
      </div>
      <div className="flex flex-col items-center justify-center py-20 text-center text-text-muted">
        <AlertTriangle size={40} className="mb-4 text-text-muted/50" />
        <p className="text-sm">قائمة الحوادث قيد التطوير.</p>
      </div>
    </div>
  );
}
