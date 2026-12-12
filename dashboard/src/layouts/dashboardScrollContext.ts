import { createContext, useContext } from "react";

export const dashboardScrollContext = createContext<{
  container: HTMLElement | null;
  sidebarOpen: boolean;
}>({ container: null, sidebarOpen: false });

export function useDashboardScrollContainer() {
  return useContext(dashboardScrollContext);
}
