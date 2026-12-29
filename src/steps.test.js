import test from 'node:test';
import assert from 'node:assert/strict';
import { gzipSync } from 'node:zlib';
import { encoders } from './encoders.js';
import { findSteps } from './steps.js';

const formatsOf = async (input) => (await findSteps(input)).map(({ format }) => format);

test('text encoded more than once is followed to the end', async () => {
  const url = encoders.url('한글 text');
  const base64 = encoders.base64(url);
  assert.deepEqual(await findSteps(encoders.hex(base64)), [
    { format: 'hex', input: encoders.hex(base64) }, { format: 'base64', input: base64 }, { format: 'url', input: url },
  ]);
});

test('steps stop at plain text, quoted text, and binary data', async () => {
  assert.deepEqual(await formatsOf('Hello, world!'), []);
  assert.deepEqual(await formatsOf(encoders.url('"안녕"')), ['url']);
  assert.deepEqual(await formatsOf(encoders.url('iVBORw0KGgoAAAANSUhEUg==')), ['url', 'base64']);
});

test('the number of steps is limited', async () => {
  let text = '한글';
  for (let index = 0; index < 12; index += 1) text = encoders.base64(text);
  assert.equal((await findSteps(text)).length, 10);
});

test('compressed text is one of the steps', async () => {
  const pack = (text) => gzipSync(text).toString('base64');
  assert.deepEqual((await findSteps(encoders.url(pack('%ED%95%9C')))).map(({ format, unpack }) => [format, unpack]), [
    ['url', undefined], ['base64', true], ['url', undefined],
  ]);
  // Text that would become very long is left for the user to decompress.
  const [step] = await findSteps(pack('x'.repeat(2_000_000)));
  assert.equal(step.unpack, undefined);
});
