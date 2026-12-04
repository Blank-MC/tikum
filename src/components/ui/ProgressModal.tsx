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
import { useTheme } from '@/theme/ThemeProvider';
import { TYPE } from '@/theme/type';

const STEPS: {
  key: MidpointStep;
  label: string;
  icon: 'locate' | 'search' | 'git-compare' | 'speedometer';
}[] = [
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
  const { colors } = useTheme();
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
      <View
        style={{ backgroundColor: 'rgba(10, 9, 7, 0.55)' }}
        className="flex-1 items-center justify-center px-6"
      >
        <View
          style={{
            backgroundColor: colors.surface,
            borderColor: colors.line,
          }}
          className="w-full max-w-sm rounded-2xl border p-5"
        >
          <View className="mb-4 flex-row items-center gap-3">
            <ActivityIndicator size="small" color={colors.accent} />
            <View className="flex-1">
              <Text
                style={[{ color: colors.ink }, TYPE.subheading]}
              >
                Mencari titik adil
              </Text>
              <Text
                style={[{ color: colors.muted }, TYPE.label]}
              >
                Layanan OSM publik bisa butuh 10–20 detik.
              </Text>
            </View>
          </View>

          <View className="gap-1">
            {STEPS.map((step, index) => {
              const done = index < activeIndex;
              const active = index === activeIndex;

              return (
                <View
                  key={step.key}
                  style={{
                    backgroundColor: active
                      ? colors.accentSoft
                      : 'transparent',
                  }}
                  className="flex-row items-center gap-3 rounded-lg px-2 py-2"
                >
                  <View
                    style={{
                      backgroundColor: done
                        ? colors.successSoft
                        : active
                          ? colors.accent
                          : colors.surfaceAlt,
                    }}
                    className="h-6 w-6 items-center justify-center rounded-full"
                  >
                    {done ? (
                      <Ionicons
                        name="checkmark"
                        size={13}
                        color={colors.success}
                      />
                    ) : (
                      <Ionicons
                        name={step.icon}
                        size={12}
                        color={active ? colors.accentInk : colors.faint}
                      />
                    )}
                  </View>
                  <Text
                    style={{
                      color: active
                        ? colors.ink
                        : done
                          ? colors.muted
                          : colors.faint,
                      ...TYPE.small,
                      fontWeight: active ? ('600' as const) : ('400' as const),
                    }}
                    className="flex-1"
                  >
                    {step.label}
                  </Text>
                  {active ? (
                    <Text
                      style={[{ color: colors.accent }, TYPE.micro]}
                    >
                      Proses
                    </Text>
                  ) : null}
                </View>
              );
            })}
          </View>

          {progress?.message ? (
            <Text
              style={[{ color: colors.faint }, TYPE.micro]}
              className="mt-3 text-center"
            >
              {progress.message}
            </Text>
          ) : null}
        </View>
      </View>
    </Modal>
  );
}
