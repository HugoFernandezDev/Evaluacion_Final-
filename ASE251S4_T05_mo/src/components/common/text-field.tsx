import { useId, useState } from 'react';
import { StyleSheet, Text, TextInput, TextInputProps, View } from 'react-native';
import { COLORS, RADIUS } from '../../constants';
import { FieldError } from './field-error';

export interface TextFieldProps extends TextInputProps {
  label: string;
  error?: string;
  required?: boolean;
}

export function TextField({ label, error, required = false, style, onFocus, onBlur, ...restProps }: TextFieldProps) {
  const [focused, setFocused] = useState(false);
  const labelId = useId();
  const errorId = useId();

  return (
    <View style={styles.container}>
      <Text nativeID={labelId} style={styles.label}>
        {label}
        {required ? <Text style={styles.requiredMark}> *</Text> : null}
      </Text>
      <TextInput
        accessibilityLabel={label}
        accessibilityLabelledBy={labelId}
        accessibilityHint={error ? `Error: ${error}` : undefined}
        placeholderTextColor={COLORS.placeholder}
        onFocus={(event) => {
          setFocused(true);
          onFocus?.(event);
        }}
        onBlur={(event) => {
          setFocused(false);
          onBlur?.(event);
        }}
        style={[
          styles.input,
          focused && styles.focusedInput,
          error ? styles.errorInput : null,
          style,
        ]}
        {...restProps}
      />
      {error ? <FieldError nativeID={errorId} message={error} /> : null}
    </View>
  );
}

export const fieldStyles = StyleSheet.create({
  label: {
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.text,
    marginBottom: 6,
  },
});

const styles = StyleSheet.create({
  container: { marginBottom: 16 },
  label: fieldStyles.label,
  requiredMark: { color: COLORS.brown },
  input: {
    borderWidth: 1.5,
    borderColor: COLORS.border,
    borderRadius: RADIUS.md,
    backgroundColor: COLORS.white,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 15,
    color: COLORS.text,
  },
  focusedInput: {
    borderColor: COLORS.primary,
    backgroundColor: COLORS.inputFocusBackground,
  },
  errorInput: {
    borderColor: COLORS.danger,
  },
});
