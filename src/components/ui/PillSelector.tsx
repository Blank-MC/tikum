import { Pressable, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

import { cn } from '@/utils/cn';
import type { IoniconName } from '@/components/ui/icon';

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
            className={cn(
              'flex-row items-center gap-1.5 rounded-full border px-3 py-2 active:opacity-70',
              selected
                ? 'border-primary bg-primary/15'
                : 'border-line bg-surfaceAlt',
              disabled && 'opacity-50',
            )}
          >
            {option.icon ? (
              <Ionicons
                name={option.icon}
                size={13}
                color={selected ? '#10B981' : '#94A3B8'}
              />
            ) : null}
            <Text
              className={cn(
                'text-xs font-bold',
                selected ? 'text-primary' : 'text-muted',
              )}
            >
              {option.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}
