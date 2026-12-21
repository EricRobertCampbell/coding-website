export const DEFAULT_NEW_CARD_GRANT = 20;
export const DEFAULT_OLDER_CARD_CAP = 400;
export const STUDY_TIME_ZONE = "America/Edmonton";

export function edmontonDayKey(date: Date) {
  const offsetHours = albertaIsDaylightSaving(date) ? 6 : 7;
  const shifted = new Date(date.getTime() - offsetHours * 60 * 60 * 1000);
  return shifted.toISOString().slice(0, 10);
}

function albertaIsDaylightSaving(date: Date) {
  const year = date.getUTCFullYear();
  const start = nthWeekdayOfMonthUtc(year, 2, 0, 2, 9);
  const end = nthWeekdayOfMonthUtc(year, 10, 0, 1, 8);
  return date >= start && date < end;
}

function nthWeekdayOfMonthUtc(
  year: number,
  monthIndex: number,
  weekday: number,
  nth: number,
  utcHour: number,
) {
  const first = new Date(Date.UTC(year, monthIndex, 1, utcHour));
  const offset = (weekday - first.getUTCDay() + 7) % 7;
  return new Date(Date.UTC(year, monthIndex, 1 + offset + (nth - 1) * 7, utcHour));
}

export function daysBetween(fromDay: string, toDay: string) {
  const from = Date.parse(`${fromDay}T00:00:00Z`);
  const to = Date.parse(`${toDay}T00:00:00Z`);
  return Math.max(0, Math.round((to - from) / 86_400_000));
}

export function grantForLogin({
  today,
  lastGrantDay,
}: {
  today: string;
  lastGrantDay: string | null;
}) {
  if (lastGrantDay === today) {
    return { granted: 0, alreadyGranted: true };
  }
  return { granted: DEFAULT_NEW_CARD_GRANT, alreadyGranted: false };
}

export function remainingCaps({
  newCap,
  olderCap,
  newStudied,
  olderStudied,
}: {
  newCap: number;
  olderCap: number;
  newStudied: number;
  olderStudied: number;
}) {
  return {
    newRemaining: Math.max(0, newCap - newStudied),
    olderRemaining: Math.max(0, olderCap - olderStudied),
  };
}
