// Searches the web (Gemini + Google Search grounding) for cheaper places near the user to buy a
// product they buy repeatedly. Only products from the caller's recurring_items can be searched,
// and results are cached for 7 days per product to bound search cost.
import { z } from 'npm:zod@4';
import { authed, gemini, HttpError, json, serve, toMinor } from '../_shared/common.ts';
import { perUnit, UNITS } from '../_shared/units.ts';

const WEEK = 7 * 86_400_000;
const Body = z.object({
  item_key: z.string().min(1).max(300),
  lat: z.number().min(-90).max(90).optional(),
  lng: z.number().min(-180).max(180).optional(),
});

const Size = { amount: z.number().positive().max(1e6), unit: z.enum(UNITS) };
const Offers = z.object({
  reference: z.object(Size),
  offers: z
    .array(
      z.object({
        store: z.string().trim().min(1).max(120),
        location: z.string().trim().max(200),
        price: z.string().max(20),
        currency: z.string().regex(/^[A-Z]{3}$/),
        ...Size,
        same_product: z.boolean(),
        url: z.string().max(500),
      }),
    )
    .max(10),
});

const size = (what: string) => ({
  amount: { type: 'number', description: `size of ${what}, e.g. 500 for 500 ml` },
  unit: { type: 'string', enum: UNITS, description: 'g, kg, ml, l, or pc for items sold by count' },
});
const SCHEMA = {
  type: 'object',
  properties: {
    reference: {
      type: 'object',
      description: "the package the shopper bought, read from the product name; 1 kg if it is sold by weight, 1 pc if no size is given",
      properties: size('that package'),
      required: ['amount', 'unit'],
    },
    offers: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          store: { type: 'string' },
          location: { type: 'string', description: 'store address or area, or "online"' },
          price: { type: 'string', description: 'price of the package as found, decimal string' },
          currency: { type: 'string', description: 'ISO 4217' },
          ...size('the package at this price'),
          same_product: { type: 'boolean', description: 'true only for the same brand and size; false for an equivalent product' },
          url: { type: 'string', description: 'https address of the page that shows this price' },
        },
        required: ['store', 'location', 'price', 'currency', 'amount', 'unit', 'same_product', 'url'],
      },
    },
  },
  required: ['reference', 'offers'],
};

serve('find-offers', async (req) => {
  const { db, userId } = await authed(req);
  const body = Body.safeParse(await req.json().catch(() => null));
  if (!body.success) throw new HttpError(400, 'bad_request');
  const { item_key: key, lat, lng } = body.data;

  const { data: cached } = await db.from('price_offers').select('offers, sources, reference, checked_at').eq('item_key', key).maybeSingle();
  // Rows cached before per-unit comparison have no reference and are searched again.
  if (cached?.reference && Date.now() - Date.parse(cached.checked_at) < WEEK) return json(cached);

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
          'Work out the package size the shopper bought, then return up to 5 offers that are cheaper per kg, litre or piece, cheapest per unit first, closest stores preferred.',
          'Give each offer its own package size and the https link of the page showing that price.',
          'Only include prices you actually found in a search result. Return an empty list if you found none.',
          `Write store and location in ${settings?.language === 'bg' ? 'Bulgarian' : 'English'}.`,
        ].join('\n'),
      },
    ],
    SCHEMA,
    { search: true },
  );
  const parsed = Offers.safeParse(data);
  if (!parsed.success) throw new Error('find-offers: unexpected model output');
  const ref = parsed.data.reference;
  const refUnit = perUnit(item.last_unit_price_minor, ref.amount, ref.unit);
  const reference = refUnit && { amount: ref.amount, unit: ref.unit, base: refUnit.base, unit_price_minor: refUnit.minor };
  const offers = parsed.data.offers
    .flatMap((o) => {
      const price = toMinor(o.price, o.currency);
      const unit = price === null ? null : perUnit(price, o.amount, o.unit);
      // shortcut: only same-currency offers are compared; convert (e.g. BGN<->EUR) if mixed currencies show up.
      // Every offer must link to where its price was found, and must be cheaper for the same quantity.
      if (!price || !unit || !reference || o.currency !== item.currency || !/^https:\/\//.test(o.url)) return [];
      if (unit.base !== reference.base || unit.minor >= reference.unit_price_minor) return [];
      const { store, location, currency, amount, same_product, url } = o;
      return [{ store, location, currency, same_product, url, price_minor: price, amount, unit: o.unit, base: unit.base, unit_price_minor: unit.minor }];
    })
    .sort((a, b) => a.unit_price_minor - b.unit_price_minor);
  const sources = (grounding.groundingChunks ?? [])
    .flatMap((c) => (c.web?.uri?.startsWith('https://') ? [{ uri: c.web.uri, title: c.web.title ?? '' }] : []))
    .slice(0, 5);

  const row = { owner_id: userId, item_key: key, offers, sources, reference, checked_at: new Date().toISOString() };
  const { error } = await db.from('price_offers').upsert(row, { onConflict: 'owner_id,item_key' });
  if (error) throw error;
  return json({ offers, sources, reference, checked_at: row.checked_at });
});
