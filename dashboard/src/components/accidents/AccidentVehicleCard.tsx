import InsuredVehicleCard from "./vehicles/InsuredVehicleCard";
import ThirdPartyVehicleCard from "./vehicles/ThirdPartyVehicleCard";
import type {
  AccidentVehicleDraft,
  AccidentVehicleDraftUpdates,
  AccidentVehicleLookupStatus,
} from "../../types/accidents";
import type { PolicyVerificationResponse } from "../../types";

type LookupFailureStatus = Extract<
  AccidentVehicleLookupStatus,
  "notFound" | "ambiguous" | "unavailable"
>;

export interface AccidentVehicleCardProps {
  vehicle: AccidentVehicleDraft;
  index: number;
  canRemove: boolean;
  isDuplicatePlate?: boolean;
  incidentDate?: string;
  visualVariant?: "default" | "v3";
  onUpdate: (updates: AccidentVehicleDraftUpdates) => void;
  onRemove: () => void;
  onBeginLookup?: (clientId: string) => void;
  onLookupResult?: (
    clientId: string,
    response: PolicyVerificationResponse,
  ) => void;
  onLookupFailure?: (clientId: string, status: LookupFailureStatus) => void;
}

export default function AccidentVehicleCard({
  vehicle,
  index,
  canRemove,
  isDuplicatePlate,
  incidentDate,
  visualVariant,
  onUpdate,
  onRemove,
  onBeginLookup,
  onLookupResult,
  onLookupFailure,
}: AccidentVehicleCardProps) {
  if (index === 1) {
    return (
      <InsuredVehicleCard vehicle={vehicle} index={index} onUpdate={onUpdate} />
    );
  }

  return (
    <ThirdPartyVehicleCard
      vehicle={vehicle}
      index={index}
      canRemove={canRemove}
      isDuplicatePlate={isDuplicatePlate}
      incidentDate={incidentDate}
      vehicleDiscoveryEnabled={visualVariant === "v3"}
      onUpdate={onUpdate}
      onRemove={onRemove}
      onBeginLookup={onBeginLookup}
      onLookupResult={onLookupResult}
      onLookupFailure={onLookupFailure}
    />
  );
}
