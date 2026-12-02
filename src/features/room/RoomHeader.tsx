import { useState } from 'react';
import { Pressable, Share, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as Clipboard from 'expo-clipboard';
import * as Haptics from 'expo-haptics';
import * as Linking from 'expo-linking';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { IconButton } from '@/components/ui/Button';
import type { Room } from '@/types/database';

export function RoomHeader({
  room,
  fallbackCode,
  onBack,
}: {
  room: Room | null;
  fallbackCode: string;
  onBack: () => void;
}) {
  const insets = useSafeAreaInsets();
  const [copied, setCopied] = useState(false);

  const code = room?.code ?? fallbackCode;
  const title = room?.title ?? 'Memuat room...';

  const copyCode = async () => {
    await Clipboard.setStringAsync(code);
    void Haptics.notificationAsync(
      Haptics.NotificationFeedbackType.Success,
    ).catch(() => undefined);
    setCopied(true);
    setTimeout(() => setCopied(false), 1600);
  };

  const shareRoom = async () => {
    const link = Linking.createURL(`room/${code}`);
    await Share.share({
      title: `Gabung ${title} di Tikum`,
      message: `Ayo gabung "${title}" di Tikum!\n\nKode room: ${code}\nBuka: ${link}\n\nTikum mencari titik kumpul yang paling adil buat semua.`,
    });
  };

  return (
    <View
      className="border-b border-white/5 bg-background px-4 pb-3"
      style={{ paddingTop: insets.top + 8 }}
    >
      <View className="flex-row items-center gap-2">
        <IconButton
          icon="chevron-back"
          accessibilityLabel="Kembali"
          onPress={onBack}
        />

        <View className="flex-1 px-1">
          <Text
            className="text-[15px] font-extrabold tracking-tight text-ink"
            numberOfLines={1}
          >
            {title}
          </Text>

          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`Salin kode room ${code}`}
            onPress={() => void copyCode()}
            className="mt-0.5 flex-row items-center gap-1.5 self-start rounded-full bg-primary/10 px-2 py-0.5 active:opacity-60"
          >
            <Text className="text-[11px] font-black tracking-[0.28em] text-primary">
              {code}
            </Text>
            <Ionicons
              name={copied ? 'checkmark' : 'copy-outline'}
              size={10}
              color="#10B981"
            />
            {copied ? (
              <Text className="text-[9px] font-bold text-primary">
                Tersalin
              </Text>
            ) : null}
          </Pressable>
        </View>

        <IconButton
          icon="share-social-outline"
          accessibilityLabel="Bagikan room"
          onPress={() => void shareRoom()}
        />
      </View>
    </View>
  );
}
