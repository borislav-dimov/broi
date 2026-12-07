import { router } from 'expo-router';
import { BarChart3, ReceiptText, ScanLine, UserRound, type LucideIcon } from 'lucide-react-native';
import { StyleSheet, View } from 'react-native';
import { ReceiptRow } from '@/components/finance/ReceiptRow';
import { TAB_BAR_HEIGHT } from '@/components/navigation/GlassTabBar';
import { AnimatedAmount } from '@/components/ui/AnimatedAmount';
import { EmptyState } from '@/components/ui/EmptyState';
import { GlassPressable } from '@/components/ui/GlassPressable';
import { GlassSurface } from '@/components/ui/GlassSurface';
import { PrimaryButton } from '@/components/ui/PrimaryButton';
import { ScreenContainer } from '@/components/ui/ScreenContainer';
import { SpringPressable } from '@/components/ui/SpringPressable';
import { Text } from '@/components/ui/Text';
import { useMonthReceiptTotals, useReceipts } from '@/features/receipts/api';
import { useAccount } from '@/features/settings/api';
import { useT } from '@/lib/i18n';
import { formatMoney, intlLocale, sumInCurrency } from '@/lib/money';
import { radius, space, useColors } from '@/theme';

export default function Home() {
  const { t, lang } = useT();
  const c = useColors();
  const account = useAccount();
  const month = useMonthReceiptTotals();
  const recent = useReceipts(5);

  const name = account.data?.profile?.display_name;
  const currency = account.data?.settings?.currency ?? 'EUR';
  const budget = account.data?.settings?.monthly_budget_minor ?? null;
  const hour = new Date().getHours();
  const greeting = t(hour < 12 ? 'home.greeting.morning' : hour < 18 ? 'home.greeting.afternoon' : 'home.greeting.evening');
  const monthLabel = new Intl.DateTimeFormat(intlLocale(lang), { month: 'long', year: 'numeric' }).format(new Date());
  const sum = month.data ? sumInCurrency(month.data, currency) : null;

  return (
    <ScreenContainer bottomInset={TAB_BAR_HEIGHT + space.lg}>
      <View style={styles.header}>
        <View style={styles.flex}>
          <Text variant="callout" color="textSecondary" numberOfLines={1}>
            {name ? `${greeting}, ${name}` : greeting}
          </Text>
          <Text variant="headline" style={styles.cap}>
            {monthLabel}
          </Text>
        </View>
        <GlassPressable onPress={() => router.navigate('/profile')} accessibilityLabel={t('home.openProfile')} contentStyle={styles.avatar}>
          <UserRound size={20} color={c.text} />
        </GlassPressable>
      </View>

      {/* Spending overview */}
      <GlassSurface radius={28} style={styles.overview}>
        <Text variant="footnote" color="textSecondary">
          {t('home.spentThisMonth')}
        </Text>
        {month.isError ? (
          <Retry onPress={() => month.refetch()} />
        ) : sum ? (
          <AnimatedAmount minor={sum.total} currency={currency} language={lang} />
        ) : (
          <View style={[styles.skeleton, { backgroundColor: c.border }]} />
        )}
        {sum && budget !== null && <Budget spent={sum.total} budget={budget} currency={currency} />}
        {sum && sum.excluded > 0 && (
          <Text variant="footnote" color="textSecondary">
            {t('home.excluded', { n: sum.excluded })}
          </Text>
        )}
      </GlassSurface>

      <View style={styles.actions}>
        <QuickAction icon={ScanLine} label={t('home.scan')} onPress={() => router.navigate('/scan')} />
        <QuickAction icon={ReceiptText} label={t('home.viewReceipts')} onPress={() => router.navigate('/receipts')} />
      </View>

      <Section title={t('home.recent')} action={recent.data?.length ? { label: t('home.seeAll'), onPress: () => router.navigate('/receipts') } : undefined}>
        {recent.isError ? (
          <Retry onPress={() => recent.refetch()} />
        ) : recent.isPending ? (
          <View style={[styles.skeletonList, { backgroundColor: c.border }]} />
        ) : recent.data.length === 0 ? (
          <EmptyState icon={ReceiptText} title={t('receipts.empty.title')} body={t('receipts.empty.body')} />
        ) : (
          recent.data.map((r, i) => <ReceiptRow key={r.id} receipt={r} last={i === recent.data.length - 1} />)
        )}
      </Section>

      <Section title={t('home.insights')}>
        <EmptyState icon={BarChart3} title={t('insights.empty.title')} body={t('insights.empty.body')} />
      </Section>
    </ScreenContainer>
  );
}

function Budget({ spent, budget, currency }: { spent: number; budget: number; currency: string }) {
  const { t, lang } = useT();
  const c = useColors();
  const ratio = budget > 0 ? Math.min(1, spent / budget) : 1;
  const over = spent > budget;
  const fmt = (m: number) => formatMoney(m, currency, lang);
  return (
    <View style={styles.budget}>
      <View
        style={[styles.track, { backgroundColor: c.accentSoft }]}
        accessibilityRole="progressbar"
        accessibilityValue={{ min: 0, max: 100, now: Math.round(ratio * 100) }}
      >
        <View style={[styles.fill, { width: `${ratio * 100}%`, backgroundColor: over ? c.danger : c.accent }]} />
      </View>
      <Text variant="footnote" color={over ? 'danger' : 'textSecondary'} numeric>
        {over ? t('home.budgetOver', { amount: fmt(spent - budget) }) : t('home.budgetLeft', { amount: fmt(budget - spent), budget: fmt(budget) })}
      </Text>
    </View>
  );
}

function QuickAction({ icon: Icon, label, onPress }: { icon: LucideIcon; label: string; onPress: () => void }) {
  const c = useColors();
  return (
    <GlassPressable haptic onPress={onPress} accessibilityLabel={label} radius={22} style={styles.flex} contentStyle={styles.action}>
      <Icon size={20} color={c.accent} strokeWidth={1.9} />
      <Text variant="callout" numberOfLines={1} style={styles.flexShrink}>
        {label}
      </Text>
    </GlassPressable>
  );
}

function Section({ title, action, children }: { title: string; action?: { label: string; onPress: () => void }; children: React.ReactNode }) {
  return (
    <View style={styles.section}>
      <View style={styles.sectionHead}>
        <Text variant="headline" accessibilityRole="header">
          {title}
        </Text>
        {action && (
          <SpringPressable onPress={action.onPress} accessibilityLabel={action.label} style={styles.seeAll}>
            <Text variant="callout" color="accent">
              {action.label}
            </Text>
          </SpringPressable>
        )}
      </View>
      <GlassSurface radius={24} style={styles.card}>
        {children}
      </GlassSurface>
    </View>
  );
}

function Retry({ onPress }: { onPress: () => void }) {
  const { t } = useT();
  return (
    <View style={styles.retry}>
      <Text variant="footnote" color="textSecondary">
        {t('common.loadError')}
      </Text>
      <PrimaryButton title={t('common.retry')} variant="plain" onPress={onPress} style={styles.retryBtn} />
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  header: { flexDirection: 'row', alignItems: 'center', gap: space.md },
  cap: { textTransform: 'capitalize' },
  avatar: { width: 44, height: 44 },
  overview: { marginTop: space.xl, gap: space.xs, padding: space.xl },
  skeleton: { height: 46, width: 180, borderRadius: radius.sm, opacity: 0.6 },
  skeletonList: { height: 120, borderRadius: radius.md, opacity: 0.4 },
  budget: { marginTop: space.md, gap: space.sm },
  track: { height: 6, borderRadius: 3, overflow: 'hidden' },
  fill: { height: 6, borderRadius: 3 },
  actions: { flexDirection: 'row', gap: space.md, marginTop: space.xl },
  action: { flexDirection: 'row', justifyContent: 'flex-start', gap: space.sm, minHeight: 56, paddingHorizontal: space.lg },
  flexShrink: { flexShrink: 1 },
  card: { paddingHorizontal: space.lg },
  section: { marginTop: space.xl },
  sectionHead: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: space.sm, paddingHorizontal: space.xs },
  seeAll: { minHeight: 44, justifyContent: 'center', paddingLeft: space.lg },
  retry: { paddingVertical: space.md, alignItems: 'flex-start', gap: space.sm },
  retryBtn: { height: 40, paddingHorizontal: 0, alignSelf: 'flex-start' },
});
