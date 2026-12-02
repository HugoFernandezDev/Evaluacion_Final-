import { Pressable, StyleSheet, Text, View } from 'react-native';
import { COLORS, RADIUS, SHADOW } from '../../constants';

export interface StatusTabsProps {
  active: boolean;
  onChange: (active: boolean) => void;
}

export function StatusTabs({ active, onChange }: StatusTabsProps) {
  return (
    <View style={styles.tabs}>
      {[true, false].map((isActiveTab) => {
        const selected = active === isActiveTab;
        const tabLabel = isActiveTab ? 'Activos' : 'Eliminados';
        return (
          <Pressable
            key={String(isActiveTab)}
            accessibilityRole="tab"
            accessibilityLabel={tabLabel}
            accessibilityState={{ selected }}
            onPress={() => onChange(isActiveTab)}
            style={[styles.tab, selected && styles.activeTab]}
          >
            <Text style={[styles.tabText, selected && styles.activeTabText]}>{tabLabel}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  tabs: {
    flexDirection: 'row',
    backgroundColor: COLORS.brownSoft,
    borderRadius: RADIUS.md,
    padding: 4,
  },
  tab: {
    flex: 1,
    paddingVertical: 9,
    alignItems: 'center',
    borderRadius: RADIUS.sm,
  },
  activeTab: {
    backgroundColor: COLORS.white,
    ...SHADOW,
    shadowOpacity: 0.05,
  },
  tabText: { color: COLORS.muted, fontWeight: '700' },
  activeTabText: { color: COLORS.primaryDark },
});
