import { ActivityIndicator, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Button } from '@/components/ui/Button';
import { useTheme } from '@/theme/ThemeProvider';
import { TABULAR, TYPE } from '@/theme/type';

export function RoomGate({
  code,
  title,
  message,
  loading = false,
  onBack,
  onRetry,
}: {
  code: string;
  title: string;
  message: string;
  loading?: boolean;
  onBack: () => void;
  onRetry?: () => void;
}) {
  const insets = useSafeAreaInsets();
  const { colors } = useTheme();

  return (
    <View
      style={{
        backgroundColor: colors.bg,
        paddingTop: insets.top,
        paddingBottom: insets.bottom,
      }}
      className="flex-1 items-center justify-center px-6"
    >
      {loading ? (
        <>
          <View
            style={{
              backgroundColor: colors.surface,
              borderColor: colors.line,
            }}
            className="h-14 w-14 items-center justify-center rounded-xl border"
          >
            <ActivityIndicator size="small" color={colors.accent} />
          </View>
          <Text
            style={[{ color: colors.ink }, TYPE.heading]}
            className="mt-5 text-center"
          >
            {title}
          </Text>
          <Text
            style={[{ color: colors.muted }, TYPE.small]}
            className="mt-1 text-center"
          >
            {message}
          </Text>
          <Text
            style={[
              { color: colors.accent, fontSize: 13, letterSpacing: 2.4 },
              TABULAR,
            ]}
            className="mt-3 font-semibold"
          >
            {code}
          </Text>
        </>
      ) : (
        <>
          <View
            style={{
              backgroundColor: colors.dangerSoft,
              borderColor: colors.line,
            }}
            className="h-14 w-14 items-center justify-center rounded-xl border"
          >
            <Ionicons
              name="alert-circle-outline"
              size={26}
              color={colors.danger}
            />
          </View>
          <Text
            style={[{ color: colors.ink }, TYPE.heading]}
            className="mt-5 text-center"
          >
            {title}
          </Text>
          <Text
            style={[{ color: colors.muted }, TYPE.small]}
            className="mt-2 text-center"
          >
            {message}
          </Text>

          <View className="mt-6 w-full gap-2">
            {onRetry ? (
              <Button label="Coba lagi" icon="refresh" onPress={onRetry} />
            ) : null}
            <Button
              label="Kembali ke beranda"
              variant="secondary"
              icon="home-outline"
              onPress={onBack}
            />
          </View>
        </>
      )}
    </View>
  );
}
