import type { MessageKey } from "./messages.en";

/**
 * Display mapping for incident/accident type codes. Codes are stable backend
 * values; only their presentation is localized. Unknown codes return null so
 * the caller can show the raw value (or "—") instead of inventing a label.
 */
const ACCIDENT_TYPE_KEYS: Readonly<Record<string, MessageKey>> = {
  COLLISION: "claimInfo.accidentType.COLLISION",
  REAR_END_COLLISION: "claimInfo.accidentType.REAR_END_COLLISION",
  SIDE_IMPACT: "claimInfo.accidentType.SIDE_IMPACT",
  PARKING_DAMAGE: "claimInfo.accidentType.PARKING_DAMAGE",
  OTHER: "claimInfo.accidentType.OTHER",
};

/** Known type code → display key, or null when the code is unknown/empty. */
export function accidentTypeKey(
  value?: string | null,
): MessageKey | null {
  if (!value) return null;
  return ACCIDENT_TYPE_KEYS[value] ?? null;
}
