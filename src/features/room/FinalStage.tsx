import { Alert, Linking, ScrollView, Share, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Avatar } from '@/components/ui/Avatar';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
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

  if (!selectedVenue) {
    return (
      <View className="flex-1 px-5 pt-4">
        <Card tone="quiet">
          <Text className="text-sm font-bold text-ink">
            Lokasi final belum tersedia
          </Text>
          <Text className="mt-1 text-xs leading-5 text-muted">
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
        paddingTop: 12,
        paddingBottom: insets.bottom + 34,
        gap: 14,
      }}
    >
      <Card tone="accent" className="overflow-hidden">
        <View className="flex-row items-start justify-between gap-3">
          <Badge variant="success" label="Lokasi final" dot />
          <ScoreBadge score={selectedVenue.fairness_score} large />
        </View>

        <Text className="mt-3 text-2xl font-black leading-8 tracking-tight text-ink">
          {selectedVenue.name}
        </Text>

        <View className="mt-2 flex-row items-center gap-2">
          <View className="flex-row items-center gap-1 rounded-full bg-white/5 px-2 py-1">
            <Ionicons
              name={VENUE_CATEGORY_ICONS[selectedVenue.category]}
              size={10}
              color="#94A3B8"
            />
            <Text className="text-[10px] font-bold text-muted">
              {VENUE_CATEGORY_LABELS[selectedVenue.category]}
            </Text>
          </View>
          <View className="flex-row items-center gap-1 rounded-full bg-white/5 px-2 py-1">
            <Ionicons
              name={TRAVEL_MODE_ICONS[room.travel_mode]}
              size={10}
              color="#94A3B8"
            />
            <Text className="text-[10px] font-bold text-muted">
              {TRAVEL_MODE_LABELS[room.travel_mode]}
            </Text>
          </View>
        </View>

        <View className="mt-3 flex-row items-start gap-2">
          <Ionicons
            name="location-outline"
            size={14}
            color="#94A3B8"
            style={{ marginTop: 1 }}
          />
          <Text className="flex-1 text-xs leading-5 text-muted">
            {selectedVenue.address ?? 'Alamat detail tidak tersedia di OSM.'}
          </Text>
        </View>

        <View className="mt-4 flex-row gap-2">
          <View className="flex-1 rounded-2xl border border-white/5 bg-background/30 px-3 py-2">
            <Text className="text-[9px] font-bold uppercase tracking-wide text-faint">
              Rata-rata
            </Text>
            <Text className="mt-0.5 text-sm font-extrabold text-ink">
              {formatDuration(selectedVenue.mean_duration ?? 0)}
            </Text>
          </View>
          <View className="flex-1 rounded-2xl border border-white/5 bg-background/30 px-3 py-2">
            <Text className="text-[9px] font-bold uppercase tracking-wide text-faint">
              Sebaran
            </Text>
            <Text className="mt-0.5 text-sm font-extrabold text-ink">
              ±{Math.round((selectedVenue.std_dev ?? 0) * 10) / 10} mnt
            </Text>
          </View>
          <View className="flex-1 rounded-2xl border border-white/5 bg-background/30 px-3 py-2">
            <Text className="text-[9px] font-bold uppercase tracking-wide text-faint">
              Suara
            </Text>
            <Text className="mt-0.5 text-sm font-extrabold text-ink">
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

      <Card tone="default">
        <View className="flex-row items-center gap-2">
          <Ionicons name="speedometer-outline" size={16} color="#94A3B8" />
          <Text className="text-sm font-extrabold text-ink">
            Perbandingan ETA
          </Text>
        </View>

        <Text className="mt-1 text-[11px] leading-4 text-muted">
          Estimasi waktu tempuh tiap peserta ke lokasi final.
        </Text>

        <View className="mt-2">
          {etaRows.length === 0 ? (
            <Text className="py-3 text-xs text-faint">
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
                  className={
                    index > 0
                      ? 'flex-row items-center gap-3 border-t border-white/5 py-3'
                      : 'flex-row items-center gap-3 py-3'
                  }
                >
                  <Avatar
                    name={row.participant.display_name}
                    color={row.participant.avatar_color}
                    size="sm"
                  />

                  <View className="flex-1">
                    <View className="flex-row items-center gap-1.5">
                      <Text
                        className="max-w-[130px] text-xs font-bold text-ink"
                        numberOfLines={1}
                      >
                        {row.participant.display_name}
                      </Text>
                      {isMe ? (
                        <Text className="text-[9px] font-black uppercase text-primary">
                          Kamu
                        </Text>
                      ) : null}
                      {index === 0 && etaRows.length > 1 ? (
                        <Badge variant="success" label="Tercepat" />
                      ) : null}
                    </View>
                    <View className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-white/5">
                      <View
                        className="h-full rounded-full bg-primary"
                        style={{ width: `${widthPercent}%` }}
                      />
                    </View>
                  </View>

                  <View className="items-end">
                    <Text className="text-xs font-extrabold text-ink">
                      {formatDuration(row.duration)}
                    </Text>
                    <Text className="text-[10px] text-faint">
                      {formatDistanceKm(row.distance)}
                    </Text>
                  </View>
                </View>
              );
            })
          )}
        </View>
      </Card>

      <View className="flex-row items-start gap-2 rounded-2xl bg-white/[0.03] px-3 py-3">
        <Ionicons
          name="time-outline"
          size={13}
          color="#64748B"
          style={{ marginTop: 1 }}
        />
        <View className="flex-1">
          <Text className="text-[11px] leading-4 text-faint">
            Room ini akan hilang otomatis beserta semua lokasi peserta.
          </Text>
          <Text className="mt-1 text-[10px] font-semibold text-muted">
            {formatExpiry(room.expires_at)}
          </Text>
        </View>
      </View>
    </ScrollView>
  );
}
