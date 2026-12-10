// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from "vitest";
import { act, cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";

vi.mock("../../../api/policy.service", () => ({ verifyPolicy: vi.fn() }));
vi.mock("../../../api/vehicleLookup.service", () => ({ lookupVehicleByPlate: vi.fn() }));
vi.mock("../../../contexts/ToastContext", () => ({ toast: vi.fn() }));

import { verifyPolicy } from "../../../api/policy.service";
import { lookupVehicleByPlate } from "../../../api/vehicleLookup.service";
import { i18nContext } from "../../../i18n/context";
import type { PolicyVerificationResponse } from "../../../types";
import type { AccidentVehicleDraft } from "../../../types/accidents";
import ThirdPartyVehicleCard from "./ThirdPartyVehicleCard";

const vehicle = {
  clientId: "vehicle-2", plateNumber: "TP-123", make: "Hyundai", model: "Accent", year: "2022", color: "Silver",
  role: "THIRD_PARTY" as const, lookupStatus: "idle" as const, vehicleId: null, policyId: null, customerId: null, verifiedPolicy: null,
};

function renderCard(locale: "en" | "ar" = "en", vehicleDiscoveryEnabled = false, overrides: Partial<AccidentVehicleDraft> = {}) {
  const onUpdate = vi.fn();
  const onLookupFailure = vi.fn();
  const renderWith = (nextOverrides: Partial<AccidentVehicleDraft>) => (
    <i18nContext.Provider value={{ locale, dir: locale === "ar" ? "rtl" : "ltr", setLocale: vi.fn(), t: vi.fn(), tp: vi.fn() }}>
      <ThirdPartyVehicleCard vehicle={{ ...vehicle, ...nextOverrides }} index={2} canRemove={false} incidentDate="2026-11-19" vehicleDiscoveryEnabled={vehicleDiscoveryEnabled} onUpdate={onUpdate} onRemove={vi.fn()} onLookupFailure={onLookupFailure} />
    </i18nContext.Provider>
  );
  const rendered = render(renderWith(overrides));
  return { onUpdate, onLookupFailure, rerenderCard: (nextOverrides: Partial<AccidentVehicleDraft>) => rendered.rerender(renderWith({ ...overrides, ...nextOverrides })) };
}

function backendError(code: string, category = "validation") {
  return { response: { status: 409, data: { success: false, errors: [{ code }] } }, code: category };
}

afterEach(cleanup);

describe("ThirdPartyVehicleCard lookup outcomes", () => {
  it("keeps the incident role THIRD_PARTY when a company policy is verified", async () => {
    vi.mocked(verifyPolicy).mockResolvedValue({
      isEligible: true,
      policy: { id: "policy-2", policyNumber: "POL-2", status: "ACTIVE", startDate: "2026-01-01", expiryDate: "2026-12-31" },
      vehicle: { id: "vehicle-2", plateNumber: "TP-123", make: "Hyundai", model: "Accent" },
      customer: { id: "customer-2", fullName: "Amina", phone: "0599000000" },
    });
    const { onUpdate } = renderCard();
    fireEvent.click(screen.getByRole("button", { name: /فحص بسجلاتنا/ }));
    expect(await screen.findByText(/POL-2/)).toBeTruthy();
    expect(onUpdate).toHaveBeenCalledWith(expect.objectContaining({ role: "THIRD_PARTY", lookupStatus: "found", policyId: "policy-2" }));
  });

  it.each([
    ["AMBIGUOUS_POLICY_SELECTION", "Multiple policies found for this vehicle; no specific policy has been verified yet.", "ambiguous"],
    ["POLICY_NOT_FOUND", "No policy found in our company's records.", "notFound"],
    ["FORBIDDEN", "Verification unavailable.", "unavailable"],
  ] as const)("handles %s without treating it as a verified policy", async (code, message, status) => {
    vi.mocked(verifyPolicy).mockRejectedValue(backendError(code));
    const { onUpdate, onLookupFailure } = renderCard();
    fireEvent.click(screen.getByRole("button", { name: /فحص بسجلاتنا/ }));
    expect(await screen.findByText(message)).toBeTruthy();
    expect(onLookupFailure).toHaveBeenCalledWith("vehicle-2", status);
    expect(onUpdate).toHaveBeenCalledWith(expect.objectContaining({ role: "THIRD_PARTY", lookupStatus: status, policyId: null }));
    expect(screen.queryByText(code)).toBeNull();
  });

  it("sends the exact plate-only and plate-plus-policy verification payloads", async () => {
    vi.mocked(verifyPolicy).mockRejectedValue(backendError("AMBIGUOUS_POLICY_SELECTION"));
    renderCard();
    fireEvent.click(screen.getByRole("button", { name: /فحص بسجلاتنا/ }));
    await waitFor(() => expect(verifyPolicy).toHaveBeenCalledWith({ plateNumber: "TP-123", policyNumber: undefined, incidentDate: "2026-11-19" }));

    fireEvent.change(screen.getByLabelText("رقم الوثيقة (إن توفر)"), { target: { value: "POL-1001" } });
    fireEvent.click(screen.getByRole("button", { name: /فحص بسجلاتنا/ }));
    await waitFor(() => expect(verifyPolicy).toHaveBeenLastCalledWith({ plateNumber: "TP-123", policyNumber: "POL-1001", incidentDate: "2026-11-19" }));
    expect(verifyPolicy).not.toHaveBeenCalledWith(expect.objectContaining({ policyKind: expect.anything() }));
  });

  it("keeps a successful ineligible response distinct from no-match", async () => {
    vi.mocked(verifyPolicy).mockResolvedValue({
      isEligible: false,
      policy: { id: "policy-2", policyNumber: "POL-2", status: "EXPIRED", startDate: "2025-01-01", expiryDate: "2025-12-31" },
      vehicle: { id: "vehicle-2", plateNumber: "TP-123" },
      customer: { id: "customer-2", fullName: "Amina", phone: "0599000000" },
    });
    const { onUpdate, onLookupFailure } = renderCard();
    fireEvent.click(screen.getByRole("button", { name: /فحص بسجلاتنا/ }));
    expect(await screen.findByText(/POL-2/)).toBeTruthy();
    expect(onUpdate).toHaveBeenCalledWith(expect.objectContaining({ lookupStatus: "found" }));
    expect(onLookupFailure).not.toHaveBeenCalled();
  });

  it("renders Arabic outcome messages in the Arabic locale", async () => {
    vi.mocked(verifyPolicy).mockRejectedValue(backendError("AMBIGUOUS_POLICY_SELECTION"));
    renderCard("ar");
    fireEvent.click(screen.getByRole("button", { name: /فحص بسجلاتنا/ }));
    expect(await screen.findByText("تم العثور على عدة وثائق لهذه المركبة؛ لم يتم التحقق من وثيقة محددة بعد.")).toBeTruthy();
  });

  it("invalidates stale lookup data when plate or policy input changes", () => {
    const { onUpdate } = renderCard();
    fireEvent.change(screen.getByLabelText("رقم لوحة المركبة للفحص"), { target: { value: "TP-456" } });
    expect(onUpdate).toHaveBeenCalledWith({ plateNumber: "TP-456" });
    fireEvent.change(screen.getByLabelText("رقم الوثيقة (إن توفر)"), { target: { value: "POL-OTHER" } });
    expect(onUpdate).toHaveBeenCalledWith(expect.objectContaining({ role: "THIRD_PARTY", lookupStatus: "idle", verifiedPolicy: null, policyId: null }));
  });

  it("ignores an in-flight response after the lookup inputs change", async () => {
    let resolve: (value: PolicyVerificationResponse) => void;
    vi.mocked(verifyPolicy).mockReturnValue(new Promise((r) => { resolve = r; }));
    const { onUpdate } = renderCard();
    fireEvent.click(screen.getByRole("button", { name: /فحص بسجلاتنا/ }));
    fireEvent.change(screen.getByLabelText("رقم لوحة المركبة للفحص"), { target: { value: "TP-456" } });
    await act(async () => {
      resolve!({ isEligible: true, policy: { id: "stale", policyNumber: "POL-STALE", status: "ACTIVE", startDate: "2026-01-01", expiryDate: "2026-12-31" }, vehicle: { id: "stale", plateNumber: "TP-123" }, customer: { id: "customer", fullName: "Amina", phone: "0599000000" } });
    });
    expect(onUpdate).not.toHaveBeenCalledWith(expect.objectContaining({ lookupStatus: "found", policyId: "stale" }));
    expect(screen.queryByText(/POL-STALE/)).toBeNull();
  });

  it("uses discovery, not plate-only verification, for the rendered V3 secondary action", async () => {
    vi.mocked(lookupVehicleByPlate).mockResolvedValue({
      vehicle: { id: "vehicle-2", plateNumber: "1-1001-H", make: "Kia", model: "Sportage", year: 2022, color: "White" },
      customer: { id: "customer-2", fullName: "Amina", phone: "0599000000" },
      policies: {
        compulsory: { id: "comp", policyNumber: "POL-COMP", policyKind: "UNIFIED_COMPULSORY", status: "ACTIVE", startDate: "2026-01-01", expiryDate: "2026-12-31" },
        complementary: { id: "full", policyNumber: "POL-FULL", policyKind: "COMPLEMENTARY", status: "ACTIVE", startDate: "2026-01-01", expiryDate: "2026-12-31" },
      }, warnings: [],
    });
    const { onUpdate } = renderCard("ar", true);
    const plateInput = screen.getAllByDisplayValue("TP-123")[0];
    const search = screen.getByRole("button", { name: "فحص سجلاتنا" });
    expect(plateInput.compareDocumentPosition(search) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    fireEvent.click(search);
    expect((await screen.findAllByText("POL-COMP")).length).toBeGreaterThan(0);
    expect(screen.getAllByText("POL-FULL").length).toBeGreaterThan(0);
    expect(screen.getByText("المركبة مسجلة لدى شركتنا")).toBeTruthy();
    expect(screen.getByText(/تأمين إلزامي موحد · سارية/)).toBeTruthy();
    expect(screen.getByText(/تأمين تكميلي شامل · سارية/)).toBeTruthy();
    expect(screen.queryByText(/UNIFIED_COMPULSORY|COMPLEMENTARY|ACTIVE/)).toBeNull();
    expect(screen.queryByLabelText("شركة تأمين المركبة المشاركة")).toBeNull();
    expect(lookupVehicleByPlate).toHaveBeenCalledWith("TP-123");
    expect(verifyPolicy).not.toHaveBeenCalled();
    expect(onUpdate).toHaveBeenCalledWith(expect.objectContaining({
      registryCustomer: { customerId: "customer-2", fullName: "Amina", phone: "0599000000", source: "VEHICLE_LOOKUP" },
      vehicleId: null,
      policyId: null,
    }));
    expect(screen.queryByText(/تم العثور على عدة وثائق/)).toBeNull();
  });

  it("keeps a previously entered external insurer for explicit review after company discovery", async () => {
    vi.mocked(lookupVehicleByPlate).mockResolvedValue({
      vehicle: { id: "vehicle-2", plateNumber: "1-1001-H", make: "Kia", model: "Sportage", year: 2022, color: "White" }, customer: null,
      policies: { compulsory: { id: "expired", policyNumber: "POL-OLD", policyKind: "UNIFIED_COMPULSORY", status: "EXPIRED", startDate: "2025-01-01", expiryDate: "2025-12-31" }, complementary: null }, warnings: [{ code: "POLICY_EXPIRED" }],
    });
    renderCard("ar", true, { thirdPartyInsurer: "MASHREQ" });
    fireEvent.click(screen.getByRole("button", { name: "فحص سجلاتنا" }));
    expect(await screen.findByText("المركبة مسجلة لدى شركتنا")).toBeTruthy();
    expect(screen.queryByLabelText("شركة تأمين الطرف الآخر")).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "مراجعة شركة التأمين الخارجية" }));
    expect(screen.getByLabelText("شركة تأمين المركبة المشاركة")).toBeTruthy();
  });

  it("clears discovery state and restores manual insurer entry when the searched plate changes", async () => {
    vi.mocked(lookupVehicleByPlate).mockResolvedValue({
      vehicle: { id: "vehicle-2", plateNumber: "1-1001-H", make: "Kia", model: "Sportage", year: 2022, color: "White" }, customer: null,
      policies: { compulsory: { id: "comp", policyNumber: "POL-COMP", policyKind: "UNIFIED_COMPULSORY", status: "ACTIVE", startDate: "2026-01-01", expiryDate: "2026-12-31" }, complementary: null }, warnings: [],
    });
    const { rerenderCard } = renderCard("ar", true);
    fireEvent.click(screen.getByRole("button", { name: "فحص سجلاتنا" }));
    expect(await screen.findByText("المركبة مسجلة لدى شركتنا")).toBeTruthy();
    fireEvent.change(screen.getAllByDisplayValue("TP-123")[0], { target: { value: "TP-456" } });
    rerenderCard({ plateNumber: "TP-456" });
    expect(screen.queryByText("المركبة مسجلة لدى شركتنا")).toBeNull();
    expect(screen.getByLabelText("شركة تأمين المركبة المشاركة")).toBeTruthy();
  });

  it("renders all secondary company policies as read-only records without verification", async () => {
    vi.mocked(lookupVehicleByPlate).mockResolvedValue({ vehicle: { id: "v", plateNumber: "1-1001-H", make: "Kia", model: "Sportage", year: 2022, color: "White" }, customer: null, policies: { compulsory: { id: "comp", policyNumber: "POL-COMP", policyKind: "UNIFIED_COMPULSORY", status: "ACTIVE", startDate: "2026-01-01", expiryDate: "2026-12-31" }, complementary: { id: "cmpl", policyNumber: "POL-CMPL", policyKind: "COMPLEMENTARY", status: "ACTIVE", startDate: "2026-01-01", expiryDate: "2026-12-31" } }, warnings: [] });
    renderCard("ar", true);
    fireEvent.click(screen.getByRole("button", { name: "فحص سجلاتنا" }));
    await screen.findAllByText("POL-CMPL");
    expect(screen.getAllByText("POL-COMP").length).toBeGreaterThan(0);
    expect(screen.queryByRole("button", { name: "اختيار والتحقق" })).toBeNull();
    expect(screen.queryByRole("button", { name: "اختيار وثيقة أخرى" })).toBeNull();
    expect(verifyPolicy).not.toHaveBeenCalled();
  });
});
