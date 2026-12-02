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
import { getErrorMessage } from '@/utils/errors';

void SplashScreen.preventAutoHideAsync().catch(() => undefined);

type AuthState = 'loading' | 'ready' | 'error' | 'unconfigured';

function BrandLoader({ message }: { message: string }) {
  return (
    <View className="flex-1 items-center justify-center bg-background px-6">
      <View className="h-16 w-16 items-center justify-center rounded-3xl bg-primary">
        <Text className="text-2xl font-black text-slate-950">T</Text>
      </View>
      <Text className="mt-5 text-xl font-black tracking-tight text-ink">
        Tikum
      </Text>
      <Text className="mt-1 text-xs text-muted">{message}</Text>
      <ActivityIndicator size="small" color="#10B981" style={{ marginTop: 20 }} />
    </View>
  );
}

function SetupScreen({ authError }: { authError: string | null }) {
  const title = isSupabaseConfigured
    ? 'Gagal menyiapkan sesi tamu'
    : 'Supabase belum terhubung';

  return (
    <View className="flex-1 justify-center bg-background px-6">
      <View className="mb-6 flex-row items-center gap-3">
        <View className="h-12 w-12 items-center justify-center rounded-2xl bg-primary">
          <Text className="text-xl font-black text-slate-950">T</Text>
        </View>
        <View>
          <Text className="text-xl font-black tracking-tight text-ink">
            Tikum
          </Text>
          <Text className="text-[10px] font-bold uppercase tracking-[0.25em] text-faint">
            Titik Kumpul
          </Text>
        </View>
      </View>

      <Card tone="default">
        <View className="h-10 w-10 items-center justify-center rounded-full bg-amber/15">
          <Ionicons name="construct-outline" size={19} color="#F59E0B" />
        </View>
        <Text className="mt-3 text-base font-extrabold text-ink">
          {title}
        </Text>
        <Text className="mt-1 text-xs leading-5 text-muted">
          {authError ??
            'Tambahkan kredensial Supabase ke file .env, lalu restart Expo dengan cache bersih.'}
        </Text>

        <View className="mt-4 gap-2 rounded-2xl border border-white/5 bg-surfaceAlt p-3">
          <Text className="text-[10px] font-bold uppercase tracking-wide text-faint">
            .env
          </Text>
          <Text selectable className="text-[11px] leading-5 text-primary">
            EXPO_PUBLIC_SUPABASE_URL=...
          </Text>
          <Text selectable className="text-[11px] leading-5 text-primary">
            EXPO_PUBLIC_SUPABASE_ANON_KEY=...
          </Text>
        </View>

        <Text className="mt-3 text-[11px] leading-5 text-faint">
          Di Supabase, aktifkan Authentication → Providers → Anonymous
          Sign-Ins. Jalankan juga supabase/schema.sql di SQL Editor.
        </Text>
      </Card>
    </View>
  );
}

function AppContent() {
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
    return <SetupScreen authError={null} />;
  }

  if (authState === 'loading') {
    return <BrandLoader message="Masuk sebagai tamu..." />;
  }

  if (authState === 'error') {
    return (
      <View className="flex-1 justify-center bg-background px-6">
        <SetupScreen authError={authError} />
        <View className="mt-4">
          <Button
            label="Coba lagi"
            icon="refresh"
            onPress={retryAuth}
          />
        </View>
      </View>
    );
  }

  return (
    <Stack
      screenOptions={{
        headerShown: false,
        contentStyle: { backgroundColor: '#0F172A' },
        animation: 'slide_from_right',
      }}
    />
  );
}

export default function RootLayout() {
  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SafeAreaProvider>
        <QueryClientProvider client={queryClient}>
          <StatusBar style="light" />
          <AppContent />
        </QueryClientProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}
