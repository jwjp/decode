import test from 'node:test';
import assert from 'node:assert/strict';
import { encoders } from './encoders.js';
import { findSteps } from './steps.js';

const formatsOf = (input) => findSteps(input).map(({ format }) => format);

test('text encoded more than once is followed to the end', () => {
  const url = encoders.url('한글 text');
  const base64 = encoders.base64(url);
  assert.deepEqual(findSteps(encoders.hex(base64)), [
    { format: 'hex', input: encoders.hex(base64) }, { format: 'base64', input: base64 }, { format: 'url', input: url },
  ]);
});

test('steps stop at plain text, quoted text, and binary data', () => {
  assert.deepEqual(formatsOf('Hello, world!'), []);
  assert.deepEqual(formatsOf(encoders.url('"안녕"')), ['url']);
  assert.deepEqual(formatsOf(encoders.url('iVBORw0KGgoAAAANSUhEUg==')), ['url', 'base64']);
});

test('the number of steps is limited', () => {
  let text = '한글';
  for (let index = 0; index < 12; index += 1) text = encoders.base64(text);
  assert.equal(findSteps(text).length, 10);
});
