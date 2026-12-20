/* هَوْسا — تخزين مؤقت ليعمل الموقع دون اتصال */
const VERSION = 'hawsa-v1';
const CORE = [
  './',
  './index.html',
  './styles.css',
  './fonts.css',
  './data.js',
  './curriculum-plus.js',
  './exercise-bank.js',
  './regional.js',
  './audio-manifest.js',
  './activities.js',
  './app.js',
  './manifest.webmanifest',
  './assets/favicon.svg',
  './assets/hero-illustration.webp',
  './assets/fonts/fonts.css',
  './icons/icon-192.png',
  './icons/icon-512.png'
];

self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(VERSION)
      .then(cache => Promise.allSettled(CORE.map(url => cache.add(url))))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k !== VERSION).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', event => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  // الملفات الصوتية: الشبكة أولًا مع تخزين ناجح فقط
  if (url.pathname.includes('/assets/tts/') || url.pathname.includes('/assets/audio/')) {
    event.respondWith(
      fetch(req).then(res => {
        if (res.ok) {
          const copy = res.clone();
          caches.open(VERSION).then(c => c.put(req, copy)).catch(() => {});
        }
        return res;
      }).catch(() => caches.match(req))
    );
    return;
  }

  // بقية الموارد: الكاش أولًا ثم الشبكة (مع تحديث خلفي)
  event.respondWith(
    caches.match(req).then(cached => {
      const network = fetch(req).then(res => {
        if (res && res.ok) {
          const copy = res.clone();
          caches.open(VERSION).then(c => c.put(req, copy)).catch(() => {});
        }
        return res;
      }).catch(() => cached);
      return cached || network;
    })
  );
});
