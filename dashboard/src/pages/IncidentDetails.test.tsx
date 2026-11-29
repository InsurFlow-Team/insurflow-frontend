// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import I18nProvider from "../i18n/I18nProvider";
import IncidentDetails from "./IncidentDetails";
import * as incidents from "../api/incidents/service";
import type { IncidentDetailsData } from "../api/incidents/types";

vi.mock("../api/incidents/service", () => ({ getIncidentById: vi.fn() }));

const incident: IncidentDetailsData = {
  id: "6745a1f0c3b2a10011aa0001", incidentNumber: "INC-SAWN-0007", incidentDate: "2026-11-25", incidentAt: "2026-11-25T07:30:00.000Z", reportedAt: null, incidentType: "COLLISION", incidentLocation: "Ramallah", incidentDescription: null, incidentCoordinates: { latitude: 31.9, longitude: 35.2, capturedAt: null }, governorate: "RAMALLAH_AL_BIREH", reportSource: "AGREED_STATEMENT", eKrokaReference: null, policeReportNumber: null, injuriesReported: false, accidentArea: "PALESTINIAN_AREA",
  vehicles: [{ id: "v1", vehicleRole: "INSURED", plateRegion: "PALESTINIAN", plateNumber: "1-1000-H", vehicleId: "company-v1", make: "Kia", model: "Picanto", year: 2021, insurerName: null, vehicleUse: null, lienholderBank: null }, { id: "v2", vehicleRole: "THIRD_PARTY", plateRegion: "PALESTINIAN", plateNumber: "7-4455-B", vehicleId: null, make: null, model: null, year: null, insurerName: "Other Insurance", vehicleUse: null, lienholderBank: null }],
  parties: [{ id: "p1", role: "POLICYHOLDER", partyType: "PERSON", fullName: "Ahmad Saleh", idType: "PALESTINIAN_ID", idNumber: "401234567", phone: "+970599000111", licenseClass: null, licenseExpiry: null, vehicleRef: "v1" }, { id: "p2", role: "THIRD_PARTY_DRIVER", partyType: "PERSON", fullName: "Khaled Nasser", idType: null, idNumber: null, phone: null, licenseClass: "B", licenseExpiry: null, vehicleRef: "v2" }, { id: "p3", role: "WITNESS", partyType: "PERSON", fullName: "Mona", idType: null, idNumber: null, phone: null, licenseClass: null, licenseExpiry: null, vehicleRef: null }],
  damagedItems: [], reporter: { partyRef: "p1", capacity: "POLICYHOLDER" }, createdAt: "2026-11-25T09:02:11.000Z", claims: [],
};

function renderPage() { return render(<I18nProvider><MemoryRouter initialEntries={["/incidents/i1"]}><Routes><Route path="/incidents/:incidentId" element={<IncidentDetails />} /><Route path="/claims/:claimId" element={<p>Claim details route</p>} /></Routes></MemoryRouter></I18nProvider>); }
afterEach(() => { cleanup(); vi.clearAllMocks(); });

describe("IncidentDetails", () => {
  it("shows a claim-free incident, resolved reporter, and vehicle relationships", async () => {
    vi.mocked(incidents.getIncidentById).mockResolvedValue(incident);
    renderPage();
    expect(await screen.findByText("INC-SAWN-0007")).toBeTruthy();
    expect(screen.getAllByText("Ahmad Saleh")).toHaveLength(2);
    expect(screen.getByText("Khaled Nasser")).toBeTruthy();
    expect(screen.getByText(/Mona/)).toBeTruthy();
    expect(screen.getByText("Registered incident without claims")).toBeTruthy();
    expect(screen.getByRole("link", { name: "Open claim" }).getAttribute("href")).toBe("/incidents/6745a1f0c3b2a10011aa0001/claims/new");
  });
  it("links returned claims without inferring a vehicle relationship", async () => {
    vi.mocked(incidents.getIncidentById).mockResolvedValue({ ...incident, claims: [{ id: "c1", claimNumber: "CLM-SAWN-42", claimType: "OWN_DAMAGE", status: "NEW", plateNumber: null }] });
    renderPage();
    const claim = await screen.findByRole("link", { name: /CLM-SAWN-42/ });
    expect(claim.getAttribute("href")).toBe("/claims/c1");
  });
  it("handles legacy reporter, nullable data, and empty arrays", async () => {
    vi.mocked(incidents.getIncidentById).mockResolvedValue({ ...incident, incidentAt: null, incidentCoordinates: null, reporter: null, vehicles: [], parties: [], damagedItems: [] });
    renderPage();
    expect(await screen.findByText("Reporter was not recorded.")).toBeTruthy();
    expect(screen.getByText("No vehicles were recorded.")).toBeTruthy();
    expect(screen.getByText("No damaged items were recorded.")).toBeTruthy();
  });
  it("shows a retryable localized page error for API failures including 401 and 403 envelopes without errors", async () => {
    vi.mocked(incidents.getIncidentById).mockRejectedValue({ response: { status: 403, data: { message: "Forbidden" } } });
    renderPage();
    expect(await screen.findByText("Unable to load incident")).toBeTruthy();
    expect(screen.getByRole("button", { name: "Try Again" })).toBeTruthy();
    await waitFor(() => expect(incidents.getIncidentById).toHaveBeenCalledWith("i1"));
  });
});
