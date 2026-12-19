export interface PlaceSearchResult {
  name: string;
  address: string;
  lat: number;
  lng: number;
  mapsLink: string;
  /** Present for Google results. */
  placeId?: string;
}

export interface PlaceAutocompletePrediction {
  placeId: string;
  name: string;
  address: string;
}
