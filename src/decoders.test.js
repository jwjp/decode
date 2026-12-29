import test from 'node:test';
import assert from 'node:assert/strict';
import {
  charsets, decodeBase64, decodeBinary, decodeHex, decodeJsonString, decodeJwt, decodePunycode, decodeQuotedPrintable, decodeUnicode, decodeUrl,
} from './decoders.js';

test('URL decoding: UTF-8, plus signs, and invalid percent escapes', () => {
  assert.equal(decodeUrl('%ED%95%9C+%EA%B8%80'), '한 글');
  assert.throws(() => decodeUrl('%ZZ'), { code: 'invalidUrl' });
  assert.throws(() => decodeUrl('%ED%95%9'), { code: 'invalidUrl' });
});

test('URL decoding: literal percent signs and optional plus handling', () => {
  assert.equal(decodeUrl('100% sure %ED%95%9C 50%'), '100% sure 한 50%');
  assert.equal(decodeUrl('a+b%2Bc', { plusAsSpace: false }), 'a+b+c');
  assert.equal(decodeUrl('a+b%2Bc'), 'a b+c');
});

test('bytes that are not UTF-8 are attached to the error', () => {
  const hasBytes = (...bytes) => (error) => {
    assert.equal(error.code, 'invalidText');
    assert.deepEqual([...error.bytes], bytes);
    return true;
  };
  assert.throws(() => decodeUrl('a%C7%D1'), hasBytes(0x61, 0xc7, 0xd1));
  assert.throws(() => decodeBase64('iVBORw=='), hasBytes(0x89, 0x50, 0x4e, 0x47));
  assert.throws(() => decodeHex('c7 D1'), hasBytes(0xc7, 0xd1));
});

test('bytes can be read in another text encoding', () => {
  const charset = 'euc-kr';
  assert.equal(decodeUrl('%C7%D1+%B1%DB', { charset }), '한 글');
  assert.equal(decodeUrl('한%C7%D1', { charset }), '한한');
  assert.equal(decodeUrl('%8CA', { charset }), new TextDecoder(charset).decode(Uint8Array.of(0x8c, 0x41)));
  assert.equal(decodeBase64('x9Gx2w==', { charset }), '한글');
  assert.equal(decodeHex('C7 D1', { charset }), '한');
  assert.equal(decodeBinary('11000111 11010001', { charset }), '한');
  assert.equal(decodeHex('83 65', { charset: 'shift_jis' }), 'テ');
  assert.throws(() => decodeHex('FF FF', { charset }), { code: 'invalidText' });
  for (const name of charsets) assert.equal(new TextDecoder(name).encoding, name);
});

test('a leading BOM is kept', () => {
  assert.equal(decodeHex('EF BB BF 48 69'), '\uFEFFHi');
  assert.equal(decodeBase64('77u/SGk='), '\uFEFFHi');
});

test('Base64 data URLs', () => {
  assert.equal(decodeBase64('data:text/plain;charset=utf-8;base64,SGVsbG8='), 'Hello');
  assert.throws(() => decodeBase64('data:text/plain,Hello'), { code: 'invalidBase64' });
});

test('Unicode decoding: BMP, surrogate pairs, and code points', () => {
  assert.equal(decodeUnicode('\\uD55C\\uAE00 \\uD83D\\uDE00 \\u{1F44B}'), '한글 😀 👋');
  assert.throws(() => decodeUnicode('\\u{110000}'), { code: 'invalidCodePoint' });
  assert.throws(() => decodeUnicode('\\uD83D'), { code: 'unpairedSurrogate' });
});

test('Unicode decoding: decoded backslashes are not decoded again', () => {
  assert.equal(decodeUnicode('\\u{5C}u0041'), '\\u0041');
  assert.equal(decodeUnicode('\\u{5C}x41'), '\\x41');
  assert.equal(decodeUnicode('\\u005Cu0041'), '\\u0041');
  assert.equal(decodeUnicode('\\x5Cu0041'), '\\u0041');
});

test('Unicode decoding: long escape sequences', () => {
  const count = 300000;
  assert.equal(decodeUnicode('\\u0041'.repeat(count)), 'A'.repeat(count));
  assert.equal(decodeUnicode('\\uD83D\\uDE00'.repeat(count)), '😀'.repeat(count));
});

test('Base64 and Base64URL decoding: UTF-8 and invalid input', () => {
  assert.equal(decodeBase64('7ZWc6riA'), '한글');
  assert.equal(decodeBase64('8J-agA'), '🚀');
  assert.throws(() => decodeBase64('%%%'), { code: 'invalidBase64' });
  assert.throws(() => decodeBase64('//8='), { code: 'invalidText' });
});

test('Hex and binary decoding: UTF-8 bytes', () => {
  assert.equal(decodeHex('0xED 0x95 0x9C'), '한');
  assert.equal(decodeBinary('11101101 10010101 10011100'), '한');
  assert.throws(() => decodeHex('ABC'), { code: 'invalidHex' });
  assert.throws(() => decodeBinary('101'), { code: 'invalidBinary' });
});

test('Hex decoding: each separated value is its own byte', () => {
  assert.equal(decodeHex('0x4,0x5'), '\x04\x05');
  assert.equal(decodeHex('0x48, 0x69, 0xA'), 'Hi\n');
  assert.equal(decodeHex('0x 48 69'), 'Hi');
  assert.throws(() => decodeHex('48 65 6'), { code: 'invalidHex' });
  assert.throws(() => decodeHex('4 8 6 5'), { code: 'invalidHex' });
  assert.throws(() => decodeHex('48 0x'), { code: 'invalidHex' });
  assert.equal(decodeHex('4865 6C6C6F'), 'Hello');
  assert.equal(decodeHex('48656\r\nC6C6F\r\n'), 'Hello');
  assert.throws(() => decodeHex('0x486,0x56C'), { code: 'invalidHex' });
  assert.throws(() => decodeHex(' '), { code: 'invalidHex' });
});

test('Hex decoding: dumps and code arrays', () => {
  assert.equal(decodeHex('{0x48, 0x69}'), 'Hi');
  assert.equal(decodeHex('"\\x48\\x69"'), 'Hi');
  assert.equal(decodeHex('00000000: 4865 6c6c 6f20 776f 726c 6421 2061 6263  Hello world! abc\n00000010: 6465                                     de\n'), 'Hello world! abcde');
  assert.equal(decodeHex('00000000  48 65 6c 6c 6f 20 77 6f  72 6c 64                 |Hello world|\n0000000b\n'), 'Hello world');
  assert.equal(decodeHex('0x0000:  4865 6c6c 6f  Hello'), 'Hello');
  // This is data, not an offset.
  assert.equal(decodeHex('4865: 6c6c'), 'Hell');
  // hexdump writes * for repeated lines, whose bytes are not known here.
  assert.throws(() => decodeHex('00000000  41 41  |AA|\n*\n00000020\n'), { code: 'invalidHex' });
});

test('Binary decoding: prefixes, separators, and 7-bit groups', () => {
  assert.equal(decodeBinary('0b01001000, 0b1101001'), 'Hi');
  assert.equal(decodeBinary('01001000_01101001'), 'Hi');
  assert.equal(decodeBinary('0b0100_1000 0b110_1001'), 'Hi');
  assert.equal(decodeBinary('0100 1000'), 'H');
  assert.equal(decodeBinary([...'Hello wo'].map((c) => c.charCodeAt(0).toString(2).padStart(7, '0')).join(' ')), 'Hello wo');
  assert.throws(() => decodeBinary('0b101010101'), { code: 'invalidBinary' });
});

test('Base64, Unicode, and JSON strings in the forms people paste', () => {
  assert.equal(decodeBase64('SGVsbG8%3D'), 'Hello');
  assert.equal(decodeBase64('8J%2BagA%3d%3D'), '🚀');
  assert.equal(decodeUnicode('U+AC00, U+1F44B'), '가, 👋');
  assert.equal(decodeUnicode('%uD55C%20%uAE00%21'), '한 글!');
  assert.equal(decodeUnicode('\\u0041 U+AC00 %uAC00'), 'A U+AC00 %uAC00');
  assert.equal(decodeJsonString('{\\"a\\":1}'), '{"a":1}');
  assert.throws(() => decodeJsonString('hello'), { code: 'invalidJsonString' });
});

test('JSON string and token decoding', () => {
  assert.equal(decodeJsonString('"Hello\\nworld"'), 'Hello\nworld');
  assert.throws(() => decodeJsonString('{"a":1}'), { code: 'invalidJsonString' });
  const token = 'eyJhbGciOiJub25lIiwidHlwIjoiSldUIn0.eyJzdWIiOiIxMjM0NTY3ODkwIiwibmFtZSI6IkphbmUgRG9lIn0.';
  assert.match(decodeJwt(token), /"name": "Jane Doe"/);
  assert.deepEqual(JSON.parse(decodeJwt('eyJmb28iOiJiYXIifQ.c2lnbmF0dXJl')), { foo: 'bar' });
  assert.throws(() => decodeJwt('bad.token'), { code: 'invalidTokenJson' });
  assert.throws(() => decodeJwt('one'), { code: 'invalidTokenParts' });
  assert.equal(decodeJwt(`Bearer ${token}`), decodeJwt(token));
  assert.equal(decodeJwt(`Authorization: Bearer ${token}`), decodeJwt(token));
});

test('token JSON keeps exact numbers and matches JSON.stringify formatting', () => {
  const toToken = (json) => `${Buffer.from(json).toString('base64url')}.x`;
  assert.equal(decodeJwt(toToken('{"id":12345678901234567890,"n":1.0}')), '{\n  "id": 12345678901234567890,\n  "n": 1.0\n}');
  const value = { text: 'a"b\\c{[,:]}\n한', empty: {}, list: [], nested: [1, { ok: true, none: null }, [-2.5]] };
  assert.equal(decodeJwt(toToken(JSON.stringify(value))), JSON.stringify(value, null, 2));
  assert.equal(decodeJwt(toToken('{"a":"\\uD55C"}')), '{\n  "a": "한"\n}');
  assert.equal(decodeJwt(toToken('{ }')), '{}');
});

test('quoted-printable bodies', () => {
  assert.equal(decodeQuotedPrintable('Caf=C3=A9 =3D 100=\r\n% a=b'), 'Café = 100% a=b');
  assert.equal(decodeQuotedPrintable('soft =  \nbreak='), 'soft break');
  assert.equal(decodeQuotedPrintable('=ed=95=9c'), '한');
  assert.equal(decodeQuotedPrintable('=C7=D1 글', { charset: 'euc-kr' }), '한 글');
  assert.throws(() => decodeQuotedPrintable('=C7=D1'), { code: 'invalidText' });
});

test('encoded words of email headers', () => {
  assert.equal(decodeQuotedPrintable('Subject: Re: =?UTF-8?Q?Caf=C3=A9_menu?= <a@b.c>'), 'Subject: Re: Café menu <a@b.c>');
  assert.equal(decodeQuotedPrintable('=?EUC-KR?B?x9E=?= =?ks_c_5601-1987?B?sdvH?=\r\n =?euc-kr?Q?=D1?='), '한글한');
  // A character may be split between words.
  assert.equal(decodeQuotedPrintable('=?utf-8?B?7ZU=?=\r\n\t=?utf-8*ko?Q?=9C?= x'), '한 x');
  assert.equal(decodeQuotedPrintable('=?utf-8?Q??=a'), 'a');
  assert.throws(() => decodeQuotedPrintable('=?nope?B?YQ==?='), { code: 'unknownCharset' });
});

test('Punycode decoding', () => {
  assert.equal(decodePunycode('https://www.xn--bj0bj06e.kr/xn, me@XN--BCHER-KVA.example'), 'https://www.한글.kr/xn, me@bücher.example');
  assert.equal(decodePunycode('example.com'), 'example.com');
  // From RFC 3492.
  assert.equal(decodePunycode('xn--ihqwcrb4cv8a8dqg056pqjye'), '他们为什么不说中文');
  assert.equal(decodePunycode('xn--MajiKoi5-783gue6qz075azm5e'), 'majiでkoiする5秒前');
  for (const input of ['xn--', 'xn--a', 'xn--abc-', 'xn--99999999', `xn--${'9'.repeat(300)}`]) {
    assert.throws(() => decodePunycode(input), { code: 'invalidPunycode' }, input);
  }
});
