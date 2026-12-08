const FRACTION = (currency: string) => new Intl.NumberFormat('en', { style: 'currency', currency }).resolvedOptions().maximumFractionDigits ?? 2;

/** "12,34" / "12.34" / "-1.5" -> integer minor units for the currency, or null. */
export function toMinor(amount: string, currency: string): number | null {
  const s = amount.replace(/\s/g, '').replace(',', '.');
  if (!/^-?\d+(\.\d+)?$/.test(s)) return null;
  const digits = FRACTION(currency);
  const [whole, frac = ''] = s.replace('-', '').split('.');
  const minor = Number(whole) * 10 ** digits + Math.round(Number(`0.${frac || '0'}`) * 10 ** digits);
  return Number.isSafeInteger(minor) ? (s.startsWith('-') ? -minor : minor) : null;
}
