import { PLACES_BASE, placesKey } from "@/lib/googlePlaces";

/**
 * Serves one Google Places photo so the API key never reaches the browser.
 * Path: /api/place-photo/places/<placeId>/photos/<photoId>. Attribution is shown by the UI.
 */
export async function GET(_request: Request, { params }: { params: Promise<{ name: string[] }> }) {
  const { name } = await params;
  const valid =
    name.length === 4 &&
    name[0] === "places" &&
    name[2] === "photos" &&
    name.every((part) => /^[A-Za-z0-9_-]{1,800}$/.test(part));
  if (!valid) return new Response("bad photo name", { status: 400 });

  const key = placesKey();
  if (!key) return new Response("unavailable", { status: 503 });

  try {
    const meta = await fetch(
      `${PLACES_BASE}/${name.join("/")}/media?maxWidthPx=800&skipHttpRedirect=true&key=${encodeURIComponent(key)}`,
      { next: { revalidate: 86400 } },
    );
    if (!meta.ok) return new Response("not found", { status: meta.status === 404 ? 404 : 502 });
    const { photoUri } = (await meta.json()) as { photoUri?: string };
    if (!photoUri) return new Response("not found", { status: 404 });

    const image = await fetch(photoUri);
    if (!image.ok || !image.body) return new Response("photo failed", { status: 502 });
    return new Response(image.body, {
      headers: {
        "Content-Type": image.headers.get("Content-Type") ?? "image/jpeg",
        "Cache-Control": "public, max-age=86400",
      },
    });
  } catch {
    return new Response("photo failed", { status: 502 });
  }
}
