export type Coordinates = Readonly<{ lat: number; lng: number }>;

/**
 * Deterministic GTA locality reference coordinates so "Nearby" search and
 * Google Maps links work immediately without requiring a paid Geocoding API key.
 */
const LOCALITY_COORDS: Record<string, Coordinates> = {
  toronto: { lat: 43.6532, lng: -79.3832 },
  "downtown toronto": { lat: 43.6532, lng: -79.3832 },
  "north york": { lat: 43.7615, lng: -79.4111 },
  scarborough: { lat: 43.7731, lng: -79.2578 },
  etobicoke: { lat: 43.6205, lng: -79.5132 },
  vaughan: { lat: 43.8361, lng: -79.4983 },
  markham: { lat: 43.8561, lng: -79.337 },
  "richmond hill": { lat: 43.8828, lng: -79.4403 },
  mississauga: { lat: 43.589, lng: -79.6441 },
  oakville: { lat: 43.4675, lng: -79.6877 },
};

export const TORONTO_DEFAULT_COORDS: Coordinates = {
  lat: 43.6532,
  lng: -79.3832,
};

export function coordsForLocality(locality: string | null): Coordinates | null {
  if (!locality) return null;
  const key = locality.trim().toLowerCase();
  if (LOCALITY_COORDS[key]) return LOCALITY_COORDS[key];
  for (const [name, coords] of Object.entries(LOCALITY_COORDS)) {
    if (key.includes(name)) return coords;
  }
  return null;
}

export function haversineDistanceKm(a: Coordinates, b: Coordinates): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const R = 6371;
  const dLat = toRad(b.lat - a.lat);
  const dLng = toRad(b.lng - a.lng);
  const s =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(a.lat)) *
      Math.cos(toRad(b.lat)) *
      Math.sin(dLng / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(s), Math.sqrt(1 - s));
}

export function formatDistanceKm(km: number, locale: string): string {
  const value = km < 10 ? km.toFixed(1) : String(Math.round(km));
  return locale === "zh" ? `${value} 公里` : `${value} km`;
}

export function googleMapsSearchUrl(query: string): string {
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(query)}`;
}

export function googleMapsEmbedUrl(query: string): string {
  return `https://maps.google.com/maps?q=${encodeURIComponent(query)}&z=12&output=embed`;
}
