import test from 'node:test';
import assert from 'node:assert/strict';
import { encodeBraille, toCells } from './braille.js';
import { decodeBraille } from './braille-decode.js';

// Examples of the 2024 Korean Braille Regulations in Braille ASCII, by rule.
const examples = {
  1: [['거리', '@s"o'], ['아버지', '<^s.o'], ['호수', 'ju,m']],
  2: [['꾸러미', ',@m"seo'], ['쭈르르', ',.m"["[']],
  3: [['놋그릇', "cu'@[\"['"], ['윷놀이', '%2cu1o'], ['겉보리', '@s8^u"o'], ['앞집', '<4.ob']],
  4: [['겪다', '@:aai'], ['보았다', '^u</i']],
  5: [['품삯', "dm5la'"], ['앉다', '<3ki'], ['않다', '<30i'], ['핥다', 'j18i'], ['없다', "sb'i"]],
  7: [['얘기', '>r@o'], ['쾌활', 'fvrjv1'], ['무늬', 'emcw']],
  8: [['낫 놓고 ㄱ자도 모른다.', "c' cu0@u =a.iu eu\"zi4"]],
  11: [['아예', '<-/'], ['뭐예요', 'ep-/+'], ['서예', ',s-/']],
  12: [['야애', '>-r'], ['소화액', ',ujv-ra'], ['파워앰프', 'd<p-r5d[']],
  13: [['나비', 'c^o'], ['사위', 'lmr'], ['까마귀', ',$e@mr'], ['오빠', 'u,^']],
  14: [['나이', 'c<o'], ['하얀', 'j<>3'], ['땅을 팠다.', ',i7! d</i4']],
  15: [['연필', '*do1'], ['옹고집', '=@u.ob'], ['것이다', '_soi'], ['얹다', ')ki'], ['끓다', ',@!0i'], ['하겄다', 'j@s/i']],
  16: [['쌍둥이', ',l7im7o'], ['힘껏', 'jo5,_s'], ['불을 껐다.', '^&! ,@s/i4']],
  17: [['성가', ',]$'], ['말썽', 'e1,,]'], ['얄라셩', '>1"<,:7'], ['청년', ';]c*']],
  18: [['그래서인지', 'asq.o'], ['그러면서', 'a3,s'], ['그리하여도', 'a:iu'], ['오그리고', 'u@["o@u']],
  29: [['그는 Canada로 여행을 떠났다.', '@[cz 0,canada4"u :jr7! ,isc/i4']],
  32: [['다음 a, b, c의 값으로', 'i<[5 0a1 ;b1 ;c4w $b\'["u']],
  33: [['기차에는 KTX, 새마을호', '@o;<ncz 0,,ktx" ,re<!ju'], ['KTX/새마을호', '0,,ktx4_/,re<!ju']],
  35: [['MP3 플레이어', '0,,mp#c d!"nos'], ['A4용지', '0,a#d+7.o'], ['KBS 1 TV 좀', '0,,kbs #a ,,tv4 .u5']],
  41: [['5,700,000원', '#e1gjj1jjjp3']],
  43: [['0.48', '#j4dh'], ['02)799-1000', '#jb,0#gii-#ajjj'], ['5:3', '#e"1#c']],
  44: [['1년', '#a c*'], ['6일', '#fo1'], ['5운', '#e g']],
  46: [['나루 + 배 = 나룻배', 'c"m 5 ^r 33 c"m\'^r']],
  49: [['“민심은 천심이다.”라고', '8eq,o5z ;),o5oi40"<@u'], ['《한성순보》는', ';7j3,],g^u72cz'], ['김○○ 씨', '@o5_00l ,,o']],
  50: [['정치·경제', '.];o"2@].n']],
  53: [['“…….”', '8,,,40'], ['실은...... 저', ',o1z444 .s']],
  61: [['’88 서울', "#'hh ,s&"]],
  64: [['① ㄱ', '#1 =a'], ['㉮ ㉠ ⓐ', '7$7 7=a7 70a7']],
  65: [['$1는 100￠이다.', '0@s#a cz #ajj0@c oi4']],
  69: [['1m는 100cm이다.', '#a0m4cz #ajj0cm4oi4'], ['직각은 90°이다.', '.oa$az #ij0d oi4']],
  70: [['부산 → 서울', '^ml3 3o ,s&']],
};

test('Braille follows the examples of the regulations', () => {
  for (const [rule, cases] of Object.entries(examples)) {
    for (const [text, cells] of cases) assert.equal(encodeBraille(text), toCells(cells), `rule ${rule}: ${text}`);
  }
});

test('Braille is read back, apart from what it does not record', () => {
  // The number of dots, the form of a sign, and the space before ㅇㅜㄴ are not recorded.
  const skipped = new Set(['“…….”', '실은...... 저', '$1는 100￠이다.', '5운', '’88 서울']);
  for (const [text] of Object.values(examples).flat()) {
    if (!skipped.has(text)) assert.equal(decodeBraille(encodeBraille(text)), text);
  }
  const text = '좋은 책을 많이 읽었다. 숲 앞에서 꽃을 봤니? “그렇게 하자!”라고 말했다.\n끝까지 않는 일, 부엌 옆 밭도 싫다고 했어요.';
  assert.equal(decodeBraille(encodeBraille(text)), text);
});

test('every common syllable is read back inside a word', () => {
  const decoder = new TextDecoder('euc-kr');
  const failed = [];
  for (let first = 0xb0; first <= 0xc8; first += 1) {
    for (let second = 0xa1; second <= 0xfe; second += 1) {
      const text = `가${decoder.decode(Uint8Array.of(first, second))}고`;
      if (decodeBraille(encodeBraille(text)) !== text) failed.push(text[1]);
    }
  }
  // The regulations write 녜 like 났, 졔 like 잤, 톄 like 탔, and 뎨 like 닸.
  assert.ok(failed.length <= 8, failed.join(''));
  assert.ok(!/[났잤탔짰]/.test(failed.join('')));
});

test('Braille input and output that cannot be converted', () => {
  assert.equal(decodeBraille('⠣⠒⠉⠻ ⠚⠠⠝⠬'), '안녕 하세요');
  assert.equal(decodeBraille('⠣⠒⠅'), '앉');
  for (const input of ['abc', '⣿', '⠀']) assert.throws(() => decodeBraille(input), { code: 'invalidBraille' });
  for (const input of ['👋', '漢字', 'é']) assert.throws(() => encodeBraille(input), { code: 'noBraille' });
  assert.equal(encodeBraille('가\r\n나'), encodeBraille('가\n나'));
  assert.equal(encodeBraille('한글'.normalize('NFD')), encodeBraille('한글'));
});

test('long Braille is converted quickly', () => {
  const start = performance.now();
  for (const text of ['안녕하세요. 점자는 손으로 읽습니다. '.repeat(5000), 'ㅋ가'.repeat(50_000), 'A b.'.repeat(25_000)]) decodeBraille(encodeBraille(text));
  // It takes well under a second. Slow algorithms took more than ten.
  assert.ok(performance.now() - start < 6000);
});
