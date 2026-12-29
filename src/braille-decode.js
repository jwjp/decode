// Reads Korean Braille. One cell can stand for several things, such as a period and the final consonant ㅍ,
// so the place of a cell and a list of real syllables decide. See braille.js for the rules.
import {
  arrowCells, brailleError, bulletCells, digitCells, finalCells, finals, fractions, greekCells, hiddenCells, initialCells, initials,
  isSyllable, markCells, rimeCells, romanMarkCells, romanSymbolCells, toAscii, toCells, unitCells, vowelCells, vowels, wordCells,
} from './braille.js';

const invert = (table) => Object.fromEntries(Object.entries(table).map(([character, cells]) => [cells, character]));
// Longer signs come first.
const bySize = (table) => Object.entries(table).sort(([, a], [, b]) => b.length - a.length);
const startOf = (list, text, index) => list.find(([, cells]) => cells && text.startsWith(cells, index));

const initialList = bySize(Object.fromEntries(initials.map((letter, index) => [letter, initialCells[index]])));
const vowelList = bySize(Object.fromEntries(vowels.map((letter, index) => [letter, vowelCells[index]])));
const finalList = bySize(Object.fromEntries(finals.map((letter, index) => [letter, finalCells[index]])));
const wordList = bySize(wordCells);
const unitList = bySize(unitCells);
const symbolList = bySize(romanSymbolCells);
const arrowList = bySize(arrowCells);
const rimes = invert(rimeCells);
const greekLetters = { ...invert(greekCells), '.S': 'σ' };
const romanMarks = invert(romanMarkCells);
const hidden = invert(hiddenCells);
const bullets = invert(bulletCells);
const jamoList = [['ㄸ', '99'], ['ㅃ', 'BB'], ['ㅆ', "''"], ['ㅉ', 'KK'], ...finalList.filter(([letter]) => letter !== 'ㅆ')];

const singleJamo = jamoList.filter(([, cells]) => cells.length === 1);

// Finals whose cells are also marks: the syllables that have them inside a word, and the words that end in them.
const doubtful = {
  ㅍ: { mark: '.', inside: '앞옆높깊짚덮엎갚숲잎싶겊릎늪섶닢랖붚읖톺', end: /(?:^|[^가-힣])(?:앞|옆|숲|잎|늪|짚)$|(?:눈|코|문|집|역|바로)앞$|(?:꽃|풀|나뭇|단풍|찻)잎$|무릎$|헝겊$/ },
  ㅌ: { mark: '?', inside: '같끝밑밭붙맡뱉겉곁짙흩팥솥얕옅홑낱샅뭍숱볕깥꼍돝릍앝읕홅', end: /끝$|바깥$|햇볕$|(?:^|[^가-힣])(?:밑|밭|곁|겉|솥|팥|뭍)$|(?:텃|꽃|풀|콩|보리)밭$|(?:발|코|턱)밑$/ },
  ㅋ: { mark: '!', inside: '엌녘읔', end: /[엌녘읔]$/ },
  ㅎ: { mark: '”', inside: '좋놓넣닿쌓낳땋찧빻렇떻랗갛맣멓얗옇읗겋뭏', end: /히읗$/ },
  ㄶ: { mark: '”', inside: '않많끊찮잖짢꼲쟎챦흖', end: /$^/ },
  ㅀ: { mark: '”', inside: '잃싫끓뚫꿇앓옳닳곯굻쓿', end: /$^/ },
  ㄾ: { mark: '?', inside: '핥훑', end: /$^/ },
  ㄿ: { mark: '.', inside: '읊', end: /$^/ },
};
// What may come right after the last mark of a word.
const WORD_END = /^(?: |\n|$|0'|0(?=[ \n4"]|$)|01|02|,0|;0|"0|7[12]|_\/|"(?=[ \n]|$)|"1|;2|--|@9|"9|[468](?=[ \n0"]|$))/;

const QUOTED = '좋놓넣쌓렇떻랗않많끊찮잖싫뚫끓옳꿇';

// Rules 44, 65, and 69 put a blank between a number and Hangul that is not in print.
const particles = '입니다|이었다|였다|이며|이고|이다|이라|이|에서|에는|에|의|은|는|을|를|가|으로|로|와|과|도|만|까지|부터|마다|보다|씩|째|간|당|들|쯤|치|이면|면|이나|짜리|차|생|대|말|초|등|다|나|인';
const afterNumber = new RegExp(`(?<![A-Za-z-][\\d.,]*)([\\d⁰¹²³⁴-⁹]) (?=(?:(?:킬로|밀리|퍼센트|페이지|페타|테라|메가|포기|마리|단계|달러|학년|만(?![약들일]))|(?:년|명|대|도|달|등|동|모|매|칸|컵|톤|통|판|평|편|필|호|회|항|행|하고|나|는|다|며|운)(?:${particles})?(?![가-힣])))`, 'g');
const afterUnit = new RegExp(`([%‰°℃℉′″]|[₩$€£¥][\\d,.]*|¢|%p) (?=(?:${particles})(?![가-힣]))`, 'g');

const compose = (initial, vowel, final = '') => String.fromCharCode(0xac00 + (initials.indexOf(initial) * 21 + vowels.indexOf(vowel)) * 28 + finals.indexOf(final));
// Long enough for every check of what came before.
const TAIL = 60;
const lastWord = (text) => /\S*$/.exec(text)[0];

export function decodeBraille(input) {
  const text = toAscii(input);
  const output = [];
  // The end of the output. Joining all of it for each cell would be slow.
  let recent = '';
  let index = 0;
  // The marks that are open, because an end mark can look like a letter.
  let open = [];
  const starts = (cells) => text.startsWith(cells, index);
  const add = (value, length) => {
    output.push(value);
    recent = (recent + value).slice(-TAIL);
    index += length;
  };
  // A cell that cannot be read stays as it is.
  const keep = () => add(toCells(text[index]), 1);
  const close = (mark) => {
    open = open.filter((item) => item !== mark);
  };

  // Returns the final consonant at a place, or '' if the cells there are a mark.
  function readFinal(initial, vowel, place, candidates = finalList) {
    for (const [final, cells] of candidates) {
      if (!cells || !text.startsWith(cells, place)) continue;
      const end = place + cells.length;
      const rest = text.slice(end, end + 8);
      if (final === 'ㅇ' && /^[12]/.test(rest) && (open.includes('〈') || open.includes('《'))) continue;
      if (final === 'ㄷ' && rest[0] === '9') continue;
      const doubt = doubtful[final];
      if (!doubt) return [final, end];
      const syllable = compose(initial, vowel, final);
      if (final === 'ㅌ' && /^['12]/.test(rest)) continue;
      if (final === 'ㅎ' && ((rest.startsWith("'") && open.includes('‘')) || /^[12]/.test(rest))) continue;
      if (final === 'ㅍ' && rest.startsWith('4')) continue;
      // In a quotation, 다” is more likely than 닿.
      if (doubt.mark === '”' && open.includes('“') && !QUOTED.includes(syllable)) continue;
      if (WORD_END.test(rest) || (rest[0] === '0' && open.includes('“')) ? doubt.end.test(lastWord(recent) + syllable) : doubt.inside.includes(syllable)) return [final, end];
    }
    return ['', place];
  }

  // Returns a syllable and where it ends, or null.
  function readSyllable(place) {
    if (text.startsWith('_S', place)) return ['것', place + 2];
    if (text.startsWith(',_S', place)) return ['껏', place + 3];
    const short = /^,?[$L]/.exec(text.slice(place, place + 2))?.[0];
    if (short) {
      const initial = { $: 'ㄱ', L: 'ㅅ', ',$': 'ㄲ', ',L': 'ㅆ' }[short];
      const [final, end] = readFinal(initial, 'ㅏ', place + short.length);
      return [compose(initial, 'ㅏ', final), end];
    }
    // A sign that could be ㅅ or a tense consonant is a tense one only when a vowel can follow it.
    for (const [initial, cells] of [...initialList, ['ㅇ', '']]) {
      if (!text.startsWith(cells, place)) continue;
      const start = place + cells.length;
      const cell = text[start];
      if (cell === ']' && 'ㅅㅆㅈㅉㅊ'.includes(initial)) return [compose(initial, 'ㅓ', 'ㅇ'), start + 1];
      if (rimes[cell]) {
        const [vowel, first] = rimes[cell];
        const joined = { ㄱ: ['ㄲ', 'ㄳ'], ㄴ: ['ㄵ', 'ㄶ'], ㄹ: ['ㄺ', 'ㄻ', 'ㄼ', 'ㄽ', 'ㄾ', 'ㄿ', 'ㅀ'] }[first];
        const rest = finalList.filter(([letter]) => joined?.includes(letter)).map(([letter, value]) => [letter, value.slice(1)]);
        const [final, end] = readFinal(initial, vowel, start + 1, rest);
        return [compose(initial, vowel, final || first), end];
      }
      // 났 and 녜 are written the same way. The common syllable of each pair is chosen.
      const isPast = cell === '/' && ['ㄴ', 'ㅈ', 'ㅉ', 'ㅌ', 'ㄸ', 'ㅃ'].includes(initial);
      const vowel = isPast ? undefined : startOf(vowelList, text, start);
      if (vowel) {
        const [final, end] = readFinal(initial, vowel[0], start + vowel[1].length);
        return [compose(initial, vowel[0], final), end];
      }
      if ('ㄴㄷㄸㅁㅂㅃㅈㅉㅋㅌㅍㅎ'.includes(initial)) {
        const [final, end] = readFinal(initial, 'ㅏ', start);
        return [compose(initial, 'ㅏ', final), end];
      }
    }
    return null;
  }

  function readNumber() {
    const [cells, first, digits] = /^#('?)((?:[A-J]|[14](?=[A-J]))+)/.exec(text.slice(index)) ?? [];
    if (!cells) return false;
    add(first + digits.replace(/./g, (cell) => (cell === '4' ? '.' : cell === '1' ? ',' : digitCells.indexOf(cell))), cells.length);
    return true;
  }

  // Reads English from its sign to its end.
  function readRoman() {
    index += 1;
    let capitals = '';
    while (index < text.length) {
      const rest = text.slice(index);
      if (rest.startsWith(",'") && capitals) {
        capitals = '';
        index += 2;
        continue;
      }
      if (/^;,*[A-Z]/.test(rest)) {
        index += 1;
        continue;
      }
      const capital = /^(,{1,3})(?=;?[A-Z.])/.exec(rest)?.[1];
      if (capital) {
        capitals = capital;
        index += capital.length;
        continue;
      }
      const letter = /^;?(\.[A-Z:?&]|[A-Z])/.exec(rest);
      if (letter && (letter[1].length === 1 || greekLetters[letter[1]])) {
        const value = greekLetters[letter[1]] ?? letter[1].toLowerCase();
        add(capitals ? value.toUpperCase() : value, letter[0].length);
        if (capitals === ',') capitals = '';
        continue;
      }
      if (capitals === ',,') capitals = '';
      const script = /^([;^])#([A-J]+)/.exec(rest);
      if (script) {
        const digits = script[1] === '^' ? '⁰¹²³⁴⁵⁶⁷⁸⁹' : '₀₁₂₃₄₅₆₇₈₉';
        add([...script[2]].map((cell) => digits[digitCells.indexOf(cell)]).join(''), script[0].length);
        if (!/^,{1,2}[A-Z]{1,3}(?:4|[;^]#)/.test(text.slice(index))) return;
        continue;
      }
      if (rest[0] === '#' && readNumber()) {
        const next = text.slice(index);
        // More English can follow, as in H2O and MP4 Player. Otherwise a number ends it.
        if (/^(?:,{1,2}[A-Z]{1,3}4(?![A-Z]*4)|;[A-J]|(?:MS|KG|KM|CM|MM|GB|MB|KB|TB|HZ|PX)4| (?:,,[A-Z]+|,[A-Z]{4,})4|[1@]|\.-)/.test(next)) continue;
        return;
      }
      if (rest[0] === '4') {
        // In an address, a period stands between names.
        const label = lastWord(recent);
        const address = /(?:^|\/)www$|@[\w-]+$|\.(?:co|or|go|ac|re|ne)$|:\/\/[\w-]+$/i.test(label) || /^4(?:[A-Z0-9-]{2,}4(?:KR|JP|UK)|JS|MD|PNG|JPG|TXT|EXE|COM|NET|ORG|HTML|CSS|JSON|PDF|ZIP|PHP)(?=4|[ \n"0]|,0|;0|$)|^4(?:IO|COM|NET|ORG|KR)_\//.test(rest);
        if (address && /^4[A-Z][A-Z0-9-]*(?:4|_\/)/.test(rest)) {
          add('.', 1);
          continue;
        }
        if (rest.startsWith('444')) return;
        // Before a closing mark only a period is written.
        if (/^4(?:0|,0|;0)/.test(rest)) return;
        index += 1;
        return;
      }
      if (rest[0] === ' ' && /^ [,;]{0,4}[A-Z.#]/.test(rest)) {
        add(' ', 1);
        continue;
      }
      if (rest.startsWith('@&')) {
        add('&', 2);
        continue;
      }
      const mark = ['_/', '@A', '.-', '"6', '_?'].find((cells) => rest.startsWith(cells)) ?? (/^(?:[13] ?|[-'])(?=[,;]*[A-Z#])|^3(?=_\/)/.test(rest) ? rest[0] : null);
      if (!mark || (rest[0] === '-' && rest[1] === '-')) return;
      add(romanMarks[mark], mark.length);
    }
  }

  const pairs = [["8'", '('], ['81', '{'], ['82', '['], ['"8', '「'], [';8', '『'], ['"7', '〈'], [';7', '《'], [',8', '‘']];
  const ends = [["0'", '’', '‘'], [',0', ')'], ['"0', '}'], [';0', ']'], ['01', '」'], ['02', '』'], ['71', '〉', '〈'], ['72', '》', '《']];
  const marks = { ...invert(markCells), '"9': '*' };
  const simple = [',,,', '_/', '_?', '_-', '_*', '_\\', '"1', '"2', '"9', ';2', '--', '@9', '@A', '@5', ",'"].map((cells) => [marks[cells], cells]);

  while (index < text.length) {
    const cell = text[index];
    const before = recent.at(-1) ?? '\n';
    const wordStart = /[\s“‘([{「『〈《*=]/.test(before);
    const rest = text.slice(index);
    let match;

    if (cell === ' ' || cell === '\n') add(cell, 1);
    else if (cell === '#') {
      match = /^#([A-J])\/#([A-J])(?![A-J])/.exec(rest);
      const sign = match && [...fractions].find(([, [top, bottom]]) => digitCells[top] === match[2] && digitCells[bottom] === match[1]);
      const circled = /^#([0-9]{1,2})/.exec(rest);
      if (sign) add(sign[0], match[0].length);
      else if (circled && circled[1] >= 1 && circled[1] <= 20) add(String.fromCharCode(0x245f + Number(circled[1])), circled[0].length);
      else if (!readNumber()) keep();
    } else if (cell === '0' && (match = startOf(unitList, text, index)) && (match[1][1] === '@' || (/\d ?$/.test(recent) && /^(?:[ \n4"68_]|,0|0|$)/.test(rest.slice(match[1].length))))) {
      add(match[0], match[1].length);
    } else if (cell === '0' && (match = startOf(symbolList, text, index))) add(match[0], match[1].length);
    else if ((match = ends.find(([cells, mark, opening]) => starts(cells) && (!opening || open.includes(opening)) && !(cells[0] === '0' && /[A-Z]/.test(rest[2] ?? '') && wordStart)))) {
      add(match[1], match[0].length);
      close(match[2]);
    } else if (cell === '0' && open.includes('“') && !wordStart) {
      add('”', 1);
      close('“');
    } else if (starts('00')) add('〃', 2);
    else if (cell === '0') readRoman();
    else if ((match = pairs.find(([cells]) => starts(cells)))) {
      add(match[1], 2);
      open.push(match[1]);
    } else if (cell === '8') {
      if (wordStart && /^8[^ \n]/.test(rest)) {
        add('“', 1);
        open.push('“');
      } else add('?', 1);
    } else if (cell === '4') {
      const [dots] = /^4+/.exec(rest);
      add('.'.repeat(dots.length), dots.length);
    } else if (cell === 'A' && !isSyllable(before) && (match = startOf(wordList, text, index))) add(match[0], match[1].length);
    else if (/\s/.test(before) && (match = /^(3O|\[3O|\[3|;3O)(?=[ \n]|$)/.exec(rest))) add(arrowList.find(([, cells]) => cells === match[1])[0], match[1].length);
    else if (before === '\n' && (match = /^(_[074+])(?= )/.exec(rest))) add(bullets[match[1]], 2);
    else if ((match = /^_(0+|X+|\++|7+)L/.exec(rest))) add(hidden[match[1][0]].repeat(match[1].length), match[0].length);
    else if ((match = /^(33|55|99|\/\/)|^[59]/.exec(rest) ?? (/\d ?$/.test(recent) ? /^\*(?= ?#)/.exec(rest) : /\) $/.test(recent) ? /^\*(?= )/.exec(rest) : null)) && !(match[0] === '//' && wordStart)) {
      add({ 33: '=', 55: '>', 99: '<', '//': '÷', 5: '+', 9: '−', '*': '×' }[match[0]], match[0].length);
    } else if ((match = startOf(simple, text, index)) && !starts('_S')) add(match[0], match[1].length);
    else if (cell === '=' && (/[ㄱ-ㅣ], ?$/.test(recent) || !/^=(?:<1|O[^ \n0"4=])/.test(rest)) && (match = startOf(/^=[13][048](?: |\n|$)/.test(rest) ? singleJamo : jamoList, text, index + 1) ?? startOf(vowelList, text, index + 1))) add(match[0], 1 + match[1].length);
    else if (cell === '_' && !starts('_S') && (match = startOf(jamoList, text, index + 1))) add(match[0], 1 + match[1].length);
    else if (cell === '7' && (match = /^7(0[A-Z]|=[^7]+|[^7 ]{1,2})7/.exec(rest))) {
      const inside = match[1];
      const jamo = jamoList.find(([, cells]) => inside === `=${cells}`)?.[0];
      const syllable = '가나다라마바사아자차카타파하'[['$', 'C', 'I', '"<', 'E', '^', 'L', '<', '.', ';<', 'F', 'H', 'D', 'J'].indexOf(inside)];
      const value = inside[0] === '0' ? String.fromCharCode(0x24d0 + inside.charCodeAt(1) - 65)
        : jamo ? String.fromCharCode(0x3260 + 'ㄱㄴㄷㄹㅁㅂㅅㅇㅈㅊㅋㅌㅍㅎ'.indexOf(jamo))
          : syllable && String.fromCharCode(0x326e + '가나다라마바사아자차카타파하'.indexOf(syllable));
      if (value) add(value, match[0].length);
      else keep();
    } else if (cell === '-') {
      // Rules 11 and 12: this mark only keeps two vowels apart.
      const apart = isSyllable(before) && (before.charCodeAt(0) - 0xac00) % 28 === 0 && /^-[/R]/.test(rest);
      add(apart ? '' : '-', 1);
    } else if ((match = readSyllable(index))) {
      add(match[0], match[1] - index);
    } else if (/["6']/.test(cell)) add({ '"': ',', 6: '!', "'": '’' }[cell], 1);
    else if ((match = /^\^#([A-J]+)/.exec(rest))) add([...match[1]].map((digit) => '⁰¹²³⁴⁵⁶⁷⁸⁹'[digitCells.indexOf(digit)]).join(''), match[0].length);
    else keep();
  }
  const result = output.join('');
  if (!/[^\s\u2800-\u28ff]/.test(result)) throw brailleError('invalidBraille');

  return result.replace(afterNumber, '$1').replace(afterUnit, '$1');
}
