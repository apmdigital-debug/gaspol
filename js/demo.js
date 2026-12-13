/* =====================================================================
 * demo.js — MODE DEMO: backend berjalan di browser memakai logika yang SAMA
 * dengan Apps Script (demo-logika.js). Aktif bila config.js belum berisi URL
 * /exec atau USE_MOCK: true. Termasuk "bot" yang memerankan akun contoh lain
 * (mitra konfirmasi, rider menerima & mengantar) agar alur bisa dicoba sendirian.
 * ===================================================================== */
(function (w) {
  'use strict';
  var env = null, botT = null, FOTO = 'data:image/svg+xml;base64,' + btoa('<svg xmlns="http://www.w3.org/2000/svg" width="120" height="90"><rect width="120" height="90" fill="#E7FBF6"/><text x="60" y="50" font-size="12" text-anchor="middle" fill="#006B58">Foto demo</text></svg>');
  var AKUN = [['pelanggan', 'Sobat Gaspol', '081200000001', 'akun'], ['mitra', 'Mitra (Bu Sari)', '081200000011', 'toko'], ['kurir', 'Rider (Budi)', '081200000021', 'motor'],
    ['kurir', 'Driver (Andi)', '081200000023', 'mobil'], ['helper', 'Helper (Rina)', '081200000031', 'tangan'], ['superadmin', 'Admin', 'admin@gaspol.id', 'perisai']];
  function botAktif() { try { return localStorage.getItem('gp_demo_bot') !== 'off'; } catch (e) { return true; } }
  function segarkanBot() {
    var now = env.now(), hari = GP.hariOps(now);
    env.lock(function () {
      GP.semua('Pengguna', function (u) { return GP.b(u.bot) && (u.peran === 'kurir' || u.peran === 'helper') && u.status === 'Aktif'; }).forEach(function (u) {
        if (u.verif_hari !== hari || u.online_hari !== hari) env.db.update('Pengguna', u.id, { verif_hari: hari, online: true, online_hari: hari, wajah_kunci: false, wajah_gagal: 0 });
        if (!env.cacheGet('lok_' + u.id)) GP.lokasi.simpan(u.id, u.lok_lat, u.lok_lng);
      });
    });
  }
  function aksi(uid, action, payload) { var u = GP.ambil('Pengguna', uid); if (!u) return null; return GP.proses({ action: action, token: GP.buatToken(u), payload: payload || {} }); }
  function terakhir(o) { var tl = GP.j(o.timeline, []); return tl.length ? tl[tl.length - 1].t : GP.n(o.dibuat); }
  function geser(uid, tujuan) { if (!tujuan || !tujuan.lat) return; var l = GP.lokasi.ambil(uid) || tujuan; GP.lokasi.simpan(uid, l.lat + (GP.n(tujuan.lat) - l.lat) * .3, l.lng + (GP.n(tujuan.lng) - l.lng) * .3); }
  function tick() {
    if (!env) return;
    var now = env.now(), cur = (w.Sesi && Sesi.uid) || '', ubah = false;
    try { env.lock(function () { if (GP.pemeliharaan(now)) ubah = true; }); } catch (e) { }
    GP.semua('Pesanan', function (o) { return GP.AKTIF(o); }).forEach(function (o) {
      var lama = now - terakhir(o), c = GP.j(o.cari, {}), ks = GP.j(o.kurir_ids, []), k0 = ks[0] ? GP.ambil('Pengguna', ks[0]) : null;
      /* gerakan rider di peta (simulasi GPS) — juga untuk akun yang sedang Anda pakai */
      if (k0) { var tujuan = null;
        if (o.layanan === 'belanja' || o.layanan === 'makan') tujuan = o.status === 'diantar' ? GP.j(o.tujuan, {}) : GP.cari.acuan(o);
        else tujuan = o.status === 'diantar' ? GP.j(o.tujuan, {}) : GP.j(o.jemput, {});
        geser(k0.id, tujuan); }
      if (!botAktif()) return;
      if (['menunggu_konfirmasi', 'diproses', 'siap'].indexOf(o.status) > -1) {
        var ust = GP.j(o.usaha_status, {});
        GP.j(o.usaha_ids, []).forEach(function (uid) { var us = GP.ambil('Usaha', uid); if (!us) return; var p = GP.ambil('Pengguna', us.pemilik_id); if (!p || !GP.b(p.bot) || p.id === cur) return;
          var s = (ust[uid] || {}).s; if (s === 'baru' && lama > 15000) { aksi(p.id, 'pesanan.konfirmasi', { id: o.id, terima: true }); ubah = true; } else if (s === 'diterima' && lama > 20000) { aksi(p.id, 'pesanan.siap', { id: o.id }); ubah = true; } });
      }
      if (c.tahap === 'eksklusif' && c.tawar) { var k = GP.ambil('Pengguna', c.tawar.id); if (k && GP.b(k.bot) && k.id !== cur && now - c.tawar.t > 12000) { aksi(k.id, 'kurir.terima', { id: o.id }); ubah = true; } }
      if (c.tahap === 'rebutan' && now - GP.n(c.rebutan_t) > 8000) { var kd = GP.cari.kandidat(o, now, GP.cari.radius(c, now), (c.kecuali || []).concat(c.diterima || [])).map(function (x) { return GP.ambil('Pengguna', x.id); }).filter(function (u) { return GP.b(u.bot) && u.id !== cur; })[0]; if (kd) { aksi(kd.id, 'kurir.ambil', { id: o.id }); ubah = true; } }
      if (k0 && GP.b(k0.bot) && k0.id !== cur) {
        var L = function (l, x) { aksi(k0.id, 'kurir.langkah', Object.assign({ id: o.id, langkah: l }, x || {})); ubah = true; };
        if (o.layanan === 'belanja' || o.layanan === 'makan') { if (o.status === 'siap' && lama > 10000) L('ambil'); else if (o.status === 'diantar' && lama > 25000) L('selesai'); }
        else if (o.layanan === 'jalan') { if (o.status === 'menuju_jemput' && lama > 15000) L('tiba'); else if (o.status === 'tiba' && lama > 10000) L('jemput'); else if (o.status === 'diantar' && lama > 25000) L('selesai'); }
        else if (o.layanan === 'bantu') { if (o.status === 'menuju_jemput' && lama > 15000) L('tiba', { foto: FOTO }); else if (o.status === 'bekerja' && lama > 45000) L('selesai', { foto: FOTO }); }
      }
    });
    if (ubah && w.Router && Router.siap) { Data.setelahTulis(); Router.segarkanDiam(); }
  }
  w.Demo = {
    aktif: true, AKUN: AKUN, FOTO: FOTO,
    siapkan: function () {
      return Promise.resolve().then(function () {
        if (!w.GPDemoEnv) return muatSkrip('js/demo-env.js').then(function () { return muatSkrip('js/demo-logika.js'); });
        if (!w.GP || !GP.handle) return muatSkrip('js/demo-logika.js');
      }).then(function () {
        env = GPDemoEnv.buat({ kunci: 'gaspol_demo_v1' }); GP.env = env;
        if (!env.muat() || !GP.ambil('Pengguna', 'USR-ALIA')) { env.reset(); env.lock(function () { GP.seedMaster(env.now()); GP.seedDemo(env.now()); }); }
        segarkanBot(); clearInterval(botT); botT = setInterval(tick, 3000);
        setInterval(function () { env.simpan(); }, 5000); w.addEventListener('pagehide', function () { env.simpan(); });
      });
    },
    kirim: function (req) {
      var jeda = 70 + Math.floor(Math.random() * 70);
      return new Promise(function (ok) { setTimeout(function () { var r; try { r = GP.proses(JSON.parse(JSON.stringify(req))); } catch (e) { r = { ok: false, error: { code: 'SERVER', message: e.message } }; } r.ms = jeda; r.v = GP.VERSI + '-demo'; ok(JSON.parse(JSON.stringify(r))); }, jeda); });
    },
    masukSebagai: function (hp) { return Sesi.masuk({ id: hp, sandi: hp.indexOf('@') > 0 ? 'gaspol123' : 'gaspol123' }).then(function () { Router.ke(/admin/.test(Sesi.me.peran) ? '/admin' : '/', true); Router.tampilkan(); Polling.mulai(); }); },
    maju: function (menit) { env.maju(menit * 60e3); tick(); Data.setelahTulis(); Sesi.muatBoot(true).then(function () { Router.segarkanDiam(); }); UI.toast('Jam demo dimajukan ' + menit + ' menit', 'ok'); },
    reset: function () { env.reset(); try { Object.keys(localStorage).filter(function (k) { return /^gp_/.test(k); }).forEach(function (k) { localStorage.removeItem(k); }); sessionStorage.clear(); } catch (e) { } location.hash = '#/selamat'; location.reload(); },
    panel: function () {
      var s = UI.sheet('<h2>Mode demo</h2><p class="abu-2 kecil">Data tersimpan di browser ini saja. Semua akun contoh memakai sandi <b>gaspol123</b>. Bot memerankan akun lain (mitra mengonfirmasi ±15 detik, rider menerima ±12 detik) kecuali akun yang sedang Anda pakai.</p>' +
        '<div class="demo-akun">' + AKUN.map(function (a) { return '<button data-hp="' + a[2] + '">' + ic(a[3]) + esc(a[1]) + '</button>'; }).join('') + '</div>' +
        '<label class="cek"><input type="checkbox" id="botTgl"' + (botAktif() ? ' checked' : '') + '> <span>Bot otomatis (simulasi mitra & rider lain)</span></label>' +
        '<div class="kolom"><span class="lbl kecil tebal abu-2">Majukan jam (uji batas waktu penawaran, konfirmasi, timer Bantu)</span><div class="grid3"><button class="btn btn-garis btn-kecil" data-maju="1">+1 mnt</button><button class="btn btn-garis btn-kecil" data-maju="3">+3 mnt</button><button class="btn btn-garis btn-kecil" data-maju="15">+15 mnt</button></div></div>' +
        '<button class="btn btn-koral" data-reset>' + ic('segar', 's') + ' Reset data demo</button><button class="btn btn-garis" data-tutup>Tutup</button>');
      s.el.addEventListener('click', function (e) { var b = e.target.closest('[data-hp]'); if (b) { s.tutup(); Demo.masukSebagai(b.dataset.hp).catch(UI.galat); }
        var m = e.target.closest('[data-maju]'); if (m) Demo.maju(+m.dataset.maju);
        if (e.target.closest('[data-reset]')) UI.konfirmasi('Reset data demo?', 'Semua pesanan & perubahan di browser ini dihapus, kembali ke data contoh awal.', { ok: 'Reset', bahaya: true }).then(function (y) { if (y) Demo.reset(); }); });
      s.el.querySelector('#botTgl').onchange = function () { try { localStorage.setItem('gp_demo_bot', this.checked ? 'on' : 'off'); } catch (e) { } };
    }
  };
})(window);
