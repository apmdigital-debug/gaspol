/* =====================================================================
 * core.js — Inti frontend Gaspol (skill gas-scale-turbo2 §4):
 * API (POST text/plain tanpa preflight, ulang otomatis untuk baca),
 * Data (SWR 30 dtk, dedupe, epoch tulis, batch per tik, prefetch, sessionStorage),
 * Sesi (token, boot tersimpan → F5 tanpa menunggu), Router (skeleton > 90 ms,
 * penjaga seq, segarkan diam), UI (toast, sheet, konfirmasi), utilitas.
 * ===================================================================== */
var CFG = window.CONFIG || {};
var DEMO = !!CFG.USE_MOCK || !CFG.GAS_API_URL || /XXXX|GANTI/.test(CFG.GAS_API_URL);

/* ---------- Utilitas ---------- */
function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
function rp(x) { x = Math.round(Number(x) || 0); return (x < 0 ? '-' : '') + 'Rp' + Math.abs(x).toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.'); }
function angka(x, d) { return Number(x || 0).toLocaleString('id-ID', { maximumFractionDigits: d === undefined ? 2 : d }); }
var BLN = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
function wita(t) { return new Date(Number(t) + 8 * 3600e3); }
function tgl(t) { if (!t) return '-'; var d = wita(t); return d.getUTCDate() + ' ' + BLN[d.getUTCMonth()] + ' ' + d.getUTCFullYear(); }
function jam(t) { if (!t) return '-'; var d = wita(t); return String(d.getUTCHours()).padStart(2, '0') + ':' + String(d.getUTCMinutes()).padStart(2, '0'); }
function tglJam(t) { return t ? tgl(t) + ' · ' + jam(t) : '-'; }
function relatif(t) { var s = Math.round((Date.now() - Number(t)) / 1000); if (s < 60) return 'baru saja'; if (s < 3600) return Math.floor(s / 60) + ' mnt lalu'; if (s < 86400) return Math.floor(s / 3600) + ' jam lalu'; return Math.floor(s / 86400) + ' hari lalu'; }
function durasi(s) { s = Math.max(0, Math.round(s)); var h = Math.floor(s / 3600), m = Math.floor(s % 3600 / 60), d = s % 60; return (h ? String(h).padStart(2, '0') + ':' : '') + String(m).padStart(2, '0') + ':' + String(d).padStart(2, '0'); }
function debounce(fn, ms) { var t; return function () { var a = arguments, s = this; clearTimeout(t); t = setTimeout(function () { fn.apply(s, a); }, ms); }; }
function jeda(ms) { return new Promise(function (ok) { setTimeout(ok, ms); }); }
function hashData(d) { var s = JSON.stringify(d), h = 5381; for (var i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) | 0; return h; }
function inisial(n) { return String(n || '?').split(' ').map(function (w) { return w[0]; }).slice(0, 2).join('').toUpperCase(); }
function hp62(h) { h = String(h || '').replace(/\D/g, ''); if (h.indexOf('0') === 0) h = '62' + h.slice(1); return h; }
function waLink(hp, pesan) { return 'https://wa.me/' + hp62(hp) + (pesan ? '?text=' + encodeURIComponent(pesan) : ''); }
function mapsLink(lat, lng) { return 'https://www.google.com/maps/dir/?api=1&destination=' + lat + ',' + lng; }
function jarakKm(a, b, c, d) { if (!a || !c) return 0; var R = 6371, r = Math.PI / 180, x = (c - a) * r, y = (d - b) * r, h = Math.sin(x / 2) * Math.sin(x / 2) + Math.cos(a * r) * Math.cos(c * r) * Math.sin(y / 2) * Math.sin(y / 2); return Math.round(2 * R * Math.atan2(Math.sqrt(h), Math.sqrt(1 - h)) * 13) / 10; }
var _skrip = {};
function muatSkrip(src) { if (!_skrip[src]) _skrip[src] = new Promise(function (ok, gagal) { var s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = function () { delete _skrip[src]; gagal(new Error('Gagal memuat ' + src)); }; document.head.appendChild(s); }); return _skrip[src]; }
function muatCss(href) { if (document.querySelector('link[href="' + href + '"]')) return; var l = document.createElement('link'); l.rel = 'stylesheet'; l.href = href; document.head.appendChild(l); }
/* Gambar dikompres di perangkat sebelum diunggah (maks 1000 px, JPEG 0,8) agar hemat kuota. */
function kompres(file, maks) {
  maks = maks || 1000;
  return new Promise(function (ok, gagal) {
    var fr = new FileReader();
    fr.onload = function () { var img = new Image(); img.onload = function () { var s = Math.min(1, maks / Math.max(img.width, img.height)), c = document.createElement('canvas'); c.width = Math.round(img.width * s); c.height = Math.round(img.height * s); c.getContext('2d').drawImage(img, 0, 0, c.width, c.height); ok(c.toDataURL('image/jpeg', .8)); }; img.onerror = gagal; img.src = fr.result; };
    fr.onerror = gagal; fr.readAsDataURL(file);
  });
}
function pilihFoto(opsi) {
  opsi = opsi || {};
  return new Promise(function (ok) { var i = document.createElement('input'); i.type = 'file'; i.accept = 'image/*'; if (opsi.kamera) i.capture = 'environment'; i.onchange = function () { if (!i.files[0]) return ok(null); kompres(i.files[0], opsi.maks).then(ok, function () { UI.toast('Foto tidak terbaca.', 'galat'); ok(null); }); }; i.click(); });
}
function salinTeks(t) { if (navigator.clipboard) navigator.clipboard.writeText(t).then(function () { UI.toast('Disalin ✓', 'ok'); }, function () { prompt('Salin teks ini:', t); }); else prompt('Salin teks ini:', t); }
function unduhCSV(nama, baris) {
  if (!baris.length) { UI.toast('Tidak ada data.'); return; }
  var kol = Object.keys(baris[0]), q = function (v) { v = v == null ? '' : typeof v === 'object' ? JSON.stringify(v) : String(v); return /[",\n;]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v; };
  var csv = '﻿' + kol.join(',') + '\n' + baris.map(function (r) { return kol.map(function (k) { return q(r[k]); }).join(','); }).join('\n');
  var a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' })); a.download = nama + '.csv'; document.body.appendChild(a); a.click(); a.remove();
}
function posisi(cadangan) {
  return new Promise(function (ok) {
    if (!navigator.geolocation) return ok(cadangan || null);
    var selesai = false, t = setTimeout(function () { if (!selesai) { selesai = true; ok(cadangan || null); } }, 6000);
    navigator.geolocation.getCurrentPosition(function (p) { if (selesai) return; selesai = true; clearTimeout(t); ok({ lat: p.coords.latitude, lng: p.coords.longitude, nyata: true }); },
      function () { if (selesai) return; selesai = true; clearTimeout(t); ok(cadangan || null); }, { enableHighAccuracy: true, timeout: 5500, maximumAge: 30000 });
  });
}

/* ---------- Bilah progres ---------- */
var Muat = { n: 0, el: null, mulai: function () { this.n++; this.tampil(); }, selesai: function () { this.n = Math.max(0, this.n - 1); this.tampil(); },
  tampil: function () { var el = this.el || (this.el = document.getElementById('progres')); if (!el) return; if (this.n) { el.style.opacity = 1; el.style.width = '70%'; } else { el.style.width = '100%'; setTimeout(function () { if (!Muat.n) { el.style.opacity = 0; el.style.width = 0; } }, 250); } } };

/* ---------- Klien API ---------- */
var BACA = {};
function aksiBaca(daftar) { daftar.split(/\s+/).forEach(function (a) { if (a) BACA[a] = 1; }); }
aksiBaca('app.info auth.boot katalog.beranda katalog.usaha katalog.produk katalog.detailUsaha pesan.estimasi pesan.saya pesan.detail usaha.saya pesanan.mitra kurir.dasbor uang.ringkas refund.saya voucher.saya ' +
  'ulasan.list ulasan.saya capai.saya laporan.saya tiket.saya tiket.detail notif.list minat.saya akun.perangkat struk.data verif.struk bot.tanya ' +
  'admin.dasbor admin.peluncuran admin.peminatEkspor admin.pasar admin.pengaturan admin.kategoriBantu admin.verifikasi admin.berkas admin.pengguna admin.pesanan admin.kandidat admin.pembatalan admin.keuangan admin.tiket admin.ulasan admin.program admin.laporan admin.log ai.list ai.katalog');
function ApiError(code, message, fields) { this.code = code || 'SERVER'; this.message = message || 'Terjadi kesalahan.'; this.fields = fields || null; }
ApiError.prototype = Object.create(Error.prototype);
var API = {
  token: '', putus: false, versiServer: '',
  panggil: function (action, payload, o) {
    o = o || {}; var self = this, req = { action: action, token: this.token, payload: payload || {} };
    if (o.sesudah) req.payload._sesudah = o.sesudah;
    if (!o.diam) Muat.mulai();
    return this._kirim(req, o, 0).then(function (res) {
      if (!o.diam) Muat.selesai();
      if (res.tokenBaru) { self.token = res.tokenBaru; Sesi.simpanToken(res.tokenBaru); }
      if (res.v) self.versiServer = res.v;
      if (!res.ok) { var er = res.error || {}; if (er.code === 'AUTH_REQUIRED' && action !== 'auth.masuk') Sesi.berakhir(er.message); throw new ApiError(er.code, er.message, er.fields); }
      if (!BACA[action] && action !== 'batch') Data.setelahTulis(o.sesudah, res.sesudah);
      return o.lengkap ? res : res.data;
    }, function (err) { if (!o.diam) Muat.selesai(); throw err instanceof ApiError ? err : new ApiError('JARINGAN', (err && err.message) || 'Koneksi gagal.'); });
  },
  _kirim: function (req, o, coba) {
    var self = this, bolehUlang = BACA[req.action] || req.action === 'batch';
    if (DEMO) return window.Demo.kirim(req);
    var ctrl = window.AbortController ? new AbortController() : null, batas = setTimeout(function () { if (ctrl) ctrl.abort(); }, o.batasMs || 45000);
    return fetch(CFG.GAS_API_URL, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(req), redirect: 'follow', signal: ctrl ? ctrl.signal : undefined })
      .then(function (r) { clearTimeout(batas); if (!r.ok) throw new Error('HTTP ' + r.status); return r.text(); })
      .then(function (t) { try { return JSON.parse(t); } catch (e) { throw new Error('Respons bukan JSON. Periksa URL /exec dan akses "Siapa saja".'); } })
      .then(function (res) { self.putus = false; if (!res.ok && res.error && res.error.code === 'SERVER_BUSY' && coba < 2) return jeda(700 * (coba + 1)).then(function () { return self._kirim(req, o, coba + 1); }); return res; },
        function (err) { clearTimeout(batas); if (bolehUlang && coba < 2) return jeda(600 * (coba + 1)).then(function () { return self._kirim(req, o, coba + 1); });
          self.putus = true; throw new ApiError('JARINGAN', err && err.name === 'AbortError' ? 'Server tidak merespons. Coba lagi.' : 'Tidak dapat terhubung ke server. Periksa internet.'); });
  },
  hangatkan: function (l) { if (DEMO) return; try { var k = 'warm_' + l, t = +sessionStorage.getItem(k) || 0; if (Date.now() - t < 240000) return; sessionStorage.setItem(k, Date.now()); fetch(CFG.GAS_API_URL + '?w=' + l, { mode: 'no-cors' }).catch(function () { }); } catch (e) { } }
};

/* ---------- Lapisan data: SWR + dedupe + epoch + batcher + prefetch ---------- */
var Data = {
  c: {}, inflight: {}, epoch: 0, dipakai: {}, antre: null, SEGAR: 30000,
  kunci: function (a, p) { return a + '|' + JSON.stringify(p || {}); },
  ambil: function (a, p, o) {
    o = o || {}; var k = this.kunci(a, p), e = this.c[k], segar = o.ttl == null ? this.SEGAR : o.ttl;
    this.dipakai[k] = 1;
    if (e && !o.paksa && !e.tulis) { if (e.basi || Date.now() - e.t > segar) this._jaringan(a, p, k, true); return Promise.resolve(e.d); }
    return this._jaringan(a, p, k, false);
  },
  _jaringan: function (a, p, k, latar) {
    var self = this, ep = this.epoch;
    if (this.inflight[k]) return this.inflight[k];
    var pr = this._antre(a, p, latar).then(function (d) {
      delete self.inflight[k];
      if (ep !== self.epoch && latar) return d;
      var lama = self.c[k], h = hashData(d); self.c[k] = { d: d, t: Date.now(), h: h }; self.simpanSesi();
      if (latar && lama && lama.h !== h && self.dipakai[k]) Router.segarkanDiam();
      return d;
    }, function (er) { delete self.inflight[k]; if (latar) return null; throw er; });
    this.inflight[k] = pr; return pr;
  },
  _antre: function (a, p, diam) { var self = this; return new Promise(function (ok, gagal) { if (!self.antre) { self.antre = []; setTimeout(function () { self._kirimAntre(); }, 0); } self.antre.push({ a: a, p: p, ok: ok, gagal: gagal, diam: diam }); }); },
  _kirimAntre: function () {
    var q = this.antre; this.antre = null;
    while (q && q.length) {
      var paket = q.splice(0, 10);
      if (paket.length === 1) { var j = paket[0]; API.panggil(j.a, j.p, { diam: j.diam }).then(j.ok, j.gagal); continue; }
      (function (paket) {
        API.panggil('batch', { calls: paket.map(function (j) { return { action: j.a, payload: j.p }; }) }, { diam: paket.every(function (j) { return j.diam; }) }).then(function (hasil) {
          paket.forEach(function (j, i) { var r = hasil[i] || {}; if (r.tokenBaru) { API.token = r.tokenBaru; Sesi.simpanToken(r.tokenBaru); }
            if (r.ok) j.ok(r.data); else { if (r.error && r.error.code === 'AUTH_REQUIRED') Sesi.berakhir(r.error.message); j.gagal(new ApiError((r.error || {}).code, (r.error || {}).message)); } });
        }, function (er) { paket.forEach(function (j) { j.gagal(er); }); });
      })(paket);
    }
  },
  setelahTulis: function (minta, hasil) {
    this.epoch++; var c = this.c, self = this;
    Object.keys(c).forEach(function (k) { c[k].basi = true; c[k].tulis = true; });
    (hasil || []).forEach(function (r, i) { var q = minta && minta[i]; if (r && r.ok && q) self.c[self.kunci(q[0], q[1])] = { d: r.data, t: Date.now(), h: hashData(r.data) }; });
  },
  hapusSemua: function () { this.c = {}; this.inflight = {}; this.epoch++; try { sessionStorage.removeItem('swr_' + Sesi.uid); } catch (e) { } },
  prefetch: function (daftar, segera) { var self = this, f = function () { daftar.forEach(function (x) { var k = self.kunci(x[0], x[1]); if (!self.c[k] && !self.inflight[k]) self._jaringan(x[0], x[1] || {}, k, true); }); }; if (segera) f(); else if (window.requestIdleCallback) requestIdleCallback(f, { timeout: 2500 }); else setTimeout(f, 900); },
  simpanSesi: debounce(function () { try { var o = {}; Object.keys(Data.c).sort(function (a, b) { return Data.c[b].t - Data.c[a].t; }).slice(0, 30).forEach(function (k) { o[k] = Data.c[k]; }); sessionStorage.setItem('swr_' + Sesi.uid, JSON.stringify(o)); } catch (e) { } }, 1200),
  pulihkanSesi: function () { try { var o = JSON.parse(sessionStorage.getItem('swr_' + Sesi.uid) || '{}'); Object.keys(o).forEach(function (k) { o[k].basi = true; Data.c[k] = o[k]; }); } catch (e) { } }
};
function Q(a, p, o) { return Data.ambil(a, p, o); }
function T(a, p, o) { return API.panggil(a, p, o); }

/* ---------- Sesi & info aplikasi ---------- */
var Sesi = {
  uid: '', me: null, boot: null, info: null,
  simpanToken: function (t) { try { localStorage.setItem('gp_token', t); } catch (e) { } },
  token: function () { try { return localStorage.getItem('gp_token') || ''; } catch (e) { return ''; } },
  simpan: function (token, me) { API.token = token; this.simpanToken(token); this.uid = me.id; this.me = me; },
  terapkanBoot: function (b) { this.boot = b; this.me = b.me; this.uid = b.me.id; this.selisih = b.server_t ? b.server_t - Date.now() : 0; Tema.terapkan(b.me.tema, b.me.aksen); try { sessionStorage.setItem('boot_' + this.uid, JSON.stringify(b)); localStorage.setItem('gp_uid', this.uid); } catch (e) { } },
  bootTersimpan: function () { try { var uid = localStorage.getItem('gp_uid'); return uid ? JSON.parse(sessionStorage.getItem('boot_' + uid) || 'null') : null; } catch (e) { return null; } },
  muatBoot: function (diam) { return API.panggil('auth.boot', {}, { diam: diam }).then(function (b) { Sesi.terapkanBoot(b); return b; }); },
  muatInfo: function () {
    try { var c = JSON.parse(localStorage.getItem('gp_info') || 'null'); if (c && !this.info) this.info = c; } catch (e) { }
    var p = API.panggil('app.info', {}, { diam: true }).then(function (i) { var beda = !Sesi.info || hashData(i) !== hashData(Sesi.info); Sesi.info = i; try { localStorage.setItem('gp_info', JSON.stringify(i)); } catch (e) { } if (beda && Router.siap) Router.segarkanDiam(); return i; });
    return this.info ? Promise.resolve(this.info) : p;
  },
  masuk: function (data, cara) {
    Data.hapusSemua();
    return T(cara || 'auth.masuk', data, { lengkap: true, sesudah: [['auth.boot', {}]] }).then(function (res) {
      Sesi.simpan(res.data.token, res.data.me);
      var b = res.sesudah && res.sesudah[0]; if (b && b.ok) Sesi.terapkanBoot(b.data); else return Sesi.muatBoot().then(function () { return res.data; });
      return res.data;
    });
  },
  keluar: function () { Data.hapusSemua(); try { sessionStorage.clear(); localStorage.removeItem('gp_token'); localStorage.removeItem('gp_uid'); } catch (e) { } API.token = ''; this.me = null; this.boot = null; this.uid = ''; Router.ke('/selamat'); },
  berakhir: function (pesan) { if (!this.me) return; UI.toast(pesan || 'Sesi berakhir.', 'galat'); this.keluar(); },
  wilayah: function () { var i = this.info || {}, wid = (this.me && this.me.wilayah_id) || localStorage.getItem('gp_wil') || ((i.wilayah || [])[0] || {}).id; return (i.wilayah || []).filter(function (w) { return w.id === wid; })[0] || (i.wilayah || [])[0] || { id: wid, nama: '-' }; },
  layanan: function (l) { var i = this.info || {}, w = this.wilayah(); return ((i.layanan || {})[w.id] || {})[l] || { status: 'segera', minat: 0, ambang_minat: 100, mitra: 0, ambang_mitra: 10 }; },
  bisaPesan: function (l) { var s = this.layanan(l).status; return s === 'aktif' || s === 'uji'; },
  fitur: function (f) { return ((this.info || {}).fitur || {})[f] === 'aktif'; },
  waktu: function () { return Date.now() + (this.selisih || 0); }
};
var Tema = {
  terapkan: function (tema, aksen) { var t = tema || localStorage.getItem('gp_tema') || 'terang'; if (t === 'sistem') t = matchMedia('(prefers-color-scheme: dark)').matches ? 'gelap' : 'terang';
    document.documentElement.dataset.tema = t; if (aksen && aksen !== 'mint') document.documentElement.dataset.aksen = aksen; else delete document.documentElement.dataset.aksen;
    try { localStorage.setItem('gp_tema', tema || t); } catch (e) { } var m = document.querySelector('meta[name=theme-color]'); if (m) m.content = t === 'gelap' ? '#171A26' : '#3DD6B5'; }
};

/* ---------- Komponen UI ---------- */
var UI = {
  toast: function (pesan, jenis) { var t = document.createElement('div'); t.className = 'toast ' + (jenis || ''); t.setAttribute('role', 'status'); t.innerHTML = (jenis === 'ok' ? ic('cek', 's') : jenis === 'galat' ? ic('awas', 's') : '') + '<span>' + esc(pesan) + '</span>';
    document.querySelectorAll('.toast').forEach(function (x) { x.remove(); }); document.body.appendChild(t); setTimeout(function () { t.remove(); }, jenis === 'galat' ? 4500 : 3000); },
  galat: function (e) { UI.toast((e && e.message) || 'Terjadi kesalahan.', 'galat'); },
  sheet: function (html, o) {
    o = o || {}; var lapis = document.createElement('div'); lapis.className = 'lapis' + (o.tengah ? ' tengah' : '');
    lapis.innerHTML = '<div class="sheet" role="dialog" aria-modal="true">' + (o.tengah ? '' : '<div class="pegangan"></div>') + html + '</div>';
    document.body.appendChild(lapis); var sh = lapis.firstChild;
    var tutup = function (v) { if (!lapis.isConnected) return; lapis.remove(); document.removeEventListener('keydown', esc); if (o.saatTutup) o.saatTutup(v); };
    var esc = function (e) { if (e.key === 'Escape') tutup(); };
    lapis.addEventListener('click', function (e) { if (e.target === lapis && !o.wajib) tutup(); if (e.target.closest('[data-tutup]')) tutup(); });
    document.addEventListener('keydown', esc);
    var f = sh.querySelector('input,select,textarea,button:not([data-tutup])'); if (f && o.fokus !== false) setTimeout(function () { try { f.focus({ preventScroll: true }); } catch (x) { } }, 60);
    return { el: sh, tutup: tutup };
  },
  konfirmasi: function (judul, isi, o) {
    o = o || {};
    return new Promise(function (ok) {
      var s = UI.sheet('<h2>' + esc(judul) + '</h2><p class="abu-2">' + isi + '</p><div class="grid2"><button class="btn btn-garis" data-tidak>' + esc(o.batal || 'Batal') + '</button><button class="btn ' + (o.bahaya ? 'btn-koral isi' : 'btn-utama') + '" data-ya>' + esc(o.ok || 'Ya') + '</button></div>', { tengah: true, saatTutup: function (v) { ok(!!v); } });
      s.el.querySelector('[data-ya]').onclick = function () { s.tutup(true); }; s.el.querySelector('[data-tidak]').onclick = function () { s.tutup(false); };
    });
  },
  /* Formulir di bottom sheet: medan = [{n, l, t: 'text'|'number'|'textarea'|'select'|'tel'|'password', v, o:[[v,l]], wajib, ket}] → Promise<objek|null> */
  formulir: function (judul, medan, o) {
    o = o || {};
    return new Promise(function (ok) {
      var html = '<h2>' + esc(judul) + '</h2>' + (o.ket ? '<p class="abu-2 kecil">' + o.ket + '</p>' : '') + '<form class="kolom lebar" novalidate>' + medan.map(UI.medan).join('') +
        '<div class="grid2"><button type="button" class="btn btn-garis" data-tutup>Batal</button><button class="btn btn-utama" type="submit">' + esc(o.ok || 'Simpan') + '</button></div></form>';
      var s = UI.sheet(html, { saatTutup: function (v) { ok(v || null); } }), f = s.el.querySelector('form');
      f.onsubmit = function (e) { e.preventDefault(); var v = UI.bacaForm(f); var kurang = medan.filter(function (m) { return m.wajib && (v[m.n] === '' || v[m.n] == null); });
        if (kurang.length) { UI.tandaiGalat(f, kurang.reduce(function (a, m) { a[m.n] = 'Wajib diisi.'; return a; }, {})); return; } s.tutup(v); };
    });
  },
  medan: function (m) {
    var id = 'f_' + m.n + '_' + Math.random().toString(36).slice(2, 6), v = m.v == null ? '' : m.v, attr = (m.wajib ? ' required' : '') + (m.ph ? ' placeholder="' + esc(m.ph) + '"' : '') + (m.min != null ? ' min="' + m.min + '"' : '') + (m.max != null ? ' max="' + m.max + '"' : '') + (m.step ? ' step="' + m.step + '"' : '') + (m.ro ? ' readonly' : '');
    var inp;
    if (m.t === 'textarea') inp = '<textarea id="' + id + '" name="' + m.n + '"' + attr + '>' + esc(v) + '</textarea>';
    else if (m.t === 'select') inp = '<select id="' + id + '" name="' + m.n + '"' + attr + '>' + (m.o || []).map(function (x) { var ov = Array.isArray(x) ? x[0] : x, ol = Array.isArray(x) ? x[1] : x; return '<option value="' + esc(ov) + '"' + (String(ov) === String(v) ? ' selected' : '') + '>' + esc(ol) + '</option>'; }).join('') + '</select>';
    else if (m.t === 'cek') return '<label class="cek"><input type="checkbox" name="' + m.n + '"' + (v ? ' checked' : '') + '> <span>' + m.l + '</span></label>';
    else inp = '<input id="' + id + '" name="' + m.n + '" type="' + (m.t || 'text') + '" value="' + esc(v) + '"' + attr + (m.t === 'tel' ? ' inputmode="tel" autocomplete="tel"' : '') + (m.t === 'number' ? ' inputmode="decimal"' : '') + '>';
    return '<div class="fld" data-medan="' + m.n + '"><label for="' + id + '">' + esc(m.l) + (m.wajib ? ' <span class="koral">*</span>' : '') + '</label>' + inp + (m.ket ? '<small>' + m.ket + '</small>' : '') + '</div>';
  },
  bacaForm: function (f) { var o = {}; Array.prototype.forEach.call(f.elements, function (e) { if (!e.name) return; if (e.type === 'checkbox') o[e.name] = e.checked; else if (e.type === 'radio') { if (e.checked) o[e.name] = e.value; } else o[e.name] = e.type === 'number' ? (e.value === '' ? '' : Number(e.value)) : e.value.trim(); }); return o; },
  tandaiGalat: function (f, fields) {
    f.querySelectorAll('.fld.salah').forEach(function (x) { x.classList.remove('salah'); var g = x.querySelector('.galat'); if (g) g.remove(); });
    Object.keys(fields || {}).forEach(function (k) { var fl = f.querySelector('[data-medan="' + k + '"]'); if (!fl) return; fl.classList.add('salah'); fl.insertAdjacentHTML('beforeend', '<span class="galat">' + esc(fields[k]) + '</span>'); });
    var p = f.querySelector('.fld.salah input, .fld.salah select, .fld.salah textarea'); if (p) p.focus();
  },
  sibuk: function (btn, fn) { if (!btn || btn.disabled) return Promise.resolve(); var h = btn.innerHTML; btn.disabled = true; btn.innerHTML = '<span class="spin"></span>'; return Promise.resolve().then(fn).finally(function () { if (btn.isConnected) { btn.disabled = false; btn.innerHTML = h; } }); },
  kosong: function (ikon, teks, aksi) { return '<div class="kosong">' + ic(ikon || 'kotak') + '<div>' + esc(teks) + '</div>' + (aksi || '') + '</div>'; },
  kerangka: function (n) { var s = ''; for (var i = 0; i < (n || 4); i++) s += '<div class="kerangka" style="height:' + (i ? 84 : 140) + 'px"></div>'; return '<div class="isi" style="padding-top:16px">' + s + '</div>'; },
  bintang: function (r, n) { return '<span class="bintang">' + ic('bintang', 'xs isi') + '<b>' + (r ? Number(r).toFixed(1) : '-') + '</b>' + (n != null ? '<span class="abu">(' + n + ')</span>' : '') + '</span>'; },
  lencanaStatus: function (s, label) { var w = { selesai: 'mint', batal: 'merah', menunggu_bayar: 'kuning', ditahan: 'merah', tidak_ada_mitra: 'koral', mencari: 'ungu', diantar: 'biru', bekerja: 'biru' }[s] || 'ungu'; return '<span class="lencana ' + w + '">' + esc(label || s) + '</span>'; },
  grafik: function (seri, opsi) {
    opsi = opsi || {}; if (!seri.length) return '<p class="abu kecil">Belum ada data.</p>';
    var W = 340, H = 170, pl = 38, pb = 22, max = Math.max.apply(null, seri.map(function (s) { return s.nilai; }).concat([1])), bw = (W - pl - 6) / seri.length;
    var bar = seri.map(function (s, i) { var h = Math.max(2, (H - pb - 8) * s.nilai / max), x = pl + i * bw + bw * .18; return '<rect x="' + x.toFixed(1) + '" y="' + (H - pb - h).toFixed(1) + '" width="' + (bw * .64).toFixed(1) + '" height="' + h.toFixed(1) + '" rx="4" fill="var(--' + (opsi.warna || 'mint') + ')"><title>' + esc(s.label) + ': ' + (opsi.rp ? rp(s.nilai) : s.nilai) + '</title></rect>'; }).join('');
    var lab = seri.map(function (s, i) { if (seri.length > 8 && i % Math.ceil(seri.length / 7)) return ''; return '<text x="' + (pl + i * bw + bw / 2).toFixed(1) + '" y="' + (H - 6) + '" text-anchor="middle">' + esc(String(s.label).slice(-5)) + '</text>'; }).join('');
    var sumbu = [0, .5, 1].map(function (f) { var y = H - pb - (H - pb - 8) * f; return '<line x1="' + pl + '" x2="' + W + '" y1="' + y + '" y2="' + y + '" stroke="var(--garis)"/><text x="' + (pl - 4) + '" y="' + (y + 3) + '" text-anchor="end">' + (opsi.rp ? (max * f >= 1e6 ? (max * f / 1e6).toFixed(1) + 'jt' : Math.round(max * f / 1e3) + 'rb') : Math.round(max * f)) + '</text>'; }).join('');
    return '<svg class="grafik" viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="' + esc(opsi.label || 'Grafik') + '">' + sumbu + bar + lab + '</svg>';
  }
};

/* ---------- Router instan (hash) ---------- */
var Halaman = {};
var HST = {};       // state filter/tab per halaman
var Router = {
  rute: [], seq: 0, siap: false, kini: null, _timer: [],
  daftar: function (pola, def) { var kunci = []; var re = new RegExp('^' + pola.replace(/:(\w+)/g, function (_, k) { kunci.push(k); return '([^/]+)'; }) + '$'); def.pola = pola; def.re = re; def.kunci = kunci; this.rute.push(def); Halaman[pola] = def; },
  urai: function () { var h = (location.hash || '#/').slice(1) || '/', bag = h.split('?'), q = {}; (bag[1] || '').split('&').forEach(function (x) { if (!x) return; var kv = x.split('='); q[decodeURIComponent(kv[0])] = decodeURIComponent(kv[1] || ''); }); return { path: bag[0] || '/', q: q }; },
  cocok: function (path) { for (var i = 0; i < this.rute.length; i++) { var r = this.rute[i], m = path.match(r.re); if (m) { var p = {}; r.kunci.forEach(function (k, j) { p[k] = decodeURIComponent(m[j + 1]); }); return { def: r, p: p }; } } return null; },
  ke: function (path, ganti) { if (ganti) location.replace('#' + path); else location.hash = path; },
  kembali: function (cadangan) { if (history.length > 1 && document.referrer !== location.href) history.back(); else Router.ke(cadangan || '/'); },
  bersihTimer: function () { this._timer.forEach(function (t) { clearInterval(t); clearTimeout(t); }); this._timer = []; },
  tampilkan: function (diam) {
    var u = this.urai(), m = this.cocok(u.path), self = this;
    if (!m) { this.ke(Sesi.me ? '/' : '/selamat', true); return; }
    var def = m.def, me = Sesi.me;
    if (!def.publik && !me) { this.ke('/selamat', true); return; }
    if (me && def.peran && def.peran.indexOf(me.peran) < 0) { this.ke('/', true); return; }
    if (me && def.tamu) { this.ke('/', true); return; }
    var alih = def.alih && def.alih(me); if (alih) { this.ke(alih, true); return; }
    if (!diam) this.bersihTimer();
    var seq = ++this.seq, wadah = Shell.pasang(def, u.path);
    var el = document.createElement('div'); el.className = 'isi-hal';
    var pengendali = [];
    var ctx = { el: el, q: u.q, p: m.p, path: u.path, me: me, seq: seq,
      basi: function () { return seq !== self.seq; },
      aksi: function (nama, fn) { pengendali.push(['click', '[data-aksi="' + nama + '"]', fn]); },
      on: function (ev, sel, fn) { pengendali.push([ev, sel, fn]); },
      interval: function (fn, ms) { self._timer.push(setInterval(function () { if (seq === self.seq && !document.hidden) fn(); }, ms)); },
      nanti: function (fn) { setTimeout(function () { if (seq === self.seq) fn(); }, 0); },
      muatUlang: function () { el.classList.add('memuat-ulang'); return Promise.resolve(def.render(ctx)).then(function () { el.classList.remove('memuat-ulang'); }, function (e) { el.classList.remove('memuat-ulang'); UI.galat(e); }); }
    };
    var kerangka = diam ? null : setTimeout(function () { if (seq === self.seq && !el.isConnected) wadah.innerHTML = def.kerangka || UI.kerangka(4); }, 90);
    this.kini = { def: def, ctx: ctx };
    Promise.resolve().then(function () { return def.render(ctx); }).then(function () {
      clearTimeout(kerangka); if (seq !== self.seq) return;
      var y = diam ? window.scrollY : 0; wadah.innerHTML = ''; wadah.appendChild(el);
      pengendali.forEach(function (h) { el.addEventListener(h[0], function (e) { var t = e.target.closest(h[1]); if (t && el.contains(t)) h[2](t, e); }); });
      if (!diam) { window.scrollTo(0, 0); document.title = (def.judul ? (typeof def.judul === 'function' ? def.judul(ctx) : def.judul) + ' · ' : '') + 'Gaspol'; } else window.scrollTo(0, y);
      if (window.tikWaktu) tikWaktu();
      if (def.setelah) def.setelah(ctx);
    }).catch(function (e) {
      clearTimeout(kerangka); if (seq !== self.seq) return;
      wadah.innerHTML = '<div class="isi" style="padding-top:24px">' + UI.kosong('awas', (e && e.message) || 'Gagal memuat.', '<button class="btn btn-utama btn-kecil" onclick="Router.tampilkan()">Coba lagi</button>') + '</div>';
    });
  },
  segarkanDiam: debounce(function () { if (Router.kini && !document.querySelector('.lapis') && !Router.kini.def.tanpaSegar) Router.tampilkan(true); }, 120),
  mulai: function () { var self = this; window.addEventListener('hashchange', function () { self.tampilkan(); }); this.siap = true; this.tampilkan();
    ['mouseover', 'touchstart', 'focusin'].forEach(function (ev) { document.addEventListener(ev, function (e) { var a = e.target.closest && e.target.closest('a[href^="#/"]'); if (!a || !Sesi.me) return; var m = self.cocok(a.getAttribute('href').slice(1).split('?')[0]); if (m && m.def.muat) Data.prefetch(m.def.muat({}, m.p), true); }, { passive: true }); }); }
};

/* ---------- Kerangka aplikasi: navigasi per peran ---------- */
var NAV = {
  pelanggan: [['/', 'rumah', 'Beranda'], ['/pesanan', 'struk', 'Pesanan'], ['/notif', 'lonceng', 'Aktivitas'], ['/akun', 'akun', 'Akun']],
  mitra: [['/', 'rumah', 'Beranda'], ['/mitra/produk', 'kotak', 'Produk'], ['/uang', 'dompet', 'Pendapatan'], ['/akun', 'akun', 'Akun']],
  kurir: [['/', 'rumah', 'Beranda'], ['/uang', 'dompet', 'Pendapatan'], ['/notif', 'lonceng', 'Aktivitas'], ['/akun', 'akun', 'Akun']],
  helper: [['/', 'rumah', 'Beranda'], ['/uang', 'dompet', 'Pendapatan'], ['/notif', 'lonceng', 'Aktivitas'], ['/akun', 'akun', 'Akun']]
};
var MENU_ADMIN = [['/admin', 'grid', 'Dasbor'], ['/admin/peluncuran', 'roket', 'Pusat Peluncuran'], ['/admin/pesanan', 'struk', 'Pesanan & Penugasan'], ['/admin/verifikasi', 'perisai', 'Verifikasi', 'verifikasi'],
  ['/admin/pengguna', 'pengguna', 'Pengguna'], ['/admin/tarif', 'persen', 'Tarif & Komisi', '', 1], ['/admin/bantu', 'tangan', 'Kategori Bantu'], ['/admin/pembatalan', 'awas', 'Pembatalan & SOP'], ['/admin/keuangan', 'uang', 'Keuangan'],
  ['/admin/tiket', 'pelampung', 'Tiket Keluhan', 'tiket'], ['/admin/ulasan', 'bintang', 'Moderasi Ulasan'], ['/admin/program', 'hadiah', 'Program & Hadiah'], ['/admin/laporan', 'grafik', 'Laporan'],
  ['/admin/pasar', 'toko', 'Wilayah & Pasar'], ['/admin/pengaturan', 'atur', 'Pengaturan', '', 1], ['/admin/log', 'log', 'Log Aktivitas']];
var Shell = {
  pasang: function (def, path) {
    var app = document.getElementById('app'), me = Sesi.me, admin = me && /admin/.test(me.peran) && /^\/admin/.test(path);
    document.body.classList.toggle('mode-admin', !!admin);
    var kunci = admin ? 'admin' : (def.polos || !me ? 'polos' : 'nav-' + me.peran) + (def.aksiBawah ? '-aksi' : '');
    if (app.dataset.shell !== kunci) {
      app.dataset.shell = kunci;
      if (admin) app.innerHTML = '<div class="layar"><div class="adm"><nav class="adm-sisi" id="admSisi"></nav><main class="adm-isi" id="wadah"></main></div></div>';
      else app.innerHTML = '<div class="layar' + (def.polos || !me ? ' tanpa-nav' : '') + (def.aksiBawah ? ' ada-aksi' : '') + '"><main id="wadah"></main>' + (def.polos || !me ? '' : '<nav class="bnav" id="bnav" aria-label="Navigasi utama"></nav>') + '</div>';
    }
    if (admin) this.gambarAdmin(path); else if (!def.polos && me) this.gambarNav(def, path);
    return document.getElementById('wadah');
  },
  gambarNav: function (def, path) {
    var me = Sesi.me, b = Sesi.boot || {}, nav = NAV[me.peran] || NAV.pelanggan, el = document.getElementById('bnav'); if (!el) return;
    var aktif = def.nav || path;
    el.innerHTML = nav.map(function (n) { var jml = n[0] === '/notif' ? b.notif_belum : n[0] === '/pesanan' ? b.pesanan_aktif : 0;
      return '<a href="#' + n[0] + '" class="' + (aktif === n[0] ? 'aktif' : '') + '"' + (aktif === n[0] ? ' aria-current="page"' : '') + '>' + ic(n[1]) + '<span>' + n[2] + '</span>' + (jml ? '<span class="jml">' + jml + '</span>' : '') + '</a>'; }).join('');
  },
  gambarAdmin: function (path) {
    var me = Sesi.me, b = Sesi.boot || {}, a = b.antre || {}, el = document.getElementById('admSisi');
    el.innerHTML = '<div class="merek"><span class="avatar" style="background:var(--mint);color:var(--on-mint)">' + ic('petir', 's') + '</span>Gaspol <span class="lencana ungu">' + (me.peran === 'superadmin' ? 'Super' : 'Staf') + '</span></div>' +
      MENU_ADMIN.filter(function (m) { return !m[4] || me.peran === 'superadmin'; }).map(function (m) { var on = m[0] === '/admin' ? path === '/admin' : path.indexOf(m[0]) === 0;
        return '<a href="#' + m[0] + '" class="' + (on ? 'aktif' : '') + '">' + ic(m[1], 's') + m[2] + (m[3] && a[m[3]] ? '<span class="jml">' + a[m[3]] + '</span>' : '') + '</a>'; }).join('') +
      '<div class="pemisah" style="margin:10px 0"></div><a href="#/akun">' + ic('akun', 's') + 'Akun saya</a><a href="#/" onclick="Sesi.keluar();return false">' + ic('keluar', 's') + 'Keluar</a>';
    el.classList.remove('buka');
  },
  segarkanNav: function () { if (Router.kini) { var u = Router.urai(); if (/^\/admin/.test(u.path) && Sesi.me && /admin/.test(Sesi.me.peran)) this.gambarAdmin(u.path); else if (!Router.kini.def.polos && Sesi.me) this.gambarNav(Router.kini.def, u.path); } }
};
function tombolMenuAdmin() { return '<button class="btn btn-garis btn-ikon kotak adm-tombol-menu" onclick="document.getElementById(\'admSisi\').classList.toggle(\'buka\')" aria-label="Menu">' + ic('daftar') + '</button>'; }
function judulAdmin(judul, sub, kanan) { return '<div class="adm-atas"><div class="baris">' + tombolMenuAdmin() + '<div><h1>' + esc(judul) + '</h1>' + (sub ? '<p class="abu kecil">' + sub + '</p>' : '') + '</div></div><div class="baris bungkus">' + (kanan || '') + '</div></div>'; }
function kepala(judul, o) {
  o = o || {};
  return '<header class="hdr tipis' + (o.ungu ? ' ungu' : '') + '"><div class="hdr-baris">' + (o.tanpaKembali ? '<span style="width:44px"></span>' : '<button class="hdr-tombol" onclick="Router.kembali(\'' + (o.balik || '/') + '\')" aria-label="Kembali">' + ic('kembali') + '</button>') +
    '<h2>' + esc(judul) + '</h2>' + (o.kanan || '<span style="width:44px"></span>') + '</div>' + (o.bawah || '') + '</header>';
}

/* ---------- Polling adaptif ringan (badge notifikasi) ---------- */
var Polling = {
  t: null, aktifT: Date.now(),
  mulai: function () { var self = this; ['click', 'keydown', 'touchstart'].forEach(function (e) { document.addEventListener(e, function () { self.aktifT = Date.now(); }, { passive: true }); }); this.jadwal(); document.addEventListener('visibilitychange', function () { if (!document.hidden) self.cek(); }); },
  jadwal: function () { var self = this; clearTimeout(this.t); this.t = setTimeout(function () { self.cek(); }, Date.now() - this.aktifT > 120000 ? 180000 : 60000); },
  cek: function () { var self = this; if (!Sesi.me || document.hidden) return this.jadwal(); Sesi.muatBoot(true).then(function () { Shell.segarkanNav(); }).catch(function () { }).finally(function () { self.jadwal(); }); }
};

/* ---------- Keranjang (per pengguna, per layanan) ---------- */
var Keranjang = {
  k: function (l) { return 'gp_krj_' + (Sesi.uid || 'tamu') + '_' + l; },
  ambil: function (l) { try { return JSON.parse(localStorage.getItem(this.k(l)) || '[]'); } catch (e) { return []; } },
  simpan: function (l, a) { try { localStorage.setItem(this.k(l), JSON.stringify(a)); } catch (e) { } },
  tambah: function (l, item) { var a = this.ambil(l), kunci = function (x) { return x.produk_id + '|' + x.mode + '|' + (x.takaran || '') + '|' + (x.nominal || '') + '|' + JSON.stringify(x.opsi || []); };
    var ada = a.filter(function (x) { return kunci(x) === kunci(item); })[0]; if (ada) ada.qty = (ada.qty || 1) + (item.qty || 1); else a.push(item); this.simpan(l, a); return a; },
  usaha: function (l) { var s = {}; this.ambil(l).forEach(function (x) { s[x.usaha_id] = 1; }); return Object.keys(s); },
  jumlah: function (l) { return this.ambil(l).reduce(function (s, x) { return s + (x.qty || 1); }, 0); },
  kosongkan: function (l) { try { localStorage.removeItem(this.k(l)); } catch (e) { } }
};

/* ---------- PWA ---------- */
var _pasangPWA = null;
window.addEventListener('beforeinstallprompt', function (e) { e.preventDefault(); _pasangPWA = e; });
function pasangAplikasi() { if (_pasangPWA) { _pasangPWA.prompt(); _pasangPWA = null; } else UI.sheet('<h2>Pasang Gaspol di HP</h2><p><b>Android (Chrome):</b> menu ⋮ → <b>Instal aplikasi</b> / <b>Tambahkan ke layar utama</b>.</p><p><b>iPhone (Safari):</b> tombol Bagikan → <b>Tambahkan ke Layar Utama</b>.</p><button class="btn btn-utama" data-tutup>Mengerti</button>'); }

/* ---------- Mulai aplikasi: boot tersimpan → 0 menunggu (F5), lalu segarkan diam ---------- */
function mulaiAplikasi() {
  Tema.terapkan();
  var siapDemo = DEMO ? window.Demo.siapkan() : Promise.resolve();
  siapDemo.then(function () {
    API.token = Sesi.token(); API.hangatkan('app');
    var bootLama = Sesi.bootTersimpan();
    if (API.token && bootLama) {
      Sesi.terapkanBoot(bootLama); Data.pulihkanSesi(); Sesi.muatInfo(); Router.mulai(); Polling.mulai();
      API.panggil('auth.boot', {}, { diam: true }).then(function (b) { if (hashData(b.me) !== hashData(bootLama.me)) { Sesi.terapkanBoot(b); Router.segarkanDiam(); } else Sesi.terapkanBoot(b); Shell.segarkanNav(); }).catch(function () { });
    } else if (API.token) {
      Promise.all([Sesi.muatInfo(), Sesi.muatBoot()]).then(function () { Router.mulai(); Polling.mulai(); }, function () { Sesi.info = Sesi.info || {}; API.token = ''; Router.mulai(); });
    } else { Sesi.muatInfo().then(function () { Router.mulai(); }, function (e) { Router.mulai(); UI.galat(e); }); }
    if (window.Sholat) Sholat.mulai();
  });
  if ('serviceWorker' in navigator && !DEMO && location.protocol === 'https:') window.addEventListener('load', function () { navigator.serviceWorker.register('./sw.js').catch(function () { }); });
}
