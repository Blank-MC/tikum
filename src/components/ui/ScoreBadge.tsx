import { Text, View } from 'react-native';

import { cn } from '@/utils/cn';
import { useTheme } from '@/theme/ThemeProvider';
import { TABULAR } from '@/theme/type';

export function ScoreBadge({
  score,
  large = false,
  className,
}: {
  score: number;
  large?: boolean;
  className?: string;
}) {
  const { colors } = useTheme();
  const normalized = Math.max(0, Math.min(100, Math.round(score)));

  const tint =
    normalized >= 80
      ? colors.success
      : normalized >= 60
        ? colors.warning
        : colors.danger;
  const surface =
    normalized >= 80
      ? colors.successSoft
      : normalized >= 60
        ? colors.warningSoft
        : colors.dangerSoft;

  return (
    <View
      style={{ backgroundColor: surface, borderColor: colors.line }}
      className={cn(
        'flex-row items-baseline gap-1 rounded-md border',
        large ? 'px-3 py-1' : 'px-2 py-0.5',
        className,
      )}
    >
      <Text
        style={[{ color: tint }, TABULAR]}
        className={cn(
          'font-semibold',
          large ? 'text-lg leading-6' : 'text-xs',
        )}
      >
        {normalized}
      </Text>
      <Text
        style={{ color: tint }}
        className={large ? 'text-[11px] font-medium' : 'text-[10px]'}
      >
        % adil
      </Text>
    </View>
  );
}
