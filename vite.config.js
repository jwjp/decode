import { defineConfig } from 'vite';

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

export default defineConfig(({ command, isPreview }) => ({
  base: command === 'build' || isPreview ? '/decode/' : '/',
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
  }],
}));
