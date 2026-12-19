import { NextResponse } from "next/server";
import { PLACES_BASE, isSafePlaceId, placesHeaders, placesKey } from "@/lib/googlePlaces";
import { buildMapsOpenUrl } from "@/lib/mapsParse";
import type { PlaceSearchResult } from "@/types/places";

interface DetailsResponse {
  id?: string;
  displayName?: { text?: string };
  formattedAddress?: string;
  location?: { latitude?: number; longitude?: number };
}

export async function GET(request: Request) {
  const placeId = new URL(request.url).searchParams.get("placeId")?.trim();
  if (!placeId || !isSafePlaceId(placeId)) {
    return NextResponse.json({ error: "missing placeId" }, { status: 400 });
  }

  const key = placesKey();
  if (!key) {
    return NextResponse.json({ error: "google unavailable" }, { status: 503 });
  }

  try {
    const res = await fetch(`${PLACES_BASE}/places/${placeId}?languageCode=he&regionCode=jp`, {
      headers: placesHeaders(key, "id,displayName,formattedAddress,location"),
      next: { revalidate: 86400 },
    });
    if (res.status === 404) {
      return NextResponse.json({ error: "not found" }, { status: 404 });
    }
    if (!res.ok) {
      return NextResponse.json({ error: "details failed" }, { status: 502 });
    }

    const data = (await res.json()) as DetailsResponse;
    const lat = data.location?.latitude;
    const lng = data.location?.longitude;
    if (lat == null || lng == null) {
      return NextResponse.json({ error: "no coordinates" }, { status: 404 });
    }

    const name = data.displayName?.text ?? "";
    const address = data.formattedAddress ?? name;
    const result: PlaceSearchResult = {
      name,
      address,
      lat,
      lng,
      placeId,
      mapsLink: buildMapsOpenUrl({ name, address, placeId, lat, lng }),
    };
    return NextResponse.json(result);
  } catch {
    return NextResponse.json({ error: "details failed" }, { status: 502 });
  }
}
