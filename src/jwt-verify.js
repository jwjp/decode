import { decodeBase64Bytes, parseToken } from './decoders.js';

const hash = (bits) => ({ 256: 'SHA-256', 384: 'SHA-384', 512: 'SHA-512' })[bits];
const algorithms = { EdDSA: { name: 'Ed25519' }, Ed25519: { name: 'Ed25519' } };
for (const bits of [256, 384, 512]) {
  algorithms[`HS${bits}`] = { name: 'HMAC', hash: hash(bits) };
  algorithms[`RS${bits}`] = { name: 'RSASSA-PKCS1-v1_5', hash: hash(bits) };
  algorithms[`PS${bits}`] = { name: 'RSA-PSS', hash: hash(bits), saltLength: bits / 8 };
  algorithms[`ES${bits}`] = { name: 'ECDSA', hash: hash(bits), namedCurve: { 256: 'P-256', 384: 'P-384', 512: 'P-521' }[bits] };
}

function keyError(code) {
  return Object.assign(new Error(code), { code });
}

// Returns the JSON Web Key in the text, or null if the text is not one.
function readJwk(text, kid) {
  let value;
  try {
    value = JSON.parse(text);
  } catch {
    return null;
  }
  if (Array.isArray(value?.keys)) {
    const found = kid === undefined && value.keys.length === 1 ? value.keys[0] : value.keys.find((key) => kid !== undefined && key?.kid === kid);
    if (!found) throw keyError('keyNotFound');
    return found;
  }
  return typeof value?.kty === 'string' ? value : null;
}

function secretBytes(text, jwk, secretIsBase64) {
  // A public key must never be used as a secret: anyone could sign a token with it.
  if (/-----BEGIN /.test(text) || (jwk && jwk.kty !== 'oct')) throw keyError('secretNeeded');
  try {
    if (jwk) return decodeBase64Bytes(jwk.k);
    return secretIsBase64 ? decodeBase64Bytes(text) : new TextEncoder().encode(text);
  } catch {
    throw keyError('invalidKey');
  }
}

function publicKeyData(text, jwk) {
  if (jwk) {
    if (jwk.kty === 'oct') throw keyError('publicKeyNeeded');
    // Only the public values. Others, such as key_ops, could make the browser refuse the key.
    const { kty, crv, n, e, x, y } = jwk;
    return ['jwk', JSON.parse(JSON.stringify({ kty, crv, n, e, x, y }))];
  }
  const body = /-----BEGIN PUBLIC KEY-----([^-]*)-----END PUBLIC KEY-----/.exec(text)?.[1];
  if (!body) throw keyError('publicKeyNeeded');
  try {
    return ['spki', decodeBase64Bytes(body)];
  } catch {
    throw keyError('invalidKey');
  }
}

export function canVerify(token) {
  return Object.hasOwn(algorithms, token.sections[0].value.alg) && token.sections.length === 2 && Boolean(token.signature);
}

// Reports whether the signature of a token matches a secret, a PEM public key, or a JSON Web Key (or key set).
export async function verifyJwt(input, keyText, { secretIsBase64 = false } = {}) {
  const token = parseToken(input);
  if (!canVerify(token)) throw keyError('unsupportedAlgorithm');
  const { alg, kid } = token.sections[0].value;
  const algorithm = algorithms[alg];
  const jwk = readJwk(keyText, kid);
  const [format, data] = algorithm.name === 'HMAC'
    ? ['raw', secretBytes(keyText, jwk, secretIsBase64)]
    : publicKeyData(keyText, jwk);

  let key;
  try {
    key = await crypto.subtle.importKey(format, data, algorithm, false, ['verify']);
  } catch (error) {
    throw keyError(error.name === 'NotSupportedError' ? 'unsupportedAlgorithm' : 'invalidKey');
  }
  if (!/^[\w-]+$/.test(token.signature)) return false;
  let signature;
  try {
    signature = decodeBase64Bytes(token.signature);
  } catch {
    return false;
  }
  return crypto.subtle.verify(algorithm, key, signature, new TextEncoder().encode(token.signed));
}
