import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import {
  ActivityIndicator,
  Pressable,
  Text,
  View,
  type PressableProps,
} from 'react-native';

import { cn } from '@/utils/cn';
import type { IoniconName } from '@/components/ui/icon';

type ButtonVariant =
  | 'primary'
  | 'secondary'
  | 'ghost'
  | 'amber'
  | 'danger'
  | 'outline';

type ButtonSize = 'sm' | 'md' | 'lg';

interface ButtonProps {
  label: string;
  onPress: () => void;
  variant?: ButtonVariant;
  size?: ButtonSize;
  loading?: boolean;
  disabled?: boolean;
  icon?: IoniconName;
  iconPosition?: 'left' | 'right';
  fullWidth?: boolean;
  className?: string;
  accessibilityHint?: string;
  testID?: PressableProps['testID'];
}

const containerByVariant: Record<ButtonVariant, string> = {
  primary: 'bg-primary border border-primary',
  secondary: 'bg-surface border border-line',
  ghost: 'bg-transparent border border-transparent',
  amber: 'bg-amber border border-amber',
  danger: 'bg-danger border border-danger',
  outline: 'bg-transparent border border-primary',
};

const labelByVariant: Record<ButtonVariant, string> = {
  primary: 'text-slate-950',
  secondary: 'text-ink',
  ghost: 'text-muted',
  amber: 'text-slate-950',
  danger: 'text-white',
  outline: 'text-primary',
};

const sizeBySize: Record<ButtonSize, string> = {
  sm: 'min-h-9 px-3 py-2 rounded-xl',
  md: 'min-h-12 px-4 py-3 rounded-2xl',
  lg: 'min-h-14 px-5 py-4 rounded-2xl',
};

const textBySize: Record<ButtonSize, string> = {
  sm: 'text-xs',
  md: 'text-sm',
  lg: 'text-base',
};

const spinnerColor: Record<ButtonVariant, string> = {
  primary: '#0F172A',
  secondary: '#F8FAFC',
  ghost: '#94A3B8',
  amber: '#0F172A',
  danger: '#FFFFFF',
  outline: '#10B981',
};

export function Button({
  label,
  onPress,
  variant = 'primary',
  size = 'md',
  loading = false,
  disabled = false,
  icon,
  iconPosition = 'left',
  fullWidth = true,
  className,
  accessibilityHint,
  testID,
}: ButtonProps) {
  const isDisabled = disabled || loading;

  const handlePress = () => {
    if (isDisabled) return;
    void Haptics.selectionAsync().catch(() => undefined);
    onPress();
  };

  const iconElement = icon ? (
    <Ionicons
      name={icon}
      size={size === 'sm' ? 14 : size === 'lg' ? 20 : 17}
      color={spinnerColor[variant]}
    />
  ) : null;

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled: isDisabled, busy: loading }}
      accessibilityHint={accessibilityHint}
      testID={testID}
      onPress={handlePress}
      disabled={isDisabled}
      className={cn(
        'flex-row items-center justify-center gap-2 active:opacity-80',
        containerByVariant[variant],
        sizeBySize[size],
        fullWidth && 'w-full',
        isDisabled && 'opacity-45',
        className,
      )}
    >
      {loading ? (
        <ActivityIndicator size="small" color={spinnerColor[variant]} />
      ) : (
        <>
          {icon && iconPosition === 'left' ? iconElement : null}
          <Text
            className={cn(
              'font-bold tracking-tight',
              labelByVariant[variant],
              textBySize[size],
            )}
            numberOfLines={1}
          >
            {label}
          </Text>
          {icon && iconPosition === 'right' ? iconElement : null}
        </>
      )}
    </Pressable>
  );
}

export function IconButton({
  icon,
  onPress,
  accessibilityLabel,
  disabled,
  className,
}: {
  icon: IoniconName;
  onPress: () => void;
  accessibilityLabel: string;
  disabled?: boolean;
  className?: string;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      onPress={() => {
        if (disabled) return;
        void Haptics.selectionAsync().catch(() => undefined);
        onPress();
      }}
      disabled={disabled}
      className={cn(
        'h-10 w-10 items-center justify-center rounded-full border border-white/10 bg-surface/95 active:opacity-70',
        disabled && 'opacity-40',
        className,
      )}
    >
      <Ionicons name={icon} size={18} color="#F8FAFC" />
    </Pressable>
  );
}

export function TextButton({
  label,
  onPress,
  icon,
}: {
  label: string;
  onPress: () => void;
  icon?: IoniconName;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      className="flex-row items-center gap-1.5 py-1 active:opacity-60"
    >
      {icon ? <Ionicons name={icon} size={14} color="#10B981" /> : null}
      <Text className="text-xs font-bold text-primary">{label}</Text>
    </Pressable>
  );
}

/** Small dot used to signal live state. */
export function LiveDot({ live = true }: { live?: boolean }) {
  return (
    <View
      className={cn(
        'h-2 w-2 rounded-full',
        live ? 'bg-primary' : 'bg-faint',
      )}
    />
  );
}
