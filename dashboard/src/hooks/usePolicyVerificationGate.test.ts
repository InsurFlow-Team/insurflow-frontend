// @vitest-environment jsdom
import { describe, it, expect, vi, beforeEach } from "vitest";
import { renderHook, act } from "@testing-library/react";
import {
  usePolicyVerificationGate,
  evaluateIncidentDateCompliance,
} from "./usePolicyVerificationGate";
import * as policyService from "../api/policy.service";
import type { PolicyVerificationResponse } from "../types";

vi.mock("../api/policy.service", () => ({
  verifyPolicy: vi.fn(),
}));

const MOCK_ACTIVE_RESPONSE: PolicyVerificationResponse = {
  isEligible: true,
  policy: {
    id: "pol-1",
    policyNumber: "POL-1000",
    status: "ACTIVE",
    startDate: "2026-01-01",
    expiryDate: "2026-12-31",
    policyType: "COMPREHENSIVE",
  },
  vehicle: {
    id: "veh-1",
    plateNumber: "ABC-1234",
    make: "Toyota",
    model: "Camry",
    year: 2023,
    color: "White",
  },
  customer: {
    id: "cust-1",
    fullName: "أحمد محمد",
    phone: "0501234567",
  },
};

describe("usePolicyVerificationGate", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    localStorage.clear();
  });

  it("requires plate or policy number to verify", async () => {
    const { result } = renderHook(() => usePolicyVerificationGate());

    await act(async () => {
      await result.current.verify();
    });

    expect(result.current.contractError?.code).toBe("VALIDATION_ERROR");
    expect(result.current.verifiedPolicy).toBeNull();
  });

  it("requires plate number specifically when caller role is DRIVER", async () => {
    const { result } = renderHook(() => usePolicyVerificationGate());
    act(() => {
      result.current.setCallerRole("DRIVER");
      result.current.setPolicyNumber("POL-1234");
    });

    await act(async () => {
      await result.current.verify();
    });

    expect(result.current.contractError?.code).toBe("VALIDATION_ERROR");
    expect(result.current.contractError?.titleAr).toBe("رقم اللوحة مطلوب");
  });

  it("allows verifying with plate number alone", async () => {
    vi.mocked(policyService.verifyPolicy).mockResolvedValue(MOCK_ACTIVE_RESPONSE);

    const { result } = renderHook(() =>
      usePolicyVerificationGate({ initialPlate: "ABC-1234" }),
    );

    await act(async () => {
      await result.current.verify();
    });

    expect(result.current.verifiedPolicy).toEqual(MOCK_ACTIVE_RESPONSE);
    expect(policyService.verifyPolicy).toHaveBeenCalledWith(
      expect.objectContaining({
        plateNumber: "ABC-1234",
        policyKind: "COMPLEMENTARY",
      }),
    );
  });

  it("omits the optional policyKind filter when a V3 caller disables it", async () => {
    vi.mocked(policyService.verifyPolicy).mockResolvedValue(MOCK_ACTIVE_RESPONSE);
    const { result } = renderHook(() => usePolicyVerificationGate({ initialPlate: "ABC-1234", allowPolicyKindFilter: false }));
    await act(async () => { await result.current.verify(); });
    expect(policyService.verifyPolicy).toHaveBeenCalledWith(expect.objectContaining({ plateNumber: "ABC-1234" }));
    expect(vi.mocked(policyService.verifyPolicy).mock.calls[0]?.[0]).not.toHaveProperty("policyKind");
  });

  it("exposes a safe V3 retry only after an ambiguous policy response", async () => {
    vi.mocked(policyService.verifyPolicy).mockRejectedValueOnce({ response: { status: 409, data: { errors: [{ code: "AMBIGUOUS_POLICY_SELECTION" }] } } });
    const { result } = renderHook(() => usePolicyVerificationGate({ initialPlate: "ABC-1234", allowPolicyKindFilter: false, allowAmbiguousPolicyKindRetry: true }));
    await act(async () => { await result.current.verify(); });
    expect(result.current.hasAmbiguousPolicySelection).toBe(true);
    expect(result.current.contractError?.code).toBe("AMBIGUOUS_POLICY_SELECTION");
  });

  it("retries ambiguity with only the officer-selected backend policy kind", async () => {
    vi.mocked(policyService.verifyPolicy)
      .mockRejectedValueOnce({ response: { status: 409, data: { errors: [{ code: "AMBIGUOUS_POLICY_SELECTION" }] } } })
      .mockResolvedValueOnce(MOCK_ACTIVE_RESPONSE);
    const { result } = renderHook(() => usePolicyVerificationGate({ initialPlate: "ABC-1234", allowPolicyKindFilter: false, allowAmbiguousPolicyKindRetry: true }));
    await act(async () => { await result.current.verify(); });
    await act(async () => { await result.current.retryWithPolicyKind("UNIFIED_COMPULSORY"); });
    expect(vi.mocked(policyService.verifyPolicy).mock.calls[1]?.[0]).toMatchObject({ plateNumber: "ABC-1234", policyKind: "UNIFIED_COMPULSORY" });
    expect(result.current.verifiedPolicy).toEqual(MOCK_ACTIVE_RESPONSE);
  });

  it("does not offer the ambiguity retry for V2/default callers", async () => {
    vi.mocked(policyService.verifyPolicy).mockRejectedValueOnce({ response: { status: 409, data: { errors: [{ code: "AMBIGUOUS_POLICY_SELECTION" }] } } });
    const { result } = renderHook(() => usePolicyVerificationGate({ initialPlate: "ABC-1234" }));
    await act(async () => { await result.current.verify(); });
    expect(result.current.hasAmbiguousPolicySelection).toBe(false);
  });

  it("successfully verifies an active policy and stores it", async () => {
    vi.mocked(policyService.verifyPolicy).mockResolvedValue(MOCK_ACTIVE_RESPONSE);

    const { result } = renderHook(() =>
      usePolicyVerificationGate({ initialPlate: "ABC-1234" }),
    );
    act(() => {
      result.current.setPolicyNumber("POL-1000");
    });

    await act(async () => {
      await result.current.verify();
    });

    expect(result.current.verifiedPolicy).toEqual(MOCK_ACTIVE_RESPONSE);
    expect(result.current.contractError).toBeNull();
  });

  it("allows logging a quick regulatory rejection record with REJ- prefix", async () => {
    vi.mocked(policyService.verifyPolicy).mockRejectedValue({
      response: {
        status: 400,
        data: {
          errors: [{ code: "POLICY_EXPIRED" }],
        },
      },
    });

    const { result } = renderHook(() =>
      usePolicyVerificationGate({ initialPlate: "XYZ-9999" }),
    );
    act(() => {
      result.current.setPolicyNumber("POL-1000");
    });

    await act(async () => {
      await result.current.verify();
    });

    expect(result.current.contractError?.code).toBe("POLICY_EXPIRED");

    act(() => {
      result.current.confirmQuickRejection("وثيقة منتهية ومرفوضة");
    });

    expect(result.current.lastRejectionSaved).not.toBeNull();
    expect(result.current.lastRejectionSaved?.rejectionId).toMatch(/^REJ-\d{4}-\d{4}$/);
    expect(result.current.lastRejectionSaved?.notes).toBe("وثيقة منتهية ومرفوضة");
  });

  it("allows submitting an override request for managerial approval", () => {
    const { result } = renderHook(() =>
      usePolicyVerificationGate({ initialPlate: "ABC-1234" }),
    );

    act(() => {
      result.current.submitOverrideRequest({
        reasonType: "RENEWAL_GRACE_PERIOD",
        justification: "فترة سماح تجديد نظامية بموافقة الإدارة",
      });
    });

    expect(result.current.overrideGranted).toBe(true);
    expect(result.current.overrideRecord).not.toBeNull();
    expect(result.current.overrideRecord?.requestId).toMatch(/^REQ-OVR-\d{4}-\d{4}$/);
    expect(result.current.overrideRecord?.status).toBe("PENDING_ADMIN_APPROVAL");
    expect(result.current.verifiedPolicy?.eligibilityHint).toContain("REQ-OVR-");
  });

  it("evaluates incident date compliance correctly for today, within 48h, past grace, and future", () => {
    const today = new Date().toISOString().slice(0, 10);
    expect(evaluateIncidentDateCompliance(today).status).toBe("TODAY");

    const yesterday = new Date();
    yesterday.setDate(yesterday.getDate() - 1);
    expect(evaluateIncidentDateCompliance(yesterday.toISOString().slice(0, 10)).status).toBe("WITHIN_GRACE_48H");

    const fiveDaysAgo = new Date();
    fiveDaysAgo.setDate(fiveDaysAgo.getDate() - 5);
    const delayed = evaluateIncidentDateCompliance(fiveDaysAgo.toISOString().slice(0, 10));
    expect(delayed.status).toBe("DELAYED_PAST_GRACE");
    expect(delayed.requiresPoliceReport).toBe(true);
    expect(delayed.requiresDelayJustification).toBe(true);

    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);
    expect(evaluateIncidentDateCompliance(tomorrow.toISOString().slice(0, 10)).status).toBe("FUTURE_INVALID");
  });
});
