import { Coins, LogOut, Trash2, Wallet } from 'lucide-react-native';
import { useState } from 'react';
import { Alert, StyleSheet, View } from 'react-native';
import { TAB_BAR_HEIGHT } from '@/components/navigation/GlassTabBar';
import { BottomSheet } from '@/components/ui/BottomSheet';
import { ListRow } from '@/components/ui/ListRow';
import { PrimaryButton } from '@/components/ui/PrimaryButton';
import { ScreenContainer } from '@/components/ui/ScreenContainer';
import { SegmentedControl } from '@/components/ui/SegmentedControl';
import { SelectSheet } from '@/components/ui/SelectSheet';
import { Text } from '@/components/ui/Text';
import { TextField } from '@/components/ui/TextField';
import { useAuth } from '@/features/auth/AuthProvider';
import { useAccount, useUpdateAccount } from '@/features/settings/api';
import { errorKey } from '@/lib/errors';
import { useT } from '@/lib/i18n';
import { CURRENCIES, formatMoney, minorToInput, parseAmount, type Currency } from '@/lib/money';
import { supabase } from '@/lib/supabase';
import { usePrefs, type Language, type ThemePref } from '@/stores/prefs';
import { space, useColors } from '@/theme';

type Sheet = 'currency' | 'budget' | null;

export default function Profile() {
  const { t, lang } = useT();
  const c = useColors();
  const { session } = useAuth();
  const account = useAccount();
  const update = useUpdateAccount();
  const theme = usePrefs((s) => s.theme);
  const [sheet, setSheet] = useState<Sheet>(null);
  const [budgetText, setBudgetText] = useState('');
  const [budgetError, setBudgetError] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const settings = account.data?.settings;
  const currency = settings?.currency ?? 'EUR';
  const budget = settings?.monthly_budget_minor ?? null;
  const fail = (e: unknown) => Alert.alert(t(errorKey(e)));

  const setTheme = (v: ThemePref) => {
    usePrefs.getState().set({ theme: v });
    update.mutate({ settings: { theme: v } }, { onError: fail });
  };
  const setLanguage = (v: Language) => {
    usePrefs.getState().set({ language: v });
    update.mutate({ settings: { language: v } }, { onError: fail });
  };

  const saveBudget = () => {
    const minor = budgetText.trim() ? parseAmount(budgetText) : null;
    if (budgetText.trim() && minor === null) return setBudgetError(true);
    update.mutate({ settings: { monthly_budget_minor: minor } }, { onSuccess: () => setSheet(null), onError: fail });
  };

  const confirmDelete = () =>
    Alert.alert(t('profile.delete.confirmTitle'), t('profile.delete.confirmBody'), [
      { text: t('common.cancel'), style: 'cancel' },
      {
        text: t('profile.delete.confirm'),
        style: 'destructive',
        onPress: async () => {
          setDeleting(true);
          const { error } = await supabase.functions.invoke('delete-account', { method: 'POST' });
          setDeleting(false);
          if (error) return fail(error);
          await supabase.auth.signOut({ scope: 'local' });
        },
      },
    ]);

  return (
    <ScreenContainer bottomInset={TAB_BAR_HEIGHT + space.lg}>
      <Text variant="title" accessibilityRole="header">
        {account.data?.profile?.display_name ?? t('profile.title')}
      </Text>
      <Text color="textSecondary" numberOfLines={1}>
        {session?.user.email}
      </Text>

      <Text variant="footnote" color="textSecondary" style={styles.groupLabel}>
        {t('profile.preferences')}
      </Text>
      <View style={styles.controls}>
        <Text variant="footnote" color="textSecondary" style={styles.controlLabel}>
          {t('profile.appearance')}
        </Text>
        <SegmentedControl<ThemePref>
          accessibilityLabel={t('profile.appearance')}
          value={theme}
          onChange={setTheme}
          options={(['system', 'light', 'dark'] as const).map((v) => ({ value: v, label: t(`profile.theme.${v}`) }))}
        />
        <Text variant="footnote" color="textSecondary" style={styles.controlLabel}>
          {t('setup.language')}
        </Text>
        <SegmentedControl<Language>
          accessibilityLabel={t('setup.language')}
          value={lang}
          onChange={setLanguage}
          options={[
            { value: 'bg', label: t('lang.bg') },
            { value: 'en', label: t('lang.en') },
          ]}
        />
      </View>
      <View style={[styles.group, { backgroundColor: c.surface }]}>
        <ListRow icon={Coins} label={t('setup.currency')} value={currency} onPress={() => setSheet('currency')} />
        <ListRow
          icon={Wallet}
          label={t('setup.budget')}
          value={budget === null ? t('profile.budgetNone') : formatMoney(budget, currency, lang)}
          onPress={() => {
            setBudgetText(budget === null ? '' : minorToInput(budget));
            setBudgetError(false);
            setSheet('budget');
          }}
          last
        />
      </View>

      <Text variant="footnote" color="textSecondary" style={styles.groupLabel}>
        {t('profile.account')}
      </Text>
      <View style={[styles.group, { backgroundColor: c.surface }]}>
        <ListRow icon={LogOut} label={t('profile.signOut')} onPress={() => supabase.auth.signOut()} />
        <ListRow icon={Trash2} label={deleting ? '…' : t('profile.delete')} tone="danger" onPress={deleting ? undefined : confirmDelete} last />
      </View>

      <SelectSheet<Currency>
        visible={sheet === 'currency'}
        title={t('setup.currency')}
        value={currency as Currency}
        options={CURRENCIES.map((x) => ({ value: x, label: x }))}
        onSelect={(v) => update.mutate({ settings: { currency: v } }, { onError: fail })}
        onClose={() => setSheet(null)}
      />
      <BottomSheet visible={sheet === 'budget'} title={`${t('setup.budget')} (${currency})`} onClose={() => setSheet(null)}>
        <View style={styles.sheetBody}>
          <TextField
            label={t('setup.budget')}
            value={budgetText}
            onChangeText={(v) => (setBudgetText(v), setBudgetError(false))}
            keyboardType="decimal-pad"
            hint={t('setup.budgetHint')}
            error={budgetError ? t('validation.amount') : undefined}
            autoFocus
          />
          <PrimaryButton title={t('common.save')} onPress={saveBudget} loading={update.isPending} />
        </View>
      </BottomSheet>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  groupLabel: { marginTop: space.xxl, marginBottom: space.sm, marginLeft: space.lg, textTransform: 'uppercase' },
  group: { borderRadius: 20, paddingVertical: space.xs },
  controls: { gap: space.sm },
  controlLabel: { marginLeft: space.lg, marginTop: space.sm },
  sheetBody: { paddingHorizontal: space.xl, gap: space.lg, paddingTop: space.sm },
});
