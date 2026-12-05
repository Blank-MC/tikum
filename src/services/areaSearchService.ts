import {
  findNearbyAreas,
  type NearbyArea,
} from '@/services/midpointService';
import type { LatLng } from '@/types/database';
import { haversineKm, isValidCoordinate } from '@/utils/geo';

/**
 * Key-free area lookup. The app uses this when the midpoint itself has too few
 * venues: the host moves the *search center* to a named area, but fairness is
 * still scored from every participant's travel time to each concrete venue.
 */
const PHOTON_API = 'https://photon.komoot.io/api/';
const PHOTON_REVERSE = 'https://photon.komoot.io/reverse';
const PHOTON_TIMEOUT_MS = 10_000;
const SUGGESTION_CACHE_MS = 10 * 60 * 1000;

/** Areas farther than this from the participant midpoint are not offered. */
export const MAX_AREA_DISTANCE_KM = 25;

/** Photon keeps results this wide so the UI can explain why one is disabled. */
const MAX_AREA_SEARCH_KM = 50;
const MAX_SUGGESTIONS = 5;
const MAX_SEARCH_RESULTS = 8;

const ADMIN_TYPES = new Set([
  'city',
  'town',
  'municipality',
  'village',
  'suburb',
  'quarter',
  'neighbourhood',
  'locality',
  'district',
  'county',
  'state',
  'region',
]);

const SUGGESTION_TIMEOUT_MS = 7_000;

const LOCAL_PLACES = new Set([
  'village',
  'suburb',
  'quarter',
  'neighbourhood',
  'locality',
]);

const CITY_PLACES = new Set(['city', 'town', 'municipality']);

const AREA_ALIASES: Record<string, string> = {
  jakpus: 'Jakarta Pusat',
  jaksel: 'Jakarta Selatan',
  jakbar: 'Jakarta Barat',
  jaktim: 'Jakarta Timur',
  jakut: 'Jakarta Utara',
  jkt: 'Jakarta',
  jogja: 'Yogyakarta',
  yogya: 'Yogyakarta',
  sby: 'Surabaya',
  bdg: 'Bandung',
};

export interface AreaSuggestion {
  id: string;
  name: string;
  kind: string;
  kindLabel: string;
  lat: number;
  lng: number;
  distanceKm: number;
  source: 'nearby' | 'search';
}

interface PhotonProperties {
  osm_id?: number | string;
  osm_type?: string;
  osm_key?: string;
  osm_value?: string;
  type?: string;
  name?: string;
  city?: string;
  district?: string;
  locality?: string;
  county?: string;
  state?: string;
}

interface PhotonFeature {
  geometry?: { coordinates?: [number, number] };
  properties?: PhotonProperties;
}

interface PhotonResponse {
  features?: PhotonFeature[];
}

interface AreaContext {
  district?: string;
  locality?: string;
  city?: string;
  county?: string;
}

interface CachedSuggestions {
  at: number;
  data: AreaSuggestion[];
}

const suggestionCache = new Map<string, CachedSuggestions>();

const KIND_LABELS: Record<string, string> = {
  city: 'Kota',
  town: 'Kota',
  municipality: 'Kecamatan',
  village: 'Kelurahan',
  suburb: 'Kecamatan',
  quarter: 'Kecamatan',
  neighbourhood: 'Lingkungan',
  locality: 'Lingkungan',
  district: 'Kecamatan',
  county: 'Kabupaten',
  state: 'Provinsi',
  region: 'Provinsi',
  administrative: 'Wilayah',
};

function kindLabel(kind: string | undefined): string {
  return KIND_LABELS[kind?.trim().toLowerCase() ?? ''] ?? 'Area';
}

/** Expands common Jakarta shorthand before it reaches Photon. */
export function normalizeAreaQuery(query: string): string {
  const trimmed = query.trim().replace(/\s+/g, ' ');
  if (trimmed.length === 0) return '';

  const key = trimmed.toLowerCase().replace(/[^a-z0-9]/g, '');
  return AREA_ALIASES[key] ?? trimmed;
}

async function fetchPhoton(
  endpoint: string,
  params: URLSearchParams,
): Promise<PhotonFeature[]> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), PHOTON_TIMEOUT_MS);

  try {
    const response = await fetch(`${endpoint}?${params.toString()}`, {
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

    const payload = JSON.parse(text) as PhotonResponse;
    return payload.features ?? [];
  } finally {
    clearTimeout(timeout);
  }
}

function isAreaFeature(properties: PhotonProperties): boolean {
  const type = properties.type?.toLowerCase() ?? '';
  const value = properties.osm_value?.toLowerCase() ?? '';

  return (
    ADMIN_TYPES.has(type) ||
    properties.osm_key === 'place' ||
    value === 'administrative'
  );
}

function toSuggestion(
  feature: PhotonFeature,
  near: LatLng,
  source: AreaSuggestion['source'],
): AreaSuggestion | null {
  const properties = feature.properties ?? {};
  const name = properties.name?.trim();
  const coordinates = feature.geometry?.coordinates;

  if (!name || !coordinates || !isAreaFeature(properties)) return null;

  const [lng, lat] = coordinates;
  if (typeof lat !== 'number' || typeof lng !== 'number') return null;
  if (!isValidCoordinate(lat, lng)) return null;

  const distanceKm = haversineKm(near, { lat, lng });
  if (distanceKm > MAX_AREA_SEARCH_KM) return null;

  const kind =
    properties.osm_value?.trim() ||
    properties.type?.trim() ||
    'administrative';

  return {
    id: `photon:${properties.osm_type ?? 'place'}/${
      properties.osm_id ?? `${lat.toFixed(3)},${lng.toFixed(3)}`
    }`,
    name,
    kind,
    kindLabel: kindLabel(kind),
    lat,
    lng,
    distanceKm: Math.round(distanceKm * 10) / 10,
    source,
  };
}

async function reverseContext(centroid: LatLng): Promise<AreaContext> {
  const features = await fetchPhoton(
    PHOTON_REVERSE,
    new URLSearchParams({
      lat: String(centroid.lat),
      lon: String(centroid.lng),
      limit: '1',
    }),
  );

  const properties = features[0]?.properties ?? {};
  return {
    district: properties.district?.trim(),
    locality: properties.locality?.trim(),
    city: properties.city?.trim(),
    county: properties.county?.trim(),
  };
}

function toNearbySuggestion(area: NearbyArea): AreaSuggestion {
  return {
    id: area.osmId,
    name: area.name,
    kind: area.place,
    kindLabel: kindLabel(area.place),
    lat: area.lat,
    lng: area.lng,
    distanceKm: area.distanceKm,
    source: 'nearby',
  };
}

function normalizedName(name: string): string {
  return name
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[^a-z0-9]/g, '');
}

function dedupeAreas(areas: AreaSuggestion[]): AreaSuggestion[] {
  const unique: AreaSuggestion[] = [];

  for (const area of areas) {
    const duplicate = unique.some(
      (kept) =>
        normalizedName(kept.name) === normalizedName(area.name) &&
        haversineKm(
          { lat: kept.lat, lng: kept.lng },
          { lat: area.lat, lng: area.lng },
        ) < 0.5,
    );

    if (!duplicate) {
      unique.push(area);
    }
  }

  return unique;
}

function withTimeout<T>(promise: Promise<T>, ms: number): Promise<T | null> {
  let timer: ReturnType<typeof setTimeout> | undefined;

  return Promise.race([
    promise,
    new Promise<null>((resolve) => {
      timer = setTimeout(() => resolve(null), ms);
    }),
  ]).finally(() => {
    if (timer) clearTimeout(timer);
  });
}

function pickNearbySuggestions(
  suggested: NearbyArea[],
): AreaSuggestion[] {
  const local = suggested
    .filter((area) => LOCAL_PLACES.has(area.place))
    .slice(0, 4);
  const city = suggested.find((area) => CITY_PLACES.has(area.place));
  const picked = [
    ...local,
    ...(city ? [city] : []),
  ].map(toNearbySuggestion);

  return dedupeAreas(picked)
    .sort(
      (a, b) =>
        a.distanceKm - b.distanceKm || a.name.localeCompare(b.name),
    )
    .slice(0, MAX_SUGGESTIONS);
}

async function suggestFromPhoton(
  centroid: LatLng,
): Promise<AreaSuggestion[]> {
  const context = await reverseContext(centroid);
  const labels = [
    context.district,
    context.locality,
    context.city,
    context.county,
  ].filter(
    (label, index, list): label is string =>
      Boolean(label) && list.indexOf(label) === index,
  );

  if (labels.length === 0) return [];

  const settled = await Promise.allSettled(
    labels.slice(0, 3).map((label) => searchAreas(label, centroid)),
  );

  const found = settled.flatMap((result) =>
    result.status === 'fulfilled' ? result.value.slice(0, 1) : [],
  );

  return dedupeAreas(found)
    .sort(
      (a, b) =>
        a.distanceKm - b.distanceKm || a.name.localeCompare(b.name),
    )
    .slice(0, MAX_SUGGESTIONS);
}

/** Nearby named areas, ranked by distance from the participant midpoint. */
export async function suggestAreas(
  centroid: LatLng,
): Promise<AreaSuggestion[]> {
  if (!isValidCoordinate(centroid.lat, centroid.lng)) return [];

  const cacheKey = `${centroid.lat.toFixed(2)},${centroid.lng.toFixed(2)}`;
  const cached = suggestionCache.get(cacheKey);
  if (cached && Date.now() - cached.at < SUGGESTION_CACHE_MS) {
    return cached.data;
  }

  const nearbyTask = withTimeout(
    findNearbyAreas(centroid).catch((error) => {
      console.warn(
        '[Tikum] Nearby area search failed:',
        error instanceof Error ? error.message : error,
      );
      return [] as NearbyArea[];
    }),
    SUGGESTION_TIMEOUT_MS,
  );

  const photonTask = suggestFromPhoton(centroid).catch((error) => {
    console.warn(
      '[Tikum] Photon area suggestions failed:',
      error instanceof Error ? error.message : error,
    );
    return [] as AreaSuggestion[];
  });

  const [nearby, photon] = await Promise.all([nearbyTask, photonTask]);
  const suggestions = dedupeAreas([
    ...pickNearbySuggestions(nearby ?? []),
    ...photon,
  ])
    .sort(
      (a, b) =>
        a.distanceKm - b.distanceKm || a.name.localeCompare(b.name),
    )
    .slice(0, MAX_SUGGESTIONS);

  suggestionCache.set(cacheKey, { at: Date.now(), data: suggestions });
  return suggestions;
}

/** Forward search for an area the host typed, such as "Jaksel" or "Menteng". */
export async function searchAreas(
  query: string,
  near: LatLng,
): Promise<AreaSuggestion[]> {
  const normalized = normalizeAreaQuery(query);
  if (normalized.length < 2) return [];

  const features = await fetchPhoton(
    PHOTON_API,
    new URLSearchParams({
      q: normalized,
      lat: String(near.lat),
      lon: String(near.lng),
      limit: '15',
    }),
  );

  const results = features
    .map((feature) => toSuggestion(feature, near, 'search'))
    .filter((area): area is AreaSuggestion => area !== null);

  return dedupeAreas(results)
    .sort(
      (a, b) =>
        a.distanceKm - b.distanceKm || a.name.localeCompare(b.name),
    )
    .slice(0, MAX_SEARCH_RESULTS);
}
