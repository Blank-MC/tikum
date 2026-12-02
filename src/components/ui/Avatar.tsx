import { Text, View } from 'react-native';

import { cn } from '@/utils/cn';
import { contrastText, initialsOf } from '@/utils/color';

type AvatarSize = 'xs' | 'sm' | 'md' | 'lg';

interface AvatarProps {
  name: string;
  color: string;
  size?: AvatarSize;
  className?: string;
  highlight?: boolean;
}

const boxBySize: Record<AvatarSize, string> = {
  xs: 'h-6 w-6',
  sm: 'h-8 w-8',
  md: 'h-10 w-10',
  lg: 'h-14 w-14',
};

const textBySize: Record<AvatarSize, string> = {
  xs: 'text-[9px]',
  sm: 'text-[10px]',
  md: 'text-xs',
  lg: 'text-base',
};

export function Avatar({
  name,
  color,
  size = 'md',
  className,
  highlight = false,
}: AvatarProps) {
  const textColor = contrastText(color);

  return (
    <View
      className={cn(
        'items-center justify-center rounded-full border-2',
        highlight ? 'border-ink' : 'border-background/60',
        boxBySize[size],
        className,
      )}
      style={{ backgroundColor: color }}
    >
      <Text
        className={cn('font-extrabold tracking-tight', textBySize[size])}
        style={{ color: textColor }}
      >
        {initialsOf(name)}
      </Text>
    </View>
  );
}
