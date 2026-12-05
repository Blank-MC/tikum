import {
  Pressable,
  ScrollView,
  Text,
  View,
  useWindowDimensions,
} from 'react-native';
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
  VENUE_CATEGORY_LABELS,
} from '@/constants/labels';
import { useTheme } from '@/theme/ThemeProvider';
import { TABULAR, TYPE } from '@/theme/type';
import type {
  Participant,
  Room,
  TravelTimeEntry,
  VenueCandidate,
  Vote,
} from '@/types/database';
import { formatDistanceKm, formatDuration } from '@/utils/geo';
import { tallyVotes, votersFor } from '@/utils/voting';

interface VotingStageProps {
  room: Room;
  participants: Participant[];
  venues: VenueCandidate[];
  votes: Vote[];
  currentParticipant: Participant | null;
  isHost: boolean;
  highlightedVenueId: string | null;
  onHighlight: (venueId: string) => void;
  onVote: (venueId: string) => void;
  votingVenueId: string | null;
  isVoting: boolean;
  onFinalize: (venueId: string) => void;
  isFinalizing: boolean;
  onOpenVenueSearch: () => void;
  onStartVenuePin: () => void;
  isAddingVenue: boolean;
  selectedAreaLabel: string | null;
  onOpenAreaSearch: () => void;
}

function Stat({ label, value }: { label: string; value: string }) {
  const { colors } = useTheme();

  return (
    <View className="flex-1">
      <Text style={[{ color: colors.muted }, TYPE.label]}>
        {label}
      </Text>
      <Text
        style={[
          TYPE.small,
          { color: colors.ink, fontWeight: '600' as const },
          TABULAR,
        ]}
        className="mt-0.5"
      >
        {value}
      </Text>
    </View>
  );
}

export function VotingStage({
  room,
  participants,
  venues,
  votes,
  currentParticipant,
  isHost,
  highlightedVenueId,
  onHighlight,
  onVote,
  votingVenueId,
  isVoting,
  onFinalize,
  isFinalizing,
  onOpenVenueSearch,
  onStartVenuePin,
  isAddingVenue,
  selectedAreaLabel,
  onOpenAreaSearch,
}: VotingStageProps) {
  const insets = useSafeAreaInsets();
  const { colors } = useTheme();
  const { width } = useWindowDimensions();
  const cardWidth = Math.min(Math.max(width - 56, 280), 380);

  const tallies = tallyVotes(venues, votes);
  const leader = tallies[0] ?? null;
  const myVote = currentParticipant
    ? votes.find((vote) => vote.participant_id === currentParticipant.id)
    : null;

  return (
    <ScrollView
      className="flex-1"
      showsVerticalScrollIndicator={false}
      contentContainerStyle={{
        paddingTop: 16,
        paddingBottom: insets.bottom + 32,
        gap: 16,
      }}
    >
      <View className="px-5">
        <Text style={[{ color: colors.muted }, TYPE.label]}>
          Rekomendasi
        </Text>
        <Text
          style={[{ color: colors.ink }, TYPE.title]}
          className="mt-1"
        >
          Pilih yang paling adil
        </Text>
        <Text
          style={[{ color: colors.muted }, TYPE.small]}
          className="mt-2"
        >
          Skor dihitung dari sebaran waktu tempuh semua peserta. Ketuk kartu
          untuk melihat garis rute di peta.
        </Text>

        <View
          style={{ borderColor: colors.line }}
          className="mt-4 flex-row gap-3 border-y py-3"
        >
          <Stat label="Peserta" value={String(participants.length)} />
          <Stat label="Suara masuk" value={String(votes.length)} />
          <View className="flex-1">
            <Text style={[{ color: colors.muted }, TYPE.label]}>
              Mode
            </Text>
            <View className="mt-0.5 flex-row items-center gap-1.5">
              <Ionicons
                name={TRAVEL_MODE_ICONS[room.travel_mode]}
                size={12}
                color={colors.faint}
              />
              <Text
                style={[
                  TYPE.small,
                  { color: colors.ink, fontWeight: '600' as const },
                ]}
              >
                {TRAVEL_MODE_LABELS[room.travel_mode]}
              </Text>
            </View>
          </View>
        </View>
      </View>

      {isHost ? (
        <View className="px-5">
          <Card tone="quiet" className="gap-3">
            <View>
              <Text style={[{ color: colors.ink }, TYPE.subheading]}>
                Venue belum ada di daftar?
              </Text>
              <Text
                style={[{ color: colors.muted }, TYPE.label]}
                className="mt-1"
              >
                Cari nama tempat atau taruh pin sendiri. Waktu tempuh semua
                peserta tetap dihitung, lalu daftar venue diperbarui.
              </Text>
            </View>
            <View className="flex-row gap-2">
              <Button
                label="Cari venue"
                icon="search"
                variant="secondary"
                size="sm"
                fullWidth={false}
                className="flex-1"
                disabled={isAddingVenue}
                onPress={onOpenVenueSearch}
              />
              <Button
                label="Lewat pin"
                icon="pin-outline"
                variant="outline"
                size="sm"
                fullWidth={false}
                className="flex-1"
                disabled={isAddingVenue}
                onPress={onStartVenuePin}
              />
            </View>
          </Card>
        </View>
      ) : null}

      {isHost ? (
        <View className="px-5">
          <Card
            tone={venues.length < 3 ? 'accent' : 'quiet'}
            className="gap-3"
          >
            <View className="flex-row items-start justify-between gap-3">
              <View className="flex-1">
                <Text style={[{ color: colors.ink }, TYPE.subheading]}>
                  Cari di area lain
                </Text>
                <Text
                  style={[{ color: colors.muted }, TYPE.label]}
                  className="mt-1"
                >
                  {selectedAreaLabel
                    ? `Pusat pencarian: ${selectedAreaLabel}. Venue tetap dinilai dari waktu tempuh semua peserta.`
                    : venues.length < 3
                      ? 'Venue di sekitar titik tengah masih tipis. Pindahkan pusat pencarian ke area lain, misalnya Jaksel atau Menteng.'
                      : 'Kalau area di sekitar titik tengah kurang cocok, pindahkan pusat pencarian tanpa mengubah skor keadilan.'}
                </Text>
              </View>
              <Ionicons
                name="navigate-outline"
                size={20}
                color={colors.accent}
                style={{ marginTop: 1 }}
              />
            </View>

            <Button
              label={selectedAreaLabel ? 'Ganti area' : 'Pilih area'}
              icon="map-outline"
              variant={venues.length < 3 ? 'primary' : 'secondary'}
              size="sm"
              fullWidth={false}
              disabled={isAddingVenue}
              onPress={onOpenAreaSearch}
            />
          </Card>
        </View>
      ) : null}

      {tallies.length === 0 ? (
        <View className="px-5">
          <Card tone="quiet">
            <Text style={[{ color: colors.ink }, TYPE.subheading]}>
              Belum ada venue
            </Text>
            <Text
              style={[{ color: colors.muted }, TYPE.small]}
              className="mt-1"
            >
              Hasil titik tengah belum tersedia. Minta host menghitung ulang.
            </Text>
          </Card>
        </View>
      ) : (
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          decelerationRate="fast"
          snapToInterval={cardWidth + 12}
          contentContainerStyle={{
            paddingHorizontal: 20,
            paddingBottom: 4,
            gap: 12,
          }}
        >
          {tallies.map((tally, index) => {
            const venue = tally.venue;
            const highlighted = venue.id === highlightedVenueId;
            const myVoteHere = myVote?.venue_id === venue.id;
            const voters = votersFor(tally, participants);
            const rank = venue.rank > 0 ? venue.rank : index + 1;
            const firstParticipantId = participants[0]?.id;
            const firstDistance = firstParticipantId
              ? venue.travel_times[firstParticipantId]?.distance_km
              : undefined;

            const etaRows = participants
              .map((participant) => ({
                participant,
                time: venue.travel_times[participant.id],
              }))
              .filter(
                (
                  row,
                ): row is {
                  participant: Participant;
                  time: TravelTimeEntry;
                } => row.time !== undefined,
              )
              .sort(
                (a, b) =>
                  a.time.duration_minutes - b.time.duration_minutes,
              );

            return (
              <Pressable
                key={venue.id}
                accessibilityRole="button"
                accessibilityLabel={`Venue ${venue.name}, skor ${Math.round(
                  venue.fairness_score,
                )} persen adil`}
                onPress={() => onHighlight(venue.id)}
                style={{ width: cardWidth }}
                className="active:opacity-90"
              >
                <Card
                  padded={false}
                  style={{
                    borderColor: highlighted ? colors.accent : colors.line,
                  }}
                >
                  <View className="p-4">
                    <View className="flex-row items-start justify-between gap-2">
                      <View className="flex-row items-baseline gap-2">
                        <Text
                          style={{
                            color:
                              rank === 1 ? colors.accent : colors.faint,
                          }}
                          className="text-xl font-semibold tabular-nums"
                        >
                          {rank}
                        </Text>
                        <Text
                          style={[{ color: colors.muted }, TYPE.label]}
                        >
                          {VENUE_CATEGORY_LABELS[venue.category]}
                        </Text>
                      </View>
                      <ScoreBadge score={venue.fairness_score} />
                    </View>

                    <Text
                      style={[{ color: colors.ink }, TYPE.heading]}
                      className="mt-3"
                      numberOfLines={2}
                    >
                      {venue.name}
                    </Text>
                    <Text
                      style={[{ color: colors.muted }, TYPE.label]}
                      className="mt-1"
                      numberOfLines={1}
                    >
                      {venue.address ??
                        (firstDistance !== undefined
                          ? `${formatDistanceKm(firstDistance)} dari peserta`
                          : 'Alamat tidak tersedia')}
                    </Text>

                    <View
                      style={{ borderColor: colors.line }}
                      className="mt-4 flex-row gap-3 border-t pt-3"
                    >
                      <View className="flex-1">
                        <Text style={[{ color: colors.faint }, TYPE.label]}>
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
                          {formatDuration(venue.mean_duration ?? 0)}
                        </Text>
                      </View>
                      <View className="flex-1">
                        <Text style={[{ color: colors.faint }, TYPE.label]}>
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
                          ±{Math.round((venue.std_dev ?? 0) * 10) / 10} mnt
                        </Text>
                      </View>
                    </View>

                    <View className="mt-3 flex-row items-center justify-between">
                      <Text style={[{ color: colors.faint }, TYPE.label]}>
                        Waktu tempuh
                      </Text>
                      <Text style={[{ color: colors.faint }, TYPE.micro]}>
                        dari tercepat
                      </Text>
                    </View>
                    <View className="mt-1.5 flex-row flex-wrap gap-x-3 gap-y-1.5">
                      {etaRows.map((row, etaIndex) => {
                        const isFastest = etaIndex === 0 && etaRows.length > 1;

                        return (
                          <View
                            key={row.participant.id}
                            className="flex-row items-center gap-1"
                          >
                            <View
                              className="h-1.5 w-1.5 rounded-full"
                              style={{
                                backgroundColor: isFastest
                                  ? colors.success
                                  : row.participant.avatar_color,
                              }}
                            />
                            <Text
                              style={[{ color: colors.muted }, TYPE.label]}
                              className="max-w-[70px]"
                              numberOfLines={1}
                            >
                              {row.participant.id === currentParticipant?.id
                                ? 'Kamu'
                                : row.participant.display_name.split(/\s+/)[0]}
                            </Text>
                            <Text
                              style={[
                                TYPE.label,
                                {
                                  color: isFastest ? colors.success : colors.ink,
                                  fontWeight: '500' as const,
                                },
                                TABULAR,
                              ]}
                            >
                              {formatDuration(row.time.duration_minutes)}
                            </Text>
                          </View>
                        );
                      })}
                      {etaRows.length === 0 ? (
                        <Text
                          style={[{ color: colors.faint }, TYPE.label]}
                        >
                          Belum ada data waktu tempuh.
                        </Text>
                      ) : null}
                    </View>

                    <View
                      style={{ borderColor: colors.line }}
                      className="mt-3 flex-row items-center justify-between gap-2 border-t pt-3"
                    >
                      <View className="flex-1 flex-row items-center">
                        <View className="flex-row">
                          {voters.slice(0, 4).map((voter, voterIndex) => (
                            <View
                              key={voter.id}
                              style={{
                                marginLeft: voterIndex === 0 ? 0 : -7,
                                zIndex: 10 - voterIndex,
                              }}
                            >
                              <Avatar
                                name={voter.display_name}
                                color={voter.avatar_color}
                                size="xs"
                              />
                            </View>
                          ))}
                        </View>
                        <Text
                          style={[{ color: colors.muted }, TYPE.label]}
                          className="ml-2"
                        >
                          {tally.count > 0
                            ? `${tally.count} suara`
                            : 'Belum ada suara'}
                        </Text>
                      </View>

                      <Button
                        label={myVoteHere ? 'Suara kamu' : 'Pilih'}
                        icon={myVoteHere ? 'checkmark' : undefined}
                        size="sm"
                        variant={myVoteHere ? 'outline' : 'primary'}
                        fullWidth={false}
                        loading={isVoting && votingVenueId === venue.id}
                        disabled={
                          !currentParticipant ||
                          myVoteHere ||
                          isVoting ||
                          room.status !== 'voting'
                        }
                        onPress={() => onVote(venue.id)}
                        className="min-w-[96px]"
                      />
                    </View>
                  </View>
                </Card>
              </Pressable>
            );
          })}
        </ScrollView>
      )}

      {tallies.length > 1 ? (
        <View className="flex-row items-center gap-1.5 px-5">
          <Ionicons
            name="swap-horizontal-outline"
            size={13}
            color={colors.faint}
          />
          <Text style={[{ color: colors.faint }, TYPE.label]}>
            Geser untuk membandingkan {tallies.length} venue
          </Text>
        </View>
      ) : null}

      <View className="px-5">
        {leader ? (
          <Card tone="accent" className="gap-3">
            <View className="flex-row items-start justify-between gap-3">
              <View className="flex-1">
                <Text style={[{ color: colors.muted }, TYPE.label]}>
                  {leader.count > 0 ? 'Suara terbanyak' : 'Skor tertinggi'}
                </Text>
                <Text
                  style={[{ color: colors.ink }, TYPE.heading]}
                  className="mt-0.5"
                  numberOfLines={1}
                >
                  {leader.venue.name}
                </Text>
                <Text
                  style={[{ color: colors.muted }, TYPE.label, TABULAR]}
                  className="mt-0.5"
                >
                  {leader.count} suara ·{' '}
                  {Math.round(leader.venue.fairness_score)}% adil
                </Text>
              </View>
              <Crosshair size={20} color={colors.accent} opacity={0.7} />
            </View>

            {isHost ? (
              <>
                <Button
                  label="Kunci lokasi final"
                  icon="lock-closed"
                  loading={isFinalizing}
                  disabled={isFinalizing || room.status !== 'voting'}
                  onPress={() => onFinalize(leader.venue.id)}
                />
                <Text
                  style={[{ color: colors.muted }, TYPE.label]}
                >
                  {leader.count > 0
                    ? 'Venue dengan suara terbanyak akan dikunci sebagai lokasi final.'
                    : 'Belum ada suara. Host dapat mengunci venue dengan skor keadilan tertinggi.'}
                </Text>
              </>
            ) : (
              <Text
                style={[{ color: colors.muted }, TYPE.label]}
              >
                Host akan mengunci lokasi setelah voting selesai. Suara kamu
                bisa diganti kapan saja sebelum dikunci.
              </Text>
            )}
          </Card>
        ) : null}
      </View>
    </ScrollView>
  );
}
