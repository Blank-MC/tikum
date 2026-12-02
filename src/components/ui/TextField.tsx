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
  const [focused, setFocused] = useState(false);

  return (
    <View className={cn('gap-1.5', containerClassName)}>
      {label ? (
        <Text className="text-[11px] font-bold uppercase tracking-[0.14em] text-muted">
          {label}
        </Text>
      ) : null}

      <View
        className={cn(
          'flex-row items-center gap-2.5 rounded-2xl border bg-surfaceAlt px-4',
          focused ? 'border-primary' : 'border-line',
          error ? 'border-danger' : '',
          multiline ? 'min-h-24 items-start py-3' : 'py-0.5',
        )}
      >
        {icon ? (
          <Ionicons
            name={icon}
            size={18}
            color={focused ? '#10B981' : '#64748B'}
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
          placeholderTextColor="#64748B"
          selectionColor="#10B981"
          cursorColor="#10B981"
          className={cn(
            'flex-1 text-base text-ink',
            multiline ? 'min-h-20 pt-1 text-left' : 'py-3.5',
            inputClassName,
          )}
        />

        {rightElement}
      </View>

      {error ? (
        <Text className="text-xs font-medium text-danger">{error}</Text>
      ) : hint ? (
        <Text className="text-xs leading-5 text-faint">{hint}</Text>
      ) : null}
    </View>
  );
}
