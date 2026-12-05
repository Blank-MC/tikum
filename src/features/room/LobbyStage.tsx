import { ScrollView, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Avatar } from '@/components/ui/Avatar';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Crosshair } from '@/components/ui/Crosshair';
import { TextField } from '@/components/ui/TextField';
import { useTheme } from '@/theme/ThemeProvider';
import { TABULAR, TYPE } from '@/theme/type';
import {
  hasLocation,
  type LatLng,
  type Participant,
  type Room,
} from '@/types/database';
import {
  formatCoordinate,
  formatExpiry,
  formatRelativeTime,
} from '@/utils/time';

interface LobbyStageProps {
  room: Room;
  participants: Participant[];
  currentParticipant: Participant | null;
  isHost: boolean;
  pickerMode: boolean;
  pickerCenter: LatLng | null;
  isLocationBusy: boolean;
  locationError: string | null;
  onUseGps: () => void;
  onStartPicker: () => void;
  onCancelPicker: () => void;
  onConfirmPicker: () => void;
  onFindMidpoint: () => void;
  isFinding: boolean;
  radiusKmInput: string;
  onRadiusKmInputChange: (value: string) => void;
  selectedAreaLabel: string | null;
  onOpenAreaSearch: () => void;
}

export function LobbyStage({
  room,
  participants,
  currentParticipant,
  isHost,
  pickerMode,
  pickerCenter,
  isLocationBusy,
  locationError,
  onUseGps,
  onStartPicker,
  onCancelPicker,
  onConfirmPicker,
  onFindMidpoint,
  isFinding,
  radiusKmInput,
  onRadiusKmInputChange,
  selectedAreaLabel,
  onOpenAreaSearch,
}: LobbyStageProps) {
  const insets = useSafeAreaInsets();
  const { colors } = useTheme();

  const readyCount = participants.filter(hasLocation).length;
  const currentIsReady = Boolean(
    currentParticipant && hasLocation(currentParticipant),
  );

  const sortedParticipants = [...participants].sort((a, b) => {
    const hostDelta =
      Number(b.user_id === room.host_id) - Number(a.user_id === room.host_id);
    if (hostDelta !== 0) return hostDelta;

    const readyDelta = Number(b.is_ready) - Number(a.is_ready);
    if (readyDelta !== 0) return readyDelta;

    return a.display_name.localeCompare(b.display_name);
  });

  return (
    <ScrollView
      className="flex-1"
      showsVerticalScrollIndicator={false}
      contentContainerStyle={{
        paddingHorizontal: 20,
        paddingTop: 16,
        paddingBottom: insets.bottom + 32,
        gap: 16,
      }}
    >
      {!currentParticipant ? (
        <Card tone="quiet">
          <Text style={[{ color: colors.ink }, TYPE.subheading]}>
            Menyiapkan profil kamu...
          </Text>
          <Text
            style={[{ color: colors.muted }, TYPE.small]}
            className="mt-1"
          >
            Peserta sedang dimuat dari room. Tunggu sebentar.
          </Text>
        </Card>
      ) : pickerMode ? (
        <Card tone="quiet" className="gap-3">
          <View className="flex-row items-start justify-between gap-3">
            <View className="flex-1">
              <Text
                style={[{ color: colors.ink }, TYPE.heading]}
              >
                Pilih pin manual
              </Text>
              <Text
                style={[{ color: colors.muted }, TYPE.small]}
                className="mt-1"
              >
                Alamat asli tidak ikut dibagikan. Geser peta sampai pin pas.
              </Text>
            </View>
            <Crosshair size={22} color={colors.warning} opacity={0.8} />
          </View>

          <View
            style={{
              backgroundColor: colors.surface,
              borderColor: colors.line,
            }}
            className="rounded-lg border px-3 py-2.5"
          >
            <Text style={[{ color: colors.faint }, TYPE.label]}>
              Pin yang akan dibagikan
            </Text>
            <Text
              style={[
                TYPE.small,
                { color: colors.ink, fontWeight: '500' as const },
                TABULAR,
              ]}
              className="mt-0.5"
            >
              {pickerCenter
                ? formatCoordinate(pickerCenter.lat, pickerCenter.lng)
                : 'Geser peta untuk memilih titik'}
            </Text>
          </View>

          <View className="flex-row gap-2">
            <Button
              label="Pakai pin ini"
              icon="checkmark"
              size="sm"
              fullWidth={false}
              className="flex-1"
              loading={isLocationBusy}
              disabled={!pickerCenter || isLocationBusy}
              onPress={onConfirmPicker}
            />
            <Button
              label="Batal"
              variant="secondary"
              size="sm"
              fullWidth={false}
              className="flex-1"
              disabled={isLocationBusy}
              onPress={onCancelPicker}
            />
          </View>
        </Card>
      ) : (
        <Card className="gap-3">
          <View className="flex-row items-center justify-between gap-3">
            <Text
              style={[{ color: colors.ink }, TYPE.heading]}
            >
              Lokasi kamu
            </Text>
            <View className="flex-row items-center gap-1.5">
              <View
                style={{
                  backgroundColor: currentIsReady
                    ? colors.success
                    : colors.warning,
                }}
                className="h-1.5 w-1.5 rounded-full"
              />
              <Text
                style={{
                  color: currentIsReady ? colors.success : colors.warning,
                  ...TYPE.label,
                }}
              >
                {currentIsReady ? 'Siap' : 'Belum dibagikan'}
              </Text>
            </View>
          </View>

          {currentIsReady && currentParticipant ? (
            <View
              style={{
                backgroundColor: colors.surfaceAlt,
                borderColor: colors.line,
              }}
              className="rounded-lg border px-3 py-2.5"
            >
              <View className="flex-row items-center justify-between gap-2">
                <Text
                  style={[
                    TYPE.small,
                    { color: colors.ink, fontWeight: '500' as const },
                  ]}
                >
                  {currentParticipant.location_label ?? 'Lokasi dibagikan'}
                </Text>
                <Text
                  style={[{ color: colors.faint }, TYPE.micro]}
                >
                  {formatRelativeTime(currentParticipant.updated_at)}
                </Text>
              </View>
              <Text
                style={[{ color: colors.muted }, TYPE.label, TABULAR]}
                className="mt-1"
              >
                {formatCoordinate(
                  currentParticipant.lat as number,
                  currentParticipant.lng as number,
                )}
              </Text>
            </View>
          ) : (
            <Text
              style={[{ color: colors.muted }, TYPE.small]}
            >
              Pilih cara membagikan lokasi. Teman di room hanya melihat pin
              yang kamu setujui.
            </Text>
          )}

          <View className="flex-row gap-2">
            <Button
              label={currentIsReady ? 'Perbarui GPS' : 'Gunakan GPS'}
              icon="locate"
              variant={currentIsReady ? 'secondary' : 'primary'}
              size="sm"
              fullWidth={false}
              className="flex-1"
              loading={isLocationBusy}
              disabled={isLocationBusy || isFinding}
              onPress={onUseGps}
            />
            <Button
              label="Pin manual"
              icon="map-outline"
              variant="secondary"
              size="sm"
              fullWidth={false}
              className="flex-1"
              disabled={isLocationBusy || isFinding}
              onPress={onStartPicker}
            />
          </View>

          {locationError ? (
            <View
              style={{ backgroundColor: colors.dangerSoft }}
              className="flex-row items-start gap-2 rounded-lg px-3 py-2"
            >
              <Ionicons
                name="alert-circle"
                size={14}
                color={colors.danger}
                style={{ marginTop: 1 }}
              />
              <Text
                style={[{ color: colors.danger }, TYPE.label]}
                className="flex-1"
              >
                {locationError}
              </Text>
            </View>
          ) : null}
        </Card>
      )}

      {isHost ? (
        <Card tone="accent" className="gap-3">
          <View className="flex-row items-start justify-between gap-3">
            <View className="flex-1">
              <Text
                style={[{ color: colors.ink }, TYPE.heading]}
              >
                Cari titik tengah adil
              </Text>
              <Text
                style={[{ color: colors.muted }, TYPE.small]}
                className="mt-1"
              >
                Bukan centroid biasa. Waktu tempuh semua peserta ikut dihitung.
              </Text>
            </View>
            <Crosshair size={22} color={colors.accent} opacity={0.7} />
          </View>

          <TextField
            label="Radius pencarian (km)"
            value={radiusKmInput}
            onChangeText={(value) =>
              onRadiusKmInputChange(
                value.replace(/[^0-9.,]/g, '').slice(0, 5),
              )
            }
            placeholder="2,5"
            keyboardType="decimal-pad"
            inputMode="decimal"
            returnKeyType="done"
            hint="0,5 - 10 km. Semakin besar, pencarian bisa lebih lambat."
          />

          <View
            style={{
              backgroundColor: colors.surface,
              borderColor: colors.line,
            }}
            className="flex-row items-center gap-3 rounded-lg border px-3 py-2.5"
          >
            <View className="flex-1">
              <Text style={[{ color: colors.faint }, TYPE.label]}>
                Area pencarian
              </Text>
              <Text
                style={[
                  TYPE.small,
                  { color: colors.ink, fontWeight: '500' as const },
                ]}
                className="mt-0.5"
                numberOfLines={1}
              >
                {selectedAreaLabel ?? 'Titik tengah peserta'}
              </Text>
            </View>
            <Button
              label="Ubah"
              icon="map-outline"
              variant="outline"
              size="sm"
              fullWidth={false}
              disabled={isFinding}
              onPress={onOpenAreaSearch}
            />
          </View>

          <Button
            label="Cari titik tengah"
            icon="search"
            loading={isFinding}
            disabled={readyCount < 2 || isFinding}
            onPress={onFindMidpoint}
          />

          <Text
            style={[{ color: colors.muted }, TYPE.label]}
          >
            {readyCount < 2
              ? `Butuh minimal 2 peserta dengan lokasi. Saat ini ${readyCount} siap.`
              : `${readyCount} peserta siap. Venue dicari dari ${
                  selectedAreaLabel ?? 'titik tengah'
                }.`}
          </Text>
          <Text style={[{ color: colors.faint }, TYPE.label]}>
            Kalau hasilnya kosong, pilih area lain di sekitar titik tengah atau
            tambah venue lewat pin setelah masuk voting.
          </Text>
        </Card>
      ) : (
        <Card tone="quiet" className="flex-row items-start gap-3">
          <Ionicons
            name="time-outline"
            size={16}
            color={colors.warning}
            style={{ marginTop: 1 }}
          />
          <View className="flex-1">
            <Text
              style={[{ color: colors.ink }, TYPE.subheading]}
            >
              Menunggu host
            </Text>
            <Text
              style={[{ color: colors.muted }, TYPE.small]}
              className="mt-0.5"
            >
              Hasil titik tengah muncul otomatis begitu host mencarinya.
            </Text>
          </View>
        </Card>
      )}

      <Card tone="plain" padded={false}>
        <View className="flex-row items-baseline justify-between px-4 pb-2 pt-4">
          <Text
            style={[{ color: colors.ink }, TYPE.subheading]}
          >
            Peserta
          </Text>
          <Text
            style={[{ color: colors.muted }, TYPE.label]}
          >
            {readyCount} dari {participants.length} siap
          </Text>
        </View>

        <View className="px-4 pb-1">
          {sortedParticipants.map((participant, index) => {
            const ready = hasLocation(participant);
            const isMe = participant.id === currentParticipant?.id;
            const isRoomHost = participant.user_id === room.host_id;

            return (
              <View
                key={participant.id}
                style={{
                  borderColor: colors.line,
                  borderTopWidth: index > 0 ? 1 : 0,
                }}
                className="flex-row items-center gap-3 py-3"
              >
                <Avatar
                  name={participant.display_name}
                  color={participant.avatar_color}
                  size="sm"
                />

                <View className="flex-1">
                  <View className="flex-row items-center gap-1.5">
                    <Text
                      style={[
                        TYPE.small,
                        { color: colors.ink, fontWeight: '500' as const },
                      ]}
                      className="max-w-[132px]"
                      numberOfLines={1}
                    >
                      {participant.display_name}
                    </Text>
                    {isRoomHost ? (
                      <Text
                        style={[{ color: colors.warning }, TYPE.micro]}
                      >
                        Host
                      </Text>
                    ) : null}
                    {isMe ? (
                      <Text
                        style={[{ color: colors.accent }, TYPE.micro]}
                      >
                        Kamu
                      </Text>
                    ) : null}
                  </View>
                  <Text
                    style={[{ color: colors.faint }, TYPE.label]}
                    className="mt-0.5"
                    numberOfLines={1}
                  >
                    {ready
                      ? `${participant.location_label ?? 'Lokasi dibagikan'} · ${formatRelativeTime(participant.updated_at)}`
                      : 'Belum membagikan lokasi'}
                  </Text>
                </View>

                <Text
                  style={{
                    color: ready ? colors.success : colors.faint,
                    ...TYPE.label,
                  }}
                  className="font-medium"
                >
                  {ready ? 'Siap' : 'Menunggu'}
                </Text>
              </View>
            );
          })}
        </View>
      </Card>

      <View className="flex-row items-start gap-2 px-1">
        <Ionicons
          name="lock-closed-outline"
          size={12}
          color={colors.faint}
          style={{ marginTop: 2 }}
        />
        <View className="flex-1">
          <Text
            style={[{ color: colors.faint }, TYPE.small]}
          >
            Lokasi hanya terlihat oleh peserta room. Room dan semua pin
            otomatis kedaluwarsa dalam 24 jam.
          </Text>
          <Text
            style={[{ color: colors.muted }, TYPE.micro]}
            className="mt-1"
          >
            {formatExpiry(room.expires_at)}
          </Text>
        </View>
      </View>
    </ScrollView>
  );
}
