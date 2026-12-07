import * as Linking from 'expo-linking';
import { router, useLocalSearchParams } from 'expo-router';
import { MailCheck } from 'lucide-react-native';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { PrimaryButton } from '@/components/ui/PrimaryButton';
import { ScreenContainer } from '@/components/ui/ScreenContainer';
import { Text } from '@/components/ui/Text';
import { formStyles } from '@/features/auth/formStyles';
import { errorKey } from '@/lib/errors';
import { useT, type TKey } from '@/lib/i18n';
import { supabase } from '@/lib/supabase';
import { radius, space, useColors } from '@/theme';

export default function VerifyEmail() {
  const { t } = useT();
  const c = useColors();
  const { email = '' } = useLocalSearchParams<{ email?: string }>();
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<TKey | null>(null);

  const resend = async () => {
    if (busy || !email) return;
    setBusy(true);
    const { error } = await supabase.auth.resend({
      type: 'signup',
      email,
      options: { emailRedirectTo: Linking.createURL('auth-callback') },
    });
    setBusy(false);
    setMessage(error ? errorKey(error) : 'auth.verify.resent');
  };

  return (
    <ScreenContainer
      contentStyle={formStyles.content}
      footer={
        <>
          <PrimaryButton title={t('auth.verify.resend')} variant="secondary" onPress={resend} loading={busy} />
          <PrimaryButton title={t('auth.verify.backToLogin')} variant="plain" onPress={() => router.replace('/sign-in')} />
        </>
      }
    >
      <View style={[styles.icon, { backgroundColor: c.accentSoft }]}>
        <MailCheck size={26} color={c.accent} strokeWidth={1.8} />
      </View>
      <Text variant="title" accessibilityRole="header">
        {t('auth.verify.title')}
      </Text>
      <Text color="textSecondary" style={formStyles.body}>
        {t('auth.verify.body', { email })}
      </Text>
      {message && (
        <Text variant="footnote" color={message === 'auth.verify.resent' ? 'savings' : 'danger'} accessibilityLiveRegion="polite" style={styles.msg}>
          {t(message)}
        </Text>
      )}
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  icon: { width: 56, height: 56, borderRadius: radius.pill, alignItems: 'center', justifyContent: 'center', marginBottom: space.xl },
  msg: { marginTop: space.lg },
});
