import { StyleSheet, Text, View } from 'react-native';
import { COLORS } from '../../constants';
import { formatText } from '../../utils';

export interface DataRowProps {
  label: string;
  value: unknown;
}

export function DataRow({ label, value }: DataRowProps) {
  return (
    <View style={styles.row}>
      <Text style={styles.label}>{label}</Text>
      <Text style={styles.value}>{formatText(value)}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
    gap: 12,
  },
  label: { color: COLORS.muted, fontSize: 13 },
  value: { color: COLORS.text, fontSize: 14, fontWeight: '600', flexShrink: 1, textAlign: 'right' },
});
