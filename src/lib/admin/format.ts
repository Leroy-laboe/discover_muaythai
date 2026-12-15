/** Dates and times as staff in Malaysia read them, wherever the server is. */
const ZONE = "Asia/Kuala_Lumpur";

const exact = new Intl.DateTimeFormat("en-GB", { timeZone: ZONE, day: "numeric", month: "short", year: "numeric", hour: "numeric", minute: "2-digit", hour12: true });
const dayOnly = new Intl.DateTimeFormat("en-GB", { timeZone: ZONE, day: "numeric", month: "short", year: "numeric" });
const isoDay = new Intl.DateTimeFormat("en-CA", { timeZone: ZONE, year: "numeric", month: "2-digit", day: "2-digit" });

export const dateTime = (iso: string) => exact.format(new Date(iso));
/** The value a date field takes: 2026-12-15. */
export const toDateInput = (iso: string) => (/^\d{4}-\d{2}-\d{2}$/.test(iso) ? iso : isoDay.format(new Date(iso)));

export function ago(iso: string): string {
  const minutes = Math.floor((Date.now() - new Date(iso).getTime()) / 60_000);
  const say = (n: number, unit: string) => `${n} ${unit}${n === 1 ? "" : "s"} ago`;
  if (minutes < 1) return "Just now";
  if (minutes < 60) return say(minutes, "minute");
  if (minutes < 60 * 24) return say(Math.floor(minutes / 60), "hour");
  if (minutes < 60 * 24 * 7) return say(Math.floor(minutes / 60 / 24), "day");
  return dayOnly.format(new Date(iso));
}

export const isWithinDays = (iso: string, days: number) => Date.now() - new Date(iso).getTime() < days * 24 * 60 * 60 * 1000;

export function fileSize(bytes: number): string {
  return bytes < 1_000_000 ? `${Math.max(1, Math.round(bytes / 1000))} KB` : `${(bytes / 1_000_000).toFixed(1)} MB`;
}
