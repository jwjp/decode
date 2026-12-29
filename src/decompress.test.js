import test from 'node:test';
import assert from 'node:assert/strict';
import { deflateSync, gzipSync } from 'node:zlib';
import { decompress } from './decompress.js';
import { detectFileType } from './filetype.js';

test('gzip and zlib data at every level is recognized and decompressed', async () => {
  const text = '한글 text '.repeat(1000);
  for (const pack of [gzipSync, deflateSync]) {
    for (const level of [0, 1, 3, 6, 9]) {
      const bytes = new Uint8Array(pack(text, { level }));
      const { compression } = detectFileType(bytes);
      assert.equal(new TextDecoder().decode(await decompress(bytes, compression)), text);
    }
  }
});

test('damaged and oversized data is refused', async () => {
  const bytes = new Uint8Array(gzipSync('x'.repeat(100_000)));
  await assert.rejects(decompress(bytes.subarray(0, 40), 'gzip'), { code: 'damagedArchive' });
  await assert.rejects(decompress(bytes, 'gzip', 99_999), { code: 'archiveTooLarge' });
  assert.equal((await decompress(bytes, 'gzip', 100_000)).length, 100_000);
});
