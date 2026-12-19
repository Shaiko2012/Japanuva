"use client";

import { useEffect } from "react";
import { create } from "zustand";
import { persist } from "zustand/middleware";
import type { PlaceInfo } from "@/types/placeInfo";

/** Google lets apps keep most place content for up to 30 days; refetch after that. */
export const PLACE_TTL_MS = 30 * 24 * 60 * 60 * 1000;

interface PlaceCacheState {
  places: Record<string, PlaceInfo>;
  put: (info: PlaceInfo) => void;
}

/** Place details already fetched, kept on this device so they work offline during the trip. */
export const usePlaceCache = create<PlaceCacheState>()(
  persist(
    (set) => ({
      places: {},
      put: (info) => set((s) => ({ places: { ...s.places, [info.placeId]: info } })),
    }),
    {
      name: "japanuva-place-cache",
      version: 1,
      partialize: (s) => ({ places: s.places }),
      merge: (persisted, current) => {
        const saved = (persisted as Partial<PlaceCacheState> | undefined)?.places ?? {};
        // Drop anything past Google's caching window.
        const now = Date.now();
        const fresh = Object.fromEntries(
          Object.entries(saved).filter(([, p]) => now - (p.fetchedAt ?? 0) < PLACE_TTL_MS),
        );
        return { ...current, places: fresh };
      },
    },
  ),
);

export type PlaceFetchResult = "ok" | "unavailable" | "offline" | "error";

const inflight = new Map<string, Promise<PlaceFetchResult>>();
/** Set once per session when the server has no Google key, so we stop asking. */
let googleUnavailable = false;

export function isGoogleUnavailable() {
  return googleUnavailable;
}

/** Fetch one place unless it is cached and fresh. Safe to call often: requests are deduplicated. */
export function ensurePlaceInfo(placeId: string, force = false): Promise<PlaceFetchResult> {
  const cached = usePlaceCache.getState().places[placeId];
  if (!force && cached && Date.now() - cached.fetchedAt < PLACE_TTL_MS) {
    return Promise.resolve("ok");
  }
  if (googleUnavailable) return Promise.resolve("unavailable");
  if (typeof navigator !== "undefined" && !navigator.onLine) return Promise.resolve("offline");

  const existing = inflight.get(placeId);
  if (existing) return existing;

  const request = (async (): Promise<PlaceFetchResult> => {
    try {
      const res = await fetch(`/api/place-info?placeId=${encodeURIComponent(placeId)}`);
      if (res.status === 503) {
        googleUnavailable = true;
        return "unavailable";
      }
      if (!res.ok) return "error";
      usePlaceCache.getState().put((await res.json()) as PlaceInfo);
      return "ok";
    } catch {
      return typeof navigator !== "undefined" && !navigator.onLine ? "offline" : "error";
    } finally {
      inflight.delete(placeId);
    }
  })();
  inflight.set(placeId, request);
  return request;
}

/** Cached details for a place, fetched in the background the first time it is shown. */
export function usePlaceInfo(placeId?: string): PlaceInfo | undefined {
  const info = usePlaceCache((s) => (placeId ? s.places[placeId] : undefined));
  useEffect(() => {
    if (placeId) void ensurePlaceInfo(placeId);
  }, [placeId]);
  return info;
}
