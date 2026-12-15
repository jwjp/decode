import { parseToken } from './decoders.js';

const TIME_CLAIMS = ['iat', 'nbf', 'exp'];
// JWT times are in seconds. A value this large (after the year 5138) is almost certainly in milliseconds.
const LIKELY_MILLISECONDS = 1e11;

function inspectTime(claim, value, now) {
  if (typeof value !== 'number') return { type: 'time', claim, state: 'invalid' };
  if (Math.abs(value) >= LIKELY_MILLISECONDS) return { type: 'time', claim, state: 'milliseconds' };

  const time = value * 1000;
  let state = 'info';
  if (claim === 'exp') state = now >= time ? 'expired' : 'valid';
  if (claim === 'nbf' && now < time) state = 'notYetValid';
  return { type: 'time', claim, state, time };
}

// Describes a token's times and risky signature settings. The signature itself is not verified.
export function inspectJwt(input, now = Date.now()) {
  const { sections, signature } = parseToken(input);
  const claims = sections.at(-1).value;
  const details = TIME_CLAIMS
    .filter((claim) => Object.hasOwn(claims, claim))
    .map((claim) => inspectTime(claim, claims[claim], now));

  if (sections.length === 2) {
    const { alg } = sections[0].value;
    if (typeof alg === 'string' && alg.toLowerCase() === 'none') details.push({ type: 'unsigned' });
    else if (!signature) details.push({ type: 'emptySignature' });
  }
  return details;
}
