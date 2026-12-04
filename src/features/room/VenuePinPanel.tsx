import { ScrollView, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { TextField } from '@/components/ui/TextField';
import { useTheme } from '@/theme/ThemeProvider';
import { TABULAR, TYPE } from '@/theme/type';
import type { LatLng } from '@/types/database';

interface VenuePinPanelProps {
  name: string;
  onNameChange: (value: string) => void;
  center: LatLng | null;
  busy: boolean;
  onCancel: () => void;
  onSave: () => void;
}

export function VenuePinPanel({
  name,
  onNameChange,
  center,
  busy,
  onCancel,
  onSave,
}: VenuePinPanelProps) {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();

  return (
    <ScrollView
      className="flex-1"
      keyboardShouldPersistTaps="handled"
      contentContainerStyle={{
        paddingHorizontal: 20,
        paddingTop: 16,
        paddingBottom: insets.bottom + 28,
        gap: 16,
      }}
    >
      <View>
        <Text style={[{ color: colors.muted }, TYPE.label]}>
          Venue baru
        </Text>
        <Text style={[{ color: colors.ink }, TYPE.title]} className="mt-1">
          Taruh pin venue
        </Text>
        <Text
          style={[{ color: colors.muted }, TYPE.small]}
          className="mt-2"
        >
          Geser peta sampai pin pas di lokasi tempatnya, lalu isi namanya.
          Tikum tetap menghitung waktu tempuh adil untuk semua peserta.
        </Text>
      </View>

      <Card className="gap-4">
        <TextField
          label="Nama venue"
          value={name}
          onChangeText={onNameChange}
          placeholder="Contoh: Rumah Goa"
          maxLength={120}
          autoCorrect={false}
          returnKeyType="done"
        />

        <View className="flex-row items-center gap-2">
          <Ionicons name="pin" size={14} color={colors.accent} />
          <Text
            style={[
              TYPE.small,
              { color: colors.ink, fontWeight: '500' as const },
              TABULAR,
            ]}
          >
            {center
              ? `${center.lat.toFixed(5)}, ${center.lng.toFixed(5)}`
              : 'Pin belum ditentukan'}
          </Text>
        </View>

        <View className="flex-row gap-2">
          <Button
            label="Batal"
            variant="secondary"
            size="sm"
            fullWidth={false}
            className="flex-1"
            disabled={busy}
            onPress={onCancel}
          />
          <Button
            label="Tambah venue"
            icon="add"
            size="sm"
            fullWidth={false}
            className="flex-1"
            loading={busy}
            disabled={busy}
            onPress={onSave}
          />
        </View>
      </Card>
    </ScrollView>
  );
}
