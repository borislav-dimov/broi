import { StyleSheet, View } from 'react-native';
import { Text } from '@/components/ui/Text';
import { CATEGORIES, isCategory } from '@/config/categories';
import { useT } from '@/lib/i18n';
import { space, useColors } from '@/theme';
import type { ReceiptItem } from '@/types/db';

/** One purchased product: category tile, printed name, quantity/category line, line total. */
export function ItemRow({ item, money, last, meta }: { item: ReceiptItem; money: (m: number) => string; last?: boolean; meta?: string }) {
  const { t } = useT();
  const c = useColors();
  const key = item.category?.name;
  const cat = isCategory(key) ? CATEGORIES[key] : CATEGORIES.other;
  const Icon = cat.icon;
  const qty = Number(item.quantity);
  return (
    <View style={[styles.item, !last && { borderBottomColor: c.border, borderBottomWidth: StyleSheet.hairlineWidth }]} accessible>
      <View style={[styles.tile, { backgroundColor: cat.color }]}>
        <Icon size={17} color="#FFFFFF" strokeWidth={2.1} />
      </View>
      <View style={styles.flex}>
        <Text variant="callout" numberOfLines={2}>
          {item.name_original}
        </Text>
        <Text variant="footnote" color="textSecondary" numberOfLines={1}>
          {[meta, qty !== 1 ? t('receipt.qty', { qty, price: money(item.unit_price_minor) }) : null, isCategory(key) ? t(`cat.${key}`) : null]
            .filter(Boolean)
            .join(' · ')}
        </Text>
      </View>
      <Text variant="callout" numeric>
        {money(item.total_price_minor)}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1, gap: 2 },
  item: { flexDirection: 'row', alignItems: 'center', gap: space.md, paddingVertical: space.md },
  tile: { width: 30, height: 30, borderRadius: 8, alignItems: 'center', justifyContent: 'center' },
});
