import { ReactNode } from 'react';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';
import { COLORS, RADIUS } from '../../constants';
import { AppButton, AppIcon } from '../common';

export function LoadingSpinner() {
  return <ActivityIndicator style={styles.spinner} size="large" color={COLORS.primary} />;
}

/** Error message block: icon + text, so the error is not conveyed by color alone. */
export function ErrorBanner({ message }: { message: string }) {
  return (
    <View accessibilityRole="alert" style={styles.error}>
      <View accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
        <AppIcon name="alert-circle" size={18} color={COLORS.danger} />
      </View>
      <Text accessibilityLabel={`Error: ${message}`} style={styles.errorText}>
        {message}
      </Text>
    </View>
  );
}

export function SectionTitle({ children }: { children: ReactNode }) {
  return <Text style={styles.sectionTitle}>{children}</Text>;
}

export interface InvalidRouteFallbackProps {
  message: string;
  actionLabel?: string;
  onAction: () => void;
}

export function InvalidRouteFallback({
  message,
  actionLabel = 'Volver al inicio',
  onAction,
}: InvalidRouteFallbackProps) {
  return (
    <View style={styles.fallbackContainer}>
      <ErrorBanner message={message} />
      <AppButton title={actionLabel} icon="home-outline" onPress={onAction} />
    </View>
  );
}

const styles = StyleSheet.create({
  spinner: { marginTop: 48 },
  error: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: COLORS.dangerSoft,
    padding: 12,
    borderRadius: RADIUS.md,
    marginBottom: 12,
  },
  errorText: {
    flex: 1,
    color: COLORS.danger,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: COLORS.primaryDark,
    marginBottom: 8,
  },
  fallbackContainer: {
    flex: 1,
    padding: 20,
    justifyContent: 'center',
    gap: 12,
    backgroundColor: COLORS.background,
  },
});
