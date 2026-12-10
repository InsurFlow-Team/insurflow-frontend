// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from "vitest";
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
vi.mock("../../../api/vehicleLookup.service", () => ({ lookupVehicleByPlate: vi.fn() }));
import { lookupVehicleByPlate } from "../../../api/vehicleLookup.service";
import type { VehicleLookupData } from "../../../types";
import VehiclePolicyDiscovery from "./VehiclePolicyDiscovery";

const policy = (kind: "UNIFIED_COMPULSORY" | "COMPLEMENTARY") => ({ id: kind, policyNumber: kind === "COMPLEMENTARY" ? "CMP-1" : "CMP-0", policyKind: kind, status: "ACTIVE" as const, startDate: "2026-01-01", expiryDate: "2026-12-31" });
const vehicle = { id: "v", plateNumber: "1-1000-H", make: "Kia", model: "Sportage", year: 2022, color: "White" };
afterEach(cleanup);

describe("VehiclePolicyDiscovery", () => {
  it("renders both real policy slots, null customer, warnings, canonical LTR plate, and selection", async () => {
    vi.mocked(lookupVehicleByPlate).mockResolvedValue({ vehicle, customer: null, policies: { compulsory: policy("UNIFIED_COMPULSORY"), complementary: policy("COMPLEMENTARY") }, warnings: [{ code: "POLICY_EXPIRED", policyKind: "UNIFIED_COMPULSORY" }] });
    const onSelect = vi.fn(); render(<VehiclePolicyDiscovery plateNumber="H-1-1000" onPlateChange={vi.fn()} onSelect={onSelect} />);
    fireEvent.click(screen.getByRole("button", { name: /Search records/ }));
    expect(await screen.findByText("CMP-0")).toBeTruthy();
    expect(screen.getByText("CMP-1")).toBeTruthy();
    expect(screen.getByText("POLICY_EXPIRED")).toBeTruthy();
    expect(screen.getByText("1-1000-H").getAttribute("dir")).toBe("ltr");
    fireEvent.click(screen.getAllByRole("button", { name: /Select and verify/ })[0]);
    expect(onSelect).toHaveBeenCalledWith(expect.objectContaining({ policyNumber: "CMP-0" }), "1-1000-H");
  });
  it("renders no-policy result and an unavailable lookup without blocking manual continuation", async () => {
    vi.mocked(lookupVehicleByPlate).mockResolvedValueOnce({ vehicle, customer: { id: "c", fullName: "Amina", phone: "0599000000" }, policies: { compulsory: null, complementary: null }, warnings: [] });
    const { rerender } = render(<VehiclePolicyDiscovery plateNumber="1-1000-H" onPlateChange={vi.fn()} />);
    fireEvent.click(screen.getByRole("button", { name: /Search records/ }));
    expect(await screen.findByText(/No company policy records/)).toBeTruthy();
    vi.mocked(lookupVehicleByPlate).mockRejectedValueOnce(new Error("403"));
    rerender(<VehiclePolicyDiscovery plateNumber="1-1000-H" onPlateChange={vi.fn()} />);
    fireEvent.click(screen.getByRole("button", { name: /Search records/ }));
    expect(await screen.findByText(/lookup is unavailable/)).toBeTruthy();
  });
  it("ignores a stale lookup after its plate changes", async () => {
    let resolve!: (value: VehicleLookupData) => void;
    vi.mocked(lookupVehicleByPlate).mockReturnValue(new Promise((r) => { resolve = r; }));
    const { rerender } = render(<VehiclePolicyDiscovery plateNumber="H-1-1000" onPlateChange={vi.fn()} />);
    fireEvent.click(screen.getByRole("button", { name: /Search records/ }));
    rerender(<VehiclePolicyDiscovery plateNumber="OTHER-1" onPlateChange={vi.fn()} />);
    await act(async () => resolve({ vehicle, customer: null, policies: { compulsory: policy("UNIFIED_COMPULSORY"), complementary: null }, warnings: [] }));
    expect(screen.queryByText("CMP-0")).toBeNull();
  });
});
