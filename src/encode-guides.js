// Text for the encoder pages. The decoder pages use the guides in pages.js.
export const encodeGuides = {
  home: {
    en: {
      title: 'About the encoder',
      paragraphs: [
        'Type text or open a file, then choose a format. Files can be up to 20 MB, and Base64, Base32, Hex, and Binary keep every byte of the file as it is.',
        'Everything runs in your browser. Your text and files are not sent anywhere, and the page is set up to block outside connections.',
      ],
    },
    ko: {
      title: '인코더에 대해',
      paragraphs: [
        '텍스트를 입력하거나 파일을 열고 형식을 고르세요. 파일은 20MB까지 열 수 있으며, Base64, Base32, Hex, Binary는 파일의 바이트를 그대로 변환합니다.',
        '모든 변환은 브라우저 안에서 이루어집니다. 텍스트와 파일을 외부로 보내지 않으며, 페이지가 외부 연결을 차단하도록 설정되어 있습니다.',
      ],
    },
  },
  url: {
    en: {
      intro: 'Percent-encode text so that it is safe to put in a URL, in your browser.',
      title: 'How do I encode text for a URL?',
      paragraphs: [
        'Encode each value separately, not the whole address. Characters such as /, ?, and & are encoded too, so a complete URL would stop working.',
        'In the path of a URL, a space must be %20. In form data and many query strings it can also be +. Use "Write spaces as +" to choose.',
      ],
    },
    ko: {
      intro: '텍스트를 URL에 넣을 수 있는 퍼센트 인코딩으로 바꾸세요. 브라우저 안에서 처리됩니다.',
      title: 'URL에 넣을 텍스트는 어떻게 인코딩하나요?',
      paragraphs: [
        '주소 전체가 아니라 값을 하나씩 인코딩하세요. /, ?, & 같은 문자도 바뀌므로 주소 전체를 넣으면 링크로 쓸 수 없습니다.',
        'URL 경로의 공백은 %20이어야 합니다. 폼 데이터와 많은 쿼리 문자열에서는 +도 쓸 수 있습니다. "공백을 +로 표시"로 고르세요.',
      ],
    },
  },
  unicode: {
    en: {
      intro: 'Turn text into \\u escapes that fit in a plain ASCII file, in your browser.',
      title: 'When are Unicode escapes useful?',
      paragraphs: [
        'They let you put any character in source code or a settings file that must stay in ASCII. Letters, digits, and common symbols are left as they are.',
        'Emoji and other characters above U+FFFF are written as \\u{1F44B}. JavaScript, Rust, and Swift read this form, but JSON and Java do not.',
      ],
    },
    ko: {
      intro: '텍스트를 ASCII 파일에 넣을 수 있는 \\u 이스케이프로 바꾸세요. 브라우저 안에서 처리됩니다.',
      title: '유니코드 이스케이프는 언제 쓰나요?',
      paragraphs: [
        'ASCII로만 저장해야 하는 소스 코드나 설정 파일에 한글 같은 문자를 넣을 때 씁니다. 영문자, 숫자, 일반 기호는 그대로 둡니다.',
        '이모지처럼 U+FFFF보다 큰 문자는 \\u{1F44B} 형식으로 적습니다. JavaScript, Rust, Swift에서는 읽을 수 있지만 JSON과 Java에서는 읽을 수 없습니다.',
      ],
    },
  },
  base64: {
    en: {
      intro: 'Encode text or a file as Base64 or Base64URL, in your browser.',
      title: 'Base64 or Base64URL?',
      paragraphs: [
        'Standard Base64 uses + and / and ends with = when needed. Base64URL uses - and _ and leaves out the = here, so it can go in a URL or a file name.',
        'Text is encoded as UTF-8. A file is encoded byte for byte. The result is about a third larger than the original.',
      ],
    },
    ko: {
      intro: '텍스트나 파일을 Base64 또는 Base64URL로 인코딩하세요. 브라우저 안에서 처리됩니다.',
      title: 'Base64와 Base64URL은 무엇이 다른가요?',
      paragraphs: [
        '일반 Base64는 +와 /를 쓰고 필요하면 끝에 =를 붙입니다. Base64URL은 -와 _를 쓰고 여기서는 =를 생략하므로 URL이나 파일 이름에 넣을 수 있습니다.',
        '텍스트는 UTF-8로, 파일은 바이트 그대로 인코딩합니다. 결과는 원본보다 3분의 1쯤 커집니다.',
      ],
    },
  },
  base32: {
    en: {
      intro: 'Encode text or a file as Base32, in your browser.',
      title: 'When should I use Base32?',
      paragraphs: [
        'Use it when people have to type the value, or when a system ignores the difference between uppercase and lowercase, such as a file or domain name. Otherwise Base64 is shorter.',
        'The result ends with = until its length is a multiple of 8. Some programs expect the text without them.',
      ],
    },
    ko: {
      intro: '텍스트나 파일을 Base32로 인코딩하세요. 브라우저 안에서 처리됩니다.',
      title: 'Base32는 언제 쓰나요?',
      paragraphs: [
        '사람이 직접 입력하는 값이나, 파일 이름과 도메인처럼 대소문자를 구분하지 않는 곳에 알맞습니다. 그 밖에는 Base64가 더 짧습니다.',
        '길이가 8의 배수가 되도록 끝에 =를 붙입니다. =를 뺀 값을 요구하는 프로그램도 있습니다.',
      ],
    },
  },
  html: {
    en: {
      intro: 'Escape text so that HTML shows it as it is, in your browser.',
      title: 'Which characters are escaped?',
      paragraphs: [
        'The characters &, <, >, quotation marks, and apostrophes are replaced. The result can be used as page text or inside a quoted attribute.',
        'Other characters, including emoji and accented letters, do not need escaping on a UTF-8 page. Escaping for HTML does not make text safe inside a script or a style.',
      ],
    },
    ko: {
      intro: '텍스트가 HTML에서 그대로 보이도록 이스케이프하세요. 브라우저 안에서 처리됩니다.',
      title: '어떤 문자를 바꾸나요?',
      paragraphs: [
        '&, <, >, 큰따옴표, 작은따옴표를 바꿉니다. 결과는 페이지 본문이나 따옴표로 감싼 속성 값에 쓸 수 있습니다.',
        '한글과 이모지 같은 나머지 문자는 UTF-8 페이지에서 바꿀 필요가 없습니다. HTML 이스케이프만으로는 스크립트나 스타일 안에서 안전하지 않습니다.',
      ],
    },
  },
  hex: {
    en: {
      intro: 'Show the bytes of text or a file as hexadecimal, in your browser.',
      title: 'How is text written as hex?',
      paragraphs: [
        'Text is first turned into UTF-8 bytes, and each byte becomes two digits from 00 to FF. An English letter is one byte, and many other characters take two to four.',
        'Open a file to see its bytes exactly. The first few bytes often show the file type: a PNG image starts with 89 50 4E 47.',
      ],
    },
    ko: {
      intro: '텍스트나 파일의 바이트를 16진수로 확인하세요. 브라우저 안에서 처리됩니다.',
      title: '텍스트는 16진수로 어떻게 적나요?',
      paragraphs: [
        '텍스트를 UTF-8 바이트로 바꾼 뒤 바이트마다 00부터 FF까지 두 자리로 적습니다. 영문자는 1바이트, 한글 한 글자는 3바이트입니다.',
        '파일을 열면 바이트를 그대로 볼 수 있습니다. 처음 몇 바이트로 파일 종류를 알 수 있는 경우가 많습니다. PNG 이미지는 89 50 4E 47로 시작합니다.',
      ],
    },
  },
  binary: {
    en: {
      intro: 'Turn text or a file into binary digits, in your browser.',
      title: 'How does text become binary?',
      paragraphs: [
        'Text is first turned into UTF-8 bytes, and each byte is written as 8 bits. The letter H is 01001000.',
        'Each group of 8 is one byte, not always one character. An emoji usually takes four groups or more.',
      ],
    },
    ko: {
      intro: '텍스트나 파일을 이진수로 바꾸세요. 브라우저 안에서 처리됩니다.',
      title: '글자는 어떻게 이진수가 되나요?',
      paragraphs: [
        '텍스트를 UTF-8 바이트로 바꾼 뒤 바이트마다 8비트로 적습니다. H는 01001000입니다.',
        '8자리 묶음 하나는 글자가 아니라 바이트 하나입니다. 한글 한 글자는 묶음 3개가 됩니다.',
      ],
    },
  },
  json: {
    en: {
      intro: 'Turn text into a quoted JSON string with the right escapes, in your browser.',
      title: 'How do I put text in JSON?',
      paragraphs: [
        'The result includes the surrounding quotes, so you can paste it where a JSON value goes. Quotes, backslashes, and line breaks are escaped.',
        'To store JSON inside another JSON value, paste the inner JSON here and use the result as the value.',
      ],
    },
    ko: {
      intro: '텍스트를 따옴표와 이스케이프를 갖춘 JSON 문자열로 바꾸세요. 브라우저 안에서 처리됩니다.',
      title: 'JSON에 텍스트를 넣으려면?',
      paragraphs: [
        '결과에 양쪽 따옴표가 포함되므로 JSON 값 자리에 바로 붙여넣을 수 있습니다. 따옴표, 역슬래시, 줄바꿈은 이스케이프합니다.',
        'JSON 안에 다른 JSON을 문자열로 넣으려면, 안쪽 JSON을 여기에 붙여넣고 결과를 값으로 사용하세요.',
      ],
    },
  },  'quoted-printable': {
    en: {
      intro: 'Encode text as a quoted-printable email body or as an encoded email subject, in your browser.',
      title: 'Email body or subject?',
      paragraphs: [
        'For a body, use the text as it is and send it with the headers Content-Type: text/plain; charset=UTF-8 and Content-Transfer-Encoding: quoted-printable. Lines are kept within 76 characters.',
        'For a subject or a name, turn on "For an email subject". The text becomes one or more =?UTF-8?B?…?= words, and each new line starts with a space. Text that is already ASCII needs no encoding.',
      ],
    },
    ko: {
      intro: '텍스트를 Quoted-printable 이메일 본문이나 =?UTF-8?B?…?= 형식의 제목으로 바꾸세요. 브라우저 안에서 처리됩니다.',
      title: '본문인가요, 제목인가요?',
      paragraphs: [
        '본문은 결과를 그대로 쓰고 Content-Type: text/plain; charset=UTF-8과 Content-Transfer-Encoding: quoted-printable 헤더를 함께 보내세요. 한 줄은 76자를 넘지 않습니다.',
        '제목이나 이름은 "이메일 제목용"을 켜세요. =?UTF-8?B?…?= 단어로 바뀌며, 길면 공백으로 시작하는 새 줄로 이어집니다. ASCII 텍스트는 인코딩할 필요가 없어서 그대로 둡니다.',
      ],
    },
  },
  punycode: {
    en: {
      intro: 'Convert an international domain name to its xn-- form, in your browser.',
      title: 'When do I need the xn-- form?',
      paragraphs: [
        'Browsers convert domain names for you, but DNS records, server settings, and certificate requests usually need the ASCII form.',
        'Enter one domain, email address, or URL per line. Only the domain changes, and uppercase letters become lowercase. Encode the path of a URL with the URL encoder.',
      ],
    },
    ko: {
      intro: '한글 도메인을 xn--으로 시작하는 Punycode로 바꾸세요. 브라우저 안에서 처리됩니다.',
      title: 'xn-- 형식은 언제 필요한가요?',
      paragraphs: [
        '브라우저 주소창에서는 알아서 바뀌지만, DNS 레코드, 서버 설정, 인증서 신청에는 보통 xn-- 형식을 적어야 합니다.',
        '한 줄에 도메인, 이메일 주소, URL을 하나씩 넣으세요. 도메인 부분만 바뀌고 영문 대문자는 소문자가 됩니다. URL 경로는 URL 인코더로 바꾸세요.',
      ],
    },
  },
};
