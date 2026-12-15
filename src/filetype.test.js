import test from 'node:test';
import assert from 'node:assert/strict';
import { detectFileType } from './filetype.js';

test('file types are recognized by their first bytes', () => {
  const type = (...bytes) => detectFileType(Uint8Array.from(bytes))?.extension;
  assert.equal(type(0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0), 'png');
  assert.equal(type(0xff, 0xd8, 0xff, 0xe0), 'jpg');
  assert.equal(type(0x52, 0x49, 0x46, 0x46, 1, 2, 3, 4, 0x57, 0x45, 0x42, 0x50), 'webp');
  assert.equal(type(0x1f, 0x8b, 8), 'gz');
  assert.equal(type(0x89, 0x50), undefined);
  assert.equal(type(), undefined);
});
