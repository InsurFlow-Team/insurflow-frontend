// @vitest-environment jsdom
import { describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import { i18nContext } from "../../../i18n/context";
import AccidentPartyCard from "./AccidentPartyCard";

const party = {
  clientId: "person-1", vehicleClientId: "vehicle-1", role: "OTHER" as const,
  fullName: "Amina", phone: "0599000000", nationalId: "123", licenseNumber: "",
};

function renderCard() {
  const onUpdate = vi.fn();
  render(<i18nContext.Provider value={{ locale: "en", dir: "ltr", setLocale: vi.fn(), t: (key) => key, tp: vi.fn() }}>
    <AccidentPartyCard party={party} contextualVehicleClientId="vehicle-1" vehicleOptions={[{ value: "vehicle-1", label: "ABC-123" }, { value: "vehicle-2", label: "XYZ-789" }]} onUpdate={onUpdate} onRemove={vi.fn()} />
  </i18nContext.Provider>);
  return onUpdate;
}

describe("AccidentPartyCard contextual association", () => {
  it("hides the redundant vehicle selector until reassignment is explicitly requested", () => {
    const onUpdate = renderCard();
    expect(screen.queryByLabelText("Linked vehicle")).toBeNull();

    fireEvent.click(screen.getByRole("button", { name: "Reassign to another vehicle" }));
    fireEvent.change(screen.getByLabelText("Linked vehicle"), { target: { value: "vehicle-2" } });
    expect(onUpdate).toHaveBeenCalledWith({ vehicleClientId: "vehicle-2" });
  });
});
