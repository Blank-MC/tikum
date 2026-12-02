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
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { ScoreBadge } from '@/components/ui/ScoreBadge';
import {
  TRAVEL_MODE_ICONS,
  TRAVEL_MODE_LABELS,
  VENUE_CATEGORY_LABELS,
} from '@/constants/labels';
import type {
  Participant,
  Room,
  VenueCandidate,
  Vote,
} from '@/types/database';
import { formatDistanceKm, formatDuration } from '@/utils/geo';
import { tallyVotes, votersFor } from '@/utils/voting';
import { cn } from '@/utils/cn';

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
        paddingTop: 12,
        paddingBottom: insets.bottom + 32,
        gap: 14,
      }}
    >
      <View className="px-5">
        <View className="flex-row items-start justify-between gap-3">
          <View className="flex-1">
            <Text className="text-[10px] font-bold uppercase tracking-[0.18em] text-faint">
              Hasil rekomendasi
            </Text>
            <Text className="mt-1 text-xl font-black tracking-tight text-ink">
              Pilih yang paling adil
            </Text>
          </View>
          <Badge variant="info" label="Voting live" dot />
        </View>

        <Text className="mt-2 text-xs leading-5 text-muted">
          Skor dihitung dari sebaran waktu tempuh semua peserta. Ketuk kartu
          untuk melihat garis rute di peta.
        </Text>

        <View className="mt-3 flex-row gap-2">
          <View className="flex-1 rounded-2xl border border-white/5 bg-surfaceAlt px-3 py-2">
            <Text className="text-[9px] font-bold uppercase tracking-wide text-faint">
              Peserta
            </Text>
            <Text className="mt-0.5 text-sm font-extrabold text-ink">
              {participants.length}
            </Text>
          </View>
          <View className="flex-1 rounded-2xl border border-white/5 bg-surfaceAlt px-3 py-2">
            <Text className="text-[9px] font-bold uppercase tracking-wide text-faint">
              Suara masuk
            </Text>
            <Text className="mt-0.5 text-sm font-extrabold text-ink">
              {votes.length}
            </Text>
          </View>
          <View className="flex-1 rounded-2xl border border-white/5 bg-surfaceAlt px-3 py-2">
            <View className="flex-row items-center gap-1">
              <Ionicons
                name={TRAVEL_MODE_ICONS[room.travel_mode]}
                size={10}
                color="#94A3B8"
              />
              <Text className="text-[9px] font-bold uppercase tracking-wide text-faint">
                Mode
              </Text>
            </View>
            <Text className="mt-0.5 text-sm font-extrabold text-ink">
              {TRAVEL_MODE_LABELS[room.travel_mode]}
            </Text>
          </View>
        </View>
      </View>

      {tallies.length === 0 ? (
        <View className="px-5">
          <Card tone="quiet">
            <Text className="text-sm font-bold text-ink">
              Belum ada venue
            </Text>
            <Text className="mt-1 text-xs leading-5 text-muted">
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
                  tone="default"
                  className={cn(
                    highlighted
                      ? 'border-primary/70 bg-surface'
                      : 'border-line',
                  )}
                >
                  <View className="flex-row items-start justify-between gap-2">
                    <View className="flex-row items-center gap-2">
                      <View
                        className={cn(
                          'h-7 w-7 items-center justify-center rounded-full',
                          rank === 1 ? 'bg-amber/20' : 'bg-white/5',
                        )}
                      >
                        <Text
                          className={cn(
                            'text-[10px] font-black',
                            rank === 1 ? 'text-amber' : 'text-muted',
                          )}
                        >
                          #{rank}
                        </Text>
                      </View>
                      <Badge
                        variant="muted"
                        label={VENUE_CATEGORY_LABELS[venue.category]}
                      />
                    </View>
                    <ScoreBadge score={venue.fairness_score} />
                  </View>

                  <Text
                    className="mt-3 text-lg font-extrabold tracking-tight text-ink"
                    numberOfLines={2}
                  >
                    {venue.name}
                  </Text>
                  <Text
                    className="mt-1 text-[11px] text-muted"
                    numberOfLines={1}
                  >
                    {venue.address ??
                      (firstDistance !== undefined
                        ? `${formatDistanceKm(firstDistance)} dari peserta`
                        : 'Alamat tidak tersedia')}
                  </Text>

                  <View className="mt-3 flex-row gap-2">
                    <View className="flex-1 rounded-xl border border-white/5 bg-surfaceAlt px-3 py-2">
                      <Text className="text-[9px] font-bold uppercase tracking-wide text-faint">
                        Rata-rata
                      </Text>
                      <Text className="mt-0.5 text-sm font-extrabold text-ink">
                        {formatDuration(venue.mean_duration ?? 0)}
                      </Text>
                    </View>
                    <View className="flex-1 rounded-xl border border-white/5 bg-surfaceAlt px-3 py-2">
                      <Text className="text-[9px] font-bold uppercase tracking-wide text-faint">
                        Sebaran
                      </Text>
                      <Text className="mt-0.5 text-sm font-extrabold text-ink">
                        ±{Math.round((venue.std_dev ?? 0) * 10) / 10} mnt
                      </Text>
                    </View>
                  </View>

                  <Text className="mt-3 text-[9px] font-bold uppercase tracking-[0.14em] text-faint">
                    Waktu tempuh
                  </Text>
                  <View className="mt-1.5 flex-row flex-wrap gap-1.5">
                    {participants.map((participant) => {
                      const time = venue.travel_times[participant.id];
                      if (!time) return null;

                      return (
                        <View
                          key={participant.id}
                          className="flex-row items-center gap-1 rounded-full bg-white/5 px-2 py-1"
                        >
                          <View
                            className="h-1.5 w-1.5 rounded-full"
                            style={{
                              backgroundColor: participant.avatar_color,
                            }}
                          />
                          <Text className="max-w-[70px] text-[9px] font-semibold text-muted" numberOfLines={1}>
                            {participant.display_name.split(/\s+/)[0]}
                          </Text>
                          <Text className="text-[9px] font-extrabold text-ink">
                            {formatDuration(time.duration_minutes)}
                          </Text>
                        </View>
                      );
                    })}
                    {Object.keys(venue.travel_times).length === 0 ? (
                      <Text className="text-[10px] text-faint">
                        Belum ada data waktu tempuh.
                      </Text>
                    ) : null}
                  </View>

                  <View className="mt-3 flex-row items-center justify-between gap-2 border-t border-white/5 pt-3">
                    <View className="flex-1 flex-row items-center">
                      <View className="flex-row">
                        {voters.slice(0, 4).map((voter, voterIndex) => (
                          <View
                            key={voter.id}
                            style={{
                              marginLeft: voterIndex === 0 ? 0 : -8,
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
                      <Text className="ml-2 text-[10px] font-semibold text-muted">
                        {tally.count > 0
                          ? `${tally.count} suara`
                          : 'Belum ada'}
                      </Text>
                    </View>

                    <Button
                      label={myVoteHere ? 'Suara kamu' : 'Pilih venue'}
                      icon={myVoteHere ? 'checkmark' : 'hand-left-outline'}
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
                      className="min-w-[120px]"
                    />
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
            <View className="flex-row items-center gap-3">
              <View className="h-10 w-10 items-center justify-center rounded-full bg-amber/15">
                <Ionicons name="trophy-outline" size={19} color="#F59E0B" />
              </View>
              <View className="flex-1">
                <Text className="text-[10px] font-bold uppercase tracking-[0.14em] text-faint">
                  {leader.count > 0 ? 'Suara terbanyak' : 'Skor tertinggi'}
                </Text>
                <Text
                  className="text-sm font-extrabold text-ink"
                  numberOfLines={1}
                >
                  {leader.venue.name}
                </Text>
                <Text className="mt-0.5 text-[11px] text-muted">
                  {leader.count} suara • {Math.round(leader.venue.fairness_score)}
                  % adil
                </Text>
              </View>
            </View>

            {isHost ? (
              <>
                <Button
                  label="Kunci Lokasi Final"
                  icon="lock-closed"
                  loading={isFinalizing}
                  disabled={isFinalizing || room.status !== 'voting'}
                  onPress={() => onFinalize(leader.venue.id)}
                />
                <Text className="text-[11px] leading-4 text-faint">
                  {leader.count > 0
                    ? 'Venue dengan suara terbanyak akan dikunci sebagai lokasi final.'
                    : 'Belum ada suara. Host dapat mengunci venue dengan skor keadilan tertinggi.'}
                </Text>
              </>
            ) : (
              <Text className="text-[11px] leading-4 text-faint">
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
