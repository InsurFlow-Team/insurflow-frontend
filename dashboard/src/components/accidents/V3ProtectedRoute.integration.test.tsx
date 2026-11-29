// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, render, screen } from "@testing-library/react";
import { MemoryRouter, Outlet, Route, Routes } from "react-router-dom";
import { AuthProvider } from "../../contexts/AuthContext";
import { TOKEN_STORAGE_KEY, USER_STORAGE_KEY } from "../../api/client";
import ProtectedRoute from "../../routes/ProtectedRoute";
import RoleGuard from "../../routes/RoleGuard";
import V3AccidentIntakeWizard from "./V3AccidentIntakeWizard";

vi.mock("./verification/PolicyVerificationGate", () => ({ default: () => <p>Policy gate</p> }));

describe("protected V3 route integration", () => {
  afterEach(() => { cleanup(); window.localStorage.clear(); });

  it("mounts the shared V3 presentation behind authentication and claims-officer RBAC", () => {
    window.localStorage.setItem(TOKEN_STORAGE_KEY, "test-token");
    window.localStorage.setItem(USER_STORAGE_KEY, JSON.stringify({ id: "officer-1", name: "Claims Officer", role: "CLAIMS_OFFICER" }));
    render(<AuthProvider><MemoryRouter initialEntries={["/claims/intake-v3"]}><Routes><Route element={<ProtectedRoute />}><Route element={<RoleGuard allowedRoles={["ADMIN", "CLAIMS_OFFICER"]} />}><Route element={<Outlet />}><Route path="/claims/intake-v3" element={<V3AccidentIntakeWizard />} /></Route></Route></Route><Route path="/login" element={<p>Login</p>} /></Routes></MemoryRouter></AuthProvider>);
    expect(screen.getByTestId("v3-presentation-version").textContent).toContain("V3 shared presentation");
    expect(screen.getByRole("heading", { name: "Start an accident report" })).toBeTruthy();
  });
});
