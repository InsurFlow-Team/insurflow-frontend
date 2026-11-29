// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import I18nProvider from "../../../i18n/I18nProvider";
vi.mock("../../../api/vehicleLookup.service", () => ({ lookupVehicleByPlate: vi.fn() }));
vi.mock("../../../api/policy.service", () => ({ verifyPolicy: vi.fn() }));
import { lookupVehicleByPlate } from "../../../api/vehicleLookup.service";
import { verifyPolicy } from "../../../api/policy.service";
import PolicyVerificationGate from "./PolicyVerificationGate";

afterEach(cleanup);
describe("V3 primary vehicle discovery", () => {
  it("discovers real policies before verification and verifies the selected record", async () => {
    vi.mocked(lookupVehicleByPlate).mockResolvedValue({ vehicle: { id: "v", plateNumber: "1-1000-H", make: "Kia", model: "Sportage", year: 2022, color: "White" }, customer: null, policies: { compulsory: { id: "c", policyNumber: "POL-C", policyKind: "UNIFIED_COMPULSORY", status: "ACTIVE", startDate: "2026-01-01", expiryDate: "2026-12-31" }, complementary: { id: "x", policyNumber: "POL-X", policyKind: "COMPLEMENTARY", status: "ACTIVE", startDate: "2026-01-01", expiryDate: "2026-12-31" } }, warnings: [] });
    vi.mocked(verifyPolicy).mockResolvedValue({ isEligible: true, policy: { id: "x", policyNumber: "POL-X", policyKind: "COMPLEMENTARY", status: "ACTIVE", startDate: "2026-01-01", expiryDate: "2026-12-31" }, vehicle: { id: "v", plateNumber: "1-1000-H" }, customer: { id: "u", fullName: "Amina", phone: "0599000000" } });
    render(<I18nProvider><PolicyVerificationGate visualVariant="v3" initialPlate="1-1000-H" policyKindFilterEnabled={false} /></I18nProvider>);
    const plate = screen.getByDisplayValue("1-1000-H");
    const search = screen.getByRole("button", { name: "Search records" });
    expect(plate.compareDocumentPosition(search) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    fireEvent.click(search);
    expect(await screen.findByText("POL-C")).toBeTruthy();
    expect(screen.getByText("POL-X")).toBeTruthy();
    expect(screen.queryByRole("button", { name: "Complementary / comprehensive" })).toBeNull();
    fireEvent.click(screen.getAllByRole("button", { name: "Select and verify" })[1]);
    expect(await screen.findByText(/POL-X/)).toBeTruthy();
    expect(verifyPolicy).toHaveBeenCalledWith(expect.objectContaining({ policyNumber: "POL-X", plateNumber: "1-1000-H" }));
  });
});
