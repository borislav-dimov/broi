import { router, Stack, useLocalSearchParams } from 'expo-router';
import { ReceiptText, TriangleAlert } from 'lucide-react-native';
import { ActivityIndicator, Alert, StyleSheet, View } from 'react-native';
import { ItemRow } from '@/components/finance/ItemRow';
import { Card } from '@/components/ui/Card';
import { EmptyState } from '@/components/ui/EmptyState';
import { PrimaryButton } from '@/components/ui/PrimaryButton';
import { ScreenContainer } from '@/components/ui/ScreenContainer';
import { Text } from '@/components/ui/Text';
import { isScanning, useDeleteReceipt, useReceipt, useRescan } from '@/features/receipts/api';
import { errorKey } from '@/lib/errors';
import { useT } from '@/lib/i18n';
import { formatMoney, intlLocale } from '@/lib/money';
import { space, useColors } from '@/theme';

export default function ReceiptScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { t, lang } = useT();
  const c = useColors();
  const q = useReceipt(id);
  const rescan = useRescan();
  const del = useDeleteReceipt();
  const r = q.data;

  const confirmDelete = () =>
    Alert.alert(t('receipt.delete'), t('receipt.deleteConfirm'), [
      { text: t('common.cancel'), style: 'cancel' },
      {
        text: t('receipt.delete'),
        style: 'destructive',
        onPress: () => del.mutate(id, { onSuccess: () => router.back(), onError: (e) => Alert.alert(t(errorKey(e))) }),
      },
    ]);

  const money = (m: number) => formatMoney(m, r?.currency ?? 'EUR', lang);
  const title = r?.merchant?.name ?? t('receipt.title');

  return (
    <ScreenContainer>
      <Stack.Screen options={{ headerShown: true, title: '', headerShadowVisible: false, headerStyle: { backgroundColor: c.background } }} />
      {q.isPending ? (
        <ActivityIndicator color={c.textSecondary} style={{ marginTop: space.xxl }} />
      ) : q.isError ? (
        <EmptyState icon={ReceiptText} title={t('error.generic')} body={t('common.loadError')} action={{ title: t('common.retry'), onPress: () => q.refetch() }} />
      ) : !r ? (
        <EmptyState icon={ReceiptText} title={t('receipt.notFound')} body="" />
      ) : (
        <>
          <Text variant="title" accessibilityRole="header">
            {title}
          </Text>
          <Text variant="callout" color="textSecondary" style={styles.date}>
            {new Intl.DateTimeFormat(intlLocale(lang), { dateStyle: 'long', timeStyle: 'short' }).format(new Date(r.purchased_at))}
          </Text>

          {isScanning(r) && (
            <View style={styles.status} accessibilityLiveRegion="polite">
              <ActivityIndicator color={c.accent} />
              <Text variant="callout">{t('receipt.pending')}</Text>
            </View>
          )}

          {(r.status === 'failed' || (r.status === 'pending' && !isScanning(r))) && (
            <Card>
              <View style={styles.failed}>
                <TriangleAlert size={26} color={c.danger} />
                <Text variant="headline">{t('receipt.failed')}</Text>
                <Text variant="footnote" color="textSecondary">
                  {t('receipt.failedBody')}
                </Text>
                <PrimaryButton title={t('receipt.rescan')} variant="secondary" loading={rescan.isPending} onPress={() => rescan.mutate(id)} style={styles.full} />
              </View>
            </Card>
          )}

          {r.status === 'processed' && (
            <>
              <Card title={t('receipt.items')}>
                {r.items.map((it, i) => (
                  <ItemRow key={it.id} item={it} money={money} last={i === r.items.length - 1} />
                ))}
              </Card>
              <Card>
                {r.subtotal_minor !== null && <Line label={t('receipt.subtotal')} value={money(r.subtotal_minor)} />}
                {r.tax_minor !== null && <Line label={t('receipt.tax')} value={money(r.tax_minor)} />}
                {!!r.discount_minor && <Line label={t('receipt.discount')} value={`−${money(r.discount_minor)}`} />}
                <Line label={t('receipt.total')} value={money(r.total_minor)} strong />
              </Card>
            </>
          )}

          <PrimaryButton title={t('receipt.delete')} variant="destructive" loading={del.isPending} onPress={confirmDelete} style={styles.delete} />
        </>
      )}
    </ScreenContainer>
  );
}

function Line({ label, value, strong }: { label: string; value: string; strong?: boolean }) {
  return (
    <View style={styles.line}>
      <Text variant={strong ? 'headline' : 'callout'} color={strong ? 'text' : 'textSecondary'}>
        {label}
      </Text>
      <Text variant={strong ? 'headline' : 'callout'} numeric>
        {value}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  full: { alignSelf: 'stretch', marginTop: space.sm },
  date: { marginTop: space.xs, marginBottom: space.xl },
  status: { flexDirection: 'row', alignItems: 'center', gap: space.md, paddingVertical: space.lg },
  failed: { alignItems: 'center', gap: space.sm, paddingBottom: space.md },
  line: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: space.sm },
  delete: { marginTop: space.md },
});
