import { readFile } from 'node:fs/promises';
import { createHmac } from 'node:crypto';
import { gzipSync } from 'node:zlib';
import { expect, test } from '@playwright/test';

const input = (page) => page.locator('#input');
const output = (page) => page.locator('#output');
const status = (page) => page.locator('#result-status');
const suggestions = (page) => page.locator('#suggestions button');
const format = (page, id) => page.locator(`[data-format="${id}"]`);

function token(payload, header = { alg: 'HS256' }, signature = 'c2ln') {
  const encode = (value) => Buffer.from(JSON.stringify(value)).toString('base64url');
  return `${encode(header)}.${encode(payload)}.${signature}`;
}

test.beforeEach(async ({ page }) => {
  await page.goto('./');
});

test('loads without errors or outside requests, and the policy blocks sending data out', async ({ page, baseURL }) => {
  const origins = new Set();
  const errors = [];
  page.on('request', (request) => origins.add(new URL(request.url()).origin));
  page.on('console', (message) => { if (message.type() === 'error') errors.push(message.text()); });
  page.on('pageerror', (error) => errors.push(error.message));
  await page.reload({ waitUntil: 'networkidle' });
  expect([...origins]).toEqual([new URL(baseURL).origin]);
  expect(errors).toEqual([]);
  const result = await page.evaluate(() => fetch('https://example.com/').then(() => 'sent', () => 'blocked'));
  expect(result).toBe('blocked');
});

test('input and output fit in a small laptop window', async ({ page }) => {
  await page.setViewportSize({ width: 1366, height: 768 });
  await expect(input(page)).toBeInViewport({ ratio: 1 });
  await expect(output(page)).toBeInViewport({ ratio: 1 });
});

for (const width of [320, 390, 800]) {
  test(`no horizontal scrolling at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 800 });
    for (const language of ['ko', 'en']) {
      await page.locator(`[data-language="${language}"]`).click();
      await input(page).fill('\\x48\\x65\\x6C');
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
      const overflowing = await page.locator('.panel-top').evaluateAll((headers) => headers
        .filter((header) => header.scrollWidth > header.clientWidth || header.scrollHeight > header.clientHeight).length);
      expect(overflowing).toBe(0);
    }
  });
}

test('decodes nested encodings with suggestions and "Use as input"', async ({ page }) => {
  await input(page).fill('SGVsbG8lMkM=');
  await suggestions(page).filter({ hasText: 'Base64' }).click();
  await expect(output(page)).toHaveText('Hello%2C');
  await page.locator('#use-result-button').click();
  await expect(input(page)).toHaveValue('Hello%2C');
  await suggestions(page).filter({ hasText: 'URL' }).click();
  await expect(output(page)).toHaveText('Hello,');
  await expect(suggestions(page)).toHaveCount(0);
});

test('all steps of nested encodings can be decoded at once and revisited', async ({ page }) => {
  const steps = page.locator('#steps button');
  const text = Buffer.from('%26lt%3Bb%26gt%3B').toString('base64');
  await input(page).fill(text);
  await page.locator('#all-steps-button').click();
  await expect(output(page)).toHaveText('<b>');
  await expect(steps).toHaveCount(3);
  await expect(page).toHaveURL(/\/decode\/html\/$/);
  await steps.nth(0).click();
  await expect(input(page)).toHaveValue(text);
  await expect(output(page)).toHaveText('%26lt%3Bb%26gt%3B');
  await expect(steps.nth(0)).toBeFocused();
  await page.locator('[data-language="ko"]').click();
  await expect(steps.nth(0)).toHaveAttribute('aria-current', 'step');
  await input(page).fill('%ED%95%9C');
  await expect(page.locator('#steps')).toBeHidden();
  await expect(page.locator('#all-steps-button')).toBeHidden();
});

test('compressed text is decoded in one go', async ({ page }) => {
  await input(page).fill(encodeURIComponent(gzipSync('%ED%95%9C').toString('base64')));
  await page.locator('#all-steps-button').click();
  await expect(output(page)).toHaveText('한');
  await expect(page.locator('#steps button')).toHaveCount(3);
  await page.locator('#steps button').nth(1).click();
  await expect(output(page)).toHaveText('%ED%95%9C');
  await expect(status(page)).toHaveText('Decompressed gzip');
  await expect(page.locator('#steps button').nth(1)).toBeFocused();
  // The step stays decompressed when the page is drawn again.
  await page.locator('[data-language="ko"]').click();
  await expect(output(page)).toHaveText('%ED%95%9C');
});

test('hidden characters in a result can be found', async ({ page }) => {
  const section = page.locator('#characters');
  await input(page).fill('a%E2%80%8Bb%F0%9F%91%8D%F0%9F%8F%BD');
  await section.locator('summary').click();
  await expect(section.locator('#character-list > li')).toHaveCount(4);
  await expect(section.locator('#character-list > li').nth(1)).toContainText('U+200B zero-width space E2 80 8B');
  await expect(page.locator('#character-note')).toContainText('1 character here');
  await page.locator('[data-language="ko"]').click();
  await expect(section.locator('#character-list > li').last()).toContainText('피부색');
  await input(page).fill('abc');
  await expect(section.locator('#character-list > li')).toHaveCount(3);
  await input(page).fill('%FF');
  await expect(section).toBeHidden();
});

test('Korean text becomes Braille and back', async ({ page }) => {
  await page.goto('ko/braille/encode/');
  await input(page).fill('그래서 꽃을 샀다.');
  await expect(output(page)).toHaveText('⠁⠎⠀⠠⠈⠥⠆⠮⠀⠇⠌⠊⠲');
  await page.locator('#use-result-button').click();
  await page.locator('[data-mode="decode"]').click();
  await expect(output(page)).toHaveText('그래서 꽃을 샀다.');
  await page.locator('[data-mode="encode"]').click();
  await input(page).fill('안녕 👋');
  await expect(output(page)).toContainText('점자로 적을 수 없는 문자');
});

test('Morse code can be played and stopped', async ({ page }) => {
  test.skip(await page.evaluate(() => typeof AudioContext !== 'function'), 'This browser build has no Web Audio.');
  const button = page.locator('#sound-button');
  await expect(button).toBeHidden();
  await page.goto('morse/encode/');
  await input(page).fill('SOS '.repeat(20));
  await button.click();
  await expect(button).toContainText('Stop');
  await button.click();
  await expect(button).toContainText('Play');
  // New input stops the old sound, and a short one ends by itself.
  await button.click();
  await input(page).fill('E');
  await expect(button).toContainText('Play');
  await button.click();
  await expect(button).toContainText('Stop');
  await expect(button).toContainText('Play');
  await format(page, 'url').click();
  await expect(button).toBeHidden();
});

test('text can be seen in every format at once', async ({ page }) => {
  const rows = page.locator('#gallery li');
  await input(page).fill('Hi');
  await expect(page.locator('#gallery')).toBeHidden();
  await page.goto('encode/');
  await expect(page.locator('#gallery')).toBeHidden();
  await input(page).fill('Hi 👋');
  await expect(rows).toHaveCount(await page.locator('.format-card').count());
  await expect(rows.filter({ hasText: 'Base64' }).locator('code')).toHaveText('SGkg8J+Riw==');
  await expect(rows.filter({ hasText: 'Morse' })).toContainText('cannot be written');
  await input(page).fill('Hi');
  await expect(rows.filter({ hasText: 'Morse' }).locator('code')).toHaveText('.... ..');
  await rows.filter({ hasText: 'ROT13' }).locator('.gallery-name').click();
  await expect(output(page)).toHaveText('Uv');
  await expect(page).toHaveURL(/\/rot13\/encode\/$/);
  await input(page).fill('a'.repeat(2001));
  await expect(rows.first()).toBeHidden();
  await expect(page.locator('#gallery-note')).toContainText('2000');
  await page.setViewportSize({ width: 320, height: 800 });
  await input(page).fill('안녕'.repeat(200));
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
});

test('changing an option updates every step', async ({ page }) => {
  const steps = page.locator('#steps button');
  await input(page).fill('a%2Bb%252Bc+d');
  await page.locator('#all-steps-button').click();
  await expect(steps.nth(1)).toHaveText('URL a+b%2Bc d');
  await steps.nth(0).click();
  await page.locator('#plusAsSpace').uncheck();
  await expect(output(page)).toHaveText('a+b%2Bc+d');
  await expect(steps.nth(1)).toHaveText('URL a+b%2Bc+d');
  await steps.nth(1).click();
  await expect(output(page)).toHaveText('a+b+c+d');
});

test('long steps do not widen a small page', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 800 });
  await input(page).fill(Buffer.from(encodeURIComponent('한글'.repeat(50))).toString('base64'));
  await page.locator('#all-steps-button').click();
  const right = (selector) => page.locator(selector).evaluate((element) => element.getBoundingClientRect().right);
  expect(await right('#steps li:first-child button')).toBeLessThanOrEqual(await right('.editor-grid'));
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
});

test('"Use as input" keeps CRLF line endings', async ({ page }) => {
  await format(page, 'hex').click();
  await input(page).fill('41 0D 0A 42');
  await page.locator('#use-result-button').click();
  await page.locator('[data-mode="encode"]').click();
  await expect(output(page)).toHaveText('41 0D 0A 42');
});

test('the plus option changes URL decoding and survives a language change', async ({ page }) => {
  await input(page).fill('a+b%2Bc');
  await expect(output(page)).toHaveText('a b+c');
  await page.locator('#plusAsSpace').uncheck();
  await expect(output(page)).toHaveText('a+b+c');
  await page.locator('[data-language="ko"]').click();
  await expect(output(page)).toHaveText('a+b+c');
  await format(page, 'hex').click();
  await expect(page.locator('[data-option="plusAsSpace"]')).toBeHidden();
});

test('encoding options change the result and survive a language change', async ({ page }) => {
  await page.locator('[data-mode="encode"]').click();
  await input(page).fill('🚀 a');
  await expect(output(page)).toHaveText('%F0%9F%9A%80+a');
  await page.locator('#spaceAsPlus').uncheck();
  await expect(output(page)).toHaveText('%F0%9F%9A%80%20a');
  await format(page, 'base64').click();
  await expect(page.locator('[data-option="spaceAsPlus"]')).toBeHidden();
  await input(page).fill('🚀');
  await page.locator('#urlSafe').check();
  await expect(output(page)).toHaveText('8J-agA');
  await page.locator('[data-language="ko"]').click();
  await expect(output(page)).toHaveText('8J-agA');
  await page.locator('[data-mode="decode"]').click();
  await expect(page.locator('[data-option="urlSafe"]')).toBeHidden();
});

test('email text and Punycode options appear only where they apply', async ({ page }) => {
  await input(page).fill('=?EUC-KR?B?x9Gx2w==?=');
  await suggestions(page).filter({ hasText: 'Email text' }).click();
  await expect(output(page)).toHaveText('한글');
  await expect(page).toHaveURL(/\/decode\/quoted-printable\/$/);
  await page.locator('[data-mode="encode"]').click();
  await input(page).fill('한글');
  await expect(output(page)).toHaveText('=ED=95=9C=EA=B8=80');
  await page.locator('#emailHeader').check();
  await expect(output(page)).toHaveText('=?UTF-8?B?7ZWc6riA?=');
  await format(page, 'punycode').click();
  await expect(page.locator('.option:visible')).toHaveCount(0);
  await expect(output(page)).toHaveText('xn--bj0bj06e');
  await input(page).fill('한글 도메인');
  await expect(output(page)).toHaveClass(/error/);
  await format(page, 'hex').click();
  await input(page).fill('AB');
  await page.locator('#separateBytes').uncheck();
  await expect(output(page)).toHaveText('4142');
});

test('HTML entities are decoded as text and never run', async ({ page }) => {
  await format(page, 'html').click();
  await input(page).fill('&lt;b&gt; &copy; </textarea><img src=x onerror="window.ran = true">');
  await expect(output(page)).toHaveText('<b> © </textarea><img src=x onerror="window.ran = true">');
  expect(await page.evaluate(() => window.ran)).toBeUndefined();
});

test('HTML decoding keeps CR characters', async ({ page }) => {
  await format(page, 'html').click();
  await input(page).fill('a&#13;&#10;b');
  expect(await output(page).evaluate((element) => element.textContent)).toBe('a\r\nb');
  // The input itself can hold CR too.
  await format(page, 'hex').click();
  await input(page).fill('41 0D 0A 42');
  await page.locator('#use-result-button').click();
  await format(page, 'html').click();
  expect(await output(page).evaluate((element) => element.textContent)).toBe('A\r\nB');
});

test('only the start of long text is shown, but all of it is saved', async ({ page }) => {
  await format(page, 'base64').click();
  await input(page).fill(Buffer.from('😀'.repeat(150_000)).toString('base64'));
  // Laying out this much text takes Firefox seconds on a busy computer.
  await expect(output(page)).toContainText('Only the beginning is shown', { timeout: 15_000 });
  await expect(page.locator('#output-count')).toHaveText('150000 characters');
  const [download] = await Promise.all([page.waitForEvent('download'), page.locator('#save-button').click()]);
  expect(await readFile(await download.path(), 'utf8')).toBe('😀'.repeat(150_000));
});

test('a file is encoded byte for byte and replaced by typing', async ({ page }) => {
  await page.goto('base64/encode/');
  const buffer = Buffer.from([0xff, 0x00, 0x0d, 0x0a]);
  await page.locator('#file-input').setInputFiles({ name: 'data.bin', mimeType: 'application/octet-stream', buffer });
  await expect(output(page)).toHaveText(buffer.toString('base64'));
  await expect(page.locator('#input-count')).toHaveText('data.bin · 4 bytes');
  await page.locator('[data-language="ko"]').click();
  await format(page, 'hex').click();
  await expect(output(page)).toHaveText('FF 00 0D 0A');
  await format(page, 'url').click();
  await expect(status(page)).toContainText('인코딩할 수 없는');
  await expect(output(page)).toContainText('UTF-8 텍스트 파일이 아닙니다');
  await input(page).fill('a');
  await expect(output(page)).toHaveText('a');
  await expect(page.locator('#input-count')).toHaveText('1 문자');
});

test('a dropped text file is decoded, and other files are refused', async ({ page }) => {
  const drop = async (name, bytes) => {
    const dataTransfer = await page.evaluateHandle(([fileName, content]) => {
      const transfer = new DataTransfer();
      transfer.items.add(new File([Uint8Array.from(content)], fileName));
      return transfer;
    }, [name, bytes]);
    await page.dispatchEvent('footer', 'drop', { dataTransfer });
  };
  await drop('a.txt', [...Buffer.from('%ED%95%9C')]);
  await expect(output(page)).toHaveText('한');
  await drop('b.bin', [0xff, 0xfe, 0xff]);
  await expect(status(page)).toContainText('not UTF-8 text');
  await expect(input(page)).toHaveValue('%ED%95%9C');
});

test('files over the size limit are refused', async ({ page }) => {
  await page.evaluate(() => {
    const transfer = new DataTransfer();
    transfer.items.add(new File([new Uint8Array(20_000_001)], 'big.bin'));
    window.dispatchEvent(new DragEvent('drop', { dataTransfer: transfer, cancelable: true }));
  });
  await expect(status(page)).toContainText('over 20 MB');
});

test('invalid input shows an error and disables the result buttons', async ({ page }) => {
  await input(page).fill('%ZZ');
  await expect(output(page)).toHaveClass(/error/);
  await expect(input(page)).toHaveAttribute('aria-invalid', 'true');
  await expect(page.locator('#copy-button')).toBeDisabled();
  await expect(page.locator('#use-result-button')).toBeDisabled();
  await page.locator('#clear-button').click();
  await expect(input(page)).not.toHaveAttribute('aria-invalid');
});

test('long input is converted after a pause', async ({ page }) => {
  await format(page, 'hex').click();
  await input(page).fill('41 '.repeat(100_000));
  await expect(page.locator('#output-count')).toHaveText('100000 characters');
  await expect(status(page)).toHaveText('Decoded');
});

test('bytes can be read as EUC-KR', async ({ page }) => {
  await input(page).fill('%C7%D1%B1%DB');
  await expect(output(page)).toHaveText('C7 D1 B1 DB');
  await expect(status(page)).toContainText('Not UTF-8');
  await page.locator('#charset').selectOption('euc-kr');
  await expect(output(page)).toHaveText('한글');
  await page.locator('[data-language="ko"]').click();
  await expect(output(page)).toHaveText('한글');
  await format(page, 'unicode').click();
  await expect(page.locator('[data-option="charset"]')).toBeHidden();
});

test('a Base64 image is previewed and saved unchanged', async ({ page }) => {
  const png = 'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==';
  await format(page, 'base64').click();
  await input(page).fill(`data:image/png;base64,${png}`);
  await expect(page.locator('#preview img')).toBeVisible();
  await expect(page.locator('#use-result-button')).toBeDisabled();
  const [download] = await Promise.all([page.waitForEvent('download'), page.locator('#save-button').click()]);
  expect(download.suggestedFilename()).toBe('decoded.png');
  expect((await readFile(await download.path())).toString('base64')).toBe(png);
  // A damaged image has no preview, and a new result removes the old one.
  await input(page).fill('iVBORw0KGgo=');
  await expect(status(page)).toContainText('PNG');
  await expect(page.locator('#preview')).toBeHidden();
});

test('text is saved as a text file', async ({ page }) => {
  await input(page).fill('%ED%95%9C');
  const [download] = await Promise.all([page.waitForEvent('download'), page.locator('#save-button').click()]);
  expect(download.suggestedFilename()).toBe('decoded.txt');
  expect(await readFile(await download.path(), 'utf8')).toBe('한');
});

test('only the start of large binary data is shown', async ({ page }) => {
  await format(page, 'hex').click();
  await input(page).fill('FF'.repeat(60_000));
  await expect(output(page)).toContainText('first 10000 of 60000 bytes');
  await expect(page.locator('#output-count')).toHaveText('60000 bytes');
});

test('JWT details show expiry and unsigned tokens', async ({ page }) => {
  const details = page.locator('#token-details li');
  const now = Math.floor(Date.now() / 1000);
  await format(page, 'jwt').click();
  await input(page).fill(token({ iat: now - 60, exp: now + 3600 }));
  await expect(details).toHaveCount(2);
  await expect(details.last()).toContainText('Not expired');
  await input(page).fill(token({ exp: now - 60 }, { alg: 'none' }, ''));
  await expect(details.first()).toContainText('Expired');
  await expect(details.last()).toContainText('alg: none');
  await format(page, 'url').click();
  await expect(page.locator('#token-details')).toBeHidden();
});

test('a JWT signature is checked with a key that is never stored', async ({ page }) => {
  const result = page.locator('#verify-status');
  const signed = token({ sub: '1' }).replace(/\.[^.]*$/, '');
  await format(page, 'jwt').click();
  await input(page).fill(`${signed}.${createHmac('sha256', 'key').update(signed).digest('base64url')}`);
  await page.locator('#verify summary').click();
  await page.locator('#verify-key').fill('key');
  await expect(result).toHaveText('The signature matches this key.');
  await page.locator('[data-language="ko"]').click();
  await expect(result).toHaveText('서명이 이 키와 일치합니다.');
  await page.locator('#verify-key').fill('other');
  await expect(result).toHaveText('서명이 이 키와 일치하지 않습니다.');
  expect(await page.evaluate(() => JSON.stringify([{ ...localStorage }, { ...sessionStorage }]))).not.toContain('other');
  await page.locator('#clear-button').click();
  await expect(page.locator('#verify')).toBeHidden();
  await expect(page.locator('#verify-key')).toHaveValue('');
  // An unsigned token has nothing to check.
  await input(page).fill(token({}, { alg: 'none' }, ''));
  await expect(page.locator('#token-details')).toBeVisible();
  await expect(page.locator('#verify')).toBeHidden();
});

test('gzip data is decompressed and its JSON formatted', async ({ page }) => {
  const button = page.locator('#decompress-button');
  const pretty = page.locator('[data-option="prettyJson"]');
  await format(page, 'base64').click();
  await input(page).fill(gzipSync('{"id":12345678901234567890}').toString('base64'));
  await expect(status(page)).toContainText('gzip');
  await button.click();
  await expect(output(page)).toHaveText('{"id":12345678901234567890}');
  await expect(status(page)).toHaveText('Decompressed gzip');
  await expect(button).toBeHidden();
  await page.locator('#use-result-button').click();
  await format(page, 'html').click();
  await pretty.locator('input').check();
  expect(await output(page).textContent()).toBe('{\n  "id": 12345678901234567890\n}');
  await input(page).fill('text');
  await expect(pretty).toBeHidden();
  await format(page, 'base64').click();
  await input(page).fill(gzipSync('some text').subarray(0, 20).toString('base64'));
  await button.click();
  await expect(status(page)).toContainText('damaged');
});

test('format pages work without JavaScript', async ({ browser, baseURL }) => {
  const context = await browser.newContext({ javaScriptEnabled: false, baseURL });
  const page = await context.newPage();
  await page.goto('ko/base64/');
  await expect(page).toHaveTitle('Base64 디코더 · 인코더 — decode');
  await expect(page.locator('h1')).toHaveText('Base64 디코더 · 인코더');
  await expect(page.locator('.no-script')).toBeVisible();
  await page.locator('.guide a', { hasText: 'Hex' }).click();
  await expect(page).toHaveURL(/\/decode\/ko\/hex\/$/);
  await context.close();
});

test('a format page opens its format, and the static page matches the running one', async ({ page, request }) => {
  for (const path of ['ko/html/', 'jwt/', 'ko/quoted-printable/', 'punycode/', 'ko/punycode/encode/', 'ko/base64/encode/', 'html/encode/']) {
    const html = await (await request.get(path)).text();
    await page.goto(path);
    await expect(format(page, path.replace(/^ko\/|encode\/$/g, '').slice(0, -1))).toHaveAttribute('aria-pressed', 'true');
    await page.locator('#sample-button').click();
    await expect(output(page)).toHaveText(await page.locator('.guide-example dd').last().innerText());
    const guide = await page.evaluate((source) => {
      const staticPage = new DOMParser().parseFromString(source, 'text/html');
      return ['#guide', '.format-grid', '.intro'].map((selector) => (
        staticPage.querySelector(selector).innerHTML === document.querySelector(selector).innerHTML
      ));
    }, html);
    expect(guide).toEqual([true, true, true]);
  }
});

test('the address follows the format and language but never the text', async ({ page }) => {
  await input(page).fill('secret');
  await format(page, 'hex').click();
  await expect(page).toHaveURL(/\/decode\/hex\/$/);
  await page.locator('[data-language="ko"]').click();
  await expect(page).toHaveURL(/\/decode\/ko\/hex\/$/);
  await expect(input(page)).toHaveValue('secret');
  await format(page, 'jwt').click();
  await page.locator('[data-mode="encode"]').click();
  await expect(page).toHaveURL(/\/decode\/ko\/url\/encode\/$/);
  await page.reload();
  await expect(page.locator('[data-mode="encode"]')).toHaveAttribute('aria-pressed', 'true');
  await expect(page).toHaveTitle('URL 인코더 — decode');
  await format(page, 'hex').click();
  const href = (selector) => page.locator(selector).getAttribute('href');
  expect(await href('link[rel="canonical"]')).toBe('https://jiwon.io/decode/ko/hex/encode/');
  expect(await href('link[hreflang="en"]')).toBe('https://jiwon.io/decode/hex/encode/');
  expect(await href('link[hreflang="x-default"]')).toBe('https://jiwon.io/decode/hex/encode/');
});

test('every page in the sitemap exists', async ({ request, baseURL }) => {
  const sitemap = await (await request.get('sitemap.xml')).text();
  const paths = [...sitemap.matchAll(/<loc>(.*?)<\/loc>/g)].map(([, url]) => new URL(url).pathname);
  expect(paths).toHaveLength(66);
  for (const path of paths) {
    const html = await (await request.get(new URL(path, baseURL).href)).text();
    expect(html).toContain(`rel="canonical" href="https://jiwon.io${path}"`);
  }
  expect((await request.get('og-image.png')).headers()['content-type']).toBe('image/png');
});

test('the language choice is remembered', async ({ page }) => {
  await page.locator('[data-language="ko"]').click();
  await page.goto('./');
  await expect(page).toHaveURL(/\/decode\/ko\/$/);
  await expect(page.locator('html')).toHaveAttribute('lang', 'ko');
  await expect(page.locator('#output-title')).toHaveText('결과');
});

test('the site opens without a connection after one visit', async ({ page, context }) => {
  await page.evaluate(() => navigator.serviceWorker.ready);
  await context.setOffline(true);
  await page.goto('ko/base64/encode/');
  await expect(page).toHaveTitle('Base64 인코더 — decode');
  await expect(page.locator('html')).toHaveAttribute('lang', 'ko');
  await input(page).fill('한글');
  await expect(output(page)).toHaveText('7ZWc6riA');
  expect(await page.evaluate(() => document.fonts.load('16px "DM Mono"').then((fonts) => fonts.length))).toBe(1);
  // Only files of the site are stored, never the text.
  const stored = await page.evaluate(async () => {
    const keys = await Promise.all((await caches.keys()).map(async (name) => (await caches.open(name)).keys()));
    return keys.flat().map(({ url }) => url);
  });
  expect(stored.some((url) => /noto-sans-kr-.*\.css$/.test(url))).toBe(true);
  expect(stored.every((url) => /\/decode\/(?:$|assets\/|[\w-]+\.\w+$)/.test(url))).toBe(true);
});

test('the app manifest and its icons exist', async ({ request }) => {
  const manifest = await (await request.get('manifest.webmanifest')).json();
  for (const { src, type } of manifest.icons) {
    expect((await request.get(src)).headers()['content-type']).toBe(type);
  }
});
