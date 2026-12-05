import { useState } from 'react';
import {
  Modal,
  Pressable,
  Share,
  Text,
  View,
  useWindowDimensions,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as Clipboard from 'expo-clipboard';
import * as Haptics from 'expo-haptics';
import * as Linking from 'expo-linking';
import QRCode from 'react-native-qrcode-svg';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Button, IconButton } from '@/components/ui/Button';
import { useTheme } from '@/theme/ThemeProvider';
import { TABULAR, TYPE } from '@/theme/type';

interface ShareRoomModalProps {
  visible: boolean;
  code: string;
  title: string;
  onClose: () => void;
}

/**
 * Invite sheet. The QR encodes the same deep link that the share button sends,
 * so a guest can point their camera at the host's screen and land directly in
 * the room. The six-letter code stays visible as the low-tech fallback.
 */
export function ShareRoomModal({
  visible,
  code,
  title,
  onClose,
}: ShareRoomModalProps) {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const { width, height } = useWindowDimensions();

  const [copied, setCopied] = useState<'code' | 'link' | null>(null);

  const link = Linking.createURL(`room/${code}`);
  const qrSize = Math.max(
    160,
    Math.min(width - 148, Math.round(height * 0.3), 240),
  );

  const showCopied = (target: 'code' | 'link') => {
    setCopied(target);
    void Haptics.notificationAsync(
      Haptics.NotificationFeedbackType.Success,
    ).catch(() => undefined);
    setTimeout(() => setCopied(null), 1600);
  };

  const copyCode = async () => {
    await Clipboard.setStringAsync(code);
    showCopied('code');
  };

  const copyLink = async () => {
    await Clipboard.setStringAsync(link);
    showCopied('link');
  };

  const shareLink = async () => {
    await Share.share({
      title: `Gabung ${title} di Tikum`,
      message: `Ayo gabung "${title}" di Tikum!\n\nKode room: ${code}\nBuka: ${link}\n\nTikum mencari titik kumpul yang paling adil buat semua.`,
    });
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      statusBarTranslucent
      onRequestClose={onClose}
    >
      <View className="flex-1 justify-end">
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Tutup undangan room"
          onPress={onClose}
          className="flex-1"
          style={{ backgroundColor: 'rgba(10, 9, 7, 0.45)' }}
        />

        <View
          style={{
            backgroundColor: colors.surface,
            borderColor: colors.line,
            paddingBottom: insets.bottom + 20,
          }}
          className="rounded-t-2xl border-t px-5 pt-4"
        >
          <View className="flex-row items-start justify-between gap-3">
            <View className="flex-1">
              <Text style={[{ color: colors.ink }, TYPE.heading]}>
                Undang ke room
              </Text>
              <Text
                style={[{ color: colors.muted }, TYPE.small]}
                className="mt-1"
              >
                Teman bisa scan QR ini pakai kamera HP, atau buka link yang
                kamu bagikan.
              </Text>
            </View>
            <IconButton
              icon="close"
              accessibilityLabel="Tutup"
              onPress={onClose}
            />
          </View>

          <View className="mt-4 items-center">
            <View
              style={{
                backgroundColor: '#FFFFFF',
                borderColor: colors.line,
              }}
              className="rounded-2xl border p-4"
            >
              <QRCode
                value={link}
                size={qrSize}
                color="#14110D"
                backgroundColor="#FFFFFF"
                ecl="M"
              />
            </View>

            <Text
              style={[{ color: colors.faint }, TYPE.label]}
              className="mt-3"
            >
              Kode room
            </Text>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={`Salin kode room ${code}`}
              onPress={() => void copyCode()}
              hitSlop={8}
              className="mt-0.5 min-h-11 flex-row items-center gap-2 px-2 active:opacity-60"
            >
              <Text
                style={[
                  {
                    color: colors.ink,
                    fontSize: 26,
                    lineHeight: 32,
                    letterSpacing: 6,
                  },
                  TABULAR,
                ]}
                className="font-semibold"
              >
                {code}
              </Text>
              <Ionicons
                name={copied === 'code' ? 'checkmark' : 'copy-outline'}
                size={15}
                color={copied === 'code' ? colors.success : colors.faint}
              />
            </Pressable>
            {copied === 'code' ? (
              <Text style={[{ color: colors.success }, TYPE.micro]}>
                Kode tersalin
              </Text>
            ) : null}
          </View>

          <View className="mt-4 gap-2">
            <Button
              label="Bagikan link"
              icon="share-social-outline"
              onPress={() => void shareLink()}
            />
            <View className="flex-row gap-2">
              <Button
                label={copied === 'link' ? 'Link tersalin' : 'Salin link'}
                icon={copied === 'link' ? 'checkmark' : 'link-outline'}
                variant="secondary"
                size="sm"
                fullWidth={false}
                className="flex-1"
                onPress={() => void copyLink()}
              />
              <Button
                label={copied === 'code' ? 'Kode tersalin' : 'Salin kode'}
                icon={copied === 'code' ? 'checkmark' : 'copy-outline'}
                variant="secondary"
                size="sm"
                fullWidth={false}
                className="flex-1"
                onPress={() => void copyCode()}
              />
            </View>
          </View>

          <View className="mt-3 flex-row items-start gap-2">
            <Ionicons
              name="information-circle-outline"
              size={13}
              color={colors.faint}
              style={{ marginTop: 1 }}
            />
            <Text
              style={[{ color: colors.faint }, TYPE.label]}
              className="flex-1"
            >
              Link hanya membuka Tikum kalau aplikasinya sudah terpasang. Kalau
              belum, mereka tetap bisa memasukkan kode di atas.
            </Text>
          </View>
        </View>
      </View>
    </Modal>
  );
}
