// Punycode (RFC 3492) for internationalized domain names. The browser's URL parser does the encoding.

const BASE = 36;
const T_MIN = 1;
const T_MAX = 26;
const SKEW = 38;
const DAMP = 700;
const INITIAL_BIAS = 72;
const INITIAL_N = 128;
// A label of a domain name has at most 63 characters, so anything much longer is not one.
const MAX_LABEL = 255;

function adaptBias(difference, count, first) {
  let delta = first ? Math.floor(difference / DAMP) : difference >> 1;
  delta += Math.floor(delta / count);
  let k = 0;
  for (; delta > ((BASE - T_MIN) * T_MAX) >> 1; k += BASE) delta = Math.floor(delta / (BASE - T_MIN));
  return k + Math.floor(((BASE - T_MIN + 1) * delta) / (delta + SKEW));
}

function digitValue(unit) {
  if (unit >= 0x30 && unit <= 0x39) return unit - 0x30 + 26;
  const letter = unit | 0x20;
  return letter >= 0x61 && letter <= 0x7a ? letter - 0x61 : BASE;
}

// Decodes the part of a label after "xn--". Returns null if it is not valid.
export function decodeLabel(text) {
  if (!text || text.length > MAX_LABEL) return null;
  const lastHyphen = text.lastIndexOf('-');
  const output = lastHyphen > 0 ? [...text.slice(0, lastHyphen).toLowerCase()] : [];
  let n = INITIAL_N;
  let bias = INITIAL_BIAS;
  let position = 0;
  let index = lastHyphen > 0 ? lastHyphen + 1 : 0;

  while (index < text.length) {
    const start = position;
    let weight = 1;
    for (let k = BASE; ; k += BASE) {
      const digit = index < text.length ? digitValue(text.charCodeAt(index++)) : BASE;
      if (digit === BASE) return null;
      position += digit * weight;
      if (position > Number.MAX_SAFE_INTEGER / BASE) return null;
      const threshold = Math.min(Math.max(k - bias, T_MIN), T_MAX);
      if (digit < threshold) break;
      weight *= BASE - threshold;
    }
    const count = output.length + 1;
    bias = adaptBias(position - start, count, start === 0);
    n += Math.floor(position / count);
    position %= count;
    // Nothing below U+00A0 needs Punycode, except control characters.
    if (n < 0xa0 || n > 0x10ffff || (n >= 0xd800 && n <= 0xdfff)) return null;
    output.splice(position, 0, String.fromCodePoint(n));
    position += 1;
  }
  // A label with only ASCII characters is never written with xn--.
  return position ? output.join('') : null;
}

// Converts one host name. Returns null if it cannot be a domain name.
export function encodeHost(host) {
  try {
    return new URL(`http://${host}/`).hostname;
  } catch {
    return null;
  }
}
