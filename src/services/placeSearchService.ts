import type { LatLng, VenueCategory } from '@/types/database';
import { haversineKm } from '@/utils/geo';

/**
 * Key-free name search backed by Photon (Komoot), which indexes OSM by name
 * instead of by category tag. This finds places such as "Rumah Pohon" even
 * when OSM labels them as a park or an attraction.
 */
const PHOTON_ENDPOINT = 'https://photon.komoot.io/api/';
const PHOTON_TIMEOUT_MS = 10_000;
const RESULT_LIMIT = 10;
const MAX_DISTANCE_KM = 30;

interface PhotonFeature {
  geometry?: { coordinates?: [number, number] };
  properties?: {
    osm_id?: number | string;
    osm_type?: string;
    osm_key?: string;
    osm_value?: string;
    name?: string;
    street?: string;
    housenumber?: string;
    city?: string;
    district?: string;
    state?: string;
  };
}

interface PhotonResponse {
  features?: PhotonFeature[];
}

export interface PlaceSearchResult {
  osmId: string;
  name: string;
  address: string | null;
  lat: number;
  lng: number;
  category: VenueCategory;
  distanceKm: number;
}

function categoryFromTags(
  key: string | undefined,
  value: string | undefined,
): VenueCategory {
  if (
    (key === 'amenity' && value === 'cafe') ||
    (key === 'amenity' && value === 'ice_cream') ||
    (key === 'shop' && ['bakery', 'coffee', 'tea'].includes(value ?? ''))
  ) {
    return 'cafe';
  }

  if (
    key === 'amenity' &&
    ['restaurant', 'fast_food', 'food_court', 'bar', 'pub'].includes(
      value ?? '',
    )
  ) {
    return 'restaurant';
  }

  if (key === 'shop' && value === 'mall') return 'mall';
  if (key === 'leisure' && value === 'park') return 'park';
  return 'other';
}

function addressFromProperties(
  properties: NonNullable<PhotonFeature['properties']>,
): string | null {
  const street = properties.street?.trim() ?? '';
  const number = properties.housenumber?.trim() ?? '';
  const city = properties.city?.trim() ?? properties.district?.trim() ?? '';

  const line = [street, number].filter(Boolean).join(' No. ');
  const parts = [line, city].filter(Boolean);
  return parts.length > 0 ? parts.join(', ') : null;
}

export async function searchPlaces(
  query: string,
  near: LatLng,
): Promise<PlaceSearchResult[]> {
  const trimmed = query.trim();
  if (trimmed.length < 2) return [];

  const params = new URLSearchParams({
    q: trimmed,
    lat: String(near.lat),
    lon: String(near.lng),
    limit: String(RESULT_LIMIT),
    lang: 'en',
  });

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), PHOTON_TIMEOUT_MS);

  let payload: PhotonResponse;
  try {
    const response = await fetch(`${PHOTON_ENDPOINT}?${params.toString()}`, {
      headers: { Accept: 'application/json' },
      signal: controller.signal,
    });

    if (!response.ok) {
      throw new Error(`photon_http_${response.status}`);
    }

    const text = await response.text();
    if (!text.trimStart().startsWith('{')) {
      throw new Error('photon_invalid_response');
    }
    payload = JSON.parse(text) as PhotonResponse;
  } finally {
    clearTimeout(timeout);
  }

  const results: PlaceSearchResult[] = [];
  const seen = new Set<string>();

  for (const feature of payload.features ?? []) {
    const properties = feature.properties ?? {};
    const name = properties.name?.trim();
    const coordinates = feature.geometry?.coordinates;

    if (!name || !coordinates) continue;

    const [lng, lat] = coordinates;
    if (typeof lat !== 'number' || typeof lng !== 'number') continue;

    const distanceKm = haversineKm(near, { lat, lng });
    if (distanceKm > MAX_DISTANCE_KM) continue;

    const key = `${name.toLowerCase()}|${lat.toFixed(3)}|${lng.toFixed(3)}`;
    if (seen.has(key)) continue;
    seen.add(key);

    results.push({
      osmId: `photon:${properties.osm_type ?? 'place'}/${
        properties.osm_id ?? key
      }`,
      name,
      address: addressFromProperties(properties),
      lat,
      lng,
      category: categoryFromTags(properties.osm_key, properties.osm_value),
      distanceKm,
    });
  }

  return results
    .sort((a, b) => a.distanceKm - b.distanceKm)
    .slice(0, 8);
}
