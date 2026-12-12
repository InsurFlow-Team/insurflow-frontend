import apiClient from "./client";
import type {
  RepairOrder,
  CreateRepairOrderPayload,
  UpdateRepairOrderStatusPayload,
} from "../types/repair";

export async function getRepairOrders(claimId: string): Promise<RepairOrder[]> {
  const safeId = String(claimId || "").trim();
  if (!safeId || safeId === "undefined") return [];
  const response = await apiClient.get(`/claims/${safeId}/repair-orders`);
  const raw = response.data?.data ?? response.data;
  return Array.isArray(raw) ? raw : [];
}

export async function createRepairOrder(
  claimId: string,
  payload: CreateRepairOrderPayload,
): Promise<RepairOrder> {
  const safeId = String(claimId || "").trim();
  if (!safeId || safeId === "undefined") {
    throw new Error("معرّف المطالبة غير صالح أو مفقود.");
  }
  const response = await apiClient.post(
    `/claims/${safeId}/repair-orders`,
    payload,
  );
  return response.data?.data ?? response.data;
}

export async function updateRepairOrderStatus(
  claimId: string,
  orderNumber: string,
  payload: UpdateRepairOrderStatusPayload,
): Promise<RepairOrder> {
  const safeId = String(claimId || "").trim();
  if (!safeId || safeId === "undefined") {
    throw new Error("معرّف المطالبة غير صالح أو مفقود.");
  }
  const response = await apiClient.patch(
    `/claims/${safeId}/repair-orders/${orderNumber}/status`,
    payload,
  );
  return response.data?.data ?? response.data;
}
