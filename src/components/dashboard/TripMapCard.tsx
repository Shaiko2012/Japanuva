"use client";

import { MapUnavailable } from "@/components/maps/MapUnavailable";
import dynamic from "next/dynamic";
import { useMemo, useState } from "react";
import { BedDouble, CalendarDays, MapPin } from "lucide-react";
import type { EditorDay } from "@/types/editor";
import { cityStops, type CityStop } from "@/lib/tripRoute";
import { collectTripPins } from "@/lib/tripPins";
import { formatDayHe } from "@/lib/tripSummary";
import { SectionHead } from "@/components/ui/PageHeader";
import { ErrorBoundary } from "@/components/ui/ErrorBoundary";
import { OpenInMaps } from "@/components/maps/OpenInMaps";
import { CommonsImage, PhotoPlaceholder } from "@/components/ui/Photo";
import { CITY_PHOTOS } from "@/data/cityPhotos";
import { cn } from "@/lib/utils";

function MapSkeleton() {
  return (
    <div className="flex h-full items-center justify-center bg-surface-tint text-sm text-muted" aria-busy="true">
      טוען מפה…
    </div>
  );
}

const TripMap = dynamic(
  () => import("@/components/maps/TripMap").then((m) => m.TripMap),
  { ssr: false, loading: () => <MapSkeleton /> },
);

function rangeHe(stop: CityStop) {
  const from = formatDayHe(stop.fromDate, { day: "numeric", month: "short" });
  if (stop.fromDate === stop.toDate) return from;
  const to = formatDayHe(stop.toDate, { day: "numeric", month: "short" });
  return `${from} – ${to}`;
}

function lengthHe(stop: CityStop) {
  const days = stop.days === 1 ? "יום אחד" : `${stop.days} ימים`;
  if (stop.nights === 0) return days;
  return `${days} · ${stop.nights === 1 ? "לילה אחד" : `${stop.nights} לילות`}`;
}

export function TripMapCard({ days }: { days: EditorDay[] }) {
  const stops = useMemo(() => cityStops(days), [days]);
  const allPins = useMemo(() => collectTripPins(days), [days]);
  const [showHotels, setShowHotels] = useState(true);
  const [showActivities, setShowActivities] = useState(false);
  const [selectedKey, setSelectedKey] = useState<string | null>(null);
  const [mapFailed, setMapFailed] = useState(false);

  const pins = allPins.filter((p) =>
    p.kind === "hotel" ? showHotels : showActivities,
  );
  const selected = stops.find((s) => s.key === selectedKey) ?? null;
  const selectedIndex = selected ? stops.indexOf(selected) : -1;

  if (stops.length === 0) return null;

  return (
    <section aria-labelledby="trip-map-title" className="card">
      <SectionHead
        id="trip-map-title"
        title="מפת הטיול"
        meta={stops.length === 1 ? "עיר אחת" : `${stops.length} עצירות`}
      />

      <fieldset className="mb-3 flex flex-wrap items-center gap-x-5 gap-y-2 text-sm">
        <legend className="sr-only">מה להציג על המפה</legend>
        <label className="flex cursor-pointer items-center gap-2">
          <input
            type="checkbox"
            className="check"
            checked={showHotels}
            onChange={(e) => setShowHotels(e.target.checked)}
          />
          <span className="h-2.5 w-2.5 rounded-[3px] bg-[#23704a]" aria-hidden />
          מקומות לינה
        </label>
        <label className="flex cursor-pointer items-center gap-2">
          <input
            type="checkbox"
            className="check"
            checked={showActivities}
            onChange={(e) => setShowActivities(e.target.checked)}
          />
          <span className="h-2.5 w-2.5 rounded-full bg-[#c2563f]" aria-hidden />
          פעילויות
        </label>
      </fieldset>

      {!mapFailed && (
        <div
          className="relative isolate h-[min(52vh,21rem)] overflow-hidden sm:h-[min(60vh,26rem)] rounded-xl border border-border"
          role="region"
          aria-label="מפה של הערים במסלול"
        >
          <ErrorBoundary
            fallback={<MapFailed onShow={() => setMapFailed(true)} />}
          >
            <TripMap
              stops={stops}
              pins={pins}
              selectedKey={selectedKey}
              onSelect={setSelectedKey}
            />
          </ErrorBoundary>
        </div>
      )}
      {mapFailed && (
        <p className="note text-sm" role="status">
          <MapUnavailable rest="הנה הערים לפי הסדר." />
        </p>
      )}

      {/* Doubles as the keyboard and screen-reader way into the map, and as the fallback. */}
      <ol className="mt-4 flex flex-wrap gap-2" aria-label="הערים לפי סדר הביקור">
        {stops.map((stop, i) => (
          <li key={stop.key}>
            <button
              type="button"
              aria-pressed={stop.key === selectedKey}
              onClick={() => setSelectedKey(stop.key === selectedKey ? null : stop.key)}
              className={cn(
                "chip min-h-9 cursor-pointer gap-2 px-3 transition-colors hover:bg-surface-tint",
                stop.key === selectedKey && "bg-mint-wash ring-2 ring-mint-deep/40",
              )}
            >
              <span
                className="flex h-5 w-5 items-center justify-center rounded-full t-num text-[0.7rem] font-bold text-[#10261a]"
                style={{ background: stop.shade }}
                aria-hidden
              >
                {i + 1}
              </span>
              {stop.label}
              <span className="text-xs text-muted">{rangeHe(stop)}</span>
            </button>
          </li>
        ))}
      </ol>

      {selected && (
        <div
          className="card-tint mt-4 grid gap-4 rounded-xl border border-border p-4 sm:grid-cols-[minmax(0,15rem)_minmax(0,1fr)]"
          aria-live="polite"
        >
          <div className="min-w-0">
          <div className="flex items-baseline justify-between gap-3">
            <h3 className="t-h3">
              <span className="sr-only">עצירה {selectedIndex + 1}: </span>
              {selected.label}
            </h3>
            <button
              type="button"
              className="btn btn-tertiary btn-sm"
              onClick={() => setSelectedKey(null)}
            >
              סגירה
            </button>
          </div>
          <dl className="mt-2 space-y-1.5 text-sm">
            <div className="flex items-center gap-2">
              <dt>
                <CalendarDays className="h-4 w-4 text-muted" aria-hidden />
                <span className="sr-only">תאריכים</span>
              </dt>
              <dd>
                <bdi>{rangeHe(selected)}</bdi> · {lengthHe(selected)}
              </dd>
            </div>
            <div className="flex items-start gap-2">
              <dt>
                <BedDouble className="mt-0.5 h-4 w-4 text-muted" aria-hidden />
                <span className="sr-only">לינה</span>
              </dt>
              <dd>
                {selected.lodging.length > 0 ? (
                  selected.lodging.map((name) => (
                    <bdi key={name} className="block" dir="auto">
                      {name}
                    </bdi>
                  ))
                ) : (
                  <span className="text-muted">עדיין לא נבחרה לינה</span>
                )}
              </dd>
            </div>
          </dl>
          <OpenInMaps
            className="mt-3"
            label={selected.label}
            target={{ name: selected.query, lat: selected.lat, lng: selected.lng }}
          />
          </div>
          {CITY_PHOTOS[selected.city] ? (
            <CommonsImage
              key={selected.city}
              photo={CITY_PHOTOS[selected.city]}
              sizes="(min-width: 640px) 240px, 92vw"
              className="order-first"
            />
          ) : (
            <PhotoPlaceholder className="order-first aspect-[16/9] rounded-2xl" />
          )}
        </div>
      )}
      {!selected && (
        <p className="t-meta mt-3 flex items-center gap-1.5">
          <MapPin className="h-3.5 w-3.5" aria-hidden />
          בוחרים עיר מהרשימה או מהמפה כדי לראות תאריכים, לינה וקישורי ניווט.
        </p>
      )}
    </section>
  );
}

function MapFailed({ onShow }: { onShow: () => void }) {
  return (
    <div className="flex h-full flex-col items-center justify-center gap-2 bg-surface-tint p-4 text-center text-sm">
      <p>
        <MapUnavailable />
      </p>
      <button type="button" className="btn btn-secondary btn-sm" onClick={onShow}>
        להציג רשימה בלבד
      </button>
    </div>
  );
}
