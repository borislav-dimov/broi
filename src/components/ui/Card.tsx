import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import { space, useColors } from '@/theme';
import { SpringPressable } from './SpringPressable';
import { Text } from './Text';

/** Flat rounded content card with a headline and an optional trailing action. */
export function Card({ title, action, children }: { title?: string; action?: { label: string; onPress: () => void }; children: ReactNode }) {
  const c = useColors();
  return (
    <View style={[styles.card, { backgroundColor: c.surface }]}>
      {title && (
        <View style={styles.head}>
          <Text variant="headline" accessibilityRole="header">
            {title}
          </Text>
          {action && (
            <SpringPressable onPress={action.onPress} accessibilityLabel={action.label} style={styles.action}>
              <Text variant="callout" color="accent">
                {action.label}
              </Text>
            </SpringPressable>
          )}
        </View>
      )}
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  card: { borderRadius: 30, paddingHorizontal: space.xl, paddingTop: space.xl - 4, paddingBottom: space.md, marginBottom: space.lg },
  head: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', minHeight: 32 },
  action: { minHeight: 44, justifyContent: 'center', paddingLeft: space.lg },
});
