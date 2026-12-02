import { StyleSheet, Text } from 'react-native';
import { COLORS } from '../../constants';

export type BadgeTone = 'green' | 'earth' | 'red';

export interface StatusBadgeProps {
  label: string;
  tone?: BadgeTone;
}

const TONE_MAP: Record<BadgeTone, [string, string]> = {
  green: [COLORS.primarySoft, COLORS.primaryDark],
  earth: [COLORS.brownSoft, COLORS.brownDark],
  red: [COLORS.dangerSoft, COLORS.danger],
};

export function StatusBadge({ label, tone = 'green' }: StatusBadgeProps) {
  const [backgroundColor, color] = TONE_MAP[tone];
  return <Text style={[styles.badge, { backgroundColor, color }]}>{label}</Text>;
}

const styles = StyleSheet.create({
  badge: {
    fontSize: 11,
    fontWeight: '800',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
    overflow: 'hidden',
    letterSpacing: 0.3,
  },
});
