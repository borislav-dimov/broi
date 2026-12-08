const ascii = (b: Uint8Array, from: number, to: number) => String.fromCharCode(...b.slice(from, to));

/** Real file type from its first bytes (types Gemini accepts), or null. */
export function sniffMime(b: Uint8Array): string | null {
  if (b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return 'image/jpeg';
  if (ascii(b, 0, 4) === '\x89PNG') return 'image/png';
  if (ascii(b, 0, 4) === 'RIFF' && ascii(b, 8, 12) === 'WEBP') return 'image/webp';
  if (ascii(b, 0, 4) === '%PDF') return 'application/pdf';
  if (ascii(b, 4, 8) === 'ftyp') return ['heic', 'heix', 'hevc', 'heim', 'heis'].includes(ascii(b, 8, 12)) ? 'image/heic' : 'image/heif';
  return null;
}
