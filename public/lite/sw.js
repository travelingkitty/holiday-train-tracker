// Exists so the page can show system notifications on phones (Android Chrome and iOS home-screen
// apps only allow them through a service worker). It caches nothing.
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));
self.addEventListener('notificationclick', e => {
  e.notification.close();
  e.waitUntil(self.clients.matchAll({ type: 'window' }).then(list => {
    const open = list.find(c => c.url.includes('/lite'));
    return open ? open.focus() : self.clients.openWindow('./');
  }));
});
