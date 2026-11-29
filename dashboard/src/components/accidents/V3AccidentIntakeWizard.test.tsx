// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import I18nProvider from "../../i18n/I18nProvider";
import V3AccidentIntakeWizard, { type V3VisualPreviewData } from "./V3AccidentIntakeWizard";
import { lookupVehicleByPlate } from "../../api/vehicleLookup.service";

vi.mock("../../api/vehicleLookup.service", () => ({ lookupVehicleByPlate: vi.fn() }));

const preview: V3VisualPreviewData = { initialStep: 5, duplicateCandidates: [], draft: {
  source: "CALL_CENTER", callerRelationship: null, incidentType: "COLLISION", vehicleInvolvement: "SINGLE_VEHICLE", incidentDate: "2026-11-25", incidentTime: "10:30", description: "Complete facts retained during review editing.", location: { description: "Ramallah", latitude: "31.9", longitude: "35.2", pinConfirmed: true }, estimatedSpeedKph: "",
  vehicles: [{ clientId: "v1", role: "INSURED", plateNumber: "1-1000-H", make: "Kia", model: "Picanto", year: "2021", color: "White", vehicleId: "db-v1", policyId: null, customerId: null, lookupStatus: "found", verifiedPolicy: null }],
  parties: [{ clientId: "p1", vehicleClientId: "v1", role: "POLICYHOLDER", fullName: "Ahmad Saleh", phone: "0599000111", nationalId: "401234567", licenseNumber: "" }, { clientId: "p2", vehicleClientId: "v1", role: "DRIVER", fullName: "Nabil Saleh", phone: "0599000112", nationalId: "401234568", licenseNumber: "B" }], reporterCapacity: "POLICYHOLDER", reporterPartyClientId: "p1", evidence: [], insuredVehicleClientId: "v1", damagedProperties: [], verifiedPolicy: null, duplicateOverrideReason: null,
} };

beforeEach(() => { window.localStorage.clear(); vi.clearAllMocks(); });
afterEach(cleanup);
describe("V3 incident workflow", () => {
  it("renders the implemented five-step order without a policy-verification prerequisite", () => {
    render(<I18nProvider><V3AccidentIntakeWizard /></I18nProvider>);
    expect(screen.getByRole("heading", { name: "Reporter and vehicle" })).toBeTruthy();
    expect(screen.getByRole("button", { name: /2\. Accident facts and location/ })).toBeTruthy();
    expect(screen.getByRole("button", { name: /3\. Vehicles and people/ })).toBeTruthy();
    expect(screen.getByRole("button", { name: /4\. Duplicate comparison/ })).toBeTruthy();
    expect(screen.getByRole("button", { name: /5\. Review and save incident/ })).toBeTruthy();
    expect(screen.queryByText("Verify policy fixture")).toBeNull();
  });
  it("renders readable Arabic V3 step titles and current-step heading", () => {
    window.localStorage.setItem("sawn.locale", "ar");
    render(<I18nProvider><V3AccidentIntakeWizard /></I18nProvider>);
    expect(screen.getByRole("heading", { name: "المبلّغ والمركبة" })).toBeTruthy();
    expect(screen.getByRole("button", { name: /2\. وقائع الحادث والموقع/ })).toBeTruthy();
    expect(screen.getAllByText("حدد صفة المبلّغ وابحث عن المركبة المؤمّنة الأساسية.").length).toBeGreaterThan(0);
  });
  it("shows confirmed location and reporter details in the final review", () => {
    render(<I18nProvider><V3AccidentIntakeWizard preview={preview} /></I18nProvider>);
    expect(screen.getByText(/Confirmed map pin: 31\.900000, 35\.200000/)).toBeTruthy();
    expect(screen.getByTestId("review-reporter").textContent).toContain("Ahmad Saleh");
  });
  it("returns directly to review after editing vehicles and people", () => {
    render(<I18nProvider><V3AccidentIntakeWizard preview={preview} /></I18nProvider>);
    fireEvent.click(screen.getByRole("button", { name: "Edit vehicles and people" }));
    expect(screen.getAllByText("Save changes and return to review")).toHaveLength(1);
    fireEvent.click(screen.getAllByRole("button", { name: "Save changes and return to review" })[0]);
    expect(screen.getByRole("heading", { name: "Incident readiness summary" })).toBeTruthy();
  });
  it("allows a complete policyholder reporter to continue without an unrelated driver", () => {
    const policyholderOnly = {
      ...preview,
      initialStep: 3 as const,
      draft: { ...preview.draft, parties: [preview.draft.parties[0]] },
    };
    render(<I18nProvider><V3AccidentIntakeWizard preview={policyholderOnly} /></I18nProvider>);
    expect((screen.getByRole("button", { name: "Continue" }) as HTMLButtonElement).disabled).toBe(false);
  });

  it("revalidates restored registry linkage for an unchanged canonical plate", async () => {
    vi.mocked(lookupVehicleByPlate).mockResolvedValue({
      vehicle: { id: "db-v1", plateNumber: "1-1000-H", make: "Kia", model: "Picanto", year: 2021, color: "White" },
      customer: null,
      policies: { compulsory: null, complementary: null },
      warnings: [],
    });
    window.localStorage.setItem("sawn.fnol_v3_delivery_1_draft", JSON.stringify({ draft: preview.draft, savedAt: "2026-11-25T10:30:00.000Z" }));
    render(<I18nProvider><V3AccidentIntakeWizard /></I18nProvider>);
    expect(await screen.findByText(/This insured vehicle is linked to the company registry/)).toBeTruthy();
    expect(lookupVehicleByPlate).toHaveBeenCalledWith("1-1000-H");
  });

  it("does not restore registry linkage when the canonical plate changed", async () => {
    vi.mocked(lookupVehicleByPlate).mockResolvedValue({
      vehicle: { id: "db-v2", plateNumber: "9-9999-X", make: "Kia", model: "Picanto", year: 2021, color: "White" },
      customer: null,
      policies: { compulsory: null, complementary: null },
      warnings: [],
    });
    window.localStorage.setItem("sawn.fnol_v3_delivery_1_draft", JSON.stringify({ draft: preview.draft, savedAt: "2026-11-25T10:30:00.000Z" }));
    render(<I18nProvider><V3AccidentIntakeWizard /></I18nProvider>);
    await waitFor(() => expect(lookupVehicleByPlate).toHaveBeenCalledWith("1-1000-H"));
    expect(screen.queryByText(/This insured vehicle is linked to the company registry/)).toBeNull();
    expect(screen.getByText(/You can register the incident without a company vehicle link/)).toBeTruthy();
  });

  it("warns before saving when the insured vehicle is unlinked and renders its plate LTR", () => {
    const unlinked = {
      ...preview,
      draft: { ...preview.draft, vehicles: [{ ...preview.draft.vehicles[0], vehicleId: null, lookupStatus: "idle" as const }] },
    };
    render(<I18nProvider><V3AccidentIntakeWizard preview={unlinked} /></I18nProvider>);
    expect(screen.getByTestId("review-vehicle-link-warning")).toBeTruthy();
    expect(screen.getByTestId("save-vehicle-link-warning")).toBeTruthy();
    const plate = screen.getByText("1-1000-H");
    expect(plate.tagName).toBe("BDI");
    expect(plate.getAttribute("dir")).toBe("ltr");
    expect(screen.queryByRole("button", { name: "Continue" })).toBeNull();
  });

  it("localizes the duplicate review message and keeps potential matches advisory", () => {
    window.localStorage.setItem("sawn.locale", "ar");
    const candidates = [
      { claimId: "c1", claimNumber: "INC-1", status: "NEW", incidentDate: "2026-11-25", incidentTime: null, locationAddress: null, plateNumbers: [], matchStrength: "MEDIUM", signals: { plate: true, date: true, time: false, location: false } },
      { claimId: "c2", claimNumber: "INC-2", status: "NEW", incidentDate: "2026-11-25", incidentTime: null, locationAddress: null, plateNumbers: [], matchStrength: "MEDIUM", signals: { plate: true, date: true, time: false, location: false } },
    ] as V3VisualPreviewData["duplicateCandidates"];
    render(<I18nProvider><V3AccidentIntakeWizard preview={{ ...preview, duplicateCandidates: candidates }} /></I18nProvider>);
    expect(screen.getByText(/عثر فحص التكرار على 2 حادث مشابه محتمل/)).toBeTruthy();
    expect(screen.getByText(/استشارية ولا تمنع حفظ الحادث/)).toBeTruthy();
  });
});
