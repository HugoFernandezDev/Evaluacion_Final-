import { useId } from 'react';
import { Pressable, StyleSheet, Switch, Text } from 'react-native';
import { COLORS, RADIUS } from '../../constants';
import type { FieldDefinition } from '../../types';
import { ChipSelector } from './chip-selector';
import { EntitySelector } from './entity-selector';
import { TextField } from './text-field';

export interface FormFieldProps {
  field: FieldDefinition;
  value: string;
  onChange: (value: string) => void;
  error?: string;
  isEditing?: boolean;
}

/** Renders the appropriate form control for a module field definition. */
export function FormField({ field, value, onChange, error, isEditing = false }: FormFieldProps) {
  const switchLabelId = useId();
  const required = Boolean(field.required || (field.requiredOnCreate && !isEditing));

  switch (field.type) {
    case 'options':
      return (
        <ChipSelector
          label={field.label}
          options={field.options ?? []}
          value={value}
          onChange={onChange}
          error={error}
          required={required}
        />
      );
    case 'select':
      if (!field.source) return null;
      return (
        <EntitySelector
          label={field.label}
          source={field.source}
          value={value}
          onChange={onChange}
          error={error}
          required={required}
        />
      );
    case 'boolean': {
      const checked = value === 'true';
      return (
        <Pressable
          accessibilityRole="switch"
          accessibilityLabel={field.label}
          accessibilityLabelledBy={switchLabelId}
          accessibilityState={{ checked }}
          onPress={() => onChange(checked ? 'false' : 'true')}
          style={styles.switchRow}
        >
          <Text nativeID={switchLabelId} style={styles.switchLabel}>
            {field.label}
          </Text>
          <Switch
            accessibilityLabel={field.label}
            value={checked}
            onValueChange={(nextValue) => onChange(String(nextValue))}
            trackColor={{ true: COLORS.primary, false: COLORS.brownLight }}
            thumbColor={COLORS.white}
          />
        </Pressable>
      );
    }
    default:
      return (
        <TextField
          label={field.label}
          required={required}
          value={value}
          onChangeText={onChange}
          error={error}
          placeholder={field.placeholder}
          secureTextEntry={field.type === 'password'}
          autoCapitalize={field.type === 'email' || field.type === 'password' ? 'none' : 'sentences'}
          keyboardType={
            field.type === 'integer'
              ? 'number-pad'
              : field.type === 'decimal'
                ? 'decimal-pad'
                : field.type === 'email'
                  ? 'email-address'
                  : 'default'
          }
          multiline={field.type === 'multiline'}
          style={field.type === 'multiline' ? styles.multilineInput : undefined}
        />
      );
  }
}

const styles = StyleSheet.create({
  switchRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: COLORS.primarySoft,
    borderRadius: RADIUS.md,
    padding: 14,
    marginBottom: 16,
  },
  switchLabel: { fontSize: 14, fontWeight: '700', color: COLORS.primaryDark },
  multilineInput: { minHeight: 84, textAlignVertical: 'top' },
});
