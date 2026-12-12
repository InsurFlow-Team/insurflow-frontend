// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from "vitest";
import { act, cleanup, render, screen } from "@testing-library/react";
import type { ClaimDetails } from "../../types";
import I18nProvider from "../../i18n/I18nProvider";
import NextActionPanel from "./NextActionPanel";

const NOW = Date.parse("2026-01-15T10:00:00.000Z");

function claim(overrides: Partial<ClaimDetails> = {}): ClaimDetails {
  return {
    id: "claim-1",
    claimNumber: "CLM-1",
    status: "SUBMITTED",
    statusEnteredAt: "2026-01-15T09:30:00.000Z",
    statusDueAt: "2026-01-15T11:00:00.000Z",
    incidentType: "COLLISION",
    incidentLocation: "Ramallah",
    incidentCoordinates: null,
    createdAt: "2020-01-01T00:00:00.000Z",
    updatedAt: "2026-01-15T10:00:00.000Z",
    customer: { name: "Customer", phone: null },
    vehicle: { plateNumber: "A-1", make: null, model: null, year: null, color: null },
    policy: null,
    assignment: { assignedTo: null, assignedBy: null, assignedAt: null, priority: null, assignmentNotes: null },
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
    ...overrides,
  };
}

function renderPanel(value: ClaimDetails) {
  return render(
    <I18nProvider>
      <NextActionPanel
        claim={value}
        role="CLAIMS_OFFICER"
        reviewing={false}
        onAssign={vi.fn()}
        onStartReview={vi.fn()}
        onMakeDecision={vi.fn()}
      />
    </I18nProvider>,
  );
}

afterEach(() => {
  cleanup();
  vi.useRealTimers();
  window.localStorage.clear();
});

describe("NextActionPanel backend status timing", () => {
  it("uses statusDueAt rather than an old claim creation date", () => {
    vi.useFakeTimers();
    vi.setSystemTime(NOW);
    renderPanel(claim());
    expect(screen.queryByLabelText("Overdue")).toBeNull();
    expect(screen.getByText("Current stage: 30 minutes")).toBeTruthy();
    expect(screen.getByText("Time remaining: 1 hour")).toBeTruthy();
  });

  it("formats a long stage duration as days and hours, never raw total minutes", () => {
    vi.useFakeTimers();
    vi.setSystemTime(NOW);
    renderPanel(claim({ statusEnteredAt: "2026-01-05T11:00:00.000Z" }));

    expect(screen.getByText("Current stage: 9 days, 23 hours")).toBeTruthy();
    expect(screen.queryByText(/14,?340/)).toBeNull();
    expect(screen.queryByText(/\bmin\b/)).toBeNull();
  });

  it("is not overdue exactly at the deadline and becomes overdue after time passes", () => {
    vi.useFakeTimers();
    vi.setSystemTime(NOW);
    renderPanel(claim({ statusDueAt: "2026-01-15T10:00:00.000Z" }));
    expect(screen.queryByLabelText("Overdue")).toBeNull();
    act(() => vi.advanceTimersByTime(60_000));
    expect(screen.getByLabelText("Overdue")).toBeTruthy();
    expect(screen.getByText("Overdue by 1 minute")).toBeTruthy();
    expect(screen.getByText(/^Deadline: /)).toBeTruthy();
  });

  it("does not show an overdue warning for null or invalid deadlines", () => {
    vi.useFakeTimers();
    vi.setSystemTime(NOW);
    const { rerender } = renderPanel(claim({ statusDueAt: null }));
    expect(screen.getByText("Deadline unavailable")).toBeTruthy();
    expect(screen.queryByLabelText("Overdue")).toBeNull();
    rerender(<I18nProvider><NextActionPanel claim={claim({ statusDueAt: "not-a-date" })} role="CLAIMS_OFFICER" reviewing={false} onAssign={vi.fn()} onStartReview={vi.fn()} onMakeDecision={vi.fn()} /></I18nProvider>);
    expect(screen.getByText("Deadline unavailable")).toBeTruthy();
    expect(screen.queryByLabelText("Overdue")).toBeNull();
    expect(screen.queryByText(/^Deadline: /)).toBeNull();
  });

  it("renders the deadline in Asia/Hebron on its own labeled line", () => {
    vi.useFakeTimers();
    vi.setSystemTime(NOW);
    renderPanel(claim());
    expect(screen.getByText(/^Deadline: .*1:00 PM$/)).toBeTruthy();
  });

  it("localizes durations and SLA states in Arabic", () => {
    vi.useFakeTimers();
    vi.setSystemTime(NOW);
    window.localStorage.setItem("sawn.locale", "ar");
    renderPanel(
      claim({
        statusEnteredAt: "2026-01-05T11:00:00.000Z",
        statusDueAt: "2026-01-15T09:00:00.000Z",
      }),
    );

    expect(screen.getByText("المدة في المرحلة الحالية: 9 أيام و23 ساعة")).toBeTruthy();
    expect(screen.getByText("متأخرة منذ ساعة واحدة")).toBeTruthy();
    expect(screen.queryByLabelText("متأخرة")).toBeTruthy();

    cleanup();
    renderPanel(claim({ statusDueAt: null }));
    expect(screen.getByText("الموعد النهائي غير متاح")).toBeTruthy();
  });

  it("uses a neutral fallback for missing or invalid status-entered times", () => {
    vi.useFakeTimers();
    vi.setSystemTime(NOW);
    const { rerender } = renderPanel(claim({ statusEnteredAt: null }));
    expect(screen.getByText("Current-stage timing unavailable")).toBeTruthy();
    rerender(<I18nProvider><NextActionPanel claim={claim({ statusEnteredAt: "not-a-date" })} role="CLAIMS_OFFICER" reviewing={false} onAssign={vi.fn()} onStartReview={vi.fn()} onMakeDecision={vi.fn()} /></I18nProvider>);
    expect(screen.getByText("Current-stage timing unavailable")).toBeTruthy();
  });
});
