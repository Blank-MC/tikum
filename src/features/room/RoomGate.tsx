import { ActivityIndicator, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Button } from '@/components/ui/Button';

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

  return (
    <View
      className="flex-1 items-center justify-center bg-background px-6"
      style={{ paddingTop: insets.top, paddingBottom: insets.bottom }}
    >
      {loading ? (
        <>
          <View className="h-16 w-16 items-center justify-center rounded-3xl bg-primary/10">
            <ActivityIndicator size="large" color="#10B981" />
          </View>
          <Text className="mt-5 text-lg font-extrabold text-ink">
            {title}
          </Text>
          <Text className="mt-1 text-center text-sm leading-6 text-muted">
            {message}
          </Text>
          <Text className="mt-3 text-xs font-black tracking-[0.35em] text-primary">
            {code}
          </Text>
        </>
      ) : (
        <>
          <View className="h-16 w-16 items-center justify-center rounded-3xl bg-danger/10">
            <Ionicons name="alert-circle-outline" size={30} color="#F43F5E" />
          </View>
          <Text className="mt-5 text-center text-lg font-extrabold text-ink">
            {title}
          </Text>
          <Text className="mt-2 text-center text-sm leading-6 text-muted">
            {message}
          </Text>

          <View className="mt-6 w-full gap-2">
            {onRetry ? (
              <Button
                label="Coba lagi"
                icon="refresh"
                onPress={onRetry}
              />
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
