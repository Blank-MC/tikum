import { Text, View } from 'react-native';

import { cn } from '@/utils/cn';
import { useTheme } from '@/theme/ThemeProvider';
import type { Palette } from '@/theme/palette';

type BadgeVariant = 'success' | 'warning' | 'muted' | 'danger' | 'info';

interface BadgeProps {
  label: string;
  variant?: BadgeVariant;
  dot?: boolean;
  className?: string;
}

function toneColors(
  variant: BadgeVariant,
  colors: Palette,
): { background: string; border: string; text: string } {
  switch (variant) {
    case 'success':
      return {
        background: colors.successSoft,
        border: colors.line,
        text: colors.success,
      };
    case 'warning':
      return {
        background: colors.warningSoft,
        border: colors.line,
        text: colors.warning,
      };
    case 'danger':
      return {
        background: colors.dangerSoft,
        border: colors.line,
        text: colors.danger,
      };
    case 'info':
      return {
        background: colors.surfaceAlt,
        border: colors.line,
        text: colors.muted,
      };
    case 'muted':
    default:
      return {
        background: colors.surfaceAlt,
        border: colors.line,
        text: colors.muted,
      };
  }
}

export function Badge({
  label,
  variant = 'muted',
  dot = false,
  className,
}: BadgeProps) {
  const { colors } = useTheme();
  const tone = toneColors(variant, colors);

  return (
    <View
      style={{
        backgroundColor: tone.background,
        borderColor: tone.border,
      }}
      className={cn(
        'flex-row items-center gap-1.5 rounded-md border px-2 py-0.5',
        className,
      )}
    >
      {dot ? (
        <View
          className="h-1.5 w-1.5 rounded-full"
          style={{ backgroundColor: tone.text }}
        />
      ) : null}
      <Text style={{ color: tone.text }} className="text-[11px] font-medium">
        {label}
      </Text>
    </View>
  );
}
