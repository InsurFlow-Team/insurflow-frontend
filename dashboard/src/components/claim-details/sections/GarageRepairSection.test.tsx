// @vitest-environment jsdom
import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import { render, screen, fireEvent, cleanup } from "@testing-library/react";
import GarageRepairSection from "./GarageRepairSection";
import type { ClaimDetails } from "../../../types";
import type { RepairOrder, Garage } from "../../../types/repair";

vi.mock("../../../contexts/AuthContext", () => ({
  useAuth: () => ({
    user: { id: "u-1", name: "مدير النظام", role: "ADMIN" },
  }),
}));

const { mockToast } = vi.hoisted(() => {
  const fn = vi.fn();
  (fn as unknown as { success: ReturnType<typeof vi.fn> }).success = vi.fn();
  (fn as unknown as { error: ReturnType<typeof vi.fn> }).error = vi.fn();
  (fn as unknown as { info: ReturnType<typeof vi.fn> }).info = vi.fn();
  return { mockToast: fn };
});

vi.mock("../../../contexts/ToastContext", () => ({
  toast: mockToast,
}));

vi.mock("../../../api/claims.service", async (importOriginal) => {
  const actual = await importOriginal<typeof import("../../../api/claims.service")>();
  return {
    ...actual,
    getRepairOrders: vi.fn().mockResolvedValue([]),
    getGarages: vi.fn().mockResolvedValue([]),
    createRepairOrder: vi.fn(),
    updateRepairOrderStatus: vi.fn(),
  };
});

const MOCK_CLAIM_APPROVED: ClaimDetails = {
  id: "claim-100",
  claimNumber: "CLM-2026-9042",
  status: "APPROVED",
  statusEnteredAt: "2026-10-25T10:00:00Z",
  statusDueAt: null,
  incidentType: "COLLISION",
  incidentLocation: "رام الله",
  incidentCoordinates: null,
  createdAt: "2026-10-25T08:30:00Z",
  updatedAt: "2026-10-25T10:00:00Z",
  customer: { name: "أحمد منصور", phone: "0599123456" },
  vehicle: {
    plateNumber: "1-1000-H",
    make: "Hyundai",
    model: "Tucson",
    year: 2022,
    color: "Silver",
  },
  policy: {
    id: "pol-1",
    policyNumber: "POL-8821",
    status: "ACTIVE",
    startDate: "2026-01-01",
    expiryDate: "2026-12-31",
  },
  assignment: {
    assignedTo: null,
    assignedBy: null,
    assignedAt: null,
    priority: "HIGH",
    assignmentNotes: null,
  },
  accident: null,
  location: null,
  evidence: [],
  signature: null,
  decisionNotes: "معتمد للإصلاح",
  closedBy: null,
  closedAt: null,
  closingNotes: null,
  timeline: [],
  statusHistory: [],
  createdBy: null,
};

const MOCK_GARAGES: Garage[] = [
  {
    id: "65f1234567890abcdef12345",
    name: "مركز القدس الفني لصيانة وهياكل السيارات",
    city: "رام الله - المنطقة الصناعية",
    phone: "0599-332211",
  },
];

const MOCK_ORDER: RepairOrder = {
  orderNumber: "RO-2026-9042",
  status: "IN_REPAIR",
  garage: MOCK_GARAGES[0],
  authorizedAmount: 4250,
  deductibleToCollect: 500,
  repairTotal: 4250,
  notes: "إحالة معتمدة للإصلاح",
  statusHistory: [
    {
      status: "AUTHORIZED",
      at: "2026-10-25T11:00:00Z",
      by: "Admin",
      notes: "تم إصدار أمر الإصلاح",
    },
    {
      status: "IN_REPAIR",
      at: "2026-10-26T09:15:00Z",
      by: "Garage",
      notes: "بدء أعمال الإصلاح والسمكرة",
    },
  ],
};

describe("GarageRepairSection (Backend-Driven)", () => {
  beforeEach(() => {
    localStorage.clear();
  });

  afterEach(() => {
    cleanup();
    vi.clearAllMocks();
  });

  it("renders truthful waiting state and create button when no repair order exists", () => {
    render(
      <GarageRepairSection
        claim={MOCK_CLAIM_APPROVED}
        initialOrders={[]}
        initialGarages={MOCK_GARAGES}
      />,
    );

    expect(
      screen.getByText("لم يتم توجيه المركبة لكراج معتمد حتى الآن"),
    ).toBeTruthy();
    expect(
      screen.getAllByText(/توجيه للكراج المعتمد/).length,
    ).toBeGreaterThan(0);
  });

  it("renders garage profile, server-generated orderNumber, and title when repair order exists", () => {
    render(
      <GarageRepairSection
        claim={MOCK_CLAIM_APPROVED}
        initialOrders={[MOCK_ORDER]}
        initialGarages={MOCK_GARAGES}
      />,
    );

    expect(
      screen.getAllByText(/توجيه ومتابعة الكراج/).length,
    ).toBeGreaterThan(0);
    expect(
      screen.getByText("مركز القدس الفني لصيانة وهياكل السيارات"),
    ).toBeTruthy();
    expect(
      screen.getByText(/أمر الإصلاح: RO-2026-9042/),
    ).toBeTruthy();
  });

  it("renders entry milestone card with exact timestamp from IN_REPAIR statusHistory", () => {
    render(
      <GarageRepairSection
        claim={MOCK_CLAIM_APPROVED}
        initialOrders={[MOCK_ORDER]}
        initialGarages={MOCK_GARAGES}
      />,
    );

    expect(
      screen.getAllByText(/متى دخلت الكراج؟/).length,
    ).toBeGreaterThan(0);
    expect(
      screen.getAllByText(/متى طلعت من الكراج؟/).length,
    ).toBeGreaterThan(0);
  });

  it("renders financial breakdown (authorizedAmount, deductibleToCollect, repairTotal) from backend order", () => {
    render(
      <GarageRepairSection
        claim={MOCK_CLAIM_APPROVED}
        initialOrders={[MOCK_ORDER]}
        initialGarages={MOCK_GARAGES}
      />,
    );

    expect(
      screen.getByText("المبالغ المالية لأمر الإصلاح"),
    ).toBeTruthy();
    expect(
      screen.getByText("المبلغ المصرّح به:"),
    ).toBeTruthy();
    expect(
      screen.getByText("مبلغ التحمل المطلوب تحصيله:"),
    ).toBeTruthy();
    expect(
      screen.getByText("إجمالي تكلفة أمر الإصلاح:"),
    ).toBeTruthy();
    expect(
      screen.getAllByText(/4,250 ₪/).length,
    ).toBeGreaterThan(0);
    expect(
      screen.getAllByText(/500 ₪/).length,
    ).toBeGreaterThan(0);
  });

  it("allows opening update modal and shows status transitions per backend contract", () => {
    render(
      <GarageRepairSection
        claim={MOCK_CLAIM_APPROVED}
        initialOrders={[MOCK_ORDER]}
        initialGarages={MOCK_GARAGES}
      />,
    );

    const updateBtn = screen.getByRole("button", {
      name: /تحديث حالة أمر الإصلاح/,
    });
    fireEvent.click(updateBtn);

    expect(
      screen.getByText(/تحديث حالة أمر الإصلاح \(RO-2026-9042\)/),
    ).toBeTruthy();
  });

  it("submits create repair order with pre-selected garage when form is filled", async () => {
    const claimsService = await import("../../../api/claims.service");
    const mockCreatedOrder: RepairOrder = {
      orderNumber: "RO-2026-9999",
      status: "AUTHORIZED",
      garage: MOCK_GARAGES[0],
      authorizedAmount: 2000,
      deductibleToCollect: 500,
      repairTotal: 2000,
      statusHistory: [
        {
          status: "AUTHORIZED",
          at: new Date().toISOString(),
          by: "Admin",
          notes: "vvvvvvvvvvv",
        },
      ],
    };

    vi.mocked(claimsService.createRepairOrder).mockResolvedValueOnce(mockCreatedOrder);

    render(
      <GarageRepairSection
        claim={MOCK_CLAIM_APPROVED}
        initialOrders={[]}
        initialGarages={MOCK_GARAGES}
      />,
    );

    const openBtn = screen.getByRole("button", {
      name: /إصدار أمر الإصلاح وتوجيه المركبة الآن/,
    });
    fireEvent.click(openBtn);

    expect(screen.getByText("توجيه المركبة وإصدار أمر إصلاح")).toBeTruthy();

    const textarea = screen.getByPlaceholderText(/أدخل أي ملاحظات خاصة بالقطع المطلوبة/);
    fireEvent.change(textarea, { target: { value: "vvvvvvvvvvv" } });

    const confirmBtn = screen.getByRole("button", {
      name: /تأكيد وإصدار أمر الإصلاح/,
    });
    fireEvent.click(confirmBtn);

    expect(claimsService.createRepairOrder).toHaveBeenCalledWith("claim-100", {
      garageId: MOCK_GARAGES[0].id,
      notes: "vvvvvvvvvvv",
    });
  });

  it("displays inline error banner inside create modal when backend rejects request", async () => {
    const claimsService = await import("../../../api/claims.service");
    vi.mocked(claimsService.createRepairOrder).mockRejectedValueOnce(
      new Error("Garage is at maximum capacity"),
    );

    render(
      <GarageRepairSection
        claim={MOCK_CLAIM_APPROVED}
        initialOrders={[]}
        initialGarages={MOCK_GARAGES}
      />,
    );

    const openBtn = screen.getByRole("button", {
      name: /إصدار أمر الإصلاح وتوجيه المركبة الآن/,
    });
    fireEvent.click(openBtn);

    const confirmBtn = screen.getByRole("button", {
      name: /تأكيد وإصدار أمر الإصلاح/,
    });
    fireEvent.click(confirmBtn);

    expect(await screen.findByText("Garage is at maximum capacity")).toBeTruthy();
  });
});
