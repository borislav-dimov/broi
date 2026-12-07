import { ActivityIndicator, StyleSheet, type StyleProp, type ViewStyle } from 'react-native';
import { radius, useColors } from '@/theme';
import { SpringPressable } from './SpringPressable';
import { Text } from './Text';

type Props = {
  title: string;
  onPress: () => void;
  /** primary = solid ink capsule (one per screen); secondary = gray capsule; plain = text; destructive = gray, red label. */
  variant?: 'primary' | 'secondary' | 'plain' | 'destructive';
  loading?: boolean;
  disabled?: boolean;
  style?: StyleProp<ViewStyle>;
};

export function PrimaryButton({ title, onPress, variant = 'primary', loading, disabled, style }: Props) {
  const c = useColors();
  const bg = { primary: c.text, secondary: c.field, plain: 'transparent', destructive: c.field }[variant];
  const fg = { primary: c.background, secondary: c.text, plain: c.accent, destructive: c.danger }[variant];
  const off = disabled || loading;

  return (
    <SpringPressable
      onPress={onPress}
      disabled={off}
      haptic={variant === 'primary'}
      accessibilityLabel={title}
      accessibilityState={{ disabled: !!off, busy: !!loading }}
      style={[styles.base, { backgroundColor: bg, opacity: disabled ? 0.45 : 1 }, style]}
    >
      {loading ? (
        <ActivityIndicator color={fg} />
      ) : (
        <Text variant="headline" style={{ color: fg }} numberOfLines={1}>
          {title}
        </Text>
      )}
    </SpringPressable>
  );
}

const styles = StyleSheet.create({
  base: { height: 58, borderRadius: radius.pill, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 24 },
});
