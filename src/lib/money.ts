// All amounts are integer minor units (cents/stotinki). No floats in arithmetic.

export const CURRENCIES = ['EUR', 'BGN', 'USD', 'GBP', 'RON', 'PLN', 'CZK', 'TRY', 'RSD', 'CAD'] as const;
export type Currency = (typeof CURRENCIES)[number];

// Fixed conversion rate set by the EU Council: 1 EUR = 1.95583 BGN.
const BGN_PER_EUR_E5 = 195583n;
const E5 = 100000n;

function divRoundHalfUp(n: bigint, d: bigint): bigint {
  const sign = n < 0n ? -1n : 1n;
  const a = n * sign;
  return sign * ((a * 2n + d) / (2n * d));
}

export function bgnToEur(minorBgn: number): number {
  return Number(divRoundHalfUp(BigInt(minorBgn) * E5, BGN_PER_EUR_E5));
}

export function eurToBgn(minorEur: number): number {
  return Number(divRoundHalfUp(BigInt(minorEur) * BGN_PER_EUR_E5, E5));
}

/** Converts only where an exact legal fixed rate exists (EUR<->BGN); otherwise null. */
export function convertFixed(minor: number, from: string, to: string): number | null {
  if (from === to) return minor;
  if (from === 'BGN' && to === 'EUR') return bgnToEur(minor);
  if (from === 'EUR' && to === 'BGN') return eurToBgn(minor);
  return null;
}

/** Parses user input like "1 234,50" or "12.5" into minor units. Null if invalid. */
export function parseAmount(input: string): number | null {
  const s = input.replace(/[\s ]/g, '').replace(',', '.');
  const m = /^(\d{1,9})(?:\.(\d{0,2}))?$/.exec(s);
  if (!m) return null;
  return Number(m[1]) * 100 + Number((m[2] ?? '').padEnd(2, '0'));
}

export function minorToInput(minor: number): string {
  return `${Math.trunc(minor / 100)}.${String(minor % 100).padStart(2, '0')}`;
}

export function sumInCurrency(
  rows: { total_minor: number; currency: string }[],
  target: string,
): { total: number; excluded: number } {
  let total = 0;
  let excluded = 0;
  for (const r of rows) {
    const v = convertFixed(r.total_minor, r.currency, target);
    if (v === null) excluded++;
    else total += v;
  }
  return { total, excluded };
}

export function intlLocale(language: string): string {
  return language === 'bg' ? 'bg-BG' : 'en-GB';
}

export function formatMoney(minor: number, currency: string, language: string): string {
  // Division happens only for display; stored values stay integer.
  return new Intl.NumberFormat(intlLocale(language), {
    style: 'currency',
    currency,
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(minor / 100);
}
