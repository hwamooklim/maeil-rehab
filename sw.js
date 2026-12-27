// 매일재활 오프라인 지원: 처음 열 때 파일을 기기에 보관하고, 이후에는 보관본을 먼저 쓴다.
const CACHE = 'maeil-rehab-1.1';
const FILES = ['./', 'index.html', 'manifest.webmanifest', 'icon-180.png', 'icon-192.png', 'icon-512.png'];
self.addEventListener('install', e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('maeil-rehab-') && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  const nav = e.request.mode === 'navigate';
  // 새 판이 있으면 받아 두고, 연결이 없거나 느리면 보관본으로 연다.
  const net = fetch(e.request, nav ? { cache: 'no-cache' } : {}).then(r => {
    if (r && r.ok) { const copy = r.clone(); e.waitUntil(caches.open(CACHE).then(c => c.put(nav ? 'index.html' : e.request, copy))); }
    return r;
  });
  const cached = () => caches.match(nav ? 'index.html' : e.request, { ignoreSearch: true });
  if (!nav) { e.respondWith(net.catch(() => cached().then(r => r || Response.error()))); return; }
  const slow = new Promise(res => setTimeout(res, 3000)).then(() => cached());
  // 서버가 오류 응답을 주면 보관본을 쓴다.
  e.respondWith(Promise.race([net.then(r => (r && (r.ok || r.type === 'opaqueredirect')) ? r : null, () => null), slow]).then(r => r || cached()).then(r => r || net));
});
