export function isStatusOverdue(
  statusDueAt: string | null | undefined,
  now: number = Date.now(),
): boolean {
  if (!statusDueAt) return false;
  const dueAt = Date.parse(statusDueAt);
  return Number.isFinite(dueAt) && now > dueAt;
}

export function statusDueRemainingMinutes(
  statusDueAt: string | null | undefined,
  now: number = Date.now(),
): number | null {
  if (!statusDueAt) return null;
  const dueAt = Date.parse(statusDueAt);
  if (!Number.isFinite(dueAt)) return null;
  return Math.max(0, Math.ceil((dueAt - now) / 60_000));
}

export function statusDueOverdueMinutes(
  statusDueAt: string | null | undefined,
  now: number = Date.now(),
): number | null {
  if (!statusDueAt) return null;
  const dueAt = Date.parse(statusDueAt);
  if (!Number.isFinite(dueAt) || now <= dueAt) return null;
  return Math.max(1, Math.floor((now - dueAt) / 60_000));
}

export function currentStageElapsedMinutes(
  statusEnteredAt: string | null | undefined,
  now: number = Date.now(),
): number | null {
  if (!statusEnteredAt) return null;
  const enteredAt = Date.parse(statusEnteredAt);
  if (!Number.isFinite(enteredAt) || enteredAt > now) return null;
  return Math.floor((now - enteredAt) / 60_000);
}
