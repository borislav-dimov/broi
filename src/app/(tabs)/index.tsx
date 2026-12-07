import { router } from 'expo-router';
import { BarChart3, ReceiptText, ScanLine, UserRound, type LucideIcon } from 'lucide-react-native';
import type { ReactNode } from 'react';
import { StyleSheet, useWindowDimensions, View } from 'react-native';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';
import { ReceiptRow } from '@/components/finance/ReceiptRow';
import { TAB_BAR_HEIGHT } from '@/components/navigation/GlassTabBar';
import { AnimatedAmount } from '@/components/ui/AnimatedAmount';
import { EmptyState } from '@/components/ui/EmptyState';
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
    <ScreenContainer bottomInset={TAB_BAR_HEIGHT + space.lg} backdrop={<HeroGlow />}>
      <View style={styles.header}>
        <SpringPressable
          onPress={() => router.navigate('/profile')}
          accessibilityLabel={t('home.openProfile')}
          style={[styles.avatar, { backgroundColor: c.field }]}
        >
          <UserRound size={20} color={c.text} />
        </SpringPressable>
        <View style={styles.flex}>
          <Text variant="callout" numberOfLines={1}>
            {name ? `${greeting}, ${name}` : greeting}
          </Text>
          <Text variant="footnote" color="textSecondary" style={styles.cap}>
            {monthLabel}
          </Text>
        </View>
      </View>

      {/* Spending overview */}
      <View style={styles.hero}>
        <Text variant="callout" color="textSecondary">
          {t('home.spentThisMonth')} · {currency}
        </Text>
        {month.isError ? (
          <Retry onPress={() => month.refetch()} />
        ) : sum ? (
          <AnimatedAmount minor={sum.total} currency={currency} language={lang} />
        ) : (
          <View style={[styles.skeleton, { backgroundColor: c.field }]} />
        )}
        {sum && budget !== null && <BudgetPill spent={sum.total} budget={budget} currency={currency} />}
        {sum && sum.excluded > 0 && (
          <Text variant="footnote" color="textSecondary" style={styles.center}>
            {t('home.excluded', { n: sum.excluded })}
          </Text>
        )}
      </View>

      <View style={styles.actions}>
        <RoundAction icon={ScanLine} label={t('tabs.scan')} onPress={() => router.navigate('/scan')} />
        <RoundAction icon={ReceiptText} label={t('tabs.receipts')} onPress={() => router.navigate('/receipts')} />
        <RoundAction icon={BarChart3} label={t('tabs.insights')} onPress={() => router.navigate('/insights')} />
      </View>

      <Card title={t('home.recent')} action={recent.data?.length ? { label: t('home.seeAll'), onPress: () => router.navigate('/receipts') } : undefined}>
        {recent.isError ? (
          <Retry onPress={() => recent.refetch()} />
        ) : recent.isPending ? (
          <View style={[styles.skeletonList, { backgroundColor: c.field }]} />
        ) : recent.data.length === 0 ? (
          <EmptyState icon={ReceiptText} title={t('receipts.empty.title')} body={t('receipts.empty.body')} />
        ) : (
          recent.data.map((r, i) => <ReceiptRow key={r.id} receipt={r} last={i === recent.data.length - 1} />)
        )}
      </Card>

      <Card title={t('home.insights')}>
        <EmptyState icon={BarChart3} title={t('insights.empty.title')} body={t('insights.empty.body')} />
      </Card>
    </ScreenContainer>
  );
}

/** Soft accent fade behind the header, fading into the page background. */
function HeroGlow() {
  const c = useColors();
  const { width } = useWindowDimensions();
  return (
    <Svg pointerEvents="none" width={width} height={440} style={styles.glow}>
      <Defs>
        <LinearGradient id="hero" x1="0%" y1="0%" x2="0%" y2="100%">
          <Stop offset="0%" stopColor={c.heroTop} />
          <Stop offset="100%" stopColor={c.background} />
        </LinearGradient>
      </Defs>
      <Rect width={width} height={440} fill="url(#hero)" />
    </Svg>
  );
}

function BudgetPill({ spent, budget, currency }: { spent: number; budget: number; currency: string }) {
  const { t, lang } = useT();
  const c = useColors();
  const over = spent > budget;
  const fmt = (m: number) => formatMoney(m, currency, lang);
  const ratio = budget > 0 ? Math.min(1, spent / budget) : 1;
  return (
    <View
      style={[styles.pill, { backgroundColor: c.field }]}
      accessible
      accessibilityRole="progressbar"
      accessibilityValue={{ min: 0, max: 100, now: Math.round(ratio * 100) }}
    >
      <Text variant="footnote" color={over ? 'danger' : 'text'} numeric>
        {over ? t('home.budgetOver', { amount: fmt(spent - budget) }) : t('home.budgetLeft', { amount: fmt(budget - spent), budget: fmt(budget) })}
      </Text>
      <View style={[styles.track, { backgroundColor: c.lensRest }]}>
        <View style={[styles.fill, { width: `${ratio * 100}%`, backgroundColor: over ? c.danger : c.accent }]} />
      </View>
    </View>
  );
}

function RoundAction({ icon: Icon, label, onPress }: { icon: LucideIcon; label: string; onPress: () => void }) {
  const c = useColors();
  return (
    <SpringPressable haptic onPress={onPress} accessibilityLabel={label} pressedScale={0.94} style={styles.action}>
      <View style={[styles.circle, { backgroundColor: c.field }]}>
        <Icon size={24} color={c.text} strokeWidth={1.9} />
      </View>
      <Text variant="footnote" numberOfLines={1}>
        {label}
      </Text>
    </SpringPressable>
  );
}

function Card({ title, action, children }: { title: string; action?: { label: string; onPress: () => void }; children: ReactNode }) {
  const c = useColors();
  return (
    <View style={[styles.card, { backgroundColor: c.surface }]}>
      <View style={styles.cardHead}>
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
      {children}
    </View>
  );
}

function Retry({ onPress }: { onPress: () => void }) {
  const { t } = useT();
  return (
    <View style={styles.retry}>
      <Text variant="footnote" color="textSecondary" style={styles.center}>
        {t('common.loadError')}
      </Text>
      <PrimaryButton title={t('common.retry')} variant="plain" onPress={onPress} />
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  center: { textAlign: 'center' },
  glow: { position: 'absolute', top: 0, left: 0 },
  header: { flexDirection: 'row', alignItems: 'center', gap: space.md },
  cap: { textTransform: 'capitalize' },
  avatar: { width: 44, height: 44, borderRadius: radius.pill, alignItems: 'center', justifyContent: 'center' },
  hero: { alignItems: 'center', gap: space.sm, marginTop: space.xxxl, marginBottom: space.xxl },
  skeleton: { height: 46, width: 180, borderRadius: radius.sm },
  pill: { alignItems: 'center', gap: 6, paddingHorizontal: space.lg, paddingVertical: space.sm + 2, borderRadius: radius.pill, marginTop: space.sm },
  track: { width: 140, height: 4, borderRadius: 2, overflow: 'hidden' },
  fill: { height: 4, borderRadius: 2 },
  actions: { flexDirection: 'row', justifyContent: 'center', gap: space.xxl, marginBottom: space.xxl },
  action: { alignItems: 'center', gap: space.sm, minWidth: 72 },
  circle: { width: 58, height: 58, borderRadius: 29, alignItems: 'center', justifyContent: 'center' },
  card: { borderRadius: 28, paddingHorizontal: space.lg + 2, paddingTop: space.lg, paddingBottom: space.sm, marginBottom: space.md },
  cardHead: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', minHeight: 32 },
  seeAll: { minHeight: 44, justifyContent: 'center', paddingLeft: space.lg },
  skeletonList: { height: 120, borderRadius: radius.md, marginVertical: space.md },
  retry: { paddingVertical: space.md, alignItems: 'center', gap: space.xs },
});
