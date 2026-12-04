import { useState, type ReactNode } from 'react';
import {
  Text,
  TextInput,
  View,
  type TextInputProps,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';

import { cn } from '@/utils/cn';
import type { IoniconName } from '@/components/ui/icon';
import { useTheme } from '@/theme/ThemeProvider';

interface TextFieldProps extends TextInputProps {
  label?: string;
  hint?: string;
  error?: string | null;
  icon?: IoniconName;
  rightElement?: ReactNode;
  containerClassName?: string;
  inputClassName?: string;
}

export function TextField({
  label,
  hint,
  error,
  icon,
  rightElement,
  containerClassName,
  inputClassName,
  onFocus,
  onBlur,
  multiline,
  ...inputProps
}: TextFieldProps) {
  const { colors } = useTheme();
  const [focused, setFocused] = useState(false);

  return (
    <View className={cn('gap-1.5', containerClassName)}>
      {label ? (
        <Text
          style={{ color: colors.muted }}
          className="text-xs font-medium"
        >
          {label}
        </Text>
      ) : null}

      <View
        style={{
          backgroundColor: colors.surfaceAlt,
          borderColor: error
            ? colors.danger
            : focused
              ? colors.accent
              : colors.line,
        }}
        className={cn(
          'flex-row items-center gap-2.5 rounded-xl border px-3.5',
          multiline ? 'min-h-24 items-start py-3' : 'py-0.5',
        )}
      >
        {icon ? (
          <Ionicons
            name={icon}
            size={17}
            color={focused ? colors.accent : colors.faint}
          />
        ) : null}

        <TextInput
          {...inputProps}
          multiline={multiline}
          onFocus={(event) => {
            setFocused(true);
            onFocus?.(event);
          }}
          onBlur={(event) => {
            setFocused(false);
            onBlur?.(event);
          }}
          placeholderTextColor={colors.muted}
          selectionColor={colors.accent}
          cursorColor={colors.accent}
          style={{ color: colors.ink }}
          className={cn(
            'flex-1 text-base',
            multiline ? 'min-h-20 pt-1 text-left' : 'py-3',
            inputClassName,
          )}
        />

        {rightElement}
      </View>

      {error ? (
        <Text style={{ color: colors.danger }} className="text-xs font-medium">
          {error}
        </Text>
      ) : hint ? (
        <Text style={{ color: colors.faint }} className="text-xs">
          {hint}
        </Text>
      ) : null}
    </View>
  );
}
