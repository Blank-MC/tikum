import { Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

import { cn } from '@/utils/cn';

export function ScoreBadge({
  score,
  large = false,
  className,
}: {
  score: number;
  large?: boolean;
  className?: string;
}) {
  const normalized = Math.max(0, Math.min(100, Math.round(score)));
  const tone =
    normalized >= 80
      ? {
          container: 'bg-primary/15 border-primary/35',
          text: 'text-primary',
          icon: '#10B981',
        }
      : normalized >= 60
        ? {
            container: 'bg-amber/15 border-amber/35',
            text: 'text-amber',
            icon: '#F59E0B',
          }
        : {
            container: 'bg-danger/15 border-danger/35',
            text: 'text-danger',
            icon: '#F43F5E',
          };

  return (
    <View
      className={cn(
        'flex-row items-center gap-1.5 rounded-full border',
        large ? 'px-3 py-1.5' : 'px-2.5 py-1',
        tone.container,
        className,
      )}
    >
      <Ionicons name="shield-checkmark" size={large ? 14 : 11} color={tone.icon} />
      <Text
        className={cn(
          'font-extrabold tracking-tight',
          large ? 'text-sm' : 'text-[10px]',
          tone.text,
        )}
      >
        {normalized}% Adil
      </Text>
    </View>
  );
}
