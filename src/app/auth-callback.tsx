import { router, useLocalSearchParams } from 'expo-router';
import { LinkIcon } from 'lucide-react-native';
import { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, View } from 'react-native';
import { EmptyState } from '@/components/ui/EmptyState';
import { Text } from '@/components/ui/Text';
import { useT } from '@/lib/i18n';
import { supabase } from '@/lib/supabase';
import { space, useColors } from '@/theme';

// Landing route for email links (sign-up confirmation and password recovery, PKCE flow).
export default function AuthCallback() {
  const { code, next } = useLocalSearchParams<{ code?: string; next?: string }>();
  const { t } = useT();
  const c = useColors();
  const [failed, setFailed] = useState(!code);
  const ran = useRef(false);

  useEffect(() => {
    if (ran.current || !code) return;
    ran.current = true;
    supabase.auth.exchangeCodeForSession(code).then(({ error }) => {
      if (error) return setFailed(true);
      router.replace(next === 'reset' ? '/reset-password' : '/');
    });
  }, [code, next]);

  return (
    <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', gap: space.md, backgroundColor: c.background }}>
      {failed ? (
        <EmptyState
          icon={LinkIcon}
          title={t('auth.callback.failed')}
          body=""
          action={{ title: t('auth.verify.backToLogin'), onPress: () => router.replace('/') }}
        />
      ) : (
        <>
          <ActivityIndicator color={c.accent} />
          <Text color="textSecondary">{t('auth.callback.working')}</Text>
        </>
      )}
    </View>
  );
}
