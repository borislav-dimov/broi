import type { Currency } from '@/lib/money';

// Bulgaria first (launch market); others remain selectable.
export const COUNTRIES: { code: string; en: string; bg: string; currency: Currency }[] = [
  { code: 'BG', en: 'Bulgaria', bg: 'България', currency: 'EUR' },
  { code: 'AT', en: 'Austria', bg: 'Австрия', currency: 'EUR' },
  { code: 'BE', en: 'Belgium', bg: 'Белгия', currency: 'EUR' },
  { code: 'CA', en: 'Canada', bg: 'Канада', currency: 'CAD' },
  { code: 'HR', en: 'Croatia', bg: 'Хърватия', currency: 'EUR' },
  { code: 'CZ', en: 'Czechia', bg: 'Чехия', currency: 'CZK' },
  { code: 'FR', en: 'France', bg: 'Франция', currency: 'EUR' },
  { code: 'DE', en: 'Germany', bg: 'Германия', currency: 'EUR' },
  { code: 'GR', en: 'Greece', bg: 'Гърция', currency: 'EUR' },
  { code: 'IE', en: 'Ireland', bg: 'Ирландия', currency: 'EUR' },
  { code: 'IT', en: 'Italy', bg: 'Италия', currency: 'EUR' },
  { code: 'NL', en: 'Netherlands', bg: 'Нидерландия', currency: 'EUR' },
  { code: 'PL', en: 'Poland', bg: 'Полша', currency: 'PLN' },
  { code: 'RO', en: 'Romania', bg: 'Румъния', currency: 'RON' },
  { code: 'RS', en: 'Serbia', bg: 'Сърбия', currency: 'RSD' },
  { code: 'ES', en: 'Spain', bg: 'Испания', currency: 'EUR' },
  { code: 'TR', en: 'Türkiye', bg: 'Турция', currency: 'TRY' },
  { code: 'GB', en: 'United Kingdom', bg: 'Обединено кралство', currency: 'GBP' },
  { code: 'US', en: 'United States', bg: 'САЩ', currency: 'USD' },
];
