import test from 'node:test';
import assert from 'node:assert/strict';
import { formatJson, isJsonDocument } from './json.js';

test('only JSON objects and arrays count as documents', () => {
  for (const text of ['{"a":1}', ' [1, 2]\n', '{}']) assert.equal(isJsonDocument(text), true, text);
  for (const text of ['', '1', '"a"', 'null', '{a:1}', '[1', 'text']) assert.equal(isJsonDocument(text), false, text);
});

test('formatting keeps long numbers and limits the indentation of deep nesting', () => {
  assert.equal(formatJson('{"id":12345678901234567890,"list":[1.0,{}]}'), '{\n  "id": 12345678901234567890,\n  "list": [\n    1.0,\n    {}\n  ]\n}');
  const deep = '['.repeat(20_000) + ']'.repeat(20_000);
  const result = formatJson(deep);
  assert.ok(result.length < 5_000_000);
  assert.equal(result.replace(/\s/g, ''), deep);
});
