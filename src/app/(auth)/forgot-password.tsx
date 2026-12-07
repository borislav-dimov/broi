import * as Linking from 'expo-linking';
import { useState } from 'react';
import { View } from 'react-native';
import { PrimaryButton } from '@/components/ui/PrimaryButton';
import { ScreenContainer } from '@/components/ui/ScreenContainer';
import { Text } from '@/components/ui/Text';
import { TextField } from '@/components/ui/TextField';
import { formStyles as styles } from '@/features/auth/formStyles';
import { forgotSchema } from '@/features/auth/schemas';
import { useForm } from '@/features/auth/useForm';
import { errorKey } from '@/lib/errors';
import { useT, type TKey } from '@/lib/i18n';
import { supabase } from '@/lib/supabase';

export default function ForgotPassword() {
  const { t } = useT();
  const form = useForm(forgotSchema, { email: '' });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<TKey | null>(null);
  const [sentTo, setSentTo] = useState<string | null>(null);

  const submit = async () => {
    const data = form.submit();
    if (!data || busy) return;
    setBusy(true);
    setError(null);
    const { error: e } = await supabase.auth.resetPasswordForEmail(data.email, {
      redirectTo: Linking.createURL('auth-callback', { queryParams: { next: 'reset' } }),
    });
    setBusy(false);
    if (e) setError(errorKey(e));
    else setSentTo(data.email);
  };

  return (
    <ScreenContainer
      contentStyle={styles.content}
      footer={!sentTo && <PrimaryButton title={t('auth.forgot.submit')} onPress={submit} loading={busy} />}
    >
      <Text variant="title" accessibilityRole="header">
        {t('auth.forgot.title')}
      </Text>
      <Text color="textSecondary" style={styles.body}>
        {sentTo ? t('auth.forgot.sent', { email: sentTo }) : t('auth.forgot.body')}
      </Text>
      {!sentTo && (
        <View style={styles.fields}>
          <TextField
            label={t('auth.email')}
            value={form.values.email}
            onChangeText={form.set('email')}
            error={form.errors.email && t(form.errors.email)}
            keyboardType="email-address"
            autoCapitalize="none"
            autoComplete="email"
            textContentType="emailAddress"
            returnKeyType="send"
            onSubmitEditing={submit}
          />
          {error && (
            <Text variant="footnote" color="danger" accessibilityRole="alert">
              {t(error)}
            </Text>
          )}
        </View>
      )}
    </ScreenContainer>
  );
}
