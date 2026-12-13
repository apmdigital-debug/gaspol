/* sw.js — Service worker Gaspol: aset statis cache-dulu + segarkan di latar,
 * navigasi jaringan-dulu dengan cadangan offline. API Apps Script, peta, dan
 * permintaan lintas situs lain TIDAK pernah di-cache. Naikkan VERSI tiap rilis. */
var VERSI = 'gaspol-1.0.0';
var ASET = ['./', './index.html', './manifest.json', './css/app.css?v=1.0.0',
  './js/config.js?v=1.0.0', './js/ikon.js?v=1.0.0', './js/core.js?v=1.0.0', './js/demo.js?v=1.0.0', './js/peta.js?v=1.0.0', './js/struk.js?v=1.0.0',
  './js/sholat.js?v=1.0.0', './js/wajah.js?v=1.0.0', './js/hal-umum.js?v=1.0.0', './js/hal-pelanggan.js?v=1.0.0', './js/hal-mitra.js?v=1.0.0',
  './js/hal-kurir.js?v=1.0.0', './js/hal-admin.js?v=1.0.0', './js/mulai.js?v=1.0.0',
  './fonts/inter-latin-400-normal.woff2', './fonts/inter-latin-500-normal.woff2', './fonts/inter-latin-600-normal.woff2', './fonts/inter-latin-700-normal.woff2',
  './fonts/poppins-latin-600-normal.woff2', './fonts/poppins-latin-700-normal.woff2',
  './icons/icon-192.png', './icons/icon-512.png', './icons/favicon.png'];

self.addEventListener('install', function (e) {
  e.waitUntil(caches.open(VERSI).then(function (c) { return c.addAll(ASET); }).then(function () { return self.skipWaiting(); }));
});
self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (ks) { return Promise.all(ks.filter(function (k) { return k !== VERSI; }).map(function (k) { return caches.delete(k); })); }).then(function () { return self.clients.claim(); }));
});
self.addEventListener('fetch', function (e) {
  var req = e.request, url = new URL(req.url);
  if (req.method !== 'GET' || url.origin !== self.location.origin) return;          // API GAS, ubin peta, CDN: langsung ke jaringan
  if (req.mode === 'navigate') {
    e.respondWith(fetch(req).then(function (r) { var salin = r.clone(); caches.open(VERSI).then(function (c) { c.put('./index.html', salin); }); return r; })
      .catch(function () { return caches.match('./index.html'); }));
    return;
  }
  e.respondWith(caches.match(req).then(function (ada) {
    var segar = fetch(req).then(function (r) { if (r && r.ok) { var salin = r.clone(); caches.open(VERSI).then(function (c) { c.put(req, salin); }); } return r; }).catch(function () { return ada; });
    return ada || segar;
  }));
});
