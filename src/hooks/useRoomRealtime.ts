import { useEffect } from 'react';
import { useQueryClient } from '@tanstack/react-query';

import { queryKeys } from '@/lib/queryKeys';
import { supabase } from '@/lib/supabase';

/**
 * Subscribes to every table that can change inside a room and invalidates the
 * matching TanStack Query caches. RLS is enforced by Supabase Realtime, so a
 * client only receives rows it is allowed to SELECT.
 */
export function useRoomRealtime(
  roomId: string | null | undefined,
  code: string | null | undefined,
): void {
  const queryClient = useQueryClient();

  useEffect(() => {
    if (!roomId || !code) return;

    let active = true;

    const channel = supabase
      .channel(`room:${roomId}`)
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'participants',
          filter: `room_id=eq.${roomId}`,
        },
        () => {
          if (!active) return;
          void queryClient.invalidateQueries({
            queryKey: queryKeys.participants(roomId),
          });
        },
      )
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'venue_candidates',
          filter: `room_id=eq.${roomId}`,
        },
        () => {
          if (!active) return;
          void queryClient.invalidateQueries({
            queryKey: queryKeys.venues(roomId),
          });
        },
      )
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'votes',
          filter: `room_id=eq.${roomId}`,
        },
        () => {
          if (!active) return;
          void queryClient.invalidateQueries({
            queryKey: queryKeys.votes(roomId),
          });
        },
      )
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'rooms',
          filter: `id=eq.${roomId}`,
        },
        () => {
          if (!active) return;
          void queryClient.invalidateQueries({
            queryKey: queryKeys.room(code),
          });
          void queryClient.invalidateQueries({
            queryKey: queryKeys.venues(roomId),
          });
          void queryClient.invalidateQueries({
            queryKey: queryKeys.votes(roomId),
          });
        },
      )
      .subscribe((status) => {
        if (status === 'CHANNEL_ERROR') {
          console.warn('[Tikum] Realtime channel error for room', roomId);
        }
      });

    return () => {
      active = false;
      void supabase.removeChannel(channel);
    };
  }, [roomId, code, queryClient]);
}
