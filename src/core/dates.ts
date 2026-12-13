// Local-day helpers. "Local" is the device time zone (SPEC §7.4).

const pad = (n: number) => String(n).padStart(2, '0');

// The device's calendar date as YYYY-MM-DD.
export function localDateString(date: Date): string {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

// The first millisecond of the device's current day, as a UTC ISO string.
export function startOfLocalDay(date: Date): string {
  const start = new Date(date);
  start.setHours(0, 0, 0, 0);
  return start.toISOString();
}

// The last millisecond of the device's current day, as a UTC ISO string.
export function endOfLocalDay(date: Date): string {
  const end = new Date(date);
  end.setHours(23, 59, 59, 999);
  return end.toISOString();
}
