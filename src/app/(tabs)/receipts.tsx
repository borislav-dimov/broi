import { router } from 'expo-router';
import { ReceiptText } from 'lucide-react-native';
import { useState } from 'react';
import { ActivityIndicator, FlatList, RefreshControl, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ItemRow } from '@/components/finance/ItemRow';
import { ReceiptRow } from '@/components/finance/ReceiptRow';
import { TAB_BAR_HEIGHT } from '@/components/navigation/GlassTabBar';
import { EmptyState } from '@/components/ui/EmptyState';
import { SpringPressable } from '@/components/ui/SpringPressable';
import { Text } from '@/components/ui/Text';
import { CATEGORIES, isCategory, type CategoryKey } from '@/config/categories';
import { useCategories, useCategoryItems, useReceipts } from '@/features/receipts/api';
import { useT } from '@/lib/i18n';
import { formatMoney, intlLocale } from '@/lib/money';
import { radius, space, useColors } from '@/theme';
import type { CategoryItem, ReceiptRow as Receipt } from '@/types/db';

type Row = { kind: 'receipt'; r: Receipt } | { kind: 'item'; i: CategoryItem };

export default function Receipts() {
  const { t, lang } = useT();
  const c = useColors();
  const insets = useSafeAreaInsets();
  const [category, setCategory] = useState<CategoryKey | null>(null);
  const receipts = useReceipts();
  const categories = useCategories();
  const items = useCategoryItems(category);
  const q = category ? items : receipts;

  const rows: Row[] = category ? (items.data ?? []).map((i) => ({ kind: 'item', i })) : (receipts.data ?? []).map((r) => ({ kind: 'receipt', r }));
  const open = (id: string) => router.push({ pathname: '/receipt/[id]', params: { id } });
  const day = new Intl.DateTimeFormat(intlLocale(lang), { day: 'numeric', month: 'short' });

  return (
    <FlatList
      style={{ backgroundColor: c.background }}
      contentContainerStyle={{
        paddingTop: insets.top + space.lg,
        paddingHorizontal: space.xl,
        paddingBottom: insets.bottom + TAB_BAR_HEIGHT + space.xxl,
        flexGrow: 1,
      }}
      data={rows}
      keyExtractor={(row) => (row.kind === 'receipt' ? row.r.id : row.i.id)}
      renderItem={({ item: row, index }) => {
        const last = index === rows.length - 1;
        if (row.kind === 'receipt')
          return <ReceiptRow receipt={row.r} last={last} />;
        const rc = row.i.receipt;
        return (
          <SpringPressable pressedScale={0.985} onPress={() => open(rc.id)}>
            <ItemRow
              item={row.i}
              money={(m) => formatMoney(m, rc.currency, lang)}
              meta={[rc.merchant?.name, day.format(new Date(rc.purchased_at))].filter(Boolean).join(', ')}
              last={last}
            />
          </SpringPressable>
        );
      }}
      refreshControl={
        <RefreshControl refreshing={q.isRefetching} onRefresh={() => void Promise.all([q.refetch(), categories.refetch()])} tintColor={c.textSecondary} />
      }
      ListHeaderComponent={
        <View style={styles.header}>
          <Text variant="title" accessibilityRole="header">
            {t('receipts.title')}
          </Text>
          {!!categories.data?.length && (
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.chipsWrap} contentContainerStyle={styles.chips} accessibilityRole="tablist">
              <Chip label={t('receipts.all')} selected={!category} onPress={() => setCategory(null)} />
              {categories.data.filter(isCategory).map((k) => (
                <Chip key={k} label={t(`cat.${k}`)} color={CATEGORIES[k].color} selected={category === k} onPress={() => setCategory(k)} />
              ))}
            </ScrollView>
          )}
        </View>
      }
      ListEmptyComponent={
        q.isPending ? (
          <ActivityIndicator color={c.textSecondary} style={{ marginTop: space.xxl }} />
        ) : (
          <View style={styles.empty}>
            {q.isError ? (
              <EmptyState icon={ReceiptText} title={t('error.generic')} body={t('common.loadError')} action={{ title: t('common.retry'), onPress: () => q.refetch() }} />
            ) : category ? (
              <EmptyState icon={CATEGORIES[category].icon} title={t(`cat.${category}`)} body={t('receipts.itemsEmpty')} />
            ) : (
              <EmptyState icon={ReceiptText} title={t('receipts.empty.title')} body={t('receipts.empty.body')} />
            )}
          </View>
        )
      }
    />
  );
}

function Chip({ label, color, selected, onPress }: { label: string; color?: string; selected: boolean; onPress: () => void }) {
  const c = useColors();
  return (
    <SpringPressable
      onPress={onPress}
      pressedScale={0.95}
      accessibilityRole="tab"
      accessibilityState={{ selected }}
      accessibilityLabel={label}
      style={[styles.chip, { backgroundColor: selected ? c.text : c.field }]}
    >
      {color && <View style={[styles.dot, { backgroundColor: color }]} />}
      <Text variant="callout" style={{ color: selected ? c.background : c.text }}>
        {label}
      </Text>
    </SpringPressable>
  );
}

const styles = StyleSheet.create({
  header: { marginBottom: space.md },
  chipsWrap: { marginHorizontal: -space.xl, marginTop: space.lg },
  chips: { paddingHorizontal: space.xl, gap: space.sm },
  chip: { flexDirection: 'row', alignItems: 'center', gap: space.sm, height: 40, paddingHorizontal: space.lg, borderRadius: radius.pill },
  dot: { width: 8, height: 8, borderRadius: 4 },
  empty: { flex: 1, justifyContent: 'center' },
});
