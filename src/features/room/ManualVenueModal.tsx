import { useState } from 'react';
import {
  ActivityIndicator,
  Modal,
  Pressable,
  ScrollView,
  Text,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Button, IconButton } from '@/components/ui/Button';
import { TextField } from '@/components/ui/TextField';
import {
  searchPlaces,
  type PlaceSearchResult,
} from '@/services/placeSearchService';
import { useTheme } from '@/theme/ThemeProvider';
import { TYPE } from '@/theme/type';
import type { LatLng } from '@/types/database';
import { formatDistanceKm } from '@/utils/geo';

interface ManualVenueModalProps {
  visible: boolean;
  centroid: LatLng;
  busy: boolean;
  onClose: () => void;
  onSelect: (place: PlaceSearchResult) => void;
}

export function ManualVenueModal({
  visible,
  centroid,
  busy,
  onClose,
  onSelect,
}: ManualVenueModalProps) {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();

  const [query, setQuery] = useState('');
  const [results, setResults] = useState<PlaceSearchResult[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [hasSearched, setHasSearched] = useState(false);

  const resetSearch = () => {
    setQuery('');
    setResults([]);
    setError(null);
    setHasSearched(false);
    setIsSearching(false);
  };

  const runSearch = async () => {
    if (query.trim().length < 2) {
      setError('Tulis minimal 2 huruf nama tempat.');
      return;
    }

    setError(null);
    setIsSearching(true);
    setHasSearched(true);

    try {
      const found = await searchPlaces(query, centroid);
      setResults(found);
    } catch {
      setResults([]);
      setError(
        'Pencarian nama sedang tidak bisa dipakai. Pakai "Tambah lewat pin" saja.',
      );
    } finally {
      setIsSearching(false);
    }
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      statusBarTranslucent
      onShow={resetSearch}
      onRequestClose={onClose}
    >
      <View className="flex-1 justify-end">
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Tutup pencarian venue"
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
          className="max-h-[82%] rounded-t-2xl border-t px-5 pt-4"
        >
          <View className="flex-row items-center justify-between">
            <View className="flex-1">
              <Text style={[{ color: colors.ink }, TYPE.heading]}>
                Cari venue
              </Text>
              <Text style={[{ color: colors.muted }, TYPE.label]}>
                Cari nama tempat di sekitar titik tengah
              </Text>
            </View>
            <IconButton
              icon="close"
              accessibilityLabel="Tutup"
              onPress={onClose}
            />
          </View>

          <View className="mt-4 flex-row items-start gap-2">
            <View className="flex-1">
              <TextField
                value={query}
                onChangeText={(value) => setQuery(value)}
                placeholder="Contoh: Rumah Pohon"
                returnKeyType="search"
                onSubmitEditing={() => void runSearch()}
                autoCorrect={false}
                icon="search"
                containerClassName="flex-1"
              />
            </View>
            <Button
              label="Cari"
              size="sm"
              loading={isSearching}
              disabled={isSearching || busy}
              onPress={() => void runSearch()}
            />
          </View>

          {error ? (
            <Text
              style={[{ color: colors.danger }, TYPE.label]}
              className="mt-2"
            >
              {error}
            </Text>
          ) : null}

          <ScrollView
            className="mt-3"
            keyboardShouldPersistTaps="handled"
            contentContainerStyle={{ paddingBottom: 8 }}
          >
            {isSearching ? (
              <View className="items-center py-8">
                <ActivityIndicator color={colors.accent} />
              </View>
            ) : hasSearched && results.length === 0 ? (
              <View className="py-6">
                <Text style={[{ color: colors.ink }, TYPE.subheading]}>
                  Tidak ketemu
                </Text>
                <Text
                  style={[{ color: colors.muted }, TYPE.small]}
                  className="mt-1"
                >
                  Tempat ini mungkin belum ada di OpenStreetMap. Tutup jendela
                  ini, lalu pakai "Tambah lewat pin" untuk menaruh lokasinya
                  sendiri.
                </Text>
              </View>
            ) : (
              results.map((place) => (
                <Pressable
                  key={place.osmId}
                  accessibilityRole="button"
                  accessibilityLabel={`Tambah ${place.name}`}
                  disabled={busy}
                  onPress={() => onSelect(place)}
                  style={{ borderColor: colors.line }}
                  className="flex-row items-center gap-3 border-b py-3 active:opacity-60"
                >
                  <View
                    style={{ backgroundColor: colors.accentSoft }}
                    className="h-9 w-9 items-center justify-center rounded-full"
                  >
                    <Ionicons name="pin" size={15} color={colors.accent} />
                  </View>

                  <View className="flex-1">
                    <Text
                      style={[
                        TYPE.small,
                        { color: colors.ink, fontWeight: '600' as const },
                      ]}
                      numberOfLines={1}
                    >
                      {place.name}
                    </Text>
                    <Text
                      style={[{ color: colors.muted }, TYPE.label]}
                      className="mt-0.5"
                      numberOfLines={1}
                    >
                      {place.address ?? 'Alamat tidak tersedia'} ·{' '}
                      {formatDistanceKm(place.distanceKm)} dari titik tengah
                    </Text>
                  </View>

                  <Ionicons
                    name="add-circle-outline"
                    size={20}
                    color={colors.accent}
                  />
                </Pressable>
              ))
            )}
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}
