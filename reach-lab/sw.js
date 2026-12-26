// Only handle the Reach Lab application folder, even on a shared Pages origin.
const PREFIX = 'reach-lab-pwa-'
const CACHE = PREFIX + 'v1'
const root = new URL(self.registration.scope)
const resources = [
  'index.html', 'manifest.webmanifest', 'style.css', 'mark.svg',
  'app.js', 'geometry.js', 'view.js', 'photo.js', 'art.js', 'ui.js', 'offline.js',
  'fonts/Inter-400Regular.woff', 'fonts/Inter-700Bold.woff',
  'icon-180.png', 'icon-192.png', 'icon-512.png', 'icon-maskable-512.png'
]
const assets = new Set(resources.map(path => new URL(path, root).href))
const entry = new URL('index.html',root).href
self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE)
    await cache.addAll(Array.from(assets, url => new Request(url, {cache:'reload'})))
    await self.skipWaiting()
  })())
})
self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    const old = (await caches.keys()).filter(key => key.startsWith(PREFIX) && key !== CACHE)
    await Promise.all(old.map(key => caches.delete(key)))
    await self.clients.claim()
  })())
})
self.addEventListener('fetch', event => {
  if (event.request.method !== 'GET') return
  const url = new URL(event.request.url)
  if (url.origin !== root.origin || !url.pathname.startsWith(root.pathname)) return
  url.search = ''
  url.hash = ''
  const key = url.href === root.href ? entry : url.href
  if (!assets.has(key)) return
  event.respondWith((async () => {
    const cache = await caches.open(CACHE)
    const saved = await cache.match(key)
    if (saved) return saved
    const response = await fetch(key)
    if (response.ok) await cache.put(key,response.clone()).catch(() => {})
    return response
  })())
})
