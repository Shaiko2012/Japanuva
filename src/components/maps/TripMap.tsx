"use client";

import { useEffect, useMemo } from "react";
import { MapContainer, Marker, Polyline, useMap } from "react-leaflet";
import L from "leaflet";
import type { CityStop } from "@/lib/tripRoute";
import type { TripPin } from "@/lib/tripPins";
import { BaseTiles } from "./BaseTiles";
import "leaflet/dist/leaflet.css";

function cityIcon(stop: CityStop, order: number, selected: boolean) {
  const size = selected ? 34 : 28;
  return L.divIcon({
    className: "trip-city-pin",
    html: `<span style="
      display:flex;align-items:center;justify-content:center;
      width:${size}px;height:${size}px;border-radius:999px;
      background:${stop.shade};color:#10261a;
      font:700 ${selected ? 15 : 13}px/1 var(--font-brand), system-ui, sans-serif;
      border:3px solid #ffffff;
      box-shadow:0 2px 8px rgba(20,18,16,.35)${selected ? ",0 0 0 4px rgba(35,112,74,.35)" : ""};
    ">${order}</span>`,
    iconSize: [size, size],
    iconAnchor: [size / 2, size / 2],
  });
}

function pinIcon(kind: TripPin["kind"]) {
  const hotel = kind === "hotel";
  const size = hotel ? 14 : 12;
  return L.divIcon({
    className: "trip-place-pin",
    html: `<span style="display:block;width:${size}px;height:${size}px;
      border-radius:${hotel ? "3px" : "999px"};
      background:${hotel ? "#23704a" : "#c2563f"};
      border:2px solid #ffffff;box-shadow:0 1px 4px rgba(20,18,16,.4);"></span>`,
    iconSize: [size, size],
    iconAnchor: [size / 2, size / 2],
  });
}

/** Fit everything on first paint and whenever the visible layers change. */
function FitAll({ points }: { points: [number, number][] }) {
  const map = useMap();
  const key = points.map((p) => p.join(",")).join("|");
  useEffect(() => {
    if (points.length === 0) return;
    if (points.length === 1) {
      map.setView(points[0], 11, { animate: false });
      return;
    }
    map.fitBounds(L.latLngBounds(points).pad(0.15), { animate: false });
    // `key` captures the point list; `points` itself is a new array every render.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [map, key]);
  return null;
}

/** Bring a city chosen from the list into view without changing the zoom the user picked. */
function PanToSelected({ stop }: { stop: CityStop | null }) {
  const map = useMap();
  useEffect(() => {
    if (!stop) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    map.panTo([stop.lat, stop.lng], { animate: !reduce });
  }, [map, stop]);
  return null;
}

export function TripMap({
  stops,
  pins,
  selectedKey,
  onSelect,
}: {
  stops: CityStop[];
  pins: TripPin[];
  selectedKey: string | null;
  onSelect: (key: string) => void;
}) {
  const points = useMemo<[number, number][]>(
    () => [
      ...stops.map((s) => [s.lat, s.lng] as [number, number]),
      ...pins.map((p) => [p.lat, p.lng] as [number, number]),
    ],
    [stops, pins],
  );
  const selected = stops.find((s) => s.key === selectedKey) ?? null;

  return (
    <MapContainer
      center={points[0] ?? [35.68, 139.76]}
      zoom={6}
      className="h-full w-full"
      scrollWheelZoom={false}
      attributionControl
      style={{ background: "var(--surface-tint)" }}
    >
      <BaseTiles />
      <FitAll points={points} />
      <PanToSelected stop={selected} />

      {stops.slice(1).map((stop, i) => (
        <Polyline
          key={`leg-${stop.key}`}
          positions={[
            [stops[i].lat, stops[i].lng],
            [stop.lat, stop.lng],
          ]}
          pathOptions={{ color: stops[i].shade, weight: 4, opacity: 0.9, dashArray: "1 7", lineCap: "round" }}
        />
      ))}

      {pins.map((pin) => (
        <Marker
          key={pin.id}
          position={[pin.lat, pin.lng]}
          icon={pinIcon(pin.kind)}
          title={`${pin.kind === "hotel" ? "לינה" : "פעילות"}: ${pin.title}`}
          keyboard={false}
        />
      ))}

      {stops.map((stop, i) => (
        <Marker
          key={stop.key}
          position={[stop.lat, stop.lng]}
          icon={cityIcon(stop, i + 1, stop.key === selectedKey)}
          title={`${i + 1}. ${stop.label}`}
          zIndexOffset={stop.key === selectedKey ? 1000 : 500}
          eventHandlers={{ click: () => onSelect(stop.key) }}
        />
      ))}
    </MapContainer>
  );
}
