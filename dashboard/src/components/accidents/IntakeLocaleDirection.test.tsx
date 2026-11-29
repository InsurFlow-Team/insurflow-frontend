// @vitest-environment jsdom
import { afterEach, describe, expect, it } from "vitest";
import { cleanup, render } from "@testing-library/react";
import type { ReactNode } from "react";
import I18nProvider from "../../i18n/I18nProvider";
import AccidentStep1 from "./AccidentStep1";
import AccidentStep2 from "./AccidentStep2";
import PolicyVerificationGate from "./verification/PolicyVerificationGate";
import type { AccidentIntakeDraft } from "../../types/accidents";

const DRAFT: AccidentIntakeDraft = {
  source: "CALL_CENTER",
  callerRelationship: "INSURED",
  incidentType: "COLLISION",
  vehicleInvolvement: "SINGLE_VEHICLE",
  incidentDate: "2026-10-25",
  incidentTime: "10:30",
  description: "A sufficiently detailed accident description.",
  location: { description: "Ramallah", latitude: "31.9", longitude: "35.2" },
  estimatedSpeedKph: "60",
  vehicles: [{
    clientId: "vehicle-1",
    plateNumber: "ABC-1234",
    make: "Toyota",
    model: "Camry",
    year: "2022",
    color: "White",
    vehicleId: "vehicle-1",
    policyId: "policy-1",
    customerId: "customer-1",
    lookupStatus: "found",
    verifiedPolicy: null,
  }],
  parties: [],
  evidence: [],
  insuredVehicleClientId: "vehicle-1",
  damagedProperties: [],
  verifiedPolicy: null,
  duplicateOverrideReason: null,
};

function renderEnglish(ui: ReactNode) {
  return render(<I18nProvider>{ui}</I18nProvider>);
}

afterEach(() => {
  cleanup();
  window.localStorage.clear();
  document.documentElement.dir = "ltr";
  document.documentElement.lang = "en";
});

describe("V2 intake locale direction", () => {
  it("uses LTR direction for English policy and intake step containers", () => {
    const policy = renderEnglish(
      <PolicyVerificationGate initialPlate="ABC-1234" initialDate="2026-10-25" />,
    );
    expect(policy.container.firstElementChild?.getAttribute("dir")).toBe("ltr");
    policy.unmount();

    const step1 = renderEnglish(
      <AccidentStep1 draft={DRAFT} onDraftChange={() => {}} onLocationChange={() => {}} />,
    );
    expect(step1.container.firstElementChild?.getAttribute("dir")).toBe("ltr");
    step1.unmount();

    const step2 = renderEnglish(
      <AccidentStep2
        draft={DRAFT}
        onAddParty={() => {}}
        onUpdateParty={() => {}}
        onRemoveParty={() => {}}
        onAddDamagedProperty={() => {}}
        onUpdateDamagedProperty={() => {}}
        onRemoveDamagedProperty={() => {}}
      />,
    );
    expect(step2.container.firstElementChild?.getAttribute("dir")).toBe("ltr");
  });
});
