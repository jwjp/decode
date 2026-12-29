import { encodeFormats, formats, modeCopy } from './content.js';
import { encodeGuides } from './encode-guides.js';

export const languages = ['en', 'ko'];

// A home page (format: null) and one page per format, for each language and mode. JWT can only be decoded.
export const pages = languages.flatMap((language) => ['decode', 'encode'].flatMap((mode) => (
  [null, ...formats.map(({ id }) => id).filter((id) => mode === 'decode' || encodeFormats[id])]
    .map((format) => ({ language, format, mode }))
)));

export function pagePath({ language, format, mode }) {
  return `${language === 'ko' ? 'ko/' : ''}${format ? `${format}/` : ''}${mode === 'encode' ? 'encode/' : ''}`;
}

// Reads a path relative to the site root. Unknown paths are treated as the home page.
export function parsePath(path) {
  const parts = path.split('/').filter((part) => part && part !== 'index.html');
  const language = parts[0] === 'ko' ? 'ko' : 'en';
  if (language === 'ko') parts.shift();
  const format = formats.some(({ id }) => id === parts[0]) ? parts.shift() : null;
  const mode = parts[0] === 'encode' && (!format || encodeFormats[format]) ? 'encode' : 'decode';
  return { language, format, mode };
}

export function pageGuide({ language, format, mode }) {
  return (mode === 'encode' ? encodeGuides : guides)[format ?? 'home'][language];
}

export function pageText({ language, format, mode }) {
  const heroFirst = formats.find(({ id }) => id === format)[language].name;
  if (mode === 'encode') return { heroFirst, heroSecond: language === 'ko' ? '인코더' : 'encoder' };
  if (format === 'jwt') return { heroFirst, heroSecond: language === 'ko' ? '디코더' : 'decoder' };
  return { heroFirst, heroSecond: language === 'ko' ? '디코더 · 인코더' : 'decoder and encoder' };
}

export function pageTitle(page) {
  if (!page.format) return modeCopy[page.language][page.mode].pageTitle;
  const { heroFirst, heroSecond } = pageText(page);
  return `${heroFirst} ${heroSecond} — decode`;
}

export function pageDescription(page) {
  return page.format ? pageIntro(page) : modeCopy[page.language][page.mode].metaDescription;
}

export function pageIntro(page) {
  return page.format ? pageGuide(page).intro : modeCopy[page.language][page.mode].intro;
}

export const guides = {
  home: {
    en: {
      title: 'About this tool',
      paragraphs: [
        'Paste text and the tool suggests the formats it looks like. If the text was encoded more than once, choose "Use as input" and decode the result again.',
        'Everything runs in your browser. Your text is not sent anywhere, and the page is set up to block outside connections.',
      ],
    },
    ko: {
      title: '이 도구에 대해',
      paragraphs: [
        '텍스트를 붙여넣으면 어울리는 형식을 추천합니다. 여러 번 인코딩된 텍스트는 "결과를 입력으로"를 눌러 이어서 디코딩할 수 있습니다.',
        '모든 변환은 브라우저 안에서 이루어집니다. 텍스트를 외부로 보내지 않으며, 페이지가 외부 연결을 차단하도록 설정되어 있습니다.',
      ],
    },
  },
  url: {
    en: {
      intro: 'Decode percent-encoded URLs and query strings, or encode text for a URL, in your browser.',
      title: 'What is URL encoding?',
      paragraphs: [
        'A URL can contain only a limited set of characters. Other characters are written as their bytes, each as a percent sign and two hex digits. A comma becomes %2C.',
        'In form data and many query strings, + means a space. In the path of a URL it is a real plus sign, so turn off "Treat + as a space" there.',
      ],
      result: 'Hello, world!',
    },
    ko: {
      intro: '퍼센트 인코딩된 URL과 쿼리 문자열을 디코딩하거나, 텍스트를 URL용으로 인코딩하세요. 브라우저 안에서 처리됩니다.',
      title: 'URL 인코딩이란?',
      paragraphs: [
        'URL에는 정해진 문자만 쓸 수 있습니다. 나머지 문자는 바이트마다 퍼센트 기호와 16진수 두 자리로 적습니다. 한글 한 글자는 UTF-8에서 3바이트라서 %EC%84%B8처럼 길어집니다.',
        '폼 데이터와 많은 쿼리 문자열에서 +는 공백을 뜻합니다. URL 경로에서는 실제 더하기 기호이므로 "+를 공백으로 변환"을 끄세요. 오래된 사이트의 주소가 깨지면 문자 인코딩을 EUC-KR로 바꿔 보세요.',
      ],
      result: 'Hello, 세계!',
    },
  },
  unicode: {
    en: {
      intro: 'Turn \\u escapes into readable characters, or escape text as Unicode, in your browser.',
      title: 'What are Unicode escapes?',
      paragraphs: [
        'Programming languages and data files can write a character as its code number, such as \\u0048 for H. This keeps a file in plain ASCII.',
        'The forms \\uXXXX, \\u{X}, \\xXX, U+XXXX, and %uXXXX are supported. Emoji may appear as a pair of \\u escapes, called a surrogate pair, and are combined into one character.',
      ],
      result: 'Hello 👋',
    },
    ko: {
      intro: '\\u로 시작하는 유니코드 이스케이프를 읽을 수 있는 문자로 바꾸거나, 텍스트를 이스케이프하세요. 브라우저 안에서 처리됩니다.',
      title: '유니코드 이스케이프란?',
      paragraphs: [
        '프로그래밍 언어와 데이터 파일에서는 문자를 코드 번호로 적을 수 있습니다. 예를 들어 "안"은 \\uC548입니다. 로그나 설정 파일의 한글이 이런 모양으로 보일 때 사용하세요.',
        '\\uXXXX, \\u{X}, \\xXX, U+XXXX, %uXXXX 형식을 지원합니다. 이모지가 두 개의 \\u로 나뉜 서로게이트 쌍도 한 문자로 합칩니다.',
      ],
      result: '안녕하세요 👋',
    },
  },
  base64: {
    en: {
      intro: 'Decode Base64 to text or images, or encode text as Base64, in your browser.',
      title: 'What is Base64?',
      paragraphs: [
        'Base64 writes any data with 64 safe characters, so it can travel through email, JSON, or a URL. It is not encryption: anyone can decode it.',
        'Base64URL, which uses - and _, and data URLs are accepted too. Images can be previewed and saved, and gzip or zlib data can be decompressed.',
      ],
      result: 'Hello, world!',
    },
    ko: {
      intro: 'Base64를 텍스트나 이미지로 디코딩하거나, 텍스트를 Base64로 인코딩하세요. 브라우저 안에서 처리됩니다.',
      title: 'Base64란?',
      paragraphs: [
        'Base64는 모든 데이터를 안전한 문자 64개로 적는 방식입니다. 이메일, JSON, URL에 데이터를 담을 때 씁니다. 암호화가 아니므로 누구나 디코딩할 수 있습니다.',
        '-와 _를 쓰는 Base64URL과 data URL도 지원합니다. 이미지는 미리 보고 저장할 수 있고, gzip이나 zlib 데이터는 압축을 풀 수 있습니다.',
      ],
      result: '안녕하세요',
    },
  },
  base32: {
    en: {
      intro: 'Decode Base32 to text or bytes, or encode text and files as Base32, in your browser.',
      title: 'What is Base32?',
      paragraphs: [
        'Base32 writes data with the letters A to Z and the digits 2 to 7. It is longer than Base64, but it does not depend on uppercase and lowercase, so it is easier to read aloud and type.',
        'Setup keys for two-step login apps are Base32. They are random bytes, not text, so the result is shown as hex. Such a key works like a password: keep it private.',
      ],
      result: 'Hello, world!',
    },
    ko: {
      intro: 'Base32를 텍스트나 바이트로 디코딩하거나, 텍스트와 파일을 Base32로 인코딩하세요. 브라우저 안에서 처리됩니다.',
      title: 'Base32란?',
      paragraphs: [
        'Base32는 데이터를 영문자 A~Z와 숫자 2~7로 적는 방식입니다. Base64보다 길지만 대소문자를 구분하지 않아서 읽거나 옮겨 적기 쉽습니다.',
        '2단계 인증 앱의 설정 키가 Base32입니다. 텍스트가 아니라 무작위 바이트라서 결과는 Hex로 표시됩니다. 이 키는 비밀번호와 같으니 다른 사람에게 보여주지 마세요.',
      ],
      result: '한글',
    },
  },
  html: {
    en: {
      intro: 'Turn HTML entities into characters, or escape text for HTML, in your browser.',
      title: 'What are HTML entities?',
      paragraphs: [
        'Characters such as < and & have a special meaning in HTML. To show them as text, they are written as entities such as &lt; and &amp;.',
        'Named entities such as &copy; and numeric ones such as &#169; are both decoded. The result is shown as text and is never run as HTML.',
      ],
      result: '<h1>Hello & world</h1>',
    },
    ko: {
      intro: 'HTML 엔티티를 문자로 바꾸거나, 텍스트를 HTML용으로 이스케이프하세요. 브라우저 안에서 처리됩니다.',
      title: 'HTML 엔티티란?',
      paragraphs: [
        '<와 & 같은 문자는 HTML에서 특별한 뜻이 있습니다. 화면에 글자로 보여주려면 &lt;와 &amp; 같은 엔티티로 적어야 합니다.',
        '&copy; 같은 이름 형식과 &#169; 같은 숫자 형식을 모두 디코딩합니다. 결과는 텍스트로만 표시하고 HTML로 실행하지 않습니다.',
      ],
      result: '<h1>Hello & 안녕</h1>',
    },
  },
  hex: {
    en: {
      intro: 'Convert hexadecimal bytes to text, or text to hex, in your browser.',
      title: 'What is hex text?',
      paragraphs: [
        'Hexadecimal writes each byte as two digits from 0 to F. It is common in logs, network captures, and debuggers.',
        'Spaces, commas, colons, brackets, 0x, and \\x between bytes are ignored. Output from xxd and hexdump -C works too. If the bytes are not UTF-8, choose another text encoding or save them as a file.',
      ],
      result: 'Hello',
    },
    ko: {
      intro: '16진수 바이트를 텍스트로, 텍스트를 16진수로 바꾸세요. 브라우저 안에서 처리됩니다.',
      title: 'Hex 텍스트란?',
      paragraphs: [
        '16진수는 바이트 하나를 0부터 F까지의 두 자리로 적습니다. 로그, 네트워크 캡처, 디버거에서 자주 볼 수 있습니다.',
        '바이트 사이의 공백, 쉼표, 콜론, 괄호, 0x, \\x는 무시합니다. xxd와 hexdump -C의 출력도 그대로 붙여넣을 수 있습니다. UTF-8이 아니면 EUC-KR 같은 다른 문자 인코딩을 고르거나 파일로 저장할 수 있습니다.',
      ],
      result: '한글',
    },
  },
  binary: {
    en: {
      intro: 'Convert binary code to text, or text to binary, in your browser.',
      title: 'How does binary become text?',
      paragraphs: [
        'Computers store text as bytes, and each byte is 8 bits. In ASCII and UTF-8, 01001000 is the letter H.',
        'Enter the bits in groups of 8. Spaces between the groups are optional.',
      ],
      result: 'Hello',
    },
    ko: {
      intro: '이진수를 텍스트로, 텍스트를 이진수로 바꾸세요. 브라우저 안에서 처리됩니다.',
      title: '이진수는 어떻게 글자가 되나요?',
      paragraphs: [
        '컴퓨터는 텍스트를 바이트로 저장하고, 1바이트는 8비트입니다. ASCII와 UTF-8에서 01001000은 H입니다. 한글 한 글자는 UTF-8에서 24비트입니다.',
        '비트를 8개씩 입력하세요. 묶음 사이의 공백은 없어도 됩니다.',
      ],
      result: 'Hello',
    },
  },
  json: {
    en: {
      intro: 'Unescape a JSON string into plain text, or escape text as a JSON string, in your browser.',
      title: 'What is an escaped JSON string?',
      paragraphs: [
        'JSON text sits between double quotes, so quotes, backslashes, and line breaks inside it are written as \\", \\\\, and \\n.',
        'The surrounding quotes are optional if the text has escapes. This is useful for JSON stored inside another JSON value, which is common in logs and API responses.',
      ],
      result: 'Hello\nworld',
    },
    ko: {
      intro: 'JSON 문자열의 이스케이프를 풀거나, 텍스트를 JSON 문자열로 바꾸세요. 브라우저 안에서 처리됩니다.',
      title: 'JSON 문자열 이스케이프란?',
      paragraphs: [
        'JSON의 텍스트는 큰따옴표 안에 들어갑니다. 그래서 그 안의 따옴표, 역슬래시, 줄바꿈은 \\", \\\\, \\n으로 적습니다.',
        '이스케이프가 있으면 양쪽 따옴표는 없어도 됩니다. 로그나 API 응답에서 JSON 안에 다시 들어 있는 JSON을 읽을 때 유용합니다.',
      ],
      result: 'Hello\n안녕',
    },
  },
  'quoted-printable': {
    en: {
      intro: 'Decode quoted-printable email text and encoded subjects such as =?UTF-8?B?…?=, in your browser.',
      title: 'Why does email text look like =C3=A9?',
      paragraphs: [
        'Email was designed for plain ASCII. Quoted-printable writes every other byte as = and two hex digits, and ends a line with = when the line goes on.',
        'Subjects and names use encoded words such as =?UTF-8?Q?…?= or =?UTF-8?B?…?=. Paste either the encoded headers or the body from "Show original" in your mail program. If the body is not UTF-8, choose another text encoding.',
      ],
      result: 'Café menu',
    },
    ko: {
      intro: 'Quoted-printable 이메일 본문과 =?UTF-8?B?…?= 형식의 제목을 읽을 수 있는 글자로 바꾸세요. 브라우저 안에서 처리됩니다.',
      title: '이메일 원문은 왜 =ED=95=9C처럼 보이나요?',
      paragraphs: [
        '이메일은 원래 ASCII만 보낼 수 있었습니다. Quoted-printable은 나머지 바이트를 =와 16진수 두 자리로 적고, 줄이 이어지면 줄 끝에 =를 붙입니다.',
        '제목과 이름은 =?UTF-8?B?…?=나 =?EUC-KR?B?…?=처럼 문자 인코딩 이름을 함께 적습니다. 메일 프로그램의 "원문 보기"에서 헤더나 본문을 복사해 붙여넣으세요. 본문이 UTF-8이 아니면 문자 인코딩을 EUC-KR로 바꿔 보세요.',
      ],
      result: '회의 안내',
    },
  },
  punycode: {
    en: {
      intro: 'Read xn-- domain names, or convert an international domain name to Punycode, in your browser.',
      title: 'What does xn-- mean in a domain name?',
      paragraphs: [
        'The domain name system uses only ASCII letters, digits, and hyphens. Names with other characters are stored in a form called Punycode, which starts with xn--.',
        'You can paste a whole URL or email address. Letters from different alphabets can look the same, so an address that reads like a well-known site may still be a different one.',
      ],
      result: 'https://bücher.example/',
    },
    ko: {
      intro: 'xn--으로 시작하는 도메인을 읽거나, 한글 도메인을 Punycode로 바꾸세요. 브라우저 안에서 처리됩니다.',
      title: '도메인의 xn--은 무엇인가요?',
      paragraphs: [
        '도메인에는 영문자, 숫자, 하이픈만 저장할 수 있습니다. 그래서 한글 도메인은 xn--으로 시작하는 Punycode로 바꿔서 저장합니다. 서버 설정이나 인증서에 이 이름을 씁니다.',
        'URL이나 이메일 주소를 그대로 붙여넣어도 됩니다. 다른 문자인데 모양이 같은 글자도 있으므로, 유명한 사이트처럼 읽히는 주소라도 다른 사이트일 수 있습니다.',
      ],
      result: 'https://한글.kr/',
    },
  },
  base58: {
    en: {
      intro: 'Decode Base58 to text or bytes, or encode text as Base58, in your browser.',
      title: 'What is Base58?',
      paragraphs: [
        'Base58 leaves out 0, O, I, and l, which are easy to mix up, and symbols such as + and /. Bitcoin addresses and IPFS file names use it.',
        'An address holds bytes, not text, so its result is shown as hex. The last 4 bytes of a Bitcoin address are a checksum, which is not checked here.',
      ],
      result: 'Hello, world!',
    },
    ko: {
      intro: 'Base58을 텍스트나 바이트로 디코딩하거나, 텍스트를 Base58로 인코딩하세요. 브라우저 안에서 처리됩니다.',
      title: 'Base58이란?',
      paragraphs: [
        'Base58은 헷갈리기 쉬운 0, O, I, l과 +, / 같은 기호를 뺀 58개 문자로 데이터를 적습니다. 비트코인 주소와 IPFS 파일 이름에 씁니다.',
        '주소에는 텍스트가 아니라 바이트가 들어 있어서 결과를 Hex로 표시합니다. 비트코인 주소의 마지막 4바이트는 체크섬이며, 여기서는 검사하지 않습니다.',
      ],
      result: '안녕하세요',
    },
  },
  ascii85: {
    en: {
      intro: 'Decode Ascii85 to text or bytes, or encode text and files as Ascii85, in your browser.',
      title: 'What is Ascii85?',
      paragraphs: [
        'Ascii85, also called Base85, writes 4 bytes as 5 characters. That makes it shorter than Base64, which needs about 5.3 characters for 4 bytes.',
        'PDF and PostScript files use this form, which is often written between <~ and ~>. Other kinds of Base85, such as Z85, use different characters and are not supported.',
      ],
      result: 'Hello, world!',
    },
    ko: {
      intro: 'Ascii85를 텍스트나 바이트로 디코딩하거나, 텍스트와 파일을 Ascii85로 인코딩하세요. 브라우저 안에서 처리됩니다.',
      title: 'Ascii85란?',
      paragraphs: [
        'Base85라고도 하며, 4바이트를 문자 5개로 적습니다. 4바이트에 문자가 약 5.3개 필요한 Base64보다 짧습니다.',
        'PDF와 PostScript 파일에서 쓰는 방식이며, <~와 ~> 사이에 적는 경우가 많습니다. Z85처럼 다른 문자를 쓰는 Base85는 지원하지 않습니다.',
      ],
      result: '안녕하세요',
    },
  },
  morse: {
    en: {
      intro: 'Translate Morse code to text, or text to Morse code, in your browser.',
      title: 'How do I write Morse code as text?',
      paragraphs: [
        'Use . for a short signal and - for a long one, a space between letters, and / between words. Morse code has no lowercase letters, so the result is in capitals.',
        'Korean has its own Morse code, which uses the same signals for Hangul letters. Turn on "Korean Morse code" to read it.',
      ],
      result: 'HELLO WORLD',
    },
    ko: {
      intro: '모스 부호를 글자로, 글자를 모스 부호로 바꾸세요. 한글 모스 부호도 됩니다. 브라우저 안에서 처리됩니다.',
      title: '모스 부호는 어떻게 적나요?',
      paragraphs: [
        '짧은 신호는 ., 긴 신호는 -로 적고, 글자 사이는 공백, 단어 사이는 /로 구분합니다. 모스 부호에는 소문자가 없어서 영문 결과는 대문자로 나옵니다.',
        '한글 모스 부호는 자음과 모음을 하나씩 보냅니다. 영문과 같은 신호를 쓰므로 "한글 모스 부호"를 켜야 한글로 읽습니다. ㄲ은 ㄱ을 두 번 보내기 때문에 "학교"가 "하꾜"로 읽힐 수 있습니다.',
      ],
      result: 'HELLO WORLD',
    },
  },
  braille: {
    en: {
      intro: 'Translate Korean Braille to text, or text to Korean Braille, in your browser.',
      title: 'How is Korean Braille read?',
      paragraphs: [
        'Korean Braille writes the first consonant, vowel, and final consonant of each syllable in turn. Common syllables and words such as 가 and 그래서 have shorter signs.',
        'Some cells have more than one meaning. ⠲ is both a period and the final consonant ㅍ, so the result can be wrong, especially with English, symbols, and web addresses. English contractions are not supported.',
      ],
      result: '안녕하세요.',
    },
    ko: {
      intro: '점자를 한글로, 한글을 점자로 바꾸세요. 브라우저 안에서 처리됩니다.',
      title: '한글 점자는 어떻게 읽나요?',
      paragraphs: [
        '첫소리, 모음, 받침을 차례로 풀어서 적습니다. "가"나 "그래서"처럼 자주 쓰는 글자와 단어는 짧은 약자와 약어로 적습니다.',
        '한 점자가 여러 뜻을 가질 때도 있습니다. ⠲는 마침표이면서 받침 ㅍ이므로 결과가 틀릴 수 있고, 영어, 기호, 인터넷 주소가 섞이면 더 그렇습니다. 영어 약자는 지원하지 않습니다.',
      ],
      result: '안녕하세요.',
    },
  },
  rot13: {
    en: {
      intro: 'Decode or encode ROT13 text in your browser.',
      title: 'What is ROT13?',
      paragraphs: [
        'ROT13 replaces each letter with the one 13 places later, so A becomes N and N becomes A. The alphabet has 26 letters, so the same step turns the text back.',
        'It hides spoilers and puzzle answers from a quick look. It is not encryption and protects nothing.',
      ],
      result: 'Hello, world!',
    },
    ko: {
      intro: 'ROT13 텍스트를 브라우저 안에서 디코딩하거나 인코딩하세요.',
      title: 'ROT13이란?',
      paragraphs: [
        '영문자를 13자리 뒤의 글자로 바꾸는 방식입니다. A는 N이 되고 N은 A가 됩니다. 알파벳이 26자라서 같은 과정을 한 번 더 하면 원래대로 돌아옵니다.',
        '스포일러나 퀴즈 정답을 바로 읽히지 않게 가릴 때 씁니다. 암호화가 아니므로 비밀을 지키는 데 쓰면 안 됩니다.',
      ],
      result: 'Hello, world!',
    },
  },
  jwt: {
    en: {
      intro: 'Read the header, payload, and expiry time of a JWT in your browser, without sending the token anywhere.',
      title: 'What is inside a JWT?',
      paragraphs: [
        'A JSON Web Token has three parts separated by dots: a header, a payload, and a signature. The first two are Base64URL-encoded JSON, so anyone who has the token can read them.',
        'This tool shows the issue and expiry times in your time zone and warns about unsigned tokens. To check the signature, enter the shared secret or the public key (PEM or JWK) under "Check the signature". Until then, do not trust what the token says.',
      ],
      result: '{\n  "alg": "none",\n  "typ": "JWT"\n}\n\n{\n  "sub": "1234567890",\n  "name": "Jane Doe"\n}',
    },
    ko: {
      intro: 'JWT의 헤더, 페이로드, 만료 시간을 브라우저 안에서 확인하세요. 토큰을 외부로 보내지 않습니다.',
      title: 'JWT에는 무엇이 들어 있나요?',
      paragraphs: [
        'JSON Web Token은 점으로 구분된 헤더, 페이로드, 서명으로 이루어집니다. 앞의 두 부분은 Base64URL로 인코딩한 JSON이라서 토큰을 가진 사람은 누구나 읽을 수 있습니다.',
        '발급 시간과 만료 시간을 현지 시간으로 보여주고, 서명이 없는 토큰이면 알려줍니다. "서명 확인"에 비밀 키나 공개 키(PEM, JWK)를 넣으면 서명도 확인할 수 있습니다. 확인하기 전에는 내용을 그대로 신뢰하지 마세요.',
      ],
      result: '{\n  "alg": "none",\n  "typ": "JWT"\n}\n\n{\n  "sub": "1234567890",\n  "name": "Jane Doe"\n}',
    },
  },
};
