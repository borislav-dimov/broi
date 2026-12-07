import * as Haptics from 'expo-haptics';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { ListRow } from '@/components/ui/ListRow';
import { PrimaryButton } from '@/components/ui/PrimaryButton';
import { ScreenContainer } from '@/components/ui/ScreenContainer';
import { SegmentedControl } from '@/components/ui/SegmentedControl';
import { SelectSheet } from '@/components/ui/SelectSheet';
import { Text } from '@/components/ui/Text';
import { TextField } from '@/components/ui/TextField';
import { COUNTRIES } from '@/config/countries';
import { useUpdateAccount } from '@/features/settings/api';
import { errorKey } from '@/lib/errors';
import { useT, type TKey } from '@/lib/i18n';
import { CURRENCIES, parseAmount, type Currency } from '@/lib/money';
import { usePrefs, type Language } from '@/stores/prefs';
import { space, useColors } from '@/theme';

type Sheet = 'country' | 'currency' | null;

export default function Setup() {
  const { t, lang } = useT();
  const c = useColors();
  const theme = usePrefs((s) => s.theme);
  const update = useUpdateAccount();
  const [name, setName] = useState('');
  const [country, setCountry] = useState('BG');
  const [city, setCity] = useState('');
  const [currency, setCurrency] = useState<Currency>('EUR');
  const [budget, setBudget] = useState('');
  const [budgetError, setBudgetError] = useState(false);
  const [sheet, setSheet] = useState<Sheet>(null);
  const [error, setError] = useState<TKey | null>(null);

  const countryName = (code: string) => COUNTRIES.find((x) => x.code === code)?.[lang] ?? code;

  const finish = () => {
    const budgetMinor = budget.trim() ? parseAmount(budget) : null;
    if (budget.trim() && budgetMinor === null) return setBudgetError(true);
    setError(null);
    update.mutate(
      {
        profile: { display_name: name.trim() || null, country, city: city.trim() || null },
        settings: { language: lang, currency, theme, monthly_budget_minor: budgetMinor, setup_completed: true },
      },
      {
        onSuccess: () => Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success),
        onError: (e) => setError(errorKey(e)),
      },
    );
  };

  return (
    <ScreenContainer footer={<PrimaryButton title={t('setup.finish')} onPress={finish} loading={update.isPending} />}>
      <Text variant="title" accessibilityRole="header" style={styles.title}>
        {t('setup.title')}
      </Text>
      <Text color="textSecondary">{t('setup.body')}</Text>

      <View style={styles.fields}>
        <TextField label={`${t('setup.name')} · ${t('common.optional')}`} value={name} onChangeText={setName} autoComplete="name" textContentType="givenName" maxLength={60} />
        <View style={styles.control}>
          <Text variant="footnote" color="textSecondary" style={styles.controlLabel}>
            {t('setup.language')}
          </Text>
          <SegmentedControl<Language>
            accessibilityLabel={t('setup.language')}
            value={lang}
            onChange={(language) => usePrefs.getState().set({ language })}
            options={[
              { value: 'bg', label: t('lang.bg') },
              { value: 'en', label: t('lang.en') },
            ]}
          />
        </View>
        <View style={[styles.group, { backgroundColor: c.surface }]}>
          <ListRow label={t('setup.country')} value={countryName(country)} onPress={() => setSheet('country')} />
          <ListRow label={t('setup.currency')} value={currency} onPress={() => setSheet('currency')} last />
        </View>
        <TextField label={`${t('setup.city')} · ${t('common.optional')}`} value={city} onChangeText={setCity} autoComplete="postal-address-locality" maxLength={80} />
        <TextField
          label={`${t('setup.budget')} (${currency}) · ${t('common.optional')}`}
          value={budget}
          onChangeText={(v) => (setBudget(v), setBudgetError(false))}
          keyboardType="decimal-pad"
          hint={t('setup.budgetHint')}
          error={budgetError ? t('validation.amount') : undefined}
        />
        {error && (
          <Text variant="footnote" color="danger" accessibilityRole="alert">
            {t(error)}
          </Text>
        )}
      </View>

      <SelectSheet
        visible={sheet === 'country'}
        title={t('setup.country')}
        value={country}
        options={COUNTRIES.map((x) => ({ value: x.code, label: x[lang] }))}
        onSelect={(code) => {
          setCountry(code);
          setCurrency(COUNTRIES.find((x) => x.code === code)?.currency ?? currency);
        }}
        onClose={() => setSheet(null)}
      />
      <SelectSheet<Currency>
        visible={sheet === 'currency'}
        title={t('setup.currency')}
        value={currency}
        options={CURRENCIES.map((x) => ({ value: x, label: x }))}
        onSelect={setCurrency}
        onClose={() => setSheet(null)}
      />
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  title: { marginTop: space.xl, marginBottom: space.sm },
  fields: { gap: space.lg, marginTop: space.xl },
  group: { borderRadius: 20, paddingVertical: space.xs },
  control: { gap: space.sm },
  controlLabel: { marginLeft: 2 },
});
