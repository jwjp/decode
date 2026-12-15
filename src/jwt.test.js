import test from 'node:test';
import assert from 'node:assert/strict';
import { inspectJwt } from './jwt.js';

const encode = (value) => Buffer.from(JSON.stringify(value)).toString('base64url');
const token = (payload, header = { alg: 'HS256' }, signature = 'c2ln') => `${encode(header)}.${encode(payload)}.${signature}`;
const now = 1_700_000_000_000;

test('token times report whether the token is usable now', () => {
  const inspect = (payload) => inspectJwt(token(payload), now).map(({ claim, state, time }) => [claim, state, time]);
  assert.deepEqual(inspect({ exp: 1_700_000_000, iat: 1_699_999_000 }), [['iat', 'info', 1_699_999_000_000], ['exp', 'expired', now]]);
  assert.deepEqual(inspect({ exp: 1_700_000_000.5 }), [['exp', 'valid', now + 500]]);
  assert.deepEqual(inspect({ nbf: 1_700_000_001 }), [['nbf', 'notYetValid', now + 1000]]);
  assert.deepEqual(inspect({ nbf: 1_700_000_000 }), [['nbf', 'info', now]]);
  assert.deepEqual(inspect({ sub: '1' }), []);
});

test('token times in the wrong unit or type are not shown as dates', () => {
  assert.deepEqual(inspectJwt(token({ exp: now }), now), [{ type: 'time', claim: 'exp', state: 'milliseconds' }]);
  assert.deepEqual(inspectJwt(token({ exp: '1700000000' }), now), [{ type: 'time', claim: 'exp', state: 'invalid' }]);
});

test('unsigned tokens are reported', () => {
  assert.deepEqual(inspectJwt(token({}, { alg: 'None' }, ''), now), [{ type: 'unsigned' }]);
  assert.deepEqual(inspectJwt(token({}, { alg: 'HS256' }, ''), now), [{ type: 'emptySignature' }]);
  assert.deepEqual(inspectJwt(token({}), now), []);
});

test('two-part tokens use the first part as claims', () => {
  assert.deepEqual(inspectJwt(`${encode({ exp: 1 })}.c2ln`, now), [{ type: 'time', claim: 'exp', state: 'expired', time: 1000 }]);
});
