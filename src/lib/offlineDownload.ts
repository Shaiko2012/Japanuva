import { CITY_PHOTOS } from "@/data/cityPhotos";
import { ensurePlaceInfo, usePlaceCache } from "@/store/placeCache";
import type { EditorDay } from "@/types/editor";

export interface DownloadProgress {
  done: number;
  total: number;
}

export interface DownloadResult {
  failed: number;
  /** Places skipped because Google Places is not connected. */
  googleUnavailable: number;
  /** False when no service worker controls the page, so pages and photos were not stored. */
  pagesStored: boolean;
}

/** Pages worth having offline during the trip. The service worker stores what these return. */
const PAGES = ["/", "/itinerary", "/day-route", "/guide", "/transit"];

function todayIso() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

/** Days from today on; before the trip that is all of them, after it, all of them again. */
export function upcomingDays(days: EditorDay[]) {
  const today = todayIso();
  const next = days.filter((d) => d.date >= today);
  return next.length > 0 ? next : days;
}

const imageUrl = (src: string, width: number) => `/_next/image?url=${encodeURIComponent(src)}&w=${width}&q=75`;

async function fetchOk(url: string) {
  const res = await fetch(url, { credentials: "same-origin" });
  if (!res.ok) throw new Error(String(res.status));
  // Read the body so the service worker's cached copy is complete.
  await res.arrayBuffer();
}

/** Fetches a page and the scripts, styles and fonts its HTML names, so it can start offline. */
async function fetchPage(url: string, seen: Set<string>) {
  const res = await fetch(url, { credentials: "same-origin" });
  if (!res.ok) throw new Error(String(res.status));
  const html = await res.text();
  const assets = [...new Set(html.match(/\/_next\/static\/[^"'\\\s)]+/g) ?? [])].filter((a) => !seen.has(a));
  assets.forEach((a) => seen.add(a));
  const results = await Promise.allSettled(assets.map(fetchOk));
  if (results.some((r) => r.status === "rejected")) throw new Error("assets");
}

/**
 * Stores what the next days need without a connection: the app pages, each place's details
 * (Japanese address, hours) and its first photo, and the city photos. Map tiles are not
 * prefetched: OpenStreetMap does not allow bulk downloads, so only areas already viewed work offline.
 */
export async function downloadForOffline(
  days: EditorDay[],
  onProgress: (p: DownloadProgress) => void,
): Promise<DownloadResult> {
  const pagesStored = typeof navigator !== "undefined" && Boolean(navigator.serviceWorker?.controller);
  const placeIds = [
    ...new Set(
      days.flatMap((d) => [d.hotel.placeId, ...d.activities.map((a) => a.placeId)]).filter((id): id is string => Boolean(id)),
    ),
  ];
  const cities = [...new Set(days.map((d) => d.city))].filter((c) => CITY_PHOTOS[c]);

  // Photos are only known after their place loads, so count them as one step per place.
  const total = (pagesStored ? PAGES.length + cities.length : 0) + placeIds.length * (pagesStored ? 2 : 1);
  let done = 0;
  let failed = 0;
  let googleUnavailable = 0;
  const step = () => onProgress({ done: ++done, total });
  onProgress({ done, total });

  if (pagesStored) {
    const seen = new Set<string>();
    for (const page of PAGES) {
      try {
        await fetchPage(page, seen);
      } catch {
        failed++;
      }
      step();
    }
    for (const city of cities) {
      try {
        await fetchOk(imageUrl(CITY_PHOTOS[city].src, 640));
      } catch {
        failed++;
      }
      step();
    }
  }

  for (const id of placeIds) {
    const result = await ensurePlaceInfo(id, true);
    if (result === "unavailable") googleUnavailable++;
    else if (result !== "ok") failed++;
    step();
    if (!pagesStored) continue;
    const photo = usePlaceCache.getState().places[id]?.photos?.[0];
    if (photo && result === "ok") {
      try {
        await fetchOk(imageUrl(`/api/place-photo/${photo.name}`, 384));
      } catch {
        failed++;
      }
    }
    step();
  }

  return { failed, googleUnavailable, pagesStored };
}
