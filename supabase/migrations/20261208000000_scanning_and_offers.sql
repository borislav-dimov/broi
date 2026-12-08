-- Receipt scanning and cheaper-offer search.

-- Recurring products are matched by the normalised name the scanner writes.
create index receipt_items_name_idx on public.receipt_items (owner_id, name_normalized) where name_normalized is not null;

-- Products bought on at least 3 different receipts in the last 90 days, with the latest price paid.
-- security_invoker: the caller's RLS applies, so each user only ever sees their own items.
create view public.recurring_items with (security_invoker = true) as
select
  i.owner_id,
  i.name_normalized                                                     as item_key,
  count(distinct i.receipt_id)::int                                     as purchases,
  (array_agg(i.unit_price_minor order by r.purchased_at desc))[1]       as last_unit_price_minor,
  (array_agg(r.currency order by r.purchased_at desc))[1]               as currency,
  max(r.purchased_at)                                                   as last_bought_at
from public.receipt_items i
join public.receipts r on r.owner_id = i.owner_id and r.id = i.receipt_id
where i.name_normalized is not null
  and r.status = 'processed'
  and r.purchased_at > now() - interval '90 days'
group by i.owner_id, i.name_normalized
having count(distinct i.receipt_id) >= 3;

-- Cached offer searches (one per product), refreshed by the find-offers function after 7 days.
create table public.price_offers (
  id         uuid primary key default gen_random_uuid(),
  owner_id   uuid not null default auth.uid() references auth.users (id) on delete cascade,
  item_key   text not null check (char_length(item_key) between 1 and 300),
  offers     jsonb not null default '[]'::jsonb,
  sources    jsonb not null default '[]'::jsonb,
  checked_at timestamptz not null default now(),
  unique (owner_id, item_key)
);

alter table public.price_offers enable row level security;
create policy "own rows" on public.price_offers for all to authenticated
  using (owner_id = (select auth.uid())) with check (owner_id = (select auth.uid()));

revoke all on public.price_offers, public.recurring_items from anon;
grant select, insert, update, delete on public.price_offers to authenticated;
grant select on public.recurring_items to authenticated;
