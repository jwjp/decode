# decode

브라우저에서 텍스트를 인코딩하거나 디코딩할 수 있는 오픈소스 도구입니다. 입력한 텍스트는 서버로 전송하지 않고 브라우저 안에서 처리합니다. 배포된 페이지에는 외부 연결을 막는 Content Security Policy가 적용되어 있고, 글꼴도 같은 사이트에서 불러옵니다.

**바로 사용하기:** https://jiwon.io/decode/

첫 방문 시 영어로 표시됩니다. 화면 위쪽의 **EN / 한국어** 버튼으로 언어를 바꿀 수 있으며, 선택한 언어는 브라우저에 저장되어 첫 페이지를 열 때 적용됩니다. [English README](README.md)

## 지원 형식

| 형식 | 디코딩 예시 | 인코딩 지원 |
| --- | --- | --- |
| URL | `%ED%95%9C+%EA%B8%80` | 퍼센트 인코딩, 공백은 `+`나 `%20`으로 표시. 디코딩할 때 `+`를 공백으로 바꿀지 선택 가능 |
| Unicode | `\uD55C\uAE00` | 비 ASCII 문자, 제어 문자, 역슬래시를 이스케이프. 이모지는 `\u{1F44B}`나 JSON·Java 방식으로 표시 |
| Base64 | `7ZWc6riA` | UTF-8 텍스트를 Base64나 Base64URL로 변환 |
| Base32 | `JBSWY3DPFQQHO33SNRSCC===` | UTF-8 텍스트나 파일을 Base32로 변환 |
| HTML 엔티티 | `&lt;div&gt;` | `&`, `<`, `>`, 따옴표, 작은따옴표 이스케이프 |
| Hex | `48 65 6C 6C 6F` | UTF-8 바이트를 16진수로 변환, 공백 표시 여부 선택 가능 |
| Binary | `01001000 01101001` | UTF-8 바이트를 8비트 이진수로 변환, 공백 표시 여부 선택 가능 |
| JSON 문자열 | `"Hello\nworld"` | 텍스트를 JSON 문자열로 이스케이프 |
| 이메일 문자 | `=?UTF-8?B?7ZWc6riA?=`, `=ED=95=9C` | Quoted-printable 본문이나 제목용 인코딩으로 변환 |
| Punycode | `https://xn--bj0bj06e.kr/` | 도메인, 이메일 주소, URL의 도메인 부분을 변환 |
| Base58 | `72k1xXWG59wUsYv7h2` | 텍스트나 작은 파일(10,000바이트까지)을 변환. 체크섬은 붙이지 않음 |
| Ascii85 | `<~87cURD_*#4DfTZ)~>` | UTF-8 텍스트나 파일을 변환 |
| 모스 부호 | `... --- ...` | 한글, 영문자, 숫자, 자주 쓰는 기호를 변환 |
| ROT13 | `Uryyb` | 영문자를 13자리씩 이동 |
| JWT / 토큰 | `header.payload.signature`, `payload.signature` | 디코딩 전용. 3부분 JWT는 Header와 Payload, 2부분 토큰은 첫 JSON 표시. |

흔히 복사하는 모양도 그대로 디코딩합니다. `xxd`와 `hexdump -C` 출력, `{0x48, 0x69}`, `0b01001000`, `U+AC00`, `%uAC00`, `%3D`로 끝나는 Base64, 바깥 따옴표가 없는 JSON 문자열을 지원합니다.

텍스트를 붙여넣으면 어울리는 형식을 추천합니다(입력 10만 자까지). 어떤 형식을 쓸지는 직접 선택합니다.

JWT는 발급, 사용 시작, 만료 시간을 현지 시간으로 표시하고, 만료되었거나 서명이 없으면 알려줍니다. **서명 확인**에서는 비밀 키, PEM 공개 키, JWK, 키 목록으로 서명을 확인할 수 있습니다(HS, RS, PS, ES 계열과 Ed25519). 키는 저장하지 않습니다.

URL, Base64, Base32, Hex, Binary, Base58, Ascii85, Quoted-printable 입력은 EUC-KR, Shift_JIS, GB18030, Big5, UTF-16LE, Windows-1252 텍스트로도 읽을 수 있습니다. 결과가 텍스트가 아니면 바이트를 Hex로 표시하고, PNG·JPEG·GIF·WebP 이미지는 미리 보여줍니다. **저장** 버튼으로 결과를 파일로 내려받을 수 있습니다. gzip과 zlib 데이터는 50MB까지 압축을 풀 수 있습니다.

결과가 JSON 객체나 배열이면 **JSON 정리**로 들여쓰기를 넣을 수 있습니다. 값은 바꾸지 않으므로 긴 숫자도 그대로 유지됩니다.

**파일 열기**를 누르거나 페이지에 파일을 끌어다 놓으면 20MB까지 입력으로 쓸 수 있습니다. Base64, Base32, Base58, Ascii85, Hex, Binary 인코딩은 바이트를 그대로 변환하고, 나머지 형식은 UTF-8 텍스트 파일만 읽습니다.

여러 번 인코딩된 텍스트는 **결과를 입력으로** 버튼으로 한 단계씩 풀 수 있습니다. **모두 풀기**를 누르면 한 번에 풀고 각 단계를 보여주며, 원하는 단계로 돌아갈 수 있습니다.

형식마다 [/decode/ko/base64/](https://jiwon.io/decode/ko/base64/)처럼 별도 주소가 있습니다. 인코더는 [/decode/ko/base64/encode/](https://jiwon.io/decode/ko/base64/encode/)처럼 뒤에 `encode/`가 붙습니다. 입력한 텍스트는 주소에 넣지 않습니다.

한 번 방문한 뒤에는 인터넷 연결 없이도 사용할 수 있고, 지원하는 브라우저에서는 앱으로 설치할 수 있습니다. 사이트 파일만 저장하며 입력한 텍스트는 저장하지 않습니다.

**글자 하나씩 보기**는 텍스트를 유니코드 번호와 UTF-8 바이트로 나누고, 폭 없는 공백처럼 보이지 않는 문자의 이름을 알려줍니다. 모스 부호는 소리로 들을 수 있습니다.

Encode에서는 **모든 형식으로 보기**에 2,000자 이하의 텍스트를 모든 형식으로 바꾼 결과가 한 번에 나타납니다.

**Decode / Encode** 스위치로 변환 방향을 선택할 수 있습니다. JWT 인코딩은 사용 가능한 토큰을 만들려면 서명이 필요하므로 제공하지 않습니다.

## 로컬 실행

Node.js 20.19+ 또는 22.12+가 필요합니다.

```bash
npm install
npm run dev
```

브라우저에서 터미널에 표시된 로컬 주소를 여세요.

## 검사 및 빌드

```bash
npm test
npm run test:e2e
npm run build
```

`test:e2e`에는 브라우저가 필요합니다. [CONTRIBUTING.md](CONTRIBUTING.md)를 참고하세요. `dist/` 폴더에 정적 사이트가 생성됩니다. `main`에 푸시하면 GitHub Pages에 배포됩니다.

## 기여

버그 제보와 기능 제안, Pull Request를 환영합니다. [CONTRIBUTING.md](CONTRIBUTING.md)를 참고하세요.

## 라이선스

MIT. [LICENSE](LICENSE)를 참고하세요. 함께 배포되는 글꼴은 SIL Open Font License 1.1을 따릅니다. [글꼴 라이선스](public/font-licenses.txt)를 참고하세요.
