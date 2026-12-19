import { resolveCoords } from "@/data/placeCoords";
import { safeExternalUrl } from "@/lib/mapLinks";
import type { EditorDay } from "@/types/editor";

export interface MapStop {
  id: string;
  kind: "hotel" | "stop";
  /** Position in the day's list (1-based); null for the hotel. */
  order: number | null;
  name: string;
  address?: string;
  lat: number;
  lng: number;
  placeId?: string;
  ticketLink?: string;
  /** Date the stop is visited, for that day's opening hours. */
  date?: string;
}

export const hotelStopId = (dayId: string) => `hotel-${dayId}`;
export const activityStopId = (activityId: string) => `act-${activityId}`;

/**
 * The day's hotel, then its activities in list order. Numbers follow the list, so an activity
 * without a location keeps its number and the next one is not renumbered on the map.
 */
export function dayStops(day: EditorDay): MapStop[] {
  const stops: MapStop[] = [];
  const hotel = day.hotel;
  if (hotel.name.trim()) {
    const p = resolveCoords(hotel.name, day.city, {
      lat: hotel.lat,
      lng: hotel.lng,
      mapsLink: hotel.mapsLink,
      location: hotel.address,
    });
    if (p) {
      stops.push({
        id: hotelStopId(day.id),
        kind: "hotel",
        order: null,
        name: hotel.name,
        address: hotel.address,
        lat: p.lat,
        lng: p.lng,
        placeId: hotel.placeId,
        date: day.date,
      });
    }
  }
  day.activities.forEach((a, i) => {
    const p = resolveCoords(a.location || a.title, day.city, {
      lat: a.lat,
      lng: a.lng,
      mapsLink: a.mapsLink,
      location: a.location,
    });
    if (!p) return;
    stops.push({
      id: activityStopId(a.id),
      kind: "stop",
      order: i + 1,
      name: a.title,
      address: a.location,
      lat: p.lat,
      lng: p.lng,
      placeId: a.placeId,
      ticketLink: safeExternalUrl(a.ticketLink),
      date: day.date,
    });
  });
  return stops;
}
