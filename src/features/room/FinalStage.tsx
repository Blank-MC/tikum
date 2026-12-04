import { Alert, Linking, ScrollView, Share, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Avatar } from '@/components/ui/Avatar';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Crosshair } from '@/components/ui/Crosshair';
import { ScoreBadge } from '@/components/ui/ScoreBadge';
import {
  TRAVEL_MODE_ICONS,
  TRAVEL_MODE_LABELS,
  VENUE_CATEGORY_ICONS,
  VENUE_CATEGORY_LABELS,
} from '@/constants/labels';
import {
  googleMapsDirectionsUrl,
  wazeDirectionsUrl,
} from '@/services/midpointService';
import { useTheme } from '@/theme/ThemeProvider';
import { TABULAR, TYPE } from '@/theme/type';
import type {
  Participant,
  Room,
  VenueCandidate,
  Vote,
} from '@/types/database';
import { formatDistanceKm, formatDuration } from '@/utils/geo';
import { formatExpiry } from '@/utils/time';

interface FinalStageProps {
  room: Room;
  participants: Participant[];
  votes: Vote[];
  selectedVenue: VenueCandidate | null;
  currentParticipantId: string | null;
}

export function FinalStage({
  room,
  participants,
  votes,
  selectedVenue,
  currentParticipantId,
}: FinalStageProps) {
  const insets = useSafeAreaInsets();
  const { colors } = useTheme();

  if (!selectedVenue) {
    return (
      <View className="flex-1 px-5 pt-4">
        <Card tone="quiet">
          <Text style={[{ color: colors.ink }, TYPE.subheading]}>
            Lokasi final belum tersedia
          </Text>
          <Text
            style={[{ color: colors.muted }, TYPE.small]}
            className="mt-1"
          >
            Host sudah mengunci room, tetapi detail venue tidak bisa dimuat.
            Minta host membuka ulang room.
          </Text>
        </Card>
      </View>
    );
  }

  const voteCount = votes.filter(
    (vote) => vote.venue_id === selectedVenue.id,
  ).length;

  const etaRows: {
    participant: Participant;
    duration: number;
    distance: number;
  }[] = [];

  for (const participant of participants) {
    const time = selectedVenue.travel_times[participant.id];
    if (time) {
      etaRows.push({
        participant,
        duration: time.duration_minutes,
        distance: time.distance_km,
      });
    }
  }

  etaRows.sort((a, b) => a.duration - b.duration);
  const maxDuration = Math.max(1, ...etaRows.map((row) => row.duration));

  const googleUrl = googleMapsDirectionsUrl(selectedVenue, room.travel_mode);
  const wazeUrl = wazeDirectionsUrl(selectedVenue);

  const openUrl = async (url: string) => {
    try {
      await Linking.openURL(url);
    } catch {
      Alert.alert(
        'Tidak bisa membuka aplikasi',
        'Salin alamat venue secara manual atau coba lagi.',
      );
    }
  };

  const shareMeetup = async () => {
    await Share.share({
      title: `Lokasi final: ${selectedVenue.name}`,
      message: `Titik kumpul final "${room.title}" sudah dikunci!\n\n${selectedVenue.name}\n${selectedVenue.address ?? ''}\n\nGoogle Maps: ${googleUrl}\nWaze: ${wazeUrl}`,
    });
  };

  return (
    <ScrollView
      className="flex-1"
      showsVerticalScrollIndicator={false}
      contentContainerStyle={{
        paddingHorizontal: 20,
        paddingTop: 16,
        paddingBottom: insets.bottom + 34,
        gap: 16,
      }}
    >
      <Card tone="accent" className="gap-3">
        <View className="flex-row items-start justify-between gap-3">
          <View className="flex-row items-center gap-2">
            <View
              style={{ backgroundColor: colors.success }}
              className="h-1.5 w-1.5 rounded-full"
            />
            <Text
              style={[{ color: colors.success }, TYPE.label]}
            >
              Lokasi final
            </Text>
          </View>
          <ScoreBadge score={selectedVenue.fairness_score} large />
        </View>

        <View className="flex-row items-start justify-between gap-3">
          <Text
            style={[{ color: colors.ink }, TYPE.title]}
            className="flex-1"
          >
            {selectedVenue.name}
          </Text>
          <Crosshair size={20} color={colors.accent} opacity={0.7} />
        </View>

        <View className="flex-row flex-wrap items-center gap-x-3 gap-y-1">
          <View className="flex-row items-center gap-1">
            <Ionicons
              name={VENUE_CATEGORY_ICONS[selectedVenue.category]}
              size={12}
              color={colors.faint}
            />
            <Text style={[{ color: colors.muted }, TYPE.label]}>
              {VENUE_CATEGORY_LABELS[selectedVenue.category]}
            </Text>
          </View>
          <Text style={[{ color: colors.faint }, TYPE.label]}>
            ·
          </Text>
          <View className="flex-row items-center gap-1">
            <Ionicons
              name={TRAVEL_MODE_ICONS[room.travel_mode]}
              size={12}
              color={colors.faint}
            />
            <Text style={[{ color: colors.muted }, TYPE.label]}>
              {TRAVEL_MODE_LABELS[room.travel_mode]}
            </Text>
          </View>
        </View>

        <View className="flex-row items-start gap-2">
          <Ionicons
            name="location-outline"
            size={13}
            color={colors.faint}
            style={{ marginTop: 2 }}
          />
          <Text
            style={[{ color: colors.muted }, TYPE.small]}
            className="flex-1"
          >
            {selectedVenue.address ?? 'Alamat detail tidak tersedia di OSM.'}
          </Text>
        </View>

        <View
          style={{ borderColor: colors.accentBorder }}
          className="flex-row gap-3 border-t pt-3"
        >
          <View className="flex-1">
            <Text style={[{ color: colors.muted }, TYPE.label]}>
              Rata-rata
            </Text>
            <Text
              style={[
                TYPE.small,
                { color: colors.ink, fontWeight: '600' as const },
                TABULAR,
              ]}
              className="mt-0.5"
            >
              {formatDuration(selectedVenue.mean_duration ?? 0)}
            </Text>
          </View>
          <View className="flex-1">
            <Text style={[{ color: colors.muted }, TYPE.label]}>
              Sebaran
            </Text>
            <Text
              style={[
                TYPE.small,
                { color: colors.ink, fontWeight: '600' as const },
                TABULAR,
              ]}
              className="mt-0.5"
            >
              ±{Math.round((selectedVenue.std_dev ?? 0) * 10) / 10} mnt
            </Text>
          </View>
          <View className="flex-1">
            <Text style={[{ color: colors.muted }, TYPE.label]}>
              Suara
            </Text>
            <Text
              style={[
                TYPE.small,
                { color: colors.ink, fontWeight: '600' as const },
                TABULAR,
              ]}
              className="mt-0.5"
            >
              {voteCount}
            </Text>
          </View>
        </View>
      </Card>

      <View className="gap-2">
        <Button
          label="Buka di Google Maps"
          icon="navigate"
          size="lg"
          onPress={() => void openUrl(googleUrl)}
        />
        <Button
          label="Buka di Waze"
          icon="car-outline"
          variant="secondary"
          size="lg"
          onPress={() => void openUrl(wazeUrl)}
        />
        <Button
          label="Bagikan detail meetup"
          icon="share-social-outline"
          variant="ghost"
          size="sm"
          onPress={() => void shareMeetup()}
        />
      </View>

      <Card tone="plain">
        <Text
          style={[{ color: colors.ink }, TYPE.subheading]}
        >
          Perbandingan ETA
        </Text>
        <Text
          style={[{ color: colors.muted }, TYPE.label]}
          className="mt-1"
        >
          Estimasi waktu tempuh tiap peserta ke lokasi final.
        </Text>

        <View className="mt-2">
          {etaRows.length === 0 ? (
            <Text
              style={[{ color: colors.faint }, TYPE.small]}
              className="py-3"
            >
              Data waktu tempuh tidak tersedia.
            </Text>
          ) : (
            etaRows.map((row, index) => {
              const isMe = row.participant.id === currentParticipantId;
              const widthPercent = Math.max(
                8,
                Math.round((row.duration / maxDuration) * 100),
              );

              return (
                <View
                  key={row.participant.id}
                  style={{
                    borderColor: colors.line,
                    borderTopWidth: index > 0 ? 1 : 0,
                  }}
                  className="flex-row items-center gap-3 py-3"
                >
                  <Avatar
                    name={row.participant.display_name}
                    color={row.participant.avatar_color}
                    size="sm"
                  />

                  <View className="flex-1">
                    <View className="flex-row items-center gap-1.5">
                      <Text
                        style={[
                          TYPE.small,
                          { color: colors.ink, fontWeight: '500' as const },
                        ]}
                        className="max-w-[130px]"
                        numberOfLines={1}
                      >
                        {row.participant.display_name}
                      </Text>
                      {isMe ? (
                        <Text
                          style={[{ color: colors.accent }, TYPE.micro]}
                        >
                          Kamu
                        </Text>
                      ) : null}
                      {index === 0 && etaRows.length > 1 ? (
                        <Text
                          style={[{ color: colors.success }, TYPE.micro]}
                        >
                          Tercepat
                        </Text>
                      ) : null}
                    </View>
                    <View
                      style={{ backgroundColor: colors.surfaceAlt }}
                      className="mt-1.5 h-1 overflow-hidden rounded-full"
                    >
                      <View
                        style={{
                          width: `${widthPercent}%`,
                          backgroundColor: colors.accent,
                        }}
                        className="h-full rounded-full"
                      />
                    </View>
                  </View>

                  <View className="items-end">
                    <Text
                      style={[
                        TYPE.small,
                        { color: colors.ink, fontWeight: '600' as const },
                        TABULAR,
                      ]}
                    >
                      {formatDuration(row.duration)}
                    </Text>
                    <Text
                      style={[{ color: colors.faint }, TYPE.micro, TABULAR]}
                    >
                      {formatDistanceKm(row.distance)}
                    </Text>
                  </View>
                </View>
              );
            })
          )}
        </View>
      </Card>

      <View className="flex-row items-start gap-2 px-1">
        <Ionicons
          name="time-outline"
          size={12}
          color={colors.faint}
          style={{ marginTop: 2 }}
        />
        <View className="flex-1">
          <Text
            style={[{ color: colors.faint }, TYPE.small]}
          >
            Room ini akan hilang otomatis beserta semua lokasi peserta.
          </Text>
          <Text
            style={[{ color: colors.muted }, TYPE.micro]}
            className="mt-1"
          >
            {formatExpiry(room.expires_at)}
          </Text>
        </View>
      </View>
    </ScrollView>
  );
}
