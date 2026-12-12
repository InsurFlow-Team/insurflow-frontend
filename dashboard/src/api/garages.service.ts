import apiClient from "./client";
import type { Garage } from "../types/repair";

export async function getGarages(): Promise<Garage[]> {
  const response = await apiClient.get("/garages");
  const raw = response.data?.data ?? response.data;
  if (!Array.isArray(raw)) return [];

  return raw.map((g: Record<string, unknown>) => ({
    id: String(g.id || g._id || ""),
    name: String(g.name || ""),
    city: String(g.city || ""),
    phone: String(g.phone || ""),
  }));
}
