import { NextResponse } from "next/server";
import { PLACES_BASE, placesHeaders, placesKey } from "@/lib/googlePlaces";
import type { PlaceAutocompletePrediction } from "@/types/places";

interface AutocompleteResponse {
  suggestions?: Array<{
    placePrediction?: {
      placeId?: string;
      text?: { text?: string };
      structuredFormat?: {
        mainText?: { text?: string };
        secondaryText?: { text?: string };
      };
    };
  }>;
}

export async function GET(request: Request) {
  const q = new URL(request.url).searchParams.get("q")?.trim();
  if (!q) {
    return NextResponse.json({ error: "missing query" }, { status: 400 });
  }

  const key = placesKey();
  if (!key) {
    return NextResponse.json({ available: false, predictions: [] });
  }

  try {
    const res = await fetch(`${PLACES_BASE}/places:autocomplete`, {
      method: "POST",
      headers: placesHeaders(
        key,
        "suggestions.placePrediction.placeId,suggestions.placePrediction.text,suggestions.placePrediction.structuredFormat",
      ),
      body: JSON.stringify({
        input: q.slice(0, 200),
        languageCode: "he",
        includedRegionCodes: ["jp"],
      }),
      next: { revalidate: 3600 },
    });
    if (!res.ok) {
      return NextResponse.json({ available: false, predictions: [] });
    }

    const data = (await res.json()) as AutocompleteResponse;
    const predictions: PlaceAutocompletePrediction[] = (data.suggestions ?? []).flatMap((s) => {
      const p = s.placePrediction;
      if (!p?.placeId) return [];
      const full = p.text?.text ?? "";
      return [
        {
          placeId: p.placeId,
          name: p.structuredFormat?.mainText?.text ?? full,
          address:
            p.structuredFormat?.secondaryText?.text ??
            full.split(",").slice(1).join(",").trim(),
        },
      ];
    });

    return NextResponse.json({ available: true, predictions });
  } catch {
    return NextResponse.json({ available: false, predictions: [] }, { status: 502 });
  }
}
