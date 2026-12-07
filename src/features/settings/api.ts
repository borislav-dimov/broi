import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useEffect } from 'react';
import { useAuth } from '@/features/auth/AuthProvider';
import { supabase } from '@/lib/supabase';
import { usePrefs } from '@/stores/prefs';
import type { Profile, UserSettings } from '@/types/db';

export type Account = { profile: Profile | null; settings: UserSettings | null };

export function useAccount() {
  const { session } = useAuth();
  const userId = session?.user.id;
  const query = useQuery({
    queryKey: ['account', userId],
    enabled: !!userId,
    queryFn: async (): Promise<Account> => {
      const [p, s] = await Promise.all([
        supabase.from('profiles').select('user_id, display_name, country, city').eq('user_id', userId!).maybeSingle(),
        supabase
          .from('user_settings')
          .select('user_id, language, currency, theme, monthly_budget_minor, setup_completed')
          .eq('user_id', userId!)
          .maybeSingle(),
      ]);
      if (p.error) throw p.error;
      if (s.error) throw s.error;
      return { profile: p.data as Profile | null, settings: s.data as UserSettings | null };
    },
  });

  // Server settings win once loaded, so language/theme follow the account across devices.
  const settings = query.data?.settings;
  useEffect(() => {
    if (settings?.setup_completed) usePrefs.getState().set({ language: settings.language, theme: settings.theme });
  }, [settings?.setup_completed, settings?.language, settings?.theme]);

  return query;
}

export function useUpdateAccount() {
  const qc = useQueryClient();
  const { session } = useAuth();
  return useMutation({
    mutationFn: async (input: { profile?: Partial<Omit<Profile, 'user_id'>>; settings?: Partial<Omit<UserSettings, 'user_id'>> }) => {
      const user_id = session!.user.id;
      if (input.profile) {
        const { error } = await supabase.from('profiles').upsert({ user_id, ...input.profile });
        if (error) throw error;
      }
      if (input.settings) {
        const { error } = await supabase.from('user_settings').upsert({ user_id, ...input.settings });
        if (error) throw error;
      }
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['account'] }),
  });
}
