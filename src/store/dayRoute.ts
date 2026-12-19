"use client";

import { create } from "zustand";
import { persist } from "zustand/middleware";
import { createEmptyDayRouteStops, isDemoDayRouteStops, type RouteStop } from "@/data/dayRoute";

type Updater = RouteStop[] | ((prev: RouteStop[]) => RouteStop[]);

/** The day planner's own stops, kept on this device. The order here is the order on the map. */
export const useDayRoute = create<{
  stops: RouteStop[];
  setStops: (next: Updater) => void;
}>()(
  persist(
    (set) => ({
      stops: createEmptyDayRouteStops(),
      setStops: (next) =>
        set((s) => ({ stops: typeof next === "function" ? next(s.stops) : next })),
    }),
    {
      name: "japanuva-day-route",
      version: 1,
      partialize: (s) => ({ stops: s.stops }),
      merge: (persisted, current) => {
        const saved = (persisted as { stops?: RouteStop[] } | undefined)?.stops;
        // Never restore the demo day or a broken list as the family's own plan.
        if (!Array.isArray(saved) || saved.length < 2 || isDemoDayRouteStops(saved)) return current;
        return { ...current, stops: saved };
      },
    },
  ),
);
