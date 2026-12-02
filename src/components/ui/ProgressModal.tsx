import { Ionicons } from '@expo/vector-icons';
import {
  ActivityIndicator,
  Modal,
  Text,
  View,
} from 'react-native';

import type {
  MidpointProgress,
  MidpointStep,
} from '@/services/midpointService';
import { cn } from '@/utils/cn';

const STEPS: { key: MidpointStep; label: string; icon: 'locate' | 'search' | 'git-compare' | 'speedometer' }[] = [
  { key: 'centroid', label: 'Hitung titik tengah', icon: 'locate' },
  { key: 'venues', label: 'Cari venue sekitar', icon: 'search' },
  { key: 'routing', label: 'Hitung waktu tempuh', icon: 'git-compare' },
  { key: 'scoring', label: 'Nilai keadilan', icon: 'speedometer' },
];

export function MidpointProgressModal({
  visible,
  progress,
}: {
  visible: boolean;
  progress: MidpointProgress | null;
}) {
  const activeStep = progress?.step ?? 'centroid';
  const activeIndex = STEPS.findIndex((step) => step.key === activeStep);

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      statusBarTranslucent
      onRequestClose={() => undefined}
    >
      <View className="flex-1 items-center justify-center bg-background/80 px-6">
        <View className="w-full max-w-sm rounded-3xl border border-white/10 bg-surface p-5">
          <View className="mb-4 flex-row items-center gap-3">
            <View className="h-10 w-10 items-center justify-center rounded-full bg-primary/15">
              <ActivityIndicator size="small" color="#10B981" />
            </View>
            <View className="flex-1">
              <Text className="text-base font-extrabold text-ink">
                Mencari titik adil
              </Text>
              <Text className="text-xs leading-5 text-muted">
                Layanan OSM publik bisa butuh 10–20 detik.
              </Text>
            </View>
          </View>

          <View className="gap-2">
            {STEPS.map((step, index) => {
              const done = index < activeIndex;
              const active = index === activeIndex;

              return (
                <View
                  key={step.key}
                  className={cn(
                    'flex-row items-center gap-3 rounded-2xl border px-3 py-2.5',
                    active
                      ? 'border-primary/40 bg-primary/10'
                      : 'border-transparent bg-surfaceAlt',
                  )}
                >
                  <View
                    className={cn(
                      'h-7 w-7 items-center justify-center rounded-full',
                      done
                        ? 'bg-primary/20'
                        : active
                          ? 'bg-primary'
                          : 'bg-white/5',
                    )}
                  >
                    {done ? (
                      <Ionicons name="checkmark" size={14} color="#10B981" />
                    ) : (
                      <Ionicons
                        name={step.icon}
                        size={13}
                        color={active ? '#0F172A' : '#64748B'}
                      />
                    )}
                  </View>
                  <Text
                    className={cn(
                      'flex-1 text-xs font-semibold',
                      active
                        ? 'text-ink'
                        : done
                          ? 'text-muted'
                          : 'text-faint',
                    )}
                  >
                    {step.label}
                  </Text>
                  {active ? (
                    <Text className="text-[10px] font-bold uppercase tracking-wide text-primary">
                      Proses
                    </Text>
                  ) : null}
                </View>
              );
            })}
          </View>

          {progress?.message ? (
            <Text className="mt-4 text-center text-[11px] leading-4 text-faint">
              {progress.message}
            </Text>
          ) : null}
        </View>
      </View>
    </Modal>
  );
}
