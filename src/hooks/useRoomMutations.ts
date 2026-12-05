import { useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';

import { queryKeys } from '@/lib/queryKeys';
import {
  castVote,
  createRoom,
  finalizeRoom,
  joinRoom,
  listParticipants,
  publishMidpoint,
  updateParticipantLocation,
  type CreateRoomInput,
} from '@/services/roomService';
import {
  findFairMidpoint,
  type MidpointProgress,
} from '@/services/midpointService';
import type {
  LatLng,
  Participant,
  Room,
  RoomCategory,
  TravelMode,
  Vote,
} from '@/types/database';
import { hasLocation } from '@/types/database';

export function useCreateRoomMutation() {
  return useMutation({
    mutationFn: (input: CreateRoomInput) => createRoom(input),
  });
}

export function useJoinRoomMutation() {
  return useMutation({
    mutationFn: (input: {
      code: string;
      displayName: string;
      avatarColor: string;
    }) =>
      joinRoom(input.code, input.displayName, input.avatarColor),
  });
}

export function useUpdateLocationMutation(
  roomId: string,
  participantId: string | null,
) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (input: { lat: number; lng: number; label: string }) => {
      if (!participantId) throw new Error('participant_not_found');
      return updateParticipantLocation({
        participantId,
        lat: input.lat,
        lng: input.lng,
        label: input.label,
      });
    },
    onSuccess: (updated) => {
      queryClient.setQueryData<Participant[]>(
        queryKeys.participants(roomId),
        (previous) => {
          if (!previous) return [updated];
          const exists = previous.some((item) => item.id === updated.id);
          return exists
            ? previous.map((item) =>
                item.id === updated.id ? updated : item,
              )
            : [...previous, updated];
        },
      );
    },
    onSettled: () => {
      void queryClient.invalidateQueries({
        queryKey: queryKeys.participants(roomId),
      });
    },
  });
}

export function useCastVoteMutation(
  roomId: string,
  participantId: string | null,
) {
  const queryClient = useQueryClient();
  const key = queryKeys.votes(roomId);

  return useMutation({
    mutationFn: async (venueId: string) => {
      if (!participantId) throw new Error('participant_not_found');
      return castVote({ roomId, participantId, venueId });
    },
    onMutate: async (venueId) => {
      if (!participantId) return { previous: undefined };

      await queryClient.cancelQueries({ queryKey: key });
      const previous = queryClient.getQueryData<Vote[]>(key) ?? [];

      const optimistic: Vote = {
        id: `optimistic-${participantId}`,
        room_id: roomId,
        venue_id: venueId,
        participant_id: participantId,
        created_at: new Date().toISOString(),
      };

      queryClient.setQueryData<Vote[]>(key, [
        ...previous.filter(
          (vote) => vote.participant_id !== participantId,
        ),
        optimistic,
      ]);

      return { previous };
    },
    onError: (_error, _venueId, context) => {
      if (context?.previous) {
        queryClient.setQueryData(key, context.previous);
      }
    },
    onSuccess: (vote) => {
      queryClient.setQueryData<Vote[]>(key, (previous) => [
        ...(previous ?? []).filter(
          (item) => item.participant_id !== vote.participant_id,
        ),
        vote,
      ]);
    },
    onSettled: () => {
      void queryClient.invalidateQueries({ queryKey: key });
    },
  });
}

export function useRecalculateMidpointMutation(input: {
  roomId: string;
  code: string;
}) {
  const { roomId, code } = input;
  const queryClient = useQueryClient();
  const [progress, setProgress] = useState<MidpointProgress | null>(null);

  const mutation = useMutation({
    mutationFn: async (params: {
      category: RoomCategory;
      travelMode: TravelMode;
      radiusMeters: number;
      searchCenter?: LatLng;
    }) => {
      const participants = await listParticipants(roomId);
      const ready = participants.filter(hasLocation);

      const result = await findFairMidpoint({
        participants: ready,
        category: params.category,
        travelMode: params.travelMode,
        radiusMeters: params.radiusMeters,
        searchCenter: params.searchCenter,
        onProgress: setProgress,
      });

      await publishMidpoint(roomId, result.venues);
      return result;
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({
        queryKey: queryKeys.room(code),
      });
      void queryClient.invalidateQueries({
        queryKey: queryKeys.venues(roomId),
      });
      void queryClient.invalidateQueries({
        queryKey: queryKeys.votes(roomId),
      });
      void queryClient.invalidateQueries({
        queryKey: queryKeys.participants(roomId),
      });
    },
    onSettled: () => {
      setProgress(null);
    },
  });

  return { ...mutation, progress };
}

export function useFinalizeRoomMutation(input: {
  roomId: string;
  code: string;
}) {
  const { roomId, code } = input;
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (venueId: string) => finalizeRoom(roomId, venueId),
    onSuccess: (room: Room) => {
      queryClient.setQueryData(queryKeys.room(code), room);
      void queryClient.invalidateQueries({
        queryKey: queryKeys.room(code),
      });
      void queryClient.invalidateQueries({
        queryKey: queryKeys.votes(roomId),
      });
    },
  });
}
