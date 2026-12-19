"use client";

import "maplibre-gl/dist/maplibre-gl.css";
import { useEffect, useRef, useState } from "react";
import { TileLayer, useMap } from "react-leaflet";
import { useTheme } from "next-themes";
import { maplibreGL } from "@maplibre/maplibre-gl-leaflet";
import { addProtocol, setWorkerUrl, type StyleSpecification, type ExpressionSpecification } from "maplibre-gl";

// MapLibre draws tiles in a worker. Its own lookup breaks under the bundler, so point it at the file.
setWorkerUrl(new URL("maplibre-gl/dist/maplibre-gl-worker.mjs", import.meta.url).href);

/**
 * Vector map from OpenFreeMap (free, no key, OpenStreetMap data). Vector tiles let us choose
 * the label language: Hebrew where OpenStreetMap has it, then English, then romaji, and only
 * then the Japanese name. Raster OSM tiles are the fallback when WebGL is unavailable.
 * Offline mode keeps only tiles that were viewed (see public/sw.js).
 */
export const OSM_TILE_URL = "https://tile.openstreetmap.org/{z}/{x}/{y}.png";

const STYLE_URL = {
  light: "https://tiles.openfreemap.org/styles/positron",
  dark: "https://tiles.openfreemap.org/styles/dark",
} as const;

const ATTRIBUTION =
  '<a href="https://openfreemap.org" target="_blank" rel="noreferrer">OpenFreeMap</a> ' +
  '<a href="https://www.openmaptiles.org/" target="_blank" rel="noreferrer">&copy; OpenMapTiles</a> ' +
  'Data from <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">OpenStreetMap</a>';

const OSM_ATTRIBUTION =
  '&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">OpenStreetMap</a> contributors';

/** Hebrew → English → romaji → local name. */
const LABEL: ExpressionSpecification = [
  "coalesce",
  ["get", "name:he"],
  ["get", "name:en"],
  ["get", "name_en"],
  ["get", "name:ja-Latn"],
  ["get", "name:latin"],
  ["get", "name"],
];

type Mode = keyof typeof STYLE_URL;

const OFM_HTTPS = "https://tiles.openfreemap.org";
const OFM_LOCAL = "ofm://tiles.openfreemap.org";

/** Point every OpenFreeMap address in a style or TileJSON at the `ofm://` protocol below. */
const viaProtocol = (text: string) => text.split(OFM_HTTPS).join(OFM_LOCAL);

/**
 * MapLibre fetches tiles from its worker, which the service worker does not see. Routing them
 * through this main-thread loader lets the service worker keep viewed tiles for offline use.
 */
addProtocol("ofm", async (params, abort) => {
  const res = await fetch(`https://${params.url.slice("ofm://".length)}`, { signal: abort.signal });
  if (!res.ok) throw new Error(`${res.status} ${params.url}`);
  if (params.type === "json") return { data: JSON.parse(viaProtocol(await res.text())) };
  if (params.type === "string") return { data: await res.text() };
  return { data: await res.arrayBuffer() };
});

/** Label colours: the stock dark style is too faint to read at a glance. */
const TEXT: Record<Mode, { color: string; halo: string }> = {
  light: { color: "#3a3630", halo: "rgba(250, 246, 238, 0.95)" },
  dark: { color: "#d8d1c4", halo: "rgba(14, 13, 12, 0.9)" },
};
const styleCache = new Map<Mode, Promise<StyleSpecification>>();

/** Fetches a style once and points every label at the Hebrew-first name. */
function loadStyle(mode: Mode): Promise<StyleSpecification> {
  let pending = styleCache.get(mode);
  if (!pending) {
    pending = fetch(STYLE_URL[mode])
      .then(async (res) => {
        if (!res.ok) throw new Error(String(res.status));
        return JSON.parse(viaProtocol(await res.text())) as StyleSpecification;
      })
      .then((style) => {
        const ink = TEXT[mode];
        for (const layer of style.layers) {
          if (layer.type === "symbol" && layer.layout?.["text-field"]) {
            layer.layout["text-field"] = LABEL;
            layer.paint = {
              ...layer.paint,
              "text-color": ink.color,
              "text-halo-color": ink.halo,
              "text-halo-width": 1.4,
            };
          }
        }
        return style;
      });
    pending.catch(() => styleCache.delete(mode));
    styleCache.set(mode, pending);
  }
  return pending;
}

function webglAvailable() {
  try {
    const canvas = document.createElement("canvas");
    return Boolean(canvas.getContext("webgl2") ?? canvas.getContext("webgl"));
  } catch {
    return false;
  }
}

export function BaseTiles() {
  const map = useMap();
  const { resolvedTheme } = useTheme();
  const mode: Mode = resolvedTheme === "dark" ? "dark" : "light";
  const layerRef = useRef<ReturnType<typeof maplibreGL> | null>(null);
  // Leaflet maps render only in the browser, so WebGL can be checked up front.
  const [fallback, setFallback] = useState(() => !webglAvailable());

  // Create the vector layer once per map.
  useEffect(() => {
    if (fallback) return;
    let cancelled = false;
    loadStyle(mode)
      .then((style) => {
        if (cancelled) return;
        // The bridge hands `customAttribution` to Leaflet's credit line and hides MapLibre's own.
        const layer = maplibreGL({
          style,
          fadeDuration: 0,
          attributionControl: { customAttribution: ATTRIBUTION, compact: false },
        });
        layer.addTo(map);
        layer.getContainer().classList.add("map-tiles-gl");
        layerRef.current = layer;
      })
      .catch(() => {
        if (!cancelled) setFallback(true);
      });
    return () => {
      cancelled = true;
      layerRef.current?.remove();
      layerRef.current = null;
    };
    // The theme is applied by the effect below, without rebuilding the layer.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [map]);

  // Follow light / dark mode.
  useEffect(() => {
    let cancelled = false;
    loadStyle(mode)
      .then((style) => {
        if (!cancelled) layerRef.current?.getMaplibreMap().setStyle(style);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [mode]);

  if (!fallback) return null;
  return (
    <TileLayer
      url={OSM_TILE_URL}
      className="map-tiles"
      attribution={OSM_ATTRIBUTION}
      maxZoom={19}
      crossOrigin=""
    />
  );
}
