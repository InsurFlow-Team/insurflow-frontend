// @vitest-environment jsdom
import { afterEach, describe, expect, it } from "vitest";
import { cleanup, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

import ClaimTimeline from "./ClaimTimeline";
import I18nProvider from "../../i18n/I18nProvider";
import { useTranslation } from "../../i18n/context";
import { formatPalestineDateTime } from "../../utils/claims";
import type { TimelineItem } from "../../types";

function makeEvent(overrides: Partial<TimelineItem> = {}): TimelineItem {
  return {
    action: "Claim Created",
    previousStatus: null,
    newStatus: "NEW",
    notes: null,
    performedBy: {
      id: "co-1",
      name: "Khalid Al-Otaibi",
      employeeCode: "CO-001",
      role: "CLAIMS_OFFICER",
    },
    role: "CLAIMS_OFFICER",
    timestamp: "2026-09-01T10:00:00.000Z",
    ...overrides,
  };
}

function renderTimeline(timeline: TimelineItem[]) {
  return render(
    <I18nProvider>
      <ClaimTimeline timeline={timeline} />
    </I18nProvider>,
  );
}

function Switcher() {
  const { setLocale } = useTranslation();
  return (
    <div>
      <button type="button" onClick={() => setLocale("ar")}>
        عربي
      </button>
      <button type="button" onClick={() => setLocale("en")}>
        English
      </button>
    </div>
  );
}

afterEach(() => {
  cleanup();
  window.localStorage.clear();
  document.documentElement.dir = "ltr";
  document.documentElement.lang = "en";
});

describe("ClaimTimeline system-label localization", () => {
  it("localizes documented actions, actor roles, status badges and detail labels in English", () => {
    renderTimeline([
      makeEvent({
        action: "Claim Created",
        previousStatus: "PENDING_ACCEPTANCE",
        newStatus: "NEW",
        notes: "Site visit completed by the adjuster",
      }),
    ]);

    expect(screen.getByText("Claim Created")).toBeTruthy();
    expect(screen.getByText("Claims Officer")).toBeTruthy();
    expect(screen.queryByText("CLAIMS_OFFICER")).toBeNull();

    expect(screen.getByRole("status", { name: "Awaiting Reply" })).toBeTruthy();
    expect(screen.getByRole("status", { name: "New" })).toBeTruthy();

    expect(screen.getByText("Notes")).toBeTruthy();
    expect(screen.getByText("Site visit completed by the adjuster")).toBeTruthy();
  });

  it("localizes the same values in Arabic and keeps the RTL document direction", () => {
    window.localStorage.setItem("sawn.locale", "ar");
    renderTimeline([
      makeEvent({
        action: "Claim Created",
        previousStatus: "PENDING_ACCEPTANCE",
        newStatus: "NEW",
        notes: "تمت زيارة الموقع",
      }),
    ]);

    expect(document.documentElement.dir).toBe("rtl");

    expect(screen.getByText("تم إنشاء المطالبة")).toBeTruthy();
    expect(screen.queryByText("Claim Created")).toBeNull();

    expect(screen.getByText("مسؤول المطالبات")).toBeTruthy();
    expect(screen.queryByText("CLAIMS_OFFICER")).toBeNull();

    expect(screen.getByRole("status", { name: "بانتظار الرد" })).toBeTruthy();
    expect(screen.getByRole("status", { name: "جديدة" })).toBeTruthy();

    expect(screen.getByText("ملاحظات")).toBeTruthy();
    expect(screen.queryByText("Notes")).toBeNull();

    expect(screen.getByText("تمت زيارة الموقع")).toBeTruthy();
  });

  it("localizes the Evidence Uploaded activity action in both locales", () => {
    renderTimeline([makeEvent({ action: "Evidence Uploaded" })]);
    expect(screen.getByText("Evidence Uploaded")).toBeTruthy();
    expect(screen.queryByText("تم رفع الأدلة")).toBeNull();

    cleanup();
    window.localStorage.setItem("sawn.locale", "ar");
    renderTimeline([makeEvent({ action: "Evidence Uploaded" })]);
    expect(screen.getByText("تم رفع الأدلة")).toBeTruthy();
    expect(screen.queryByText("Evidence Uploaded")).toBeNull();
  });

  it("keeps repeated evidence-upload events separate, ordered and visible", () => {
    window.localStorage.setItem("sawn.locale", "ar");
    const { container } = renderTimeline([
      makeEvent({ action: "Evidence Uploaded", timestamp: "2026-10-30T13:48:00.000Z" }),
      makeEvent({ action: "Evidence Uploaded", timestamp: "2026-10-30T13:49:00.000Z" }),
      makeEvent({ action: "Claim Created", timestamp: "2026-10-30T13:50:00.000Z" }),
    ]);

    const rows = container.querySelectorAll("li");
    expect(rows).toHaveLength(3);
    expect(screen.getAllByText("تم رفع الأدلة")).toHaveLength(2);
    expect(rows[0].textContent).toContain("تم رفع الأدلة");
    expect(rows[1].textContent).toContain("تم رفع الأدلة");
    expect(rows[2].textContent).toContain("تم إنشاء المطالبة");
    expect(rows[0].textContent).toContain(formatPalestineDateTime("2026-10-30T13:48:00.000Z", "ar"));
    expect(rows[1].textContent).toContain(formatPalestineDateTime("2026-10-30T13:49:00.000Z", "ar"));
  });

  it("falls back safely for unknown actions, roles and statuses without guessing", () => {
    renderTimeline([
      makeEvent({
        action: "Reassigned to another team",
        previousStatus: "ON_HOLD",
        newStatus: "TOTALLY_UNKNOWN_STATUS",
        role: "SUPERVISOR",
        performedBy: {
          id: "u-9",
          name: "Nadia",
          employeeCode: null,
          role: "SUPERVISOR",
        },
      }),
    ]);

    expect(screen.getByText("Reassigned to another team")).toBeTruthy();
    expect(screen.getByText("SUPERVISOR")).toBeTruthy();

    const labels = screen
      .getAllByRole("status")
      .map((badge) => badge.getAttribute("aria-label"));
    expect(labels).toContain("On Hold");
    expect(labels).toContain("Unknown");
    expect(document.body.textContent).not.toContain("claimStatus.");
  });

  it("uses the localized placeholder when the action is empty", () => {
    renderTimeline([makeEvent({ action: "" })]);
    expect(screen.getByText("Unknown action")).toBeTruthy();
  });

  it("switches every known label live, in place, without refetching", async () => {
    const user = userEvent.setup();
    render(
      <I18nProvider>
        <Switcher />
        <ClaimTimeline
          timeline={[
            makeEvent({
              action: "Claim Created",
              previousStatus: null,
              newStatus: "NEW",
              timestamp: "2026-09-01T09:00:00.000Z",
              notes: null,
            }),
            makeEvent({
              action: "Evidence Uploaded",
              previousStatus: null,
              newStatus: "IN_PROGRESS",
              notes: "Site visit completed",
            }),
          ]}
        />
      </I18nProvider>,
    );

    const before = screen.getAllByRole("listitem");
    expect(screen.getByText("Claim Created")).toBeTruthy();
    expect(screen.getByText("Evidence Uploaded")).toBeTruthy();
    expect(screen.getByText("Notes")).toBeTruthy();

    await user.click(screen.getByText("عربي"));
    const afterArabic = screen.getAllByRole("listitem");
    expect(screen.getByText("تم إنشاء المطالبة")).toBeTruthy();
    expect(screen.getByText("تم رفع الأدلة")).toBeTruthy();
    expect(screen.getByText("ملاحظات")).toBeTruthy();
    expect(screen.queryByText("Claim Created")).toBeNull();
    expect(screen.queryByText("Evidence Uploaded")).toBeNull();

    await user.click(screen.getByText("English"));
    expect(screen.getByText("Claim Created")).toBeTruthy();
    expect(screen.getByText("Evidence Uploaded")).toBeTruthy();
    expect(screen.getByText("Notes")).toBeTruthy();

    expect(afterArabic).toEqual(before);
    expect(screen.getAllByRole("listitem")).toEqual(before);
  });
});

const NEW_SYSTEM_ACTIONS = [
  "Accident Details Recorded",
  "Location Captured",
  "Signature Captured",
  "Repair Order Created",
  "Repair Order IN_REPAIR",
  "Repair Order READY",
  "Repair Order DELIVERED",
  "Payment Recorded",
  "Claim Closed",
] as const;

const NEW_SYSTEM_ACTIONS_AR = [
  "تم تسجيل تفاصيل الحادث",
  "تم تسجيل الموقع",
  "تم تسجيل التوقيع",
  "تم إنشاء أمر الإصلاح",
  "بدأ تنفيذ الإصلاح",
  "أصبح الإصلاح جاهزًا",
  "تم تسليم المركبة",
  "تم تسجيل الدفعة",
  "تم إغلاق المطالبة",
] as const;

const HELD_UNVERIFIED_ACTIONS = [
  "Estimate Added",
  "Estimate Approved",
  "Discharge Created",
  "Discharge Signed",
  "Vehicle Confirmed",
] as const;

function heldEvents(lastOverrides: Partial<TimelineItem> = {}): TimelineItem[] {
  return HELD_UNVERIFIED_ACTIONS.map((action, i) =>
    makeEvent({
      action,
      previousStatus: null,
      newStatus: null,
      ...(i === HELD_UNVERIFIED_ACTIONS.length - 1 ? lastOverrides : {}),
    }),
  );
}

describe("ClaimTimeline complete system-event localization", () => {
  it("renders every newly verified system event in English, in backend order", async () => {
    const user = userEvent.setup();
    const { container } = renderTimeline([
      ...NEW_SYSTEM_ACTIONS.map((action, i) =>
        makeEvent({
          action,
          previousStatus: null,
          newStatus: action === "Claim Closed" ? "CLOSED" : null,
          timestamp: `2026-11-01T10:0${i}:00.000Z`,
          notes: null,
        }),
      ),
      ...HELD_UNVERIFIED_ACTIONS.map((action, i) =>
        makeEvent({
          action,
          previousStatus: null,
          newStatus: null,
          timestamp: `2026-11-01T11:0${i}:00.000Z`,
        }),
      ),
    ]);

    const rows = container.querySelectorAll("li");
    expect(rows).toHaveLength(14);
    NEW_SYSTEM_ACTIONS.forEach((action, i) => {
      expect(rows[i].textContent).toContain(action);
    });
    HELD_UNVERIFIED_ACTIONS.forEach((action, i) => {
      expect(rows[9 + i].textContent).toContain(action);
    });
    const closedRow = rows[8] as HTMLElement;
    await user.click(within(closedRow).getByRole("button", { name: "Show details" }));
    expect(within(closedRow).getByRole("status", { name: "Closed" })).toBeTruthy();
  });

  it("translates the verified events in Arabic while preserving repeats, order, notes and names", () => {
    window.localStorage.setItem("sawn.locale", "ar");
    const { container } = renderTimeline([
      makeEvent({
        action: "Location Captured",
        previousStatus: null,
        newStatus: null,
        timestamp: "2026-11-01T09:59:00.000Z",
      }),
      ...NEW_SYSTEM_ACTIONS.map((action, i) =>
        makeEvent({
          action,
          previousStatus: null,
          newStatus: null,
          timestamp: `2026-11-01T10:0${i}:00.000Z`,
          notes: `REF-${i}`,
          performedBy: {
            id: "fa-1",
            name: "أحمد المعاين",
            employeeCode: "FA-001",
            role: "FIELD_ADJUSTER",
          },
          role: "FIELD_ADJUSTER",
        }),
      ),
      ...heldEvents({
        notes: "VIN-SAWN-0039-REF",
        performedBy: {
          id: "fa-9",
          name: "أحمد المعاين",
          employeeCode: "FA-001",
          role: "FIELD_ADJUSTER",
        },
        role: "FIELD_ADJUSTER",
      }),
    ]);

    const rows = container.querySelectorAll("li");
    expect(rows).toHaveLength(15);
    expect(document.documentElement.dir).toBe("rtl");

    expect(screen.getAllByText("تم تسجيل الموقع")).toHaveLength(2);
    expect(rows[0].textContent).toContain("تم تسجيل الموقع");

    NEW_SYSTEM_ACTIONS_AR.forEach((label, i) => {
      expect(rows[i + 1].textContent).toContain(label);
      expect(rows[i + 1].textContent).not.toContain(NEW_SYSTEM_ACTIONS[i]);
    });

    HELD_UNVERIFIED_ACTIONS.forEach((action, i) => {
      expect(rows[10 + i].textContent).toContain(action);
    });

    expect(rows[14].textContent).toContain("VIN-SAWN-0039-REF");
    expect(rows[14].textContent).toContain("أحمد المعاين");
  });

  it("switches the whole batch live between locales without refetch", async () => {
    const user = userEvent.setup();
    render(
      <I18nProvider>
        <Switcher />
        <ClaimTimeline
          timeline={NEW_SYSTEM_ACTIONS.map((action, i) =>
            makeEvent({
              action,
              previousStatus: null,
              newStatus: null,
              timestamp: `2026-11-01T10:0${i}:00.000Z`,
            }),
          )}
        />
      </I18nProvider>,
    );

    const before = screen.getAllByRole("listitem");
    expect(screen.getByText("Repair Order IN_REPAIR")).toBeTruthy();
    expect(screen.getByText("Claim Closed")).toBeTruthy();

    await user.click(screen.getByText("عربي"));
    expect(screen.getByText("بدأ تنفيذ الإصلاح")).toBeTruthy();
    expect(screen.getByText("تم إغلاق المطالبة")).toBeTruthy();
    expect(screen.queryByText("Repair Order IN_REPAIR")).toBeNull();
    expect(screen.queryByText("Claim Closed")).toBeNull();

    await user.click(screen.getByText("English"));
    expect(screen.getByText("Repair Order IN_REPAIR")).toBeTruthy();
    expect(screen.getByText("Claim Closed")).toBeTruthy();

    expect(screen.getAllByRole("listitem")).toEqual(before);
  });
});

describe("ClaimTimeline structure and interaction", () => {
  it("keeps backend chronology, same-status and non-status events visible", () => {
    const { container } = renderTimeline([
      makeEvent({
        action: "Claim Created",
        previousStatus: null,
        newStatus: "NEW",
        timestamp: "2026-09-01T10:00:00.000Z",
        notes: "First entry note",
      }),
      makeEvent({
        action: "Assignment pending acceptance",
        previousStatus: "NEW",
        newStatus: "PENDING_ACCEPTANCE",
        timestamp: "2026-09-01T11:00:00.000Z",
      }),
      makeEvent({
        action: "Notes updated",
        previousStatus: "NEW",
        newStatus: "NEW",
        timestamp: "2026-09-01T12:00:00.000Z",
        notes: "Same status note",
      }),
      makeEvent({
        action: "Comment added",
        previousStatus: null,
        newStatus: null,
        timestamp: "2026-09-01T13:00:00.000Z",
        notes: null,
      }),
    ]);

    const rows = container.querySelectorAll("li");
    expect(rows).toHaveLength(4);
    expect(rows[0].textContent).toContain("Claim Created");
    expect(rows[1].textContent).toContain("Assignment pending acceptance");
    expect(rows[2].textContent).toContain("Notes updated");
    expect(rows[3].textContent).toContain("Comment added");

    const sameStatusToggle = within(rows[2] as HTMLElement).getByRole("button", {
      name: "Show details",
    });
    expect(sameStatusToggle.getAttribute("aria-expanded")).toBe("false");
    expect(within(rows[2] as HTMLElement).queryAllByRole("status")).toHaveLength(0);

    expect(
      within(rows[3] as HTMLElement).queryByRole("button"),
    ).toBeNull();
    expect(rows[3].textContent).toContain("Comment added");
  });

  it("preserves expand/collapse behaviour and accessible names", async () => {
    const user = userEvent.setup();
    renderTimeline([
      makeEvent({
        action: "Claim Created",
        notes: "First entry note",
      }),
      makeEvent({
        action: "Assignment pending acceptance",
        previousStatus: "NEW",
        newStatus: "PENDING_ACCEPTANCE",
        timestamp: "2026-09-01T11:00:00.000Z",
      }),
    ]);

    const rows = screen.getAllByRole("listitem");

    expect(
      within(rows[0]).getByRole("button", { name: "Show details" }),
    ).toBeTruthy();
    expect(within(rows[0]).queryByText("First entry note")).toBeNull();
    expect(
      within(rows[1]).getByRole("button", { name: "Hide details" }),
    ).toBeTruthy();

    const toggle = within(rows[0]).getByRole("button", {
      name: "Show details",
    });
    expect(toggle.getAttribute("aria-expanded")).toBe("false");
    await user.click(toggle);
    expect(within(rows[0]).getByText("First entry note")).toBeTruthy();
    expect(
      within(rows[0]).getByRole("button", { name: "Hide details" }).getAttribute("aria-expanded"),
    ).toBe("true");

    await user.click(within(rows[0]).getByRole("button", { name: "Hide details" }));
    expect(within(rows[0]).queryByText("First entry note")).toBeNull();
  });

  it("renders in RTL for Arabic and LTR for English", () => {
    window.localStorage.setItem("sawn.locale", "ar");
    const rtl = renderTimeline([makeEvent()]);
    expect(document.documentElement.dir).toBe("rtl");
    rtl.unmount();

    window.localStorage.setItem("sawn.locale", "en");
    renderTimeline([makeEvent()]);
    expect(document.documentElement.dir).toBe("ltr");
  });
});

describe("ClaimTimeline activity timestamps (Asia/Hebron, active locale)", () => {
  it("renders English timestamps in Palestine time — never UTC or machine-local", () => {
    renderTimeline([makeEvent({ timestamp: "2026-06-15T12:00:00.000Z" })]);
    const date = document.querySelector("bdi")!;

    expect(date.getAttribute("dir")).toBe("auto");
    expect(date.textContent).toBe("Jun 15, 2026, 3:00 PM");
    expect(date.textContent).not.toContain("12:00 PM");
  });

  it("follows Palestine daylight-saving transitions instead of a fixed offset", () => {
    renderTimeline([
      makeEvent({ timestamp: "2026-03-26T12:00:00.000Z" }),
      makeEvent({ timestamp: "2026-03-28T12:00:00.000Z" }),
      makeEvent({ timestamp: "2026-10-22T12:00:00.000Z" }),
      makeEvent({ timestamp: "2026-10-24T12:00:00.000Z" }),
    ]);

    const dates = [...document.querySelectorAll("bdi")].map((node) => node.textContent);
    expect(dates).toEqual([
      "Mar 26, 2026, 2:00 PM",
      "Mar 28, 2026, 3:00 PM",
      "Oct 22, 2026, 3:00 PM",
      "Oct 24, 2026, 2:00 PM",
    ]);
  });

  it("uses Arabic date formatting for the active locale", () => {
    window.localStorage.setItem("sawn.locale", "ar");
    renderTimeline([makeEvent({ timestamp: "2026-10-30T13:48:00.000Z" })]);
    const date = document.querySelector("bdi")!;
    const en = formatPalestineDateTime("2026-10-30T13:48:00.000Z", "en");

    expect(date.textContent).toBe(
      formatPalestineDateTime("2026-10-30T13:48:00.000Z", "ar"),
    );
    expect(date.textContent).not.toBe(en);
    expect(date.textContent).not.toContain("Oct 30, 2026");
    expect(document.documentElement.dir).toBe("rtl");
  });

  it("falls back safely for missing or invalid timestamps", () => {
    renderTimeline([
      makeEvent({ timestamp: "" }),
      makeEvent({ timestamp: "not-a-date" }),
    ]);

    expect(
      [...document.querySelectorAll("bdi")].map((node) => node.textContent),
    ).toEqual(["—", "—"]);
    expect(document.body.textContent).not.toContain("Invalid");
    expect(document.body.textContent).not.toContain("NaN");
  });
});

describe("ClaimTimeline compact event row", () => {
  it("keeps the expand/collapse control beside its own event", () => {
    const { container } = renderTimeline([
      makeEvent({ notes: "First entry note" }),
      makeEvent({
        action: "Evidence Uploaded",
        timestamp: "2026-09-01T11:00:00.000Z",
        notes: null,
      }),
    ]);

    const rows = [...container.querySelectorAll("li")] as HTMLElement[];
    const title = within(rows[0]).getByText("Claim Created");
    const header = title.parentElement as HTMLElement;
    const toggle = within(rows[0]).getByRole("button", { name: "Show details" });

    expect(header.contains(toggle)).toBe(true);
    expect(header.contains(title)).toBe(true);
    expect(header.className).not.toContain("justify-between");

    const content = rows[0].querySelector("div.flex-1") as HTMLElement;
    expect(content.className).toContain("max-w-2xl");
    expect(content.className).toContain("min-w-0");

    expect(header.className).toContain("flex-wrap");
    expect(title.className).toContain("[overflow-wrap:anywhere]");
  });

  it("links the toggle to its own detail panel and works from the keyboard", async () => {
    const user = userEvent.setup();
    renderTimeline([
      makeEvent({ notes: "First entry note" }),
      makeEvent({
        action: "Evidence Uploaded",
        timestamp: "2026-09-01T11:00:00.000Z",
        notes: null,
      }),
    ]);

    const rows = screen.getAllByRole("listitem");
    const toggle = within(rows[0]).getByRole("button", { name: "Show details" });
    expect(toggle.hasAttribute("aria-controls")).toBe(false);

    toggle.focus();
    await user.keyboard("{Enter}");
    const expanded = within(rows[0]).getByRole("button", { name: "Hide details" });
    expect(expanded.getAttribute("aria-expanded")).toBe("true");

    const panelId = expanded.getAttribute("aria-controls")!;
    expect(panelId).toBeTruthy();
    const panel = document.getElementById(panelId)!;
    expect(panel).toBeTruthy();
    expect(within(panel).getByText("First entry note")).toBeTruthy();
    expect(rows[0].contains(panel)).toBe(true);

    await user.keyboard(" ");
    const collapsed = within(rows[0]).getByRole("button", { name: "Show details" });
    expect(collapsed.getAttribute("aria-expanded")).toBe("false");
    expect(collapsed.hasAttribute("aria-controls")).toBe(false);
    expect(document.getElementById(panelId)).toBeNull();
  });

  it("keeps each event's expansion independent", async () => {
    const user = userEvent.setup();
    renderTimeline([
      makeEvent({ notes: "First entry note" }),
      makeEvent({
        action: "Evidence Uploaded",
        timestamp: "2026-09-01T11:00:00.000Z",
        notes: "Second entry note",
      }),
    ]);

    const rows = screen.getAllByRole("listitem");
    expect(within(rows[0]).queryByText("First entry note")).toBeNull();
    expect(within(rows[1]).getByText("Second entry note")).toBeTruthy();

    await user.click(within(rows[0]).getByRole("button", { name: "Show details" }));
    expect(within(rows[0]).getByText("First entry note")).toBeTruthy();
    expect(within(rows[1]).getByText("Second entry note")).toBeTruthy();

    await user.click(within(rows[0]).getByRole("button", { name: "Hide details" }));
    expect(within(rows[0]).queryByText("First entry note")).toBeNull();
    expect(within(rows[1]).getByText("Second entry note")).toBeTruthy();
  });
});
