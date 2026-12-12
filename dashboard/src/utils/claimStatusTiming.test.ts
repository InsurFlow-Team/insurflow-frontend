import { describe, expect, it } from "vitest";
import {
  currentStageElapsedMinutes,
  isStatusOverdue,
  statusDueOverdueMinutes,
  statusDueRemainingMinutes,
} from "./claimStatusTiming";

const NOW = Date.parse("2026-01-15T10:00:00.000Z");

describe("claim status timing", () => {
  it("treats only a valid deadline strictly before now as overdue", () => {
    expect(isStatusOverdue("2026-01-15T10:00:00.001Z", NOW)).toBe(false);
    expect(isStatusOverdue("2026-01-15T10:00:00.000Z", NOW)).toBe(false);
    expect(isStatusOverdue("2026-01-15T09:59:59.999Z", NOW)).toBe(true);
    expect(isStatusOverdue(null, NOW)).toBe(false);
    expect(isStatusOverdue("not-a-date", NOW)).toBe(false);
  });

  it("derives elapsed minutes from statusEnteredAt only", () => {
    expect(currentStageElapsedMinutes("2026-01-15T09:58:30.000Z", NOW)).toBe(1);
    expect(currentStageElapsedMinutes(null, NOW)).toBeNull();
    expect(currentStageElapsedMinutes("not-a-date", NOW)).toBeNull();
    expect(currentStageElapsedMinutes("2026-01-15T10:01:00.000Z", NOW)).toBeNull();
  });

  it("returns remaining time only for a valid backend deadline", () => {
    expect(statusDueRemainingMinutes("2026-01-15T10:00:00.001Z", NOW)).toBe(1);
    expect(statusDueRemainingMinutes("2026-01-15T09:00:00.000Z", NOW)).toBe(0);
    expect(statusDueRemainingMinutes(null, NOW)).toBeNull();
    expect(statusDueRemainingMinutes("not-a-date", NOW)).toBeNull();
  });

  it("returns overdue minutes only when the valid deadline is strictly past", () => {
    expect(statusDueOverdueMinutes("2026-01-15T09:00:00.000Z", NOW)).toBe(60);
    expect(statusDueOverdueMinutes("2026-01-15T09:59:59.999Z", NOW)).toBe(1);
    expect(statusDueOverdueMinutes("2026-01-15T10:00:00.000Z", NOW)).toBeNull();
    expect(statusDueOverdueMinutes("2026-01-15T10:00:00.001Z", NOW)).toBeNull();
    expect(statusDueOverdueMinutes(null, NOW)).toBeNull();
    expect(statusDueOverdueMinutes("not-a-date", NOW)).toBeNull();
  });
});
