import apiClient from "../client";
import type { ApiResponse } from "../client";
import type {
  CreateIncidentPayload,
  IncidentResponseData,
  CreateSubClaimPayload,
  SubClaimResponseData,
  IncidentDetailsData,
  CoverageSuggestionsData,
} from "./types";

function unwrapResponse<T>(resData: ApiResponse<T> | T): T {
  if (resData && typeof resData === "object" && "data" in resData) {
    return (resData as ApiResponse<T>).data;
  }
  return resData as T;
}

export async function createIncident(
  payload: CreateIncidentPayload,
): Promise<IncidentResponseData> {
  const response = await apiClient.post<ApiResponse<IncidentResponseData> | IncidentResponseData>(
    "/incidents",
    payload,
  );
  return unwrapResponse(response.data);
}

export async function getIncidentById(incidentId: string): Promise<IncidentDetailsData> {
  const response = await apiClient.get<ApiResponse<IncidentDetailsData> | IncidentDetailsData>(`/incidents/${incidentId}`);
  const data = unwrapResponse(response.data);
  if (!data || typeof data !== "object" || !Array.isArray(data.vehicles) || !Array.isArray(data.parties) || !Array.isArray(data.claims) || !Array.isArray(data.damagedItems)) {
    throw new Error("MALFORMED_INCIDENT_RESPONSE");
  }
  return data;
}

export async function getCoverageSuggestions(incidentId: string): Promise<CoverageSuggestionsData> {
  const response = await apiClient.get<ApiResponse<CoverageSuggestionsData> | CoverageSuggestionsData>(`/incidents/${incidentId}/coverage-suggestions`);
  const data = unwrapResponse(response.data);
  if (!data || typeof data !== "object" || !Array.isArray(data.vehicles) || !Array.isArray(data.flags)) throw new Error("MALFORMED_COVERAGE_RESPONSE");
  return data;
}

export async function createIncidentClaim(
  incidentId: string,
  payload: CreateSubClaimPayload,
): Promise<SubClaimResponseData> {
  const response = await apiClient.post<ApiResponse<SubClaimResponseData> | SubClaimResponseData>(
    `/incidents/${incidentId}/claims`,
    payload,
  );
  return unwrapResponse(response.data);
}
