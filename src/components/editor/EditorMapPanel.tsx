"use client";

import { MapUnavailable } from "@/components/maps/MapUnavailable";
import dynamic from "next/dynamic";
import { useMemo } from "react";
import { dayStops } from "@/lib/dayStops";
import { isBundledDemoItinerary } from "@/lib/demoDetect";
import { useLegTimes } from "@/hooks/useLegTimes";
import { selectSelectedDay, useItineraryEditor } from "@/store/itineraryEditor";
import { useMapHover } from "@/store/mapHover";
import { ErrorBoundary } from "@/components/ui/ErrorBoundary";
import { cn } from "@/lib/utils";

const DayMap = dynamic(
  () => import("@/components/maps/DayMap").then((m) => m.DayMap),
  {
    ssr: false,
    loading: () => (
      <div className="flex h-full items-center justify-center bg-surface-tint text-sm text-muted" aria-busy="true">
        טוען מפה…
      </div>
    ),
  },
);

/** Map of the selected day: lodging, then activities numbered in list order. */
export function EditorMapPanel({ className }: { className?: string }) {
  const day = useItineraryEditor(selectSelectedDay);
  const allDays = useItineraryEditor((s) => s.days);
  const hoveredId = useMapHover((s) => s.hoveredId);
  const setHovered = useMapHover((s) => s.setHovered);

  const stops = useMemo(
    () => (day && !isBundledDemoItinerary(allDays) ? dayStops(day) : []),
    [day, allDays],
  );
  const { legs, offline } = useLegTimes(stops);
  const missing = day ? day.activities.length - stops.filter((s) => s.kind === "stop").length : 0;

  return (
    <div className={cn("editor-map-shell relative isolate overflow-hidden", className)}>
      <ErrorBoundary
        fallback={
          <div className="flex h-full items-center justify-center bg-surface-tint p-6 text-center text-sm">
            <MapUnavailable rest="הרשימה בצד מציגה את כל המקומות של היום." />
          </div>
        }
      >
        <DayMap stops={stops} legs={legs} hoveredId={hoveredId} onHover={setHovered} />
      </ErrorBoundary>
      <div className="pointer-events-none absolute bottom-3 start-3 z-[3] flex max-w-[calc(100%-1.5rem)] flex-wrap gap-x-4 gap-y-1 rounded-2xl border border-border bg-surface/95 px-3.5 py-1.5 text-[0.78rem] text-ink-soft shadow-sm">
        <span className="flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-[3px] bg-[#23704a]" aria-hidden />
          לינה
        </span>
        <span className="flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-full bg-[#c2563f]" aria-hidden />
          פעילויות לפי הסדר
        </span>
        {legs.some((l) => l.source === "estimate") && <span>≈ זמן נסיעה משוער לפי מרחק (הערכה)</span>}
        {stops.length === 0 && <span>אין ליום הזה מקומות עם מיקום</span>}
        {missing > 0 && stops.length > 0 && (
          <span>{missing === 1 ? "פעילות אחת בלי מיקום" : `${missing} פעילויות בלי מיקום`}</span>
        )}
        {offline && <span>אין חיבור: זמני הנסיעה לא עודכנו</span>}
      </div>
    </div>
  );
}
