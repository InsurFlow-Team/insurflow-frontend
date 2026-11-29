import apiClient from "./client";
import type { ApiResponse } from "./client";
import type {
  DuplicateCheckRequest,
  DuplicateCheckResponse,
  IncidentDuplicateCheckRequest,
  IncidentDuplicateCheckResponse,
  LinkedReport,
  LinkedReportInput,
} from "../types/accidents";


export async function checkForDuplicateAccident(
  request: DuplicateCheckRequest,
): Promise<DuplicateCheckResponse> {
  const response = await apiClient.post<ApiResponse<DuplicateCheckResponse>>(
    "/claims/duplicate-check",
    request,
  );

  return response.data.data;
}

export async function checkForDuplicateIncident(request: IncidentDuplicateCheckRequest): Promise<IncidentDuplicateCheckResponse> {
  const response = await apiClient.post<ApiResponse<IncidentDuplicateCheckResponse>>("/incidents/duplicate-check", request);
  return response.data.data;
}

export async function linkReportToClaim(
  claimId: string,
  report: LinkedReportInput,
): Promise<LinkedReport> {
  const response = await apiClient.post<ApiResponse<LinkedReport>>(
    `/claims/${claimId}/linked-reports`,
    report,
  );

  return response.data.data;
}
