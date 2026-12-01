/**
 * @file sw.js
 * @description Hardened Service Worker (v29) for Zero-Telemetry Kids.
 *              Enforces 100% offline cache-first execution in production while preventing zero-byte cache poisoning.
 */

// Increment cache version on shell or asset updates so activate() purges stale caches.
const CACHE_NAME = 'zero-telemetry-kids-v29';

// Must mirror every core shell file and src/registry.js module for Airplane Mode execution.
const PRECACHE_ASSETS = [
  './',
  './index.html',
  './manifest.json',
  './src/app.js',
  './src/install-helper.js',
  './src/parent-controls.js',
  './src/palette.js',
  './src/registry.js',
  './src/games/barn-shape-sort.js',
  './src/games/tractor-harvest-count.js',
  './src/games/phonics-bubble-pop.js',
  './src/games/pasture-fence-hopper.js',
  './src/games/hay-bale-bounce.js',
  './src/games/sprinkler-sprout-defense.js',
  './src/games/tractor-hill-hauler.js',
  './src/games/bulldozer-quarry-push.js',
  './src/games/silo-cylinder-fit.js',
  './src/games/barn-color-tablets.js',
  './src/games/hay-bale-seriation.js',
  './src/games/grain-cart-spindles.js',
  './src/games/barn-loft-climber.js',
  './src/games/world-scale-compare.js'
];

const HOST = self.location.hostname;
const IS_LOCAL_DEV =
  HOST === 'localhost' ||
  HOST === '127.0.0.1' ||
  HOST === '[::1]' ||
  HOST === '::1' ||
  HOST.indexOf('192.168.') === 0 ||
  HOST.indexOf('10.') === 0;

/**
 * Validates and stores a non-empty HTTP 200 response in CacheStorage.
 * Strips content-encoding and content-length headers because arrayBuffer() yields decoded bytes
 * whose byte length may differ from the original compressed wire headers.
 * @param {Cache} cache - Target CacheStorage bucket.
 * @param {Request|string} key - Cache lookup key or request.
 * @param {Response} response - Network response to validate and persist.
 * @returns {Promise<void>}
 */
async function putIfNonEmpty(cache, key, response) {
  if (!response || response.status !== 200) return;
  const buf = await response.arrayBuffer();
  if (buf.byteLength === 0) return;
  const headers = new Headers(response.headers);
  headers.delete('content-encoding');
  headers.delete('content-length');
  await cache.put(
    key,
    new Response(buf, {
      status: response.status,
      statusText: response.statusText,
      headers: headers
    })
  );
}

// Bypass HTTP cache during install and reject 0-byte responses to prevent offline cache poisoning.
self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => {
      return Promise.all(
        PRECACHE_ASSETS.map((url) =>
          fetch(new Request(url, { cache: 'reload' }))
            .then((res) => putIfNonEmpty(cache, url, res))
            .catch(() => null)
        )
      );
    })
  );
  self.skipWaiting();
});

// Evict previous cache versions and claim open clients immediately for consistent asset versions.
self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((key) => key !== CACHE_NAME)
            .map((staleKey) => caches.delete(staleKey))
        )
      )
      .then(() => self.clients.claim())
  );
});

/**
 * Clones and caches a valid HTTP 200 network response asynchronously while extending SW lifetime.
 * @param {Request} request - Original GET request used as cache key.
 * @param {Response} networkResponse - Live response returned to the caller.
 * @param {FetchEvent} [event] - FetchEvent whose waitUntil() keeps the worker alive during cache write.
 * @returns {Response} The original networkResponse passed through for immediate consumption.
 */
function cacheNetworkResponse(request, networkResponse, event) {
  if (networkResponse && networkResponse.status === 200) {
    const clone = networkResponse.clone();
    const writePromise = caches
      .open(CACHE_NAME)
      .then((cache) => putIfNonEmpty(cache, request, clone))
      .catch(() => null);
    if (event && typeof event.waitUntil === 'function') {
      event.waitUntil(writePromise);
    }
  }
  return networkResponse;
}

self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return;

  let request = event.request;
  const url = new URL(request.url);

  // Normalize directory trailing slashes to load index.html cleanly
  if (url.pathname.endsWith('/')) {
    const targetUrl = url.origin + url.pathname + 'index.html';
    request = new Request(targetUrl, {
      method: event.request.method,
      headers: event.request.headers,
      mode: event.request.mode,
      credentials: event.request.credentials,
      redirect: event.request.redirect
    });
  }

  // Use network-first on local/LAN hosts so developer edits appear immediately without stale SW caches.
  if (IS_LOCAL_DEV) {
    event.respondWith(
      fetch(new Request(request, { cache: 'no-store' }))
        .then((networkResponse) => cacheNetworkResponse(request, networkResponse, event))
        .catch(() => caches.match(request, { ignoreSearch: true }))
    );
    return;
  }

  // Production uses cache-first for deterministic offline play, caching valid misses on demand.
  event.respondWith(
    caches.match(request, { ignoreSearch: true }).then((cachedResponse) => {
      if (cachedResponse) {
        return cachedResponse;
      }

      return fetch(request).then((networkResponse) =>
        cacheNetworkResponse(request, networkResponse, event)
      );
    })
  );
});