/* My Workspace service worker — অফলাইনে অ্যাপ খোলা ও দ্রুত লোড
 * নতুন ভার্সন আপলোড করলে নিচের VERSION বদলান (index.html এর ?v= এর সাথে মিলিয়ে)। */
const VERSION = 'mw-1.3.9';
const CORE = ['./', './index.html', './app.html', './manifest.webmanifest', './assets/css/portal.css?v=1.3.7', './assets/js/portal.js?v=1.3.7', './assets/apps.js?v=1.3.7', './assets/css/app.css?v=1.3.2', './assets/config.js?v=1.3.2', './assets/js/main.js?v=1.3.2', './assets/img/icon-192.png', './apps/documents/', './apps/calculator/', './apps/calculator/index.html', './apps/calculator/manifest.webmanifest', './apps/notes/', './apps/notes/index.html', './apps/notes/manifest.webmanifest', './apps/notes/', './apps/notes/index.html', './apps/notes/manifest.webmanifest', './apps/image/'];
self.addEventListener('install', (e) => { e.waitUntil(caches.open(VERSION).then(c => c.addAll(CORE)).then(() => self.skipWaiting())); });
self.addEventListener('activate', (e) => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== VERSION).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', (e) => {
  const req = e.request; if (req.method !== 'GET') return;
  const url = new URL(req.url);
  // Supabase API / auth / storage: সবসময় নেটওয়ার্ক (ক্যাশ নয়)
  if (/supabase\.co$/.test(url.hostname) || url.pathname.includes('/rest/v1/') || url.pathname.includes('/auth/v1/')) return;
  const same = url.origin === location.origin;
  const cdn = /fonts\.(googleapis|gstatic)\.com|cdn\.jsdelivr\.net/.test(url.hostname);
  if (!same && !cdn) return;
  // config.js: network-first (কী বদলালে সাথে সাথে পায়)
  if (same && (url.pathname.endsWith('/config.js') || req.mode === 'navigate')) {
    e.respondWith(fetch(req).then(r => { const c = r.clone(); caches.open(VERSION).then(x => x.put(req, c)); return r; }).catch(() => caches.match(req).then(r => r || caches.match('./index.html'))));
    return;
  }
  // বাকিগুলো: cache-first, পেছনে আপডেট
  e.respondWith(caches.match(req).then(hit => {
    const net = fetch(req).then(r => { if (r.ok || r.type === 'opaque') { const c = r.clone(); caches.open(VERSION).then(x => x.put(req, c)); } return r; }).catch(() => hit);
    return hit || net;
  }));
});
