import { router } from 'expo-router';
import { useState } from 'react';
import { Alert, View } from 'react-native';
import { PrimaryButton } from '@/components/ui/PrimaryButton';
import { ScreenContainer } from '@/components/ui/ScreenContainer';
import { Text } from '@/components/ui/Text';
import { TextField } from '@/components/ui/TextField';
import { formStyles as styles } from '@/features/auth/formStyles';
import { resetSchema } from '@/features/auth/schemas';
import { useForm } from '@/features/auth/useForm';
import { errorKey } from '@/lib/errors';
import { useT, type TKey } from '@/lib/i18n';
import { supabase } from '@/lib/supabase';

export default function ResetPassword() {
  const { t } = useT();
  const form = useForm(resetSchema, { password: '', confirm: '' });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<TKey | null>(null);

  const submit = async () => {
    const data = form.submit();
    if (!data || busy) return;
    setBusy(true);
    setError(null);
    const { error: e } = await supabase.auth.updateUser({ password: data.password });
    setBusy(false);
    if (e) return setError(errorKey(e));
    Alert.alert(t('auth.reset.done'));
    router.replace('/');
  };

  return (
    <ScreenContainer contentStyle={{ paddingTop: 48 }} footer={<PrimaryButton title={t('auth.reset.submit')} onPress={submit} loading={busy} />}>
      <Text variant="title" accessibilityRole="header">
        {t('auth.reset.title')}
      </Text>
      <View style={styles.fields}>
        <TextField
          label={t('auth.newPassword')}
          value={form.values.password}
          onChangeText={form.set('password')}
          error={form.errors.password && t(form.errors.password)}
          password
          autoComplete="new-password"
          textContentType="newPassword"
        />
        <TextField
          label={t('auth.confirmPassword')}
          value={form.values.confirm}
          onChangeText={form.set('confirm')}
          error={form.errors.confirm && t(form.errors.confirm)}
          password
          autoComplete="new-password"
          textContentType="newPassword"
          returnKeyType="go"
          onSubmitEditing={submit}
        />
        {error && (
          <Text variant="footnote" color="danger" accessibilityRole="alert">
            {t(error)}
          </Text>
        )}
      </View>
    </ScreenContainer>
  );
}
