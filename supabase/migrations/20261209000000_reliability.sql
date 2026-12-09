-- When the current scan of a receipt started. The scanner claims a receipt by setting this,
-- so a retried or double-tapped scan can't run twice at once and insert the items twice.
alter table public.receipts add column scan_started_at timestamptz;

-- Size and per-unit price of the product the shopper bought, so offers are compared per kg / l / piece.
alter table public.price_offers add column reference jsonb;
