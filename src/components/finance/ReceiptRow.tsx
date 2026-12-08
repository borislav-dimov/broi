import { router } from 'expo-router';
import { StyleSheet, View } from 'react-native';
import { SpringPressable } from '@/components/ui/SpringPressable';
import { Text } from '@/components/ui/Text';
import { useT } from '@/lib/i18n';
import { formatMoney, intlLocale } from '@/lib/money';
import { space, useColors } from '@/theme';
import type { ReceiptRow as Row } from '@/types/db';

/** Shows the receipt in its original currency; historical values are never converted here. */
export function ReceiptRow({ receipt, last }: { receipt: Row; last?: boolean }) {
  const c = useColors();
  const { t, lang } = useT();
  const date = new Intl.DateTimeFormat(intlLocale(lang), { day: 'numeric', month: 'short' }).format(new Date(receipt.purchased_at));
  const status = receipt.status === 'pending' ? t('receipts.status.pending') : receipt.status === 'failed' ? t('receipts.status.failed') : null;
  const merchant = receipt.merchant?.name ?? t('receipts.unknownMerchant');
  const amount = receipt.status === 'processed' ? formatMoney(receipt.total_minor, receipt.currency, lang) : '—';

  return (
    <SpringPressable
      pressedScale={0.985}
      onPress={() => router.push({ pathname: '/receipt/[id]', params: { id: receipt.id } })}
      accessibilityLabel={`${merchant}, ${date}, ${amount}${status ? `, ${status}` : ''}`}
      style={[styles.row, !last && { borderBottomColor: c.border, borderBottomWidth: StyleSheet.hairlineWidth }]}
    >
      <View style={styles.left}>
        <Text variant="callout" numberOfLines={1}>
          {merchant}
        </Text>
        <Text variant="footnote" color={receipt.status === 'failed' ? 'danger' : 'textSecondary'}>
          {status ? `${date} · ${status}` : date}
        </Text>
      </View>
      <Text variant="callout" numeric>
        {amount}
      </Text>
    </SpringPressable>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', paddingVertical: space.lg - 2, gap: space.md },
  left: { flex: 1, gap: 2 },
});
