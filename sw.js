const CACHE_NAME = 'it-hr-pwa-v5';
const ASSETS = [
    './', './dashboard.html', './index.html', './login.html', './qoshish.html', './davomat.html',
    './loyihalar.html', './tatil.html', './maosh.html', './analitika.html', './tarix.html',
    './style.css', './common.js', './ui.js', './manifest.json',
    './icon-192.png', './icon-512.png', './icon-maskable-512.png'
];

self.addEventListener('install', event => {
    event.waitUntil(
        caches.open(CACHE_NAME).then(cache =>
            Promise.all(ASSETS.map(url => cache.add(url).catch(() => {})))
        )
    );
    self.skipWaiting();
});

self.addEventListener('activate', event => {
    event.waitUntil(
        caches.keys().then(keys =>
            Promise.all(keys.filter(k => k !== CACHE_NAME).map(k => caches.delete(k)))
        )
    );
    self.clients.claim();
});

self.addEventListener('fetch', event => {
    if (event.request.method !== 'GET') return;
    if (new URL(event.request.url).pathname.startsWith('/api/')) return;   // API javoblari keshlanmaydi
    event.respondWith(
        fetch(event.request)
            .then(response => {
                if (response && response.status === 200) {
                    const clone = response.clone();
                    caches.open(CACHE_NAME).then(cache => cache.put(event.request, clone));
                }
                return response;
            })
            .catch(() => caches.match(event.request).then(r => r || caches.match('./index.html')))
    );
});