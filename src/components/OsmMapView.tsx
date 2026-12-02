import { useEffect, useMemo, useRef, useState } from 'react';
import { Platform, StyleSheet, Text, View } from 'react-native';
import MapView, {
  Marker,
  Polyline,
  UrlTile,
  type Region,
} from 'react-native-maps';

import type {
  LatLng,
  Participant,
  VenueCandidate,
} from '@/types/database';
import { hasLocation } from '@/types/database';
import { contrastText, initialsOf } from '@/utils/color';
import {
  defaultMapRegion,
  formatDistanceKm,
  formatDuration,
} from '@/utils/geo';
import { cn } from '@/utils/cn';

const OSM_TILE_URL =
  process.env.EXPO_PUBLIC_OSM_TILE_URL ??
  'https://tile.openstreetmap.org/{z}/{x}/{y}.png';

interface OsmMapViewProps {
  participants: Participant[];
  venues?: VenueCandidate[];
  highlightedVenueId?: string | null;
  pickerMode?: boolean;
  pickerCenter?: LatLng | null;
  onPickerCenterChange?: (point: LatLng) => void;
  onVenuePress?: (venueId: string) => void;
}

function regionFromPoint(point: LatLng): Region {
  return {
    latitude: point.lat,
    longitude: point.lng,
    latitudeDelta: 0.025,
    longitudeDelta: 0.025,
  };
}

export function OsmMapView({
  participants,
  venues = [],
  highlightedVenueId = null,
  pickerMode = false,
  pickerCenter = null,
  onPickerCenterChange,
  onVenuePress,
}: OsmMapViewProps) {
  const mapRef = useRef<MapView | null>(null);
  const previousPickerModeRef = useRef(false);
  const [mapReady, setMapReady] = useState(false);

  const readyParticipants = useMemo(
    () => participants.filter(hasLocation),
    [participants],
  );

  const highlightedVenue = useMemo(
    () => venues.find((venue) => venue.id === highlightedVenueId) ?? null,
    [venues, highlightedVenueId],
  );

  const [initialRegion] = useState<Region>(() =>
    readyParticipants[0]
      ? regionFromPoint({
          lat: readyParticipants[0].lat,
          lng: readyParticipants[0].lng,
        })
      : defaultMapRegion(),
  );

  const fitSignature = useMemo(
    () =>
      [
        readyParticipants.map((participant) => participant.id).join(','),
        venues.map((venue) => venue.id).join(','),
      ].join('|'),
    [readyParticipants, venues],
  );

  useEffect(() => {
    if (!mapReady || pickerMode) return;

    const coordinates = [
      ...readyParticipants.map((participant) => ({
        latitude: participant.lat,
        longitude: participant.lng,
      })),
      ...venues.map((venue) => ({
        latitude: venue.lat,
        longitude: venue.lng,
      })),
    ];

    if (coordinates.length === 0) return;

    const timer = setTimeout(() => {
      if (coordinates.length === 1) {
        const only = coordinates[0]!;
        mapRef.current?.animateToRegion(
          {
            latitude: only.latitude,
            longitude: only.longitude,
            latitudeDelta: 0.02,
            longitudeDelta: 0.02,
          },
          450,
        );
        return;
      }

      mapRef.current?.fitToCoordinates(coordinates, {
        edgePadding: { top: 64, right: 56, bottom: 64, left: 56 },
        animated: true,
      });
    }, 350);

    return () => clearTimeout(timer);
    // The signature intentionally focuses the map only when the set of pins
    // changes, not on every GPS jitter.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mapReady, pickerMode, fitSignature]);

  // Seed the picker on the previous/known location the moment the mode opens.
  // Later region changes flow out through `onPickerCenterChange`; this effect
  // must not re-animate on those updates, hence the previous-mode ref.
  useEffect(() => {
    const justOpened = pickerMode && !previousPickerModeRef.current;
    previousPickerModeRef.current = pickerMode;

    if (!mapReady || !justOpened) return;

    const seed =
      pickerCenter ??
      (readyParticipants[0]
        ? {
            lat: readyParticipants[0].lat,
            lng: readyParticipants[0].lng,
          }
        : null);

    if (seed) {
      mapRef.current?.animateToRegion(regionFromPoint(seed), 350);
    }
  }, [mapReady, pickerMode, pickerCenter, readyParticipants]);

  return (
    <View className="flex-1 overflow-hidden bg-surfaceAlt">
      <MapView
        ref={mapRef}
        style={StyleSheet.absoluteFill}
        initialRegion={initialRegion}
        mapType={Platform.OS === 'android' ? 'none' : 'standard'}
        showsCompass={false}
        showsScale={false}
        showsBuildings={false}
        showsPointsOfInterests={false}
        showsUserLocation={false}
        showsMyLocationButton={false}
        toolbarEnabled={false}
        pitchEnabled={false}
        rotateEnabled={false}
        moveOnMarkerPress={false}
        onMapReady={() => setMapReady(true)}
        onRegionChangeComplete={(region) => {
          if (!pickerMode) return;
          onPickerCenterChange?.({
            lat: region.latitude,
            lng: region.longitude,
          });
        }}
      >
        <UrlTile
          urlTemplate={OSM_TILE_URL}
          maximumZ={19}
          minimumZ={2}
          flipY={false}
          zIndex={0}
        />

        {!pickerMode
          ? venues.map((venue, index) => {
              const highlighted = venue.id === highlightedVenueId;
              const rank = venue.rank > 0 ? venue.rank : index + 1;

              return (
                <Marker
                  key={venue.id}
                  coordinate={{ latitude: venue.lat, longitude: venue.lng }}
                  title={`${rank}. ${venue.name}`}
                  description={`${formatDuration(
                    venue.mean_duration ?? 0,
                  )} rata-rata • ${formatDistanceKm(
                    venue.travel_times[
                      readyParticipants[0]?.id ?? ''
                    ]?.distance_km ?? 0,
                  )}`}
                  zIndex={highlighted ? 20 : 10}
                  onPress={() => onVenuePress?.(venue.id)}
                >
                  <View className="items-center">
                    <View
                      className={cn(
                        'h-10 w-10 items-center justify-center rounded-full border-2',
                        highlighted
                          ? 'border-amber bg-amber'
                          : 'border-white bg-primary',
                      )}
                      style={{
                        shadowColor: '#000000',
                        shadowOpacity: 0.35,
                        shadowRadius: 5,
                        shadowOffset: { width: 0, height: 2 },
                        elevation: 5,
                      }}
                    >
                      <Text className="text-sm font-extrabold text-slate-950">
                        {rank}
                      </Text>
                    </View>
                    <View className="mt-1 rounded-full border border-white/10 bg-background/95 px-2 py-0.5">
                      <Text className="text-[9px] font-extrabold text-primary">
                        {Math.round(venue.fairness_score)}%
                      </Text>
                    </View>
                  </View>
                </Marker>
              );
            })
          : null}

        {readyParticipants.map((participant) => (
          <Marker
            key={participant.id}
            coordinate={{
              latitude: participant.lat,
              longitude: participant.lng,
            }}
            title={participant.display_name}
            description={
              participant.location_label ?? 'Lokasi dibagikan'
            }
            anchor={{ x: 0.5, y: 0.5 }}
            zIndex={5}
          >
            <View className="items-center">
              <View
                className="h-10 w-10 items-center justify-center rounded-full border-2 border-background"
                style={{
                  backgroundColor: participant.avatar_color,
                  shadowColor: '#000000',
                  shadowOpacity: 0.35,
                  shadowRadius: 5,
                  shadowOffset: { width: 0, height: 2 },
                  elevation: 4,
                }}
              >
                <Text
                  className="text-[11px] font-extrabold"
                  style={{ color: contrastText(participant.avatar_color) }}
                >
                  {initialsOf(participant.display_name)}
                </Text>
              </View>
              <View className="mt-1 max-w-[92px] rounded-full border border-white/10 bg-background/95 px-2 py-0.5">
                <Text
                  className="text-[9px] font-bold text-ink"
                  numberOfLines={1}
                >
                  {participant.display_name.split(/\s+/)[0]}
                </Text>
              </View>
            </View>
          </Marker>
        ))}

        {!pickerMode && highlightedVenue
          ? readyParticipants.map((participant) => (
              <Polyline
                key={`line-${highlightedVenue.id}-${participant.id}`}
                coordinates={[
                  {
                    latitude: participant.lat,
                    longitude: participant.lng,
                  },
                  {
                    latitude: highlightedVenue.lat,
                    longitude: highlightedVenue.lng,
                  },
                ]}
                strokeColor="rgba(16, 185, 129, 0.55)"
                strokeWidth={2}
                lineDashPattern={[6, 6]}
                zIndex={1}
              />
            ))
          : null}
      </MapView>

      {pickerMode ? (
        <View
          pointerEvents="none"
          className="absolute inset-0 items-center justify-center"
        >
          <View className="items-center">
            <View
              className="h-14 w-14 items-center justify-center rounded-full border-2 border-primary bg-background/40"
              style={{
                shadowColor: '#10B981',
                shadowOpacity: 0.45,
                shadowRadius: 8,
                shadowOffset: { width: 0, height: 0 },
                elevation: 6,
              }}
            >
              <View className="h-2.5 w-2.5 rounded-full bg-primary" />
            </View>
            <View className="mt-3 rounded-full border border-white/10 bg-background/95 px-3 py-1">
              <Text className="text-[10px] font-bold text-ink">
                Geser peta untuk atur pin
              </Text>
            </View>
          </View>
        </View>
      ) : null}

      <View
        pointerEvents="none"
        className="absolute bottom-2 left-2 rounded bg-background/80 px-1.5 py-0.5"
      >
        <Text className="text-[8px] font-medium text-muted">
          © OpenStreetMap contributors
        </Text>
      </View>
    </View>
  );
}
