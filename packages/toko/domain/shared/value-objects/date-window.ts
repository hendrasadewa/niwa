export interface DateWindow {
  readonly startsAt: string;
  readonly endsAt: string;
}

export function createDateWindow(startsAt: string, endsAt: string): DateWindow {
  const start = Date.parse(startsAt);
  const end = Date.parse(endsAt);
  if (Number.isNaN(start) || Number.isNaN(end)) {
    throw new Error("DateWindow requires valid ISO date strings");
  }
  if (end < start) {
    throw new Error("DateWindow endsAt must be on or after startsAt");
  }
  return Object.freeze({ startsAt, endsAt });
}

export function isWithinDateWindow(
  window: DateWindow,
  nowIso = new Date().toISOString()
): boolean {
  const now = Date.parse(nowIso);
  const start = Date.parse(window.startsAt);
  const end = Date.parse(window.endsAt);
  if (Number.isNaN(now)) return false;
  if (!Number.isNaN(start) && now < start) return false;
  if (!Number.isNaN(end) && now > end) return false;
  return true;
}
