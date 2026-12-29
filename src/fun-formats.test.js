import test from 'node:test';
import assert from 'node:assert/strict';
import { ascii85ToBytes, bytesToAscii85 } from './ascii85.js';
import { base58ToBytes, bytesToBase58 } from './base58.js';
import { decodeAscii85, decodeBase58, rot13 } from './decoders.js';
import { inspectCharacters } from './characters.js';
import { copy } from './content.js';
import { decodeMorse, encodeMorse } from './morse.js';
import { morseSignals } from './morse-sound.js';

test('Base58 and Ascii85 match other implementations', () => {
  // Made with Python: base64.a85encode, and integer arithmetic for Base58.
  const cases = [
    ['82', '3F', '<~Jc~>'],
    ['b70e', 'Evy', '<~[gi~>'],
    ['ee7f1a', '2P7Hb', '<~mXH,~>'],
    ['000000005039bef0', '111133wQXR', '<~z:cZ8Z~>'],
    ['7ec2347f06', 'FJTtpMj', '<~I_mpk"o~>'],
    ['000000006ed08f5dc7512447', '1111KY3PsaN6pwx', '<~zDU=GMa&+*P~>'],
    ['00000000e3404300026b6e545594a06568', '1111KvqVrQugh7qRoUdFwd', '<~zj$5s3!c)[Q<Ks.fBE~>'],
    ['5d64c4980bb8d4544a8721a99a01ad219eb59cf6a1', '6k6BUx2ZURi3WSw2zsyFJYUA21qNp', '<~?"Cm@$b4\\c8r"RhRK9N6T!b*^T`~>'],
    ['5ef6f15a1d830bb7ce09d6bbc004e7175c643c7decb0b580ec37bc9712dd2e6aaeb9', '39Wrnxto6eUU6ZR46muN1WEvqo7egxVsA79sXnvtX7esbzg', '<~?M<nm*J4a/c3`(6^]`g:>\\#sFm\'*mJlo2SD\'&>0TY.4~>'],
  ];
  for (const [hex, base58, ascii85] of cases) {
    const bytes = Uint8Array.from(hex.match(/../g), (pair) => Number.parseInt(pair, 16));
    assert.equal(bytesToBase58(bytes), base58);
    assert.deepEqual(base58ToBytes(base58), bytes);
    assert.equal(bytesToAscii85(bytes), ascii85);
    assert.deepEqual(ascii85ToBytes(ascii85), bytes);
  }
  assert.throws(() => decodeBase58('0OIl'), { code: 'invalidBase58' });
  assert.throws(() => decodeBase58('2'.repeat(10_001)), { code: 'base58TooLong' });
  for (const bad of ['<~a~>', 'abc~', 'uuuuu', 'vvvvv']) assert.throws(() => decodeAscii85(bad), { code: 'invalidAscii85' }, bad);
});

test('international Morse code', () => {
  assert.equal(encodeMorse('SOS, e-mail\nOK'), '... --- ... --..-- / . -....- -- .- .. .-..\n--- -.-');
  assert.equal(decodeMorse('··· −−− ···   . | -'), 'SOS E T');
  const text = 'THE QUICK BROWN FOX 0123456789 .,?\'!/()&:;=+-_"$@';
  assert.equal(decodeMorse(encodeMorse(text.toLowerCase())), text);
  assert.throws(() => encodeMorse('👋'), { code: 'noMorseCode' });
  assert.throws(() => encodeMorse('constructor é'), { code: 'noMorseCode' });
  assert.throws(() => decodeMorse('........'), { code: 'invalidMorse' });
});

test('Korean Morse code', () => {
  const read = (code) => decodeMorse(code, { koreanMorse: true });
  assert.equal(encodeMorse('안녕'), '-.- . ..-. ..-. ... -.-');
  for (const text of ['안녕하세요 세계', '모스 부호', '값이 없다', '괜찮아', '의외로 쉬워요', '얘기 예의', '까치', '있어요', '닭', '전화 010-1234']) {
    assert.equal(read(encodeMorse(text)), text);
  }
  // The code cannot tell these apart.
  assert.equal(read(encodeMorse('학교')), '하꾜');
  assert.equal(read(encodeMorse('ㅋㅋㅋ ㅠㅠ')), 'ㅋㅋㅋ ㅠㅠ');
});

test('ROT13 is its own inverse', () => {
  assert.equal(rot13('Hello, Zoo 한글!'), 'Uryyb, Mbb 한글!');
  assert.equal(rot13(rot13('AZaz[`{@')), 'AZaz[`{@');
});

test('Morse sound follows the standard timing', () => {
  // Signals of a letter are 1 apart, letters 3, and words 7.
  const times = (code) => morseSignals(code).map(({ start, length }) => [start, length]);
  assert.deepEqual(times('.- . / -'), [[0, 1], [2, 3], [8, 1], [16, 3]]);
  assert.deepEqual(times('·−\n.'), [[0, 1], [2, 3], [12, 1]]);
  assert.equal(times('. '.repeat(6000)).length, 5000);
});

test('characters are split into code points and bytes', () => {
  const { characters, hidden, more } = inspectCharacters('한👨‍👩‍👧\r\n👍🏽');
  assert.deepEqual(characters.map(({ text }) => text), ['한', '👨‍👩‍👧', '\r\n', '👍🏽']);
  assert.deepEqual([characters[0].parts[0].code, characters[0].parts[0].bytes], ['U+D55C', 'ED 95 9C']);
  assert.deepEqual(characters[1].parts.map(({ code }) => code), ['U+1F468', 'U+200D', 'U+1F469', 'U+200D', 'U+1F467']);
  assert.equal(characters[3].parts[1].name, 'skinTone');
  assert.deepEqual([hidden, more], [0, false]);
  // Decomposed Hangul looks like one character.
  assert.equal(inspectCharacters('한'.normalize('NFD')).characters[0].parts.length, 3);
});

test('characters that cannot be seen are counted and named', () => {
  const samples = '\u200b\u00a0\u2060\ufeff\u202e\u3164\u3000\u0007\u2003\u00ad\u200e\ud800';
  const { characters, hidden } = inspectCharacters(`a b${samples}`);
  assert.equal(hidden, samples.length);
  for (const { parts } of characters) for (const { name } of parts) {
    if (name) for (const language of ['en', 'ko']) assert.ok(copy[language].characterNames[name], name);
  }
  assert.equal(characters.at(-1).parts[0].bytes, '');
});

test('only the start of long text is split', () => {
  assert.deepEqual([inspectCharacters('a'.repeat(201)).characters.length, inspectCharacters('a'.repeat(201)).more], [200, true]);
  assert.equal(inspectCharacters('a'.repeat(200)).more, false);
  const stacked = inspectCharacters(`a${'\u0301'.repeat(100_000)}`);
  assert.ok(stacked.more && stacked.characters[0].parts.length <= 2000);
  const emoji = inspectCharacters(`a${'👨‍👩‍👧'.repeat(1000)}`);
  assert.ok(emoji.characters.every(({ parts }) => parts.every(({ name }) => name !== 'halfPair')));
});
