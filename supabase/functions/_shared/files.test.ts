import assert from 'node:assert/strict';
import { test } from 'node:test';
import { sniffMime } from './files.ts';

const bytes = (s: string, head: number[] = []) => new Uint8Array([...head, ...[...s].map((c) => c.charCodeAt(0))]);

test('sniffMime detects the real image type', () => {
  assert.equal(sniffMime(new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 0, 0])), 'image/jpeg');
  assert.equal(sniffMime(bytes('PNG\r\n', [0x89])), 'image/png');
  assert.equal(sniffMime(bytes('RIFF\0\0\0\0WEBPVP8 ')), 'image/webp');
  assert.equal(sniffMime(bytes('\0\0\0\x18ftypheic')), 'image/heic');
  assert.equal(sniffMime(bytes('\0\0\0\x18ftypmif1')), 'image/heif');
  assert.equal(sniffMime(bytes('%PDF-1.7')), 'application/pdf');
  assert.equal(sniffMime(bytes('<html>')), null);
  assert.equal(sniffMime(new Uint8Array()), null);
});
