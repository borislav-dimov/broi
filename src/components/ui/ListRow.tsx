import { ChevronRight, type LucideIcon } from 'lucide-react-native';
import { StyleSheet, View } from 'react-native';
import { space, useColors, type Colors } from '@/theme';
import { SpringPressable } from './SpringPressable';
import { Text } from './Text';

type Props = { label: string; value?: string; icon?: LucideIcon; onPress?: () => void; tone?: keyof Colors; last?: boolean };

/** Grouped-list row with a thin separator; used in setup and profile. */
export function ListRow({ label, value, icon: Icon, onPress, tone = 'text', last }: Props) {
  const c = useColors();
  return (
    <SpringPressable
      pressedScale={0.99}
      onPress={onPress}
      disabled={!onPress}
      accessibilityLabel={value ? `${label}, ${value}` : label}
      style={[styles.row, !last && { borderBottomColor: c.border, borderBottomWidth: StyleSheet.hairlineWidth }]}
    >
      {Icon && <Icon size={20} color={c[tone]} strokeWidth={1.8} />}
      <Text color={tone} style={styles.label}>
        {label}
      </Text>
      <View style={styles.right}>
        {value && (
          <Text color="textSecondary" numberOfLines={1}>
            {value}
          </Text>
        )}
        {onPress && tone === 'text' && <ChevronRight size={18} color={c.textSecondary} />}
      </View>
    </SpringPressable>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', minHeight: 52, gap: space.md, paddingHorizontal: space.lg },
  label: { flex: 1 },
  right: { flexDirection: 'row', alignItems: 'center', gap: space.xs, maxWidth: '55%' },
});
