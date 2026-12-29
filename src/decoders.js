import { ascii85ToBytes } from './ascii85.js';
import { base58ToBytes } from './base58.js';
import { formatJson } from './json.js';
import { decodeBraille } from './braille-decode.js';
import { decodeMorse } from './morse.js';
import { decodeLabel } from './punycode.js';

// Text encodings that the byte-based formats, such as URL and Base64, can be read as.
export const charsets = ['utf-8', 'euc-kr', 'shift_jis', 'gb18030', 'big5', 'utf-16le', 'windows-1252'];

function decodeError(code, details) {
  return Object.assign(new Error(code), { code, ...details });
}

export function decodeText(bytes, charset = 'utf-8') {
  try {
    // ignoreBOM keeps a leading U+FEFF in the result instead of dropping it silently.
    return new TextDecoder(charset, { fatal: true, ignoreBOM: true }).decode(bytes);
  } catch {
    // The bytes let the UI show the data even though it is not text in this encoding.
    throw decodeError('invalidText', { bytes });
  }
}

export function decodeBase64Bytes(input) {
  const normalized = input.replace(/^\s*data:[^,]*;base64,/i, '')
    // Base64 copied from a URL may still have its +, /, =, and line breaks percent-encoded.
    .replace(/%(?:2B|2F|3D|0A|0D)/gi, decodeURIComponent).replace(/\s/g, '').replace(/-/g, '+').replace(/_/g, '/');
  if (!normalized || !/^[A-Za-z0-9+/]*={0,2}$/.test(normalized) || normalized.length % 4 === 1) {
    throw decodeError('invalidBase64');
  }

  try {
    const binary = atob(normalized);
    const bytes = new Uint8Array(binary.length);
    for (let index = 0; index < bytes.length; index += 1) bytes[index] = binary.charCodeAt(index);
    return bytes;
  } catch {
    throw decodeError('invalidBase64');
  }
}

export function decodeUrl(input, { plusAsSpace = true, charset = 'utf-8' } = {}) {
  // A % before a space, punctuation, or the end of the text is a plain percent sign, as in "100% sure".
  const escaped = (plusAsSpace ? input.replace(/\+/g, ' ') : input).replace(/%(?![0-9a-z])/gi, '%25');
  if (/%(?![0-9a-f]{2})/i.test(escaped)) throw decodeError('invalidUrl');

  return decodeEscapes(escaped, '%', charset);
}

// Every marker (% or =) in the text must be followed by two hex digits.
function decodeEscapes(text, marker, charset = 'utf-8') {
  try {
    if (charset === 'utf-8') return decodeText(escapedBytes(text, marker));
    // Characters that are already readable stay as they are. ASCII is included with the escapes
    // because the second byte of a character can be an unescaped letter, as in "%8CA".
    return text.replace(/[\x00-\x7f]+/g, (run) => decodeText(escapedBytes(run, marker), charset));
  } catch {
    return decodeText(escapedBytes(text, marker), charset);
  }
}

function escapedBytes(input, marker) {
  const markerByte = marker.charCodeAt(0);
  const source = new TextEncoder().encode(input);
  const bytes = new Uint8Array(source.length);
  let length = 0;
  for (let index = 0; index < source.length; index += 1) {
    if (source[index] === markerByte) {
      bytes[length++] = Number.parseInt(String.fromCharCode(source[index + 1], source[index + 2]), 16);
      index += 2;
    } else {
      bytes[length++] = source[index];
    }
  }
  return bytes.slice(0, length);
}

function parseBytes(digits, width, radix) {
  const bytes = new Uint8Array(digits.length / width);
  for (let index = 0; index < bytes.length; index += 1) {
    let value = 0;
    for (let offset = 0; offset < width; offset += 1) {
      const unit = digits.charCodeAt(index * width + offset);
      // Digits are 0x30-0x39. Letters a-f and A-F share their low 4 bits (1-6).
      value = value * radix + (unit < 0x40 ? unit - 0x30 : (unit & 0xf) + 9);
    }
    bytes[index] = value;
  }
  return bytes;
}

// Reads U+AC00, and the %uAC00 and %E9 escapes made by the old JavaScript escape() function.
// Text with backslash escapes is left alone, because there these may be ordinary text.
function readOtherUnicodeForms(input) {
  if (/\\[ux]/.test(input)) return input;
  const source = /%u[0-9a-f]{4}/i.test(input)
    ? input.replace(/%u([0-9a-f]{4})|%([0-9a-f]{2})/gi, (_, unit, byte) => `\\u${unit ?? `00${byte}`}`)
    : input;
  return source.replace(/(?<![A-Za-z0-9])U\+([0-9A-Fa-f]{4,6})(?![0-9A-Za-z])/g, '\\u{$1}');
}

export function decodeUnicode(source) {
  const input = readOtherUnicodeForms(source);
  const invalidEscape = /\\(?:u(?![0-9a-fA-F]{4}|\{[0-9a-fA-F]{1,6}\})|x(?![0-9a-fA-F]{2}))/;
  if (invalidEscape.test(input)) {
    throw decodeError('invalidUnicodeEscape');
  }

  // Decode every escape in one pass so that decoded text is never decoded again.
  const decoded = input.replace(
    /\\u\{([0-9a-fA-F]{1,6})\}|\\u([0-9a-fA-F]{4})|\\x([0-9a-fA-F]{2})/g,
    (_, codePointHex, unitHex, byteHex) => {
      if (codePointHex !== undefined) {
        const codePoint = Number.parseInt(codePointHex, 16);
        if (codePoint > 0x10ffff || (codePoint >= 0xd800 && codePoint <= 0xdfff)) {
          throw decodeError('invalidCodePoint');
        }
        return String.fromCodePoint(codePoint);
      }
      return String.fromCharCode(Number.parseInt(unitHex ?? byteHex, 16));
    },
  );

  for (let index = 0; index < decoded.length; index += 1) {
    const unit = decoded.charCodeAt(index);
    if (unit >= 0xd800 && unit <= 0xdbff) {
      const next = decoded.charCodeAt(++index);
      if (!(next >= 0xdc00 && next <= 0xdfff)) {
        throw decodeError('unpairedSurrogate');
      }
    } else if (unit >= 0xdc00 && unit <= 0xdfff) {
      throw decodeError('unpairedSurrogate');
    }
  }
  return decoded;
}

export function decodeBase64(input, { charset } = {}) {
  return decodeText(decodeBase64Bytes(input), charset);
}

// Reads the byte column of xxd, tcpdump, and "hexdump -C" output. Returns null for anything else.
function readHexDump(input) {
  const lines = input.split(/\r?\n/).filter((line) => line.trim());
  // A short number before a colon may be data, so offsets need 7 digits or 0x.
  let digits = '';
  for (const [index, line] of lines.entries()) {
    const match = /^\s*(?:0x[0-9a-f]{4,}|[0-9a-f]{7,}):\s+((?:[0-9a-f]{2})+(?: (?:[0-9a-f]{2})+)*)(?:\s{2}.*|\s*)$/i.exec(line)
      ?? /^[0-9a-f]{8,}\s{2}((?:[0-9a-f]{2}\s{1,2}){1,16})\s*\|.*\|\s*$/i.exec(line);
    if (match) digits += match[1].replace(/\s/g, '');
    // "hexdump -C" ends with a line that has only the total length.
    else if (!digits || index !== lines.length - 1 || !/^[0-9a-f]{8,}\s*$/i.test(line)) return null;
  }
  return digits || null;
}

// Returns the hex digits with two for every byte.
function readHexDigits(input) {
  const dump = readHexDump(input);
  if (dump) return dump;
  const values = input.replace(/(?:0x|\\x)\s*/gi, ' 0x').split(/[\s,;:{}[\]()"'-]+/).filter(Boolean);
  if (!values.length || values.some((value) => !/^(?:0x)?[0-9a-f]+$/i.test(value))) throw decodeError('invalidHex');

  // One long run of digits may be wrapped at any column, so its line breaks do not separate bytes.
  const wrapped = values.some(({ length }) => length > 2) && /^[0-9a-f\r\n]+$/i.test(input.trim());
  // Otherwise every value must be whole bytes. Only 0x4 can leave out a zero: a bare 4 may be a byte that was cut off.
  const parts = wrapped ? [values.join('')] : values.map((value) => value.replace(/^0x(?=.$)/i, '0').replace(/^0x/i, ''));
  if (parts.some(({ length }) => length % 2)) throw decodeError('invalidHex');
  return parts.join('');
}

export function decodeHex(input, { charset } = {}) {
  return decodeText(parseBytes(readHexDigits(input), 2, 16), charset);
}

export function decodeBinary(input, { charset } = {}) {
  let values = input.replace(/(?<=[01])_(?=[01])/g, '').replace(/0b/gi, ' ').split(/[\s,;{}[\]()]+/).filter(Boolean);
  // Numbers written with 0b, and ASCII in groups of 7 bits, leave out the leading zeros of each byte.
  if (/0b/i.test(input) || (values.length > 1 && values.every(({ length }) => length === 7))) {
    values = values.map((value) => (value.length < 8 ? value.padStart(8, '0') : value));
    if (values.some(({ length }) => length % 8)) throw decodeError('invalidBinary');
  }
  const compact = values.join('');
  if (!compact || compact.length % 8 !== 0 || /[^01]/.test(compact)) throw decodeError('invalidBinary');
  return decodeText(parseBytes(compact, 8, 2), charset);
}

export function decodeJsonString(input) {
  // Accept a string copied without its quotes, such as {\"a\":1}. Without a backslash there is nothing to decode.
  const text = input.trim();
  const source = !text.startsWith('"') && text.includes('\\') ? `"${text}"` : text;
  try {
    const value = JSON.parse(source);
    if (typeof value !== 'string') throw new Error();
    return value;
  } catch {
    throw decodeError('invalidJsonString');
  }
}

function decodeTokenJson(part) {
  const source = decodeBase64(part).replace(/^\uFEFF/, '');
  const value = JSON.parse(source);
  if (value === null || typeof value !== 'object' || Array.isArray(value)) throw new Error();
  return { value, text: formatJson(source) };
}

// Reads the header and payload of a 3-part JWT, or only the first part of a 2-part token.
export function parseToken(input) {
  // White space inside a token comes from line wrapping.
  const parts = input.trim().replace(/^(?:Authorization:\s*)?Bearer\s+/i, '').replace(/\s/g, '').split('.');
  if (![2, 3].includes(parts.length) || !parts[0] || !parts[1]) {
    throw decodeError('invalidTokenParts');
  }

  try {
    return {
      sections: (parts.length === 2 ? parts.slice(0, 1) : parts.slice(0, 2)).map(decodeTokenJson),
      signature: parts.at(-1),
      // The text that the signature of a JWT covers.
      signed: parts.slice(0, -1).join('.'),
    };
  } catch {
    throw decodeError('invalidTokenJson');
  }
}

export function decodeJwt(input) {
  return parseToken(input).sections.map(({ text }) => text).join('\n\n');
}

// An encoded word of an email header, such as =?UTF-8?B?7ZWc?=. A language may follow the charset after *.
const ENCODED_WORD = /=\?([^?*\s]+)(?:\*[^?\s]*)?\?([bq])\?([^?\s]*)\?=/gi;

function charsetLabel(label) {
  try {
    return new TextDecoder(label).encoding;
  } catch {
    throw decodeError('unknownCharset');
  }
}

function joinBytes(parts) {
  const bytes = new Uint8Array(parts.reduce((total, { length }) => total + length, 0));
  let offset = 0;
  for (const part of parts) {
    bytes.set(part, offset);
    offset += part.length;
  }
  return bytes;
}

function decodeEncodedWords(input) {
  let result = '';
  let end = 0;
  // Words next to each other in the same charset. A character may be split between them.
  let run = null;
  const flush = () => {
    if (run) result += decodeText(joinBytes(run.parts), run.charset);
    run = null;
  };
  for (const match of input.matchAll(ENCODED_WORD)) {
    const between = input.slice(end, match.index);
    const charset = charsetLabel(match[1]);
    // White space between two words only separates them, so it is not part of the text.
    const adjacent = run && !between.trim();
    if (!adjacent || run.charset !== charset) flush();
    if (!adjacent) result += between;
    run ??= { charset, parts: [] };
    run.parts.push(match[2].toLowerCase() === 'b'
      ? (match[3] ? decodeBase64Bytes(match[3]) : new Uint8Array())
      : escapedBytes(keepPlainEquals(match[3].replace(/_/g, ' ')), '='));
    end = match.index + match[0].length;
  }
  flush();
  return result + input.slice(end);
}

// An = that does not start an escape is kept as it is, which RFC 2045 recommends.
function keepPlainEquals(input) {
  return input.replace(/=(?![0-9a-f]{2})/gi, '=3D');
}

// Reads an email body, or the encoded words if the text has any. Those name their own charset.
export function decodeQuotedPrintable(input, { charset } = {}) {
  if (input.search(ENCODED_WORD) !== -1) return decodeEncodedWords(input);
  // An = at the end of a line means that the line goes on.
  return decodeEscapes(keepPlainEquals(input.replace(/=[ \t]*(?:\r?\n|$)/g, '')), '=', charset);
}

// Decodes the xn-- labels anywhere in the text, so whole addresses work too.
export function decodePunycode(input) {
  return input.replace(/(?<![a-z0-9-])xn--([a-z0-9-]*)/gi, (_, label) => {
    const decoded = decodeLabel(label);
    if (decoded === null) throw decodeError('invalidPunycode');
    return decoded;
  });
}

const BASE32_DIGITS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';

// Reads RFC 4648 Base32. Secret keys are often written in lowercase, in groups, and without padding.
export function decodeBase32(input, { charset } = {}) {
  const digits = input.replace(/[\s-]/g, '').toUpperCase().replace(/={1,6}$/, '');
  // These lengths leave over part of a byte that no encoder writes.
  if (!digits || /[^A-Z2-7]/.test(digits) || [1, 3, 6].includes(digits.length % 8)) throw decodeError('invalidBase32');
  const bytes = new Uint8Array(Math.floor((digits.length * 5) / 8));
  let bits = 0;
  let count = 0;
  let index = 0;
  for (const digit of digits) {
    bits = ((bits << 5) | BASE32_DIGITS.indexOf(digit)) & 0xfff;
    count += 5;
    if (count >= 8) {
      count -= 8;
      bytes[index++] = bits >> count;
    }
  }
  return decodeText(bytes, charset);
}

export function decodeBase58(input, { charset } = {}) {
  const bytes = base58ToBytes(input);
  if (!bytes) throw decodeError('invalidBase58');
  return decodeText(bytes, charset);
}

export function decodeAscii85(input, { charset } = {}) {
  const bytes = ascii85ToBytes(input);
  if (!bytes) throw decodeError('invalidAscii85');
  return decodeText(bytes, charset);
}

// Moves each letter 13 places, so the same step encodes and decodes.
export function rot13(input) {
  return input.replace(/[a-z]/gi, (letter) => {
    const start = letter <= 'Z' ? 65 : 97;
    return String.fromCharCode(((letter.charCodeAt(0) - start + 13) % 26) + start);
  });
}

export function decodeHtml(input) {
  const element = document.createElement('textarea');
  // The parser and textarea.value both turn CR into LF, so CR is passed as an entity and read with textContent.
  element.innerHTML = input.replace(/\r/g, '&#13;');
  return element.textContent;
}

export const decoders = {
  url: decodeUrl,
  unicode: decodeUnicode,
  base64: decodeBase64,
  base32: decodeBase32,
  html: decodeHtml,
  hex: decodeHex,
  binary: decodeBinary,
  json: decodeJsonString,
  'quoted-printable': decodeQuotedPrintable,
  punycode: decodePunycode,
  base58: decodeBase58,
  ascii85: decodeAscii85,
  morse: decodeMorse,
  braille: decodeBraille,
  rot13,
  jwt: decodeJwt,
};
