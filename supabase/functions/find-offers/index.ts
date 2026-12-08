// Searches the web (Gemini + Google Search grounding) for cheaper places near the user to buy a
// product they buy repeatedly. Only products from the caller's recurring_items can be searched,
// and results are cached for 7 days per product to bound search cost.
import { z } from 'npm:zod@4';
import { authed, gemini, HttpError, json, serve, toMinor } from '../_shared/common.ts';

const WEEK = 7 * 86_400_000;
const Body = z.object({
  item_key: z.string().min(1).max(300),
  lat: z.number().min(-90).max(90).optional(),
  lng: z.number().min(-180).max(180).optional(),
});

const Offers = z.object({
  offers: z
    .array(
      z.object({
        store: z.string().trim().min(1).max(120),
        location: z.string().trim().max(200),
        price: z.string().max(20),
        currency: z.string().regex(/^[A-Z]{3}$/),
        same_product: z.boolean(),
        url: z.string().max(500).nullable(),
      }),
    )
    .max(10),
});

const SCHEMA = {
  type: 'object',
  properties: {
    offers: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          store: { type: 'string' },
          location: { type: 'string', description: 'store address or area, or "online"' },
          price: { type: 'string', description: 'price per unit as found, decimal string' },
          currency: { type: 'string', description: 'ISO 4217' },
          same_product: { type: 'boolean', description: 'true only for the same brand and size; false for an equivalent product' },
          url: { type: ['string', 'null'], description: 'page where the price was found' },
        },
        required: ['store', 'location', 'price', 'currency', 'same_product', 'url'],
      },
    },
  },
  required: ['offers'],
};

serve('find-offers', async (req) => {
  const { db, userId } = await authed(req);
  const body = Body.safeParse(await req.json().catch(() => null));
  if (!body.success) throw new HttpError(400, 'bad_request');
  const { item_key: key, lat, lng } = body.data;

  const { data: cached } = await db.from('price_offers').select('offers, sources, checked_at').eq('item_key', key).maybeSingle();
  if (cached && Date.now() - Date.parse(cached.checked_at) < WEEK) return json(cached);

  const { data: item } = await db.from('recurring_items').select('item_key, last_unit_price_minor, currency').eq('item_key', key).maybeSingle();
  if (!item) throw new HttpError(404, 'not_recurring');
  const [{ data: profile }, { data: settings }] = await Promise.all([
    db.from('profiles').select('city, country').maybeSingle(),
    db.from('user_settings').select('language').maybeSingle(),
  ]);

  const digits = new Intl.NumberFormat('en', { style: 'currency', currency: item.currency }).resolvedOptions().maximumFractionDigits ?? 2;
  const paid = (item.last_unit_price_minor / 10 ** digits).toFixed(digits);
  const place = [profile?.city, profile?.country].filter(Boolean).join(', ') || 'unknown';
  const near = lat !== undefined && lng !== undefined ? `${place} (around ${lat}, ${lng})` : place;

  const { data, grounding } = await gemini(
    [
      {
        text: [
          `A shopper near ${near} regularly buys "${item.item_key}" and last paid ${paid} ${item.currency} per unit.`,
          'Search current prices at supermarkets, discounters, pharmacies and online shops that deliver there.',
          `Return up to 5 offers cheaper than ${paid} ${item.currency}, cheapest first, closest stores preferred.`,
          'Only include prices you actually found in a search result. Return an empty list if you found none.',
          `Write store and location in ${settings?.language === 'bg' ? 'Bulgarian' : 'English'}.`,
        ].join('\n'),
      },
    ],
    SCHEMA,
    { search: true },
  );
  const parsed = Offers.safeParse(data);
  const offers = (parsed.success ? parsed.data.offers : [])
    .map((o) => ({ ...o, price_minor: toMinor(o.price, o.currency), url: o.url && /^https:\/\//.test(o.url) ? o.url : null }))
    // shortcut: only same-currency offers are compared; convert (e.g. BGN<->EUR) if mixed currencies show up.
    .filter((o) => o.currency === item.currency && o.price_minor !== null && o.price_minor > 0 && o.price_minor < item.last_unit_price_minor)
    .sort((a, b) => a.price_minor! - b.price_minor!)
    .map(({ store, location, price_minor, currency, same_product, url }) => ({ store, location, price_minor, currency, same_product, url }));
  const sources = (grounding.groundingChunks ?? [])
    .flatMap((c) => (c.web?.uri?.startsWith('https://') ? [{ uri: c.web.uri, title: c.web.title ?? '' }] : []))
    .slice(0, 5);

  const row = { owner_id: userId, item_key: key, offers, sources, checked_at: new Date().toISOString() };
  const { error } = await db.from('price_offers').upsert(row, { onConflict: 'owner_id,item_key' });
  if (error) throw error;
  return json({ offers, sources, checked_at: row.checked_at });
});
