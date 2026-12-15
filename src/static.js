import { encodeHtml } from './encoders.js';
import { languages, pageDescription, pagePath, pages, pageTitle } from './pages.js';
import { renderApp } from './template.js';

const ORIGIN = 'https://jiwon.io';
const locales = { en: 'en_US', ko: 'ko_KR' };

function alternates(page, base) {
  return [
    ...languages.map((language) => [language, ORIGIN + base + pagePath({ ...page, language })]),
    ['x-default', ORIGIN + base + pagePath({ ...page, language: 'en' })],
  ];
}

function renderHead(page, base) {
  const title = encodeHtml(pageTitle(page));
  const description = encodeHtml(pageDescription(page));
  const url = ORIGIN + base + pagePath(page);
  return [
    `<meta name="description" content="${description}" />`,
    `<link rel="canonical" href="${url}" />`,
    ...alternates(page, base).map(([language, href]) => `<link rel="alternate" hreflang="${language}" href="${href}" />`),
    '<meta property="og:type" content="website" />',
    '<meta property="og:site_name" content="decode" />',
    `<meta property="og:title" content="${title}" />`,
    `<meta property="og:description" content="${description}" />`,
    `<meta property="og:url" content="${url}" />`,
    `<meta property="og:locale" content="${locales[page.language]}" />`,
    `<meta property="og:image" content="${ORIGIN}${base}og-image.png" />`,
    '<meta property="og:image:width" content="1200" />',
    '<meta property="og:image:height" content="630" />',
    '<meta name="twitter:card" content="summary_large_image" />',
    `<title>${title}</title>`,
  ].join('\n    ');
}

// Fills the markers in index.html. Replacer functions keep "$" in the text from being special.
export function fillPage(html, page, base) {
  const replacements = [
    ['<html lang="en">', `<html lang="${page.language}">`],
    ['<!-- page-head -->', renderHead(page, base)],
    ['<!-- page-body -->', renderApp({ page, mode: 'decode', selected: page.format ?? 'url', base })],
  ];
  return replacements.reduce((result, [marker, content]) => {
    if (!result.includes(marker)) throw new Error(`index.html is missing ${marker}`);
    return result.replace(marker, () => content);
  }, html);
}

export function renderSitemap(base) {
  const entries = pages.map((page) => {
    const links = alternates(page, base)
      .map(([language, href]) => `    <xhtml:link rel="alternate" hreflang="${language}" href="${href}"/>`);
    return `  <url>\n    <loc>${ORIGIN}${base}${pagePath(page)}</loc>\n${links.join('\n')}\n  </url>`;
  });
  return '<?xml version="1.0" encoding="UTF-8"?>\n'
    + '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">\n'
    + `${entries.join('\n')}\n</urlset>\n`;
}
