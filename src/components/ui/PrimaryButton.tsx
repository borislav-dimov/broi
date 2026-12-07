import { ActivityIndicator, StyleSheet, type StyleProp, type ViewStyle } from 'react-native';
import { useColors } from '@/theme';
import { GlassPressable } from './GlassPressable';
import { SpringPressable } from './SpringPressable';
import { Text } from './Text';

type Props = {
  title: string;
  onPress: () => void;
  /** primary = filled glass (one per screen); secondary = glass; plain = text link; destructive = glass, red label. */
  variant?: 'primary' | 'secondary' | 'plain' | 'destructive';
  loading?: boolean;
  disabled?: boolean;
  style?: StyleProp<ViewStyle>;
};

/** Capsule glass button (Glisse Button: filled / glass / destructive, with loading). */
export function PrimaryButton({ title, onPress, variant = 'primary', loading, disabled, style }: Props) {
  const c = useColors();
  const fg = { primary: c.onFill, secondary: c.text, plain: c.accent, destructive: c.danger }[variant];
  const off = disabled || loading;
  const label = loading ? (
    <ActivityIndicator color={fg} />
  ) : (
    <Text variant="headline" style={{ color: fg }} numberOfLines={1}>
      {title}
    </Text>
  );

  if (variant === 'plain') {
    return (
      <SpringPressable onPress={onPress} disabled={off} accessibilityLabel={title} style={[styles.plain, style]}>
        {label}
      </SpringPressable>
    );
  }
  return (
    <GlassPressable
      onPress={onPress}
      disabled={off}
      haptic
      accessibilityLabel={title}
      accessibilityState={{ disabled: !!off, busy: !!loading }}
      tint={variant === 'primary' ? c.fill : undefined}
      style={style}
      contentStyle={styles.base}
    >
      {label}
    </GlassPressable>
  );
}

const styles = StyleSheet.create({
  base: { height: 52, paddingHorizontal: 22 },
  plain: { height: 48, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 16 },
});
