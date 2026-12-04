import { Pressable } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

import { useTheme } from '@/theme/ThemeProvider';

/** Small control that flips between the light and dark palettes. */
export function ThemeToggle({ className }: { className?: string }) {
  const { colors, mode, toggle } = useTheme();

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={
        mode === 'dark' ? 'Ganti ke tema terang' : 'Ganti ke tema gelap'
      }
      onPress={toggle}
      hitSlop={4}
      className={className}
      style={{
        height: 44,
        width: 44,
        alignItems: 'center',
        justifyContent: 'center',
        borderRadius: 12,
        borderWidth: 1,
        borderColor: colors.line,
        backgroundColor: colors.surface,
      }}
    >
      <Ionicons
        name={mode === 'dark' ? 'sunny-outline' : 'moon-outline'}
        size={18}
        color={colors.muted}
      />
    </Pressable>
  );
}
