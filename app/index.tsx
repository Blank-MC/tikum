import { useState } from 'react';
import {
  Alert,
  KeyboardAvoidingView,
  Platform,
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
import { PillSelector } from '@/components/ui/PillSelector';
import { TextField } from '@/components/ui/TextField';
import {
  ROOM_CATEGORY_OPTIONS,
  TRAVEL_MODE_OPTIONS,
} from '@/constants/labels';
import {
  useCreateRoomMutation,
  useJoinRoomMutation,
} from '@/hooks/useRoomMutations';
import { useSessionStore } from '@/store/sessionStore';
import type { RoomCategory, TravelMode } from '@/types/database';
import { getErrorMessage } from '@/utils/errors';

const FIELD_LABEL_CLASS =
  'text-[11px] font-bold uppercase tracking-[0.14em] text-muted';

export default function HomeScreen() {
  const persistedName = useSessionStore((state) => state.displayName);
  const avatarColor = useSessionStore((state) => state.avatarColor);
  const setDisplayName = useSessionStore((state) => state.setDisplayName);

  const [nameDraft, setNameDraft] = useState<string | null>(null);
  const name = nameDraft ?? persistedName;
  const [title, setTitle] = useState('Nongkrong Weekend');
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
    <SafeAreaView className="flex-1 bg-background" edges={['top', 'bottom']}>
      <KeyboardAvoidingView
        className="flex-1"
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView
          className="flex-1"
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
          contentContainerStyle={{ paddingBottom: 36 }}
        >
          <View className="px-5 pt-3">
            <View className="flex-row items-center justify-between">
              <View className="flex-row items-center gap-2.5">
                <View className="h-10 w-10 items-center justify-center rounded-2xl bg-primary">
                  <Text className="text-lg font-black text-slate-950">T</Text>
                </View>
                <View>
                  <Text className="text-lg font-black tracking-tight text-ink">
                    Tikum
                  </Text>
                  <Text className="text-[9px] font-bold uppercase tracking-[0.28em] text-faint">
                    Titik Kumpul
                  </Text>
                </View>
              </View>

              <View className="flex-row items-center gap-1.5 rounded-full border border-white/10 bg-surface px-2.5 py-1">
                <View className="h-1.5 w-1.5 rounded-full bg-primary" />
                <Text className="text-[10px] font-bold text-muted">
                  Mode tamu
                </Text>
              </View>
            </View>

            <View className="mt-8">
              <Text className="text-[34px] font-black leading-[40px] tracking-tight text-ink">
                Ketemu di tengah.
              </Text>
              <Text className="text-[34px] font-black leading-[40px] tracking-tight text-primary">
                Adil buat semua.
              </Text>
              <Text className="mt-3 max-w-[330px] text-sm leading-6 text-muted">
                Bagikan lokasi, biarkan Tikum menghitung waktu tempuh semua
                orang, lalu voting venue yang paling adil.
              </Text>
            </View>

            <View className="mt-5 flex-row flex-wrap gap-2">
              <View className="flex-row items-center gap-1.5 rounded-full border border-white/5 bg-surfaceAlt px-3 py-1.5">
                <Ionicons name="people-outline" size={12} color="#10B981" />
                <Text className="text-[10px] font-bold text-muted">
                  Live bareng
                </Text>
              </View>
              <View className="flex-row items-center gap-1.5 rounded-full border border-white/5 bg-surfaceAlt px-3 py-1.5">
                <Ionicons
                  name="git-compare-outline"
                  size={12}
                  color="#F59E0B"
                />
                <Text className="text-[10px] font-bold text-muted">
                  Adil by waktu
                </Text>
              </View>
              <View className="flex-row items-center gap-1.5 rounded-full border border-white/5 bg-surfaceAlt px-3 py-1.5">
                <Ionicons
                  name="shield-checkmark-outline"
                  size={12}
                  color="#38BDF8"
                />
                <Text className="text-[10px] font-bold text-muted">
                  Privasi 24 jam
                </Text>
              </View>
            </View>

            <Card tone="quiet" className="mt-7 gap-3">
              <View className="flex-row items-center justify-between">
                <Text className={FIELD_LABEL_CLASS}>Nama tampilan</Text>
                <View className="flex-row items-center gap-1">
                  <Ionicons name="phone-portrait-outline" size={10} color="#64748B" />
                  <Text className="text-[9px] font-semibold text-faint">
                    Tersimpan di perangkat
                  </Text>
                </View>
              </View>

              <View className="flex-row items-center gap-3">
                <Avatar
                  name={name.trim() || 'Kamu'}
                  color={avatarColor}
                  size="lg"
                />
                <TextField
                  containerClassName="flex-1"
                  placeholder="Nama kamu"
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
                  icon="person-outline"
                />
              </View>
            </Card>

            <Card tone="default" className="mt-4 gap-4">
              <View className="flex-row items-center gap-3">
                <View className="h-10 w-10 items-center justify-center rounded-2xl bg-primary/15">
                  <Ionicons name="add" size={22} color="#10B981" />
                </View>
                <View className="flex-1">
                  <Text className="text-base font-extrabold tracking-tight text-ink">
                    Buat room baru
                  </Text>
                  <Text className="text-[11px] leading-4 text-muted">
                    Panggil teman, bagikan kode, cari titik tengah.
                  </Text>
                </View>
              </View>

              <TextField
                label="Nama room"
                placeholder="Nongkrong Weekend"
                value={title}
                onChangeText={(value) => setTitle(value.slice(0, 80))}
                maxLength={80}
                icon="chatbubble-ellipses-outline"
                returnKeyType="next"
              />

              <View className="gap-2">
                <Text className={FIELD_LABEL_CLASS}>Mau nongkrong di mana?</Text>
                <PillSelector
                  options={ROOM_CATEGORY_OPTIONS}
                  value={category}
                  onChange={setCategory}
                  disabled={busy}
                />
              </View>

              <View className="gap-2">
                <Text className={FIELD_LABEL_CLASS}>Cara sampai</Text>
                <PillSelector
                  options={TRAVEL_MODE_OPTIONS}
                  value={travelMode}
                  onChange={setTravelMode}
                  disabled={busy}
                />
              </View>

              <Button
                label="Buat & bagikan kode"
                icon="arrow-forward"
                loading={createMutation.isPending}
                disabled={busy}
                onPress={handleCreate}
              />
            </Card>

            <View className="my-5 flex-row items-center gap-3">
              <View className="h-px flex-1 bg-white/10" />
              <Text className="text-[9px] font-bold uppercase tracking-[0.22em] text-faint">
                atau gabung
              </Text>
              <View className="h-px flex-1 bg-white/10" />
            </View>

            <Card tone="quiet" className="gap-4">
              <View className="flex-row items-center gap-3">
                <View className="h-10 w-10 items-center justify-center rounded-2xl bg-amber/15">
                  <Ionicons name="key-outline" size={19} color="#F59E0B" />
                </View>
                <View className="flex-1">
                  <Text className="text-base font-extrabold tracking-tight text-ink">
                    Gabung room
                  </Text>
                  <Text className="text-[11px] leading-4 text-muted">
                    Masukkan kode 6 karakter dari host.
                  </Text>
                </View>
              </View>

              <TextField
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
                icon="enter-outline"
                inputClassName="text-center text-lg font-black tracking-[0.35em]"
                hint="Contoh: A7K2QX"
              />

              <Button
                label="Gabung room"
                icon="log-in-outline"
                variant="secondary"
                loading={joinMutation.isPending}
                disabled={busy}
                onPress={handleJoin}
              />
            </Card>

            <View className="mt-7 flex-row items-start gap-2 rounded-2xl bg-white/[0.03] px-3 py-3">
              <Ionicons
                name="lock-closed-outline"
                size={13}
                color="#64748B"
                style={{ marginTop: 1 }}
              />
              <Text className="flex-1 text-[11px] leading-5 text-faint">
                Lokasi hanya terlihat oleh peserta room dan otomatis
                kedaluwarsa dalam 24 jam. Tanpa Google Maps API key —
                memakai OpenStreetMap, OSRM, dan Overpass.
              </Text>
            </View>

            <Text className="mt-5 text-center text-[9px] font-semibold uppercase tracking-[0.18em] text-faint">
              Tikum v1.0 · Titik Kumpul Adil
            </Text>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
