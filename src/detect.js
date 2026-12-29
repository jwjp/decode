import {
  decodeAscii85, decodeBase32, decodeBase58, decodeBase64, decodeBinary, decodeHex, decodeJsonString, decodeJwt, decodePunycode, decodeQuotedPrintable, decodeUnicode, decodeUrl,
} from './decoders.js';

import { decodeBraille } from './braille-decode.js';
import { decodeMorse } from './morse.js';

// Start of the Base64 form of PNG, JPEG, GIF, PDF, ZIP, and gzip files.
const FILE_SIGNATURE = /^(?:iVBORw0KGgo|\/9j\/|R0lGOD|JVBERi0|UEsDB|H4sI)/;

function attempt(decode, input) {
  try {
    return decode(input);
  } catch {
    return null;
  }
}

// Wrong guesses usually decode to control characters or unassigned code points.
function isReadable(text) {
  return Boolean(text) && !/[\p{Cc}\p{Cn}\p{Co}\uFFFD]/u.test(text.replace(/[\t\n\r]/g, ''));
}

function decodesToText(decode, input) {
  return isReadable(attempt(decode, input));
}

// Each rule returns a score from 0 (not this format) to 100 (almost certain).
const rules = {
  jwt(text) {
    if (attempt(decodeJwt, text) === null) return 0;
    return text.split('.').length === 3 ? 100 : 90;
  },
  json(text) {
    if (attempt(decodeJsonString, text) === null) return 0;
    // Without quotes, a Windows path can look like an escaped string, so require an escaped quote.
    if (!text.startsWith('"')) return text.includes('\\"') ? 92 : 0;
    return text.includes('\\') ? 95 : 50;
  },
  binary(text) {
    return decodesToText(decodeBinary, text) ? 95 : 0;
  },
  unicode(text) {
    return /\\(?:u[0-9a-f{]|x[0-9a-f])|%u[0-9a-f]{4}|\bU\+[0-9a-f]{4}/i.test(text) && decodesToText(decodeUnicode, text) ? 90 : 0;
  },
  'quoted-printable'(text) {
    if (/=\?[^?\s]+\?[bq]\?[^?\s]*\?=/i.test(text)) return decodesToText(decodeQuotedPrintable, text) ? 96 : 0;
    // Addresses and code also have = before letters and digits, so look for =3D or two escapes in a row.
    if (!/=3D|=[89A-F][0-9A-F]=[0-9A-F]{2}/.test(text)) return 0;
    return decodesToText(decodeQuotedPrintable, text) ? 88 : 70;
  },
  punycode(text) {
    return /(?<![a-z0-9-])xn--[a-z0-9]/i.test(text) && decodesToText(decodePunycode, text) ? 87 : 0;
  },
  morse(text) {
    // Rules and lists use dots and dashes too, but not both with spaces between.
    if (!/^[.\-·•−–—/|\s]+$/.test(text) || !/[.·•]/.test(text) || !/[-−–—]/.test(text) || !/\S\s+\S/.test(text)) return 0;
    return decodesToText(decodeMorse, text) ? 90 : 0;
  },
  braille(text) {
    return /^[\s\u2800-\u283f]+$/.test(text) && decodesToText(decodeBraille, text) ? 97 : 0;
  },
  ascii85(text) {
    return /^<~[^]*~>$/.test(text) && attempt((value) => decodeAscii85(value, { charset: 'windows-1252' }), text) !== null ? 95 : 0;
  },
  base58(text) {
    // Decoding is slow for long text.
    return text.length >= 12 && text.length <= 500 && !/\s/.test(text) && decodesToText(decodeBase58, text) ? 60 : 0;
  },
  html(text) {
    return /&(?:#\d+|#x[0-9a-f]+|[a-z][a-z0-9]+);/i.test(text) ? 85 : 0;
  },
  url(text) {
    if (!/%[0-9a-f]{2}/i.test(text)) return 0;
    // Percent escapes are distinctive even when the bytes are not UTF-8.
    return decodesToText(decodeUrl, text) ? 80 : 70;
  },
  hex(text) {
    if (text.replace(/0x|\\x|[^0-9a-f]/gi, '').length < 6 || !decodesToText(decodeHex, text)) return 0;
    return /0x|\\x|[\s,;:-]/i.test(text) ? 85 : 75;
  },
  base32(text) {
    // Capital letters alone may be an ordinary word, so short text needs padding.
    if (!/^[A-Z2-7\r\n]+={0,6}$/.test(text) || text.length < (text.endsWith('=') ? 8 : 16)) return 0;
    return decodesToText(decodeBase32, text) ? 78 : 0;
  },
  base64(text) {
    if (/^data:[^,]*;base64,/i.test(text)) return 95;
    if (FILE_SIGNATURE.test(text) && text.length >= 16 && !/[^A-Za-z0-9+/=\r\n]/.test(text)) return 80;
    // Ordinary words are valid Base64 too, so skip short input and text with spaces.
    if (/[^\S\r\n]/.test(text) || text.length < (text.endsWith('=') ? 4 : 8)) return 0;
    return decodesToText(decodeBase64, text) ? 65 : 0;
  },
};

// Returns the ids of the formats that the input may be in, most likely first.
export function detectFormats(input) {
  const text = input.trim();
  if (!text) return [];
  return Object.entries(rules)
    .map(([id, rule]) => ({ id, score: rule(text) }))
    .filter(({ score }) => score > 0)
    .sort((a, b) => b.score - a.score)
    .map(({ id }) => id);
}
