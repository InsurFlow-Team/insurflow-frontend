import type { PluralBaseKey } from "../i18n/context";
import type { Locale } from "../i18n/types";

export interface DurationParts {
  days: number;
  hours: number;
  minutes: number;
}

export function durationParts(totalMinutes: number): DurationParts {
  const safe = Number.isFinite(totalMinutes)
    ? Math.max(0, Math.floor(totalMinutes))
    : 0;
  return {
    days: Math.floor(safe / 1_440),
    hours: Math.floor((safe % 1_440) / 60),
    minutes: safe % 60,
  };
}

type PluralTranslate = (baseKey: PluralBaseKey, n: number) => string;

export function formatDuration(
  totalMinutes: number,
  locale: Locale,
  tp: PluralTranslate,
): string {
  const { days, hours, minutes } = durationParts(totalMinutes);
  const joiner = locale === "ar" ? " و" : ", ";
  const units: string[] = [];

  if (days > 0) {
    units.push(tp("duration.days", days));
    if (hours > 0) units.push(tp("duration.hours", hours));
  } else if (hours > 0) {
    units.push(tp("duration.hours", hours));
    if (minutes > 0) units.push(tp("duration.minutes", minutes));
  } else {
    units.push(tp("duration.minutes", minutes));
  }

  return units.join(joiner);
}
