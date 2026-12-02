import { StyleSheet, Text, View } from 'react-native';
import { COLORS } from '../../constants';
import { AppIcon } from './app-icon';

export interface FieldErrorProps {
  message: string;
  nativeID?: string;
}

/**
 * Inline validation message. It pairs an icon with the text and announces itself as an alert,
 * so the error is never communicated by color alone.
 */
export function FieldError({ message, nativeID }: FieldErrorProps) {
  return (
    <View accessibilityRole="alert" style={styles.row}>
      <View accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
        <AppIcon name="alert-circle" size={14} color={COLORS.danger} />
      </View>
      <Text nativeID={nativeID} accessibilityLabel={`Error: ${message}`} style={styles.text}>
        {message}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    marginTop: 4,
  },
  text: {
    flexShrink: 1,
    color: COLORS.danger,
    fontSize: 12,
    fontWeight: '600',
  },
});
