import { useQuery } from '@tanstack/react-query';
import { useAuth } from '@/features/auth/AuthProvider';
import { supabase } from '@/lib/supabase';
import type { ReceiptRow } from '@/types/db';

const columns = 'id, purchased_at, currency, total_minor, status, merchant:merchants(name)';

export function useReceipts(limit?: number) {
  const { session } = useAuth();
  return useQuery({
    queryKey: ['receipts', session?.user.id, limit ?? 'all'],
    enabled: !!session,
    queryFn: async () => {
      // shortcut: unpaginated list capped at 500, add cursor pagination when users have more.
      const { data, error } = await supabase
        .from('receipts')
        .select(columns)
        .order('purchased_at', { ascending: false })
        .limit(limit ?? 500);
      if (error) throw error;
      return data as unknown as ReceiptRow[];
    },
  });
}

export function useMonthReceiptTotals() {
  const { session } = useAuth();
  const now = new Date();
  const start = new Date(now.getFullYear(), now.getMonth(), 1);
  const end = new Date(now.getFullYear(), now.getMonth() + 1, 1);
  return useQuery({
    queryKey: ['receipts', session?.user.id, 'month', start.toISOString()],
    enabled: !!session,
    queryFn: async () => {
      const { data, error } = await supabase
        .from('receipts')
        .select('total_minor, currency')
        .gte('purchased_at', start.toISOString())
        .lt('purchased_at', end.toISOString())
        .neq('status', 'failed');
      if (error) throw error;
      return data as { total_minor: number; currency: string }[];
    },
  });
}
