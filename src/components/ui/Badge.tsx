import { Text, View } from 'react-native';

import { cn } from '@/utils/cn';

type BadgeVariant = 'success' | 'warning' | 'muted' | 'danger' | 'info';

interface BadgeProps {
  label: string;
  variant?: BadgeVariant;
  dot?: boolean;
  className?: string;
}

const containerByVariant: Record<BadgeVariant, string> = {
  success: 'bg-primary/15 border-primary/30',
  warning: 'bg-amber/15 border-amber/30',
  muted: 'bg-white/5 border-white/10',
  danger: 'bg-danger/15 border-danger/30',
  info: 'bg-info/15 border-info/30',
};

const textByVariant: Record<BadgeVariant, string> = {
  success: 'text-primary',
  warning: 'text-amber',
  muted: 'text-muted',
  danger: 'text-danger',
  info: 'text-info',
};

const dotByVariant: Record<BadgeVariant, string> = {
  success: 'bg-primary',
  warning: 'bg-amber',
  muted: 'bg-faint',
  danger: 'bg-danger',
  info: 'bg-info',
};

export function Badge({
  label,
  variant = 'muted',
  dot = false,
  className,
}: BadgeProps) {
  return (
    <View
      className={cn(
        'flex-row items-center gap-1.5 rounded-full border px-2.5 py-1',
        containerByVariant[variant],
        className,
      )}
    >
      {dot ? (
        <View className={cn('h-1.5 w-1.5 rounded-full', dotByVariant[variant])} />
      ) : null}
      <Text
        className={cn(
          'text-[10px] font-bold uppercase tracking-wide',
          textByVariant[variant],
        )}
      >
        {label}
      </Text>
    </View>
  );
}
