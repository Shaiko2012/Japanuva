"use client";

import { TileLayer } from "react-leaflet";

/**
 * OpenStreetMap's standard tiles: free with attribution, and no key to leak.
 * In Japan labels follow OpenStreetMap, so places show their Japanese names, often with a Latin one.
 * The `.map-tiles` filter in globals.css tones them toward the sand palette and makes a dark variant.
 * OSM's tile policy forbids bulk prefetching, so offline mode only keeps tiles that were viewed.
 */
export const OSM_TILE_URL = "https://tile.openstreetmap.org/{z}/{x}/{y}.png";

export function BaseTiles() {
  return (
    <TileLayer
      url={OSM_TILE_URL}
      className="map-tiles"
      attribution='&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">OpenStreetMap</a> contributors'
      maxZoom={19}
      // CORS requests let the service worker keep viewed tiles for offline use without opaque-response padding.
      crossOrigin=""
    />
  );
}
