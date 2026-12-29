// 화면 파일만 저장해 두어 인터넷이 끊겨도 앱이 열리게 한다. 확인 결과는 저장하지 않는다.
const NAME = 'video-check-1';
const FILES = ['./', 'manifest.webmanifest', 'icon-192.png', 'icon-512.png', 'icon-180.png'];
self.addEventListener('install', e => e.waitUntil(caches.open(NAME).then(c => c.addAll(FILES)).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys()
  .then(keys => Promise.all(keys.filter(k => k.startsWith('video-check-') && k !== NAME).map(k => caches.delete(k))))
  .then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== location.origin || url.pathname.includes('/api/')) return;
  // 항상 새 파일을 먼저 받고, 안 될 때만 저장해 둔 것을 쓴다
  e.respondWith(fetch(e.request).then(r => {
    if (r.ok) { const copy = r.clone(); e.waitUntil(caches.open(NAME).then(c => c.put(e.request, copy))); }
    return r;
  }).catch(() => caches.match(e.request, { ignoreSearch: true })));
});
// 교회 맥이 보낸 알림을 화면에 띄운다
self.addEventListener('push', e => {
  let m = {};
  try { m = e.data.json(); } catch (err) { /* 내용을 못 읽어도 알림은 띄운다 */ }
  e.waitUntil(self.registration.showNotification(m.title || '영상 업로드 확인', {
    body: m.body || '눌러서 결과를 확인해 주세요.', icon: 'icon-192.png', lang: 'ko' }));
});
// 알림을 누르면 앱을 연다
self.addEventListener('notificationclick', e => {
  e.notification.close();
  e.waitUntil(self.clients.matchAll({ type: 'window' }).then(async list => {
    const open = list.find(c => c.url.startsWith(self.registration.scope));
    if (!open) return self.clients.openWindow(self.registration.scope);
    await open.focus();
    open.postMessage('check');
  }));
});
