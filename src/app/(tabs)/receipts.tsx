import { ReceiptText } from 'lucide-react-native';
import { ActivityIndicator, FlatList, RefreshControl, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ReceiptRow } from '@/components/finance/ReceiptRow';
import { TAB_BAR_HEIGHT } from '@/components/navigation/GlassTabBar';
import { AmbientBackdrop } from '@/components/ui/AmbientBackdrop';
import { EmptyState } from '@/components/ui/EmptyState';
import { Text } from '@/components/ui/Text';
import { useReceipts } from '@/features/receipts/api';
import { useT } from '@/lib/i18n';
import { space, useColors } from '@/theme';

export default function Receipts() {
  const { t } = useT();
  const c = useColors();
  const insets = useSafeAreaInsets();
  const q = useReceipts();

  return (
    <View style={{ flex: 1 }}>
      <AmbientBackdrop />
    <FlatList
      contentContainerStyle={{
        paddingTop: insets.top + space.lg,
        paddingHorizontal: space.xl,
        paddingBottom: insets.bottom + TAB_BAR_HEIGHT + space.xxl,
        flexGrow: 1,
      }}
      data={q.data ?? []}
      keyExtractor={(r) => r.id}
      renderItem={({ item, index }) => <ReceiptRow receipt={item} last={index === (q.data?.length ?? 0) - 1} />}
      refreshControl={<RefreshControl refreshing={q.isRefetching} onRefresh={() => void q.refetch()} tintColor={c.textSecondary} />}
      ListHeaderComponent={
        <Text variant="title" accessibilityRole="header" style={{ marginBottom: space.lg }}>
          {t('receipts.title')}
        </Text>
      }
      ListEmptyComponent={
        q.isPending ? (
          <ActivityIndicator color={c.textSecondary} style={{ marginTop: space.xxl }} />
        ) : (
          <View style={{ flex: 1, justifyContent: 'center' }}>
            {q.isError ? (
              <EmptyState icon={ReceiptText} title={t('error.generic')} body={t('common.loadError')} action={{ title: t('common.retry'), onPress: () => q.refetch() }} />
            ) : (
              <EmptyState icon={ReceiptText} title={t('receipts.empty.title')} body={t('receipts.empty.body')} />
            )}
          </View>
        )
      }
    />
    </View>
  );
}
