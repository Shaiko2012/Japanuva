import { getGoogleMapsServerKey } from "@/lib/googleMapsKey";

/** Server-only helpers for Places API (New). The key never leaves the server. */
export const PLACES_BASE = "https://places.googleapis.com/v1";

export function placesKey() {
  return getGoogleMapsServerKey();
}

export function placesHeaders(key: string, fieldMask: string): HeadersInit {
  return {
    "Content-Type": "application/json",
    "X-Goog-Api-Key": key,
    "X-Goog-FieldMask": fieldMask,
  };
}

/** Place ids from Google look like "ChIJ…"; keep the path segment safe. */
export function isSafePlaceId(id: string) {
  return /^[A-Za-z0-9_-]{10,300}$/.test(id);
}
