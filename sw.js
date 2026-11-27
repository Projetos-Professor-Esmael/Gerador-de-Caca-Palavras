const C = 'cp-v1', F = ['./', 'index.html', 'css/style.css', 'js/app.js', 'vendor/jspdf.umd.min.js', 'icon.svg'];
self.addEventListener('install', e => e.waitUntil(caches.open(C).then(c => c.addAll(F))));
self.addEventListener('fetch', e => e.respondWith(caches.match(e.request).then(r => r || fetch(e.request))));
