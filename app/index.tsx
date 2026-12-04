import { useState } from 'react';
import {
  Alert,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  Text,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Avatar } from '@/components/ui/Avatar';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Crosshair } from '@/components/ui/Crosshair';
import { PillSelector } from '@/components/ui/PillSelector';
import { TextField } from '@/components/ui/TextField';
import { ThemeToggle } from '@/components/ui/ThemeToggle';
import {
  ROOM_CATEGORY_OPTIONS,
  TRAVEL_MODE_OPTIONS,
} from '@/constants/labels';
import {
  useCreateRoomMutation,
  useJoinRoomMutation,
} from '@/hooks/useRoomMutations';
import { useSessionStore } from '@/store/sessionStore';
import { useTheme } from '@/theme/ThemeProvider';
import type { RoomCategory, TravelMode } from '@/types/database';
import { getErrorMessage } from '@/utils/errors';

type Mode = 'create' | 'join';

export default function HomeScreen() {
  const { colors } = useTheme();
  const persistedName = useSessionStore((state) => state.displayName);
  const avatarColor = useSessionStore((state) => state.avatarColor);
  const setDisplayName = useSessionStore((state) => state.setDisplayName);

  const [nameDraft, setNameDraft] = useState<string | null>(null);
  const name = nameDraft ?? persistedName;
  const [mode, setMode] = useState<Mode>('create');
  const [title, setTitle] = useState('Nongkrong weekend');
  const [category, setCategory] = useState<RoomCategory>('cafe');
  const [travelMode, setTravelMode] = useState<TravelMode>('driving');
  const [code, setCode] = useState('');

  const createMutation = useCreateRoomMutation();
  const joinMutation = useJoinRoomMutation();
  const busy = createMutation.isPending || joinMutation.isPending;

  const resolveDisplayName = (): string | null => {
    const trimmed = name.trim();
    if (trimmed.length < 2) {
      Alert.alert(
        'Nama tampilan dulu',
        'Isi nama minimal 2 karakter supaya teman mengenali kamu di room.',
      );
      return null;
    }
    setDisplayName(trimmed);
    setNameDraft(trimmed);
    return trimmed;
  };

  const handleCreate = () => {
    if (busy) return;

    const displayName = resolveDisplayName();
    if (!displayName) return;

    if (title.trim().length === 0) {
      Alert.alert('Nama room kosong', 'Beri nama room supaya teman tahu acaranya.');
      return;
    }

    createMutation.mutate(
      {
        title: title.trim(),
        category,
        travelMode,
        displayName,
        avatarColor,
      },
      {
        onSuccess: (room) => {
          router.push({
            pathname: '/room/[code]',
            params: { code: room.code },
          });
        },
        onError: (error) => {
          Alert.alert('Gagal membuat room', getErrorMessage(error));
        },
      },
    );
  };

  const handleJoin = () => {
    if (busy) return;

    const displayName = resolveDisplayName();
    if (!displayName) return;

    const normalized = code.trim().toUpperCase();
    if (!/^[A-Z0-9]{6}$/.test(normalized)) {
      Alert.alert(
        'Kode belum pas',
        'Kode room terdiri dari 6 huruf atau angka. Contoh: A7K2QX.',
      );
      return;
    }

    joinMutation.mutate(
      { code: normalized, displayName, avatarColor },
      {
        onSuccess: (room) => {
          router.push({
            pathname: '/room/[code]',
            params: { code: room.code },
          });
        },
        onError: (error) => {
          Alert.alert('Gagal gabung room', getErrorMessage(error));
        },
      },
    );
  };

  return (
    <SafeAreaView
      style={{ backgroundColor: colors.bg }}
      className="flex-1"
      edges={['top', 'bottom']}
    >
      <KeyboardAvoidingView
        className="flex-1"
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView
          className="flex-1"
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
          contentContainerStyle={{ paddingBottom: 40 }}
        >
          <View className="px-5 pt-3">
            <View className="flex-row items-center justify-between">
              <View className="flex-row items-center gap-2.5">
                <View
                  style={{ backgroundColor: colors.accent }}
                  className="h-7 w-7 items-center justify-center rounded-md"
                >
                  <Text
                    style={{ color: colors.accentInk }}
                    className="text-sm font-semibold"
                  >
                    T
                  </Text>
                </View>
                <Text
                  style={{ color: colors.ink }}
                  className="text-base font-semibold tracking-tight"
                >
                  Tikum
                </Text>
              </View>

              <ThemeToggle />
            </View>

            <View className="mt-8 flex-row items-start justify-between gap-4">
              <View className="flex-1">
                <Text
                  style={{ color: colors.muted }}
                  className="text-xs font-medium"
                >
                  Titik kumpul
                </Text>
                <Text
                  style={{ color: colors.ink }}
                  className="mt-1 text-[30px] font-semibold leading-9 tracking-tight"
                >
                  Ketemu di tengah, adil buat semua.
                </Text>
              </View>
              <View style={{ marginTop: 18 }}>
                <Crosshair size={26} color={colors.accent} opacity={0.65} />
              </View>
            </View>

            <Text
              style={{ color: colors.muted }}
              className="mt-3 max-w-[340px] text-sm leading-6"
            >
              Bagikan lokasi. Tikum membandingkan waktu tempuh tiap orang, lalu
              memilih tempat yang paling seimbang.
            </Text>

            <View className="mt-6">
              <Text
                style={{ color: colors.muted }}
                className="text-xs font-medium"
              >
                Nama kamu
              </Text>
              <View className="mt-2 flex-row items-center gap-3">
                <Avatar
                  name={name.trim() || 'Kamu'}
                  color={avatarColor}
                  size="md"
                />
                <TextField
                  containerClassName="flex-1"
                  placeholder="Nama tampilan"
                  value={name}
                  onChangeText={(value) => setNameDraft(value.slice(0, 40))}
                  onBlur={() => {
                    const trimmed = name.trim();
                    if (trimmed.length > 0) {
                      setDisplayName(trimmed);
                      setNameDraft(trimmed);
                    }
                  }}
                  maxLength={40}
                  autoCapitalize="words"
                  autoCorrect={false}
                  returnKeyType="done"
                  hint="Tersimpan di perangkat ini"
                />
              </View>
            </View>

            <View
              style={{
                backgroundColor: colors.surfaceAlt,
                borderColor: colors.line,
              }}
              className="mt-6 flex-row rounded-lg border p-1"
            >
              {(
                [
                  { key: 'create', label: 'Buat room' },
                  { key: 'join', label: 'Gabung' },
                ] as const
              ).map((tab) => {
                const selected = mode === tab.key;
                return (
                  <Pressable
                    key={tab.key}
                    accessibilityRole="button"
                    accessibilityState={{ selected }}
                    onPress={() => setMode(tab.key)}
                    style={{
                      backgroundColor: selected ? colors.surface : 'transparent',
                      borderColor: selected ? colors.line : 'transparent',
                    }}
                    className="flex-1 items-center rounded-md border py-2 active:opacity-70"
                  >
                    <Text
                      style={{ color: selected ? colors.ink : colors.muted }}
                      className={
                        selected
                          ? 'text-sm font-semibold'
                          : 'text-sm font-medium'
                      }
                    >
                      {tab.label}
                    </Text>
                  </Pressable>
                );
              })}
            </View>

            {mode === 'create' ? (
              <Card className="mt-3 gap-4">
                <TextField
                  label="Nama room"
                  placeholder="Nongkrong weekend"
                  value={title}
                  onChangeText={(value) => setTitle(value.slice(0, 80))}
                  maxLength={80}
                  returnKeyType="next"
                />

                <View className="gap-2">
                  <Text
                    style={{ color: colors.muted }}
                    className="text-xs font-medium"
                  >
                    Mau ke mana
                  </Text>
                  <PillSelector
                    options={ROOM_CATEGORY_OPTIONS}
                    value={category}
                    onChange={setCategory}
                    disabled={busy}
                  />
                </View>

                <View className="gap-2">
                  <Text
                    style={{ color: colors.muted }}
                    className="text-xs font-medium"
                  >
                    Cara sampai
                  </Text>
                  <PillSelector
                    options={TRAVEL_MODE_OPTIONS}
                    value={travelMode}
                    onChange={setTravelMode}
                    disabled={busy}
                  />
                </View>

                <Button
                  label="Buat room"
                  icon="arrow-forward"
                  iconPosition="right"
                  loading={createMutation.isPending}
                  disabled={busy}
                  onPress={handleCreate}
                />
              </Card>
            ) : (
              <Card className="mt-3 gap-4">
                <TextField
                  label="Kode room"
                  placeholder="ABC123"
                  value={code}
                  onChangeText={(value) =>
                    setCode(
                      value
                        .toUpperCase()
                        .replace(/[^A-Z0-9]/g, '')
                        .slice(0, 6),
                    )
                  }
                  maxLength={6}
                  autoCapitalize="characters"
                  autoCorrect={false}
                  inputClassName="text-center text-lg font-semibold tracking-[0.3em]"
                  hint="6 huruf atau angka dari host"
                />

                <Button
                  label="Gabung room"
                  icon="log-in-outline"
                  loading={joinMutation.isPending}
                  disabled={busy}
                  onPress={handleJoin}
                />
              </Card>
            )}

            <View className="mt-6 flex-row items-start gap-2 px-1">
              <Ionicons
                name="lock-closed-outline"
                size={12}
                color={colors.faint}
                style={{ marginTop: 2 }}
              />
              <Text
                style={{ color: colors.faint }}
                className="flex-1 text-[11px] leading-5"
              >
                Lokasi hanya terlihat oleh peserta room dan otomatis hilang
                dalam 24 jam.
              </Text>
            </View>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
