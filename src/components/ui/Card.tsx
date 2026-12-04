import { View, type ViewProps } from 'react-native';

import { cn } from '@/utils/cn';
import { useTheme } from '@/theme/ThemeProvider';
import type { Palette } from '@/theme/palette';

interface CardProps extends ViewProps {
  className?: string;
  tone?: 'default' | 'raised' | 'quiet' | 'accent' | 'plain';
  padded?: boolean;
}

function toneColors(
  tone: NonNullable<CardProps['tone']>,
  colors: Palette,
): { backgroundColor: string; borderColor: string } {
  switch (tone) {
    case 'plain':
      return { backgroundColor: colors.surface, borderColor: 'transparent' };
    case 'quiet':
      return { backgroundColor: colors.surfaceAlt, borderColor: colors.line };
    case 'accent':
      return {
        backgroundColor: colors.accentSoft,
        borderColor: colors.accentBorder,
      };
    case 'raised':
    case 'default':
    default:
      return { backgroundColor: colors.surface, borderColor: colors.line };
  }
}

export function Card({
  className,
  tone = 'default',
  padded = true,
  style,
  ...props
}: CardProps) {
  const { colors } = useTheme();

  return (
    <View
      style={[toneColors(tone, colors), style]}
      className={cn(
        'rounded-2xl border',
        padded && 'p-4',
        className,
      )}
      {...props}
    />
  );
}
