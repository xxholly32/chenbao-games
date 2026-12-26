// The build fingerprints the entire offline set, including this worker.
const prefix = 'chenbao:' + self.registration.scope + ':'
const version = prefix + '__VERSION__'
const url = (path) => new URL(path, self.registration.scope).href
const files = __OFFLINE_FILES__.map(url)
const index = url('index.html')
self.addEventListener('install', (event) => {
  event.waitUntil(
    (async () => {
      const cache = await caches.open(version)
      for (const file of files) {
        const res = await fetch(file, { cache: 'reload', credentials: 'same-origin', redirect: 'error' })
        const type = res.headers.get('content-type') || ''
        if (!res.ok || (file !== index && type.includes('text/html'))) throw Error('Missing game asset')
        if (file === index && !(await res.clone().text()).includes('src="game.js"'))
          throw Error('Missing game page')
        await cache.put(file, res)
      }
    })(),
  )
})
self.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      const legacy = [
        'tabletop:' + self.registration.scope + ':',
        'island-board:' + self.registration.scope + ':',
        'xiangqi-xiaoxia-' + self.registration.scope + '-',
      ]
      for (const id of await caches.keys()) {
        if (id !== version && [prefix, ...legacy].some((key) => id.startsWith(key)))
          await caches.delete(id)
      }
      await self.clients.claim()
    })(),
  )
})
self.addEventListener('fetch', (event) => {
  const req = event.request
  if (req.method !== 'GET') return
  const u = new URL(req.url)
  // Leave unrelated pages and resources to the browser.
  if (u.origin !== location.origin) return
  const page = req.mode === 'navigate' && [url('./'), index, url('__START_URL__')].includes(u.href)
  const file = page ? index : req.url
  if (!files.includes(file)) return
  event.respondWith(
    (async () => {
      const cache = await caches.open(version)
      return (await cache.match(file)) || fetch(req)
    })(),
  )
})
