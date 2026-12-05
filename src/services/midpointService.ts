import type {
  LatLng,
  ReadyParticipant,
  RoomCategory,
  TravelMode,
  TravelTimeEntry,
  TravelTimes,
  VenueCategory,
} from '@/types/database';
import { centroidOf, haversineKm, isValidCoordinate } from '@/utils/geo';

/**
 * Public, key-free endpoints. No Google Maps API is used anywhere.
 *
 * Only planet-wide mirrors belong here. Country instances such as
 * overpass.osm.ch answer with a valid but empty document for coordinates
 * outside their extract, which used to look like "no venues found" even
 * though other mirrors had results.
 */
const OVERPASS_ENDPOINTS = [
  'https://overpass-api.de/api/interpreter',
  'https://maps.mail.ru/osm/tools/overpass/api/interpreter',
  'https://overpass.kumi.systems/api/interpreter',
  'https://overpass.private.coffee/api/interpreter',
] as const;

const OSRM_CONFIG: Record<TravelMode, { baseUrl: string; profile: string }> = {
  driving: {
    baseUrl: 'https://router.project-osrm.org',
    profile: 'driving',
  },
  bike: {
    baseUrl: 'https://routing.openstreetmap.de/routed-bike',
    profile: 'bike',
  },
  foot: {
    baseUrl: 'https://routing.openstreetmap.de/routed-foot',
    profile: 'foot',
  },
};

const OVERPASS_TIMEOUT_MS = 18_000;
const OSRM_TIMEOUT_MS = 14_000;
const DEFAULT_RADIUS_METERS = 2_500;
const DEFAULT_MAX_CANDIDATES = 8;
const MAX_RESULTS = 5;
const OVERPASS_RESULT_LIMIT = 80;
const NEARBY_AREA_RADIUS_METERS = 15_000;
const NEARBY_AREA_PLACE_FILTER =
  'city|town|municipality|village|suburb|quarter|neighbourhood|locality';

const DETOUR_FACTOR: Record<TravelMode, number> = {
  driving: 1.35,
  bike: 1.25,
  foot: 1.2,
};

const FALLBACK_SPEED_KMH: Record<TravelMode, number> = {
  driving: 28,
  bike: 15,
  foot: 4.8,
};

const CATEGORY_FILTERS: Record<
  Exclude<RoomCategory, 'all'>,
  readonly string[]
> = {
  cafe: ['["amenity"="cafe"]'],
  restaurant: ['["amenity"="restaurant"]'],
  mall: ['["shop"="mall"]'],
  park: ['["leisure"="park"]'],
};

/**
 * Extra food, drink, and hangout tags that are still worth visiting but do not
 * match the four primary categories. They only join the "Semua" search so the
 * specific filters stay predictable.
 */
const EXTRA_ALL_FILTERS: readonly string[] = [
  '["amenity"="fast_food"]',
  '["amenity"="food_court"]',
  '["amenity"="ice_cream"]',
  '["amenity"="bar"]',
  '["amenity"="pub"]',
  '["shop"="bakery"]',
  '["shop"="coffee"]',
  '["shop"="tea"]',
  '["cuisine"~"coffee_shop|dessert|bakery"]',
];

/**
 * Names people use for hangout spots that are often tagged as something other
 * than amenity=cafe. Used only as a fallback pass, never as the first query.
 */
const HANGOUT_NAME_KEYWORDS = [
  'kopi',
  'coffee',
  'cafe',
  'kafe',
  'kedai',
  'warung',
  'nongkrong',
  'nongki',
  'saung',
  'angkringan',
  'gubuk',
  'rumah pohon',
  'rumah goa',
];

const HANGOUT_NAME_EXCLUSIONS =
  '["amenity"!~"hospital|clinic|pharmacy|school|university|college|bank|fuel|parking|place_of_worship|bus_station|police|fire_station"]';

export type MidpointStep = 'centroid' | 'venues' | 'routing' | 'scoring';

export interface MidpointProgress {
  step: MidpointStep;
  message: string;
}

export type MidpointErrorCode =
  | 'NOT_ENOUGH_PARTICIPANTS'
  | 'NO_VENUES_FOUND'
  | 'VENUE_SEARCH_FAILED'
  | 'INVALID_INPUT';

export class MidpointError extends Error {
  readonly code: MidpointErrorCode;

  constructor(code: MidpointErrorCode, message: string) {
    super(message);
    this.name = 'MidpointError';
    this.code = code;
  }
}

export interface ScoredVenue {
  osmId: string;
  name: string;
  category: VenueCategory;
  address: string | null;
  lat: number;
  lng: number;
  fairnessScore: number;
  meanDuration: number;
  stdDev: number;
  travelTimes: TravelTimes;
  rank: number;
  distanceFromCentroidKm: number;
}

export interface MidpointResult {
  centroid: LatLng;
  searchCenter: LatLng;
  venues: ScoredVenue[];
  routingSource: 'osrm' | 'haversine' | 'mixed';
  discoveredCount: number;
}

export interface FindFairMidpointInput {
  participants: ReadyParticipant[];
  category: RoomCategory;
  travelMode: TravelMode;
  radiusMeters?: number;
  maxCandidates?: number;
  searchCenter?: LatLng;
  onProgress?: (progress: MidpointProgress) => void;
}

/** A named place around the midpoint that the host can use as a search area. */
export interface NearbyArea {
  osmId: string;
  name: string;
  place: string;
  lat: number;
  lng: number;
  distanceKm: number;
}

interface DiscoveredVenue {
  osmId: string;
  name: string;
  category: VenueCategory;
  address: string | null;
  lat: number;
  lng: number;
  distanceFromCentroidKm: number;
}

interface OverpassElement {
  type: 'node' | 'way' | 'relation';
  id: number;
  lat?: number;
  lon?: number;
  center?: { lat: number; lon: number };
  tags?: Record<string, string>;
}

interface OverpassResponse {
  elements?: OverpassElement[];
  remark?: string;
}

interface OsrmTableResponse {
  code?: string;
  message?: string;
  durations?: (number | null)[][];
  distances?: (number | null)[][];
}

interface OsrmMatrix {
  durations: (number | null)[][];
  distances: (number | null)[][];
}

function round(value: number, digits: number): number {
  const factor = 10 ** digits;
  return Math.round(value * factor) / factor;
}

function medianSafe(value: number): number {
  return Number.isFinite(value) ? Math.max(0, value) : 0;
}

function clampScore(value: number): number {
  return Math.min(100, Math.max(0, Math.round(value)));
}

function normalizedName(name: string): string {
  return name
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[^a-z0-9]/g, '');
}

function categoryForTags(tags: Record<string, string>): VenueCategory {
  if (
    tags.amenity === 'cafe' ||
    tags.amenity === 'ice_cream' ||
    tags.shop === 'bakery' ||
    tags.shop === 'coffee' ||
    tags.shop === 'tea'
  ) {
    return 'cafe';
  }
  if (
    tags.amenity === 'restaurant' ||
    tags.amenity === 'fast_food' ||
    tags.amenity === 'food_court' ||
    tags.amenity === 'bar' ||
    tags.amenity === 'pub'
  ) {
    return 'restaurant';
  }
  if (tags.shop === 'mall') return 'mall';
  if (tags.leisure === 'park') return 'park';
  return 'other';
}

function buildAddress(tags: Record<string, string>): string | null {
  const full = tags['addr:full']?.trim();
  if (full) return full;

  const street = tags['addr:street']?.trim() ?? tags['addr:place']?.trim() ?? '';
  const number = tags['addr:housenumber']?.trim() ?? '';
  const city = tags['addr:city']?.trim() ?? tags['addr:suburb']?.trim() ?? '';

  const line = [street, number].filter(Boolean).join(' No. ');
  const parts = [line, city].filter(Boolean);
  return parts.length > 0 ? parts.join(', ') : null;
}

function buildOverpassQuery(
  centroid: LatLng,
  category: RoomCategory,
  radiusMeters: number,
): string {
  const filters =
    category === 'all'
      ? [...Object.values(CATEGORY_FILTERS).flat(), ...EXTRA_ALL_FILTERS]
      : CATEGORY_FILTERS[category];

  const selectors: string[] = [];
  for (const filter of filters) {
    for (const type of ['node', 'way', 'relation']) {
      selectors.push(
        `${type}${filter}(around:${radiusMeters},${centroid.lat},${centroid.lng});`,
      );
    }
  }

  return `[out:json][timeout:25];(${selectors.join('')});out center ${OVERPASS_RESULT_LIMIT};`;
}

/**
 * Finds named administrative places around a point. These names give the host
 * a friendlier search area than coordinates when a small radius has too few
 * venues. The list is only a set of suggestions; fairness is still computed
 * from the participants' real travel times.
 */
function buildNearbyAreaQuery(centroid: LatLng, radiusMeters: number): string {
  const selector = `node["place"~"^(${NEARBY_AREA_PLACE_FILTER})$"](around:${radiusMeters},${centroid.lat},${centroid.lng});`;

  return `[out:json][timeout:20];(${selector});out center 120;`;
}

export async function findNearbyAreas(
  centroid: LatLng,
  radiusMeters: number = NEARBY_AREA_RADIUS_METERS,
): Promise<NearbyArea[]> {
  if (!isValidCoordinate(centroid.lat, centroid.lng)) {
    throw new MidpointError(
      'INVALID_INPUT',
      'Titik tengah tidak valid untuk mencari area.',
    );
  }

  const payload = await requestOverpass(
    buildNearbyAreaQuery(centroid, radiusMeters),
  );
  const seen = new Set<string>();
  const areas: NearbyArea[] = [];
  const maxDistanceKm = radiusMeters / 1000 + 0.25;

  for (const element of payload.elements ?? []) {
    if (element.type !== 'node') continue;

    const place = element.tags?.place?.trim();
    const name = element.tags?.name?.trim();
    const lat = element.lat;
    const lng = element.lon;

    if (
      !place ||
      !name ||
      typeof lat !== 'number' ||
      typeof lng !== 'number' ||
      !isValidCoordinate(lat, lng)
    ) {
      continue;
    }

    const distanceKm = haversineKm(centroid, { lat, lng });
    if (distanceKm > maxDistanceKm) continue;

    const key = `${normalizedName(name)}|${place}`;
    if (seen.has(key)) continue;
    seen.add(key);

    areas.push({
      osmId: `node/${element.id}`,
      name,
      place,
      lat,
      lng,
      distanceKm: round(distanceKm, 2),
    });
  }

  return areas
    .sort(
      (a, b) =>
        a.distanceKm - b.distanceKm || a.name.localeCompare(b.name),
    )
    .slice(0, 40);
}

/**
 * Fallback discovery for hangout spots whose OSM tags do not match the room
 * category. Matches common hangout words in the name, so "Rumah Pohon" or
 * "Rumah Goa" can still surface even when tagged as a restaurant or attraction.
 */
function buildHangoutNameQuery(
  centroid: LatLng,
  radiusMeters: number,
): string {
  const keyword = HANGOUT_NAME_KEYWORDS.join('|');
  const selectors: string[] = [];

  for (const type of ['node', 'way']) {
    selectors.push(
      `${type}["name"~"${keyword}",i]${HANGOUT_NAME_EXCLUSIONS}(around:${radiusMeters},${centroid.lat},${centroid.lng});`,
    );
  }

  return `[out:json][timeout:25];(${selectors.join('')});out center ${OVERPASS_RESULT_LIMIT};`;
}

async function fetchWithTimeout(
  url: string,
  init: RequestInit,
  timeoutMs: number,
): Promise<Response> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), timeoutMs);

  try {
    return await fetch(url, { ...init, signal: controller.signal });
  } finally {
    clearTimeout(timeout);
  }
}

function extractOverpassError(text: string): string | null {
  const plain = text
    .replace(/<[^>]+>/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  const match = plain.match(
    /(runtime error[^.]*|timed out[^.]*|rate_limited[^.]*|too many requests[^.]*)/i,
  );
  return match?.[1]?.trim() ?? null;
}

async function requestOverpass(query: string): Promise<OverpassResponse> {
  const errors: string[] = [];
  let emptyFallback: OverpassResponse | null = null;

  for (let attempt = 0; attempt < 2; attempt += 1) {
    let hadHardFailure = false;
    for (const endpoint of OVERPASS_ENDPOINTS) {
      const host = endpoint.replace(/^https?:\/\//, '').split('/')[0];

      try {
        const response = await fetchWithTimeout(
          endpoint,
          {
            method: 'POST',
            headers: {
              Accept: 'application/json',
              'Content-Type': 'application/x-www-form-urlencoded',
              'User-Agent': 'Tikum/1.0 (meetup midpoint finder)',
            },
            body: `data=${encodeURIComponent(query)}`,
          },
          OVERPASS_TIMEOUT_MS,
        );

        if (!response.ok) {
          throw new Error(`overpass_http_${response.status}`);
        }

        const text = await response.text();
        let payload: OverpassResponse;
        try {
          payload = JSON.parse(text) as OverpassResponse;
        } catch {
          const overpassError = extractOverpassError(text);
          if (overpassError) {
            throw new Error(`overpass_error:${overpassError}`);
          }
          const snippet = text.slice(0, 60).replace(/\s+/g, ' ').trim();
          throw new Error(
            `overpass_invalid_json_${response.status}${snippet ? `:${snippet}` : ''}`,
          );
        }

        if (
          payload.remark &&
          /runtime error|timed out|rate_limited/i.test(payload.remark) &&
          (!payload.elements || payload.elements.length === 0)
        ) {
          throw new Error(`overpass_remark:${payload.remark}`);
        }

        // Keep the first empty answer as a fallback, but still ask the other
        // mirrors. A mirror can answer 200 with zero elements when the area is
        // outside its coverage, which must not hide results from another one.
        if (!payload.elements || payload.elements.length === 0) {
          emptyFallback ??= payload;
          throw new Error('overpass_empty_result');
        }

        return payload;
      } catch (error) {
        const message =
          error instanceof Error ? error.message : String(error);
        if (message !== 'overpass_empty_result') {
          hadHardFailure = true;
        }
        errors.push(`${host}: ${message}`);
      }
    }

    if (attempt === 0 && hadHardFailure) {
      await new Promise((resolve) => setTimeout(resolve, 1500));
    } else {
      break;
    }
  }

  if (emptyFallback) {
    return emptyFallback;
  }

  throw new MidpointError(
    'VENUE_SEARCH_FAILED',
    `Layanan pencarian venue sedang sibuk. Coba lagi sebentar. (${errors
      .slice(-3)
      .join(' | ')})`,
  );
}

function parseOverpassVenues(
  payload: OverpassResponse,
  centroid: LatLng,
  maxCandidates: number,
): DiscoveredVenue[] {
  const raw: DiscoveredVenue[] = [];

  for (const element of payload.elements ?? []) {
    const tags = element.tags ?? {};
    const name = tags.name?.trim();
    if (!name) continue;

    const lat =
      element.type === 'node' ? element.lat : element.center?.lat;
    const lng =
      element.type === 'node' ? element.lon : element.center?.lon;

    if (
      typeof lat !== 'number' ||
      typeof lng !== 'number' ||
      !isValidCoordinate(lat, lng)
    ) {
      continue;
    }

    const point: LatLng = { lat, lng };

    raw.push({
      osmId: `${element.type}/${element.id}`,
      name,
      category: categoryForTags(tags),
      address: buildAddress(tags),
      lat,
      lng,
      distanceFromCentroidKm: haversineKm(centroid, point),
    });
  }

  raw.sort(
    (a, b) =>
      a.distanceFromCentroidKm - b.distanceFromCentroidKm ||
      a.name.localeCompare(b.name),
  );

  const unique: DiscoveredVenue[] = [];

  for (const venue of raw) {
    const duplicate = unique.some(
      (kept) =>
        normalizedName(kept.name) === normalizedName(venue.name) &&
        haversineKm(
          { lat: kept.lat, lng: kept.lng },
          { lat: venue.lat, lng: venue.lng },
        ) < 0.12,
    );

    if (!duplicate) {
      unique.push(venue);
    }

    if (unique.length >= maxCandidates) break;
  }

  return unique;
}

async function requestOsrmMatrix(
  participants: ReadyParticipant[],
  venues: DiscoveredVenue[],
  travelMode: TravelMode,
): Promise<OsrmMatrix> {
  const config = OSRM_CONFIG[travelMode];

  const coordinates = [
    ...participants.map((p) => `${p.lng},${p.lat}`),
    ...venues.map((v) => `${v.lng},${v.lat}`),
  ].join(';');

  const sources = participants.map((_, index) => index).join(';');
  const destinations = venues
    .map((_, index) => participants.length + index)
    .join(';');

  const url =
    `${config.baseUrl}/table/v1/${config.profile}/${coordinates}` +
    `?sources=${sources}&destinations=${destinations}` +
    '&annotations=duration,distance';

  const response = await fetchWithTimeout(
    url,
    {
      method: 'GET',
      headers: {
        Accept: 'application/json',
        'User-Agent': 'Tikum/1.0 (meetup midpoint finder)',
      },
    },
    OSRM_TIMEOUT_MS,
  );

  if (!response.ok) {
    throw new Error(`osrm_http_${response.status}`);
  }

  const payload = (await response.json()) as OsrmTableResponse;

  if (
    payload.code !== 'Ok' ||
    !Array.isArray(payload.durations) ||
    !Array.isArray(payload.distances)
  ) {
    throw new Error(payload.message ?? payload.code ?? 'osrm_invalid_response');
  }

  return {
    durations: payload.durations,
    distances: payload.distances,
  };
}

function haversineEntry(
  participant: ReadyParticipant,
  venue: DiscoveredVenue,
  travelMode: TravelMode,
): TravelTimeEntry {
  const straightKm = haversineKm(
    { lat: participant.lat, lng: participant.lng },
    { lat: venue.lat, lng: venue.lng },
  );
  const distanceKm = straightKm * DETOUR_FACTOR[travelMode];
  const durationMinutes =
    (distanceKm / FALLBACK_SPEED_KMH[travelMode]) * 60;

  return {
    duration_minutes: round(durationMinutes, 1),
    distance_km: round(distanceKm, 2),
  };
}

function buildTravelTimes(
  participants: ReadyParticipant[],
  venues: DiscoveredVenue[],
  matrix: OsrmMatrix | null,
  travelMode: TravelMode,
): { travelTimes: TravelTimes[]; routingSource: MidpointResult['routingSource'] } {
  let usedHaversine = matrix === null;
  let usedOsrm = false;

  const result: TravelTimes[] = venues.map((venue, venueIndex) => {
    const times: TravelTimes = {};

    participants.forEach((participant, participantIndex) => {
      const durationSeconds = matrix?.durations[participantIndex]?.[venueIndex];
      const distanceMeters = matrix?.distances[participantIndex]?.[venueIndex];

      if (
        typeof durationSeconds === 'number' &&
        Number.isFinite(durationSeconds) &&
        typeof distanceMeters === 'number' &&
        Number.isFinite(distanceMeters)
      ) {
        usedOsrm = true;
        times[participant.id] = {
          duration_minutes: round(durationSeconds / 60, 1),
          distance_km: round(distanceMeters / 1000, 2),
        };
      } else {
        usedHaversine = true;
        times[participant.id] = haversineEntry(participant, venue, travelMode);
      }
    });

    return times;
  });

  const routingSource =
    usedOsrm && usedHaversine ? 'mixed' : usedOsrm ? 'osrm' : 'haversine';

  return { travelTimes: result, routingSource };
}

function scoreVenue(
  venue: DiscoveredVenue,
  travelTimes: TravelTimes,
  participants: ReadyParticipant[],
): Omit<ScoredVenue, 'rank'> {
  const durations = participants.map(
    (participant) => travelTimes[participant.id]?.duration_minutes ?? 0,
  );

  const mean =
    durations.reduce((sum, duration) => sum + duration, 0) / durations.length;

  const variance =
    durations.reduce((sum, duration) => sum + (duration - mean) ** 2, 0) /
    durations.length;
  const stdDev = Math.sqrt(Math.max(0, variance));

  const fairnessScore = clampScore(
    100 - stdDev * 2.5 - mean * 0.4,
  );

  return {
    osmId: venue.osmId,
    name: venue.name,
    category: venue.category,
    address: venue.address,
    lat: venue.lat,
    lng: venue.lng,
    fairnessScore,
    meanDuration: round(medianSafe(mean), 1),
    stdDev: round(medianSafe(stdDev), 1),
    travelTimes,
    distanceFromCentroidKm: round(venue.distanceFromCentroidKm, 2),
  };
}

/**
 * Fair-Time Midpoint pipeline:
 * 1. arithmetic geographic centroid
 * 2. Overpass venue discovery within 2.5 km
 * 3. one batched OSRM Table request for every participant x venue pair
 * 4. fairness scoring by travel-time standard deviation + mean
 *
 * If OSRM is unavailable, durations fall back to Haversine distance with
 * mode-specific road factors and urban speeds. The result is always usable.
 */
export async function findFairMidpoint(
  input: FindFairMidpointInput,
): Promise<MidpointResult> {
  const {
    participants,
    category,
    travelMode,
    radiusMeters = DEFAULT_RADIUS_METERS,
    maxCandidates = DEFAULT_MAX_CANDIDATES,
    searchCenter,
    onProgress,
  } = input;

  const validParticipants = participants.filter(
    (participant) =>
      isValidCoordinate(participant.lat, participant.lng) &&
      typeof participant.id === 'string',
  );

  if (validParticipants.length < 2) {
    throw new MidpointError(
      'NOT_ENOUGH_PARTICIPANTS',
      'Butuh minimal 2 peserta yang sudah membagikan lokasi.',
    );
  }

  onProgress?.({
    step: 'centroid',
    message: 'Menghitung titik tengah peserta...',
  });

  const centroid = centroidOf(
    validParticipants.map((participant) => ({
      lat: participant.lat,
      lng: participant.lng,
    })),
  );

  if (!centroid) {
    throw new MidpointError(
      'INVALID_INPUT',
      'Lokasi peserta tidak valid. Minta peserta memperbarui pin mereka.',
    );
  }

  if (
    searchCenter &&
    !isValidCoordinate(searchCenter.lat, searchCenter.lng)
  ) {
    throw new MidpointError(
      'INVALID_INPUT',
      'Area pencarian tidak valid. Pilih area lain.',
    );
  }

  const discoveryCenter = searchCenter ?? centroid;

  onProgress?.({
    step: 'venues',
    message: searchCenter
      ? `Mencari venue dalam radius ${Math.round(
          radiusMeters / 1000,
        )} km dari area pilihan...`
      : `Mencari venue dalam radius ${Math.round(
          radiusMeters / 1000,
        )} km...`,
  });

  const limit = Math.min(20, Math.max(1, maxCandidates));
  const tagQuery = buildOverpassQuery(
    discoveryCenter,
    category,
    radiusMeters,
  );
  const tagPayload = await requestOverpass(tagQuery);
  let discovered = parseOverpassVenues(tagPayload, centroid, limit);

  // Tag search alone misses hangout spots that OSM labels as a restaurant,
  // attraction, or something else entirely. When it finds almost nothing, run
  // one extra name-based pass and merge the results.
  if (discovered.length < 3) {
    try {
      const namePayload = await requestOverpass(
        buildHangoutNameQuery(discoveryCenter, radiusMeters),
      );
      const merged: OverpassResponse = {
        elements: [
          ...(tagPayload.elements ?? []),
          ...(namePayload.elements ?? []),
        ],
      };
      const mergedVenues = parseOverpassVenues(merged, centroid, limit);
      if (mergedVenues.length > discovered.length) {
        discovered = mergedVenues;
      }
    } catch (error) {
      console.warn(
        '[Tikum] Hangout name search failed:',
        error instanceof Error ? error.message : error,
      );
    }
  }

  if (discovered.length === 0) {
    throw new MidpointError(
      'NO_VENUES_FOUND',
      searchCenter
        ? 'Tidak ada venue bernama di area yang dipilih. Coba area lain, atau tambah lewat pin.'
        : 'Tidak ada venue bernama di sekitar titik tengah. Coba pilih area lain, kategori lain, atau tambah lewat pin.',
    );
  }

  onProgress?.({
    step: 'routing',
    message: `Menghitung waktu tempuh ${validParticipants.length} peserta ke ${discovered.length} venue...`,
  });

  let matrix: OsrmMatrix | null = null;
  try {
    matrix = await requestOsrmMatrix(validParticipants, discovered, travelMode);
  } catch (error) {
    console.warn(
      '[Tikum] OSRM unavailable, using Haversine fallback:',
      error instanceof Error ? error.message : error,
    );
    matrix = null;
  }

  onProgress?.({
    step: 'scoring',
    message: 'Menilai keadilan waktu tempuh tiap venue...',
  });

  const { travelTimes, routingSource } = buildTravelTimes(
    validParticipants,
    discovered,
    matrix,
    travelMode,
  );

  const scored = discovered
    .map((venue, index) => ({
      ...scoreVenue(venue, travelTimes[index] ?? {}, validParticipants),
      rank: 0,
    }))
    .sort(
      (a, b) =>
        b.fairnessScore - a.fairnessScore ||
        a.meanDuration - b.meanDuration ||
        a.name.localeCompare(b.name),
    )
    .slice(0, MAX_RESULTS)
    .map((venue, index) => ({ ...venue, rank: index + 1 }));

  return {
    centroid,
    searchCenter: discoveryCenter,
    venues: scored,
    routingSource,
    discoveredCount: discovered.length,
  };
}

/**
 * Scores a place the host added by hand. The place does not need to exist in
 * OSM, so travel times and the fairness score are computed the same way as for
 * discovered venues, with the Haversine fallback when OSRM is unavailable.
 */
export async function scoreManualVenue(input: {
  participants: ReadyParticipant[];
  travelMode: TravelMode;
  centroid: LatLng;
  venue: {
    osmId: string;
    name: string;
    category: VenueCategory;
    address: string | null;
    lat: number;
    lng: number;
  };
}): Promise<ScoredVenue> {
  const { participants, travelMode, centroid, venue } = input;

  if (participants.length < 2) {
    throw new MidpointError(
      'NOT_ENOUGH_PARTICIPANTS',
      'Butuh minimal 2 peserta yang sudah membagikan lokasi.',
    );
  }

  if (!isValidCoordinate(venue.lat, venue.lng)) {
    throw new MidpointError(
      'INVALID_INPUT',
      'Koordinat venue tidak valid.',
    );
  }

  const discovered: DiscoveredVenue = {
    ...venue,
    distanceFromCentroidKm: haversineKm(centroid, {
      lat: venue.lat,
      lng: venue.lng,
    }),
  };

  let matrix: OsrmMatrix | null = null;
  try {
    matrix = await requestOsrmMatrix(participants, [discovered], travelMode);
  } catch (error) {
    console.warn(
      '[Tikum] OSRM unavailable for manual venue, using Haversine:',
      error instanceof Error ? error.message : error,
    );
  }

  const { travelTimes } = buildTravelTimes(
    participants,
    [discovered],
    matrix,
    travelMode,
  );

  return {
    ...scoreVenue(discovered, travelTimes[0] ?? {}, participants),
    rank: 1,
  };
}

export function googleMapsDirectionsUrl(
  venue: { lat: number; lng: number; name: string },
  travelMode: TravelMode,
): string {
  const mode =
    travelMode === 'foot'
      ? 'walking'
      : travelMode === 'bike'
        ? 'bicycling'
        : 'driving';

  const params = new URLSearchParams({
    api: '1',
    destination: `${venue.lat},${venue.lng}`,
    destination_place_id: '',
    travelmode: mode,
    dir_action: 'navigate',
  });

  return `https://www.google.com/maps/dir/?${params.toString()}`;
}

export function wazeDirectionsUrl(venue: {
  lat: number;
  lng: number;
}): string {
  return `https://waze.com/ul?ll=${venue.lat},${venue.lng}&navigate=yes`;
}
