// Package sizes and per-unit prices, so 0.5 l for 1.20 is compared with 1 l for 2.00 on equal terms.
export const UNITS = ['g', 'kg', 'ml', 'l', 'pc'] as const;
export type Unit = (typeof UNITS)[number];
export type Base = 'kg' | 'l' | 'pc';

const TO_BASE: Record<Unit, [Base, number]> = { g: ['kg', 0.001], kg: ['kg', 1], ml: ['l', 0.001], l: ['l', 1], pc: ['pc', 1] };

/** Price of one kg / l / piece in minor units, or null for a missing or impossible size. */
export function perUnit(priceMinor: number, amount: number, unit: Unit): { base: Base; minor: number } | null {
  const [base, factor] = TO_BASE[unit];
  const size = amount * factor;
  if (!(size > 0) || !Number.isFinite(size)) return null;
  return { base, minor: Math.round(priceMinor / size) };
}
