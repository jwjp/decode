import test from 'node:test';
import assert from 'node:assert/strict';
import { ascii85ToBytes, bytesToAscii85 } from './ascii85.js';
import { base58ToBytes, bytesToBase58 } from './base58.js';
import { decodeAscii85, decodeBase58, rot13 } from './decoders.js';
import { decodeMorse, encodeMorse } from './morse.js';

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
