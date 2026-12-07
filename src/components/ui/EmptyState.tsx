import type { LucideIcon } from 'lucide-react-native';
import { StyleSheet, View } from 'react-native';
import { space, useColors } from '@/theme';
import { PrimaryButton } from './PrimaryButton';
import { Text } from './Text';

type Props = { icon: LucideIcon; title: string; body: string; action?: { title: string; onPress: () => void } };

export function EmptyState({ icon: Icon, title, body, action }: Props) {
  const c = useColors();
  return (
    <View style={styles.wrap} accessible accessibilityLabel={`${title}. ${body}`}>
      <View style={[styles.icon, { backgroundColor: c.lensRest }]}>
        <Icon size={22} color={c.accent} strokeWidth={1.8} />
      </View>
      <Text variant="headline" style={styles.center}>
        {title}
      </Text>
      <Text variant="footnote" color="textSecondary" style={[styles.center, styles.body]}>
        {body}
      </Text>
      {action && <PrimaryButton title={action.title} variant="secondary" onPress={action.onPress} style={styles.action} />}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { alignItems: 'center', paddingVertical: space.xxl, paddingHorizontal: space.lg, gap: space.sm },
  icon: { width: 52, height: 52, borderRadius: 26, alignItems: 'center', justifyContent: 'center', marginBottom: space.sm },
  center: { textAlign: 'center' },
  body: { maxWidth: 300 },
  action: { marginTop: space.md },
});
