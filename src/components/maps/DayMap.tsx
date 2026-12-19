"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { CircleMarker, MapContainer, Marker, Polyline, Popup, useMap } from "react-leaflet";
import L from "leaflet";
import { LocateFixed } from "lucide-react";
import type { MapStop } from "@/lib/dayStops";
import type { LegTime } from "@/hooks/useLegTimes";
import { BaseTiles } from "./BaseTiles";
import { PlaceDetails } from "./PlaceDetails";
import "leaflet/dist/leaflet.css";

const HOTEL_SVG =
  '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2 20v-8a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v8"/><path d="M4 10V6a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v4"/><path d="M12 4v6"/><path d="M2 18h20"/></svg>';

function stopIcon(stop: MapStop, active: boolean) {
  const size = active ? 34 : 28;
  const ring = active ? ",0 0 0 5px rgba(173,235,179,.75)" : "";
  const hotel = stop.kind === "hotel";
  return L.divIcon({
    className: "day-stop-pin",
    html: `<span style="
      display:flex;align-items:center;justify-content:center;
      width:${size}px;height:${size}px;
      border-radius:${hotel ? "8px" : "999px"};
      background:${hotel ? "#23704a" : "#c2563f"};color:#fff;
      font:700 ${active ? 15 : 13}px/1 var(--font-brand), system-ui, sans-serif;
      border:3px solid #fff;box-shadow:0 2px 8px rgba(20,18,16,.38)${ring};
      transition:width .15s,height .15s;
    ">${hotel ? HOTEL_SVG : (stop.order ?? "")}</span>`,
    iconSize: [size, size],
    iconAnchor: [size / 2, size / 2],
    popupAnchor: [0, -size / 2],
  });
}

function legIcon(text: string) {
  return L.divIcon({
    className: "day-leg-label",
    html: `<span>${text}</span>`,
    iconSize: [0, 0],
  });
}

function fit(map: L.Map, stops: MapStop[]) {
  if (stops.length === 0) return;
  if (stops.length === 1) map.setView([stops[0].lat, stops[0].lng], 14, { animate: false });
  else map.fitBounds(L.latLngBounds(stops.map((s) => [s.lat, s.lng])).pad(0.2), { animate: false });
}

/**
 * Frames the stops whenever they change. Also watches the map's size: on phones the map sits in a
 * hidden tab, so when it first becomes visible Leaflet must re-measure and frame the stops again.
 */
function FitStops({ stops }: { stops: MapStop[] }) {
  const map = useMap();
  const stopsRef = useRef(stops);
  const key = stops.map((s) => `${s.id}:${s.lat},${s.lng}`).join("|");

  useEffect(() => {
    stopsRef.current = stops;
    fit(map, stops);
    // `key` captures the stops; the array is rebuilt every render.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [map, key]);

  useEffect(() => {
    const el = map.getContainer();
    let wasHidden = el.clientWidth === 0 || el.clientHeight === 0;
    const observer = new ResizeObserver(() => {
      const hidden = el.clientWidth === 0 || el.clientHeight === 0;
      if (hidden) {
        wasHidden = true;
        return;
      }
      map.invalidateSize({ animate: false });
      if (wasHidden) fit(map, stopsRef.current);
      wasHidden = false;
    });
    observer.observe(el);
    return () => observer.disconnect();
  }, [map]);
  return null;
}

/** Leaflet labels the popup close button in English; give it a Hebrew name and move focus into the popup. */
function PopupA11y() {
  const map = useMap();
  useEffect(() => {
    const onOpen = (e: L.PopupEvent) => {
      const el = e.popup.getElement();
      const close = el?.querySelector<HTMLAnchorElement>(".leaflet-popup-close-button");
      if (close) {
        close.setAttribute("aria-label", "סגירת החלון");
        close.setAttribute("title", "סגירה");
      }
    };
    map.on("popupopen", onOpen);
    return () => {
      map.off("popupopen", onOpen);
    };
  }, [map]);
  return null;
}

type LocateState =
  | { kind: "idle" }
  | { kind: "busy" }
  | { kind: "found"; lat: number; lng: number; accuracy: number }
  | { kind: "error"; message: string };

function LocateMe() {
  const map = useMap();
  const ref = useRef<HTMLDivElement>(null);
  const [state, setState] = useState<LocateState>({ kind: "idle" });

  useEffect(() => {
    if (ref.current) {
      L.DomEvent.disableClickPropagation(ref.current);
      L.DomEvent.disableScrollPropagation(ref.current);
    }
  }, []);

  function locate() {
    if (!("geolocation" in navigator)) {
      setState({ kind: "error", message: "הדפדפן הזה לא תומך באיתור מיקום." });
      return;
    }
    setState({ kind: "busy" });
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const { latitude: lat, longitude: lng, accuracy } = pos.coords;
        setState({ kind: "found", lat, lng, accuracy });
        const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
        map.setView([lat, lng], Math.max(map.getZoom(), 15), { animate: !reduce });
      },
      (err) => {
        setState({
          kind: "error",
          message:
            err.code === err.PERMISSION_DENIED
              ? "אין הרשאה למיקום. אפשר לאשר גישה למיקום בהגדרות הדפדפן ולנסות שוב."
              : "לא הצלחנו לאתר את המיקום כרגע. נסו שוב בעוד רגע.",
        });
      },
      { enableHighAccuracy: true, timeout: 12000, maximumAge: 30000 },
    );
  }

  return (
    <>
      <div ref={ref} className="leaflet-top leaflet-right">
        <div className="leaflet-control flex flex-col items-end gap-2">
          <button
            type="button"
            onClick={locate}
            disabled={state.kind === "busy"}
            className="btn btn-secondary btn-sm bg-surface shadow-sm"
          >
            <LocateFixed aria-hidden />
            {state.kind === "busy" ? "מאתר…" : "מרכז אותי"}
          </button>
          <p role="status" aria-live="polite" className={state.kind === "error" ? "max-w-[14rem] rounded-lg bg-surface px-3 py-2 text-xs leading-5 shadow-sm" : "sr-only"}>
            {state.kind === "error" ? state.message : state.kind === "found" ? "המיקום שלכם מסומן במפה" : ""}
          </p>
        </div>
      </div>
      {state.kind === "found" && (
        <>
          <CircleMarker
            center={[state.lat, state.lng]}
            radius={Math.min(60, Math.max(8, state.accuracy / 8))}
            pathOptions={{ color: "#5b7fa6", weight: 1, fillOpacity: 0.12 }}
            interactive={false}
          />
          <CircleMarker
            center={[state.lat, state.lng]}
            radius={7}
            pathOptions={{ color: "#fff", weight: 3, fillColor: "#3b6fd4", fillOpacity: 1 }}
            interactive={false}
          />
        </>
      )}
    </>
  );
}

export function DayMap({
  stops,
  legs,
  hoveredId,
  onHover,
}: {
  stops: MapStop[];
  legs: LegTime[];
  hoveredId: string | null;
  onHover: (id: string | null) => void;
}) {
  const line = useMemo(() => stops.map((s) => [s.lat, s.lng] as [number, number]), [stops]);
  const byId = useMemo(() => new Map(stops.map((s) => [s.id, s])), [stops]);

  return (
    <MapContainer
      center={line[0] ?? [35.68, 139.76]}
      zoom={13}
      className="h-full w-full"
      attributionControl
      style={{ background: "var(--surface-tint)" }}
    >
      <BaseTiles />
      <FitStops stops={stops} />
      <LocateMe />
      <PopupA11y />
      {line.length > 1 && (
        <>
          <Polyline
            positions={line}
            pathOptions={{ className: "day-route-casing", weight: 8, lineCap: "round", lineJoin: "round" }}
            interactive={false}
          />
          <Polyline
            positions={line}
            pathOptions={{ className: "day-route-line", weight: 4, lineCap: "round", lineJoin: "round" }}
            interactive={false}
          />
        </>
      )}
      {legs.map((leg) => {
        const a = byId.get(leg.fromId);
        const b = byId.get(leg.toId);
        if (!a || !b) return null;
        return (
          <Marker
            key={`${leg.fromId}>${leg.toId}`}
            position={[(a.lat + b.lat) / 2, (a.lng + b.lng) / 2]}
            icon={legIcon(leg.source === "estimate" ? `≈${leg.minutes} דק׳` : `${leg.minutes} דק׳`)}
            interactive={false}
            keyboard={false}
          />
        );
      })}
      {stops.map((stop) => {
        const active = stop.id === hoveredId;
        return (
          <Marker
            key={stop.id}
            position={[stop.lat, stop.lng]}
            icon={stopIcon(stop, active)}
            title={stop.kind === "hotel" ? `לינה: ${stop.name}` : `${stop.order}. ${stop.name}`}
            zIndexOffset={active ? 1000 : stop.kind === "hotel" ? 200 : 400}
            eventHandlers={{
              mouseover: () => onHover(stop.id),
              mouseout: () => onHover(null),
              // Leaflet has no focus events on markers; listen on the marker's element.
              add: (e) => {
                const el = (e.target as L.Marker).getElement();
                el?.addEventListener("focus", () => onHover(stop.id));
                el?.addEventListener("blur", () => onHover(null));
              },
            }}
          >
            <Popup>
              <PlaceDetails stop={stop} />
            </Popup>
          </Marker>
        );
      })}
    </MapContainer>
  );
}
