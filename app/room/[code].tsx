import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Alert,
  LayoutAnimation,
  Platform,
  Text,
  UIManager,
  View,
  useWindowDimensions,
} from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import * as Location from 'expo-location';
import { Ionicons } from '@expo/vector-icons';

import { IconButton } from '@/components/ui/Button';
import { MidpointProgressModal } from '@/components/ui/ProgressModal';
import { OsmMapView } from '@/components/OsmMapView';
import { FinalStage } from '@/features/room/FinalStage';
import { LobbyStage } from '@/features/room/LobbyStage';
import { RoomGate } from '@/features/room/RoomGate';
import { RoomHeader } from '@/features/room/RoomHeader';
import { VotingStage } from '@/features/room/VotingStage';
import { useEnsureRoomMembership } from '@/hooks/useEnsureRoomMembership';
import {
  useCastVoteMutation,
  useFinalizeRoomMutation,
  useRecalculateMidpointMutation,
  useUpdateLocationMutation,
} from '@/hooks/useRoomMutations';
import { useRoomData } from '@/hooks/useRoomData';
import { useRoomRealtime } from '@/hooks/useRoomRealtime';
import { useSessionStore } from '@/store/sessionStore';
import { useTheme } from '@/theme/ThemeProvider';
import { TABULAR, TYPE } from '@/theme/type';
import type {
  LatLng,
  RoomStatus,
} from '@/types/database';
import { hasLocation } from '@/types/database';
import { getErrorMessage } from '@/utils/errors';

if (Platform.OS === 'android') {
  UIManager.setLayoutAnimationEnabledExperimental?.(true);
}

const FALLBACK_POINT: LatLng = { lat: -6.2088, lng: 106.8456 };

function backOrHome() {
  if (router.canGoBack()) {
    router.back();
  } else {
    router.replace('/');
  }
}

export default function RoomScreen() {
  const params = useLocalSearchParams<{ code?: string | string[] }>();
  const rawCode = Array.isArray(params.code) ? params.code[0] : params.code;
  const code = (rawCode ?? '').trim().toUpperCase();

  const userId = useSessionStore((state) => state.userId);
  const displayName = useSessionStore((state) => state.displayName);
  const avatarColor = useSessionStore((state) => state.avatarColor);
  const { colors, mode } = useTheme();

  const { height } = useWindowDimensions();

  const membership = useEnsureRoomMembership({
    code,
    displayName,
    avatarColor,
    enabled: Boolean(userId),
  });

  const data = useRoomData(code, membership.status === 'ready');
  useRoomRealtime(data.room?.id, code);

  const [mapExpanded, setMapExpanded] = useState(false);
  const [pickerMode, setPickerMode] = useState(false);
  const [pickerCenter, setPickerCenter] = useState<LatLng | null>(null);
  const [locationError, setLocationError] = useState<string | null>(null);
  const [isGpsLocating, setIsGpsLocating] = useState(false);
  const [highlightSelection, setHighlightSelection] = useState<string | null>(
    null,
  );
  const [radiusKmInput, setRadiusKmInput] = useState('2.5');
  const previousStatusRef = useRef<RoomStatus | null>(null);

  const room = data.room;
  const participants = data.participants;
  const venues = data.venues;
  const votes = data.votes;

  const currentParticipant = useMemo(
    () =>
      participants.find((participant) => participant.user_id === userId) ??
      null,
    [participants, userId],
  );

  const readyParticipants = useMemo(
    () => participants.filter(hasLocation),
    [participants],
  );

  const selectedVenue = room?.selected_venue_id
    ? (venues.find((venue) => venue.id === room.selected_venue_id) ?? null)
    : null;

  const highlightedVenueId =
    room?.status === 'decided' && room.selected_venue_id
      ? room.selected_venue_id
      : highlightSelection &&
          venues.some((venue) => venue.id === highlightSelection)
        ? highlightSelection
        : (venues[0]?.id ?? null);

  const isHost = Boolean(room && userId && room.host_id === userId);

  const updateLocationMutation = useUpdateLocationMutation(
    room?.id ?? '',
    currentParticipant?.id ?? null,
  );
  const voteMutation = useCastVoteMutation(
    room?.id ?? '',
    currentParticipant?.id ?? null,
  );
  const midpointMutation = useRecalculateMidpointMutation({
    roomId: room?.id ?? '',
    code,
  });
  const finalizeMutation = useFinalizeRoomMutation({
    roomId: room?.id ?? '',
    code,
  });

  useEffect(() => {
    const status = room?.status;
    if (!status) return;

    if (previousStatusRef.current !== status) {
      const isFirstStatus = previousStatusRef.current === null;
      if (!isFirstStatus || status !== 'gathering') {
        setMapExpanded(status !== 'decided');
      }
      previousStatusRef.current = status;
    }
  }, [room?.status]);

  const toggleMap = () => {
    LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
    setMapExpanded((value) => !value);
  };

  const startPicker = () => {
    const seed =
      currentParticipant && hasLocation(currentParticipant)
        ? { lat: currentParticipant.lat, lng: currentParticipant.lng }
        : readyParticipants[0]
          ? { lat: readyParticipants[0].lat, lng: readyParticipants[0].lng }
          : FALLBACK_POINT;

    setPickerCenter(seed);
    setPickerMode(true);
    setMapExpanded(true);
    setLocationError(null);
  };

  const requestGps = async () => {
    if (!currentParticipant || !room) {
      setLocationError('Profil peserta belum siap. Coba lagi sebentar.');
      return;
    }

    setLocationError(null);
    setIsGpsLocating(true);

    try {
      const servicesEnabled = await Location.hasServicesEnabledAsync();
      if (!servicesEnabled) {
        setLocationError(
          'Layanan lokasi sedang mati. Aktifkan GPS di pengaturan HP.',
        );
        return;
      }

      const permission = await Location.requestForegroundPermissionsAsync();
      if (permission.status !== 'granted') {
        setLocationError(
          'Izin lokasi ditolak. Kamu tetap bisa memakai pin manual di peta.',
        );
        return;
      }

      const position = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.Balanced,
      });

      await updateLocationMutation.mutateAsync({
        lat: position.coords.latitude,
        lng: position.coords.longitude,
        label: 'GPS Saat Ini',
      });

      setPickerMode(false);
      setMapExpanded(false);
    } catch (error) {
      setLocationError(getErrorMessage(error));
    } finally {
      setIsGpsLocating(false);
    }
  };

  const confirmPicker = async () => {
    if (!currentParticipant) {
      setLocationError('Profil peserta belum siap. Coba lagi sebentar.');
      return;
    }

    if (!pickerCenter) {
      setLocationError('Geser peta dulu untuk menentukan pin.');
      return;
    }

    setLocationError(null);

    try {
      await updateLocationMutation.mutateAsync({
        lat: pickerCenter.lat,
        lng: pickerCenter.lng,
        label: 'Pin Manual',
      });
      setPickerMode(false);
      setMapExpanded(false);
    } catch (error) {
      setLocationError(getErrorMessage(error));
    }
  };

  const cancelPicker = () => {
    setPickerMode(false);
    setMapExpanded(false);
    setLocationError(null);
  };

  const findMidpoint = () => {
    if (!room) return;

    if (readyParticipants.length < 2) {
      Alert.alert(
        'Belum cukup peserta',
        'Butuh minimal 2 peserta yang sudah membagikan lokasi.',
      );
      return;
    }

    const normalized = radiusKmInput.trim().replace(',', '.');
    const radiusKm = Number(normalized);
    if (!Number.isFinite(radiusKm) || radiusKm < 0.5 || radiusKm > 10) {
      Alert.alert(
        'Radius tidak valid',
        'Isi radius antara 0,5 sampai 10 km.',
      );
      return;
    }

    midpointMutation.mutate(
      {
        category: room.category,
        travelMode: room.travel_mode,
        radiusMeters: Math.round(radiusKm * 1000),
      },
      {
        onError: (error) => {
          Alert.alert('Pencarian gagal', getErrorMessage(error));
        },
      },
    );
  };

  const castVote = (venueId: string) => {
    voteMutation.mutate(venueId, {
      onError: (error) => {
        Alert.alert('Gagal mengirim suara', getErrorMessage(error));
      },
    });
  };

  const finalize = (venueId: string) => {
    const venue = venues.find((item) => item.id === venueId);
    if (!venue) return;

    Alert.alert(
      'Kunci lokasi final?',
      `${venue.name} akan menjadi titik kumpul final. Setelah dikunci, voting berhenti.`,
      [
        { text: 'Batal', style: 'cancel' },
        {
          text: 'Kunci lokasi',
          onPress: () => {
            finalizeMutation.mutate(venueId, {
              onError: (error) => {
                Alert.alert('Gagal mengunci lokasi', getErrorMessage(error));
              },
            });
          },
        },
      ],
    );
  };

  const mapHeight = mapExpanded
    ? Math.min(Math.max(height * 0.62, 340), 620)
    : Math.max(230, height * 0.33);

  const locationBusy =
    isGpsLocating || updateLocationMutation.isPending;

  const votingVenueId = voteMutation.isPending
    ? voteMutation.variables ?? null
    : null;

  if (!userId) {
    return (
      <RoomGate
        code={code}
        title="Menyiapkan sesi"
        message="Sesi tamu kamu sedang disiapkan. Tunggu sebentar."
        loading
        onBack={backOrHome}
      />
    );
  }

  if (displayName.trim().length === 0) {
    return (
      <RoomGate
        code={code}
        title="Atur nama dulu"
        message="Buka beranda, isi nama tampilan, lalu masuk lagi dengan kode room ini."
        onBack={backOrHome}
      />
    );
  }

  if (membership.status === 'loading' || membership.status === 'idle') {
    return (
      <RoomGate
        code={code}
        title="Masuk ke room"
        message="Mendaftarkan kamu sebagai peserta..."
        loading
        onBack={backOrHome}
      />
    );
  }

  if (membership.status === 'error') {
    return (
      <RoomGate
        code={code}
        title="Tidak bisa masuk room"
        message={getErrorMessage(membership.error)}
        onBack={backOrHome}
        onRetry={membership.retry}
      />
    );
  }

  if (data.roomQuery.isError) {
    return (
      <RoomGate
        code={code}
        title="Room tidak bisa dimuat"
        message={getErrorMessage(data.roomQuery.error)}
        onBack={backOrHome}
        onRetry={() => void data.refetchAll()}
      />
    );
  }

  if (data.isInitialLoading || !room) {
    return (
      <RoomGate
        code={code}
        title="Memuat room"
        message="Menyinkronkan peserta, venue, dan suara..."
        loading
        onBack={backOrHome}
      />
    );
  }

  const mapVenues = room.status === 'gathering' ? [] : venues;
  const mapStatusLabel = pickerMode
    ? 'Atur pin manual'
    : room.status === 'gathering'
      ? 'Lobby'
      : room.status === 'voting'
        ? 'Rekomendasi'
        : 'Lokasi final';

  return (
    <View style={{ backgroundColor: colors.bg }} className="flex-1">
      <RoomHeader room={room} fallbackCode={code} onBack={backOrHome} />

      <View style={{ height: mapHeight }} className="relative">
        <OsmMapView
          participants={participants}
          venues={mapVenues}
          highlightedVenueId={highlightedVenueId}
          pickerMode={pickerMode}
          pickerCenter={pickerCenter}
          onPickerCenterChange={setPickerCenter}
          onVenuePress={
            room.status === 'voting' ? setHighlightSelection : undefined
          }
          palette={colors}
          mode={mode}
        />

        <View className="absolute left-4 top-3">
          <View
            style={{
              backgroundColor: colors.overlay,
              borderColor: colors.line,
            }}
            className="flex-row items-center gap-1.5 rounded-lg border px-2.5 py-1"
          >
            <View
              style={{
                backgroundColor: pickerMode ? colors.warning : colors.accent,
              }}
              className="h-1.5 w-1.5 rounded-full"
            />
            <Text
              style={[{ color: colors.ink }, TYPE.label]}
            >
              {mapStatusLabel}
            </Text>
          </View>
        </View>

        <View className="absolute right-4 top-3 flex-row gap-2">
          <IconButton
            icon={mapExpanded ? 'contract-outline' : 'expand-outline'}
            accessibilityLabel={
              mapExpanded ? 'Perkecil peta' : 'Perbesar peta'
            }
            onPress={toggleMap}
          />
        </View>

        {pickerMode && pickerCenter ? (
          <View className="absolute bottom-7 left-4 right-4 flex-row items-center justify-center">
            <View
              style={{
                backgroundColor: colors.overlay,
                borderColor: colors.accentBorder,
              }}
              className="flex-row items-center gap-1.5 rounded-lg border px-2.5 py-1.5"
            >
              <Ionicons name="pin" size={11} color={colors.accent} />
              <Text
                style={[{ color: colors.ink }, TYPE.label, TABULAR]}
              >
                {pickerCenter.lat.toFixed(5)}, {pickerCenter.lng.toFixed(5)}
              </Text>
            </View>
          </View>
        ) : null}
      </View>

      <View
        style={{ backgroundColor: colors.bg, borderColor: colors.line }}
        className="flex-1 -mt-4 overflow-hidden rounded-t-2xl border-t"
      >
        {room.status === 'gathering' ? (
          <LobbyStage
            room={room}
            participants={participants}
            currentParticipant={currentParticipant}
            isHost={isHost}
            pickerMode={pickerMode}
            pickerCenter={pickerCenter}
            isLocationBusy={locationBusy}
            locationError={locationError}
            onUseGps={() => void requestGps()}
            onStartPicker={startPicker}
            onCancelPicker={cancelPicker}
            onConfirmPicker={() => void confirmPicker()}
            onFindMidpoint={findMidpoint}
            isFinding={midpointMutation.isPending}
            radiusKmInput={radiusKmInput}
            onRadiusKmInputChange={setRadiusKmInput}
          />
        ) : room.status === 'voting' ? (
          <VotingStage
            room={room}
            participants={participants}
            venues={venues}
            votes={votes}
            currentParticipant={currentParticipant}
            isHost={isHost}
            highlightedVenueId={highlightedVenueId}
            onHighlight={setHighlightSelection}
            onVote={castVote}
            votingVenueId={votingVenueId}
            isVoting={voteMutation.isPending}
            onFinalize={finalize}
            isFinalizing={finalizeMutation.isPending}
          />
        ) : (
          <FinalStage
            room={room}
            participants={participants}
            votes={votes}
            selectedVenue={selectedVenue}
            currentParticipantId={currentParticipant?.id ?? null}
          />
        )}
      </View>

      <MidpointProgressModal
        visible={midpointMutation.isPending}
        progress={midpointMutation.progress}
      />
    </View>
  );
}
