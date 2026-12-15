import '@fontsource-variable/dm-sans/index.css';
import '@fontsource-variable/noto-sans-kr/index.css';
import '@fontsource/dm-mono/latin-400.css';
import './style.css';
import { charsets, decoders } from './decoders.js';
import { detectFormats } from './detect.js';
import { bytesToHex, encoders } from './encoders.js';
import { detectFileType } from './filetype.js';
import { inspectJwt } from './jwt.js';

const formats = [
  {
    id: 'url', code: '%',
    en: { name: 'URL', description: 'Decode percent escapes as text.', sample: 'Hello%2C+world%21', placeholder: 'Hello%2C+world%21' },
    ko: { name: 'URL', description: '퍼센트 인코딩을 텍스트로 변환합니다.', sample: 'Hello%2C+%EC%84%B8%EA%B3%84%21', placeholder: 'Hello%2C+world%21' },
  },
  {
    id: 'unicode', code: '\\u',
    en: { name: 'Unicode', description: 'Convert Unicode and hex escapes into characters.', sample: '\\u0048\\u0065\\u006C\\u006C\\u006F \\u{1F44B}', placeholder: '\\u0048\\u0065\\u006C\\u006C\\u006F' },
    ko: { name: 'Unicode', description: 'Unicode 및 16진수 이스케이프를 문자로 바꿉니다.', sample: '\\uC548\\uB155\\uD558\\uC138\\uC694 \\u{1F44B}', placeholder: '\\uC548\\uB155\\uD558\\uC138\\uC694' },
  },
  {
    id: 'base64', code: '64',
    en: { name: 'Base64', description: 'Decode Base64, Base64URL, or a Base64 data URL as text or a file.', sample: 'SGVsbG8sIHdvcmxkIQ==', placeholder: 'SGVsbG8sIHdvcmxkIQ==' },
    ko: { name: 'Base64', description: 'Base64, Base64URL, Base64 data URL을 텍스트나 파일로 변환합니다.', sample: '7JWI64WV7ZWY7IS47JqU', placeholder: 'SGVsbG8sIHdvcmxkIQ==' },
  },
  {
    id: 'html', code: '&;',
    en: { name: 'HTML entities', description: 'Convert named and numeric HTML entities into characters.', sample: '&lt;h1&gt;Hello &amp; world&lt;/h1&gt;', placeholder: '&lt;div&gt;Hello &amp; world&lt;/div&gt;' },
    ko: { name: 'HTML 엔티티', description: '이름 및 숫자 HTML 엔티티를 문자로 바꿉니다.', sample: '&lt;h1&gt;Hello &amp; 안녕&lt;/h1&gt;', placeholder: '&lt;div&gt;Hello &amp; world&lt;/div&gt;' },
  },
  {
    id: 'hex', code: '0x',
    en: { name: 'Hex', description: 'Convert hexadecimal bytes into text.', sample: '48 65 6C 6C 6F', placeholder: '48 65 6C 6C 6F' },
    ko: { name: 'Hex', description: '16진수 바이트를 텍스트로 변환합니다.', sample: 'ED 95 9C EA B8 80', placeholder: '48 65 6C 6C 6F' },
  },
  {
    id: 'binary', code: '01',
    en: { name: 'Binary', description: 'Convert 8-bit binary bytes into text.', sample: '01001000 01100101 01101100 01101100 01101111', placeholder: '01001000 01101001' },
    ko: { name: 'Binary', description: '8비트 이진수 바이트를 텍스트로 변환합니다.', sample: '01001000 01100101 01101100 01101100 01101111', placeholder: '01001000 01101001' },
  },
  {
    id: 'json', code: '{}',
    en: { name: 'JSON string', description: 'Interpret escape sequences in a JSON string.', sample: '"Hello\\nworld"', placeholder: '"Hello\\nworld"' },
    ko: { name: 'JSON 문자열', description: 'JSON 문자열의 이스케이프를 해석합니다.', sample: '"Hello\\n\\uC548\\uB155"', placeholder: '"Hello\\nworld"' },
  },
  {
    id: 'jwt', code: 'JWT',
    en: { name: 'JWT / token', description: 'Show the header and payload of a 3-part JWT, or the first JSON object of a 2-part token.', sample: 'eyJhbGciOiJub25lIiwidHlwIjoiSldUIn0.eyJzdWIiOiIxMjM0NTY3ODkwIiwibmFtZSI6IkphbmUgRG9lIn0.', placeholder: 'header.payload.signature or payload.signature' },
    ko: { name: 'JWT / 토큰', description: '3부분 JWT의 Header와 Payload, 또는 2부분 토큰의 첫 JSON을 표시합니다.', sample: 'eyJhbGciOiJub25lIiwidHlwIjoiSldUIn0.eyJzdWIiOiIxMjM0NTY3ODkwIiwibmFtZSI6IkphbmUgRG9lIn0.', placeholder: 'header.payload.signature 또는 payload.signature' },
  },
];

const encodeFormats = {
  url: {
    en: { description: 'Encode text for a URL, using + for spaces.', sample: 'Hello, world!', placeholder: 'Hello, world!' },
    ko: { description: 'URL에 사용할 퍼센트 인코딩으로 바꾸고 공백은 +로 표시합니다.', sample: '안녕, 세계!', placeholder: '안녕, 세계!' },
  },
  unicode: {
    en: { description: 'Escape non-ASCII characters, control characters, and backslashes.', sample: 'Hello 👋', placeholder: 'Hello 👋' },
    ko: { description: '비 ASCII 문자, 제어 문자, 역슬래시를 Unicode 이스케이프로 바꿉니다.', sample: '안녕하세요 👋', placeholder: '안녕하세요 👋' },
  },
  base64: {
    en: { description: 'Encode UTF-8 text as Base64.', sample: 'Hello, world!', placeholder: 'Hello, world!' },
    ko: { description: 'UTF-8 텍스트를 Base64로 인코딩합니다.', sample: '안녕하세요', placeholder: '안녕하세요' },
  },
  html: {
    en: { description: 'Escape &, <, >, quotation marks, and apostrophes as HTML entities.', sample: '<h1>Hello & world</h1>', placeholder: '<div>Hello & world</div>' },
    ko: { description: '&, <, >, 따옴표, 작은따옴표를 HTML 엔티티로 바꿉니다.', sample: '<h1>안녕 & 세계</h1>', placeholder: '<div>안녕 & 세계</div>' },
  },
  hex: {
    en: { description: 'Encode UTF-8 bytes as hexadecimal pairs.', sample: 'Hello', placeholder: 'Hello' },
    ko: { description: 'UTF-8 바이트를 16진수 두 자리씩 표시합니다.', sample: '한글', placeholder: '한글' },
  },
  binary: {
    en: { description: 'Encode UTF-8 bytes as 8-bit binary groups.', sample: 'Hi', placeholder: 'Hi' },
    ko: { description: 'UTF-8 바이트를 8비트 이진수로 표시합니다.', sample: '한', placeholder: '한' },
  },
  json: {
    en: { description: 'Quote and escape text as a JSON string.', sample: 'Hello\nworld', placeholder: 'Hello\nworld' },
    ko: { description: '텍스트에 따옴표와 이스케이프를 더해 JSON 문자열로 만듭니다.', sample: '안녕\n세계', placeholder: '안녕\n세계' },
  },
};

const modeCopy = {
  en: {
    decode: { pageTitle: 'decode — Text decoder', metaDescription: 'Decode URL, Unicode, Base64, HTML entities, Hex, and more in your browser.', heroFirst: 'Turn encoded text', heroSecond: 'into something readable.', intro: 'Paste an encoded string, choose a format, and see the result instantly.', workspaceLabel: 'Decoder workspace', formatLabel: 'Decoding format', formatHeading: 'Decoding format', workspaceHeading: 'Decode text', inputLabel: 'Text to decode', outputEmpty: 'Your decoded text will appear here.', success: 'Decoded', failure: 'Check the input format' },
    encode: { pageTitle: 'decode — Text encoder', metaDescription: 'Encode URL, Unicode, Base64, HTML entities, Hex, and more in your browser.', heroFirst: 'Turn plain text', heroSecond: 'into encoded form.', intro: 'Enter text, choose a format, and see the encoded result instantly.', workspaceLabel: 'Encoder workspace', formatLabel: 'Encoding format', formatHeading: 'Encoding format', workspaceHeading: 'Encode text', inputLabel: 'Text to encode', outputEmpty: 'Your encoded text will appear here.', success: 'Encoded', failure: 'Could not encode this input', error: 'Could not encode this input.' },
    modeLabel: 'Conversion mode',
  },
  ko: {
    decode: { pageTitle: 'decode — 텍스트 디코더', metaDescription: 'URL, Unicode, Base64, HTML, Hex 등 다양한 형식의 텍스트를 브라우저에서 디코딩하세요.', heroFirst: '복잡한 문자를', heroSecond: '읽을 수 있는 텍스트로.', intro: '인코딩된 문자열을 붙여넣으세요. 형식을 고르면 결과가 바로 나타납니다.', workspaceLabel: '디코더 작업 공간', formatLabel: '디코딩 형식', formatHeading: '디코딩 형식', workspaceHeading: '변환하기', inputLabel: '디코딩할 텍스트', outputEmpty: '여기에 디코딩 결과가 표시됩니다.', success: '디코딩 완료', failure: '형식을 확인해 주세요' },
    encode: { pageTitle: 'decode — 텍스트 인코더', metaDescription: 'URL, Unicode, Base64, HTML, Hex 등 다양한 형식의 텍스트를 브라우저에서 인코딩하세요.', heroFirst: '일반 텍스트를', heroSecond: '인코딩된 형태로.', intro: '텍스트를 입력하고 형식을 고르면 인코딩 결과가 바로 나타납니다.', workspaceLabel: '인코더 작업 공간', formatLabel: '인코딩 형식', formatHeading: '인코딩 형식', workspaceHeading: '변환하기', inputLabel: '인코딩할 텍스트', outputEmpty: '여기에 인코딩 결과가 표시됩니다.', success: '인코딩 완료', failure: '인코딩할 수 없는 입력입니다', error: '이 입력을 인코딩할 수 없습니다.' },
    modeLabel: '변환 방향',
  },
};

const copy = {
  en: {
    home: 'decode home', browserNote: 'Processed in your browser', language: 'Language',
    instant: 'Instant results as you type',
    input: 'Input', output: 'Output',
    sample: 'Use example', clear: 'Clear all', copy: 'Copy', copied: 'Copied',
    emptyResult: 'Empty result.', waiting: 'Waiting for input',
    copyFailed: 'Could not access the clipboard.',
    signatureNote: 'The signature is not verified.',
    tokenDetails: 'Token details',
    claims: { iat: 'Issued', nbf: 'Valid from', exp: 'Expires' },
    claimStates: { expired: 'Expired', valid: 'Not expired', notYetValid: 'Not valid yet', milliseconds: 'Looks like milliseconds. JWT times must be in seconds.', invalid: 'Not a number, so it cannot be read as a time.' },
    unsigned: 'Unsigned token (alg: none). Anyone can change its contents.', emptySignature: 'The signature is empty.',
    suggestion: 'Looks like', useResult: 'Use as input', plusAsSpace: 'Treat + as a space', converting: 'Converting…',
    bomNote: 'starts with a BOM (U+FEFF)', charset: 'Text encoding', save: 'Save',
    bytesShown: (charset) => `Not ${charset} text. Showing the bytes as hex.`,
    bytesTruncated: (shown, total) => `… first ${shown} of ${total} bytes shown. Copy and Save include everything.`,
    byteCount: (value) => `${value} ${value === 1 ? 'byte' : 'bytes'}`,
    fileFound: (name) => `${name} file. Showing the bytes as hex.`, previewAlt: 'Decoded image',
    footerName: 'A simple text utility', footerPrivacy: 'Your text stays in your browser.',
    count: (value) => `${value} ${value === 1 ? 'character' : 'characters'}`,
    errors: {
      invalidBase64: 'Enter valid Base64 or Base64URL text.',
      invalidUrl: 'Invalid URL encoding. Check the hex digits after each % sign.',
      invalidUnicodeEscape: 'Check the Unicode escape format. Example: \\u0041 or \\u{1F600}',
      invalidCodePoint: 'Invalid Unicode code point.',
      unpairedSurrogate: 'Unpaired Unicode surrogate.',
      invalidHex: 'Enter hex in pairs of digits. Example: 48 65 6C',
      invalidBinary: 'Enter binary in groups of 8 bits. Example: 01001000 01101001',
      invalidJsonString: 'Enter a valid quoted JSON string. Example: "Hello\\nworld"',
      invalidTokenParts: 'Enter a token with 2 or 3 dot-separated parts.',
      invalidTokenJson: 'Could not read the JSON part of this token.',
      unknown: 'Could not decode this input.',
    },
  },
  ko: {
    home: 'decode 홈', browserNote: '브라우저에서 바로 처리', language: '언어',
    instant: '입력 즉시 변환',
    input: '입력', output: '결과',
    sample: '예시 넣기', clear: '모두 지우기', copy: '복사하기', copied: '복사됨',
    emptyResult: '빈 결과입니다.', waiting: '입력을 기다리는 중',
    copyFailed: '클립보드 접근에 실패했습니다.',
    signatureNote: '서명은 검증하지 않습니다.',
    tokenDetails: '토큰 정보',
    claims: { iat: '발급', nbf: '사용 시작', exp: '만료' },
    claimStates: { expired: '만료됨', valid: '만료 전', notYetValid: '아직 사용할 수 없음', milliseconds: '밀리초로 보입니다. JWT 시간은 초 단위여야 합니다.', invalid: '숫자가 아니어서 시간으로 읽을 수 없습니다.' },
    unsigned: '서명이 없는 토큰입니다(alg: none). 누구나 내용을 바꿀 수 있습니다.', emptySignature: '서명이 비어 있습니다.',
    suggestion: '추천 형식', useResult: '결과를 입력으로', plusAsSpace: '+를 공백으로 변환', converting: '변환 중…',
    bomNote: '맨 앞에 BOM(U+FEFF) 있음', charset: '문자 인코딩', save: '저장',
    bytesShown: (charset) => `${charset} 텍스트가 아니어서 바이트를 Hex로 표시합니다.`,
    bytesTruncated: (shown, total) => `… 전체 ${total}바이트 중 처음 ${shown}바이트만 표시합니다. 복사와 저장에는 전체가 포함됩니다.`,
    byteCount: (value) => `${value}바이트`,
    fileFound: (name) => `${name} 파일입니다. 바이트를 Hex로 표시합니다.`, previewAlt: '디코딩한 이미지',
    footerName: '간단한 텍스트 도구', footerPrivacy: '텍스트는 브라우저 안에서 처리됩니다.',
    count: (value) => `${value} 문자`,
    errors: {
      invalidBase64: '올바른 Base64 형식이 아닙니다.',
      invalidUrl: '잘못된 URL 인코딩입니다. % 뒤의 16진수 값을 확인하세요.',
      invalidUnicodeEscape: 'Unicode 이스케이프 형식을 확인하세요. 예: \\uD55C 또는 \\u{1F600}',
      invalidCodePoint: '유효하지 않은 Unicode 코드 포인트입니다.',
      unpairedSurrogate: '짝이 맞지 않는 Unicode 서로게이트입니다.',
      invalidHex: '16진수는 두 자리씩 입력하세요. 예: ED 95 9C',
      invalidBinary: '2진수는 8비트씩 입력하세요. 예: 01001000 01101001',
      invalidJsonString: '따옴표를 포함한 올바른 JSON 문자열을 입력하세요. 예: "Hello\\nworld"',
      invalidTokenParts: '점으로 구분된 2부분 또는 3부분 토큰을 입력하세요.',
      invalidTokenJson: '토큰의 JSON 부분을 읽을 수 없습니다.',
      unknown: '입력을 디코딩할 수 없습니다.',
    },
  },
};

const app = document.querySelector('#app');
let language = 'en';
try {
  if (localStorage.getItem('decode.language') === 'ko') language = 'ko';
} catch {
  // The site still works when storage is unavailable.
}
let selected = 'url';
let mode = 'decode';
let inputValue = '';
let decoded = '';
// The bytes of a decoded result that is not text.
let binary = null;
let plusAsSpace = true;
let charset = 'utf-8';
let previewUrl;
let pendingUpdate;

// Longer input is converted after a pause in typing so that the page stays responsive.
const INSTANT_LIMIT = 100_000;
const UPDATE_DELAY = 200;
const MAX_SUGGESTIONS = 3;
// Laying out the hex of a large file would freeze the page.
const MAX_BYTES_SHOWN = 10_000;
const BYTE_FORMATS = new Set(['url', 'base64', 'hex', 'binary']);

function countCharacters(text) {
  let count = 0;
  for (const _ of text) count += 1;
  return count;
}

function setLanguage(nextLanguage) {
  if (language === nextLanguage) return;
  language = nextLanguage;
  try {
    localStorage.setItem('decode.language', language);
  } catch {
    // A private browsing session may not allow storage.
  }
  render();
  app.querySelector(`[data-language="${language}"]`).focus();
}

function render() {
  clearTimeout(pendingUpdate);
  const t = copy[language];
  const m = modeCopy[language][mode];
  document.documentElement.lang = language;
  document.title = m.pageTitle;
  document.querySelector('meta[name="description"]').content = m.metaDescription;
  app.innerHTML = `
    <div class="shell">
      <header class="topbar">
        <a class="brand" href="./" aria-label="${t.home}"><span class="brand-mark">d<span>.</span></span><span>decode</span></a>
        <div class="top-actions">
          <span class="top-note"><span class="status-dot"></span> ${t.browserNote}</span>
          <div class="language-switch" role="group" aria-label="${t.language}">
            <button type="button" data-language="en" lang="en" aria-pressed="${language === 'en'}">EN</button>
            <button type="button" data-language="ko" lang="ko" aria-pressed="${language === 'ko'}">한국어</button>
          </div>
        </div>
      </header>

      <main>
        <div class="intro">
          <h1>${m.heroFirst} <em>${m.heroSecond}</em></h1>
          <p>${m.intro}</p>
        </div>

        <section class="workspace" aria-label="${m.workspaceLabel}">
          <div class="workspace-heading">
            <div><span class="section-kicker">01 / FORMAT</span><h2>${m.formatHeading}</h2></div>
            <div class="mode-switch" role="group" aria-label="${modeCopy[language].modeLabel}">
              <button type="button" data-mode="decode" aria-pressed="${mode === 'decode'}">Decode</button>
              <button type="button" data-mode="encode" aria-pressed="${mode === 'encode'}">Encode</button>
            </div>
          </div>
          <div class="format-grid" role="group" aria-label="${m.formatLabel}"></div>

          <div class="editor-heading"><div><span class="section-kicker">02 / WORKSPACE</span><h2>${m.workspaceHeading}</h2></div><div class="options"><label class="option" id="charset-option">${t.charset} <select id="charset"></select></label><label class="option" id="plus-option"><input type="checkbox" id="plus-as-space"> ${t.plusAsSpace}</label></div><div class="suggestions" id="suggestions" role="status"></div><span class="keyboard-hint">${t.instant}</span></div>
          <div class="editor-grid">
            <section class="editor-panel input-panel" aria-labelledby="input-title">
              <div class="panel-top"><div><span class="panel-index">IN / 01</span><h3 id="input-title">${t.input}</h3></div><button class="text-button" id="sample-button" type="button">${t.sample} <span aria-hidden="true">↗</span></button></div>
              <textarea id="input" spellcheck="false" aria-errormessage="output" aria-label="${m.inputLabel}"></textarea>
              <div class="panel-bottom"><span id="input-count"></span><button class="text-button" id="clear-button" type="button">${t.clear}</button></div>
            </section>
            <div class="arrow" aria-hidden="true">→</div>
            <section class="editor-panel output-panel" aria-labelledby="output-title">
              <div class="panel-top"><div><span class="panel-index">OUT / 02</span><h3 id="output-title">${t.output}</h3></div><div class="result-actions"><button class="text-button" id="use-result-button" type="button" disabled>${t.useResult} <span aria-hidden="true">↩</span></button><button class="text-button" id="save-button" type="button" disabled>${t.save} <span aria-hidden="true">↓</span></button><button class="copy-button" id="copy-button" type="button" disabled></button></div></div>
              <pre id="output" class="output empty"></pre>
              <div class="panel-bottom"><span id="result-status" role="status"></span><span id="output-count"></span></div>
            </section>
          </div>
          <figure class="preview" id="preview" hidden></figure>
          <ul class="token-details" id="token-details" aria-label="${t.tokenDetails}" hidden></ul>
          <div class="format-help" id="format-help"></div>
        </section>
      </main>

      <footer><span>decode <span class="footer-spark">✳</span> ${t.footerName}</span><span>${t.footerPrivacy}</span></footer>
    </div>
  `;

  const grid = app.querySelector('.format-grid');
  const input = app.querySelector('#input');
  const output = app.querySelector('#output');
  const copyButton = app.querySelector('#copy-button');
  const useResultButton = app.querySelector('#use-result-button');
  const suggestions = app.querySelector('#suggestions');
  const hint = app.querySelector('.keyboard-hint');
  const saveButton = app.querySelector('#save-button');
  const preview = app.querySelector('#preview');
  const charsetOption = app.querySelector('#charset-option');
  const charsetSelect = app.querySelector('#charset');
  const plusOption = app.querySelector('#plus-option');
  const plusCheckbox = app.querySelector('#plus-as-space');
  const status = app.querySelector('#result-status');
  const inputCount = app.querySelector('#input-count');
  const outputCount = app.querySelector('#output-count');
  const tokenDetails = app.querySelector('#token-details');
  const help = app.querySelector('#format-help');

  function setStatus(dotClass, message) {
    // Leave an unchanged status alone so that screen readers do not repeat it on every keystroke.
    if (status.textContent === message && status.firstChild.className === `small-dot ${dotClass}`) return;
    const dot = document.createElement('span');
    dot.className = `small-dot ${dotClass}`;
    status.replaceChildren(dot, document.createTextNode(message));
  }

  function setCopyLabel(label, icon) {
    const symbol = document.createElement('span');
    symbol.setAttribute('aria-hidden', 'true');
    symbol.textContent = icon;
    copyButton.replaceChildren(document.createTextNode(`${label} `), symbol);
  }

  function updateFormat() {
    const format = mode === 'encode' ? encodeFormats[selected][language] : formats.find((item) => item.id === selected)[language];
    input.placeholder = format.placeholder;
    charsetOption.hidden = mode !== 'decode' || !BYTE_FORMATS.has(selected);
    plusOption.hidden = mode !== 'decode' || selected !== 'url';
    help.textContent = format.description + (mode === 'decode' && selected === 'jwt' ? ` ${t.signatureNote}` : '');
  }

  function selectFormat(id) {
    selected = id;
    grid.querySelectorAll('.format-card').forEach((card) => card.setAttribute('aria-pressed', String(card.dataset.format === id)));
    updateFormat();
    updateResult();
  }

  // Several formats can fit the same text, so suggest them instead of switching automatically.
  function updateSuggestions() {
    const detected = mode === 'decode' && inputValue.length <= INSTANT_LIMIT ? detectFormats(inputValue) : [];
    const ids = detected[0] === selected ? [] : detected.filter((id) => id !== selected).slice(0, MAX_SUGGESTIONS);
    hint.hidden = ids.length > 0;
    // Unchanged suggestions stay in place so that screen readers do not repeat them.
    if (suggestions.dataset.ids === ids.join()) return;
    suggestions.dataset.ids = ids.join();
    suggestions.replaceChildren(...(ids.length ? [document.createTextNode(t.suggestion)] : []), ...ids.map((id) => {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'suggestion';
      button.textContent = formats.find((item) => item.id === id)[language].name;
      button.addEventListener('click', () => {
        selectFormat(id);
        input.focus();
      });
      return button;
    }));
  }

  function describeDetail(detail) {
    if (detail.type !== 'time') return { text: t[detail.type], level: 'warning' };
    const parts = [];
    if (detail.time !== undefined) {
      parts.push(new Intl.DateTimeFormat(language, { dateStyle: 'medium', timeStyle: 'long' }).format(detail.time));
    }
    if (detail.state !== 'info') parts.push(t.claimStates[detail.state]);
    const level = { info: '', valid: 'success', expired: 'failure' }[detail.state] ?? 'warning';
    return { label: `${t.claims[detail.claim]} (${detail.claim})`, text: parts.join(' · '), level };
  }

  function updateTokenDetails() {
    const details = mode === 'decode' && selected === 'jwt' && decoded ? inspectJwt(inputValue) : [];
    tokenDetails.hidden = !details.length;
    tokenDetails.replaceChildren(...details.map((detail) => {
      const { label, text, level } = describeDetail(detail);
      const item = document.createElement('li');
      const dot = document.createElement('span');
      dot.className = `small-dot ${level}`;
      item.append(dot);
      if (label) {
        const name = document.createElement('strong');
        name.textContent = label;
        item.append(name, ' ');
      }
      item.append(text);
      return item;
    }));
  }

  function convert() {
    return mode === 'encode' ? encoders[selected](inputValue) : decoders[selected](inputValue, { plusAsSpace, charset });
  }

  // Keeps the exact text: reading it back from the textarea would turn CRLF into LF.
  function setInput(value) {
    inputValue = value;
    input.value = value;
    updateResult();
    input.focus();
  }

  function scheduleUpdate() {
    inputValue = input.value;
    if (inputValue.length <= INSTANT_LIMIT) {
      updateResult();
      return;
    }
    clearTimeout(pendingUpdate);
    copyButton.disabled = true;
    useResultButton.disabled = true;
    saveButton.disabled = true;
    setStatus('', t.converting);
    pendingUpdate = setTimeout(updateResult, UPDATE_DELAY);
  }

  function showBytes(bytes) {
    const type = detectFileType(bytes);
    binary = { bytes, type };
    decoded = bytesToHex(bytes);
    output.textContent = bytes.length > MAX_BYTES_SHOWN
      ? `${bytesToHex(bytes.subarray(0, MAX_BYTES_SHOWN))}\n\n${t.bytesTruncated(MAX_BYTES_SHOWN, bytes.length)}`
      : decoded;
    setStatus('warning', type ? t.fileFound(type.name) : t.bytesShown(charset.toUpperCase()));
  }

  function updatePreview() {
    URL.revokeObjectURL(previewUrl);
    preview.hidden = true;
    preview.replaceChildren();
    if (!binary?.type?.mime.startsWith('image/')) return;
    previewUrl = URL.createObjectURL(new Blob([binary.bytes], { type: binary.type.mime }));
    const image = document.createElement('img');
    image.alt = t.previewAlt;
    // Damaged images stay hidden.
    image.addEventListener('load', () => { preview.hidden = false; });
    image.src = previewUrl;
    preview.append(image);
  }

  function updateResult() {
    clearTimeout(pendingUpdate);
    binary = null;
    inputCount.textContent = t.count(countCharacters(inputValue));
    output.classList.remove('error');
    input.removeAttribute('aria-invalid');
    if (!inputValue) {
      decoded = '';
      output.textContent = m.outputEmpty;
      output.classList.add('empty');
      setStatus('', t.waiting);
    } else {
      try {
        decoded = convert();
        output.textContent = decoded || t.emptyResult;
        output.classList.toggle('empty', !decoded);
        const hasBom = mode === 'decode' && decoded.startsWith('\uFEFF');
        setStatus('success', hasBom ? `${m.success} · ${t.bomNote}` : m.success);
      } catch (error) {
        output.classList.remove('empty');
        if (error.bytes) {
          showBytes(error.bytes);
        } else {
          decoded = '';
          output.textContent = mode === 'encode' ? m.error : (t.errors[error.code] || t.errors.unknown);
          output.classList.add('error');
          input.setAttribute('aria-invalid', 'true');
          setStatus('failure', m.failure);
        }
      }
    }
    outputCount.textContent = binary ? t.byteCount(binary.bytes.length) : t.count(countCharacters(decoded));
    copyButton.disabled = !decoded;
    useResultButton.disabled = !decoded || Boolean(binary);
    saveButton.disabled = !decoded;
    setCopyLabel(t.copy, '⧉');
    updateSuggestions();
    updateTokenDetails();
    updatePreview();
  }

  for (const format of formats) {
    if (mode === 'encode' && format.id === 'jwt') continue;
    const button = document.createElement('button');
    button.className = 'format-card';
    button.type = 'button';
    button.dataset.format = format.id;
    button.setAttribute('aria-pressed', String(format.id === selected));
    button.innerHTML = '<span class="format-code"></span><span class="format-name"></span><span class="format-arrow" aria-hidden="true">↗</span>';
    button.querySelector('.format-code').textContent = format.code;
    button.querySelector('.format-name').textContent = format[language].name;
    button.addEventListener('click', () => selectFormat(format.id));
    grid.append(button);
  }

  app.querySelectorAll('[data-language]').forEach((button) => {
    button.addEventListener('click', () => setLanguage(button.dataset.language));
  });
  app.querySelectorAll('[data-mode]').forEach((button) => {
    button.addEventListener('click', () => {
      if (mode === button.dataset.mode) return;
      mode = button.dataset.mode;
      if (mode === 'encode' && selected === 'jwt') selected = 'url';
      render();
      app.querySelector(`[data-mode="${mode}"]`).focus();
    });
  });
  input.value = inputValue;
  input.addEventListener('input', scheduleUpdate);
  charsetSelect.append(...charsets.map((name) => new Option(name.toUpperCase(), name, false, name === charset)));
  charsetSelect.addEventListener('change', () => {
    charset = charsetSelect.value;
    updateResult();
  });
  plusCheckbox.checked = plusAsSpace;
  plusCheckbox.addEventListener('change', () => {
    plusAsSpace = plusCheckbox.checked;
    updateResult();
  });
  app.querySelector('#sample-button').addEventListener('click', () => {
    setInput(mode === 'encode' ? encodeFormats[selected][language].sample : formats.find((item) => item.id === selected)[language].sample);
  });
  app.querySelector('#clear-button').addEventListener('click', () => setInput(''));
  saveButton.addEventListener('click', () => {
    const link = document.createElement('a');
    const url = URL.createObjectURL(binary
      ? new Blob([binary.bytes], { type: binary.type?.mime ?? 'application/octet-stream' })
      : new Blob([decoded], { type: 'text/plain' }));
    link.href = url;
    link.download = `${mode}d.${binary ? binary.type?.extension ?? 'bin' : 'txt'}`;
    link.click();
    // The browser needs the URL until the download has started.
    setTimeout(() => URL.revokeObjectURL(url), 10_000);
  });
  useResultButton.addEventListener('click', () => setInput(decoded));
  copyButton.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(decoded);
      setCopyLabel(t.copied, '✓');
    } catch {
      setStatus('failure', t.copyFailed);
    }
  });

  updateFormat();
  updateResult();
}

render();
