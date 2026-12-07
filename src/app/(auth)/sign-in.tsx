import { Link, router } from 'expo-router';
import { useRef, useState } from 'react';
import { View } from 'react-native';
import { PrimaryButton } from '@/components/ui/PrimaryButton';
import { ScreenContainer } from '@/components/ui/ScreenContainer';
import { Text } from '@/components/ui/Text';
import { TextField, type TextFieldRef } from '@/components/ui/TextField';
import { brand } from '@/config/brand';
import { signInSchema } from '@/features/auth/schemas';
import { useForm } from '@/features/auth/useForm';
import { errorKey } from '@/lib/errors';
import { useT, type TKey } from '@/lib/i18n';
import { supabase } from '@/lib/supabase';
import { formStyles as styles } from '@/features/auth/formStyles';

export default function SignIn() {
  const { t } = useT();
  const form = useForm(signInSchema, { email: '', password: '' });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<TKey | null>(null);
  const passwordRef = useRef<TextFieldRef>(null);

  const submit = async () => {
    const data = form.submit();
    if (!data || busy) return;
    setBusy(true);
    setError(null);
    const { error: e } = await supabase.auth.signInWithPassword(data);
    setBusy(false);
    if (e?.code === 'email_not_confirmed') return router.push({ pathname: '/verify-email', params: { email: data.email } });
    if (e) setError(errorKey(e));
    // On success the root guard swaps to setup or tabs.
  };

  return (
    <ScreenContainer
      contentStyle={styles.content}
      footer={<PrimaryButton title={t('auth.signIn')} onPress={submit} loading={busy} />}
    >
      <Text variant="title" accessibilityRole="header">
        {t('auth.signIn.title')}
      </Text>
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
          returnKeyType="next"
          onSubmitEditing={() => passwordRef.current?.focus()}
        />
        <TextField
          ref={passwordRef}
          label={t('auth.password')}
          value={form.values.password}
          onChangeText={form.set('password')}
          error={form.errors.password && t(form.errors.password)}
          password
          autoComplete="current-password"
          textContentType="password"
          returnKeyType="go"
          onSubmitEditing={submit}
        />
        {error && (
          <Text variant="footnote" color="danger" accessibilityLiveRegion="assertive" accessibilityRole="alert">
            {t(error)}
          </Text>
        )}
        <Link href="/forgot-password" style={styles.link}>
          <Text variant="callout" color="accent">
            {t('auth.forgot')}
          </Text>
        </Link>
      </View>
      <View style={styles.switch}>
        <Text variant="footnote" color="textSecondary">
          {t('auth.noAccount', { app: brand.name })}{' '}
        </Text>
        <Link href="/sign-up" replace>
          <Text variant="footnote" color="accent">
            {t('auth.signUp')}
          </Text>
        </Link>
      </View>
    </ScreenContainer>
  );
}
