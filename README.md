# decode

An open-source text encoder and decoder that runs in your browser. Your input is processed locally and is not sent to a server. The published page has a Content Security Policy that blocks outside connections, and its fonts are served from the same site.

**Try it:** https://jiwon.io/decode/

English is the default language. Use the **EN / 한국어** switch to change languages; your choice is saved in this browser and applies when you open the main page. [한국어 문서](README.ko.md)

## Supported formats

| Format | Decode example | Encode support |
| --- | --- | --- |
| URL | `%ED%95%9C+%EA%B8%80` | Percent encoding; spaces become `+` or `%20`. When decoding, you can choose whether `+` means a space |
| Unicode | `\uD55C\uAE00` | Escapes non-ASCII characters, controls, and backslashes, with `\u{1F44B}` or JSON and Java style pairs for emoji |
| Base64 | `7ZWc6riA` | Encodes UTF-8 text as Base64 or Base64URL |
| Base32 | `JBSWY3DPFQQHO33SNRSCC===` | Encodes UTF-8 text or a file as Base32 |
| HTML entities | `&lt;div&gt;` | Escapes `&`, `<`, `>`, quotes, and apostrophes |
| Hex | `48 65 6C 6C 6F` | Encodes UTF-8 bytes as hexadecimal pairs, with or without spaces |
| Binary | `01001000 01101001` | Encodes UTF-8 bytes as 8-bit groups, with or without spaces |
| JSON string | `"Hello\nworld"` | Quotes and escapes text as a JSON string |
| Email text | `=?UTF-8?B?7ZWc6riA?=`, `Caf=C3=A9` | Quoted-printable body, or encoded words for a subject |
| Punycode | `https://xn--bj0bj06e.kr/` | Converts the domain name in a domain, email address, or URL |
| Base58 | `72k1xXWG59wUsYv7h2` | Encodes text or a small file (up to 10,000 bytes), without a checksum |
| Ascii85 | `<~87cURD_*#4DfTZ)~>` | Encodes UTF-8 text or a file |
| Morse code | `... --- ...` | English and Korean letters, digits, and common symbols |
| Braille | `⠣⠒⠉⠻⠚⠠⠝⠬` | Korean Braille under the 2024 regulations; English is spelled out without contractions |
| ROT13 | `Uryyb` | Moves English letters 13 places |
| JWT / token | `header.payload.signature`, `payload.signature` | Decode only. Shows the header and payload of a 3-part JWT, or the first JSON object of a 2-part token. |

The decoders also accept text the way it is often copied: `xxd` and `hexdump -C` output, `{0x48, 0x69}`, `0b01001000`, `U+AC00`, `%uAC00`, Base64 ending in `%3D`, and JSON strings without their outer quotes.

When you paste text, the tool suggests the formats it looks like (for input up to 100,000 characters). You choose which one to use.

For a JWT, the issue, start, and expiry times are shown in your time zone, along with a warning if the token is expired or unsigned. **Check the signature** compares it with a shared secret, a PEM public key, a JWK, or a key set (HS, RS, PS, and ES algorithms, and Ed25519). The key is not saved.

URL, Base64, Base32, Hex, Binary, Base58, Ascii85, and quoted-printable input can also be read as EUC-KR, Shift_JIS, GB18030, Big5, UTF-16LE, or Windows-1252 text. If the result is not text, its bytes are shown as hex, with a preview for PNG, JPEG, GIF, and WebP images. **Save** downloads the result as a file. gzip and zlib data can be decompressed, up to 50 MB.

When the result is a JSON object or array, **Format JSON** indents it without changing any value, so long numbers keep every digit.

**Open file**, or drop a file on the page, to use a file of up to 20 MB as the input. Base64, Base32, Base58, Ascii85, Hex, and Binary encoding keep every byte; other formats need UTF-8 text.

For text that was encoded more than once, **Use as input** moves the result back to the input so you can decode it one step at a time. **Decode all steps** does this at once, including gzip and zlib data, and lists each step, so you can go back to any of them.

Each format has its own address, such as [/decode/base64/](https://jiwon.io/decode/base64/) and [/decode/ko/base64/](https://jiwon.io/decode/ko/base64/). Encoders have their own too, such as [/decode/base64/encode/](https://jiwon.io/decode/base64/encode/). Your text is never put in the address.

After the first visit the site also works without a connection, and browsers that support it can install it as an app. Only the files of the site are stored, never your text.

**Look at each character** splits the text into Unicode code points and UTF-8 bytes, and names characters that cannot be seen, such as a zero-width space. Morse code can be played as sound.

Braille follows the Hangul part of the [Korean Braille Regulations](https://www.law.go.kr/admRulInfoP.do?admRulSeq=2100000235796) (2024). Old Hangul, Chinese characters, math formulas, and English contractions are not supported. One cell can have several meanings, so reading Braille back is not always exact. Ask a Braille transcriber to check text for signs and print.

In Encode, **See it in every format** shows your text in all formats at once, for text of up to 2,000 characters.

Use the **Decode / Encode** switch to choose a direction. JWT is available only in Decode because encoding a usable JWT requires signing.

## Run locally

Requires Node.js 20.19+ or 22.12+.

```bash
npm install
npm run dev
```

Open the local URL printed by Vite.

## Test and build

```bash
npm test
npm run test:e2e
npm run build
```

`test:e2e` needs a browser; see [CONTRIBUTING.md](CONTRIBUTING.md). The static site is generated in `dist/` and is deployed to GitHub Pages on pushes to `main`.

## Contributing

Bug reports, feature requests, and pull requests are welcome. See [CONTRIBUTING.md](CONTRIBUTING.md).

## License

MIT. See [LICENSE](LICENSE). The bundled fonts use the SIL Open Font License 1.1; see [font licenses](public/font-licenses.txt).
