/* =====================================================================
 * peta.js — Peta Leaflet + OpenStreetMap (gratis, tanpa kunci API).
 * Leaflet disajikan lokal (vendor/leaflet) dan dimuat hanya saat peta
 * pertama dibuka. Ubin peta dari tile.openstreetmap.org.
 *  Peta.tampil(elId, {titik, garis, pusat, zoom})      → peta sekali pakai
 *  Peta.lekat(elId, kunci, {titik, garis, gmaps})      → peta tetap (tidak berkedip saat data disegarkan)
 *  Peta.pilih({judul, awal, minta_alamat}) → Promise<{lat,lng,alamat,catatan}|null>
 * Bila Leaflet/ubin gagal dimuat, tampil cadangan + tautan Google Maps.
 * ===================================================================== */
var Peta = (function () {
  'use strict';
  var PUSAT = { lat: -5.1477, lng: 119.4327 };      // Makassar
  var siap = null, lekatan = {};
  var UBIN = 'https://tile.openstreetmap.org/{z}/{x}/{y}.png', ATRIBUSI = '&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap</a>';

  function muat() {
    if (window.L) return Promise.resolve(window.L);
    if (!siap) { muatCss('vendor/leaflet/leaflet.css'); siap = muatSkrip('vendor/leaflet/leaflet.js').then(function () { return window.L; }, function (e) { siap = null; throw e; }); }
    return siap;
  }
  function sah(t) { return t && isFinite(t.lat) && isFinite(t.lng) && (Number(t.lat) || Number(t.lng)); }
  function pin(L, t) {
    return L.divIcon({ className: 'pin-peta', iconSize: [36, 42], iconAnchor: [18, 40], popupAnchor: [0, -36],
      html: '<span style="background:' + (t.warna || '#2D3142') + '">' + ic(t.ikon || 'pin', 's') + '</span>' });
  }
  function cadangan(el, opsi) {
    var t = (opsi.titik || []).filter(sah), g = opsi.gmaps && sah(opsi.gmaps) ? opsi.gmaps : t[t.length - 1] || opsi.pusat;
    el.innerHTML = '<div class="peta-cadangan"><div>' + ic('peta') + '<p>Peta belum bisa dimuat (koneksi lemah).</p>' + (g && sah(g) ? '<a class="btn btn-garis btn-kecil" target="_blank" rel="noopener" href="' + mapsLink(g.lat, g.lng) + '">Buka di Google Maps</a>' : '') + '</div></div>';
  }
  function gambar(L, map, lapis, opsi) {
    lapis.clearLayers();
    var t = (opsi.titik || []).filter(sah), b = [];
    t.forEach(function (x) { var m = L.marker([x.lat, x.lng], { icon: pin(L, x), keyboard: false }).addTo(lapis); if (x.label) m.bindTooltip(esc(x.label), { direction: 'top', offset: [0, -34] }); b.push([x.lat, x.lng]); });
    if (opsi.garis && b.length > 1) L.polyline(b, { color: '#7B6FD6', weight: 4, opacity: .85, dashArray: '8 8' }).addTo(lapis);
    return b;
  }
  function pusatkan(map, b, opsi, awal) {
    if (b.length > 1) map.fitBounds(b, { padding: [36, 36], maxZoom: 16, animate: !awal });
    else if (b.length === 1) map.setView(b[0], opsi.zoom || 15, { animate: !awal });
    else { var p = sah(opsi.pusat) ? opsi.pusat : PUSAT; map.setView([p.lat, p.lng], opsi.zoom || 13, { animate: !awal }); }
  }
  function buat(L, wadah) {
    var map = L.map(wadah, { zoomControl: true, attributionControl: true, scrollWheelZoom: false, tap: true }), gagal = 0, ok = 0;
    var lapisan = L.tileLayer(UBIN, { maxZoom: 19, attribution: ATRIBUSI }).addTo(map);
    lapisan.on('tileload', function () { ok++; });
    lapisan.on('tileerror', function () {            // ubin diblokir/offline: tampilkan catatan kecil, penanda tetap terlihat
      if (++gagal < 3 || ok || wadah.querySelector('.peta-info')) return;
      var c = map.getCenter(), d = document.createElement('a'); d.className = 'peta-info'; d.target = '_blank'; d.rel = 'noopener'; d.href = mapsLink(c.lat.toFixed(5), c.lng.toFixed(5));
      d.innerHTML = ic('peta', 'xs') + ' Gambar peta tidak tersedia di sini · buka Google Maps'; wadah.appendChild(d);
    });
    return map;
  }

  return {
    /* Peta sekali pakai: digambar ulang setiap render. */
    tampil: function (elId, opsi) {
      opsi = opsi || {}; var el = document.getElementById(elId); if (!el) return;
      muat().then(function (L) {
        if (!el.isConnected) return;
        if (el._peta) { el._peta.remove(); el._peta = null; }
        var map = buat(L, el), lapis = L.layerGroup().addTo(map); el._peta = map;
        pusatkan(map, gambar(L, map, lapis, opsi), opsi, true);
        setTimeout(function () { map.invalidateSize(); }, 60);
      }).catch(function () { cadangan(el, opsi); });
    },
    /* Peta tetap: wadah Leaflet dipindah ke elemen baru, ubin tidak dimuat ulang. */
    lekat: function (elId, kunci, opsi) {
      opsi = opsi || {}; var el = document.getElementById(elId); if (!el) return;
      Object.keys(lekatan).forEach(function (k) { if (k !== kunci && !lekatan[k].wadah.isConnected) { lekatan[k].map.remove(); delete lekatan[k]; } });
      muat().then(function (L) {
        if (!el.isConnected) return;
        var s = lekatan[kunci], baru = !s;
        if (!s) { var w = document.createElement('div'); w.style.cssText = 'position:absolute;inset:0'; el.appendChild(w); var map = buat(L, w); s = lekatan[kunci] = { wadah: w, map: map, lapis: L.layerGroup().addTo(map), jejak: '' }; }
        else { el.appendChild(s.wadah); }
        var jejak = JSON.stringify((opsi.titik || []).map(function (t) { return [Math.round(t.lat * 1e4), Math.round(t.lng * 1e4)]; }));
        var b = gambar(L, s.map, s.lapis, opsi);
        setTimeout(function () { s.map.invalidateSize(); if (baru || s.jejak !== jejak && !s.digeser) pusatkan(s.map, b, opsi, baru); s.jejak = jejak; }, 30);
        if (baru) s.map.on('dragstart zoomstart', function (e) { if (e && e.originalEvent) s.digeser = true; });
      }).catch(function () { cadangan(el, opsi); });
    },
    /* Pilih titik: pin tetap di tengah, peta digeser. */
    pilih: function (o) {
      o = o || {};
      return new Promise(function (selesai) {
        var awal = sah(o.awal) ? o.awal : null, hasil = null, w = Sesi.wilayah ? Sesi.wilayah() : {};
        var pusat = awal || (sah(w) ? w : PUSAT);
        var s = UI.sheet('<h2>' + esc(o.judul || 'Pilih lokasi') + '</h2><p class="kecil abu-2">Geser peta sampai pin berada tepat di lokasi.</p>' +
          '<div class="peta besar" style="border-radius:var(--r)" id="petaPilih"><div id="petaPilihIsi" style="position:absolute;inset:0"></div><span class="pin-tengah" aria-hidden="true">' + ic('pin') + '</span></div>' +
          '<div class="baris antara"><span class="mini abu" data-koord>' + angka(pusat.lat, 5) + ', ' + angka(pusat.lng, 5) + '</span><button type="button" class="btn btn-garis btn-kecil" data-saya>' + ic('navigasi', 's') + ' Lokasi saya</button></div>' +
          (o.minta_alamat ? UI.medan({ n: 'alamat', l: 'Alamat / patokan', v: (o.awal && o.awal.alamat) || '', ph: 'Mis. Jl. Pettarani No. 12, pagar hijau' }) + UI.medan({ n: 'catatan', l: 'Catatan untuk mitra (opsional)', v: (o.awal && o.awal.catatan) || '', ph: 'Mis. dekat masjid, rumah cat biru' }) : '') +
          '<div class="grid2"><button type="button" class="btn btn-garis" data-tutup>Batal</button><button type="button" class="btn btn-utama" data-pakai>Gunakan titik ini</button></div>',
          { fokus: false, saatTutup: function () { selesai(hasil); } });
        var koord = s.el.querySelector('[data-koord]'), inAlamat = s.el.querySelector('[name=alamat]'), diketik = false, peta = null, cariT = null;
        var titik = { lat: pusat.lat, lng: pusat.lng };
        var tulisKoord = function () { koord.textContent = angka(titik.lat, 5) + ', ' + angka(titik.lng, 5); };
        if (inAlamat) inAlamat.addEventListener('input', function () { diketik = true; });
        var balikAlamat = function () {          // perkiraan alamat (Nominatim/OSM), hanya bila pengguna belum mengetik sendiri
          if (!inAlamat || diketik || DEMO) return; clearTimeout(cariT);
          cariT = setTimeout(function () {
            fetch('https://nominatim.openstreetmap.org/reverse?format=jsonv2&zoom=18&accept-language=id&lat=' + titik.lat + '&lon=' + titik.lng).then(function (r) { return r.json(); })
              .then(function (j) { if (!diketik && j && j.display_name && inAlamat.isConnected) inAlamat.value = j.display_name.split(',').slice(0, 4).join(',').trim(); }).catch(function () { });
          }, 1500);
        };
        muat().then(function (L) {
          if (!s.el.isConnected) return;
          peta = buat(L, document.getElementById('petaPilihIsi')); peta.setView([pusat.lat, pusat.lng], awal ? 17 : 15);
          peta.on('move', function () { var c = peta.getCenter(); titik = { lat: c.lat, lng: c.lng }; tulisKoord(); });
          peta.on('moveend', balikAlamat);
          setTimeout(function () { peta.invalidateSize(); }, 120);
        }).catch(function () {
          document.getElementById('petaPilih').innerHTML = '<div class="peta-cadangan"><div>' + ic('peta') + '<p>Peta tidak dapat dimuat. Tekan <b>Lokasi saya</b> atau isi koordinat:</p><div class="grid2"><input class="inp" data-lat inputmode="decimal" value="' + pusat.lat + '" aria-label="Latitude"><input class="inp" data-lng inputmode="decimal" value="' + pusat.lng + '" aria-label="Longitude"></div></div></div>';
          s.el.querySelectorAll('[data-lat],[data-lng]').forEach(function (x) { x.addEventListener('input', function () { titik = { lat: Number(s.el.querySelector('[data-lat]').value) || 0, lng: Number(s.el.querySelector('[data-lng]').value) || 0 }; tulisKoord(); }); });
        });
        s.el.querySelector('[data-saya]').onclick = function () {
          var b = this; UI.sibuk(b, function () { return posisi(null).then(function (p) {
            if (!p) { UI.toast('Lokasi tidak didapat. Izinkan akses lokasi di browser.', 'galat'); return; }
            titik = { lat: p.lat, lng: p.lng }; tulisKoord(); if (peta) peta.setView([p.lat, p.lng], 17); else { var a = s.el.querySelector('[data-lat]'); if (a) { a.value = p.lat; s.el.querySelector('[data-lng]').value = p.lng; } } balikAlamat();
          }); });
        };
        s.el.querySelector('[data-pakai]').onclick = function () {
          if (!sah(titik)) { UI.toast('Titik belum valid.', 'galat'); return; }
          var al = inAlamat ? inAlamat.value.trim() : '';
          if (o.minta_alamat && !al) { UI.tandaiGalat(s.el, { alamat: 'Tulis alamat atau patokan agar mitra mudah menemukan.' }); return; }
          hasil = { lat: Math.round(titik.lat * 1e6) / 1e6, lng: Math.round(titik.lng * 1e6) / 1e6, alamat: al || (o.awal && o.awal.alamat) || '', catatan: s.el.querySelector('[name=catatan]') ? s.el.querySelector('[name=catatan]').value.trim() : '' };
          s.tutup(hasil);
        };
      });
    }
  };
})();
