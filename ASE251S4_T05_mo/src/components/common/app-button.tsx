import { ReactNode } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View, ViewStyle } from 'react-native';
import { COLORS, RADIUS } from '../../constants';
import type { IconDefinition, IoniconName } from '../../types';
import { AppIcon, renderIconDefinition } from './app-icon';

export type ButtonVariant = 'primary' | 'secondary' | 'earth' | 'danger' | 'outline';

export interface AppButtonProps {
  title: string;
  onPress: () => void;
  variant?: ButtonVariant;
  loading?: boolean;
  disabled?: boolean;
  icon?: IoniconName | IconDefinition | ReactNode;
  compact?: boolean;
  style?: ViewStyle;
}

const VARIANT_STYLES: Record<ButtonVariant, { background: string; text: string; border?: string }> = {
  primary: { background: COLORS.primary, text: COLORS.white },
  secondary: { background: COLORS.primarySoft, text: COLORS.primaryDark },
  earth: { background: COLORS.brownSoft, text: COLORS.brownDark },
  danger: { background: COLORS.dangerSoft, text: COLORS.danger },
  outline: { background: COLORS.white, text: COLORS.primary, border: COLORS.border },
};

function isIconDefinition(value: unknown): value is IconDefinition {
  return Boolean(value) && typeof value === 'object' && 'name' in (value as Record<string, unknown>);
}

export function AppButton({
  title,
  onPress,
  variant = 'primary',
  loading = false,
  disabled = false,
  icon,
  compact = false,
  style,
}: AppButtonProps) {
  const palette = VARIANT_STYLES[variant];
  const isDisabled = disabled || loading;
  const iconSize = compact ? 15 : 18;

  const renderLeadingIcon = () => {
    if (!icon) return null;
    if (typeof icon === 'string') {
      return <AppIcon name={icon as IoniconName} size={iconSize} color={palette.text} />;
    }
    if (isIconDefinition(icon)) {
      return renderIconDefinition(icon, iconSize, palette.text);
    }
    return icon;
  };

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={title}
      accessibilityState={{ disabled: isDisabled, busy: loading }}
      onPress={onPress}
      disabled={isDisabled}
      style={({ pressed }) => [
        styles.button,
        compact && styles.compact,
        {
          backgroundColor: palette.background,
          borderColor: palette.border ?? palette.background,
          opacity: isDisabled ? 0.55 : pressed ? 0.85 : 1,
        },
        style,
      ]}
    >
      {loading ? (
        <ActivityIndicator color={palette.text} />
      ) : (
        <View style={styles.row}>
          {renderLeadingIcon()}
          <Text style={[styles.label, compact && styles.compactLabel, { color: palette.text }]}>
            {title}
          </Text>
        </View>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    minHeight: 50,
    borderRadius: RADIUS.md,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 18,
    borderWidth: 1,
  },
  compact: {
    minHeight: 40,
    paddingHorizontal: 12,
    borderRadius: RADIUS.sm,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  label: {
    fontSize: 15,
    fontWeight: '700',
    letterSpacing: 0.2,
  },
  compactLabel: {
    fontSize: 13,
  },
});
