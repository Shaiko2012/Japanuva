import type { OpeningPeriod, PlaceInfo } from "@/types/placeInfo";

export type DayHours =
  | { status: "unknown" }
  | { status: "closed" }
  | { status: "always" }
  | { status: "open"; ranges: string[] };

function pad(n: number) {
  return String(n).padStart(2, "0");
}

function hm(t: { hour: number; minute: number }) {
  return `${pad(t.hour)}:${pad(t.minute)}`;
}

/** Weekday of an ISO date (0 = Sunday), as Google numbers opening periods. */
export function weekdayOf(date: string) {
  const d = new Date(`${date}T12:00:00`);
  return Number.isNaN(d.getTime()) ? null : d.getDay();
}

/**
 * Regular hours for a date, from Google's opening periods. Holidays and one-off changes are not
 * included in regular hours, so the UI labels this as "regular hours".
 */
export function hoursOnDate(periods: OpeningPeriod[] | undefined, date: string): DayHours {
  const day = weekdayOf(date);
  if (!periods || periods.length === 0 || day == null) return { status: "unknown" };
  // Google marks "open 24/7" as one period that opens Sunday 00:00 and never closes.
  if (periods.length === 1 && !periods[0].close && periods[0].open.day === 0 && periods[0].open.hour === 0) {
    return { status: "always" };
  }
  const today = periods.filter((p) => p.open.day === day);
  if (today.length === 0) return { status: "closed" };
  const ranges = today
    .sort((a, b) => a.open.hour * 60 + a.open.minute - (b.open.hour * 60 + b.open.minute))
    .map((p) => (p.close ? `${hm(p.open)}–${hm(p.close)}` : `מ־${hm(p.open)}`));
  return { status: "open", ranges };
}

export function isClosedOn(info: PlaceInfo | undefined, date: string) {
  return hoursOnDate(info?.periods, date).status === "closed";
}

export function permanentlyClosed(info: PlaceInfo | undefined) {
  return info?.businessStatus === "CLOSED_PERMANENTLY";
}
