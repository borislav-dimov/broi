import assert from 'node:assert/strict';
import { test } from 'node:test';
import { toMinor } from './money.ts';

test('toMinor parses printed amounts into minor units', () => {
  assert.equal(toMinor('12.34', 'EUR'), 1234);
  assert.equal(toMinor('12,3', 'BGN'), 1230);
  assert.equal(toMinor('1.999', 'EUR'), 200);
  assert.equal(toMinor('-1,20', 'EUR'), -120);
  assert.equal(toMinor('7', 'EUR'), 700);
  assert.equal(toMinor('500', 'JPY'), 500);
  assert.equal(toMinor('1 234,50', 'EUR'), 123450);
  assert.equal(toMinor('abc', 'EUR'), null);
  assert.equal(toMinor('1.2.3', 'EUR'), null);
});
