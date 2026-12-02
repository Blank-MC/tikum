import { useQuery } from '@tanstack/react-query';

import { queryKeys } from '@/lib/queryKeys';
import {
  getRoomByCode,
  listParticipants,
  listVenues,
  listVotes,
} from '@/services/roomService';

export function useRoomData(
  code: string | undefined,
  enabled: boolean,
) {
  const normalizedCode = code?.trim().toUpperCase() ?? '';

  const roomQuery = useQuery({
    queryKey: queryKeys.room(normalizedCode),
    queryFn: () => getRoomByCode(normalizedCode),
    enabled: enabled && normalizedCode.length === 6,
    refetchInterval: 45_000,
  });

  const roomId = roomQuery.data?.id;

  const participantsQuery = useQuery({
    queryKey: queryKeys.participants(roomId ?? ''),
    queryFn: () => listParticipants(roomId as string),
    enabled: Boolean(roomId),
    refetchInterval: 45_000,
  });

  const venuesQuery = useQuery({
    queryKey: queryKeys.venues(roomId ?? ''),
    queryFn: () => listVenues(roomId as string),
    enabled: Boolean(roomId),
    refetchInterval: 45_000,
  });

  const votesQuery = useQuery({
    queryKey: queryKeys.votes(roomId ?? ''),
    queryFn: () => listVotes(roomId as string),
    enabled: Boolean(roomId),
    refetchInterval: 45_000,
  });

  const isInitialLoading =
    roomQuery.isLoading ||
    (Boolean(roomId) &&
      (participantsQuery.isLoading ||
        venuesQuery.isLoading ||
        votesQuery.isLoading));

  return {
    roomQuery,
    participantsQuery,
    venuesQuery,
    votesQuery,
    room: roomQuery.data ?? null,
    participants: participantsQuery.data ?? [],
    venues: venuesQuery.data ?? [],
    votes: votesQuery.data ?? [],
    isInitialLoading,
    refetchAll: async () => {
      await Promise.all([
        roomQuery.refetch(),
        participantsQuery.refetch(),
        venuesQuery.refetch(),
        votesQuery.refetch(),
      ]);
    },
  };
}
