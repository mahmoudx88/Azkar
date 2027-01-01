/* Service worker: يخزّن ملفات التطبيق ليعمل بدون إنترنت.
   عند تعديل أي ملف غيّر رقم النسخة أدناه حتى يصل التحديث للمستخدمين. */
var VERSION = 'adhkar-v20';
var FILES = ['./', 'index.html', 'data.js', 'config.js', 'amiri.ttf', 'manifest.webmanifest', 'icon-192.png', 'icon-512.png', 'salawat.mp3',
             'quran/surahs.json', 'quran/quran-uthmani.json'];

self.addEventListener('install', function (e) {
  e.waitUntil(caches.open(VERSION).then(function (c) {
    return Promise.all(FILES.map(function (f) {
      return c.add(f).catch(function () {});
    }));
  }).then(function () { return self.skipWaiting(); }));
});

self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (keys) {
    return Promise.all(keys.filter(function (k) { return k !== VERSION; }).map(function (k) { return caches.delete(k); }));
  }).then(function () { return self.clients.claim(); }));
});

self.addEventListener('fetch', function (e) {
  var req = e.request;
  if (req.method !== 'GET') return;
  var url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  /* التنقّل بين الصفحات: الشبكة الأول، والكاش احتياطي بس.
     كده أي ريدایرکت قديم متخزّن ما يعلقش الزائر على صفحة مش موجودة. */
  if (req.mode === 'navigate') {
    e.respondWith(
      fetch(req).then(function (res) {
        if (res && res.ok) { var copy = res.clone(); caches.open(VERSION).then(function (c) { c.put(req, copy); }); }
        return res;
      }).catch(function () {
        return caches.match(req, { ignoreSearch: true }).then(function (hit) { return hit || caches.match('index.html'); });
      })
    );
    return;
  }

  e.respondWith(
    caches.match(req, { ignoreSearch: true }).then(function (hit) {
      var net = fetch(req).then(function (res) {
        if (res && res.ok) { var copy = res.clone(); caches.open(VERSION).then(function (c) { c.put(req, copy); }); }
        return res;
      }).catch(function () { return hit; });
      if (hit) return hit;
      return net.then(function (r) { return r || caches.match('index.html'); });
    })
  );
});
