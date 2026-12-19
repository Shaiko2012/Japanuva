/** Opening period from Google: day 0 = Sunday, times in the place's local time. */
export interface OpeningPeriod {
  open: { day: number; hour: number; minute: number };
  close?: { day: number; hour: number; minute: number };
}

export interface PhotoRef {
  /** Google photo resource name, fetched through /api/place-photo. */
  name: string;
  widthPx?: number;
  heightPx?: number;
  authors: { displayName: string; uri?: string }[];
}

/** What Japanuva keeps about a Google place. Everything here comes from Places API (New). */
export interface PlaceInfo {
  placeId: string;
  nameJa?: string;
  addressJa?: string;
  postalCode?: string;
  phone?: string;
  websiteUri?: string;
  googleMapsUri?: string;
  businessStatus?: string;
  periods?: OpeningPeriod[];
  photos?: PhotoRef[];
  lat?: number;
  lng?: number;
  /** ms epoch; Google allows caching most place content for up to 30 days. */
  fetchedAt: number;
}
