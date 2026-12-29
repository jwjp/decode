// Korean Braille, following the 2024 Korean Braille Regulations (Ministry of Culture notice 2024-0005).
// The rule numbers below are those of its Hangul part.
// English is spelled out letter by letter, without the contractions of Unified English Braille.

// Cells are written here as Braille ASCII, the notation of the regulations. The place of a character is the number of its cell.
const ASCII = ' A1B\'K2L@CIF/MSP"E3H9O6R^DJG>NTQ,*5<-U8V.%[$+X!&;:4\\0Z7(_?W]#Y)=';
const BLANK = '\u2800';
export const brailleError = (code) => Object.assign(new Error(code), { code });

export const toCells = (ascii) => ascii.toUpperCase().replace(/[^\n]/g, (character) => String.fromCharCode(0x2800 + ASCII.indexOf(character)));

// Rules 1 to 7: the letters of a syllable in Unicode order.
export const initials = [...'ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ'];
export const vowels = [...'ㅏㅐㅑㅒㅓㅔㅕㅖㅗㅘㅙㅚㅛㅜㅝㅞㅟㅠㅡㅢㅣ'];
export const finals = ['', ...'ㄱㄲㄳㄴㄵㄶㄷㄹㄺㄻㄼㄽㄾㄿㅀㅁㅂㅄㅅㅆㅇㅈㅊㅋㅌㅍㅎ'];
export const initialCells = ['@', ',@', 'C', 'I', ',I', '"', 'E', '^', ',^', ',', ',,', '', '.', ',.', ';', 'F', 'H', 'D', 'J'];
export const vowelCells = ['<', 'R', '>', '>R', 'S', 'N', ':', '/', 'U', 'V', 'VR', 'Y', '+', 'M', 'P', 'PR', 'MR', '%', '[', 'W', 'O'];
export const finalCells = ['', 'A', 'AA', "A'", '3', '3K', '30', '9', '1', '1A', '15', '1B', "1'", '18', '14', '10', '5', 'B', "B'", "'", '/', '7', 'K', '2', '6', '8', '4', '0'];
// Rule 13: contractions that stand for a syllable with ㅏ.
const syllableCells = { ㄱ: '$', ㄲ: ',$', ㅅ: 'L', ㅆ: ',L' };
const droppedA = new Set('ㄴㄷㄸㅁㅂㅃㅈㅉㅋㅌㅍㅎ');
// Rule 15: contractions of a vowel and a final consonant.
export const rimeCells = {
  ㅓㄱ: '?', ㅓㄴ: ')', ㅓㄹ: 'T', ㅕㄴ: '*', ㅕㄹ: '\\', ㅕㅇ: ']', ㅗㄱ: 'X', ㅗㄴ: '(', ㅗㅇ: '=', ㅜㄴ: 'G', ㅜㄹ: '&', ㅡㄴ: 'Z', ㅡㄹ: '!', ㅣㄴ: 'Q',
};
const firstOfFinal = {
  ㄲ: ['ㄱ', 'A'], ㄳ: ['ㄱ', "'"], ㄵ: ['ㄴ', 'K'], ㄶ: ['ㄴ', '0'], ㄺ: ['ㄹ', 'A'], ㄻ: ['ㄹ', '5'], ㄼ: ['ㄹ', 'B'], ㄽ: ['ㄹ', "'"], ㄾ: ['ㄹ', '8'], ㄿ: ['ㄹ', '4'], ㅀ: ['ㄹ', '0'],
};
// Rule 18: words with their own signs.
export const wordCells = { 그래서: 'AS', 그러나: 'AC', 그러면: 'A3', 그러므로: 'A5', 그런데: 'AN', 그리고: 'AU', 그리하여: 'A:' };
const wordPattern = new RegExp(Object.keys(wordCells).join('|'), 'y');

// Rule 49 and later: marks between Korean text.
export const markCells = {
  '.': '4', '?': '8', '!': '6', ',': '"', ':': '"1', ';': ';2', '·': '"2', '/': '_/', '…': ',,,', '~': '@9', '―': '--', '-': '-',
  '“': '8', '”': '0', '‘': ',8', '’': "0'", '(': "8'", ')': ',0', '{': '81', '}': '"0', '[': '82', ']': ';0',
  '「': '"8', '」': '01', '『': ';8', '』': '02', '〈': '"7', '〉': '71', '《': ';7', '》': '72',
  '〃': '00', 'ː': ",'", '*': '"9', '※': '"9', '@': '@A', '^': '@5', '#': '_?', _: '_-', '\\': '_*', '|': '_\\',
};
export const operatorCells = { '+': '5', '−': '9', '×': '*', '÷': '//', '=': '33', '>': '55', '<': '99' };
export const arrowCells = { '→': '3O', '←': '[3', '↔': '[3O', '↓': '^3O', '↑': ';3O' };
// Rules 65 and 69. A Hangul syllable after them is set off by a blank.
export const unitCells = {
  '₩': '0@W', $: '0@S', '¢': '0@C', '€': '0@E', '£': '0@L', '¥': '0@Y', '₣': '0@F',
  '%p': '0PP', '%': '0P', '‰': '0PM', '°': '0D', '℃': '0D,C', '℉': '0D,F', '′': '0-', '″': '0--', Å: '0*',
};
export const romanSymbolCells = { '&': '0@&4', '§': '0^S4', '¶': '0^P4', '©': '0^C4', '®': '0^R4', '™': '0^T4' };
// Rule 72: marks at the start of a line.
export const bulletCells = { '○': '_0', '□': '_7', '△': '_+', '•': '_4' };
export const hiddenCells = { '○': '0', '×': 'X', '△': '+', '□': '7' };
// Marks inside a run of English, from Unified English Braille.
export const romanMarkCells = { ',': '1', '.': '4', '?': '8', '!': '6', "'": "'", ':': '3', ';': '2', '/': '_/', '-': '-', '@': '@A', _: '.-', '+': '"6', '#': '_?' };

const greek = Object.fromEntries([...'αβγδεζηθικλμνξοπρστυφχψω'].map((letter, index) => [letter, `.${'ABGDEZ:?IKLMNXOPRSTUF&YW'[index]}`]));
greek.ς = '.S';
export const greekCells = greek;
const superscripts = '⁰¹²³⁴⁵⁶⁷⁸⁹';
const subscripts = '₀₁₂₃₄₅₆₇₈₉';

export const digitCells = 'JABCDEFGHI';
export const fractions = new Map([...'¼½¾⅓⅔⅕⅖⅗⅘⅙⅚⅛⅜⅝⅞'].map((sign) => [sign, sign.normalize('NFKD').split('⁄')]));

const sameMarks = new Map(Object.entries({
  '〜': '~', '～': '~', '∼': '~', '—': '―', '–': '―', '─': '―', 'ㆍ': '·', '・': '·', '⋅': '·', '･': '·', '⋯': '…', '。': '.', '、': ',',
  '￦': '₩', '￠': '¢', '￡': '£', '￥': '¥', 'Å': 'Å', '〇': '○', '◯': '○', '△': '△', '▲': '△', '■': '□', '‐': '-', '‑': '-', '\t': ' ', '\u00a0': ' ', '\u3000': ' ', [BLANK]: ' ',
}));

// Only cells of six dots are used in Korean Braille.
export const toAscii = (input) => input.replace(/\r\n?/g, '\n').replace(/[^\n]/g, (character) => {
  if (/\s/.test(character)) return ' ';
  const cell = ASCII[character.charCodeAt(0) - 0x2800];
  if (cell === undefined) throw brailleError('invalidBraille');
  return cell;
});

export const isSyllable = (character) => character >= '가' && character <= '힣';
const isJamo = (character) => character >= 'ㄱ' && character <= 'ㅣ';
const isDigit = (character) => character >= '0' && character <= '9';
const isLatin = (character) => /^[A-Za-zΑ-Ωα-ω]$/.test(character ?? '');

function lettersOf(syllable) {
  const index = syllable.charCodeAt(0) - 0xac00;
  return [initials[Math.floor(index / 588)], vowels[Math.floor(index / 28) % 21], finals[index % 28]];
}

export function syllableToCells(syllable, next = '') {
  if (syllable === '것') return '_S';
  if (syllable === '껏') return ',_S';
  const [initial, vowel, final] = lettersOf(syllable);
  const onset = initialCells[initials.indexOf(initial)];
  const coda = finalCells[finals.indexOf(final)];
  // Rules 13, 14, and 16.
  if (vowel === 'ㅏ') {
    if (syllableCells[initial]) return syllableCells[initial] + coda;
    const vowelFollows = !final && isSyllable(next) && lettersOf(next)[0] === 'ㅇ';
    // Without its vowel, 팠 would be 폐.
    if (droppedA.has(initial) && !vowelFollows && syllable !== '팠') return onset + coda;
  }
  // Rule 17: after these letters, the sign of ㅕㅇ stands for ㅓㅇ.
  if ('ㅅㅆㅈㅉㅊ'.includes(initial) && final === 'ㅇ') {
    if (vowel === 'ㅓ') return `${onset}]`;
    if (vowel === 'ㅕ') return `${onset}:7`;
  }
  const [first, rest] = firstOfFinal[final] ?? [final, ''];
  const rime = rimeCells[vowel + first];
  return onset + (rime ? rime + rest : vowelCells[vowels.indexOf(vowel)] + coda);
}

// Rules 11 and 12: a mark between vowels that would be read as something else.
function needsSeparator(syllable, next) {
  if (!isSyllable(next ?? '')) return false;
  const [, vowel, final] = lettersOf(syllable);
  const [initial, nextVowel] = lettersOf(next);
  return !final && initial === 'ㅇ' && (nextVowel === 'ㅖ' || (nextVowel === 'ㅐ' && 'ㅑㅘㅜㅝ'.includes(vowel)));
}

function jamoToCells(jamo) {
  if (vowels.includes(jamo)) return vowelCells[vowels.indexOf(jamo)];
  // The regulations write doubled letters as two final consonants.
  const double = { ㄸ: '99', ㅃ: 'BB', ㅆ: "''", ㅉ: 'KK' }[jamo];
  return double ?? finalCells[finals.indexOf(jamo)];
}

// Rules 40 to 43. Returns the cells and the end of the number.
function numberToCells(text, start) {
  let cells = '#';
  let index = start;
  while (index < text.length) {
    if (isDigit(text[index])) cells += digitCells[text[index]];
    else if ((text[index] === '.' || text[index] === ',') && index > start && isDigit(text[index + 1] ?? '')) cells += text[index] === '.' ? '4' : '1';
    else break;
    index += 1;
  }
  return [cells, index];
}

// The short words of English Braille. The same letters spelled out need a sign before them.
const shortWords = new Set(`ab abv ac acr af afn afw ag agst al alm alr alt alth alw bc bec bef beh bel ben bes bet bey bl brl cd cv cvg dcl dclg dcv dcvg ei
 fr gd grt herf hm hmf imm lr ll mch mst mstn myf nec nei o'c onef ourvs pd perh qk rcv rcvg rj rjg sch sd shd thyf tgr themvs td tm tn wd xf xs yr yrf yrvs`.split(/\s+/));

// Rules 28 to 37. English letters, with the digits and marks between them.
const romanRun = /[A-Za-zΑ-Ωα-ω]+(?:[A-Za-zΑ-Ωα-ω0-9⁰¹²³⁴-⁹₀-₉]|[.,-](?=\d)|[,.?!:;]* +(?=[A-Za-zΑ-Ωα-ω]|\d+ *[A-Za-z])|['/.@_&:;,-]+(?=[A-Za-zΑ-Ωα-ω])|[+#]+(?![\dA-Za-z]*=))*/y;

function romanToCells(run) {
  let cells = '';
  let index = 0;
  const words = [...run.matchAll(/[A-Za-zΑ-Ωα-ω]+/g)];
  const isCapital = ([word]) => word === word.toUpperCase();
  // Three or more words in capitals are marked once, at the start and at the end.
  const passages = new Map();
  for (let first = 0; first < words.length;) {
    let last = first;
    while (last < words.length && isCapital(words[last]) && (last === first || /^[,.?!:;]* +$/.test(run.slice(words[last - 1].index + words[last - 1][0].length, words[last].index)))) last += 1;
    if (last - first >= 3) passages.set(words[first].index, words[last - 1].index + words[last - 1][0].length);
    first = Math.max(last, first + 1);
  }
  let passageEnd = -1;
  while (index < run.length) {
    const character = run[index];
    if (isLatin(character)) {
      const word = /^[A-Za-zΑ-Ωα-ω]+/.exec(run.slice(index))[0];
      const end = index + word.length;
      if (passages.has(index)) {
        passageEnd = passages.get(index);
        cells += ',,,';
      }
      const before = run[index - 1];
      const alone = /[\s,.?!:;-]/.test(before ?? ' ') && /[\s,.?!:;-]/.test(run[end] ?? ' ');
      if (alone && ((word.length === 1 && index > 0 && !/[aio]/i.test(word)) || shortWords.has(word.toLowerCase()))) cells += ';';
      // After a number, a to j would be read as digits.
      if (isDigit(before ?? '') && /[a-j]/.test(word[0])) cells += ';';
      for (const [part] of word.matchAll(/[A-ZΑ-Ω]{3,}|[A-ZΑ-Ω]{2}(?![a-zα-ω])|[A-ZΑ-Ω]|[a-zα-ω]+/g)) {
        const capital = part !== part.toLowerCase();
        if (passageEnd < end && capital) cells += part.length > 1 ? ',,' : ',';
        cells += part.toLowerCase().replace(/[α-ω]/g, (letter) => greekCells[letter]);
        // The sign for a word in capitals lasts until the end of the word.
        if (passageEnd < end && capital && part.length > 1 && isLatin(run[index + part.length])) cells += ",'";
        index += part.length;
      }
      if (index === passageEnd) {
        cells += ",'";
        passageEnd = -1;
      }
    } else if (isDigit(character)) {
      const [number, end] = numberToCells(run, index);
      cells += number;
      index = end;
    } else if (superscripts.includes(character) || subscripts.includes(character)) {
      const digits = superscripts.includes(character) ? superscripts : subscripts;
      cells += digits === superscripts ? '^#' : ';#';
      while (index < run.length && digits.includes(run[index])) cells += digitCells[digits.indexOf(run[index++])];
    } else {
      cells += character === ' ' ? ' ' : character === '&' ? '@&' : romanMarkCells[character];
      index += 1;
    }
  }
  return cells;
}

// Rules 29 and 33 to 35: whether the end of the English is marked.
function needsRomanEnd(run, rest) {
  if (/[\d⁰¹²³⁴-⁹₀-₉]$/.test(run)) return false;
  return !/^(?:[,:;―.?!…”’"')\]}」』〉》([{“‘]| +(?:\.\.|…|\d))/.test(rest);
}

// Straight quotation marks do not say whether they open or close.
function markQuotes(text) {
  let double = false;
  let single = false;
  return text.replace(/["'“”‘’]/g, (mark, index) => {
    const before = text[index - 1] ?? ' ';
    if (mark === '"') double = !double;
    if (mark === '"') return double ? '“' : '”';
    if (mark === '‘') single = true;
    if (mark === "'" && !single && !/[\p{L}\p{N}.?!…]/u.test(before) && /\S/.test(text[index + 1] ?? ' ') && /[^\n]'/.test(text.slice(index + 1))) {
      single = true;
      return '‘';
    }
    if (mark === "'" || mark === '’') {
      if (!single || (isLatin(before) && isLatin(text[index + 1]))) return "'";
      single = false;
      return '’';
    }
    return mark;
  });
}

// Rule 46: signs next to Hangul are set off by blanks. In a calculation, a hyphen is a minus.
function spaceOperators(text) {
  return text.replace(/[^\s“”‘’]+/g, (token) => {
    let result = /[=÷]/.test(token) && !/[A-Za-z]/.test(token) ? token.replace(/(?<=[\d)가-힣])-(?=[\d(가-힣])/g, '−') : token;
    if (/[가-힣][+−×÷=><][가-힣\d(]|[\d)][+−×÷=><][가-힣]{2}/.test(result)) result = result.replace(/(?<!×)([+−×÷=><])(?!×)/g, ' $1 ');
    return result;
  }).replace(/ {2,}(?=[+−×÷=><] )|(?<= [+−×÷=><]) {2,}/g, ' ');
}

// Units such as ㎏ and ㎡ are written with their letters.
const spellUnit = (unit) => {
  const letters = unit.normalize('NFKD').replace('⁄', '/').replace('μ', 'μ');
  return /^[A-Za-zμΩ/]+[23]?$/.test(letters) ? letters.replace(/[23]$/, (digit) => superscripts[digit]) : unit;
};

export function encodeBraille(input) {
  const source = input.normalize('NFC').replace(/\r\n?/g, '\n').replace(/[\u3371-\u33df]/g, spellUnit).replace(/_{2,}/g, '_');
  const text = spaceOperators(markQuotes([...source].map((character) => sameMarks.get(character) ?? character).join('')));
  const bothStars = text.includes('*') && text.includes('※');
  let cells = '';
  let index = 0;
  let inBrackets = false;
  // Rules 44 and 68: these letters would be read as digits or marks.
  const separateNumber = () => {
    const following = text[index] ?? '';
    if (isSyllable(following) && ('ㄴㄷㅁㅋㅌㅍㅎ'.includes(lettersOf(following)[0]) || following === '운')) cells += ' ';
  };
  while (index < text.length) {
    const character = text[index];
    const before = text[index - 1] ?? '';
    const next = text[index + 1] ?? '';

    if (character === '\n' || character === ' ') {
      cells += character;
      index += 1;
    } else if (isSyllable(character)) {
      wordPattern.lastIndex = index;
      const word = isSyllable(before) || isJamo(before) || /[A-Za-z0-9]/.test(before) ? null : wordPattern.exec(text)?.[0];
      if (word) {
        cells += wordCells[word];
        index += word.length;
      } else {
        cells += syllableToCells(character, next);
        index += 1;
      }
      if (needsSeparator(text[index - 1], text[index])) cells += '-';
    } else if (fractions.has(character)) {
      // Rule 47: the denominator comes first.
      const [top, bottom] = fractions.get(character);
      cells += `#${digitCells[bottom]}/#${digitCells[top]}`;
      index += 1;
      separateNumber();
    } else if (isDigit(character)) {
      let number;
      [number, index] = numberToCells(text, index);
      cells += number;
      separateNumber();
    } else if (isLatin(character)) {
      romanRun.lastIndex = index;
      const [run] = romanRun.exec(text);
      index += run.length;
      cells += `0${romanToCells(run)}${needsRomanEnd(run, text.slice(index)) ? '4' : ''}`;
      if (/[\d⁰¹²³⁴-⁹₀-₉]$/.test(run)) separateNumber();
    } else if (isJamo(character)) {
      const [run] = /^[ㄱ-ㅣ]+/.exec(text.slice(index));
      const attached = isSyllable(before) || inBrackets;
      for (const jamo of run) cells += (attached && !vowels.includes(jamo) ? '_' : '=') + jamoToCells(jamo);
      index += run.length;
    } else if (/^\.{2,}/.test(text.slice(index)) || character === '…') {
      const [dots] = /^(?:\.+|…+)/.exec(text.slice(index));
      cells += character === '…' ? ',,,' : dots.length === 2 ? '44' : '444';
      index += dots.length;
    } else if (bulletCells[character] && next === ' ' && (before === '' || before === '\n')) {
      cells += bulletCells[character];
      index += 1;
    } else if (/^(?:○+|×{2,}|△+|□+)/.test(text.slice(index))) {
      const [run] = /^(?:○+|×+|△+|□+)/.exec(text.slice(index));
      cells += `_${hiddenCells[character].repeat(run.length)}L`;
      index += run.length;
    } else if (character >= '①' && character <= '⑳') {
      cells += `#${[...String(character.charCodeAt(0) - 0x245f)].join('')}`;
      index += 1;
    } else if (/[㉠-㉻ⓐ-ⓩ]/.test(character)) {
      const inside = character.normalize('NFKC').replace(/[ᄀ-ᄒ]/g, (jamo) => initials[jamo.charCodeAt(0) - 0x1100]);
      cells += `7${isSyllable(inside) ? syllableToCells(inside) : isJamo(inside) ? `=${jamoToCells(inside)}` : `0${inside}`}7`;
      index += 1;
    } else if (character === "'" && isDigit(next) && !isLatin(before)) {
      // Rule 61.
      [cells, index] = [`${cells}#'`, index + 1];
      const [number, end] = numberToCells(text, index);
      cells += number.slice(1);
      index = end;
    } else if (superscripts.includes(character)) {
      cells += `^#${digitCells[superscripts.indexOf(character)]}`;
      index += 1;
      separateNumber();
    } else if (unitCells[character]) {
      const unit = text.startsWith('%p', index) && !isLatin(text[index + 2]) ? '%p' : character;
      cells += unitCells[unit];
      index += unit.length;
      if (isSyllable(text[index] ?? '')) cells += ' ';
    } else {
      const sign = character === "'" ? "'" : character === '※' && bothStars ? '_9' : markCells[character] ?? operatorCells[character] ?? arrowCells[character] ?? romanSymbolCells[character];
      if (!sign) throw brailleError('noBraille');
      cells += sign;
      index += 1;
      if (character === '[' || character === ']') inBrackets = character === '[';
    }
  }
  return toCells(cells);
}
