/* Calculator — নিজস্ব অফলাইন সার্ভিস ওয়ার্কার (লগইন বা My Workspace এর সাথে সম্পর্কহীন)
 * শুধু ক্যালকুলেটরের ফাইল জমা রাখে; একবার খুললেই পুরো অ্যাপ ফোনে নেমে যায়।
 * ফাইল বদলালে VERSION বদলান। */
const VERSION = 'note-1.1.0';
const FILES = ['./', './index.html', './manifest.webmanifest', '../../assets/config.js?v=1.3.2', '../../assets/vendor/supabase.js', '../../assets/css/app.css?v=1.3.2', '../../assets/img/icon-192.png', '../../assets/img/icon-512.png', '../../assets/img/icon-maskable.png', '../../assets/img/favicon.png'];
self.addEventListener('install', (e) => { e.waitUntil(caches.open(VERSION).then((c) => Promise.all(FILES.map((f) => c.add(f).catch(() => { })))).then(() => self.skipWaiting())); });
self.addEventListener('activate', (e) => { e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k.startsWith("note-") && k !== VERSION).map((k) => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', (e) => {
  const req = e.request; if (req.method !== 'GET') return;
  const url = new URL(req.url); if (url.origin !== location.origin) return;
  if (req.mode === 'navigate') {
    // পেজ: আগে ক্যাশ (অফলাইনে সাথে সাথে খোলে), পেছনে নতুন ভার্সন এনে রাখে
    e.respondWith(caches.match('./index.html').then((hit) => { const net = fetch(req).then((r) => { if (r.ok) { const c = r.clone(); caches.open(VERSION).then((x) => x.put('./index.html', c)); } return r; }).catch(() => hit); return hit || net; }));
    return;
  }
  e.respondWith(caches.match(req).then((hit) => hit || fetch(req).then((r) => { if (r.ok) { const c = r.clone(); caches.open(VERSION).then((x) => x.put(req, c)); } return r; })));
});
