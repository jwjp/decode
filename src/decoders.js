// Text encodings that the byte-based formats (URL, Base64, Hex, and Binary) can be read as.
export const charsets = ['utf-8', 'euc-kr', 'shift_jis', 'gb18030', 'big5', 'utf-16le', 'windows-1252'];

function decodeError(code, details) {
  return Object.assign(new Error(code), { code, ...details });
}

function decodeText(bytes, charset = 'utf-8') {
  try {
    // ignoreBOM keeps a leading U+FEFF in the result instead of dropping it silently.
    return new TextDecoder(charset, { fatal: true, ignoreBOM: true }).decode(bytes);
  } catch {
    // The bytes let the UI show the data even though it is not text in this encoding.
    throw decodeError('invalidText', { bytes });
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

export function decodeUrl(input, { plusAsSpace = true, charset = 'utf-8' } = {}) {
  // A % before a space, punctuation, or the end of the text is a plain percent sign, as in "100% sure".
  const escaped = (plusAsSpace ? input.replace(/\+/g, ' ') : input).replace(/%(?![0-9a-z])/gi, '%25');
  if (/%(?![0-9a-f]{2})/i.test(escaped)) throw decodeError('invalidUrl');

  try {
    if (charset === 'utf-8') return decodeURIComponent(escaped);
    // Characters that are already readable stay as they are. ASCII is included with the escapes
    // because the second byte of a character can be an unescaped letter, as in "%8CA".
    return escaped.replace(/[\x00-\x7f]+/g, (run) => decodeText(percentDecodeBytes(run), charset));
  } catch {
    return decodeText(percentDecodeBytes(escaped), charset);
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

export function decodeBase64(input, { charset } = {}) {
  return decodeText(decodeBase64Bytes(input), charset);
}

// Returns the hex digits with two for every byte.
function readHexDigits(input) {
  const values = input.replace(/0x|\\x/gi, ' ').split(/[\s,;:-]+/).filter(Boolean);
  if (!values.length || values.some((value) => /[^0-9a-f]/i.test(value))) throw decodeError('invalidHex');

  // One long run of digits may be wrapped at any column, so its line breaks do not separate bytes.
  const wrapped = values.some(({ length }) => length > 2) && /^[0-9a-f\r\n]+$/i.test(input.trim());
  // Otherwise a single digit is a whole byte: "0x4,0x5" is 04 05, not 45.
  const digits = wrapped ? values.join('') : values.map((value) => (value.length === 1 ? `0${value}` : value)).join('');
  if (digits.length % 2 || (!wrapped && values.some(({ length }) => length > 1 && length % 2))) throw decodeError('invalidHex');
  return digits;
}

export function decodeHex(input, { charset } = {}) {
  return decodeText(parseBytes(readHexDigits(input), 2, 16), charset);
}

export function decodeBinary(input, { charset } = {}) {
  const compact = input.replace(/\s/g, '');
  if (!compact || compact.length % 8 !== 0 || /[^01]/.test(compact)) {
    throw decodeError('invalidBinary');
  }
  return decodeText(parseBytes(compact, 8, 2), charset);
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
  // The parser and textarea.value both turn CR into LF, so CR is passed as an entity and read with textContent.
  element.innerHTML = input.replace(/\r/g, '&#13;');
  return element.textContent;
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
