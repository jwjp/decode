const utf8Encoder = new TextEncoder();

const hexBytes = Array.from({ length: 256 }, (_, byte) => byte.toString(16).toUpperCase().padStart(2, '0'));
const binaryBytes = Array.from({ length: 256 }, (_, byte) => byte.toString(2).padStart(8, '0'));

function toBase64(bytes) {
  let binary = '';
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary);
}

function joinBytes(bytes, table) {
  let result = '';
  for (let index = 0; index < bytes.length; index += 1) {
    result += index ? ` ${table[bytes[index]]}` : table[bytes[index]];
  }
  return result;
}

export function bytesToHex(bytes) {
  return joinBytes(bytes, hexBytes);
}

export function encodeUrl(input, { spaceAsPlus = true } = {}) {
  const encoded = encodeURIComponent(input);
  return spaceAsPlus ? encoded.replace(/%20/g, '+') : encoded;
}

export function encodeUnicode(input) {
  return [...input].map((character) => {
    const codePoint = character.codePointAt(0);
    if (codePoint === 0x5c || codePoint < 0x20 || codePoint > 0x7e) {
      return codePoint <= 0xffff
        ? `\\u${codePoint.toString(16).toUpperCase().padStart(4, '0')}`
        : `\\u{${codePoint.toString(16).toUpperCase()}}`;
    }
    return character;
  }).join('');
}

function bytesToBase64(bytes, { urlSafe = false } = {}) {
  const encoded = toBase64(bytes);
  return urlSafe ? encoded.replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '') : encoded;
}

// Formats that can also encode the bytes of a file.
export const byteEncoders = {
  base64: bytesToBase64,
  hex: bytesToHex,
  binary: (bytes) => joinBytes(bytes, binaryBytes),
};

export function encodeBase64(input, options) {
  return bytesToBase64(utf8Encoder.encode(input), options);
}

export function encodeHtml(input) {
  return input.replace(/[&<>"']/g, (character) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
  })[character]);
}

export function encodeHex(input) {
  return bytesToHex(utf8Encoder.encode(input));
}

export function encodeBinary(input) {
  return byteEncoders.binary(utf8Encoder.encode(input));
}

export function encodeJsonString(input) {
  return JSON.stringify(input);
}

export const encoders = {
  url: encodeUrl,
  unicode: encodeUnicode,
  base64: encodeBase64,
  html: encodeHtml,
  hex: encodeHex,
  binary: encodeBinary,
  json: encodeJsonString,
};
