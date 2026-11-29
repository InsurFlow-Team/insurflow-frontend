// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import I18nProvider from "../../../i18n/I18nProvider";
import PolicyVerificationGate from "./PolicyVerificationGate";
import * as policyService from "../../../api/policy.service";

vi.mock("../../../api/policy.service", () => ({ verifyPolicy: vi.fn() }));

function renderGate(locale: "ar" | "en") {
  window.localStorage.setItem("sawn.locale", locale);
  return render(<I18nProvider><PolicyVerificationGate initialPlate="ABC-1234" policyKindFilterEnabled={false} ambiguousPolicyKindRetryEnabled /></I18nProvider>);
}

describe("V3 policy ambiguity recovery", () => {
  beforeEach(() => { vi.clearAllMocks(); });
  afterEach(() => { cleanup(); window.localStorage.clear(); });

  it("shows an Arabic progressive choice without exposing the technical code or candidates", async () => {
    vi.mocked(policyService.verifyPolicy).mockRejectedValue({ response: { status: 409, data: { errors: [{ code: "AMBIGUOUS_POLICY_SELECTION" }] } } });
    renderGate("ar");
    fireEvent.click(screen.getByRole("button", { name: "التحقق من سريان الوثيقة" }));
    expect(await screen.findByText("توجد أكثر من وثيقة مسجلة لهذه المركبة")).toBeTruthy();
    expect(screen.getByText("تكميلي / شامل")).toBeTruthy();
    expect(screen.queryByText("AMBIGUOUS_POLICY_SELECTION")).toBeNull();
    expect(screen.getByText(/لا توفر استجابة التحقق الحالية سجلات وثائق مرشحة/)).toBeTruthy();
  });

  it("renders the English choice in LTR and retries only after the officer chooses", async () => {
    vi.mocked(policyService.verifyPolicy)
      .mockRejectedValueOnce({ response: { status: 409, data: { errors: [{ code: "AMBIGUOUS_POLICY_SELECTION" }] } } })
      .mockResolvedValueOnce({ isEligible: true, policy: { id: "p1", policyNumber: "P1", status: "ACTIVE", startDate: "2026-01-01", expiryDate: "2026-12-31" }, vehicle: { id: "v1", plateNumber: "ABC-1234" }, customer: { id: "c1", fullName: "Amina", phone: "0599000000" } });
    renderGate("en");
    fireEvent.click(screen.getByRole("button", { name: "التحقق من سريان الوثيقة" }));
    const choice = await screen.findByRole("button", { name: "Unified compulsory" });
    fireEvent.click(choice);
    expect(vi.mocked(policyService.verifyPolicy).mock.calls[1]?.[0]).toMatchObject({ policyKind: "UNIFIED_COMPULSORY" });
  });
});
