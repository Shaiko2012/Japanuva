"use client";

import { useEffect, useState } from "react";
import { useOnline } from "./useOnline";

export interface LegTime {
  fromId: string;
  toId: string;
  minutes: number;
  /** "google" from the Routes API, "estimate" from straight-line distance. */
  source: "google" | "estimate";
}

interface Point {
  id: string;
  lat: number;
  lng: number;
}

const cache = new Map<string, LegTime>();
const inflight = new Map<string, Promise<void>>();
const keyOf = (a: Point, b: Point) =>
  `${a.lat.toFixed(5)},${a.lng.toFixed(5)}>${b.lat.toFixed(5)},${b.lng.toFixed(5)}`;

/**
 * Travel time between consecutive points. Each pair is requested once per session and reused, so
 * re-renders and re-ordering back and forth do not call the routing API again.
 */
export function useLegTimes(points: Point[]): { legs: LegTime[]; offline: boolean } {
  const [, bump] = useState(0);
  const online = useOnline();
  const pairs = points.slice(1).map((to, i) => ({ from: points[i], to }));
  const signature = pairs.map((p) => keyOf(p.from, p.to)).join("|");

  useEffect(() => {
    const missing = pairs.filter((p) => !cache.has(keyOf(p.from, p.to)));
    if (missing.length === 0) return;
    if (!online) return;
    let cancelled = false;
    const fetchPair = async ({ from, to }: { from: Point; to: Point }) => {
        const params = new URLSearchParams({
          fromLat: String(from.lat),
          fromLng: String(from.lng),
          toLat: String(to.lat),
          toLng: String(to.lng),
        });
        try {
          const res = await fetch(`/api/transit-route?${params}`);
          if (!res.ok) return;
          const data = (await res.json()) as { durationMinutes: number; source: "google" | "estimate" };
          cache.set(keyOf(from, to), {
            fromId: from.id,
            toId: to.id,
            minutes: data.durationMinutes,
            source: data.source,
          });
        } catch {
          // Leave the pair uncached; it is retried when the stops or the connection change.
        }
    };
    void Promise.all(
      missing.map((pair) => {
        const k = keyOf(pair.from, pair.to);
        let p = inflight.get(k);
        if (!p) {
          p = fetchPair(pair).finally(() => inflight.delete(k));
          inflight.set(k, p);
        }
        return p;
      }),
    ).then(() => {
      if (!cancelled) bump((n) => n + 1);
    });
    return () => {
      cancelled = true;
    };
    // `signature` covers the pairs; the array itself is rebuilt every render.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [signature, online]);

  const legs = pairs.flatMap(({ from, to }) => {
    const hit = cache.get(keyOf(from, to));
    return hit ? [{ ...hit, fromId: from.id, toId: to.id }] : [];
  });
  return { legs, offline: !online && legs.length < pairs.length };
}

export function legLabel(leg: LegTime) {
  return leg.source === "estimate" ? `כ־${leg.minutes} דק׳ (הערכה)` : `${leg.minutes} דק׳`;
}
