import { buildMapsOpenUrl } from "@/lib/mapsParse";

export interface MapTarget {
  name?: string;
  address?: string;
  placeId?: string;
  lat?: number;
  lng?: number;
}

function hasPoint(t: MapTarget): t is MapTarget & { lat: number; lng: number } {
  return Number.isFinite(t.lat) && Number.isFinite(t.lng);
}

/** Links that open the same place in Google Maps, Apple Maps and Waze. */
export function navLinks(target: MapTarget) {
  const label = target.name?.trim() || target.address?.trim() || "";
  const google = buildMapsOpenUrl(target);

  const apple = new URL("https://maps.apple.com/");
  if (hasPoint(target)) apple.searchParams.set("ll", `${target.lat},${target.lng}`);
  if (label) apple.searchParams.set("q", label);
  else if (hasPoint(target)) apple.searchParams.set("q", `${target.lat},${target.lng}`);

  const waze = new URL("https://waze.com/ul");
  if (hasPoint(target)) waze.searchParams.set("ll", `${target.lat},${target.lng}`);
  else if (label) waze.searchParams.set("q", label);
  waze.searchParams.set("navigate", "yes");

  return { google, apple: apple.toString(), waze: waze.toString() };
}
