import test from 'node:test';
import assert from 'node:assert/strict';
import { formats } from './content.js';
import { decoders } from './decoders.js';
import { guides, languages, pageDescription, pagePath, pages, pageTitle, parsePath } from './pages.js';
import { fillPage, renderSitemap } from './static.js';

test('page paths can be read back', () => {
  for (const page of pages) assert.deepEqual(parsePath(pagePath(page)), page);
  assert.deepEqual(parsePath('ko/base64/index.html'), { language: 'ko', format: 'base64' });
  assert.deepEqual(parsePath('missing/'), { language: 'en', format: null });
});

test('every page has its own title and description', () => {
  assert.equal(pages.length, 18);
  assert.equal(new Set(pages.map((page) => pageTitle(page))).size, pages.length);
  assert.equal(new Set(pages.map((page) => pageDescription(page))).size, pages.length);
});

test('guide examples match what the decoders return', () => {
  // The HTML decoder needs a browser, so the browser tests cover it.
  for (const format of formats.filter(({ id }) => id !== 'html')) {
    for (const language of languages) {
      assert.equal(decoders[format.id](format[language].sample), guides[format.id][language].result, `${format.id} ${language}`);
    }
  }
});

test('static pages contain their own metadata and escaped content', () => {
  const template = '<html lang="en"><!-- page-head --><!-- page-body -->';
  const html = fillPage(template, { language: 'ko', format: 'html' }, '/decode/');
  assert.match(html, /<html lang="ko">/);
  assert.match(html, /rel="canonical" href="https:\/\/jiwon\.io\/decode\/ko\/html\/"/);
  assert.match(html, /hreflang="en" href="https:\/\/jiwon\.io\/decode\/html\/"/);
  assert.match(html, /&amp;lt;h1&amp;gt;/);
  assert.match(html, /&lt;h1&gt;Hello &amp; 안녕&lt;\/h1&gt;/);
  assert.throws(() => fillPage('<html>', { language: 'en', format: null }, '/'), /missing/);
});

test('the sitemap lists every page', () => {
  assert.equal(renderSitemap('/decode/').match(/<loc>/g).length, pages.length);
});
