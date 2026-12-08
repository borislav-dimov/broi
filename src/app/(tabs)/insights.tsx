import { BarChart3, ExternalLink, Repeat } from 'lucide-react-native';
import { ActivityIndicator, Linking, StyleSheet, View } from 'react-native';
import { TAB_BAR_HEIGHT } from '@/components/navigation/GlassTabBar';
import { Card } from '@/components/ui/Card';
import { EmptyState } from '@/components/ui/EmptyState';
import { ScreenContainer } from '@/components/ui/ScreenContainer';
import { SpringPressable } from '@/components/ui/SpringPressable';
import { Text } from '@/components/ui/Text';
import { CATEGORIES, isCategory, type CategoryKey } from '@/config/categories';
import { useMonthCategoryTotals, useOffers, useRecurringItems } from '@/features/receipts/api';
import { useAccount } from '@/features/settings/api';
import { useT } from '@/lib/i18n';
import { convertFixed, formatMoney } from '@/lib/money';
import { radius, space, useColors } from '@/theme';
import type { RecurringItem } from '@/types/db';

export default function Insights() {
  const { t } = useT();
  const recurring = useRecurringItems();

  return (
    <ScreenContainer bottomInset={TAB_BAR_HEIGHT + space.lg}>
      <Text variant="title" accessibilityRole="header" style={styles.title}>
        {t('insights.title')}
      </Text>
      <ByCategory />
      <Card title={t('insights.regular')}>
        {recurring.isPending ? (
          <ActivityIndicator style={styles.pad} />
        ) : recurring.isError ? (
          <EmptyState icon={Repeat} title={t('error.generic')} body={t('common.loadError')} action={{ title: t('common.retry'), onPress: () => recurring.refetch() }} />
        ) : recurring.data.length === 0 ? (
          <EmptyState icon={Repeat} title={t('insights.regular')} body={t('insights.regularEmpty')} />
        ) : (
          <>
            {recurring.data.map((it, i) => (
              <RecurringRow key={it.item_key} item={it} last={i === recurring.data.length - 1} />
            ))}
            <Text variant="caption" color="textSecondary" style={styles.pad}>
              {t('insights.disclaimer')}
            </Text>
          </>
        )}
      </Card>
    </ScreenContainer>
  );
}

function ByCategory() {
  const { t, lang } = useT();
  const c = useColors();
  const account = useAccount();
  const q = useMonthCategoryTotals();
  const currency = account.data?.settings?.currency ?? 'EUR';

  const totals = new Map<CategoryKey, number>();
  let excluded = false;
  for (const row of q.data ?? []) {
    const v = convertFixed(row.total_price_minor, row.receipt.currency, currency);
    if (v === null) excluded = true;
    else {
      const k = isCategory(row.category?.name) ? row.category.name : 'other';
      totals.set(k, (totals.get(k) ?? 0) + v);
    }
  }
  const sorted = [...totals].filter(([, v]) => v > 0).sort((a, b) => b[1] - a[1]);
  const max = sorted[0]?.[1] ?? 1;

  return (
    <Card title={t('insights.byCategory')}>
      {q.isPending ? (
        <ActivityIndicator style={styles.pad} />
      ) : q.isError ? (
        <EmptyState icon={BarChart3} title={t('error.generic')} body={t('common.loadError')} action={{ title: t('common.retry'), onPress: () => q.refetch() }} />
      ) : sorted.length === 0 ? (
        <EmptyState icon={BarChart3} title={t('insights.empty.title')} body={t('insights.noMonth')} />
      ) : (
        <View style={styles.bars}>
          {sorted.map(([k, v]) => (
            <View key={k} style={styles.bar} accessible accessibilityLabel={`${t(`cat.${k}`)}, ${formatMoney(v, currency, lang)}`}>
              <View style={styles.barHead}>
                <Text variant="callout">{t(`cat.${k}`)}</Text>
                <Text variant="callout" numeric>
                  {formatMoney(v, currency, lang)}
                </Text>
              </View>
              <View style={[styles.track, { backgroundColor: c.field }]}>
                <View style={[styles.fill, { width: `${(v / max) * 100}%`, backgroundColor: CATEGORIES[k].color }]} />
              </View>
            </View>
          ))}
          {excluded && (
            <Text variant="caption" color="textSecondary">
              {t('insights.otherCurrencies')}
            </Text>
          )}
        </View>
      )}
    </Card>
  );
}

/** A product bought repeatedly, with the cheaper offers found near the user (searched automatically). */
function RecurringRow({ item, last }: { item: RecurringItem; last: boolean }) {
  const { t, lang } = useT();
  const c = useColors();
  const offers = useOffers(item.item_key);
  const money = (m: number, cur = item.currency) => formatMoney(m, cur, lang);

  return (
    <View style={[styles.recurring, !last && { borderBottomColor: c.border, borderBottomWidth: StyleSheet.hairlineWidth }]}>
      <Text variant="headline" style={styles.cap}>
        {item.item_key}
      </Text>
      <Text variant="footnote" color="textSecondary">
        {t('insights.bought', { n: item.purchases, price: money(item.last_unit_price_minor) })}
      </Text>
      {offers.isPending ? (
        <View style={styles.searching}>
          <ActivityIndicator size="small" color={c.textSecondary} />
          <Text variant="footnote" color="textSecondary">
            {t('insights.searching')}
          </Text>
        </View>
      ) : offers.isError ? (
        <Text variant="footnote" color="textSecondary" style={styles.note}>
          {t('insights.offersError')}
        </Text>
      ) : offers.data.offers.length === 0 ? (
        <Text variant="footnote" color="textSecondary" style={styles.note}>
          {t('insights.noOffers')}
        </Text>
      ) : (
        offers.data.offers.map((o) => (
          <SpringPressable
            key={`${o.store}-${o.location}-${o.price_minor}`}
            disabled={!o.url}
            onPress={() => o.url && void Linking.openURL(o.url)}
            accessibilityRole={o.url ? 'link' : undefined}
            style={[styles.offer, { backgroundColor: c.field }]}
          >
            <View style={styles.flex}>
              <Text variant="callout" numberOfLines={1}>
                {o.store}
              </Text>
              <Text variant="footnote" color="textSecondary" numberOfLines={1}>
                {[o.location, o.same_product ? null : t('insights.similar')].filter(Boolean).join(' · ')}
              </Text>
            </View>
            <View style={styles.price}>
              <Text variant="callout" numeric>
                {money(o.price_minor, o.currency)}
              </Text>
              <Text variant="caption" color="savings">
                {t('insights.save', { amount: money(item.last_unit_price_minor - o.price_minor) })}
              </Text>
            </View>
            {o.url && <ExternalLink size={16} color={c.textSecondary} />}
          </SpringPressable>
        ))
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  title: { marginBottom: space.lg },
  pad: { paddingVertical: space.md },
  flex: { flex: 1, gap: 2 },
  cap: { textTransform: 'capitalize' },
  bars: { gap: space.md, paddingVertical: space.md },
  bar: { gap: 6 },
  barHead: { flexDirection: 'row', justifyContent: 'space-between' },
  track: { height: 8, borderRadius: 4, overflow: 'hidden' },
  fill: { height: 8, borderRadius: 4 },
  recurring: { paddingVertical: space.md, gap: 4 },
  searching: { flexDirection: 'row', alignItems: 'center', gap: space.sm, marginTop: space.sm },
  note: { marginTop: space.sm },
  offer: { flexDirection: 'row', alignItems: 'center', gap: space.md, padding: space.md, borderRadius: radius.md, marginTop: space.sm },
  price: { alignItems: 'flex-end', gap: 2 },
});
