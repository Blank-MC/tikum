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
import { useTheme } from '@/theme/ThemeProvider';
import type { Palette } from '@/theme/palette';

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

function containerColors(
  variant: ButtonVariant,
  colors: Palette,
): { backgroundColor: string; borderColor: string } {
  switch (variant) {
    case 'primary':
    case 'amber':
      return { backgroundColor: colors.accent, borderColor: colors.accent };
    case 'danger':
      return { backgroundColor: colors.danger, borderColor: colors.danger };
    case 'secondary':
      return { backgroundColor: colors.surfaceAlt, borderColor: colors.line };
    case 'outline':
      return { backgroundColor: 'transparent', borderColor: colors.accentBorder };
    case 'ghost':
    default:
      return { backgroundColor: 'transparent', borderColor: 'transparent' };
  }
}

function labelColor(variant: ButtonVariant, colors: Palette): string {
  switch (variant) {
    case 'primary':
    case 'amber':
      return colors.accentInk;
    case 'danger':
      return '#FFFCF6';
    case 'ghost':
      return colors.muted;
    case 'outline':
      return colors.accent;
    case 'secondary':
    default:
      return colors.ink;
  }
}

const sizeBySize: Record<ButtonSize, string> = {
  sm: 'min-h-11 px-3.5 py-2 rounded-lg',
  md: 'min-h-[44px] px-4 py-2.5 rounded-xl',
  lg: 'min-h-[52px] px-5 py-3.5 rounded-xl',
};

const textBySize: Record<ButtonSize, string> = {
  sm: 'text-xs',
  md: 'text-sm',
  lg: 'text-base',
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
  const { colors } = useTheme();
  const isDisabled = disabled || loading;
  const tint = labelColor(variant, colors);

  const handlePress = () => {
    if (isDisabled) return;
    void Haptics.selectionAsync().catch(() => undefined);
    onPress();
  };

  const iconElement = icon ? (
    <Ionicons
      name={icon}
      size={size === 'sm' ? 15 : size === 'lg' ? 19 : 17}
      color={tint}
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
      style={containerColors(variant, colors)}
      className={cn(
        'flex-row items-center justify-center gap-2 border active:opacity-80',
        sizeBySize[size],
        fullWidth && 'w-full',
        isDisabled && 'opacity-45',
        className,
      )}
    >
      {loading ? (
        <ActivityIndicator size="small" color={tint} />
      ) : (
        <>
          {icon && iconPosition === 'left' ? iconElement : null}
          <Text
            style={{ color: tint }}
            className={cn(
              'font-semibold tracking-tight',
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
  const { colors } = useTheme();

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
      style={{
        borderColor: colors.line,
        backgroundColor: colors.surface,
      }}
      className={cn(
        'h-11 w-11 items-center justify-center rounded-xl border active:opacity-70',
        disabled && 'opacity-40',
        className,
      )}
    >
      <Ionicons name={icon} size={18} color={colors.ink} />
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
  const { colors } = useTheme();

  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      hitSlop={4}
      className="min-h-11 flex-row items-center justify-center gap-1.5 px-1 active:opacity-60"
    >
      {icon ? <Ionicons name={icon} size={14} color={colors.accent} /> : null}
      <Text style={{ color: colors.accent }} className="text-xs font-semibold">
        {label}
      </Text>
    </Pressable>
  );
}

/** Small dot used to signal live state. */
export function LiveDot({ live = true }: { live?: boolean }) {
  const { colors } = useTheme();

  return (
    <View
      className="h-1.5 w-1.5 rounded-full"
      style={{ backgroundColor: live ? colors.success : colors.faint }}
    />
  );
}
