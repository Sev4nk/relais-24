const CACHE = 'relais24-2027-v3.0'
const FILES = [
  './',
  'index.html',
  'app.js',
  'demos.js',
  'bodymap.js',
  'bodymap.css',
  'team.js',
  'sharing.js',
  'social.css',
  'style.css',
  'icons.js',
  'training.js',
  'plan.js',
  'model.js',
  'legacy.js',
  'player.js',
  'app.webmanifest',
  ...'manrope.woff2 icon.svg icon-192.png icon-512.png maskable.png touch.png'
    .split(' ')
    .map((a) => 'assets/' + a)
]
const urls = new Set(FILES.map((f) => new URL(f, self.registration.scope).href))
self.addEventListener('install', (event) =>
  event.waitUntil(
    (async () => {
      const cache = await caches.open(CACHE)
      await cache.addAll([...urls].map((url) => new Request(url, { cache: 'reload' })))
      await self.skipWaiting()
    })()
  )
)
self.addEventListener('activate', (event) =>
  event.waitUntil(
    (async () => {
      for (const name of await caches.keys())
        if (name.startsWith('relais24-2027-') && name !== CACHE) await caches.delete(name)
      await self.clients.claim()
    })()
  )
)
self.addEventListener('fetch', (event) => {
  const req = event.request
  if (req.method !== 'GET' || !req.url.startsWith(self.registration.scope)) return
  const url = new URL(req.url)
  url.search = ''
  url.hash = ''
  if (!urls.has(url.href)) return
  event.respondWith(caches.open(CACHE).then(async (cache) => (await cache.match(url.href)) || fetch(req)))
})
