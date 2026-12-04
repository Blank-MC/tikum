import { Pressable, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

import { cn } from '@/utils/cn';
import type { IoniconName } from '@/components/ui/icon';
import { useTheme } from '@/theme/ThemeProvider';

export interface PillOption<T extends string> {
  value: T;
  label: string;
  icon?: IoniconName;
}

interface PillSelectorProps<T extends string> {
  options: readonly PillOption<T>[];
  value: T;
  onChange: (value: T) => void;
  disabled?: boolean;
}

export function PillSelector<T extends string>({
  options,
  value,
  onChange,
  disabled = false,
}: PillSelectorProps<T>) {
  const { colors } = useTheme();

  return (
    <View className="flex-row flex-wrap gap-2">
      {options.map((option) => {
        const selected = option.value === value;

        return (
          <Pressable
            key={option.value}
            accessibilityRole="button"
            accessibilityState={{ selected, disabled }}
            onPress={() => onChange(option.value)}
            disabled={disabled}
            style={{
              backgroundColor: selected ? colors.accentSoft : colors.surfaceAlt,
              borderColor: selected ? colors.accentBorder : colors.line,
            }}
            className={cn(
              'min-h-11 flex-row items-center gap-1.5 rounded-lg border px-3 py-2 active:opacity-70',
              disabled && 'opacity-50',
            )}
          >
            {option.icon ? (
              <Ionicons
                name={option.icon}
                size={14}
                color={selected ? colors.accent : colors.faint}
              />
            ) : null}
            <Text
              style={{ color: selected ? colors.accent : colors.muted }}
              className="text-xs font-medium"
            >
              {option.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}
