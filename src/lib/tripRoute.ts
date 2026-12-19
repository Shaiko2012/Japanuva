import { CITY_COORDS, resolveCoords } from "@/data/placeCoords";
import { cityLabel, type EditorCity, type EditorDay } from "@/types/editor";

export interface CitySegment {
  key: string;
  label: string;
  city: EditorCity;
  days: number;
}

/** Consecutive days in one city become one segment of the route. */
export function citySegments(days: EditorDay[]): CitySegment[] {
  const out: CitySegment[] = [];
  for (const day of days) {
    const label = cityLabel(day);
    const last = out[out.length - 1];
    if (last && last.label === label) last.days += 1;
    else out.push({ key: day.id, label, city: day.city, days: 1 });
  }
  return out;
}

/** Matcha, mint, ai-indigo, kincha gold, sakura, stone: readable on sand and in dark mode. */
export const SEGMENT_SHADES = ["#3f8f5e", "#adebb3", "#5b7fa6", "#c9a227", "#d9a5b3", "#8c857b"];

/** One colour per city, stable across the hero bar and the trip map. */
export function cityShades(days: EditorDay[]): Map<string, string> {
  const shades = new Map<string, string>();
  for (const seg of citySegments(days)) {
    if (!shades.has(seg.label)) {
      shades.set(seg.label, SEGMENT_SHADES[shades.size % SEGMENT_SHADES.length]);
    }
  }
  return shades;
}

export interface CityStop {
  key: string;
  label: string;
  /** City id from the itinerary (Tokyo, Kyoto, …, or Other). */
  city: string;
  /** English name for map searches; empty for a custom city without one. */
  query: string;
  lat: number;
  lng: number;
  shade: string;
  fromDate: string;
  toDate: string;
  days: number;
  nights: number;
  lodging: string[];
}

/**
 * Each visit to a city, in order, with a point on the map.
 * Known cities use their centre; a custom city uses its first lodging or activity with a location.
 */
export function cityStops(days: EditorDay[]): CityStop[] {
  const shades = cityShades(days);
  const lastDayId = days[days.length - 1]?.id;
  const stops: CityStop[] = [];
  let index = 0;

  for (const seg of citySegments(days)) {
    const segDays = days.slice(index, index + seg.days);
    index += seg.days;

    let point: { lat: number; lng: number } | null =
      seg.city !== "Other" ? CITY_COORDS[seg.city] : null;
    if (!point) {
      for (const d of segDays) {
        point =
          resolveCoords(d.hotel.name, d.city, {
            lat: d.hotel.lat,
            lng: d.hotel.lng,
            mapsLink: d.hotel.mapsLink,
            location: d.hotel.address,
          }) ??
          d.activities
            .map((a) =>
              resolveCoords(a.location || a.title, d.city, {
                lat: a.lat,
                lng: a.lng,
                mapsLink: a.mapsLink,
                location: a.location,
              }),
            )
            .find(Boolean) ??
          null;
        if (point) break;
      }
    }
    if (!point) continue;

    const lodging = [...new Set(segDays.map((d) => d.hotel.name.trim()).filter(Boolean))];
    const includesLastDay = segDays.some((d) => d.id === lastDayId) && days.length > 1;

    stops.push({
      key: seg.key,
      label: seg.label,
      city: seg.city,
      query:
        seg.city === "Other"
          ? `${segDays[0]?.cityCustom?.trim() ?? ""}, Japan`.replace(/^, /, "")
          : `${seg.city}, Japan`,
      lat: point.lat,
      lng: point.lng,
      shade: shades.get(seg.label) ?? SEGMENT_SHADES[0],
      fromDate: segDays[0]?.date ?? "",
      toDate: segDays[segDays.length - 1]?.date ?? "",
      days: seg.days,
      nights: Math.max(0, seg.days - (includesLastDay ? 1 : 0)),
      lodging,
    });
  }
  return stops;
}
