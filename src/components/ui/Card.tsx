import { View, type ViewProps } from 'react-native';

import { cn } from '@/utils/cn';

interface CardProps extends ViewProps {
  className?: string;
  tone?: 'default' | 'raised' | 'quiet' | 'accent';
  padded?: boolean;
}

const toneClasses: Record<NonNullable<CardProps['tone']>, string> = {
  default: 'bg-surface border-line',
  raised: 'bg-surface border-white/10',
  quiet: 'bg-surfaceAlt border-white/5',
  accent: 'bg-primary/10 border-primary/30',
};

export function Card({
  className,
  tone = 'default',
  padded = true,
  ...props
}: CardProps) {
  return (
    <View
      className={cn(
        'rounded-3xl border',
        padded && 'p-4',
        toneClasses[tone],
        className,
      )}
      {...props}
    />
  );
}
