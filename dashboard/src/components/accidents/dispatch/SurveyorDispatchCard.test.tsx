// @vitest-environment jsdom
import { describe, expect, it, vi, beforeEach, afterEach } from "vitest";
import { render, cleanup, fireEvent, screen } from "@testing-library/react";
import I18nProvider from "../../../i18n/I18nProvider";
import SurveyorDispatchCard from "./SurveyorDispatchCard";
import type { FieldAdjuster } from "../../../types";

vi.setConfig({ testTimeout: 20000 });

vi.mock("../../../api/users.service", () => ({
  getFieldAdjusters: vi.fn(),
}));

import { getFieldAdjusters } from "../../../api/users.service";

const MOCK_ADJUSTERS: FieldAdjuster[] = [
  {
    id: "adj-1",
    name: "م. فهد الشمري",
    employeeCode: "FA-101",
    role: "FIELD_ADJUSTER",
    status: "ACTIVE",
    organizationId: "org-1",
    organizationName: "صَوْن",
    availability: "AVAILABLE",
    activeTasksCount: 1,
    distanceKm: 4.5,
  },
  {
    id: "adj-2",
    name: "م. سلطان القحطاني",
    employeeCode: "FA-102",
    role: "FIELD_ADJUSTER",
    status: "ACTIVE",
    organizationId: "org-1",
    organizationName: "صَوْن",
    availability: "UNAVAILABLE",
    activeTasksCount: 3,
  },
];

describe("SurveyorDispatchCard", () => {
  beforeEach(() => {
    window.localStorage.setItem("sawn.locale", "ar");
    vi.mocked(getFieldAdjusters).mockReset();
    vi.mocked(getFieldAdjusters).mockResolvedValue(MOCK_ADJUSTERS);
  });

  afterEach(() => {
    cleanup();
    window.localStorage.clear();
  });

  it("renders live active adjusters and allows selecting the recommended surveyor", async () => {
    const handleSelect = vi.fn();

    render(
      <I18nProvider>
        <SurveyorDispatchCard
          selectedSurveyorId={null}
          onSelectSurveyor={handleSelect}
        />
      </I18nProvider>,
    );

    const matches = await screen.findAllByText(/م\. فهد الشمري/);
    expect(matches.length).toBeGreaterThan(0);
    expect(screen.getByText(/1 معاين متاح حالياً/)).toBeTruthy();

    const recommendBtn = screen.getByRole("button", { name: /تعيين المعاين المقترح/i });
    fireEvent.click(recommendBtn);

    expect(handleSelect).toHaveBeenCalledWith("adj-1");
  });

  it("displays the selected surveyor and allows clearing the assignment", () => {
    const handleSelect = vi.fn();

    render(
      <I18nProvider>
        <SurveyorDispatchCard
          selectedSurveyorId="adj-1"
          onSelectSurveyor={handleSelect}
          adjusters={MOCK_ADJUSTERS}
        />
      </I18nProvider>,
    );

    expect(screen.getAllByText(/FA-101/).length).toBeGreaterThan(0);
    expect(screen.getByText(/4\.5 كم/)).toBeTruthy();

    const unassignBtn = screen.getByRole("button", { name: /إلغاء التعيين/i });
    fireEvent.click(unassignBtn);

    expect(handleSelect).toHaveBeenCalledWith(null);
  });

  it("handles dropdown selection change", () => {
    const handleSelect = vi.fn();

    render(
      <I18nProvider>
        <SurveyorDispatchCard
          selectedSurveyorId={null}
          onSelectSurveyor={handleSelect}
          adjusters={MOCK_ADJUSTERS}
        />
      </I18nProvider>,
    );

    const select = screen.getByLabelText(/أو اختر معاين آخر/i);
    fireEvent.change(select, { target: { value: "adj-2" } });

    expect(handleSelect).toHaveBeenCalledWith("adj-2");
  });

  it("shows empty state when no active surveyors exist", () => {
    render(
      <I18nProvider>
        <SurveyorDispatchCard
          selectedSurveyorId={null}
          onSelectSurveyor={vi.fn()}
          adjusters={[]}
        />
      </I18nProvider>,
    );

    expect(screen.getByText(/لا يوجد معاينون نشطون حالياً/i)).toBeTruthy();
  });
});
