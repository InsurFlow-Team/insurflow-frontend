import { describe, expect, it } from "vitest";

import { translate, type MessageKey } from "../i18n";
import { pluralSuffix } from "../i18n/plurals";
import type { PluralBaseKey } from "../i18n/context";
import type { Locale } from "../i18n/types";
import { durationParts, formatDuration } from "./formatDuration";

function tpFor(locale: Locale) {
  return (baseKey: PluralBaseKey, n: number): string =>
    translate(locale, `${baseKey}.${pluralSuffix(locale, n)}` as MessageKey, {
      days: n,
      n,
    });
}

describe("durationParts", () => {
  it("breaks total minutes into whole days, hours and minutes", () => {
    expect(durationParts(0)).toEqual({ days: 0, hours: 0, minutes: 0 });
    expect(durationParts(45)).toEqual({ days: 0, hours: 0, minutes: 45 });
    expect(durationParts(330)).toEqual({ days: 0, hours: 5, minutes: 30 });
    expect(durationParts(1_440)).toEqual({ days: 1, hours: 0, minutes: 0 });
    expect(durationParts(14_340)).toEqual({ days: 9, hours: 23, minutes: 0 });
  });

  it("never yields negative or non-finite parts", () => {
    expect(durationParts(-10)).toEqual({ days: 0, hours: 0, minutes: 0 });
    expect(durationParts(Number.NaN)).toEqual({ days: 0, hours: 0, minutes: 0 });
  });
});

describe("formatDuration", () => {
  it("formats long durations as days and hours, never a raw minute total", () => {
    const en = tpFor("en");
    expect(formatDuration(14_340, "en", en)).toBe("9 days, 23 hours");
    expect(formatDuration(14_340, "en", en)).not.toContain("14340");
    expect(formatDuration(1_440, "en", en)).toBe("1 day");
    expect(formatDuration(1_445, "en", en)).toBe("1 day");
  });

  it("uses compact formats below a day and below an hour", () => {
    const en = tpFor("en");
    expect(formatDuration(330, "en", en)).toBe("5 hours, 30 minutes");
    expect(formatDuration(120, "en", en)).toBe("2 hours");
    expect(formatDuration(45, "en", en)).toBe("45 minutes");
    expect(formatDuration(0, "en", en)).toBe("0 minutes");
  });

  it("honours Arabic CLDR plural forms", () => {
    const ar = tpFor("ar");
    expect(formatDuration(14_340, "ar", ar)).toBe("9 أيام و23 ساعة");
    expect(formatDuration(1_440, "ar", ar)).toBe("يوم واحد");
    expect(formatDuration(2_880, "ar", ar)).toBe("يومان");
    expect(formatDuration(360, "ar", ar)).toBe("6 ساعات");
    expect(formatDuration(120, "ar", ar)).toBe("ساعتان");
    expect(formatDuration(45, "ar", ar)).toBe("45 دقيقة");
    expect(formatDuration(2, "ar", ar)).toBe("دقيقتان");
    expect(formatDuration(1, "ar", ar)).toBe("دقيقة واحدة");
  });
});
