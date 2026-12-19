import { NextResponse } from "next/server";
import { getGoogleMapsServerKey } from "@/lib/googleMapsKey";
import {
  estimateDurationMinutes,
  estimateJapanFareJpy,
  haversineKm,
  modeLabelHe,
  modeToGoogleTransitMode,
  modeToGoogleTravelMode,
  pickAutoMode,
} from "@/lib/transitMath";
import type { TransitMode } from "@/data/dayRoute";

/** Routes API (computeRoutes) response, only the fields we ask for. */
interface RoutesStep {
  travelMode?: string;
  transitDetails?: {
    stopDetails?: {
      departureStop?: { name?: string };
      arrivalStop?: { name?: string };
    };
    headsign?: string;
    transitLine?: {
      name?: string;
      nameShort?: string;
      vehicle?: { type?: string };
    };
  };
}

interface RoutesResponse {
  routes?: Array<{
    duration?: string;
    distanceMeters?: number;
    legs?: Array<{ steps?: RoutesStep[] }>;
    travelAdvisory?: {
      transitFare?: { currencyCode?: string; units?: string; nanos?: number };
    };
  }>;
}

export interface TransitRouteResult {
  mode: TransitMode;
  modeLabelHe: string;
  durationMinutes: number;
  priceJpy: number;
  buyWhere: string;
  platformHint: string;
  lineHint: string;
  notes: string;
  source: "google" | "estimate";
  distanceKm?: number;
}

function transitSteps(steps: RoutesStep[]) {
  return steps.filter((s) => s.travelMode === "TRANSIT");
}

function inferModeFromGoogle(steps: RoutesStep[]): TransitMode {
  const transit = transitSteps(steps);
  if (transit.length === 0) return "walk";
  const vehicle = transit[0]?.transitDetails?.transitLine?.vehicle?.type ?? "";
  if (vehicle === "BUS" || vehicle === "INTERCITY_BUS" || vehicle === "TROLLEYBUS") return "bus";
  if (vehicle === "SUBWAY" || vehicle === "TRAM" || vehicle === "METRO_RAIL") return "metro";
  if (
    vehicle === "HEAVY_RAIL" ||
    vehicle === "COMMUTER_TRAIN" ||
    vehicle === "HIGH_SPEED_TRAIN" ||
    vehicle === "RAIL"
  ) {
    return "jr";
  }
  return "metro";
}

function extractLineHint(steps: RoutesStep[]): string {
  const lines = transitSteps(steps)
    .map((s) => {
      const line = s.transitDetails?.transitLine;
      const name = line?.nameShort || line?.name;
      const headsign = s.transitDetails?.headsign;
      return headsign ? `${name ?? "קו"} → ${headsign}` : name;
    })
    .filter(Boolean);
  return lines.join(" · ");
}

function extractPlatformHint(steps: RoutesStep[]): string {
  const transit = transitSteps(steps);
  const depart = transit[0]?.transitDetails?.stopDetails?.departureStop?.name;
  const arrive = transit.at(-1)?.transitDetails?.stopDetails?.arrivalStop?.name;
  if (depart && arrive) return `${depart} → ${arrive}`;
  return depart ?? "";
}

const ROUTES_TRANSIT_MODE: Record<string, string> = {
  bus: "BUS",
  subway: "SUBWAY",
  train: "TRAIN",
  rail: "RAIL",
};

function buildNotes(
  source: "google" | "estimate",
  mode: TransitMode,
  distanceKm?: number,
): string {
  if (source === "google") {
    return mode === "walk"
      ? "מסלול הליכה מ-Google Maps"
      : "מסלול תחבורה ציבורית מ-Google Maps · שעות ורציפים עלולים להשתנות";
  }
  const dist =
    distanceKm != null ? ` · מרחק ישר ~${distanceKm.toFixed(1)} ק״מ` : "";
  return `הערכה לפי מרחק${dist} · לחצו «פתיחת מסלול» לנתונים מדויקים ב-Google Maps`;
}

function fallbackEstimate(
  fromLat: number,
  fromLng: number,
  toLat: number,
  toLng: number,
  preferred?: TransitMode,
  labelText = "",
): TransitRouteResult {
  const km = haversineKm(fromLat, fromLng, toLat, toLng);
  const mode = preferred ?? (pickAutoMode(km, labelText) as TransitMode);
  const durationMinutes = estimateDurationMinutes(km, mode);
  const priceJpy = estimateJapanFareJpy(km, mode);

  return {
    mode,
    modeLabelHe: modeLabelHe(mode),
    durationMinutes,
    priceJpy,
    buyWhere:
      mode === "walk"
        ? ""
        : mode === "taxi"
          ? "אפליקציית מוניות / דגל בכביש"
          : "Suica/Pasmo בשער · או מכונת JR",
    platformHint: "",
    lineHint: km >= 120 ? "Shinkansen / JR" : mode === "jr" ? "JR" : "",
    notes: buildNotes("estimate", mode, km),
    source: "estimate",
    distanceKm: km,
  };
}

export async function GET(request: Request) {
  const url = new URL(request.url);
  const fromLat = Number(url.searchParams.get("fromLat"));
  const fromLng = Number(url.searchParams.get("fromLng"));
  const toLat = Number(url.searchParams.get("toLat"));
  const toLng = Number(url.searchParams.get("toLng"));
  const preferred = url.searchParams.get("mode") as TransitMode | "auto" | null;
  const labels = url.searchParams.get("labels") ?? "";

  if ([fromLat, fromLng, toLat, toLng].some((n) => Number.isNaN(n))) {
    return NextResponse.json({ error: "invalid coordinates" }, { status: 400 });
  }

  const modePref =
    preferred && preferred !== "auto" ? preferred : undefined;

  const apiKey = getGoogleMapsServerKey();

  if (!apiKey) {
    return NextResponse.json(
      fallbackEstimate(fromLat, fromLng, toLat, toLng, modePref, labels),
    );
  }

  const travelMode = modeToGoogleTravelMode(modePref ?? "metro");
  const body: Record<string, unknown> = {
    origin: { location: { latLng: { latitude: fromLat, longitude: fromLng } } },
    destination: { location: { latLng: { latitude: toLat, longitude: toLng } } },
    travelMode: travelMode === "walking" ? "WALK" : travelMode === "driving" ? "DRIVE" : "TRANSIT",
    languageCode: "he",
    regionCode: "jp",
  };
  if (travelMode === "transit") {
    const transitMode = modeToGoogleTransitMode(modePref ?? "metro");
    body.transitPreferences = {
      routingPreference: "FEWER_TRANSFERS",
      ...(transitMode && modePref ? { allowedTravelModes: [ROUTES_TRANSIT_MODE[transitMode]] } : {}),
    };
  }

  try {
    const res = await fetch("https://routes.googleapis.com/directions/v2:computeRoutes", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "X-Goog-Api-Key": apiKey,
        "X-Goog-FieldMask":
          "routes.duration,routes.distanceMeters,routes.legs.steps.travelMode,routes.legs.steps.transitDetails,routes.travelAdvisory.transitFare",
      },
      body: JSON.stringify(body),
      next: { revalidate: 3600 },
    });
    const data = (await res.json()) as RoutesResponse;
    const route = data.routes?.[0];

    if (!res.ok || !route?.duration) {
      return NextResponse.json(
        fallbackEstimate(fromLat, fromLng, toLat, toLng, modePref, labels),
      );
    }

    const steps = route.legs?.flatMap((l) => l.steps ?? []) ?? [];
    const durationMinutes = Math.max(1, Math.round(parseFloat(route.duration) / 60));
    const distanceKm = route.distanceMeters
      ? route.distanceMeters / 1000
      : haversineKm(fromLat, fromLng, toLat, toLng);

    let mode: TransitMode = modePref ?? "metro";
    if (!modePref) {
      if (travelMode === "walking") mode = "walk";
      else if (travelMode === "driving") mode = "taxi";
      else mode = inferModeFromGoogle(steps);
    }

    const fare = route.travelAdvisory?.transitFare;
    const priceJpy =
      fare?.currencyCode === "JPY" && fare.units != null
        ? Number(fare.units)
        : estimateJapanFareJpy(distanceKm, mode);

    return NextResponse.json({
      mode,
      modeLabelHe: modeLabelHe(mode),
      durationMinutes,
      priceJpy,
      buyWhere:
        mode === "walk"
          ? ""
          : mode === "taxi"
            ? "אפליקציית מוניות / דגל בכביש"
            : "Suica/Pasmo בשער · או מכונת JR",
      platformHint: extractPlatformHint(steps),
      lineHint: extractLineHint(steps),
      notes: buildNotes("google", mode, distanceKm),
      source: "google" as const,
      distanceKm,
    } satisfies TransitRouteResult);
  } catch {
    return NextResponse.json(
      fallbackEstimate(fromLat, fromLng, toLat, toLng, modePref, labels),
    );
  }
}
