import { bytesToAscii85 } from './ascii85.js';
import { bytesToBase58 } from './base58.js';
import { rot13 } from './decoders.js';
import { encodeBraille } from './braille.js';
import { encodeMorse } from './morse.js';
import { encodeHost } from './punycode.js';

const utf8Encoder = new TextEncoder();

const hexBytes = Array.from({ length: 256 }, (_, byte) => byte.toString(16).toUpperCase().padStart(2, '0'));
const binaryBytes = Array.from({ length: 256 }, (_, byte) => byte.toString(2).padStart(8, '0'));

function toBase64(bytes) {
  let binary = '';
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary);
}

function joinBytes(bytes, table, separator = ' ') {
  let result = '';
  for (let index = 0; index < bytes.length; index += 1) {
    result += index ? separator + table[bytes[index]] : table[bytes[index]];
  }
  return result;
}

export function bytesToHex(bytes, { separateBytes = true } = {}) {
  return joinBytes(bytes, hexBytes, separateBytes ? ' ' : '');
}

function bytesToBinary(bytes, { separateBytes = true } = {}) {
  return joinBytes(bytes, binaryBytes, separateBytes ? ' ' : '');
}

export function encodeUrl(input, { spaceAsPlus = true } = {}) {
  const encoded = encodeURIComponent(input);
  return spaceAsPlus ? encoded.replace(/%20/g, '+') : encoded;
}

const unitEscape = (unit) => `\\u${unit.toString(16).toUpperCase().padStart(4, '0')}`;

// JSON and Java cannot read \u{1F44B}, but they can read the pair \uD83D\uDC4B.
export function encodeUnicode(input, { surrogatePairs = false } = {}) {
  return [...input].map((character) => {
    const codePoint = character.codePointAt(0);
    if (codePoint === 0x5c || codePoint < 0x20 || codePoint > 0x7e) {
      if (codePoint <= 0xffff) return unitEscape(codePoint);
      return surrogatePairs
        ? unitEscape(character.charCodeAt(0)) + unitEscape(character.charCodeAt(1))
        : `\\u{${codePoint.toString(16).toUpperCase()}}`;
    }
    return character;
  }).join('');
}

function bytesToBase64(bytes, { urlSafe = false } = {}) {
  const encoded = toBase64(bytes);
  return urlSafe ? encoded.replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '') : encoded;
}

const base32Digits = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';

function bytesToBase32(bytes) {
  let result = '';
  let bits = 0;
  let count = 0;
  for (const byte of bytes) {
    bits = ((bits << 8) | byte) & 0xfff;
    count += 8;
    while (count >= 5) {
      count -= 5;
      result += base32Digits[(bits >> count) & 31];
    }
  }
  if (count) result += base32Digits[(bits << (5 - count)) & 31];
  return result + '='.repeat((8 - (result.length % 8)) % 8);
}

// Formats that can also encode the bytes of a file.
export const byteEncoders = {
  base64: bytesToBase64,
  base32: bytesToBase32,
  base58: bytesToBase58,
  ascii85: bytesToAscii85,
  hex: bytesToHex,
  binary: bytesToBinary,
};

export function encodeBase64(input, options) {
  return bytesToBase64(utf8Encoder.encode(input), options);
}

export function encodeHtml(input) {
  return input.replace(/[&<>"']/g, (character) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
  })[character]);
}

export function encodeHex(input, options) {
  return bytesToHex(utf8Encoder.encode(input), options);
}

export function encodeBinary(input, options) {
  return bytesToBinary(utf8Encoder.encode(input), options);
}

export function encodeJsonString(input) {
  return JSON.stringify(input);
}

// A line of quoted-printable text, and an encoded word, can have at most this many characters.
const MAX_LINE = 76;
const MAX_WORD = 75;

const equalsEscape = (character) => {
  let result = '';
  for (const byte of utf8Encoder.encode(character)) result += `=${hexBytes[byte]}`;
  return result;
};

function encodeQuotedLine(line) {
  const lines = [];
  let current = '';
  const characters = [...line];
  characters.forEach((character, index) => {
    const last = index === characters.length - 1;
    // Mail servers may remove white space at the end of a line.
    const plain = character === ' ' || character === '\t' ? !last : /[!-<>-~]/.test(character);
    const piece = plain ? character : equalsEscape(character);
    // Every line but the last also needs room for the = that continues it.
    if (current.length + piece.length > MAX_LINE - (last ? 0 : 1)) {
      lines.push(`${current}=`);
      current = '';
    }
    current += piece;
  });
  return [...lines, current].join('\r\n');
}

// Writes the text as =?UTF-8?B?...?= words, one per line, which every mail program can read.
function encodeHeaderWords(input) {
  if (/^[\x20-\x7e]*$/.test(input) && !input.includes('=?')) return input;
  const maxBytes = Math.floor((MAX_WORD - '=?UTF-8?B??='.length) / 4) * 3;
  const words = [];
  let start = 0;
  const bytes = utf8Encoder.encode(input);
  while (start < bytes.length) {
    let end = Math.min(start + maxBytes, bytes.length);
    // Bytes 10xxxxxx continue a character, which must not be split.
    while (end < bytes.length && (bytes[end] & 0xc0) === 0x80) end -= 1;
    words.push(`=?UTF-8?B?${toBase64(bytes.subarray(start, end))}?=`);
    start = end;
  }
  return words.join('\r\n ');
}

export function encodeQuotedPrintable(input, { emailHeader = false } = {}) {
  if (emailHeader) return encodeHeaderWords(input);
  return input.split(/(\r?\n)/).map((part, index) => (index % 2 ? part : encodeQuotedLine(part))).join('');
}

// Converts the domain name on each line. A scheme, user name, port, and path around it stay as they are.
export function encodePunycode(input) {
  return input.replace(/^([^\S\r\n]*(?:[a-z][a-z0-9+.-]*:\/\/)?(?:[^\s@/?#]*@)?)([^\s:/?#]+)(.*)$/gim, (line, before, host, after) => {
    if (/^[\x00-\x7f]*$/.test(host)) return line;
    const encoded = /^\s+\S/.test(after) ? null : encodeHost(host);
    if (encoded === null) throw Object.assign(new Error('invalidDomain'), { code: 'invalidDomain' });
    return before + encoded + after;
  });
}

export const encoders = {
  url: encodeUrl,
  unicode: encodeUnicode,
  base64: encodeBase64,
  base32: (input) => bytesToBase32(utf8Encoder.encode(input)),
  html: encodeHtml,
  hex: encodeHex,
  binary: encodeBinary,
  json: encodeJsonString,
  'quoted-printable': encodeQuotedPrintable,
  punycode: encodePunycode,
  base58: (input) => bytesToBase58(utf8Encoder.encode(input)),
  ascii85: (input) => bytesToAscii85(utf8Encoder.encode(input)),
  morse: encodeMorse,
  braille: encodeBraille,
  rot13,
};
