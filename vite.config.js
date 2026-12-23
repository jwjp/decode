import { defineConfig } from 'vite';
import { fillPage, renderSitemap } from './src/static.js';
import { pagePath, pages } from './src/pages.js';

// Lets the browser enforce the promise that input never leaves the page.
const contentSecurityPolicy = [
  "default-src 'none'",
  "script-src 'self'",
  "style-src 'self'",
  "font-src 'self'",
  // blob: is for previews of decoded images, which never leave the page.
  "img-src 'self' blob:",
  "connect-src 'none'",
  "base-uri 'none'",
  "form-action 'none'",
].join('; ');

const base = '/decode/';

export default defineConfig(({ command, isPreview }) => ({
  base: command === 'build' || isPreview ? base : '/',
  build: {
    // Inlined fonts would become data: URLs, which the policy blocks.
    assetsInlineLimit: 0,
    modulePreload: { polyfill: false },
  },
  plugins: [{
    name: 'content-security-policy',
    // The dev server needs inline styles and a WebSocket, so only builds get the policy.
    apply: 'build',
    transformIndexHtml: () => [{
      tag: 'meta',
      attrs: { 'http-equiv': 'Content-Security-Policy', content: contentSecurityPolicy },
      injectTo: 'head-prepend',
    }],
  }, {
    // Turns the built index.html into one page per language, format, and mode, plus a sitemap.
    name: 'static-pages',
    apply: 'build',
    generateBundle: {
      order: 'post',
      handler(_, bundle) {
        const template = bundle['index.html'].source;
        for (const page of pages) {
          const source = fillPage(template, page, base);
          const fileName = `${pagePath(page)}index.html`;
          if (fileName === 'index.html') bundle['index.html'].source = source;
          else this.emitFile({ type: 'asset', fileName, source });
        }
        this.emitFile({ type: 'asset', fileName: 'sitemap.xml', source: renderSitemap(base) });
      },
    },
  }, {
    name: 'dev-page',
    apply: 'serve',
    transformIndexHtml: (html) => fillPage(html, { language: 'en', format: null, mode: 'decode' }, '/'),
  }],
}));
