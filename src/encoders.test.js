import test from 'node:test';
import assert from 'node:assert/strict';
import { byteEncoders, encoders } from './encoders.js';
import { decoders } from './decoders.js';

test('encoding matches each supported text format', () => {
  assert.equal(encoders.url('한 글 &'), '%ED%95%9C+%EA%B8%80+%26');
  assert.equal(encoders.unicode('한\\\n😀'), '\\uD55C\\u005C\\u000A\\u{1F600}');
  assert.equal(encoders.base64('한글'), '7ZWc6riA');
  assert.equal(encoders.html(`<a title="it's & fine">`), '&lt;a title=&quot;it&#39;s &amp; fine&quot;&gt;');
  assert.equal(encoders.hex('한'), 'ED 95 9C');
  assert.equal(encoders.binary('Hi'), '01001000 01101001');
  assert.equal(encoders.json('Hello\n한글'), '"Hello\\n한글"');
});

test('URL and Base64 options', () => {
  assert.equal(encoders.url('a b+c', { spaceAsPlus: false }), 'a%20b%2Bc');
  assert.equal(encoders.base64('🚀', { urlSafe: true }), '8J-agA');
  assert.equal(encoders.base64('🚀'), '8J+agA==');
});

test('files are encoded byte for byte', () => {
  const bytes = Uint8Array.of(0xff, 0x00, 0x0d, 0x0a);
  assert.equal(byteEncoders.base64(bytes, { urlSafe: true }), '_wANCg');
  assert.equal(byteEncoders.hex(bytes), 'FF 00 0D 0A');
  assert.equal(byteEncoders.binary(bytes.subarray(0, 2)), '11111111 00000000');
});

test('encoded text decodes back to the original, including Unicode and controls', () => {
  const original = '한 글 😀 & < > " \' \\ \\u0041\n';
  for (const format of Object.keys(encoders).filter((format) => !['html', 'punycode', 'morse', 'braille'].includes(format))) {
    assert.equal(decoders[format](encoders[format](original)), original, format);
  }
});

test('Unicode and byte options', () => {
  assert.equal(encoders.unicode('한👋', { surrogatePairs: true }), '\\uD55C\\uD83D\\uDC4B');
  assert.equal(encoders.hex('한', { separateBytes: false }), 'ED959C');
  assert.equal(encoders.binary('Hi', { separateBytes: false }), '0100100001101001');
  assert.equal(byteEncoders.hex(Uint8Array.of(1, 255), { separateBytes: false }), '01FF');
});

test('quoted-printable encoding follows the line rules', () => {
  const encode = encoders['quoted-printable'];
  assert.equal(encode('a=b é'), 'a=3Db =C3=A9');
  assert.equal(encode('end \nnext\t\r\n'), 'end=20\nnext=09\r\n');
  assert.equal(encode('a'.repeat(76)), 'a'.repeat(76));
  assert.equal(encode('a'.repeat(77)), `${'a'.repeat(75)}=\r\naa`);
  const long = '한글 👋 text '.repeat(40);
  assert.ok(encode(long).split('\r\n').every((line) => line.length <= 76));
  assert.equal(decoders['quoted-printable'](encode(long)), long);
});

test('email subjects become encoded words that split between characters', () => {
  const encode = (text) => encoders['quoted-printable'](text, { emailHeader: true });
  assert.equal(encode('plain ASCII'), 'plain ASCII');
  assert.equal(encode('한글'), '=?UTF-8?B?7ZWc6riA?=');
  const long = '안내 메일 👋 '.repeat(20);
  const words = encode(long).split('\r\n ');
  assert.ok(words.length > 1 && words.every((word) => word.length <= 75));
  for (const word of words) assert.ok(long.includes(decoders['quoted-printable'](word)));
  assert.equal(decoders['quoted-printable'](encode(long)), long);
});

test('Punycode encoding changes only the domain name', () => {
  const encode = encoders.punycode;
  assert.equal(encode('한글.kr'), 'xn--bj0bj06e.kr');
  assert.equal(encode('https://me@BÜCHER.example:8080/책?q=책'), 'https://me@xn--bcher-kva.example:8080/책?q=책');
  assert.equal(encode('홍길동@한글.kr\r\nexample.com\nmailto:a@한글.kr'), '홍길동@xn--bj0bj06e.kr\r\nexample.com\nmailto:a@xn--bj0bj06e.kr');
  assert.equal(encode('https://example.com/경로'), 'https://example.com/경로');
  assert.throws(() => encode('안녕 세계'), { code: 'invalidDomain' });
});

test('Base32 of every length matches another implementation', () => {
  // Made with Python's base64 module.
  const cases = [
    ['79', 'PE======'],
    ['42bd', 'IK6Q===='],
    ['f22106', '6IQQM==='],
    ['f0847762', '6CCHOYQ='],
    ['f0f3cb4d76', '6DZ4WTLW'],
    ['4dc707205115', 'JXDQOICRCU======'],
    ['9a0f89f2c6daca', 'TIHYT4WG3LFA===='],
    ['e344bb311245fd6f', '4NCLWMISIX6W6==='],
    ['84df9ad7c5b3d076ac', 'QTPZVV6FWPIHNLA='],
    ['0e8f53a7356c88913f20', 'B2HVHJZVNSEJCPZA'],
    ['f6f72db022d24d0a96dad4', '633S3MBC2JGQVFW22Q======'],
  ];
  for (const [hex, base32] of cases) {
    const bytes = Uint8Array.from(hex.match(/../g), (pair) => Number.parseInt(pair, 16));
    assert.equal(byteEncoders.base32(bytes), base32);
    let decoded;
    try {
      decoded = Buffer.from(decoders.base32(base32));
    } catch (error) {
      // Random bytes are rarely text, but the error has them.
      decoded = Buffer.from(error.bytes);
    }
    assert.equal(decoded.toString('hex'), hex);
  }
  assert.equal(decoders.base32('jbsw y3dp-ee'), 'Hello!');
  for (const bad of ['', 'A', 'ABC', 'JBSWY3D1', 'AB=C']) assert.throws(() => decoders.base32(bad), { code: 'invalidBase32' }, bad);
});
