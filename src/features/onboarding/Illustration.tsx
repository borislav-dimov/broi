import { ArrowDown, ReceiptText, ScanLine, ShoppingBasket } from 'lucide-react-native';
import { StyleSheet, View } from 'react-native';
import { Text } from '@/components/ui/Text';
import { brand } from '@/config/brand';
import { space, useColors } from '@/theme';

/** Abstract, data-free interface sketches for each onboarding slide. */
export function Illustration({ index }: { index: number }) {
  const c = useColors();
  const card = { backgroundColor: c.surface, borderColor: c.border, borderWidth: StyleSheet.hairlineWidth, boxShadow: '0px 6px 20px rgba(17,19,24,0.06)' };
  const line = (w: number | `${number}%`, strong?: boolean) => (
    <View style={[styles.line, { width: w, backgroundColor: strong ? c.text : c.border }]} />
  );

  if (index === 0)
    return (
      <View style={styles.center} importantForAccessibility="no-hide-descendants">
        {[2, 1, 0].map((i) => (
          <View
            key={i}
            style={[styles.receipt, card, { transform: [{ translateY: -i * 14 }, { scale: 1 - i * 0.06 }], opacity: 1 - i * 0.3 }]}
          >
            <ReceiptText size={20} color={c.accent} strokeWidth={1.8} />
            {line('70%', true)}
            {line('90%')}
            {line('55%')}
            <View style={[styles.divider, { backgroundColor: c.border }]} />
            {line('40%', true)}
          </View>
        ))}
      </View>
    );

  if (index === 1)
    return (
      <View style={[styles.panel, card]} importantForAccessibility="no-hide-descendants">
        {[90, 62, 45, 28].map((w, i) => (
          <View key={w} style={styles.barRow}>
            <View style={[styles.dot, { backgroundColor: i === 0 ? c.accent : c.accentSoft }]} />
            <View style={[styles.bar, { width: `${w}%`, backgroundColor: i === 0 ? c.accent : c.accentSoft }]} />
          </View>
        ))}
      </View>
    );

  if (index === 2)
    return (
      <View style={styles.center} importantForAccessibility="no-hide-descendants">
        <View style={[styles.product, card]}>
          <ShoppingBasket size={20} color={c.textSecondary} strokeWidth={1.8} />
          {line('50%')}
        </View>
        <ArrowDown size={22} color={c.textSecondary} style={{ marginVertical: space.md }} />
        <View style={[styles.product, card, { borderWidth: 1.5, borderColor: c.savings }]}>
          <ShoppingBasket size={20} color={c.savings} strokeWidth={1.8} />
          {line('50%')}
        </View>
      </View>
    );

  return (
    <View style={styles.center} importantForAccessibility="no-hide-descendants">
      <View style={[styles.mark, { backgroundColor: c.text }]}>
        <ScanLine size={40} color={c.background} strokeWidth={1.6} />
      </View>
      <Text variant="title" style={{ marginTop: space.lg }}>
        {brand.name}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  center: { alignItems: 'center', justifyContent: 'center' },
  receipt: {
    position: 'absolute',
    width: 190,
    padding: space.lg,
    gap: space.sm + 2,
    borderRadius: 18,
  },
  line: { height: 8, borderRadius: 4 },
  divider: { height: StyleSheet.hairlineWidth, marginVertical: 2 },
  panel: { width: 250, padding: space.xl, gap: space.lg, borderRadius: 28 },
  barRow: { flexDirection: 'row', alignItems: 'center', gap: space.md },
  dot: { width: 10, height: 10, borderRadius: 5 },
  bar: { height: 10, borderRadius: 5 },
  product: {
    width: 230,
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.md,
    padding: space.lg,
    borderRadius: 20,
  },
  mark: { width: 88, height: 88, borderRadius: 24, alignItems: 'center', justifyContent: 'center' },
});
