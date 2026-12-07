// Row shapes used by the client (subset of supabase/migrations schema).
export type ThemePref = 'system' | 'light' | 'dark';

export type Profile = {
  user_id: string;
  display_name: string | null;
  country: string | null;
  city: string | null;
};

export type UserSettings = {
  user_id: string;
  language: 'en' | 'bg';
  currency: string;
  theme: ThemePref;
  monthly_budget_minor: number | null;
  setup_completed: boolean;
};

export type ReceiptStatus = 'pending' | 'processed' | 'failed';

export type ReceiptRow = {
  id: string;
  purchased_at: string;
  currency: string;
  total_minor: number;
  status: ReceiptStatus;
  merchant: { name: string } | null;
};
