import { useId } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { COLORS } from '../../constants';
import { AppIcon } from './app-icon';
import { FieldError } from './field-error';
import { fieldStyles } from './text-field';

export interface ChipSelectorProps {
  label: string;
  options: readonly string[];
  value: string;
  onChange: (value: string) => void;
  error?: string;
  required?: boolean;
}

export function ChipSelector({
  label,
  options,
  value,
  onChange,
  error,
  required = false,
}: ChipSelectorProps) {
  const labelId = useId();

  return (
    <View style={styles.container}>
      <Text nativeID={labelId} style={fieldStyles.label}>
        {label}
        {required ? <Text style={styles.requiredMark}> *</Text> : null}
      </Text>
      <View accessibilityRole="radiogroup" accessibilityLabelledBy={labelId} style={styles.row}>
        {options.map((option) => {
          const active = option === value;
          return (
            <Pressable
              key={option}
              accessibilityRole="radio"
              accessibilityLabel={`${label}: ${option}`}
              accessibilityState={{ selected: active, checked: active }}
              onPress={() => onChange(option)}
              style={[styles.chip, active && styles.activeChip]}
            >
              <View style={styles.chipInner}>
                {active ? <AppIcon name="checkmark" size={13} color={COLORS.white} /> : null}
                <Text style={[styles.chipText, active && styles.activeChipText]}>{option}</Text>
              </View>
            </Pressable>
          );
        })}
      </View>
      {error ? <FieldError message={error} /> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { marginBottom: 16 },
  requiredMark: { color: COLORS.brown },
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: {
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: 999,
    backgroundColor: COLORS.brownSoft,
    borderWidth: 1,
    borderColor: COLORS.brownLight,
  },
  activeChip: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primary,
  },
  chipInner: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  chipText: { fontSize: 13, color: COLORS.brownDark, fontWeight: '600' },
  activeChipText: { color: COLORS.white },
});
