import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import AsyncStorage from '@react-native-async-storage/async-storage';

import type { ThemeMode } from '@/theme/palette';
import { pickAvatarColor } from '@/utils/color';

interface SessionState {
  userId: string | null;
  displayName: string;
  avatarColor: string;
  themeMode: ThemeMode;
  hasHydrated: boolean;
  setUserId: (userId: string | null) => void;
  setDisplayName: (displayName: string) => void;
  setAvatarColor: (avatarColor: string) => void;
  setThemeMode: (themeMode: ThemeMode) => void;
  setHasHydrated: (hasHydrated: boolean) => void;
}

export const useSessionStore = create<SessionState>()(
  persist(
    (set) => ({
      userId: null,
      displayName: '',
      avatarColor: pickAvatarColor(),
      themeMode: 'system',
      hasHydrated: false,
      setUserId: (userId) => set({ userId }),
      setDisplayName: (displayName) => set({ displayName }),
      setAvatarColor: (avatarColor) => set({ avatarColor }),
      setThemeMode: (themeMode) => set({ themeMode }),
      setHasHydrated: (hasHydrated) => set({ hasHydrated }),
    }),
    {
      name: 'tikum-session',
      storage: createJSONStorage(() => AsyncStorage),
      partialize: (state) => ({
        displayName: state.displayName,
        avatarColor: state.avatarColor,
        themeMode: state.themeMode,
      }),
      onRehydrateStorage: () => (state) => {
        state?.setHasHydrated(true);
      },
    },
  ),
);
