// Lets the site open without a connection. The build in vite.config.js fills in the names in capitals.
// Nothing here sees the text being converted: only files of this site are requested and stored.
const CORE = 'decode-core-__VERSION__';
// The Korean font has over 100 files, so each one is stored when it is first used.
const FONTS = 'decode-fonts';
const coreFiles = __CORE_FILES__;
const fontFiles = __FONT_FILES__;
const { scope } = self.registration;
const urlOf = (path) => new URL(path, scope).href;

self.addEventListener('install', (event) => {
  // The hashes keep a half-finished deployment from being stored.
  const requests = Object.entries(coreFiles).map(([path, integrity]) => new Request(urlOf(path), { cache: 'no-cache', integrity }));
  event.waitUntil(caches.open(CORE).then((cache) => cache.addAll(requests)));
});

self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    // Other tools share this origin, so touch only the caches of this one.
    for (const name of await caches.keys()) {
      if (name.startsWith('decode-') && name !== CORE && name !== FONTS) await caches.delete(name);
    }
    const fonts = await caches.open(FONTS);
    const current = new Set(fontFiles.map(urlOf));
    for (const request of await fonts.keys()) {
      if (!current.has(request.url)) await fonts.delete(request);
    }
    await self.clients.claim();
  })());
});

async function loadFont(request) {
  const cache = await caches.open(FONTS);
  const kept = await cache.match(request.url);
  if (kept) return kept;
  const response = await fetch(request);
  if (response.ok) await cache.put(request.url, response.clone()).catch(() => { /* No room. */ });
  return response;
}

const coreUrls = new Set(Object.keys(coreFiles).map(urlOf));
const fontUrls = new Set(fontFiles.map(urlOf));

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET' || !request.url.startsWith(scope)) return;
  const url = request.url.replace(/[?#].*$/, '');
  if (request.mode === 'navigate') {
    // Pages come from the network, so an update shows at once. Any page can start from the main one,
    // because the script draws the page that belongs to the address.
    if (url.endsWith('/')) event.respondWith(fetch(request).catch(async () => (await caches.match(urlOf('./'))) ?? Response.error()));
  } else if (fontUrls.has(url)) {
    event.respondWith(loadFont(request));
  } else if (coreUrls.has(url)) {
    event.respondWith(caches.match(url).then((kept) => kept ?? fetch(request)));
  }
});
