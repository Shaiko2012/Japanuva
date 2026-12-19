import { NextResponse } from "next/server";
import { PLACES_BASE, isSafePlaceId, placesHeaders, placesKey } from "@/lib/googlePlaces";
import type { OpeningPeriod, PlaceInfo } from "@/types/placeInfo";

/**
 * Practical details for one place, in Japanese (for showing a driver) plus opening periods,
 * website and photo references. One Places Details (New) request per place; the server caches
 * it for a week and the browser keeps it up to 30 days, as Google's terms allow.
 */
const FIELDS = [
  "id",
  "displayName",
  "formattedAddress",
  "addressComponents",
  "nationalPhoneNumber",
  "regularOpeningHours.periods",
  "websiteUri",
  "googleMapsUri",
  "businessStatus",
  "photos",
  "location",
].join(",");

interface DetailsResponse {
  displayName?: { text?: string };
  formattedAddress?: string;
  addressComponents?: { longText?: string; types?: string[] }[];
  nationalPhoneNumber?: string;
  regularOpeningHours?: { periods?: OpeningPeriod[] };
  websiteUri?: string;
  googleMapsUri?: string;
  businessStatus?: string;
  location?: { latitude?: number; longitude?: number };
  photos?: {
    name?: string;
    widthPx?: number;
    heightPx?: number;
    authorAttributions?: { displayName?: string; uri?: string }[];
  }[];
}

export async function GET(request: Request) {
  const placeId = new URL(request.url).searchParams.get("placeId")?.trim();
  if (!placeId || !isSafePlaceId(placeId)) {
    return NextResponse.json({ error: "missing placeId" }, { status: 400 });
  }

  const key = placesKey();
  if (!key) {
    return NextResponse.json({ available: false }, { status: 503 });
  }

  try {
    const res = await fetch(`${PLACES_BASE}/places/${placeId}?languageCode=ja&regionCode=jp`, {
      headers: placesHeaders(key, FIELDS),
      next: { revalidate: 60 * 60 * 24 * 7 },
    });
    if (res.status === 404) {
      return NextResponse.json({ error: "not found" }, { status: 404 });
    }
    if (!res.ok) {
      return NextResponse.json({ error: "details failed" }, { status: 502 });
    }

    const d = (await res.json()) as DetailsResponse;
    const postal = d.addressComponents?.find((c) => c.types?.includes("postal_code"))?.longText;
    // Japanese formatted addresses start with "日本、〒123-4567 "; the postcode is shown on its own line.
    const addressJa = d.formattedAddress
      ?.replace(/^日本、\s*/, "")
      .replace(/^〒\s?\d{3}-?\d{4}\s*/, "")
      .trim();

    const info: PlaceInfo = {
      placeId,
      nameJa: d.displayName?.text,
      addressJa: addressJa || undefined,
      postalCode: postal,
      phone: d.nationalPhoneNumber,
      websiteUri: d.websiteUri,
      googleMapsUri: d.googleMapsUri,
      businessStatus: d.businessStatus,
      periods: d.regularOpeningHours?.periods,
      lat: d.location?.latitude,
      lng: d.location?.longitude,
      photos: (d.photos ?? [])
        .filter((p): p is typeof p & { name: string } => Boolean(p.name))
        .slice(0, 3)
        .map((p) => ({
          name: p.name,
          widthPx: p.widthPx,
          heightPx: p.heightPx,
          authors: (p.authorAttributions ?? []).map((a) => ({
            displayName: a.displayName ?? "",
            uri: a.uri,
          })),
        })),
      fetchedAt: Date.now(),
    };
    return NextResponse.json(info, {
      headers: { "Cache-Control": "private, max-age=86400" },
    });
  } catch {
    return NextResponse.json({ error: "details failed" }, { status: 502 });
  }
}
