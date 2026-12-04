import '../global.css';

import { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  AppState,
  Text,
  View,
} from 'react-native';
import { QueryClientProvider, focusManager } from '@tanstack/react-query';
import { Ionicons } from '@expo/vector-icons';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import * as SplashScreen from 'expo-splash-screen';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { ensureAnonymousSession } from '@/lib/auth';
import { queryClient } from '@/lib/queryClient';
import { isSupabaseConfigured, supabase } from '@/lib/supabase';
import { useSessionStore } from '@/store/sessionStore';
import { ThemeProvider, useTheme } from '@/theme/ThemeProvider';
import { getErrorMessage } from '@/utils/errors';

void SplashScreen.preventAutoHideAsync().catch(() => undefined);

type AuthState = 'loading' | 'ready' | 'error' | 'unconfigured';

function Mark({ size = 40 }: { size?: number }) {
  const { colors } = useTheme();

  return (
    <View
      style={{
        height: size,
        width: size,
        borderRadius: size * 0.28,
        backgroundColor: colors.accent,
      }}
      className="items-center justify-center"
    >
      <Text
        style={{ color: colors.accentInk, fontSize: size * 0.44 }}
        className="font-semibold"
      >
        T
      </Text>
    </View>
  );
}

function BrandLoader({ message }: { message: string }) {
  const { colors } = useTheme();

  return (
    <View
      style={{ backgroundColor: colors.bg }}
      className="flex-1 items-center justify-center px-6"
    >
      <Mark size={52} />
      <Text
        style={{ color: colors.ink }}
        className="mt-4 text-lg font-semibold"
      >
        Tikum
      </Text>
      <Text style={{ color: colors.muted }} className="mt-1 text-xs">
        {message}
      </Text>
      <ActivityIndicator
        size="small"
        color={colors.accent}
        style={{ marginTop: 20 }}
      />
    </View>
  );
}

function SetupScreen({ authError }: { authError: string | null }) {
  const { colors } = useTheme();
  const title = isSupabaseConfigured
    ? 'Gagal menyiapkan sesi tamu'
    : 'Supabase belum terhubung';

  return (
    <View className="flex-1 justify-center px-6">
      <View className="mb-6 flex-row items-center gap-3">
        <Mark size={44} />
        <View>
          <Text
            style={{ color: colors.ink }}
            className="text-lg font-semibold"
          >
            Tikum
          </Text>
          <Text style={{ color: colors.muted }} className="text-xs">
            Titik kumpul
          </Text>
        </View>
      </View>

      <Card>
        <View
          style={{ backgroundColor: colors.warningSoft }}
          className="h-9 w-9 items-center justify-center rounded-lg"
        >
          <Ionicons name="construct-outline" size={18} color={colors.warning} />
        </View>
        <Text
          style={{ color: colors.ink }}
          className="mt-3 text-base font-semibold"
        >
          {title}
        </Text>
        <Text
          style={{ color: colors.muted }}
          className="mt-1 text-xs leading-5"
        >
          {authError ??
            'Tambahkan kredensial Supabase ke file .env, lalu restart Expo dengan cache bersih.'}
        </Text>

        <View
          style={{
            backgroundColor: colors.surfaceAlt,
            borderColor: colors.line,
          }}
          className="mt-4 gap-1.5 rounded-lg border p-3"
        >
          <Text style={{ color: colors.faint }} className="text-[11px]">
            .env
          </Text>
          <Text
            selectable
            style={{ color: colors.accent }}
            className="text-[11px] leading-5"
          >
            EXPO_PUBLIC_SUPABASE_URL=...
          </Text>
          <Text
            selectable
            style={{ color: colors.accent }}
            className="text-[11px] leading-5"
          >
            EXPO_PUBLIC_SUPABASE_ANON_KEY=...
          </Text>
        </View>

        <Text
          style={{ color: colors.faint }}
          className="mt-3 text-[11px] leading-5"
        >
          Di Supabase, aktifkan Authentication → Providers → Anonymous
          Sign-Ins. Jalankan juga supabase/schema.sql di SQL Editor.
        </Text>
      </Card>
    </View>
  );
}

function AppContent() {
  const { colors } = useTheme();
  const hasHydrated = useSessionStore((state) => state.hasHydrated);
  const setHasHydrated = useSessionStore((state) => state.setHasHydrated);
  const setUserId = useSessionStore((state) => state.setUserId);

  const [authState, setAuthState] = useState<AuthState>(
    isSupabaseConfigured ? 'loading' : 'unconfigured',
  );
  const [authError, setAuthError] = useState<string | null>(null);
  const [retryToken, setRetryToken] = useState(0);

  useEffect(() => {
    if (hasHydrated) return;
    const timer = setTimeout(() => setHasHydrated(true), 1500);
    return () => clearTimeout(timer);
  }, [hasHydrated, setHasHydrated]);

  useEffect(() => {
    if (hasHydrated) {
      void SplashScreen.hideAsync().catch(() => undefined);
    }
  }, [hasHydrated]);

  useEffect(() => {
    if (!isSupabaseConfigured) return;

    let cancelled = false;

    ensureAnonymousSession()
      .then(({ user }) => {
        if (cancelled) return;
        setUserId(user.id);
        setAuthState('ready');
      })
      .catch((error: unknown) => {
        if (cancelled) return;
        setAuthError(
          `${getErrorMessage(error)} Aktifkan Anonymous Sign-Ins di Supabase, lalu coba lagi.`,
        );
        setAuthState('error');
      });

    return () => {
      cancelled = true;
    };
  }, [retryToken, setUserId]);

  useEffect(() => {
    const subscription = AppState.addEventListener('change', (status) => {
      const isActive = status === 'active';
      focusManager.setFocused(isActive);

      if (!isSupabaseConfigured) return;

      if (isActive) {
        supabase.auth.startAutoRefresh();
      } else {
        supabase.auth.stopAutoRefresh();
      }
    });
    return () => subscription.remove();
  }, []);

  const retryAuth = () => {
    setAuthError(null);
    setAuthState('loading');
    setRetryToken((value) => value + 1);
  };

  if (!hasHydrated) {
    return <BrandLoader message="Menyiapkan Tikum..." />;
  }

  if (!isSupabaseConfigured) {
    return (
      <View style={{ backgroundColor: colors.bg }} className="flex-1">
        <SetupScreen authError={null} />
      </View>
    );
  }

  if (authState === 'loading') {
    return <BrandLoader message="Masuk sebagai tamu..." />;
  }

  if (authState === 'error') {
    return (
      <View
        style={{ backgroundColor: colors.bg }}
        className="flex-1 justify-center px-6"
      >
        <SetupScreen authError={authError} />
        <View className="mt-4">
          <Button label="Coba lagi" icon="refresh" onPress={retryAuth} />
        </View>
      </View>
    );
  }

  return (
    <Stack
      screenOptions={{
        headerShown: false,
        contentStyle: { backgroundColor: colors.bg },
        animation: 'slide_from_right',
      }}
    />
  );
}

function ThemedStatusBar() {
  const { mode } = useTheme();
  return <StatusBar style={mode === 'dark' ? 'light' : 'dark'} />;
}

export default function RootLayout() {
  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SafeAreaProvider>
        <ThemeProvider>
          <QueryClientProvider client={queryClient}>
            <ThemedStatusBar />
            <AppContent />
          </QueryClientProvider>
        </ThemeProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}
