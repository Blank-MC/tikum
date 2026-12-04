import { useState } from 'react';
import { Pressable, Share, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as Clipboard from 'expo-clipboard';
import * as Haptics from 'expo-haptics';
import * as Linking from 'expo-linking';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { IconButton } from '@/components/ui/Button';
import { ThemeToggle } from '@/components/ui/ThemeToggle';
import { useTheme } from '@/theme/ThemeProvider';
import { TABULAR } from '@/theme/type';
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
  const { colors } = useTheme();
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
      style={{
        paddingTop: insets.top + 8,
        backgroundColor: colors.bg,
        borderColor: colors.line,
      }}
      className="border-b px-4 pb-3"
    >
      <View className="flex-row items-center gap-1.5">
        <IconButton
          icon="chevron-back"
          accessibilityLabel="Kembali"
          onPress={onBack}
        />

        <View className="flex-1 pl-1">
          <Text
            style={{ color: colors.ink, fontSize: 15, lineHeight: 21 }}
            className="font-semibold tracking-tight"
            numberOfLines={1}
          >
            {title}
          </Text>

          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`Salin kode room ${code}`}
            accessibilityHint="Menyalin kode room ke clipboard"
            onPress={() => void copyCode()}
            hitSlop={6}
            className="mt-0.5 min-h-10 flex-row items-center gap-1.5 self-start pr-2 active:opacity-60"
          >
            <Text
              style={[
                { color: colors.muted, fontSize: 13, letterSpacing: 2.2 },
                TABULAR,
              ]}
              className="font-semibold"
            >
              {code}
            </Text>
            <Ionicons
              name={copied ? 'checkmark' : 'copy-outline'}
              size={12}
              color={copied ? colors.success : colors.faint}
            />
            {copied ? (
              <Text
                style={{ color: colors.success }}
                className="text-[10px] font-medium"
              >
                Tersalin
              </Text>
            ) : null}
          </Pressable>
        </View>

        <ThemeToggle />
        <IconButton
          icon="share-social-outline"
          accessibilityLabel="Bagikan room"
          onPress={() => void shareRoom()}
        />
      </View>
    </View>
  );
}
