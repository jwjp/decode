import { createHash } from 'node:crypto';
import { readdir, readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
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
  "manifest-src 'self'",
  "worker-src 'self'",
  "base-uri 'none'",
  "form-action 'none'",
].join('; ');

const base = '/decode/';

const sha256 = (data) => createHash('sha256').update(data).digest('base64');

// Writes sw.js with the names and hashes of the files that the finished site has.
async function writeServiceWorker(directory) {
  const assets = (await readdir(join(directory, 'assets'))).sort().map((name) => `assets/${name}`);
  const fonts = assets.filter((path) => /\/noto-sans-kr-.*\.woff2$/.test(path));
  const files = { './': 'index.html' };
  for (const path of ['favicon.svg', 'icon-192.png', 'manifest.webmanifest', ...assets]) {
    if (!fonts.includes(path)) files[path] = path;
  }
  const core = {};
  for (const [url, path] of Object.entries(files)) core[url] = `sha256-${sha256(await readFile(join(directory, path)))}`;
  const replacements = {
    __VERSION__: sha256(JSON.stringify([core, fonts])).replace(/\W/g, '').slice(0, 12),
    __CORE_FILES__: JSON.stringify(core),
    __FONT_FILES__: JSON.stringify(fonts),
  };
  const template = await readFile(new URL('./src/sw.js', import.meta.url), 'utf8');
  await writeFile(join(directory, 'sw.js'), template.replace(/__[A-Z_]+__/g, (name) => replacements[name]));
}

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
    name: 'service-worker',
    apply: 'build',
    writeBundle: ({ dir }) => writeServiceWorker(dir),
  }, {
    name: 'dev-page',
    apply: 'serve',
    transformIndexHtml: (html) => fillPage(html, { language: 'en', format: null, mode: 'decode' }, '/'),
  }],
}));
