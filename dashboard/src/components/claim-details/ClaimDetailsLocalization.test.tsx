// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import I18nProvider from "../../i18n/I18nProvider";
import { useTranslation } from "../../i18n/context";
import type { ClaimDetails } from "../../types";
import type { MissingExportRequirement } from "../../api/claims.report";
import ClaimDetailHeader from "./ClaimDetailHeader";
import ClaimOverviewSection from "./sections/ClaimOverviewSection";
import CustomerSection from "./sections/CustomerSection";
import VehicleSection from "./sections/VehicleSection";
import PolicySection from "./sections/PolicySection";

const claim = {
  claimNumber: `CLM-${"1234567890".repeat(12)}`,
  status: "NEW",
  incidentType: "CUSTOM_TYPE",
  createdAt: "2026-09-01T10:00:00.000Z",
  updatedAt: "2026-09-01T10:00:00.000Z",
  customer: { name: "اسم Customer", phone: "+966-50-123-4567" },
  vehicle: { plateNumber: "أ ب C-123", make: "Toyota", model: "Camry", year: 2022, color: "White" },
  policy: { id: "p", policyNumber: "POL-123/456", status: "ACTIVE", startDate: null, expiryDate: null },
} as ClaimDetails;

function Switcher() {
  const { setLocale } = useTranslation();
  return <><button onClick={() => setLocale("ar")}>Arabic</button><button onClick={() => setLocale("en")}>English</button></>;
}

function renderDetails(value: ClaimDetails, onExport = vi.fn()) {
  return render(
    <I18nProvider><MemoryRouter><Switcher />
      <ClaimDetailHeader claim={value} canExportReport exportDisabledReason={null} missingRequirements={[]} exporting={false} onExportReport={onExport} />
      <ClaimOverviewSection claim={value} />
      <CustomerSection claim={value} />
      <VehicleSection claim={value} />
      <PolicySection claim={value} />
    </MemoryRouter></I18nProvider>,
  );
}

afterEach(() => {
  cleanup();
  window.localStorage.clear();
  document.documentElement.dir = "ltr";
  document.documentElement.lang = "en";
});

describe("Claim details static localization and identifiers", () => {
  it("switches every scoped label live and preserves values and interactions", async () => {
    const user = userEvent.setup();
    const onExport = vi.fn();
    renderDetails(claim, onExport);
    const labels = [
      ["Customer information", "معلومات العميل"], ["Customer Name", "اسم العميل"], ["Phone Number", "رقم الهاتف"],
      ["Vehicle information", "معلومات المركبة"], ["Plate Number", "رقم اللوحة"], ["Vehicle Make", "الشركة المصنّعة"],
      ["Vehicle Model", "طراز المركبة"], ["Vehicle Year", "سنة المركبة"], ["Vehicle Color", "لون المركبة"],
      ["Policy information", "معلومات البوليصة"], ["Policy Number", "رقم البوليصة"], ["Policy Status", "حالة البوليصة"],
      ["Policy Start Date", "تاريخ بدء البوليصة"], ["Policy Expiry Date", "تاريخ انتهاء البوليصة"],
    ];
    for (const [en] of labels) expect(screen.getByText(en)).toBeTruthy();
    const heading = screen.getByRole("heading", { name: claim.claimNumber });
    await user.click(screen.getByText("Arabic"));
    for (const [, ar] of labels) expect(screen.getByText(ar)).toBeTruthy();
    expect(screen.getByRole("heading", { name: claim.claimNumber })).toBe(heading);
    expect(screen.getByText("اسم Customer").textContent).toBe("اسم Customer");
    expect(screen.getByText("ACTIVE").textContent).toBe("ACTIVE");
    expect(screen.getAllByText("CUSTOM_TYPE")).toHaveLength(2);
    await user.click(screen.getByText("English"));
    for (const [en] of labels) expect(screen.getByText(en)).toBeTruthy();
    expect(screen.getByRole("link", { name: /Back to claims/i }).getAttribute("href")).toBe("/claims");
    await user.click(screen.getByRole("button", { name: /export/i }));
    expect(onExport).toHaveBeenCalledOnce();
  });

  it("isolates and wraps identifiers without altering their text", () => {
    renderDetails(claim);
    for (const value of [claim.claimNumber, claim.customer.phone!, claim.vehicle.plateNumber!, claim.policy!.policyNumber!]) {
      const elements = screen.getAllByText(value);
      expect(elements).toHaveLength(value === claim.claimNumber ? 2 : 1);
      for (const element of elements) {
        expect(element.tagName).toBe("BDI");
        expect(element.getAttribute("dir")).toBe("auto");
        expect(element.classList.contains("[overflow-wrap:anywhere]")).toBe(true);
        expect(element.textContent).toBe(value);
      }
    }
  });

  it("keeps summary fields in compact two-column cards and preserves the export explanation", () => {
    const { unmount } = renderDetails(claim);
    for (const title of ["Customer information", "Vehicle information", "Policy information"]) {
      const section = screen.getByRole("heading", { name: title }).closest("section")!;
      expect(section.classList.contains("p-4")).toBe(true);
      const grid = section.querySelector(".grid")!;
      expect(grid.classList.contains("grid-cols-2")).toBe(true);
      expect(grid.classList.contains("lg:grid-cols-5")).toBe(false);
    }
    for (const value of ["Toyota", "Camry", "2022", "White", "ACTIVE"]) expect(screen.getByText(value)).toBeTruthy();
    unmount();
    render(<I18nProvider><MemoryRouter><ClaimDetailHeader claim={claim} canExportReport={false} exportDisabledReason="Not available" missingRequirements={[]} exporting={false} onExportReport={vi.fn()} /></MemoryRouter></I18nProvider>);
    const exportButton = screen.getByRole("button", { name: /export/i }) as HTMLButtonElement;
    expect(exportButton.disabled).toBe(true);
    expect(document.getElementById(exportButton.getAttribute("aria-describedby")!)?.textContent).toBe("Not available");
  });

  it("preserves missing and empty identifier behavior", () => {
    const missing = { ...claim, claimNumber: undefined, customer: { ...claim.customer, phone: null }, vehicle: { ...claim.vehicle, plateNumber: "" }, policy: null } as unknown as ClaimDetails;
    const { container } = renderDetails(missing);
    expect(screen.getByText("Phone Number").nextElementSibling?.textContent).toBe("—");
    expect(screen.getByText("Policy Number").nextElementSibling?.textContent).toBe("—");
    const overview = screen.getByRole("heading", { name: "Claim information" }).closest("section")!;
    expect(overview.querySelector("p.text-xs")?.nextElementSibling?.textContent).toBe("—");
    expect(screen.getByText("Plate Number").nextElementSibling?.textContent).toBe("");
    expect(container.querySelectorAll("bdi")).toHaveLength(2);
  });

  it("localizes backend status and incident-type codes in en and ar without modifying the data", async () => {
    const user = userEvent.setup();
    const pendingClaim = {
      ...claim,
      status: "PENDING_ACCEPTANCE",
      incidentType: "REAR_END_COLLISION",
    } as ClaimDetails;
    const pristine = JSON.parse(JSON.stringify(pendingClaim));

    renderDetails(pendingClaim);

    expect(screen.getAllByText("Awaiting Reply")).toHaveLength(2);
    expect(screen.getAllByText("Rear-end collision")).toHaveLength(2);
    expect(screen.queryByText("PENDING_ACCEPTANCE")).toBeNull();
    expect(screen.queryByText("REAR_END_COLLISION")).toBeNull();

    await user.click(screen.getByText("Arabic"));
    expect(screen.getAllByText("بانتظار الرد")).toHaveLength(2);
    expect(screen.getAllByText("تصادم خلفي")).toHaveLength(2);
    expect(screen.queryByText("Awaiting Reply")).toBeNull();
    expect(screen.queryByText("Rear-end collision")).toBeNull();

    await user.click(screen.getByText("English"));
    expect(screen.getAllByText("Awaiting Reply")).toHaveLength(2);
    expect(screen.getAllByText("Rear-end collision")).toHaveLength(2);

    expect(pendingClaim).toEqual(pristine);
    expect(pendingClaim.status).toBe("PENDING_ACCEPTANCE");
    expect(pendingClaim.incidentType).toBe("REAR_END_COLLISION");
  });
});

describe("PDF export missing-requirements explanation", () => {
  const ALL_MISSING: MissingExportRequirement[] = [
    "accidentDetails",
    "inspectionEvidence",
    "signature",
    "inspectionLocation",
  ];

  function renderExportHeader(
    overrides: {
      canExportReport?: boolean;
      exportDisabledReason?: string | null;
      missingRequirements?: MissingExportRequirement[];
      locale?: "en" | "ar";
    } = {},
  ) {
    const {
      canExportReport = false,
      exportDisabledReason = null,
      missingRequirements = ALL_MISSING,
      locale = "en",
    } = overrides;
    const onExport = vi.fn();
    if (locale === "ar") window.localStorage.setItem("sawn.locale", "ar");

    render(
      <I18nProvider>
        <MemoryRouter>
          <ClaimDetailHeader
            claim={claim}
            canExportReport={canExportReport}
            exportDisabledReason={exportDisabledReason}
            missingRequirements={missingRequirements}
            exporting={false}
            onExportReport={onExport}
          />
        </MemoryRouter>
      </I18nProvider>,
    );
    return { onExport, missingBlock: document.getElementById("export-disabled-reason") };
  }

  it("shows the localized intro and one chip per missing requirement in English", () => {
    const { missingBlock } = renderExportHeader();

    expect(missingBlock).toBeTruthy();
    expect(missingBlock!.textContent).toContain(
      "The report cannot be exported before completing the following:",
    );
    expect(within(missingBlock!).getAllByRole("listitem").map((item) => item.textContent)).toEqual([
      "Accident details",
      "Inspection evidence",
      "Signature",
      "Inspection location",
    ]);
    expect(missingBlock!.textContent).not.toContain(",");
    expect(missingBlock!.textContent).not.toContain("Complete first");
  });

  it("uses the approved Arabic intro and Arabic requirement labels", () => {
    const { missingBlock } = renderExportHeader({ locale: "ar" });

    expect(missingBlock!.textContent).toContain(
      "لا يمكن تصدير التقرير قبل استكمال البيانات التالية:",
    );
    expect(within(missingBlock!).getAllByRole("listitem").map((item) => item.textContent)).toEqual([
      "تفاصيل الحادث",
      "صور المعاينة",
      "التوقيع",
      "موقع المعاينة الميدانية",
    ]);
    expect(missingBlock!.textContent).not.toContain("أكمل أولاً");
    expect(missingBlock!.textContent).not.toContain("،");
  });

  it("renders only the requirements the existing logic reported, in its order", () => {
    const { missingBlock } = renderExportHeader({
      missingRequirements: ["signature", "accidentDetails"],
    });

    expect(within(missingBlock!).getAllByRole("listitem").map((item) => item.textContent)).toEqual([
      "Signature",
      "Accident details",
    ]);
    expect(missingBlock!.textContent).not.toContain("Inspection evidence");
    expect(missingBlock!.textContent).not.toContain("location");
  });

  it("hides the whole explanation when nothing is missing", () => {
    const { missingBlock } = renderExportHeader({ missingRequirements: [] });

    expect(missingBlock).toBeNull();
    expect(screen.queryByText(/completing the following/)).toBeNull();
    const exportButton = screen.getByRole("button", { name: /export/i });
    expect(exportButton.hasAttribute("disabled")).toBe(true);
    expect(exportButton.hasAttribute("aria-describedby")).toBe(false);
  });

  it("keeps chips readable and wrappable: full phrase, no forced nowrap, no fixed width", () => {
    const { missingBlock } = renderExportHeader({ locale: "ar" });
    const list = within(missingBlock!).getByRole("list");

    expect(list.className).toContain("flex-wrap");
    expect(list.className).not.toContain("overflow-x-auto");

    const items = within(missingBlock!).getAllByRole("listitem");
    for (const item of items) {
      expect(item.className).toContain("max-w-full");
      expect(item.className).toContain("[overflow-wrap:anywhere]");
      expect(item.className).not.toContain("whitespace-nowrap");
      expect(item.className).not.toContain("w-max");
    }
    expect(items[3].textContent).toBe("موقع المعاينة الميدانية");
  });

  it("keeps the button state, description link and click behaviour unchanged", () => {
    const { onExport, missingBlock } = renderExportHeader();

    const exportButton = screen.getByRole("button", { name: /export/i }) as HTMLButtonElement;
    expect(exportButton.disabled).toBe(true);
    expect(exportButton.getAttribute("aria-describedby")).toBe("export-disabled-reason");
    expect(missingBlock!.textContent).toContain("Accident details");

    fireEvent.click(exportButton);
    expect(onExport).not.toHaveBeenCalled();
  });

  it("still exports on click once the claim is exportable, without any explanation", async () => {
    const { onExport } = renderExportHeader({
      canExportReport: true,
      missingRequirements: [],
    });

    const exportButton = screen.getByRole("button", { name: /export/i }) as HTMLButtonElement;
    expect(exportButton.disabled).toBe(false);
    expect(document.getElementById("export-disabled-reason")).toBeNull();

    await userEvent.setup().click(exportButton);
    expect(onExport).toHaveBeenCalledOnce();
  });

  it("keeps the final-decision sentence as plain text when nothing is missing", () => {
    const { missingBlock } = renderExportHeader({
      exportDisabledReason: "Report is available after final decision (Approved, Rejected, or Closed)",
      missingRequirements: [],
    });

    expect(missingBlock!.tagName).toBe("P");
    expect(missingBlock!.textContent).toContain("Report is available after final decision");
    expect(within(missingBlock!).queryAllByRole("listitem")).toHaveLength(0);
  });
});
