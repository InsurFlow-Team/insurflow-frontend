// @vitest-environment jsdom
import { describe, expect, it, vi, afterEach } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { useState } from "react";
import AccidentStep2 from "./AccidentStep2";
import type {
  AccidentIntakeDraft,
  AccidentPartyDraft,
  AccidentPartyRole,
} from "../../types/accidents";

function driver(overrides: Partial<AccidentPartyDraft> = {}): AccidentPartyDraft {
  return {
    clientId: "p-1",
    role: "DRIVER",
    fullName: "John Doe",
    phone: "+1234567890",
    nationalId: "123456789",
    licenseNumber: "D-123456",
    vehicleClientId: "veh-1",
    ...overrides,
  };
}

function draftWith(
  parties: AccidentPartyDraft[],
  overrides: Partial<AccidentIntakeDraft> = {},
): AccidentIntakeDraft {
  return {
    source: "DRIVER_APP",
    callerRelationship: null,
    incidentType: "COLLISION",
    vehicleInvolvement: "SINGLE_VEHICLE",
    incidentDate: "2026-10-21",
    incidentTime: "09:00",
    description: "Collision at the intersection",
    location: { description: "", latitude: "", longitude: "" },
    estimatedSpeedKph: "",
    vehicles: [
      {
        clientId: "veh-1",
        plateNumber: "ABC-1234",
        make: "Toyota",
        model: "Camry",
        year: "2022",
        color: "White",
        vehicleId: "v-1",
        policyId: "p-1",
        customerId: "c-1",
        lookupStatus: "found",
        verifiedPolicy: null,
      },
    ],
    parties,
    evidence: [],
    insuredVehicleClientId: "veh-1",
    damagedProperties: [],
    verifiedPolicy: null,
    ...overrides,
  };
}

function renderStep2(draft: AccidentIntakeDraft) {
  return render(
    <AccidentStep2
      draft={draft}
      onSetInsuredVehicle={vi.fn()}
      onSetVerifiedPolicy={vi.fn()}
      onAddParty={vi.fn()}
      onUpdateParty={vi.fn()}
      onRemoveParty={vi.fn()}
      onAddDamagedProperty={vi.fn()}
      onUpdateDamagedProperty={vi.fn()}
      onRemoveDamagedProperty={vi.fn()}
    />,
  );
}

afterEach(cleanup);

describe("AccidentStep2 — party roles", () => {
  it("offers the localized role options, including the third party", () => {
    renderStep2(draftWith([driver()]));

    const roleSelect = screen.getByLabelText(/Role/);
    const labels = Array.from(roleSelect.querySelectorAll("option")).map(
      (option) => option.textContent,
    );
    expect(labels).toEqual([
      "Driver",
      "Policyholder",
      "Owner",
      "Passenger",
      "Pedestrian",
      "Third party",
      "Witness",
      "Authorized representative",
      "Other",
    ]);
  });

  it("switches a party to the third-party role", () => {
    const onUpdateParty = vi.fn();
    render(
      <AccidentStep2
        draft={draftWith([driver()])}
        onSetInsuredVehicle={vi.fn()}
        onSetVerifiedPolicy={vi.fn()}
        onAddParty={vi.fn()}
        onUpdateParty={onUpdateParty}
        onRemoveParty={vi.fn()}
        onAddDamagedProperty={vi.fn()}
        onUpdateDamagedProperty={vi.fn()}
        onRemoveDamagedProperty={vi.fn()}
      />,
    );

    fireEvent.change(screen.getByLabelText(/Role/), {
      target: { value: "THIRD_PARTY" satisfies AccidentPartyRole },
    });

    expect(onUpdateParty).toHaveBeenCalledWith("p-1", {
      role: "THIRD_PARTY",
    });
  });
});

describe("AccidentStep2 — driver gate & inline validation", () => {
  it("renders empty state message when no parties exist", () => {
    renderStep2(draftWith([]));

    expect(screen.getByText("No parties added yet.")).toBeTruthy();
  });

  it("shows inline errors for missing driver fields", () => {
    renderStep2(
      draftWith([
        driver({ nationalId: "", licenseNumber: "" }),
      ]),
    );

    expect(screen.getByText("National ID is required")).toBeTruthy();
    expect(screen.getByText("License number is required")).toBeTruthy();
    expect(screen.queryByText("Name is required")).toBeNull();
  });

  it("stays quiet when the driver card is complete", () => {
    renderStep2(draftWith([driver()]));

    expect(screen.queryByRole("alert")).toBeNull();
    expect(screen.queryByText(/Cannot continue/)).toBeNull();
  });

  it("requires the driver identity fields but not a passenger's", () => {
    renderStep2(
      draftWith([
        driver(),
        driver({
          clientId: "p-2",
          role: "PASSENGER",
          fullName: "",
          phone: "",
          nationalId: "",
          licenseNumber: "",
        }),
      ]),
    );

    const licenseInputs = screen.getAllByLabelText<HTMLInputElement>(/License number/);
    expect(licenseInputs).toHaveLength(1);
    expect(licenseInputs[0].required).toBe(true);

    // A passenger without identity data adds no issues.
    expect(screen.queryByRole("alert")).toBeNull();
  });
});

describe("AccidentStep2 — insertion focus", () => {
  it("scrolls and focuses only the newly added vehicle by its stable client ID", () => {
    const scrollIntoView = vi.fn();
    Object.defineProperty(HTMLElement.prototype, "scrollIntoView", { configurable: true, value: scrollIntoView });
    const FocusHarness = () => {
      const [draft, setDraft] = useState(draftWith([]));
      return <AccidentStep2 visualVariant="v3" draft={draft} onDraftChange={(updates) => setDraft((current) => ({ ...current, ...updates }))} onAddVehicle={() => { const clientId = "new-vehicle"; setDraft((current) => ({ ...current, vehicles: [...current.vehicles, { ...current.vehicles[0], clientId, plateNumber: "", role: "THIRD_PARTY", verifiedPolicy: null }] })); return clientId; }} onUpdateVehicle={vi.fn()} onRemoveVehicle={vi.fn()} onAddParty={() => "unused"} onUpdateParty={vi.fn()} onRemoveParty={vi.fn()} onAddDamagedProperty={vi.fn()} onUpdateDamagedProperty={vi.fn()} onRemoveDamagedProperty={vi.fn()} />;
    };
    render(<FocusHarness />);
    expect(scrollIntoView).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole("button", { name: "Add another vehicle" }));
    expect(scrollIntoView).toHaveBeenCalledWith({ behavior: "smooth", block: "center" });
    expect(document.activeElement?.id).toBe("plate-new-vehicle");
  });

  it("scrolls and focuses a contextual person without scrolling on unrelated renders", () => {
    const scrollIntoView = vi.fn();
    Object.defineProperty(HTMLElement.prototype, "scrollIntoView", { configurable: true, value: scrollIntoView });
    const FocusHarness = () => {
      const [draft, setDraft] = useState(draftWith([]));
      return <AccidentStep2 visualVariant="v3" draft={draft} onAddVehicle={() => "unused"} onUpdateVehicle={vi.fn()} onRemoveVehicle={vi.fn()} onAddParty={(_role, vehicleClientId) => { const clientId = "new-person"; setDraft((current) => ({ ...current, parties: [...current.parties, { clientId, vehicleClientId: vehicleClientId ?? "", role: "OTHER", fullName: "", phone: "", nationalId: "", licenseNumber: "" }] })); return clientId; }} onUpdateParty={vi.fn()} onRemoveParty={vi.fn()} onAddDamagedProperty={vi.fn()} onUpdateDamagedProperty={vi.fn()} onRemoveDamagedProperty={vi.fn()} />;
    };
    render(<FocusHarness />);
    expect(scrollIntoView).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole("button", { name: "Add person to this vehicle" }));
    expect(scrollIntoView).toHaveBeenCalledWith({ behavior: "smooth", block: "center" });
    expect(document.activeElement?.id).toBe("party-role-new-person");
  });
});
