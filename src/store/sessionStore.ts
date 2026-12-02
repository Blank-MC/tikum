import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import AsyncStorage from '@react-native-async-storage/async-storage';

import { pickAvatarColor } from '@/utils/color';

interface SessionState {
  userId: string | null;
  displayName: string;
  avatarColor: string;
  hasHydrated: boolean;
  setUserId: (userId: string | null) => void;
  setDisplayName: (displayName: string) => void;
  setAvatarColor: (avatarColor: string) => void;
  setHasHydrated: (hasHydrated: boolean) => void;
}

export const useSessionStore = create<SessionState>()(
  persist(
    (set) => ({
      userId: null,
      displayName: '',
      avatarColor: pickAvatarColor(),
      hasHydrated: false,
      setUserId: (userId) => set({ userId }),
      setDisplayName: (displayName) => set({ displayName }),
      setAvatarColor: (avatarColor) => set({ avatarColor }),
      setHasHydrated: (hasHydrated) => set({ hasHydrated }),
    }),
    {
      name: 'tikum-session',
      storage: createJSONStorage(() => AsyncStorage),
      partialize: (state) => ({
        displayName: state.displayName,
        avatarColor: state.avatarColor,
      }),
      onRehydrateStorage: () => (state) => {
        state?.setHasHydrated(true);
      },
    },
  ),
);
