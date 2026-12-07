import { Redirect, router } from 'expo-router';
import { StyleSheet, View } from 'react-native';
import { PrimaryButton } from '@/components/ui/PrimaryButton';
import { ScreenContainer } from '@/components/ui/ScreenContainer';
import { Text } from '@/components/ui/Text';
import { brand } from '@/config/brand';
import { Illustration } from '@/features/onboarding/Illustration';
import { useT } from '@/lib/i18n';
import { usePrefs } from '@/stores/prefs';
import { space } from '@/theme';

export default function Welcome() {
  const { t, lang } = useT();
  const onboardingDone = usePrefs((s) => s.onboardingDone);
  if (!onboardingDone) return <Redirect href="/onboarding" />;

  return (
    <ScreenContainer
      scroll={false}
      footer={
        <>
          <PrimaryButton title={t('auth.signUp')} onPress={() => router.push('/sign-up')} />
          <PrimaryButton title={t('auth.signIn')} variant="plain" onPress={() => router.push('/sign-in')} />
        </>
      }
    >
      <View style={styles.art}>
        <Illustration index={3} />
      </View>
      <Text variant="title" accessibilityRole="header">
        {t('auth.welcome.title')}
      </Text>
      <Text color="textSecondary" style={styles.tagline}>
        {brand.tagline[lang]}
      </Text>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  art: { flex: 1, justifyContent: 'center' },
  tagline: { marginTop: space.sm, marginBottom: space.xl },
});
