import { test } from 'node:test';
import assert from 'node:assert/strict';
import { bgnToEur, eurToBgn, parseAmount, sumInCurrency, convertFixed, convert, minorToInput } from './money.ts';

test('BGN <-> EUR uses the fixed 1.95583 rate with half-up rounding', () => {
  assert.equal(bgnToEur(195583), 100000); // 1955.83 BGN = 1000.00 EUR
  assert.equal(bgnToEur(100), 51); // 1.00 BGN = 0.5113 EUR -> 0.51
  assert.equal(eurToBgn(100), 196); // 1.00 EUR = 1.95583 BGN -> 1.96
  assert.equal(bgnToEur(-100), -51);
  assert.equal(convertFixed(500, 'USD', 'EUR'), null);
  assert.equal(convertFixed(500, 'USD', 'USD'), 500);
});

test('parseAmount handles separators and rejects bad input', () => {
  assert.equal(parseAmount('12,50'), 1250);
  assert.equal(parseAmount('1 234.5'), 123450);
  assert.equal(parseAmount('7'), 700);
  assert.equal(parseAmount('0.1'), 10);
  assert.equal(parseAmount('1.234'), null);
  assert.equal(parseAmount('-5'), null);
  assert.equal(parseAmount('abc'), null);
  assert.equal(minorToInput(123405), '1234.05');
});

test('sumInCurrency converts BGN and excludes unconvertible currencies', () => {
  const r = sumInCurrency(
    [
      { total_minor: 1000, currency: 'EUR' },
      { total_minor: 195583, currency: 'BGN' },
      { total_minor: 999, currency: 'USD' },
    ],
    'EUR',
  );
  assert.deepEqual(r, { total: 101000, excluded: 1 });
});

test('convert uses market rates via EUR and keeps the exact BGN rate', () => {
  const rates = { USD: 1.088, JPY: 175.38, GBP: 0.8339 };
  assert.equal(convert(1088, 'USD', 'EUR', rates), 1000);
  assert.equal(convert(1000, 'EUR', 'USD', rates), 1088);
  assert.equal(convert(1754, 'JPY', 'EUR', rates), 1000); // JPY has no minor unit
  assert.equal(convert(1000, 'USD', 'BGN', rates), 1798);
  assert.equal(convert(195583, 'BGN', 'EUR', rates), 100000);
  assert.equal(convert(500, 'RSD', 'EUR', rates), null);
  assert.deepEqual(sumInCurrency([{ total_minor: 1088, currency: 'USD' }, { total_minor: 500, currency: 'EUR' }], 'EUR', rates), { total: 1500, excluded: 0 });
});
