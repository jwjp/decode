export const formats = [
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

export const encodeFormats = {
  url: {
    en: { description: 'Encode text for a URL. Use %20 for spaces in a path, or + in form data.', sample: 'Hello, world!', placeholder: 'Hello, world!' },
    ko: { description: 'URL에 사용할 퍼센트 인코딩으로 바꿉니다. 공백은 경로에서는 %20, 폼 데이터에서는 +를 사용하세요.', sample: '안녕, 세계!', placeholder: '안녕, 세계!' },
  },
  unicode: {
    en: { description: 'Escape non-ASCII characters, control characters, and backslashes.', sample: 'Hello 👋', placeholder: 'Hello 👋' },
    ko: { description: '비 ASCII 문자, 제어 문자, 역슬래시를 Unicode 이스케이프로 바꿉니다.', sample: '안녕하세요 👋', placeholder: '안녕하세요 👋' },
  },
  base64: {
    en: { description: 'Encode UTF-8 text as Base64 or Base64URL.', sample: 'Hello, world!', placeholder: 'Hello, world!' },
    ko: { description: 'UTF-8 텍스트를 Base64나 Base64URL로 인코딩합니다.', sample: '안녕하세요', placeholder: '안녕하세요' },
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

export const modeCopy = {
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

export const copy = {
  en: {
    home: 'decode home', browserNote: 'Processed in your browser', language: 'Language',
    instant: 'Instant results as you type',
    noScript: 'This tool needs JavaScript. Turn it on in your browser to convert text.',
    input: 'Input', output: 'Output',
    sample: 'Use example', clear: 'Clear all', copy: 'Copy', copied: 'Copied',
    emptyResult: 'Empty result.', waiting: 'Waiting for input',
    copyFailed: 'Could not access the clipboard.',
    signatureNote: 'The signature is not verified.',
    exampleInput: 'Encoded', exampleOutput: 'Decoded', formatPages: 'Other formats',
    tokenDetails: 'Token details',
    claims: { iat: 'Issued', nbf: 'Valid from', exp: 'Expires' },
    claimStates: { expired: 'Expired', valid: 'Not expired', notYetValid: 'Not valid yet', milliseconds: 'Looks like milliseconds. JWT times must be in seconds.', invalid: 'Not a number, so it cannot be read as a time.' },
    unsigned: 'Unsigned token (alg: none). Anyone can change its contents.', emptySignature: 'The signature is empty.',
    suggestion: 'Looks like', useResult: 'Use as input', plusAsSpace: 'Treat + as a space', spaceAsPlus: 'Write spaces as +', urlSafe: 'Base64URL (no padding)', converting: 'Converting…',
    bomNote: 'starts with a BOM (U+FEFF)', charset: 'Text encoding', save: 'Save',
    bytesShown: (charset) => `Not ${charset} text. Showing the bytes as hex.`,
    bytesTruncated: (shown, total) => `… first ${shown} of ${total} bytes shown. Copy and Save include everything.`,
    textTruncated: '… Only the beginning is shown. Copy and Save include everything.',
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
    noScript: '변환하려면 JavaScript가 필요합니다. 브라우저에서 JavaScript를 켜 주세요.',
    input: '입력', output: '결과',
    sample: '예시 넣기', clear: '모두 지우기', copy: '복사하기', copied: '복사됨',
    emptyResult: '빈 결과입니다.', waiting: '입력을 기다리는 중',
    copyFailed: '클립보드 접근에 실패했습니다.',
    signatureNote: '서명은 검증하지 않습니다.',
    exampleInput: '인코딩된 값', exampleOutput: '디코딩 결과', formatPages: '다른 형식',
    tokenDetails: '토큰 정보',
    claims: { iat: '발급', nbf: '사용 시작', exp: '만료' },
    claimStates: { expired: '만료됨', valid: '만료 전', notYetValid: '아직 사용할 수 없음', milliseconds: '밀리초로 보입니다. JWT 시간은 초 단위여야 합니다.', invalid: '숫자가 아니어서 시간으로 읽을 수 없습니다.' },
    unsigned: '서명이 없는 토큰입니다(alg: none). 누구나 내용을 바꿀 수 있습니다.', emptySignature: '서명이 비어 있습니다.',
    suggestion: '추천 형식', useResult: '결과를 입력으로', plusAsSpace: '+를 공백으로 변환', spaceAsPlus: '공백을 +로 표시', urlSafe: 'Base64URL (= 생략)', converting: '변환 중…',
    bomNote: '맨 앞에 BOM(U+FEFF) 있음', charset: '문자 인코딩', save: '저장',
    bytesShown: (charset) => `${charset} 텍스트가 아니어서 바이트를 Hex로 표시합니다.`,
    bytesTruncated: (shown, total) => `… 전체 ${total}바이트 중 처음 ${shown}바이트만 표시합니다. 복사와 저장에는 전체가 포함됩니다.`,
    textTruncated: '… 앞부분만 표시합니다. 복사와 저장에는 전체가 포함됩니다.',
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
