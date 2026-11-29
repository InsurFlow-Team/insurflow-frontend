import apiClient from "./client";
import type { ApiResponse } from "./client";
import type { VehicleLookupData } from "../types";

/** Read-only company vehicle and recorded-policy discovery. */
export async function lookupVehicleByPlate(plateNumber: string): Promise<VehicleLookupData> {
  const response = await apiClient.get<ApiResponse<VehicleLookupData>>("/vehicles/lookup", {
    params: { plateNumber: plateNumber.trim().toUpperCase() },
  });
  return response.data.data;
}
