import { Pressable, StyleSheet, Text, View } from 'react-native';
import { COLORS, RADIUS, SHADOW } from '../../constants';
import type { SummaryItem } from '../../types';
import { StatusBadge } from './status-badge';

export interface ListItemCardProps {
  summary: SummaryItem;
  onPress: () => void;
  inactive?: boolean;
}

export function ListItemCard({ summary, onPress, inactive = false }: ListItemCardProps) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={summary.title}
      onPress={onPress}
      style={({ pressed }) => [styles.card, pressed && styles.pressedCard]}
    >
      <View
        style={[
          styles.accentBar,
          { backgroundColor: inactive ? COLORS.brownLight : COLORS.primary },
        ]}
      />
      <View style={styles.content}>
        <View style={styles.rowBetween}>
          <Text style={styles.title} numberOfLines={1}>
            {summary.title}
          </Text>
          {summary.value ? <Text style={styles.value}>{summary.value}</Text> : null}
        </View>
        {summary.subtitle ? (
          <Text style={styles.subtitle} numberOfLines={1}>
            {summary.subtitle}
          </Text>
        ) : null}
        <View style={[styles.rowBetween, styles.footerRow]}>
          {summary.badge ? (
            <StatusBadge label={summary.badge} tone={inactive ? 'earth' : 'green'} />
          ) : (
            <View />
          )}
          {summary.detail ? <Text style={styles.detail}>{summary.detail}</Text> : null}
        </View>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    gap: 12,
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.md,
    paddingVertical: 14,
    paddingRight: 14,
    paddingLeft: 11,
    borderWidth: 1,
    borderColor: COLORS.border,
    ...SHADOW,
  },
  pressedCard: {
    transform: [{ scale: 0.99 }],
    opacity: 0.94,
  },
  accentBar: { width: 4, borderRadius: 4 },
  content: { flex: 1 },
  rowBetween: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 8,
  },
  footerRow: { marginTop: 8 },
  title: { flex: 1, fontSize: 15, fontWeight: '800', color: COLORS.text },
  value: {
    fontSize: 14,
    fontWeight: '800',
    color: COLORS.primaryDark,
    fontVariant: ['tabular-nums'],
  },
  subtitle: { fontSize: 12, color: COLORS.muted, marginTop: 3 },
  detail: { fontSize: 11, color: COLORS.muted, fontWeight: '600', fontVariant: ['tabular-nums'] },
});
