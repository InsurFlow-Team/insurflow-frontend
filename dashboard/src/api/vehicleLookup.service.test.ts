import { beforeEach, describe, expect, it, vi } from "vitest";
const mocks = vi.hoisted(() => ({ get: vi.fn() }));
vi.mock("./client", () => ({ default: { get: mocks.get } }));
import { lookupVehicleByPlate } from "./vehicleLookup.service";

describe("lookupVehicleByPlate", () => {
  beforeEach(() => mocks.get.mockReset());
  it("uses the deployed read-only endpoint and only trims/uppercases the plate", async () => {
    const data = { vehicle: { id: "v", plateNumber: "1-1000-H", make: "Kia", model: "Sportage", year: 2022, color: "White" }, customer: null, policies: { compulsory: null, complementary: null }, warnings: [] };
    mocks.get.mockResolvedValue({ data: { success: true, message: "ok", data } });
    await expect(lookupVehicleByPlate(" h-1-1000 ")).resolves.toEqual(data);
    expect(mocks.get).toHaveBeenCalledWith("/vehicles/lookup", { params: { plateNumber: "H-1-1000" } });
  });
});
