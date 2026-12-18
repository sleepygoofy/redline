/* Retires the service worker from the previous redline.lat site.
   Browsers re-check /sw.js on their own, find this version, and it wipes the old offline
   cache, unregisters itself and reloads open tabs so visitors get the current site.
   The current site doesn't register any service worker. */
self.addEventListener('install', () => self.skipWaiting())

self.addEventListener('activate', (e) => {
  e.waitUntil(
    (async () => {
      const keys = await caches.keys()
      await Promise.all(keys.map((k) => caches.delete(k)))
      await self.registration.unregister()
      const tabs = await self.clients.matchAll({ type: 'window' })
      for (const tab of tabs) tab.navigate(tab.url)
    })(),
  )
})
