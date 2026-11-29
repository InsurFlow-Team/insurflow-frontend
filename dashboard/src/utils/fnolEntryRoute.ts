/**
 * Selects the user-facing FNOL intake entry point. This rollout flag controls
 * navigation only; it is deliberately independent from V3 submission enablement.
 */
export const FNOL_V3_ROUTE = "/claims/intake-v3";

export interface FnolEntryRuntime { isDevelopment?: boolean; v3EntryFlag?: string; }

export function getFnolEntryRoute(_runtime: FnolEntryRuntime = {}): string {
  void _runtime;
  return FNOL_V3_ROUTE;
}

export function getDefaultFnolEntryRoute(): string {
  return getFnolEntryRoute({
    isDevelopment: import.meta.env.DEV,
  });
}
