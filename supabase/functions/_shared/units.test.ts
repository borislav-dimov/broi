import assert from 'node:assert/strict';
import { test } from 'node:test';
import { perUnit } from './units.ts';

test('perUnit compares packages of different sizes per kg / l / piece', () => {
  // Half a litre for 1.20 is 2.40 per litre: dearer than 1 l for 2.00.
  assert.deepEqual(perUnit(120, 500, 'ml'), { base: 'l', minor: 240 });
  assert.deepEqual(perUnit(200, 1, 'l'), { base: 'l', minor: 200 });
  assert.deepEqual(perUnit(350, 250, 'g'), { base: 'kg', minor: 1400 });
  assert.deepEqual(perUnit(600, 10, 'pc'), { base: 'pc', minor: 60 });
  assert.equal(perUnit(100, 0, 'kg'), null);
});
