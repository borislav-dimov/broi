-- Newer Supabase projects no longer auto-grant table privileges to API roles.
-- Grant the signed-in role explicit access; RLS policies still limit rows to their owner.
grant usage on schema public to authenticated;

grant select, insert, update on public.profiles, public.user_settings to authenticated;

grant select, insert, update, delete on
  public.categories,
  public.merchants,
  public.receipts,
  public.receipt_files,
  public.receipt_items
to authenticated;
