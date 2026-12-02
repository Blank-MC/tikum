import { useEffect, useRef, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';

import { queryKeys } from '@/lib/queryKeys';
import { joinRoom } from '@/services/roomService';

type MembershipStatus = 'idle' | 'loading' | 'ready' | 'error';

export function useEnsureRoomMembership(input: {
  code: string;
  displayName: string;
  avatarColor: string;
  enabled: boolean;
}) {
  const { code, displayName, avatarColor, enabled } = input;
  const queryClient = useQueryClient();

  const [status, setStatus] = useState<MembershipStatus>('idle');
  const [error, setError] = useState<Error | null>(null);
  const [attempt, setAttempt] = useState(0);

  const lastAttemptedRef = useRef<string | null>(null);

  useEffect(() => {
    const trimmedName = displayName.trim();
    if (!enabled || code.length !== 6 || trimmedName.length === 0) {
      return;
    }

    const key = `${code}:${trimmedName}:${avatarColor}:${attempt}`;
    if (lastAttemptedRef.current === key) return;
    lastAttemptedRef.current = key;

    let cancelled = false;
    setStatus('loading');
    setError(null);

    joinRoom(code, trimmedName, avatarColor)
      .then((room) => {
        if (cancelled) return;
        queryClient.setQueryData(queryKeys.room(room.code), room);
        setStatus('ready');
      })
      .catch((joinError: unknown) => {
        if (cancelled) return;
        lastAttemptedRef.current = null;
        setError(
          joinError instanceof Error
            ? joinError
            : new Error(String(joinError)),
        );
        setStatus('error');
      });

    return () => {
      cancelled = true;
    };
  }, [code, displayName, avatarColor, enabled, attempt, queryClient]);

  return {
    status,
    error,
    retry: () => {
      lastAttemptedRef.current = null;
      setAttempt((value) => value + 1);
    },
  };
}
