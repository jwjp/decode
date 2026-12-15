// ignoreBOM keeps a leading U+FEFF in the result instead of dropping it silently.
const utf8Decoder = new TextDecoder('utf-8', { fatal: true, ignoreBOM: true });

function decodeError(code, details) {
  return Object.assign(new Error(code), { code, ...details });
}

function decodeUtf8(bytes) {
  try {
    return utf8Decoder.decode(bytes);
  } catch {
    // The bytes let the UI show the data even though it is not UTF-8 text.
    throw decodeError('invalidUtf8', { bytes });
  }
}

function decodeBase64Bytes(input) {
  const normalized = input.replace(/^\s*data:[^,]*;base64,/i, '').replace(/\s/g, '').replace(/-/g, '+').replace(/_/g, '/');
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

export function decodeUrl(input, { plusAsSpace = true } = {}) {
  // A % before a space, punctuation, or the end of the text is a plain percent sign, as in "100% sure".
  const escaped = (plusAsSpace ? input.replace(/\+/g, ' ') : input).replace(/%(?![0-9a-z])/gi, '%25');
  if (/%(?![0-9a-f]{2})/i.test(escaped)) throw decodeError('invalidUrl');

  try {
    return decodeURIComponent(escaped);
  } catch {
    return decodeUtf8(percentDecodeBytes(escaped));
  }
}

function percentDecodeBytes(input) {
  const source = new TextEncoder().encode(input);
  const bytes = new Uint8Array(source.length);
  let length = 0;
  for (let index = 0; index < source.length; index += 1) {
    if (source[index] === 0x25) {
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

export function decodeUnicode(input) {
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

export function decodeBase64(input) {
  return decodeUtf8(decodeBase64Bytes(input));
}

export function decodeHex(input) {
  const compact = input.trim().replace(/(?:0x|\\x)/gi, '').replace(/[\s,;:-]/g, '');
  if (!compact || compact.length % 2 !== 0 || /[^0-9a-f]/i.test(compact)) {
    throw decodeError('invalidHex');
  }
  return decodeUtf8(parseBytes(compact, 2, 16));
}

export function decodeBinary(input) {
  const compact = input.replace(/\s/g, '');
  if (!compact || compact.length % 8 !== 0 || /[^01]/.test(compact)) {
    throw decodeError('invalidBinary');
  }
  return decodeUtf8(parseBytes(compact, 8, 2));
}

export function decodeJsonString(input) {
  try {
    const value = JSON.parse(input);
    if (typeof value !== 'string') throw new Error();
    return value;
  } catch {
    throw decodeError('invalidJsonString');
  }
}

// Indents JSON without rebuilding its values, so large integers keep every digit.
// The source must already be valid JSON.
function formatJson(source) {
  const tokens = source.match(/"[^"\\]*(?:\\.[^"\\]*)*"|[{}[\],:]|[^\s{}[\],:"]+/g);
  let depth = 0;
  let result = '';
  const newline = () => `\n${'  '.repeat(depth)}`;

  tokens.forEach((token, index) => {
    if (token === '{' || token === '[') {
      depth += 1;
      result += token;
      if (tokens[index + 1] !== '}' && tokens[index + 1] !== ']') result += newline();
    } else if (token === '}' || token === ']') {
      depth -= 1;
      if (tokens[index - 1] !== '{' && tokens[index - 1] !== '[') result += newline();
      result += token;
    } else if (token === ',') {
      result += `,${newline()}`;
    } else if (token === ':') {
      result += ': ';
    } else {
      result += token[0] === '"' ? JSON.stringify(JSON.parse(token)) : token;
    }
  });
  return result;
}

function decodeTokenJson(part) {
  const source = decodeBase64(part).replace(/^\uFEFF/, '');
  const value = JSON.parse(source);
  if (value === null || typeof value !== 'object' || Array.isArray(value)) throw new Error();
  return { value, text: formatJson(source) };
}

// Reads the header and payload of a 3-part JWT, or only the first part of a 2-part token.
export function parseToken(input) {
  const parts = input.trim().replace(/^(?:Authorization:\s*)?Bearer\s+/i, '').split('.');
  if (![2, 3].includes(parts.length) || !parts[0] || !parts[1]) {
    throw decodeError('invalidTokenParts');
  }

  try {
    return {
      sections: (parts.length === 2 ? parts.slice(0, 1) : parts.slice(0, 2)).map(decodeTokenJson),
      signature: parts.at(-1),
    };
  } catch {
    throw decodeError('invalidTokenJson');
  }
}

export function decodeJwt(input) {
  return parseToken(input).sections.map(({ text }) => text).join('\n\n');
}

export function decodeHtml(input) {
  const element = document.createElement('textarea');
  element.innerHTML = input;
  return element.value;
}

export const decoders = {
  url: decodeUrl,
  unicode: decodeUnicode,
  base64: decodeBase64,
  html: decodeHtml,
  hex: decodeHex,
  binary: decodeBinary,
  json: decodeJsonString,
  jwt: decodeJwt,
};
