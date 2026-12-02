import { ScrollView, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Avatar } from '@/components/ui/Avatar';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { cn } from '@/utils/cn';
import { hasLocation, type LatLng, type Participant, type Room } from '@/types/database';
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
}: LobbyStageProps) {
  const insets = useSafeAreaInsets();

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
        paddingTop: 10,
        paddingBottom: insets.bottom + 32,
        gap: 14,
      }}
    >
      {!currentParticipant ? (
        <Card tone="quiet">
          <Text className="text-sm font-bold text-ink">
            Menyiapkan profil kamu...
          </Text>
          <Text className="mt-1 text-xs leading-5 text-muted">
            Peserta sedang dimuat dari room. Tunggu sebentar.
          </Text>
        </Card>
      ) : pickerMode ? (
        <Card tone="default" className="border-amber/40 bg-amber/10">
          <View className="flex-row items-center justify-between">
            <View className="flex-row items-center gap-2">
              <View className="h-8 w-8 items-center justify-center rounded-full bg-amber/20">
                <Ionicons name="pin-outline" size={16} color="#F59E0B" />
              </View>
              <View>
                <Text className="text-sm font-extrabold text-ink">
                  Pilih pin manual
                </Text>
                <Text className="text-[11px] text-amber">
                  Alamat asli tidak ikut dibagikan
                </Text>
              </View>
            </View>
            <Badge label="Mode pin" variant="warning" dot />
          </View>

          <View className="mt-3 rounded-2xl border border-white/10 bg-background/50 px-3 py-2.5">
            <Text className="text-[10px] font-bold uppercase tracking-[0.16em] text-faint">
              Pin yang akan dibagikan
            </Text>
            <Text className="mt-1 text-sm font-bold text-ink">
              {pickerCenter
                ? formatCoordinate(pickerCenter.lat, pickerCenter.lng)
                : 'Geser peta untuk memilih titik'}
            </Text>
          </View>

          <View className="mt-3 flex-row gap-2">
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
        <Card tone="default">
          <View className="flex-row items-center justify-between">
            <View className="flex-row items-center gap-2">
              <View className="h-8 w-8 items-center justify-center rounded-full bg-primary/15">
                <Ionicons name="navigate" size={15} color="#10B981" />
              </View>
              <Text className="text-sm font-extrabold text-ink">
                Lokasi kamu
              </Text>
            </View>
            <Badge
              variant={currentIsReady ? 'success' : 'warning'}
              label={currentIsReady ? 'Siap' : 'Belum dibagikan'}
              dot
            />
          </View>

          {currentIsReady && currentParticipant ? (
            <View className="mt-3 rounded-2xl border border-white/5 bg-surfaceAlt px-3 py-2.5">
              <View className="flex-row items-center justify-between gap-2">
                <Text className="text-xs font-bold text-primary">
                  {currentParticipant.location_label ?? 'Lokasi dibagikan'}
                </Text>
                <Text className="text-[10px] text-faint">
                  {formatRelativeTime(currentParticipant.updated_at)}
                </Text>
              </View>
              <Text className="mt-1 text-[11px] text-muted">
                {formatCoordinate(
                  currentParticipant.lat as number,
                  currentParticipant.lng as number,
                )}
              </Text>
            </View>
          ) : (
            <Text className="mt-2 text-xs leading-5 text-muted">
              Pilih cara membagikan lokasi. Teman di room hanya melihat pin
              yang kamu setujui.
            </Text>
          )}

          <View className="mt-3 flex-row gap-2">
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
            <View className="mt-3 flex-row items-start gap-2 rounded-xl bg-danger/10 px-3 py-2">
              <Ionicons
                name="alert-circle"
                size={14}
                color="#F43F5E"
                style={{ marginTop: 1 }}
              />
              <Text className="flex-1 text-[11px] leading-4 text-danger">
                {locationError}
              </Text>
            </View>
          ) : null}
        </Card>
      )}

      {isHost ? (
        <Card tone="accent" className="gap-3">
          <View className="flex-row items-center gap-2.5">
            <View className="h-9 w-9 items-center justify-center rounded-full bg-primary/20">
              <Ionicons name="git-compare-outline" size={17} color="#10B981" />
            </View>
            <View className="flex-1">
              <Text className="text-sm font-extrabold text-ink">
                Cari titik tengah adil
              </Text>
              <Text className="text-[11px] leading-4 text-muted">
                Bukan centroid biasa — waktu tempuh semua peserta ikut
                dihitung.
              </Text>
            </View>
          </View>

          <Button
            label="Cari Titik Tengah Adil"
            icon="search"
            loading={isFinding}
            disabled={readyCount < 2 || isFinding}
            onPress={onFindMidpoint}
          />

          <Text className="text-[11px] leading-4 text-faint">
            {readyCount < 2
              ? `Butuh minimal 2 peserta dengan lokasi. Saat ini ${readyCount} siap.`
              : `${readyCount} peserta siap. Venue dicari dalam radius 2,5 km dari titik tengah.`}
          </Text>
        </Card>
      ) : (
        <Card tone="quiet" className="flex-row items-center gap-3">
          <View className="h-9 w-9 items-center justify-center rounded-full bg-amber/10">
            <Ionicons name="time-outline" size={18} color="#F59E0B" />
          </View>
          <View className="flex-1">
            <Text className="text-sm font-bold text-ink">
              Menunggu host
            </Text>
            <Text className="mt-0.5 text-[11px] leading-4 text-muted">
              Hasil titik tengah muncul otomatis begitu host mencarinya.
            </Text>
          </View>
        </Card>
      )}

      <Card tone="default" padded={false}>
        <View className="flex-row items-center justify-between px-4 pt-4">
          <View className="flex-row items-center gap-2">
            <Ionicons name="people-outline" size={16} color="#94A3B8" />
            <Text className="text-sm font-extrabold text-ink">
              Peserta
            </Text>
          </View>
          <Text className="text-[11px] font-bold text-primary">
            {readyCount}/{participants.length} siap
          </Text>
        </View>

        <View className="mt-1 px-4 pb-2">
          {sortedParticipants.map((participant, index) => {
            const ready = hasLocation(participant);
            const isMe = participant.id === currentParticipant?.id;
            const isRoomHost = participant.user_id === room.host_id;

            return (
              <View
                key={participant.id}
                className={cn(
                  'flex-row items-center gap-3 py-3',
                  index > 0 && 'border-t border-white/5',
                )}
              >
                <Avatar
                  name={participant.display_name}
                  color={participant.avatar_color}
                  size="sm"
                />

                <View className="flex-1">
                  <View className="flex-row items-center gap-1.5">
                    <Text
                      className="max-w-[132px] text-sm font-bold text-ink"
                      numberOfLines={1}
                    >
                      {participant.display_name}
                    </Text>
                    {isRoomHost ? (
                      <Badge variant="warning" label="Host" />
                    ) : null}
                    {isMe ? (
                      <Text className="text-[9px] font-black uppercase tracking-wide text-primary">
                        Kamu
                      </Text>
                    ) : null}
                  </View>
                  <Text className="mt-0.5 text-[11px] text-faint" numberOfLines={1}>
                    {ready
                      ? `${participant.location_label ?? 'Lokasi dibagikan'} • ${formatRelativeTime(participant.updated_at)}`
                      : 'Belum membagikan lokasi'}
                  </Text>
                </View>

                <Badge
                  variant={ready ? 'success' : 'muted'}
                  label={ready ? 'Siap' : 'Memilih...'}
                  dot
                />
              </View>
            );
          })}
        </View>
      </Card>

      <View className="flex-row items-start gap-2 rounded-2xl bg-white/[0.03] px-3 py-3">
        <Ionicons
          name="lock-closed-outline"
          size={13}
          color="#64748B"
          style={{ marginTop: 1 }}
        />
        <View className="flex-1">
          <Text className="text-[11px] leading-4 text-faint">
            Lokasi hanya terlihat oleh peserta room. Room dan semua pin
            otomatis kedaluwarsa dalam 24 jam.
          </Text>
          <Text className="mt-1 text-[10px] font-semibold text-muted">
            {formatExpiry(room.expires_at)}
          </Text>
        </View>
      </View>
    </ScrollView>
  );
}
