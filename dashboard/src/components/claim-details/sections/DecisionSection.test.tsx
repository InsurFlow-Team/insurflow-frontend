// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { ComponentProps } from "react";
import type { ClaimDetails } from "../../../types";
import type { ClaimPaymentSummary } from "../../../types/repair";
import I18nProvider from "../../../i18n/I18nProvider";
import DecisionSection from "./DecisionSection";

const { authRole, toast } = vi.hoisted(() => ({
  authRole: { value: "ADMIN" },
  toast: vi.fn(),
}));

vi.mock("../../../contexts/AuthContext", () => ({
  useAuth: () => ({ user: { role: authRole.value } }),
}));

vi.mock("../../../contexts/ToastContext", () => ({ toast }));

vi.mock("../../../api/claims.service", () => ({
  getClaimPayments: vi.fn(),
  closeClaim: vi.fn(),
}));

vi.mock("../../../api/client", () => ({
  getApiErrorCode: vi.fn(),
  getApiErrorMessage: vi.fn(() => "Fallback error"),
  getApiServerMessage: vi.fn(),
}));

import { closeClaim, getClaimPayments } from "../../../api/claims.service";
import { getApiErrorCode, getApiServerMessage } from "../../../api/client";

const baseClaim: ClaimDetails = {
  id: "claim-1",
  claimNumber: "CLM-1",
  status: "APPROVED",
  statusEnteredAt: "2026-11-01T00:00:00.000Z",
  statusDueAt: null,
  incidentType: "COLLISION",
  incidentLocation: "Riyadh",
  incidentCoordinates: null,
  createdAt: "2026-11-01T00:00:00.000Z",
  updatedAt: "2026-11-01T00:00:00.000Z",
  customer: { name: "Customer", phone: "123" },
  vehicle: { plateNumber: "A-1", make: "Make", model: "Model", year: 2026, color: "White" },
  policy: null,
  assignment: { assignedTo: null, assignedBy: null, assignedAt: null, priority: "MEDIUM", assignmentNotes: null },
  accident: null,
  location: null,
  evidence: [],
  signature: null,
  decisionNotes: null,
  closedBy: null,
  closedAt: null,
  closingNotes: null,
  timeline: [],
  statusHistory: [],
  createdBy: null,
};

const paid = {
  entries: [],
  paidTotals: { indemnity: 100, expense: 0 },
  approved: 100,
  remaining: 0,
  paymentStatus: "PAID" as const,
};

function renderSection(options: Partial<ComponentProps<typeof DecisionSection>> = {}) {
  return render(
    <I18nProvider>
      <DecisionSection
        claim={baseClaim}
        canDecide={false}
        deciding={false}
        onApprove={vi.fn()}
        onReject={vi.fn()}
        {...options}
      />
    </I18nProvider>,
  );
}

describe("DecisionSection closure safety", () => {
  beforeEach(() => {
    authRole.value = "ADMIN";
    vi.clearAllMocks();
    vi.mocked(getClaimPayments).mockResolvedValue(paid);
    vi.mocked(closeClaim).mockResolvedValue({
      id: "claim-1", claimNumber: "CLM-1", status: "CLOSED", closedBy: "Admin", closedAt: "2026-11-10T00:00:00.000Z", closingNotes: "done",
    });
    vi.mocked(getApiErrorCode).mockReturnValue(null);
    vi.mocked(getApiServerMessage).mockReturnValue(null);
  });

  afterEach(() => cleanup());

  it("fails closed while payment eligibility is loading", () => {
    vi.mocked(getClaimPayments).mockReturnValue(new Promise(() => {}));
    renderSection();
    expect((screen.getByRole("button", { name: /Close Claim/ }) as HTMLButtonElement).disabled).toBe(true);
    expect(screen.getByRole("status").textContent).toMatch(/Verifying closure eligibility/);
  });

  it("keeps Close Claim disabled for unpaid, partially paid, and null remaining data", async () => {
    vi.mocked(getClaimPayments).mockResolvedValue({
      ...paid, approved: null, remaining: null, paymentStatus: "UNPAID",
    });
    const { rerender } = renderSection();
    await waitFor(() => expect(screen.getByText(/unavailable/)).toBeTruthy());
    expect((screen.getByRole("button", { name: /Close Claim/ }) as HTMLButtonElement).disabled).toBe(true);

    vi.mocked(getClaimPayments).mockResolvedValue({ ...paid, remaining: 20, paymentStatus: "PARTIALLY_PAID" });
    rerender(<I18nProvider><DecisionSection claim={{ ...baseClaim, updatedAt: "2026-11-02T00:00:00.000Z" }} canDecide={false} deciding={false} onApprove={vi.fn()} onReject={vi.fn()} /></I18nProvider>);
    await waitFor(() => expect(screen.getByText(/20/)).toBeTruthy());
    expect((screen.getByRole("button", { name: /Close Claim/ }) as HTMLButtonElement).disabled).toBe(true);
  });

  it("shows an accessible retry after a payment error and enables only after PAID", async () => {
    vi.mocked(getClaimPayments)
      .mockRejectedValueOnce(new Error("network"))
      .mockResolvedValueOnce(paid);
    const user = userEvent.setup();
    renderSection();
    await screen.findByRole("alert");
    expect((screen.getByRole("button", { name: /Close Claim/ }) as HTMLButtonElement).disabled).toBe(true);
    await user.click(screen.getByRole("button", { name: "Retry" }));
    await waitFor(() => expect((screen.getByRole("button", { name: /Close Claim/ }) as HTMLButtonElement).disabled).toBe(false));
    expect(getClaimPayments).toHaveBeenCalledTimes(2);
  });

  it("ignores a stale out-of-order payment response after the claim refreshes", async () => {
    let resolveFirst!: (value: ClaimPaymentSummary) => void;
    let resolveSecond!: (value: ClaimPaymentSummary) => void;
    const first = new Promise<ClaimPaymentSummary>((resolve) => { resolveFirst = resolve; });
    const second = new Promise<ClaimPaymentSummary>((resolve) => { resolveSecond = resolve; });
    vi.mocked(getClaimPayments).mockReturnValueOnce(first).mockReturnValueOnce(second);
    const { rerender } = renderSection();
    rerender(
      <I18nProvider>
        <DecisionSection
          claim={{ ...baseClaim, updatedAt: "2026-11-02T00:00:00.000Z" }}
          canDecide={false}
          deciding={false}
          onApprove={vi.fn()}
          onReject={vi.fn()}
        />
      </I18nProvider>,
    );
    resolveSecond({ ...paid, paymentStatus: "UNPAID", remaining: 100 });
    await waitFor(() => expect(screen.getByText(/100/)).toBeTruthy());
    resolveFirst(paid);
    await waitFor(() => expect((screen.getByRole("button", { name: /Close Claim/ }) as HTMLButtonElement).disabled).toBe(true));
    expect(screen.getByText(/100/)).toBeTruthy();
  });

  it("does not render Close Claim for non-admin, non-approved, or closed claims", async () => {
    authRole.value = "CLAIMS_OFFICER";
    renderSection();
    expect(screen.queryByRole("button", { name: /Close Claim/ })).toBeNull();
    cleanup();
    renderSection({ claim: { ...baseClaim, status: "REJECTED" } });
    expect(screen.queryByRole("button", { name: /Close Claim/ })).toBeNull();
    cleanup();
    renderSection({ claim: { ...baseClaim, status: "CLOSED", closedAt: "2026-11-10T00:00:00.000Z" } });
    expect(screen.queryByRole("button", { name: /Close Claim/ })).toBeNull();
  });

  it("posts once for rapid repeated submit events and refreshes after an idempotent HTTP 200", async () => {
    const onClaimClosed = vi.fn();
    renderSection({ onClaimClosed });
    const user = userEvent.setup();
    const closeButton = await screen.findByRole("button", { name: /Close Claim/ });
    await user.click(closeButton);
    await user.type(screen.getByPlaceholderText(/اكتب ملاحظات الإغلاق/), "final note");
    const submit = screen.getByRole("button", { name: /تأكيد وإغلاق المطالبة/ });
    fireEvent.click(submit);
    fireEvent.click(submit);
    await waitFor(() => expect(closeClaim).toHaveBeenCalledTimes(1));
    expect(closeClaim).toHaveBeenCalledWith("claim-1", { closingNotes: "final note" });
    expect(onClaimClosed).toHaveBeenCalledTimes(1);
    expect(toast).toHaveBeenCalledWith("success", expect.any(String));
  });

  it("shows the server message exactly and revalidates after PAYMENT_INCOMPLETE", async () => {
    const serverMessage = "Indemnity is not fully paid";
    vi.mocked(closeClaim).mockRejectedValue(new Error("ignored"));
    vi.mocked(getApiErrorCode).mockReturnValue("PAYMENT_INCOMPLETE");
    vi.mocked(getApiServerMessage).mockReturnValue(serverMessage);
    renderSection();
    const user = userEvent.setup();
    await user.click(await screen.findByRole("button", { name: /Close Claim/ }));
    await user.type(screen.getByPlaceholderText(/اكتب ملاحظات الإغلاق/), "final note");
    await user.click(screen.getByRole("button", { name: /تأكيد وإغلاق المطالبة/ }));
    await waitFor(() => expect(toast).toHaveBeenCalledWith("error", serverMessage));
    expect(getClaimPayments).toHaveBeenCalledTimes(2);
    expect(screen.getByRole("dialog")).toBeTruthy();
  });

  it("closes the modal and refreshes the claim after CLOSE_CONFLICT", async () => {
    const onClaimClosed = vi.fn();
    vi.mocked(closeClaim).mockRejectedValue(new Error("ignored"));
    vi.mocked(getApiErrorCode).mockReturnValue("CLOSE_CONFLICT");
    vi.mocked(getApiServerMessage).mockReturnValue("Claim changed; refresh it first");
    renderSection({ onClaimClosed });
    const user = userEvent.setup();
    await user.click(await screen.findByRole("button", { name: /Close Claim/ }));
    await user.type(screen.getByPlaceholderText(/اكتب ملاحظات الإغلاق/), "final note");
    await user.click(screen.getByRole("button", { name: /تأكيد وإغلاق المطالبة/ }));
    await waitFor(() => expect(toast).toHaveBeenCalledWith("error", "Claim changed; refresh it first"));
    expect(onClaimClosed).toHaveBeenCalledTimes(1);
    expect(screen.queryByRole("dialog")).toBeNull();
  });
});
