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
import type {
  Participant,
  Room,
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
}

function Stat({ label, value }: { label: string; value: string }) {
  const { colors } = useTheme();

  return (
    <View className="flex-1">
      <Text style={{ color: colors.muted }} className="text-[11px]">
        {label}
      </Text>
      <Text
        style={{ color: colors.ink }}
        className="mt-0.5 text-sm font-semibold tabular-nums"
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
        <Text style={{ color: colors.muted }} className="text-xs font-medium">
          Rekomendasi
        </Text>
        <Text
          style={{ color: colors.ink }}
          className="mt-1 text-[22px] font-semibold leading-7 tracking-tight"
        >
          Pilih yang paling adil
        </Text>
        <Text
          style={{ color: colors.muted }}
          className="mt-2 text-xs leading-5"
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
            <Text style={{ color: colors.muted }} className="text-[11px]">
              Mode
            </Text>
            <View className="mt-0.5 flex-row items-center gap-1.5">
              <Ionicons
                name={TRAVEL_MODE_ICONS[room.travel_mode]}
                size={12}
                color={colors.faint}
              />
              <Text
                style={{ color: colors.ink }}
                className="text-sm font-semibold"
              >
                {TRAVEL_MODE_LABELS[room.travel_mode]}
              </Text>
            </View>
          </View>
        </View>
      </View>

      {tallies.length === 0 ? (
        <View className="px-5">
          <Card tone="quiet">
            <Text style={{ color: colors.ink }} className="text-sm font-semibold">
              Belum ada venue
            </Text>
            <Text
              style={{ color: colors.muted }}
              className="mt-1 text-xs leading-5"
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
                          style={{ color: colors.muted }}
                          className="text-[11px]"
                        >
                          {VENUE_CATEGORY_LABELS[venue.category]}
                        </Text>
                      </View>
                      <ScoreBadge score={venue.fairness_score} />
                    </View>

                    <Text
                      style={{ color: colors.ink }}
                      className="mt-3 text-lg font-semibold leading-6 tracking-tight"
                      numberOfLines={2}
                    >
                      {venue.name}
                    </Text>
                    <Text
                      style={{ color: colors.muted }}
                      className="mt-1 text-[11px]"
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
                        <Text
                          style={{ color: colors.faint }}
                          className="text-[11px]"
                        >
                          Rata-rata
                        </Text>
                        <Text
                          style={{ color: colors.ink }}
                          className="mt-0.5 text-sm font-semibold tabular-nums"
                        >
                          {formatDuration(venue.mean_duration ?? 0)}
                        </Text>
                      </View>
                      <View className="flex-1">
                        <Text
                          style={{ color: colors.faint }}
                          className="text-[11px]"
                        >
                          Sebaran
                        </Text>
                        <Text
                          style={{ color: colors.ink }}
                          className="mt-0.5 text-sm font-semibold tabular-nums"
                        >
                          ±{Math.round((venue.std_dev ?? 0) * 10) / 10} mnt
                        </Text>
                      </View>
                    </View>

                    <Text
                      style={{ color: colors.faint }}
                      className="mt-3 text-[11px]"
                    >
                      Waktu tempuh
                    </Text>
                    <View className="mt-1.5 flex-row flex-wrap gap-x-3 gap-y-1.5">
                      {participants.map((participant) => {
                        const time = venue.travel_times[participant.id];
                        if (!time) return null;

                        return (
                          <View
                            key={participant.id}
                            className="flex-row items-center gap-1"
                          >
                            <View
                              className="h-1.5 w-1.5 rounded-full"
                              style={{
                                backgroundColor: participant.avatar_color,
                              }}
                            />
                            <Text
                              style={{ color: colors.muted }}
                              className="max-w-[70px] text-[11px]"
                              numberOfLines={1}
                            >
                              {participant.display_name.split(/\s+/)[0]}
                            </Text>
                            <Text
                              style={{ color: colors.ink }}
                              className="text-[11px] font-medium tabular-nums"
                            >
                              {formatDuration(time.duration_minutes)}
                            </Text>
                          </View>
                        );
                      })}
                      {Object.keys(venue.travel_times).length === 0 ? (
                        <Text
                          style={{ color: colors.faint }}
                          className="text-[11px]"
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
                          style={{ color: colors.muted }}
                          className="ml-2 text-[11px]"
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

      <View className="px-5">
        {leader ? (
          <Card tone="accent" className="gap-3">
            <View className="flex-row items-start justify-between gap-3">
              <View className="flex-1">
                <Text style={{ color: colors.muted }} className="text-[11px]">
                  {leader.count > 0 ? 'Suara terbanyak' : 'Skor tertinggi'}
                </Text>
                <Text
                  style={{ color: colors.ink }}
                  className="mt-0.5 text-base font-semibold tracking-tight"
                  numberOfLines={1}
                >
                  {leader.venue.name}
                </Text>
                <Text
                  style={{ color: colors.muted }}
                  className="mt-0.5 text-[11px] tabular-nums"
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
                  style={{ color: colors.muted }}
                  className="text-[11px] leading-4"
                >
                  {leader.count > 0
                    ? 'Venue dengan suara terbanyak akan dikunci sebagai lokasi final.'
                    : 'Belum ada suara. Host dapat mengunci venue dengan skor keadilan tertinggi.'}
                </Text>
              </>
            ) : (
              <Text
                style={{ color: colors.muted }}
                className="text-[11px] leading-4"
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
