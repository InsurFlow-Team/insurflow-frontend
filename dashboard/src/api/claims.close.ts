import apiClient, { type ApiResponse } from "./client";
import type { ClaimPaymentSummary, CloseClaimPayload, CloseClaimResult } from "../types/repair";

export async function getClaimPayments(
  claimId: string,
): Promise<ClaimPaymentSummary> {
  const response = await apiClient.get<ApiResponse<ClaimPaymentSummary>>(
    `/claims/${claimId}/payments`,
  );
  return response.data.data;
}

export async function closeClaim(
  claimId: string,
  payload: CloseClaimPayload,
): Promise<CloseClaimResult> {
  const response = await apiClient.post<ApiResponse<CloseClaimResult>>(
    `/claims/${claimId}/close`,
    payload,
  );
  return response.data.data;
}
