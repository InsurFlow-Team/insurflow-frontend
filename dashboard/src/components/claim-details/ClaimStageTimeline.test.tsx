// @vitest-environment jsdom
import { afterEach, describe, expect, it } from "vitest";
import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import ClaimStageTimeline from "./ClaimStageTimeline";
import I18nProvider from "../../i18n/I18nProvider";
import { useTranslation } from "../../i18n/context";
import type { ClaimStatusHistoryEntry } from "../../types";

const actor = { id: "co-1", name: "Sara Officer", employeeCode: "CO-001", role: "CLAIMS_OFFICER" };
const entry = (
  status: ClaimStatusHistoryEntry["status"],
  enteredAt: string,
  exitedAt: string | null,
  action: string,
): ClaimStatusHistoryEntry => ({ status, enteredAt, exitedAt, action, enteredBy: actor });

function renderTimeline(history: ClaimStatusHistoryEntry[] | null, locale: "ar" | "en" = "en") {
  if (locale === "ar") window.localStorage.setItem("sawn.locale", "ar");
  return render(<I18nProvider><ClaimStageTimeline statusHistory={history} /></I18nProvider>);
}

afterEach(() => {
  cleanup();
  window.localStorage.clear();
});

describe("ClaimStageTimeline status-history truthfulness", () => {
  it("renders backend order, the first NEW entry, timestamps, actor and the current occurrence", () => {
    renderTimeline([
      entry("NEW", "2026-01-01T08:00:00.000Z", "2026-01-01T09:00:00.000Z", "Claim Created"),
      entry("PENDING_ACCEPTANCE", "2026-01-01T09:00:00.000Z", null, "Assignment Pending Acceptance"),
    ]);

    const rows = screen.getAllByTestId("stage-history-entry");
    expect(rows).toHaveLength(2);
    expect(rows.map((row) => row.getAttribute("data-status"))).toEqual(["NEW", "PENDING_ACCEPTANCE"]);
    expect(rows[1].getAttribute("data-current")).toBe("true");
    expect(rows[1].getAttribute("aria-current")).toBe("step");
    expect(rows[0].textContent).toContain("Claim Created");
    expect(rows[0].textContent).toContain("Sara Officer");
    expect(rows[0].textContent).toContain("Exited");
  });

  it("preserves correction and declined-assignment loops without inventing steps", () => {
    renderTimeline([
      entry("NEW", "2026-01-01T08:00:00.000Z", "2026-01-01T09:00:00.000Z", "Claim Created"),
      entry("PENDING_ACCEPTANCE", "2026-01-01T09:00:00.000Z", "2026-01-01T10:00:00.000Z", "Assignment Pending Acceptance"),
      entry("NEW", "2026-01-01T10:00:00.000Z", "2026-01-01T11:00:00.000Z", "Assignment Declined"),
      entry("PENDING_ACCEPTANCE", "2026-01-01T11:00:00.000Z", "2026-01-01T12:00:00.000Z", "Reassigned"),
      entry("IN_PROGRESS", "2026-01-01T12:00:00.000Z", "2026-01-01T13:00:00.000Z", "Inspection Started"),
      entry("CORRECTION_REQUIRED", "2026-01-01T13:00:00.000Z", "2026-01-01T14:00:00.000Z", "Correction Requested"),
      entry("IN_PROGRESS", "2026-01-01T14:00:00.000Z", null, "Inspection Resumed"),
    ]);

    const rows = screen.getAllByTestId("stage-history-entry");
    expect(rows).toHaveLength(7);
    expect(rows.map((row) => row.getAttribute("data-status"))).toEqual([
      "NEW", "PENDING_ACCEPTANCE", "NEW", "PENDING_ACCEPTANCE", "IN_PROGRESS", "CORRECTION_REQUIRED", "IN_PROGRESS",
    ]);
    expect(rows[6].getAttribute("data-current")).toBe("true");
    expect(screen.queryByText("Approved")).toBeNull();
  });

  it("uses neutral unavailable content for empty or malformed history and supports Arabic RTL", () => {
    renderTimeline([], "ar");
    expect(screen.getByText("سجل حالات المطالبة غير متاح.")).toBeTruthy();
    cleanup();
    renderTimeline([{ status: "NEW", enteredAt: "not-a-date", exitedAt: null, action: "Claim Created", enteredBy: null } as ClaimStatusHistoryEntry]);
    expect(screen.getByText("سجل حالات المطالبة غير متاح.")).toBeTruthy();
  });

  it("handles a missing actor without fabricating one", () => {
    renderTimeline([{ ...entry("REJECTED", "2026-01-01T08:00:00.000Z", null, "Claim Rejected"), enteredBy: null }]);
    expect(screen.getByText("System")).toBeTruthy();
  });
});

describe("ClaimStageTimeline compact presentation and localization", () => {
  function Switcher() {
    const { setLocale } = useTranslation();
    return (
      <div>
        <button onClick={() => setLocale("ar")}>عربي</button>
        <button onClick={() => setLocale("en")}>English</button>
      </div>
    );
  }

  function renderWithSwitcher(history: ClaimStatusHistoryEntry[]) {
    return render(
      <I18nProvider>
        <Switcher />
        <ClaimStageTimeline statusHistory={history} />
      </I18nProvider>,
    );
  }

  it("localizes documented actions and actor roles in English", () => {
    renderTimeline([
      entry("NEW", "2026-01-01T08:00:00.000Z", "2026-01-01T09:00:00.000Z", "Claim Created"),
      entry("PENDING_ACCEPTANCE", "2026-01-01T09:00:00.000Z", null, "Assignment Pending Acceptance"),
    ]);

    const rows = screen.getAllByTestId("stage-history-entry");
    expect(rows[0].textContent).toContain("Claim Created");
    expect(rows[0].textContent).toContain("Claims Officer");
    expect(rows[1].textContent).toContain("Assignment Pending Acceptance");
    expect(rows[0].textContent).not.toContain("CLAIMS_OFFICER");
  });

  it("localizes documented actions and actor roles in Arabic", () => {
    renderTimeline(
      [
        entry("NEW", "2026-01-01T08:00:00.000Z", "2026-01-01T09:00:00.000Z", "Claim Created"),
        entry("PENDING_ACCEPTANCE", "2026-01-01T09:00:00.000Z", null, "Assignment Pending Acceptance"),
      ],
      "ar",
    );

    const rows = screen.getAllByTestId("stage-history-entry");
    expect(rows[0].textContent).toContain("تم إنشاء المطالبة");
    expect(rows[0].textContent).toContain("مسؤول المطالبات");
    expect(rows[1].textContent).toContain("بانتظار قبول الإسناد");
    expect(rows[0].textContent).not.toContain("Claim Created");
    expect(rows[0].textContent).not.toContain("CLAIMS_OFFICER");
  });

  it("shows a safe raw fallback for unknown actions and unknown roles", () => {
    renderTimeline([
      {
        ...entry("IN_PROGRESS", "2026-01-01T08:00:00.000Z", null, "Reassigned"),
        enteredBy: { id: "x", name: "Nadia", employeeCode: null, role: "SUPERVISOR" },
      },
    ]);

    const [row] = screen.getAllByTestId("stage-history-entry");
    expect(row.textContent).toContain("Reassigned");
    expect(row.textContent).toContain("SUPERVISOR");
    expect(row.textContent).not.toContain("statusAction");
  });

  it("switches displayed labels live without any refetch", async () => {
    const user = userEvent.setup();
    renderWithSwitcher([
      entry("NEW", "2026-01-01T08:00:00.000Z", "2026-01-01T09:00:00.000Z", "Claim Created"),
    ]);

    expect(screen.getByText("Claim Created")).toBeTruthy();
    await user.click(screen.getByText("عربي"));
    expect(screen.getByText("تم إنشاء المطالبة")).toBeTruthy();
    expect(screen.queryByText("Claim Created")).toBeNull();
    await user.click(screen.getByText("English"));
    expect(screen.getByText("Claim Created")).toBeTruthy();
  });

  it("keeps a compact connected rail: markers per entry and n-1 connectors", () => {
    const { container } = renderTimeline([
      entry("NEW", "2026-01-01T08:00:00.000Z", "2026-01-01T09:00:00.000Z", "Claim Created"),
      entry("PENDING_ACCEPTANCE", "2026-01-01T09:00:00.000Z", "2026-01-01T10:00:00.000Z", "Assignment Pending Acceptance"),
      entry("ASSIGNED", "2026-01-01T10:00:00.000Z", null, "Assignment Accepted"),
    ]);

    const rows = screen.getAllByTestId("stage-history-entry");
    for (const row of rows) {
      expect(row.className).toContain("ps-8");
      expect(row.className).not.toContain("rounded-lg border");
    }
    expect(container.querySelectorAll("ol li > span[aria-hidden='true'].bg-border")).toHaveLength(2);
    expect(rows[2].querySelector("span.bg-border")).toBeNull();

    const first = rows[0] as HTMLElement;
    const status = first.querySelector("span.font-semibold");
    expect(status?.textContent).toBe("New");
    expect(first.textContent).toContain("Claim Created");
    expect(first.textContent).toContain("Entered:");
  });
});
