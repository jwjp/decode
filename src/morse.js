// International Morse code, and the Korean code, which gives the same signals to the Hangul letters.
const letters = {
  A: '.-', B: '-...', C: '-.-.', D: '-..', E: '.', F: '..-.', G: '--.', H: '....', I: '..', J: '.---', K: '-.-', L: '.-..', M: '--',
  N: '-.', O: '---', P: '.--.', Q: '--.-', R: '.-.', S: '...', T: '-', U: '..-', V: '...-', W: '.--', X: '-..-', Y: '-.--', Z: '--..',
};
const others = {
  0: '-----', 1: '.----', 2: '..---', 3: '...--', 4: '....-', 5: '.....', 6: '-....', 7: '--...', 8: '---..', 9: '----.',
  '.': '.-.-.-', ',': '--..--', '?': '..--..', "'": '.----.', '!': '-.-.--', '/': '-..-.', '(': '-.--.', ')': '-.--.-', '&': '.-...',
  ':': '---...', ';': '-.-.-.', '=': '-...-', '+': '.-.-.', '-': '-....-', _: '..--.-', '"': '.-..-.', $: '...-..-', '@': '.--.-.',
};
const latinOfHangul = {
  ㄱ: 'L', ㄴ: 'F', ㄷ: 'B', ㄹ: 'V', ㅁ: 'M', ㅂ: 'W', ㅅ: 'G', ㅇ: 'K', ㅈ: 'P', ㅊ: 'C', ㅋ: 'X', ㅌ: 'Z', ㅍ: 'O', ㅎ: 'J',
  ㅏ: 'E', ㅑ: 'I', ㅓ: 'T', ㅕ: 'S', ㅗ: 'A', ㅛ: 'N', ㅜ: 'H', ㅠ: 'R', ㅡ: 'D', ㅣ: 'U', ㅐ: 'Q', ㅔ: 'Y',
};
const hangul = Object.fromEntries(Object.entries(latinOfHangul).map(([jamo, letter]) => [jamo, letters[letter]]));

// The letters of a syllable in Unicode order, and the ones that are sent as two or more letters.
const initials = [...'ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ'];
const vowels = [...'ㅏㅐㅑㅒㅓㅔㅕㅖㅗㅘㅙㅚㅛㅜㅝㅞㅟㅠㅡㅢㅣ'];
const finals = ['', ...'ㄱㄲㄳㄴㄵㄶㄷㄹㄺㄻㄼㄽㄾㄿㅀㅁㅂㅄㅅㅆㅇㅈㅊㅋㅌㅍㅎ'];
const parts = {
  ㄲ: 'ㄱㄱ', ㄸ: 'ㄷㄷ', ㅃ: 'ㅂㅂ', ㅆ: 'ㅅㅅ', ㅉ: 'ㅈㅈ', ㄳ: 'ㄱㅅ', ㄵ: 'ㄴㅈ', ㄶ: 'ㄴㅎ', ㄺ: 'ㄹㄱ', ㄻ: 'ㄹㅁ', ㄼ: 'ㄹㅂ',
  ㄽ: 'ㄹㅅ', ㄾ: 'ㄹㅌ', ㄿ: 'ㄹㅍ', ㅀ: 'ㄹㅎ', ㅄ: 'ㅂㅅ', ㅒ: 'ㅑㅣ', ㅖ: 'ㅕㅣ', ㅘ: 'ㅗㅏ', ㅙ: 'ㅗㅐ', ㅚ: 'ㅗㅣ', ㅝ: 'ㅜㅓ',
  ㅞ: 'ㅜㅔ', ㅟ: 'ㅜㅣ', ㅢ: 'ㅡㅣ',
};
const joined = Object.fromEntries(Object.entries(parts).map(([jamo, pair]) => [pair, jamo]));

const reverse = (table) => new Map(Object.entries(table).map(([character, code]) => [code, character]));
const latinCodes = reverse({ ...letters, ...others });
const hangulCodes = reverse({ ...hangul, ...others });

function morseError(code) {
  return Object.assign(new Error(code), { code });
}

function splitSyllable(character) {
  const index = character.charCodeAt(0) - 0xac00;
  if (index < 0 || index > 11171) return [character];
  return [initials[Math.floor(index / 588)], vowels[Math.floor((index % 588) / 28)], finals[index % 28]].filter(Boolean);
}

export function encodeMorse(input) {
  const encodeWord = (word) => [...word.normalize('NFC')].flatMap(splitSyllable).flatMap((letter) => [...(parts[letter] ?? letter)]).map((letter) => {
    const upper = letter.toUpperCase();
    const code = [letters, others, hangul].find((table) => Object.hasOwn(table, upper))?.[upper];
    if (!code) throw morseError('noMorseCode');
    return code;
  }).join(' ');
  return input.split(/(\r?\n)/).map((line, index) => (index % 2 ? line : line.split(/\s+/).filter(Boolean).map(encodeWord).join(' / '))).join('');
}

const isVowel = (letter) => vowels.includes(letter);

// Builds syllables from single letters. A doubled consonant before a vowel is read as one, such as ㄲ,
// because Morse code does not tell 하꾜 from 학교.
function joinSyllables(source) {
  const list = [];
  for (const letter of source) {
    const pair = list.length && isVowel(letter) ? joined[list.at(-1) + letter] : undefined;
    if (pair) list[list.length - 1] = pair;
    else list.push(letter);
  }

  let result = '';
  let index = 0;
  while (index < list.length) {
    const double = isVowel(list[index + 2] ?? '') && list[index] === list[index + 1] ? joined[list[index] + list[index + 1]] : undefined;
    const initial = double ?? list[index];
    const vowelIndex = index + (double ? 2 : 1);
    if (!initials.includes(initial) || !isVowel(list[vowelIndex] ?? '')) {
      result += list[index++];
      continue;
    }
    index = vowelIndex + 1;
    // Consonants up to the next vowel, without the ones that start the next syllable.
    let end = index;
    while (end < list.length && initials.includes(list[end])) end += 1;
    if (end < list.length) end -= end - index >= 2 && joined[list[end - 1] + list[end - 2]] && list[end - 1] === list[end - 2] ? 2 : 1;
    let final = '';
    const pair = end - index >= 2 ? joined[list[index] + list[index + 1]] : undefined;
    if (pair && finals.includes(pair)) {
      final = pair;
      index += 2;
    } else if (end > index && finals.includes(list[index])) {
      final = list[index++];
    }
    result += String.fromCharCode(0xac00 + (initials.indexOf(initial) * 21 + vowels.indexOf(list[vowelIndex])) * 28 + finals.indexOf(final));
  }
  return result;
}

const WORD_GAP = /[/|]|\s{3,}/;

// Dots and dashes are often replaced by similar characters.
const plainSignals = (input) => input.replace(/[·•∙]/g, '.').replace(/[−–—_]/g, '-');

// Returns the words of the code, each as a list of letters such as ".-".
export function morseWords(input) {
  return plainSignals(input).split(/\r?\n/).flatMap((line) => line.split(WORD_GAP))
    .map((word) => word.split(/\s+/).filter((letter) => /^[.-]+$/.test(letter))).filter(({ length }) => length);
}

export function decodeMorse(input, { koreanMorse = false } = {}) {
  const codes = koreanMorse ? hangulCodes : latinCodes;
  const decodeWord = (word) => {
    const decoded = word.trim().split(/\s+/).map((code) => {
      const letter = codes.get(code);
      if (letter === undefined) throw morseError('invalidMorse');
      return letter;
    });
    return koreanMorse ? joinSyllables(decoded) : decoded.join('');
  };
  return plainSignals(input).split(/(\r?\n)/).map((line, index) => (
    index % 2 ? line : line.split(WORD_GAP).filter((word) => word.trim()).map(decodeWord).join(' ')
  )).join('');
}
