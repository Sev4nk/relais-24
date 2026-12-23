const CACHE = 'relais24-2027-v3.1'
const MOVEMENTS = 'squat wallPull bandPull push rider bridge slide squeeze shift hinge neck grip side'.split(
  ' '
)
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
  ...MOVEMENTS.flatMap((name) => ['webp', 'mp4'].map((ext) => `assets/movements/${name}.${ext}`)),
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
// Le cache contient le film entier. Safari et Chrome peuvent demander
// seulement les premiers octets ou reprendre la lecture au milieu du fichier.
async function videoRange(response, range) {
  const match = /^bytes=(\d*)-(\d*)$/i.exec(range.trim())
  if (!match || (!match[1] && !match[2])) return response
  const video = await response.blob()
  const size = video.size
  const start = match[1] ? Number(match[1]) : Math.max(0, size - Number(match[2]))
  const end = match[1] && match[2] ? Math.min(Number(match[2]), size - 1) : size - 1
  if (start > end) {
    return new Response(null, { status: 416, headers: { 'Content-Range': `bytes */${size}` } })
  }
  return new Response(video.slice(start, end + 1), {
    status: 206,
    headers: {
      'Content-Type': 'video/mp4',
      'Accept-Ranges': 'bytes',
      'Content-Length': String(end - start + 1),
      'Content-Range': `bytes ${start}-${end}/${size}`
    }
  })
}

self.addEventListener('fetch', (event) => {
  const req = event.request
  if (req.method !== 'GET' || !req.url.startsWith(self.registration.scope)) return
  const url = new URL(req.url)
  url.search = ''
  url.hash = ''
  if (!urls.has(url.href)) return
  event.respondWith(
    caches.open(CACHE).then(async (cache) => {
      const stored = await cache.match(url.href)
      if (!stored) return fetch(req)
      const range = req.headers.get('Range')
      return range && url.pathname.endsWith('.mp4') ? videoRange(stored, range) : stored
    })
  )
})
