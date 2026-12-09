import { useQuery } from '@tanstack/react-query';
import type { Rates } from '@/lib/money';

/**
 * Daily ECB reference rates (EUR base) from the free Frankfurter API; the request carries no user data.
 * shortcut: today's rate converts every receipt, not the rate on its purchase date; switch to dated rates if exact history matters.
 */
export function useRates() {
  return useQuery({
    queryKey: ['rates'],
    staleTime: 12 * 3_600_000,
    gcTime: 24 * 3_600_000,
    queryFn: async () => {
      const res = await fetch('https://api.frankfurter.dev/v1/latest?base=EUR');
      if (!res.ok) throw new Error(`rates ${res.status}`);
      return ((await res.json()) as { rates: Rates }).rates;
    },
  });
}
