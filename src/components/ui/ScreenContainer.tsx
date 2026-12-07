import type { ReactNode } from 'react';
import { KeyboardAvoidingView, ScrollView, StyleSheet, View, type ViewStyle } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { space, useColors } from '@/theme';

type Props = {
  children: ReactNode;
  scroll?: boolean;
  /** Extra bottom room, e.g. for the floating tab bar. */
  bottomInset?: number;
  contentStyle?: ViewStyle;
  footer?: ReactNode;
  /** Drawn behind the content, fixed (e.g. a header glow). */
  backdrop?: ReactNode;
};

/** Edge-to-edge screen with safe areas and keyboard-aware layout. */
export function ScreenContainer({ children, scroll = true, bottomInset = 0, contentStyle, footer, backdrop }: Props) {
  const c = useColors();
  const insets = useSafeAreaInsets();
  const padding = { paddingTop: insets.top + space.lg, paddingHorizontal: space.xl };

  return (
    <KeyboardAvoidingView behavior="padding" style={[styles.flex, { backgroundColor: c.background }]}>
      {backdrop}
      {scroll ? (
        <ScrollView
          style={styles.flex}
          keyboardShouldPersistTaps="handled"
          contentInsetAdjustmentBehavior="never"
          contentContainerStyle={[padding, { paddingBottom: insets.bottom + space.xl + bottomInset }, contentStyle]}
        >
          {children}
        </ScrollView>
      ) : (
        <View style={[styles.flex, padding, contentStyle]}>{children}</View>
      )}
      {footer && <View style={{ paddingHorizontal: space.xl, paddingBottom: insets.bottom + space.lg, gap: space.sm }}>{footer}</View>}
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({ flex: { flex: 1 } });
