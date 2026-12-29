import test from 'node:test';
import assert from 'node:assert/strict';
import { detectFormats } from './detect.js';
import { encoders } from './encoders.js';

test('detection ranks the right format first', () => {
  const cases = {
    jwt: ['eyJhbGciOiJub25lIn0.eyJzdWIiOiIxIn0.', 'Bearer eyJhbGciOiJub25lIn0.eyJzdWIiOiIxIn0.x'],
    json: ['"Hello\\nworld"', '"\\uD55C"', '{\\"a\\":\\"\\uD55C\\"}'],
    binary: ['01001000 01101001', '0100100001101001'],
    unicode: ['\\uD55C\\uAE00', 'caf\\xe9', '\\u{1F44B}', 'U+AC00', '%uD55C%20'],
    html: ['&lt;b&gt;', 'a &#39;b&#x27;'],
    url: ['%ED%95%9C+%EA%B8%80', 'https://a.com/?q=%20b', '%C7%D1%B1%DB', '100% of %41'],
    hex: ['48 65 6C 6C 6F', '48656C6C6F', '0x48,0x69,0x21', '\\xED\\x95\\x9C'],
    'quoted-printable': ['Re: =?UTF-8?B?7ZWc?=', 'Caf=C3=A9', '=C7=D1=B1=DB', '<a href=3D"x">'],
    punycode: ['xn--bj0bj06e.kr', 'https://xn--bj0bj06e.kr/%ED%95%9C'],
    base32: ['JBSWY3DPFQQHO33SNRSCC===', 'JBSWY3DPEB3W64TMMQQGC3TE'],
    morse: ['... --- ...', '−− ·', '.... .. / -.. .'],
    braille: ['⠣⠒⠉⠻', '⠼⠁⠚ ⠏⠒'],
    ascii85: ['<~87cURD_*#4DfTZ)~>'],
    base58: ['72k1xXWG59wUsYv7h2'],
    base64: ['SGVsbG8sIHdvcmxkIQ==', '7ZWc6riA', 'SGk=', 'data:image/png;base64,iVBORw0KGgo=', 'iVBORw0KGgoAAAANSUhEUg=='],
  };
  for (const [format, inputs] of Object.entries(cases)) {
    for (const input of inputs) assert.equal(detectFormats(input)[0], format, input);
  }
});

test('detection recognizes the output of every encoder', () => {
  const samples = { punycode: 'https://한글.kr/', morse: 'Hello world', braille: '한글 점자' };
  // ROT13 looks like ordinary words.
  for (const [format, encode] of Object.entries(encoders).filter(([id]) => id !== 'rot13')) {
    const text = samples[format] ?? '<b>한글 & text</b>\n';
    assert.equal(detectFormats(encode(text))[0], format, format);
  }
});

test('detection suggests nothing for ordinary text', () => {
  const inputs = [
    '', '  ', 'Hello, world!', '안녕하세요', '100% sure', 'a+b=c', 'R&D; more', 'password', 'JavaScript',
    '2026-12-15', '12345678', '010-1234-5678', 'https://jiwon.io/decode/', 'C:\\temp\\file.txt', '{"a":1}',
    '550e8400-e29b-41d4-a716-446655440000', '1a1c69a', 'three plain words',
    '...', '- - -', '-----', '- one\n- two...', 'InternationalizationSupport', 'Uryyb, jbeyq!',
    'PASSWORD', 'INTERNATIONALIZATION',    'https://a.com/?id=ABCD&w=50&h=41', 'x=10; y=20', 'if (a == B1) c=D2',
  ];
  for (const input of inputs) assert.deepEqual(detectFormats(input), [], input);
});
