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
  MAX_AREA_DISTANCE_KM,
  searchAreas,
  suggestAreas,
  type AreaSuggestion,
} from '@/services/areaSearchService';
import { useTheme } from '@/theme/ThemeProvider';
import { TYPE } from '@/theme/type';
import type { LatLng } from '@/types/database';
import { formatDistanceKm } from '@/utils/geo';

interface AreaPickerModalProps {
  visible: boolean;
  centroid: LatLng;
  currentAreaId: string | null;
  currentAreaLabel: string | null;
  busy: boolean;
  onClose: () => void;
  onSelect: (area: AreaSuggestion | null) => void;
}

function AreaOption({
  area,
  active,
  busy,
  onPress,
}: {
  area: AreaSuggestion;
  active: boolean;
  busy: boolean;
  onPress: () => void;
}) {
  const { colors } = useTheme();
  const tooFar = area.distanceKm > MAX_AREA_DISTANCE_KM;
  const disabled = busy || tooFar;

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`Pilih area ${area.name}`}
      accessibilityState={{ disabled, selected: active }}
      disabled={disabled}
      onPress={onPress}
      style={{
        borderColor: active ? colors.accentBorder : colors.line,
        backgroundColor: active ? colors.accentSoft : 'transparent',
        opacity: disabled && !active ? 0.45 : 1,
      }}
      className="min-h-11 flex-row items-center gap-3 border-b py-2.5 active:opacity-60"
    >
      <View
        style={{ backgroundColor: colors.surfaceAlt }}
        className="h-9 w-9 items-center justify-center rounded-full"
      >
        <Ionicons name="business-outline" size={15} color={colors.accent} />
      </View>

      <View className="flex-1">
        <Text
          style={[
            TYPE.small,
            { color: colors.ink, fontWeight: '600' as const },
          ]}
          numberOfLines={1}
        >
          {area.name}
        </Text>
        <Text
          style={[{ color: colors.muted }, TYPE.label]}
          className="mt-0.5"
          numberOfLines={1}
        >
          {area.kindLabel} · {formatDistanceKm(area.distanceKm)} dari titik
          tengah
          {tooFar ? ` · maksimal ${MAX_AREA_DISTANCE_KM} km` : ''}
        </Text>
      </View>

      {active ? (
        <Ionicons name="checkmark-circle" size={19} color={colors.accent} />
      ) : tooFar ? (
        <Ionicons name="alert-circle-outline" size={18} color={colors.faint} />
      ) : (
        <Ionicons name="chevron-forward" size={16} color={colors.faint} />
      )}
    </Pressable>
  );
}

export function AreaPickerModal({
  visible,
  centroid,
  currentAreaId,
  currentAreaLabel,
  busy,
  onClose,
  onSelect,
}: AreaPickerModalProps) {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();

  const [query, setQuery] = useState('');
  const [suggestions, setSuggestions] = useState<AreaSuggestion[]>([]);
  const [loadingSuggestions, setLoadingSuggestions] = useState(false);
  const [suggestionError, setSuggestionError] = useState<string | null>(null);
  const [results, setResults] = useState<AreaSuggestion[] | null>(null);
  const [isSearching, setIsSearching] = useState(false);
  const [searchError, setSearchError] = useState<string | null>(null);

  const loadSuggestions = () => {
    setQuery('');
    setResults(null);
    setSearchError(null);
    setSuggestionError(null);
    setLoadingSuggestions(true);
    setSuggestions([]);

    void suggestAreas({ lat: centroid.lat, lng: centroid.lng })
      .then((found) => {
        setSuggestions(found);
      })
      .catch(() => {
        setSuggestionError(
          'Nama area di sekitar titik tengah belum bisa dibaca. Ketik nama area di atas.',
        );
      })
      .finally(() => {
        setLoadingSuggestions(false);
      });
  };

  const runSearch = async () => {
    if (query.trim().length < 2) {
      setSearchError('Tulis minimal 2 huruf nama area.');
      return;
    }

    setSearchError(null);
    setIsSearching(true);
    setResults(null);

    try {
      const found = await searchAreas(query, {
        lat: centroid.lat,
        lng: centroid.lng,
      });
      setResults(found);
    } catch {
      setResults([]);
      setSearchError(
        'Pencarian area sedang tidak bisa dipakai. Coba lagi sebentar.',
      );
    } finally {
      setIsSearching(false);
    }
  };

  const isCurrent = (area: AreaSuggestion) =>
    area.id === currentAreaId ||
    (currentAreaLabel !== null &&
      area.name.toLowerCase() === currentAreaLabel.toLowerCase());

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      statusBarTranslucent
      onShow={loadSuggestions}
      onRequestClose={onClose}
    >
      <View className="flex-1 justify-end">
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Tutup pencarian area"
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
          className="max-h-[88%] rounded-t-2xl border-t px-5 pt-4"
        >
          <View className="flex-row items-start justify-between gap-3">
            <View className="flex-1">
              <Text style={[{ color: colors.ink }, TYPE.heading]}>
                Cari area lain
              </Text>
              <Text
                style={[{ color: colors.muted }, TYPE.small]}
                className="mt-1"
              >
                Pindahkan pusat pencarian venue, bukan hasil akhirnya. Skor
                tetap dihitung dari waktu tempuh semua peserta.
              </Text>
            </View>
            <IconButton
              icon="close"
              accessibilityLabel="Tutup"
              onPress={onClose}
            />
          </View>

          {currentAreaLabel ? (
            <View
              style={{
                backgroundColor: colors.accentSoft,
                borderColor: colors.accentBorder,
              }}
              className="mt-3 flex-row items-center gap-2 rounded-lg border px-3 py-2"
            >
              <Ionicons name="pin" size={13} color={colors.accent} />
              <Text
                style={[{ color: colors.ink }, TYPE.label]}
                className="flex-1"
                numberOfLines={1}
              >
                Area aktif: {currentAreaLabel}
              </Text>
            </View>
          ) : null}

          <View className="mt-4 flex-row items-start gap-2">
            <View className="flex-1">
              <TextField
                value={query}
                onChangeText={(value) => setQuery(value)}
                placeholder="Contoh: Jaksel, Menteng, Bekasi"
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

          {searchError ? (
            <Text
              style={[{ color: colors.danger }, TYPE.label]}
              className="mt-2"
            >
              {searchError}
            </Text>
          ) : null}

          <ScrollView
            className="mt-4"
            keyboardShouldPersistTaps="handled"
            contentContainerStyle={{ paddingBottom: 8 }}
          >
            <View className="flex-row items-center justify-between">
              <Text style={[{ color: colors.ink }, TYPE.subheading]}>
                Di sekitar titik tengah
              </Text>
              {loadingSuggestions ? (
                <ActivityIndicator size="small" color={colors.accent} />
              ) : null}
            </View>

            {loadingSuggestions && suggestions.length === 0 ? (
              <Text
                style={[{ color: colors.muted }, TYPE.label]}
                className="mt-1"
              >
                Membaca nama kecamatan dan kota terdekat...
              </Text>
            ) : suggestions.length === 0 ? (
              <Text
                style={[{ color: colors.muted }, TYPE.label]}
                className="mt-1"
              >
                Belum ada saran area. Ketik nama area di kolom pencarian.
              </Text>
            ) : (
              <View className="mt-2 flex-row flex-wrap gap-2">
                {suggestions.map((area) => {
                  const active = isCurrent(area);
                  const tooFar = area.distanceKm > MAX_AREA_DISTANCE_KM;

                  return (
                    <Pressable
                      key={area.id}
                      accessibilityRole="button"
                      accessibilityLabel={`Pilih area ${area.name}`}
                      accessibilityState={{
                        disabled: busy || tooFar,
                        selected: active,
                      }}
                      disabled={busy || tooFar}
                      onPress={() => onSelect(area)}
                      style={{
                        borderColor: active ? colors.accent : colors.line,
                        backgroundColor: active
                          ? colors.accentSoft
                          : colors.surfaceAlt,
                        opacity: tooFar ? 0.45 : 1,
                      }}
                      className="min-h-11 flex-row items-center gap-1.5 rounded-full border px-3.5 active:opacity-70"
                    >
                      <Text
                        style={[
                          TYPE.small,
                          { color: colors.ink, fontWeight: '500' as const },
                        ]}
                        numberOfLines={1}
                      >
                        {area.name}
                      </Text>
                      <Text style={[{ color: colors.faint }, TYPE.micro]}>
                        {formatDistanceKm(area.distanceKm)}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            )}

            {suggestionError ? (
              <Text
                style={[{ color: colors.muted }, TYPE.label]}
                className="mt-2"
              >
                {suggestionError}
              </Text>
            ) : null}

            {results !== null ? (
              <View className="mt-5">
                <Text style={[{ color: colors.ink }, TYPE.subheading]}>
                  Hasil pencarian
                </Text>

                {isSearching ? (
                  <View className="items-center py-8">
                    <ActivityIndicator color={colors.accent} />
                  </View>
                ) : results.length === 0 ? (
                  <View className="py-4">
                    <Text style={[{ color: colors.ink }, TYPE.small]}>
                      Area tidak ketemu
                    </Text>
                    <Text
                      style={[{ color: colors.muted }, TYPE.label]}
                      className="mt-1"
                    >
                      Coba nama lain, misalnya nama kecamatan atau kota lengkap.
                    </Text>
                  </View>
                ) : (
                  <View className="mt-1">
                    {results.map((area) => (
                      <AreaOption
                        key={area.id}
                        area={area}
                        active={isCurrent(area)}
                        busy={busy}
                        onPress={() => onSelect(area)}
                      />
                    ))}
                  </View>
                )}
              </View>
            ) : null}

            {currentAreaLabel ? (
              <View className="mt-4">
                <Button
                  label="Kembali ke titik tengah peserta"
                  icon="locate"
                  variant="outline"
                  size="sm"
                  disabled={busy}
                  onPress={() => onSelect(null)}
                />
                <Text
                  style={[{ color: colors.faint }, TYPE.label]}
                  className="mt-2"
                >
                  Pencarian kembali memakai centroid peserta. Daftar venue dan
                  suara akan diperbarui.
                </Text>
              </View>
            ) : null}
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}
