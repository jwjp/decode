import test from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import { verifyJwt } from './jwt-verify.js';

const encode = (value) => Buffer.from(typeof value === 'string' ? value : JSON.stringify(value)).toString('base64url');

// Signs with Node's own crypto module, not with the Web Crypto code under test.
function sign(header, key) {
  const signed = `${encode(header)}.${encode({ sub: '1' })}`;
  const bits = header.alg.slice(2);
  const signature = {
    HS: () => crypto.createHmac(`sha${bits}`, key).update(signed).digest(),
    RS: () => crypto.sign(`sha${bits}`, signed, key),
    PS: () => crypto.sign(`sha${bits}`, signed, { key, padding: crypto.constants.RSA_PKCS1_PSS_PADDING, saltLength: bits / 8 }),
    ES: () => crypto.sign(`sha${bits}`, signed, { key, dsaEncoding: 'ieee-p1363' }),
    Ed: () => crypto.sign(null, signed, key),
  }[header.alg.slice(0, 2)]();
  return `${signed}.${signature.toString('base64url')}`;
}

const pem = (key) => key.export({ type: 'spki', format: 'pem' });
const rsa = crypto.generateKeyPairSync('rsa', { modulusLength: 2048 });
const tamper = (token) => token.replace(/\.[^.]+\./, `.${encode({ sub: '2' })}.`);

test('shared secrets', async () => {
  for (const alg of ['HS256', 'HS384', 'HS512']) {
    const token = sign({ alg }, '비밀 secret');
    assert.equal(await verifyJwt(token, '비밀 secret'), true, alg);
    assert.equal(await verifyJwt(`Bearer ${token.slice(0, 20)}\n${token.slice(20)}`, '비밀 secret'), true, alg);
    assert.equal(await verifyJwt(token, 'other'), false, alg);
    assert.equal(await verifyJwt(tamper(token), '비밀 secret'), false, alg);
  }
  const secret = Buffer.from([0, 255, 1, 2]);
  const token = sign({ alg: 'HS256' }, secret);
  assert.equal(await verifyJwt(token, secret.toString('base64'), { secretIsBase64: true }), true);
  assert.equal(await verifyJwt(token, JSON.stringify({ kty: 'oct', k: secret.toString('base64url') })), true);
  await assert.rejects(verifyJwt(token, '%%%', { secretIsBase64: true }), { code: 'invalidKey' });
});

test('the example in RFC 7515, appendix A.1', async () => {
  const token = 'eyJ0eXAiOiJKV1QiLA0KICJhbGciOiJIUzI1NiJ9.eyJpc3MiOiJqb2UiLA0KICJleHAiOjEzMDA4MTkzODAsDQogImh0dHA6Ly9leGFtcGxlLmNvbS9pc19yb290Ijp0cnVlfQ.dBjftJeZ4CVP-mB92K27uhbUJU1p1r_wW1gFWFOEjXk';
  const k = 'AyM1SysPpbyDfgZld3umj1qzKObwVMkoqQ-EstJQLr_T-1qS0gZH75aKtMN3Yj0iPS4hcgUuTwjAzZr1Z9CAow';
  assert.equal(await verifyJwt(token, JSON.stringify({ kty: 'oct', k })), true);
});

test('public keys as PEM, JWK, and key sets', async () => {
  const ec = (namedCurve) => crypto.generateKeyPairSync('ec', { namedCurve });
  const pairs = {
    RS256: rsa, RS512: rsa, PS256: rsa, PS384: rsa,
    ES256: ec('P-256'), ES384: ec('P-384'), ES512: ec('P-521'), EdDSA: crypto.generateKeyPairSync('ed25519'),
  };
  for (const [alg, { privateKey, publicKey }] of Object.entries(pairs)) {
    const token = sign({ alg, kid: 'b' }, privateKey);
    const jwk = { ...publicKey.export({ format: 'jwk' }), kid: 'b', use: 'sig', key_ops: ['encrypt'] };
    assert.equal(await verifyJwt(token, pem(publicKey)), true, alg);
    assert.equal(await verifyJwt(token, JSON.stringify(jwk)), true, alg);
    assert.equal(await verifyJwt(token, JSON.stringify({ keys: [{ kid: 'a' }, jwk] })), true, alg);
    assert.equal(await verifyJwt(tamper(token), pem(publicKey)), false, alg);
    await assert.rejects(verifyJwt(token, JSON.stringify({ keys: [{ kid: 'a' }] })), { code: 'keyNotFound' }, alg);
  }
  await assert.rejects(verifyJwt(sign({ alg: 'ES256' }, pairs.ES256.privateKey), pem(rsa.publicKey)), { code: 'invalidKey' });
});

test('a key of the wrong kind is refused', async () => {
  // Signing with the public key as an HMAC secret is a known attack on tools that accept either.
  const publicKey = pem(rsa.publicKey);
  await assert.rejects(verifyJwt(sign({ alg: 'HS256' }, publicKey), publicKey), { code: 'secretNeeded' });
  const token = sign({ alg: 'RS256' }, rsa.privateKey);
  for (const key of ['secret', '{"kty":"oct","k":"AA"}', rsa.privateKey.export({ type: 'pkcs8', format: 'pem' })]) {
    await assert.rejects(verifyJwt(token, key), { code: 'publicKeyNeeded' });
  }
  for (const alg of ['none', 'constructor', undefined]) {
    await assert.rejects(verifyJwt(`${encode({ alg })}.${encode({})}.c2ln`, 'x'), { code: 'unsupportedAlgorithm' });
  }
});
