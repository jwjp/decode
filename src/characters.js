// Splits text into the characters that people see, and those into code points and UTF-8 bytes.
export const CHARACTER_LIMIT = 200;
// One visible character can be made of any number of code points, so the text is cut too.
const MAX_UNITS = 2_000;

// Keys are also the keys of characterNames in content.js.
const invisible = new Map([
  [0x09, 'tab'], [0x0a, 'lineFeed'], [0x0d, 'carriageReturn'], [0x20, 'space'], [0xa0, 'noBreakSpace'], [0xad, 'softHyphen'],
  [0x200b, 'zeroWidthSpace'], [0x200c, 'zeroWidthNonJoiner'], [0x200d, 'zeroWidthJoiner'], [0x2060, 'wordJoiner'],
  [0x3000, 'wideSpace'], [0x3164, 'hangulFiller'], [0xfe0e, 'textStyle'], [0xfe0f, 'emojiStyle'], [0xfeff, 'byteOrderMark'],
]);
const ordinary = new Set(['tab', 'lineFeed', 'carriageReturn', 'space']);

function nameOf(code) {
  if (invisible.has(code)) return invisible.get(code);
  if (code === 0x200e || code === 0x200f || (code >= 0x202a && code <= 0x202e) || (code >= 0x2066 && code <= 0x2069)) return 'direction';
  if (code >= 0x1f3fb && code <= 0x1f3ff) return 'skinTone';
  if (code >= 0xe0020 && code <= 0xe007f) return 'tag';
  if (code >= 0xd800 && code <= 0xdfff) return 'halfPair';
  const character = String.fromCodePoint(code);
  if (/\p{Cc}/u.test(character)) return 'control';
  if (/\p{Zs}/u.test(character)) return 'otherSpace';
  if (/\p{Cf}/u.test(character)) return 'format';
  return null;
}

function describe(character) {
  const code = character.codePointAt(0);
  const name = nameOf(code);
  return {
    code: `U+${code.toString(16).toUpperCase().padStart(4, '0')}`,
    // Half of a surrogate pair has no UTF-8 form.
    bytes: name === 'halfPair' ? '' : Array.from(new TextEncoder().encode(character), (byte) => byte.toString(16).toUpperCase().padStart(2, '0')).join(' '),
    name,
    // Skin tones can be seen. The others leave no mark of their own.
    visible: name === null || name === 'skinTone',
    character,
  };
}

function* visibleCharacters(text) {
  // Older browsers show each code point by itself.
  if (typeof Intl.Segmenter !== 'function') yield* text;
  else for (const { segment } of new Intl.Segmenter(undefined, { granularity: 'grapheme' }).segment(text)) yield segment;
}

// Returns the first characters, whether there are more, and how many of those shown are easy to miss.
export function inspectCharacters(text) {
  const source = text.slice(0, MAX_UNITS).replace(/[\uD800-\uDBFF]$/, (unit) => (text.length > MAX_UNITS ? '' : unit));
  const characters = [];
  let length = 0;
  for (const segment of visibleCharacters(source)) {
    if (characters.length === CHARACTER_LIMIT) break;
    length += segment.length;
    characters.push({ text: segment, parts: Array.from(segment, describe) });
  }
  // Inside an emoji, a joiner or a style mark is normal.
  const hidden = characters.filter(({ parts }) => parts.every(({ visible, name }) => !visible && !ordinary.has(name))).length;
  return { characters, hidden, more: length < text.length };
}
