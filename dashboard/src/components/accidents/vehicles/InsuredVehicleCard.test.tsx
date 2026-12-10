// @vitest-environment jsdom
import { describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import InsuredVehicleCard from "./InsuredVehicleCard";
import type { AccidentVehicleDraft } from "../../../types/accidents";

function v(overrides: Partial<AccidentVehicleDraft> = {}): AccidentVehicleDraft {
  return {
    clientId: "v-1",
    plateNumber: "1-23456-78",
    make: "Toyota",
    model: "Camry",
    year: "2024",
    color: "White",
    vehicleId: null,
    policyId: null,
    customerId: null,
    lookupStatus: "idle",
    verifiedPolicy: null,
    ...overrides,
  };
}

function renderCard(overrides: Partial<AccidentVehicleDraft> = {}) {
  const { container } = render(
    <InsuredVehicleCard vehicle={v(overrides)} index={1} onUpdate={vi.fn()} />,
  );
  return container.textContent ?? "";
}

describe("InsuredVehicleCard — registry status display", () => {
  it("shows unverified chip before any lookup (idle)", () => {
    const text = renderCard({ lookupStatus: "idle" });
    expect(text).toContain("بانتظار التحقق");
    expect(text).not.toContain("تم التحقق بنجاح");
    expect(text).not.toContain("غير مسجلة لدينا");
    expect(text).not.toContain("خطأ في الاستعلام");
  });

  it("shows verified chip and import footer after successful lookup (found + vehicleId)", () => {
    const text = renderCard({ lookupStatus: "found", vehicleId: "v-id" });
    expect(text).toContain("تم التحقق بنجاح");
    expect(text).toContain("تم استيراد مواصفات المركبة");
    expect(text).not.toContain("بانتظار التحقق");
    expect(text).not.toContain("غير مسجلة لدينا");
  });

  it("shows verified chip when lookupStatus is found even if vehicleId is null", () => {
    const text = renderCard({ lookupStatus: "found", vehicleId: null });
    expect(text).toContain("تم التحقق بنجاح");
    expect(text).not.toContain("بانتظار التحقق");
  });

  it("shows not-linked chip when vehicle is confirmed not registered (notFound)", () => {
    const text = renderCard({ lookupStatus: "notFound" });
    expect(text).toContain("غير مسجلة لدينا");
    expect(text).not.toContain("تم التحقق بنجاح");
    expect(text).not.toContain("تم استيراد مواصفات المركبة");
    expect(text).not.toContain("خطأ في الاستعلام");
  });

  it("shows error chip — NOT not-linked — when lookup failed with network error (unavailable)", () => {
    const text = renderCard({ lookupStatus: "unavailable" });
    expect(text).toContain("خطأ في الاستعلام");
    expect(text).not.toContain("غير مسجلة لدينا");
    expect(text).not.toContain("تم التحقق بنجاح");
    expect(text).not.toContain("تم استيراد مواصفات المركبة");
  });

  it("shows error chip for ambiguous lookup result", () => {
    const text = renderCard({ lookupStatus: "ambiguous" });
    expect(text).toContain("خطأ في الاستعلام");
    expect(text).not.toContain("غير مسجلة لدينا");
  });

  it("reverts to unverified after plate change resets lookupStatus to idle", () => {
    const { rerender, container } = render(
      <InsuredVehicleCard vehicle={v({ lookupStatus: "found", vehicleId: "v-1" })} index={1} onUpdate={vi.fn()} />,
    );
    expect(container.textContent).toContain("تم التحقق بنجاح");

    rerender(
      <InsuredVehicleCard vehicle={v({ plateNumber: "NEW-PLATE", lookupStatus: "idle", vehicleId: null })} index={1} onUpdate={vi.fn()} />,
    );
    expect(container.textContent).toContain("بانتظار التحقق");
    expect(container.textContent).not.toContain("تم التحقق بنجاح");
  });
});
