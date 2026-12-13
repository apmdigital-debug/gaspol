/* demo-logika.js — DIBANGKITKAN dari folder logika/ (jangan diedit langsung). Sama persis dengan Logika_*.gs di backend. */

/* ===== 00-dasar.js ===== */
/* =====================================================================
 * Logika_Dasar — inti logika bisnis Gaspol (dipakai bersama oleh backend
 * Google Apps Script DAN mode demo di browser). Tidak boleh memakai API
 * khusus GAS/browser: semua lewat GP.env (adaptor).
 * ===================================================================== */
var GP = GP || {};
GP.A = GP.A || {};
GP.VERSI = '1.0.0';

/* ---------- Skema tabel (sumber kebenaran untuk Sheets & Supabase) ----------
 * akhiran  :n = angka  :j = JSON  :b = ya/tidak  :t = teks wajib (HP/plat)  */
GP.SKEMA = {
  Pengguna: 'id nama hp:t email peran armada plat:t status wilayah_id sandi_hash sandi_salt sesi_min:n foto alamat lat:n lng:n agama tema aksen kontak_darurat:j rekening:j dokumen:j wajah_templat:j wajah_setuju:b wajah_foto wajah_gagal:n wajah_kunci:b verif_hari online:b online_hari lok_lat:n lok_lng:n lok_t:n istirahat_sampai:n suspend_sampai:n suspend_alasan setor_blokir:b kategori_bantu:j kategori_minta:j bantu_aktif:b kapasitas talangan:n rating:n ulasan_n:n poin:n lewat_n:n tawar_n:n terima_n:n idle_sejak:n tugas_id bot:b catatan_admin dibuat:n diubah:n',
  Wilayah: 'id nama kota lat:n lng:n aktif:b',
  Peluncuran: 'id layanan wilayah_id status ambang_minat:n ambang_mitra:n pesan jadwal:n usul_otomatis:b usulan:b uji_akun:j diubah:n oleh',
  Peminat: 'id pengguna_id layanan wilayah_id kabari:b dibuat:n',
  Pasar: 'id nama wilayah_id alamat lat:n lng:n aktif:b',
  Usaha: 'id pemilik_id nama tipe pasar_id wilayah_id alamat lat:n lng:n jam_buka:t jam_tutup:t tutup_manual:b foto deskripsi rating:n ulasan_n:n status template_nota terjual:n dibuat:n',
  Produk: 'id usaha_id nama kategori satuan harga:n mode takaran:j nominal_min:n stok:n status_stok opsi:j sinonim foto deskripsi aktif:b terjual:n diubah:n',
  Pesanan: 'id layanan pelanggan_id wilayah_id status usaha_ids:j usaha_status:j kurir_id kurir_ids:j butuh_kurir:n ukuran armada jemput:j tujuan:j jarak:n modal:n markup:n biaya_layanan:n ongkir:n tambahan:n diskon:n total:n metode status_bayar dibayar:n komisi:n untung:n catatan cari:j timeline:j batas_konfirmasi:n sop:j bantu:j batal:j voucher_id dinilai:j struk_n:n dibuat:n diubah:n selesai_t:n',
  ItemPesanan: 'id pesanan_id usaha_id produk_id nama satuan mode takaran:n nominal:n qty:n harga:n modal:n opsi:j catatan aktual:n modal_aktual:n status',
  Mutasi: 'id pengguna_id jenis jumlah:n pesanan_id ket dibuat:n',
  Pembayaran: 'id pesanan_id pengguna_id jenis jumlah:n metode status ref url gateway kedaluwarsa:n dibuat:n lunas_t:n',
  Refund: 'id pesanan_id pengguna_id jumlah:n alasan metode tujuan:j status ref dibuat:n diubah:n',
  Payout: 'id pengguna_id jumlah:n biaya:n tujuan:j status ref dibuat:n diubah:n',
  Ulasan: 'id pesanan_id dari_id untuk_id untuk_jenis bintang:n label:j komentar foto balasan balasan_t:n privat:b sembunyi:b laporan:n dibuat:n diubah:n',
  Tiket: 'id pengguna_id pesanan_id kategori judul isi status pesan:j keputusan otomatis:b dibuat:n diubah:n',
  Pembatalan: 'id pesanan_id pengguna_id peran alasan hari sah foto diputus_oleh dibuat:n',
  Verifikasi: 'id pengguna_id hasil jarak:n hari foto dibuat:n',
  Program: 'id nama peran syarat:j mulai:n selesai:n hadiah_jenis hadiah_nilai:n hadiah_ket kuota:n klaim_n:n aktif:b dibuat:n',
  Klaim: 'id program_id pengguna_id status dibuat:n',
  Voucher: 'id pengguna_id kode nilai:n sumber terpakai:b kedaluwarsa:n dibuat:n',
  KategoriBantu: 'id nama contoh tarif_jam:n komisi:n ikon aktif:b urut:n',
  Pengaturan: 'id nilai:j diubah:n oleh',
  Notif: 'id pengguna_id judul isi tautan dibaca:b dibuat:n',
  Perangkat: 'id pengguna_id nama kunci_hash dibuat:n terakhir:n dicabut:b',
  Log: 'id oleh aksi objek detail dibuat:n',
  AntrianNotif: 'id kanal tujuan nama subjek pesan event ref status coba:n respon dibuat:n dikirim:n',
  Pengaturan_AI: 'ID_AI Penyedia Model Urutan_Prioritas:n Status_Aktif Pemakaian_Hari_Ini:n Batas_Harian_Catatan Jenis_API Endpoint Tanggal_Pemakaian Total_Berhasil:n Total_Gagal:n Rata_ms:n Terakhir_Error Diperbarui'
};
GP.kolom = function (t) { return GP.SKEMA[t].split(' ').map(function (c) { return c.split(':')[0]; }); };
GP.tipeKolom = function (t) { var o = {}; GP.SKEMA[t].split(' ').forEach(function (c) { var p = c.split(':'); o[p[0]] = p[1] || 's'; }); return o; };

/* ---------- Peran ---------- */
GP.PERAN = { pelanggan: 'Sobat Gaspol', mitra: 'Mitra Gaspol', kurir: 'Rider/Driver Gaspol', helper: 'Helper Gaspol', admin: 'Staf Admin', superadmin: 'Super Admin' };
GP.ADMIN = ['admin', 'superadmin'];
GP.SUPER = ['superadmin'];
GP.PENYEDIA = ['mitra', 'kurir', 'helper'];
GP.LAYANAN = {
  belanja: { nama: 'Gaspol Belanja', ikon: 'keranjang', ket: 'Belanja pasar eceran, takaran atau nominal' },
  makan: { nama: 'Gaspol Makan', ikon: 'makan', ket: 'Pesan makanan & minuman' },
  jalan: { nama: 'Gaspol Jalan', ikon: 'motor', ket: 'Antar penumpang motor atau mobil' },
  bantu: { nama: 'Gaspol Bantu', ikon: 'tangan', ket: 'Jasa bantu, tarif per menit/jam' }
};
GP.TIPE_USAHA = { Toko: 'belanja', Warung: 'belanja', Cafe: 'makan', Warkop: 'makan', 'Rumah Makan': 'makan' };

/* ---------- Pengaturan bawaan (admin bisa mengubah lewat menu Tarif & Pengaturan) ---------- */
GP.DEFAULT = {
  umum: { nama: 'Gaspol', tagline: 'Belanja, makan, jalan, dan dibantu, semua sampai dengan aman.', wa_admin: '', konfirmasi_menit: 10, sop_respon_menit: 10,
    batal_maks: 3, suspend_jam: 0, rating_tinjau: 4.0, rating_n: 20, bot_limit: 20, istirahat_menit: 20, min_payout: 25000, payout_jadwal: 'harian',
    otp_wajib: false, wajah_semua: false, bayar_mode: 'simulasi', papan_peringkat: true, refund_voucher_maks: 0, app_url: '', batas_tagihan: 150000,
    talangan_level: [{ selesai: 0, rating: 0, batas: 100000 }, { selesai: 20, rating: 4.5, batas: 300000 }, { selesai: 60, rating: 4.7, batas: 500000 }] },
  fitur: { cod: 'aktif', ewallet: 'aktif', wajah_wajib: 'aktif', ulasan: 'aktif', pencapaian: 'aktif', program: 'aktif', chatbot: 'aktif', sholat: 'aktif', notif_wa: 'nonaktif', notif_email: 'nonaktif' },
  tarif_belanja: { markup_persen: 5, markup_maks_persen: 10, komisi_persen: 10, komisi_maks: 20, biaya_layanan: 0, ongkir_dasar: 8000, km_dasar: 3, per_km: 3000,
    per_usaha: 5000, ongkir_min: 10000, mobil_naik_persen: 50, maks_usaha: 3, cod_maks: 100000, setoran_min_persen: 10 },
  tarif_makan: { markup_persen: 0, markup_maks_persen: 10, komisi_persen: 15, komisi_tipe: { Cafe: 15, Warkop: 10, 'Rumah Makan': 15 }, komisi_maks: 25, biaya_layanan: 2000,
    ongkir_dasar: 8000, km_dasar: 3, per_km: 3000, per_usaha: 5000, ongkir_min: 10000, mobil_naik_persen: 50, maks_usaha: 2, cod_maks: 100000, setoran_min_persen: 10 },
  tarif_jalan: { motor: { dasar: 8000, km_dasar: 2, per_km: 2500, min: 10000 }, mobil: { dasar: 15000, km_dasar: 2, per_km: 4500, min: 20000 },
    biaya_layanan: 1000, komisi_persen: 8, komisi_maks: 8, cod: true, cod_maks: 150000, batal_biaya: 5000 },
  tarif_bantu: { biaya_layanan: 2000, komisi_persen: 10, komisi_maks: 20, perjalanan_dasar: 5000, perjalanan_km_dasar: 2, perjalanan_per_km: 2000,
    durasi_min: 30, blok_menit: 15, malam_persen: 25, malam_mulai: 22, malam_selesai: 5, mendesak_persen: 20, helper_maks: 3, konfirmasi_menit: 15,
    batal_biaya: 5000, cod: true, cod_maks: 150000 },
  kapasitas: [
    { kode: 'kecil', nama: 'Kecil', berat: 5, dimensi: 'sampai 30x30x30 cm', armada: 'motor', tambah: 0 },
    { kode: 'sedang', nama: 'Sedang', berat: 20, dimensi: 'sampai 50x40x40 cm', armada: 'motor', tambah: 2000 },
    { kode: 'besar', nama: 'Besar', berat: 50, dimensi: 'sampai 70x50x50 cm', armada: 'motor', tambah: 5000 },
    { kode: 'sangat_besar', nama: 'Sangat besar', berat: 99999, dimensi: 'lebih besar', armada: 'mobil', tambah: 0 }
  ],
  penugasan: { radius_km: 5, jawab_detik: 60, eksklusif_menit: 3, rebutan_menit: 5, selisih_m: 200, lewat_maks: 3, lokasi_detik: 120,
    perluas_km: 2, perluas_maks_km: 10 },
  chatbot: { sapaan: 'Halo! Saya Gaspol Bot. Pilih topik atau ketik pertanyaanmu.', panduan: [
    { tanya: 'Bagaimana cara memesan?', kata: 'pesan cara order belanja makan', jawab: 'Pilih layanan di Beranda (Belanja, Makan, Jalan, atau Bantu), isi pesanan, lalu bayar lewat QRIS, virtual account, e-wallet, atau tunai (COD) bila tersedia. Status pesanan bisa dipantau di menu Pesanan.' },
    { tanya: 'Kenapa layanan masih "Segera hadir"?', kata: 'segera hadir belum buka minat', jawab: 'Layanan dibuka per wilayah setelah peminat dan mitra cukup. Tekan "Saya berminat" di halaman layanan agar wilayahmu cepat dibuka.' },
    { tanya: 'Bagaimana pengembalian dana?', kata: 'refund uang kembali batal selisih', jawab: 'Dana dikembalikan otomatis ke metode bayar asal. Status refund: Diproses, Dikirim, Selesai. Untuk urusan uang yang belum beres, buat tiket keluhan.' },
    { tanya: 'Apa itu Buku Pendapatan?', kata: 'pendapatan cair pencairan saldo mitra payout', jawab: 'Buku Pendapatan mencatat hak pendapatan mitra. Pencairan berjalan otomatis harian/mingguan ke rekening atau e-wallet terverifikasi (minimal Rp25.000). Gaspol tidak memakai dompet/top-up.' },
    { tanya: 'Kenapa harus verifikasi wajah?', kata: 'wajah verifikasi selfie aktif', jawab: 'Rider, driver, dan helper wajib verifikasi wajah setiap hari sebelum aktif, demi keamanan pelanggan. Verifikasi direset tiap pukul 05.00 WITA.' },
    { tanya: 'Bagaimana jika ada masalah pesanan?', kata: 'masalah keluhan komplain tiket', jawab: 'Buka menu Bantuan → Buat tiket keluhan, pilih pesanan terkait, dan jelaskan masalahnya. Tim Gaspol akan menindaklanjuti.' }
  ] },
  peluncuran: { ambang_minat: 100, ambang_mitra: 10 }
};

/* ---------- Utilitas umum ---------- */
GP.galat = function (code, message, fields) { var e = new Error(message); e.code = code; if (fields) e.fields = fields; return e; };
GP.n = function (v, d) { var x = Number(v); return v === '' || v === null || v === undefined || !isFinite(x) ? (d === undefined ? 0 : d) : x; };
GP.b = function (v) { return v === true || v === 1 || v === '1' || v === 'true' || v === 'TRUE' || v === 'YA' || v === 'ya'; };
GP.j = function (v, d) { if (v && typeof v === 'object') return v; if (v === '' || v === null || v === undefined) return d === undefined ? null : d; try { return JSON.parse(v); } catch (e) { return d === undefined ? null : d; } };
GP.s = function (v) { return v === null || v === undefined ? '' : String(v).trim(); };
GP.wajib = function (o, daftar) { var f = {}; daftar.forEach(function (k) { if (GP.s(o[k]) === '') f[k] = 'Wajib diisi.'; }); if (Object.keys(f).length) throw GP.galat('VALIDATION', 'Lengkapi data yang ditandai.', f); };
GP.bulat500 = function (x) { return Math.ceil(GP.n(x) / 500) * 500; };
GP.rp = function (x) { return 'Rp' + Math.round(GP.n(x)).toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.'); };
GP.hp08 = function (v) { var s = String(v || '').replace(/[^\d]/g, ''); if (s.indexOf('62') === 0) s = '0' + s.slice(2); if (s.indexOf('8') === 0) s = '0' + s; return s; };
GP.hp62 = function (v) { var s = GP.hp08(v); return s ? '62' + s.slice(1) : ''; };
GP.id = function (pre) { return pre + '-' + GP.env.now().toString(36).toUpperCase().slice(-5) + GP.env.acak(4).toUpperCase(); };
GP.salin = function (o) { return JSON.parse(JSON.stringify(o)); };
GP.gabung = function (a, b) { var o = GP.salin(a || {}); Object.keys(b || {}).forEach(function (k) { var v = b[k]; o[k] = (v && typeof v === 'object' && !Array.isArray(v) && o[k] && typeof o[k] === 'object' && !Array.isArray(o[k])) ? GP.gabung(o[k], v) : v; }); return o; };

/* Waktu: semua stempel waktu disimpan sebagai milidetik (epoch). Zona Asia/Makassar (UTC+8). */
GP.WITA = 8 * 3600e3;
GP.tgl = function (t) { var d = new Date(GP.n(t) + GP.WITA); return d.toISOString().slice(0, 10); };
GP.jam = function (t) { var d = new Date(GP.n(t) + GP.WITA); return d.toISOString().slice(11, 16); };
GP.jamAngka = function (t) { var d = new Date(GP.n(t) + GP.WITA); return d.getUTCHours() + d.getUTCMinutes() / 60; };
/* Hari operasional: berganti setiap pukul 05.00 WITA (reset verifikasi wajah, offline massal, hitungan pembatalan). */
GP.hariOps = function (t) { return GP.tgl(GP.n(t) - 5 * 3600e3); };
GP.resetBerikut = function (t) { var h = GP.hariOps(t); var d = Date.parse(h + 'T05:00:00Z') - GP.WITA; return d + 24 * 3600e3; };

/* Jarak jalan perkiraan (km): garis lurus × 1,3 faktor jalan. Tanpa API peta berbayar. */
GP.jarak = function (a, b, c, d) {
  if (!a || !c) return 0;
  var R = 6371, r = Math.PI / 180, x = (c - a) * r, y = (d - b) * r;
  var h = Math.sin(x / 2) * Math.sin(x / 2) + Math.cos(a * r) * Math.cos(c * r) * Math.sin(y / 2) * Math.sin(y / 2);
  return Math.round(2 * R * Math.atan2(Math.sqrt(h), Math.sqrt(1 - h)) * 1.3 * 10) / 10;
};

/* ---------- Akses data ---------- */
GP.db = function () { return GP.env.db; };
GP.semua = function (t, f) { var r = GP.env.db.all(t); return f ? r.filter(f) : r; };
GP.ambil = function (t, id) { return id ? GP.env.db.get(t, id) : null; };
GP.harus = function (t, id, nama) { var r = GP.ambil(t, id); if (!r) throw GP.galat('NOT_FOUND', (nama || 'Data') + ' tidak ditemukan.'); return r; };
GP.tambah = function (t, row) { GP.env.db.insert(t, [row]); return row; };
GP.ubah = function (t, id, patch) { patch.diubah = patch.diubah || GP.env.now(); if (GP.kolom(t).indexOf('diubah') < 0) delete patch.diubah; GP.env.db.update(t, id, patch); return GP.ambil(t, id); };

GP.set = function (kunci) {
  var row = GP.ambil('Pengaturan', kunci), d = GP.DEFAULT[kunci];
  var v = row ? GP.j(row.nilai, null) : null;
  if (Array.isArray(d)) return v && Array.isArray(v) && v.length ? v : GP.salin(d);
  return GP.gabung(d || {}, v || {});
};
GP.fitur = function (nama) { return GP.set('fitur')[nama] === 'aktif'; };

GP.log = function (ctx, aksi, objek, detail) {
  try { GP.tambah('Log', { id: GP.id('LOG'), oleh: ctx && ctx.me ? ctx.me.id + ' ' + ctx.me.nama : 'sistem', aksi: aksi, objek: objek || '', detail: typeof detail === 'object' ? JSON.stringify(detail) : String(detail || '').slice(0, 500), dibuat: GP.env.now() }); } catch (e) { }
};

/* Notifikasi di dalam aplikasi (+ antrean WA/email bila fitur & token aktif). */
GP.notif = function (uid, judul, isi, tautan, opsi) {
  if (!uid) return;
  opsi = opsi || {};
  GP.tambah('Notif', { id: GP.id('NTF'), pengguna_id: uid, judul: judul, isi: isi || '', tautan: tautan || '', dibaca: false, dibuat: GP.env.now() });
  if (opsi.wa && GP.fitur('notif_wa')) {
    var u = GP.ambil('Pengguna', uid);
    if (u && u.hp && /^08\d{7,12}$/.test(GP.hp08(u.hp))) GP.env.kirim('WA', GP.hp62(u.hp), u.nama, judul, '*' + judul + '*\n' + isi + (GP.set('umum').app_url ? '\n' + GP.set('umum').app_url + '#' + (tautan || '/') : ''), opsi.event || 'UMUM', opsi.ref || '');
  }
};
GP.notifAdmin = function (judul, isi, tautan) {
  GP.semua('Pengguna', function (u) { return GP.ADMIN.indexOf(u.peran) > -1 && u.status === 'Aktif'; }).forEach(function (u) { GP.notif(u.id, judul, isi, tautan); });
};

/* ---------- Sesi (token HMAC tanpa penyimpanan) ---------- */
GP.SESI_JAM = 24 * 14;
GP.buatToken = function (u) {
  var now = GP.env.now(), p = { u: u.id, r: u.peran, i: now, x: now + GP.SESI_JAM * 3600e3 };
  var body = GP.env.b64(JSON.stringify(p));
  return body + '.' + GP.env.hmac(body);
};
GP.samaAman = function (a, b) { a = String(a); b = String(b); if (a.length !== b.length) return false; var r = 0; for (var i = 0; i < a.length; i++) r |= a.charCodeAt(i) ^ b.charCodeAt(i); return r === 0; };
GP.verifikasiToken = function (t, sesi) {
  try {
    var parts = String(t || '').split('.');
    if (parts.length !== 2 || !GP.samaAman(GP.env.hmac(parts[0]), parts[1])) return null;
    var p = JSON.parse(GP.env.unb64(parts[0])), now = GP.env.now();
    if (!p.x || p.x < now) return null;
    var u = GP.ambil('Pengguna', p.u);
    if (!u || u.status === 'Blokir' || u.status === 'Dihapus') return null;
    if (GP.n(u.sesi_min) > p.i) return null;                         // sesi dicabut (ganti sandi / cabut perangkat)
    if (now - p.i > (p.x - p.i) / 2 && sesi) sesi.tokenBaru = GP.buatToken(u);   // perpanjang diam-diam
    return u;
  } catch (e) { return null; }
};

/* ---------- Pintu masuk aksi: RBAC + validasi + kunci tulis ---------- */
GP.handle = function (req) {
  var env = GP.env, a = GP.A[req.action];
  if (!a) return { ok: false, error: { code: 'VALIDATION', message: 'Aksi tidak dikenal: ' + req.action } };
  var ctx = { env: env, me: null, sesi: {} };
  try {
    if (req.token) ctx.me = GP.verifikasiToken(req.token, ctx.sesi);
    if (!a.publik && !ctx.me) throw GP.galat('AUTH_REQUIRED', 'Sesi berakhir. Silakan masuk lagi.');
    if (a.roles && (!ctx.me || a.roles.indexOf(ctx.me.peran) < 0)) throw GP.galat('FORBIDDEN', 'Anda tidak punya akses untuk fitur ini.');
    var p = req.payload || {};
    var data = a.tulis ? env.lock(function () { if (ctx.me) ctx.me = GP.ambil('Pengguna', ctx.me.id) || ctx.me; return a.fn(ctx, p); }) : a.fn(ctx, p);
    var res = { ok: true, data: data === undefined ? null : data };
    if (ctx.sesi.tokenBaru) res.tokenBaru = ctx.sesi.tokenBaru;
    return res;
  } catch (e) {
    if (!e.code) { try { console.error(req.action + ': ' + (e.stack || e.message)); } catch (x) { } }
    return { ok: false, error: { code: e.code || 'SERVER', message: e.code ? e.message : 'Terjadi kesalahan: ' + e.message, fields: e.fields || null } };
  }
};

/* Amplop permintaan: batch (≤10 aksi baca dalam 1 panggilan) + _sesudah (tulis lalu baca dalam 1 panggilan). */
GP.proses = function (req, jalankan) {
  jalankan = jalankan || GP.handle;
  var tolak = { ok: false, error: { code: 'VALIDATION', message: 'Hanya aksi baca yang boleh digabung.' } };
  if (req.action === 'batch') {
    var calls = (req.payload && req.payload.calls) || [];
    return { ok: true, data: calls.slice(0, 10).map(function (c) { var a = GP.A[c.action]; if (!a || a.tulis) return tolak; return jalankan({ action: c.action, token: req.token, payload: c.payload || {} }); }) };
  }
  var p = req.payload || {}, sesudah = p._sesudah;
  if (sesudah) delete p._sesudah;
  var res = jalankan(req);
  if (res.ok && sesudah) {
    var tok = res.tokenBaru || (res.data && res.data.token) || req.token;
    res.sesudah = sesudah.slice(0, 6).map(function (c) { var a = GP.A[c[0]]; if (!a || a.tulis) return tolak; return jalankan({ action: c[0], token: tok, payload: c[1] || {} }); });
  }
  return res;
};

/* ---------- Status peluncuran layanan per wilayah ---------- */
GP.peluncuran = function (layanan, wilayahId) {
  var id = layanan + '_' + wilayahId, r = GP.ambil('Peluncuran', id), d = GP.set('peluncuran');
  return r || { id: id, layanan: layanan, wilayah_id: wilayahId, status: 'segera', ambang_minat: d.ambang_minat, ambang_mitra: d.ambang_mitra, pesan: '', usul_otomatis: true, usulan: false, uji_akun: [] };
};
GP.bolehPesan = function (me, layanan, wilayahId) {
  var pl = GP.peluncuran(layanan, wilayahId);
  if (pl.status === 'aktif') return true;
  if (pl.status === 'uji') { var uji = GP.j(pl.uji_akun, []); return !uji.length || uji.indexOf(me.id) > -1 || uji.indexOf(GP.hp08(me.hp)) > -1; }
  return false;
};

/* Ringkas data pengguna untuk dikirim ke browser (tanpa hash, salt, templat wajah). */
GP.publikUser = function (u, lengkap) {
  if (!u) return null;
  var o = { id: u.id, nama: u.nama, peran: u.peran, armada: u.armada || '', foto: u.foto || '', rating: GP.n(u.rating), ulasan_n: GP.n(u.ulasan_n), plat: u.plat || '' };
  if (lengkap) {
    ['hp', 'email', 'status', 'wilayah_id', 'alamat', 'lat', 'lng', 'agama', 'tema', 'aksen', 'kapasitas', 'talangan', 'poin', 'catatan_admin', 'suspend_alasan'].forEach(function (k) { o[k] = u[k]; });
    o.kontak_darurat = GP.j(u.kontak_darurat, null); o.rekening = GP.j(u.rekening, null); o.dokumen = GP.j(u.dokumen, {});
    o.kategori_bantu = GP.j(u.kategori_bantu, []); o.kategori_minta = GP.j(u.kategori_minta, []); o.bantu_aktif = GP.b(u.bantu_aktif);
    o.punya_wajah = !!GP.j(u.wajah_templat, null); o.wajah_setuju = GP.b(u.wajah_setuju); o.wajah_kunci = GP.b(u.wajah_kunci);
    var now = GP.env.now(), hari = GP.hariOps(now);
    o.verif_hari_ini = u.verif_hari === hari; o.online = GP.b(u.online) && u.online_hari === hari && o.verif_hari_ini;
    o.istirahat_sampai = GP.n(u.istirahat_sampai) > now ? GP.n(u.istirahat_sampai) : 0;
    o.suspend_sampai = GP.n(u.suspend_sampai) > now ? GP.n(u.suspend_sampai) : 0;
    o.setor_blokir = GP.b(u.setor_blokir); o.tugas_id = u.tugas_id || '';
    o.sebutan = u.peran === 'kurir' ? (u.armada === 'motor' ? 'Rider Gaspol' : 'Driver Gaspol') : GP.PERAN[u.peran];
  }
  return o;
};

/* ===== 10-akun.js ===== */
/* =====================================================================
 * Logika_Akun — info aplikasi, daftar/masuk, OTP, sidik jari (perangkat),
 * profil, verifikasi wajah harian, status aktif, notifikasi, peminat.
 * ===================================================================== */
var GP = GP || {};
GP.A = GP.A || {};

/* ---------- Info publik: wilayah, status layanan, fitur, contoh tarif (cache L2) ---------- */
GP.hitungSuplai = function (layanan, wilayahId) {
  var u = GP.semua('Pengguna', function (x) { return x.wilayah_id === wilayahId && x.status === 'Aktif'; });
  var kurir = u.filter(function (x) { return x.peran === 'kurir'; }).length;
  if (layanan === 'jalan') return kurir;
  if (layanan === 'bantu') return u.filter(function (x) { return x.peran === 'helper' || (x.peran === 'kurir' && GP.b(x.bantu_aktif)); }).length;
  var usaha = GP.semua('Usaha', function (s) { return s.wilayah_id === wilayahId && s.status === 'Aktif' && GP.TIPE_USAHA[s.tipe] === layanan; }).length;
  return usaha + kurir;
};
GP.A['app.info'] = { publik: true, fn: function (ctx) {
  var umum = GP.set('umum'), wil = GP.semua('Wilayah', function (w) { return GP.b(w.aktif); });
  var minat = {}; GP.semua('Peminat').forEach(function (p) { var k = p.layanan + '_' + p.wilayah_id; minat[k] = (minat[k] || 0) + 1; });
  var layanan = {};
  wil.forEach(function (w) {
    layanan[w.id] = {};
    Object.keys(GP.LAYANAN).forEach(function (l) {
      var pl = GP.peluncuran(l, w.id);
      layanan[w.id][l] = { status: pl.status, minat: minat[l + '_' + w.id] || 0, mitra: GP.hitungSuplai(l, w.id), ambang_minat: GP.n(pl.ambang_minat), ambang_mitra: GP.n(pl.ambang_mitra), pesan: pl.pesan || '', uji: pl.status === 'uji' };
    });
  });
  var tb = GP.set('tarif_belanja'), tj = GP.set('tarif_jalan'), tbt = GP.set('tarif_bantu'), tm = GP.set('tarif_makan');
  return {
    nama: umum.nama, tagline: umum.tagline, app_url: umum.app_url || '', versi: GP.VERSI, demo: !!GP.env.demo, bayar_mode: umum.bayar_mode, wa_admin: umum.wa_admin,
    wilayah: wil.map(function (w) { return { id: w.id, nama: w.nama, kota: w.kota, lat: GP.n(w.lat), lng: GP.n(w.lng) }; }),
    layanan: layanan, fitur: GP.set('fitur'), kapasitas: GP.set('kapasitas'),
    kategori_bantu: GP.semua('KategoriBantu', function (k) { return GP.b(k.aktif); }).sort(function (a, b) { return GP.n(a.urut) - GP.n(b.urut); })
      .map(function (k) { return { id: k.id, nama: k.nama, contoh: k.contoh, tarif_jam: GP.n(k.tarif_jam), ikon: k.ikon }; }),
    tarif: { belanja: { markup_persen: tb.markup_persen, ongkir_dasar: tb.ongkir_dasar, km_dasar: tb.km_dasar, per_km: tb.per_km, per_usaha: tb.per_usaha, maks_usaha: tb.maks_usaha, cod_maks: tb.cod_maks },
      makan: { maks_usaha: tm.maks_usaha, biaya_layanan: tm.biaya_layanan, ongkir_dasar: tm.ongkir_dasar, cod_maks: tm.cod_maks },
      jalan: { motor: tj.motor, mobil: tj.mobil, biaya_layanan: tj.biaya_layanan },
      bantu: { durasi_min: tbt.durasi_min, blok_menit: tbt.blok_menit, biaya_layanan: tbt.biaya_layanan, helper_maks: tbt.helper_maks, malam_persen: tbt.malam_persen, mendesak_persen: tbt.mendesak_persen } },
    panduan: GP.set('chatbot'), tipe_usaha: Object.keys(GP.TIPE_USAHA),
    pasar: GP.semua('Pasar', function (p) { return GP.b(p.aktif); }).map(function (p) { return { id: p.id, nama: p.nama, wilayah_id: p.wilayah_id, alamat: p.alamat, lat: GP.n(p.lat), lng: GP.n(p.lng) }; })
  };
} };

/* ---------- Kata sandi & penguncian percobaan gagal ---------- */
GP.cekKunci = function (kunci) {
  var n = GP.n(GP.env.cacheGet('gagal_' + kunci));
  if (n >= 5) throw GP.galat('LOCKED', 'Terlalu banyak percobaan gagal. Coba lagi 15 menit lagi.');
};
GP.catatGagal = function (kunci) { GP.env.cachePut('gagal_' + kunci, String(GP.n(GP.env.cacheGet('gagal_' + kunci)) + 1), 900); };
GP.cariAkun = function (ident) {
  var s = GP.s(ident).toLowerCase(), hp = GP.hp08(s);
  return GP.semua('Pengguna', function (u) { return (hp && hp.length >= 9 && GP.hp08(u.hp) === hp) || (s && String(u.email || '').toLowerCase() === s) || (s && String(u.hp || '').toLowerCase() === s); })[0] || null;
};
GP.cekSandi = function (u, sandi) { return u && u.sandi_hash && GP.samaAman(GP.env.hashSandi(String(sandi || ''), u.sandi_salt), u.sandi_hash); };
GP.setSandi = function (sandi) {
  if (String(sandi || '').length < 6) throw GP.galat('VALIDATION', 'Kata sandi minimal 6 karakter.', { sandi: 'Minimal 6 karakter.' });
  var salt = GP.env.acak(24); return { sandi_salt: salt, sandi_hash: GP.env.hashSandi(String(sandi), salt) };
};
GP.hasilMasuk = function (u) { return { token: GP.buatToken(u), me: GP.publikUser(u, true) }; };

/* OTP 6 angka lewat WhatsApp (Fonnte) atau email. Di mode demo kode ikut dikembalikan. */
GP.A['auth.otp'] = { publik: true, fn: function (ctx, p) {
  var hp = GP.hp08(p.hp);
  if (!/^08\d{7,12}$/.test(hp)) throw GP.galat('VALIDATION', 'Nomor HP tidak valid.', { hp: 'Format 08xxxxxxxxxx.' });
  if (GP.env.cacheGet('otp_jeda_' + hp)) throw GP.galat('VALIDATION', 'Tunggu 60 detik sebelum meminta kode lagi.');
  var kode = String(100000 + Math.floor(Math.random() * 900000));
  GP.env.cachePut('otp_' + hp, kode, 600); GP.env.cachePut('otp_jeda_' + hp, '1', 60);
  var u = GP.cariAkun(hp), terkirim = false;
  if (GP.fitur('notif_wa')) { GP.env.kirim('WA', GP.hp62(hp), u ? u.nama : '', 'Kode OTP', 'Kode masuk Gaspol: *' + kode + '*. Berlaku 10 menit. Jangan berikan kode ini kepada siapa pun.', 'OTP', hp, true); terkirim = true; }
  else if (u && u.email && GP.fitur('notif_email')) { GP.env.kirim('EMAIL', u.email, u.nama, 'Kode OTP Gaspol', 'Kode masuk Gaspol: ' + kode + '. Berlaku 10 menit.', 'OTP', hp, true); terkirim = true; }
  if (!terkirim && !GP.env.demo) throw GP.galat('VALIDATION', 'Pengiriman OTP belum diaktifkan admin. Masuk memakai kata sandi.');
  return { terkirim: terkirim, kode_demo: GP.env.demo ? kode : undefined };
} };
GP.cekOtp = function (hp, kode) {
  var k = GP.env.cacheGet('otp_' + GP.hp08(hp));
  if (!k || !GP.samaAman(k, String(kode || ''))) return false;
  GP.env.cachePut('otp_' + GP.hp08(hp), '', 1); return true;
};

GP.A['auth.daftar'] = { publik: true, tulis: true, fn: function (ctx, p) {
  var peran = GP.PENYEDIA.concat(['pelanggan']).indexOf(p.peran) > -1 ? p.peran : 'pelanggan';
  GP.wajib(p, ['nama', 'hp', 'sandi', 'wilayah_id']);
  if (!GP.b(p.setuju)) throw GP.galat('VALIDATION', 'Setujui Syarat & Ketentuan dan Kebijakan Privasi dulu.');
  var hp = GP.hp08(p.hp);
  if (!/^08\d{7,12}$/.test(hp)) throw GP.galat('VALIDATION', 'Nomor HP tidak valid.', { hp: 'Format 08xxxxxxxxxx.' });
  if (GP.cariAkun(hp)) throw GP.galat('VALIDATION', 'Nomor HP sudah terdaftar. Silakan masuk.', { hp: 'Sudah terdaftar.' });
  if (p.email && GP.cariAkun(p.email)) throw GP.galat('VALIDATION', 'Email sudah terdaftar.', { email: 'Sudah terdaftar.' });
  if (GP.set('umum').otp_wajib && !GP.cekOtp(hp, p.otp)) throw GP.galat('VALIDATION', 'Kode OTP salah atau kedaluwarsa.', { otp: 'Kode salah.' });
  if (peran === 'kurir') GP.wajib(p, ['armada', 'plat']);
  if (peran === 'mitra') { GP.wajib(p.usaha || {}, ['nama', 'tipe']); if (!GP.TIPE_USAHA[p.usaha.tipe]) throw GP.galat('VALIDATION', 'Tipe usaha tidak dikenal.'); }
  var now = GP.env.now(), sandi = GP.setSandi(p.sandi);
  var u = { id: GP.id('USR'), nama: GP.s(p.nama).slice(0, 80), hp: hp, email: GP.s(p.email).toLowerCase(), peran: peran, armada: peran === 'kurir' ? (p.armada === 'motor' ? 'motor' : p.armada === 'pickup' ? 'pickup' : 'mobil') : '',
    plat: GP.s(p.plat).toUpperCase(), status: peran === 'pelanggan' ? 'Aktif' : 'Pending', wilayah_id: p.wilayah_id, sandi_hash: sandi.sandi_hash, sandi_salt: sandi.sandi_salt, sesi_min: 0,
    alamat: GP.s(p.alamat), lat: GP.n(p.lat, ''), lng: GP.n(p.lng, ''), tema: 'terang', dokumen: {}, kategori_bantu: [], kategori_minta: GP.j(p.kategori_minta, []),
    kapasitas: peran === 'kurir' ? (p.armada === 'motor' ? (GP.b(p.motor_besar) ? 'besar' : 'sedang') : 'sangat_besar') : '', talangan: 100000, rating: 0, ulasan_n: 0, poin: 0, dibuat: now, diubah: now };
  GP.tambah('Pengguna', u);
  if (peran === 'mitra') {
    var s = p.usaha;
    GP.tambah('Usaha', { id: GP.id('USH'), pemilik_id: u.id, nama: GP.s(s.nama).slice(0, 80), tipe: s.tipe, pasar_id: s.pasar_id || '', wilayah_id: p.wilayah_id, alamat: GP.s(s.alamat), lat: GP.n(s.lat, ''), lng: GP.n(s.lng, ''),
      jam_buka: s.jam_buka || '07:00', jam_tutup: s.jam_tutup || '17:00', tutup_manual: false, status: 'Pending', rating: 0, ulasan_n: 0, terjual: 0, dibuat: now });
  }
  if (peran !== 'pelanggan') GP.notifAdmin('Pendaftar baru menunggu verifikasi', u.nama + ' mendaftar sebagai ' + GP.PERAN[peran] + '.', '/admin/verifikasi');
  GP.log({ me: u }, 'DAFTAR', u.id, peran);
  return GP.hasilMasuk(u);
} };

GP.A['auth.masuk'] = { publik: true, fn: function (ctx, p) {
  var ident = GP.s(p.id).toLowerCase(); if (!ident) throw GP.galat('VALIDATION', 'Isi nomor HP atau email.', { id: 'Wajib diisi.' });
  GP.cekKunci(ident);
  var u = GP.cariAkun(ident), ok = false;
  if (u && p.otp) ok = GP.cekOtp(u.hp, p.otp);
  else if (u) ok = GP.cekSandi(u, p.sandi);
  if (!ok) { GP.catatGagal(ident); throw GP.galat('VALIDATION', p.otp ? 'Kode OTP salah atau kedaluwarsa.' : 'Nomor HP/email atau kata sandi salah.'); }
  if (u.status === 'Blokir') throw GP.galat('FORBIDDEN', 'Akun diblokir. Hubungi admin lewat WhatsApp.');
  return GP.hasilMasuk(u);
} };

/* ---------- Login sidik jari: kunci perangkat dibuka oleh WebAuthn di HP; server menyimpan hash kuncinya saja ---------- */
GP.A['auth.perangkatDaftar'] = { tulis: true, fn: function (ctx, p) {
  if (!GP.cekSandi(ctx.me, p.sandi)) throw GP.galat('VALIDATION', 'Kata sandi salah.', { sandi: 'Salah.' });
  var kunci = GP.env.acak(40), id = GP.id('DEV');
  GP.tambah('Perangkat', { id: id, pengguna_id: ctx.me.id, nama: GP.s(p.nama).slice(0, 60) || 'Perangkat', kunci_hash: GP.env.hashSandi(kunci, id), dibuat: GP.env.now(), terakhir: GP.env.now(), dicabut: false });
  GP.log(ctx, 'PERANGKAT_DAFTAR', id, p.nama);
  return { perangkat_id: id, kunci: kunci };
} };
GP.A['auth.masukPerangkat'] = { publik: true, fn: function (ctx, p) {
  var d = GP.ambil('Perangkat', p.perangkat_id);
  if (!d || GP.b(d.dicabut) || !GP.samaAman(GP.env.hashSandi(String(p.kunci || ''), d.id), d.kunci_hash)) throw GP.galat('VALIDATION', 'Perangkat tidak dikenali atau sudah dicabut. Masuk dengan sandi.');
  var u = GP.ambil('Pengguna', d.pengguna_id);
  if (!u || u.status === 'Blokir') throw GP.galat('FORBIDDEN', 'Akun tidak aktif.');
  return GP.hasilMasuk(u);
} };
GP.A['akun.perangkat'] = { fn: function (ctx) {
  return GP.semua('Perangkat', function (d) { return d.pengguna_id === ctx.me.id && !GP.b(d.dicabut); }).map(function (d) { return { id: d.id, nama: d.nama, dibuat: d.dibuat }; });
} };
GP.A['akun.perangkatCabut'] = { tulis: true, fn: function (ctx, p) {
  var d = GP.harus('Perangkat', p.id, 'Perangkat'); if (d.pengguna_id !== ctx.me.id) throw GP.galat('FORBIDDEN', 'Bukan perangkat Anda.');
  GP.ubah('Perangkat', d.id, { dicabut: true }); GP.log(ctx, 'PERANGKAT_CABUT', d.id, d.nama); return true;
} };

/* ---------- Boot: satu panggilan untuk seluruh kerangka aplikasi ---------- */
GP.A['auth.boot'] = { fn: function (ctx) {
  var me = ctx.me, now = GP.env.now(), o = { me: GP.publikUser(me, true), server_t: now, hari_ops: GP.hariOps(now), reset_berikut: GP.resetBerikut(now) };
  o.notif_belum = GP.semua('Notif', function (n) { return n.pengguna_id === me.id && !GP.b(n.dibaca); }).length;
  if (me.peran === 'pelanggan') o.pesanan_aktif = GP.semua('Pesanan', function (x) { return x.pelanggan_id === me.id && ['selesai', 'batal'].indexOf(x.status) < 0; }).length;
  if (me.peran === 'mitra') { var us = GP.semua('Usaha', function (s) { return s.pemilik_id === me.id; })[0]; o.usaha = us ? GP.publikUsaha(us, true) : null; }
  if (GP.ADMIN.indexOf(me.peran) > -1) o.antre = { verifikasi: GP.semua('Pengguna', function (u) { return u.status === 'Pending'; }).length, tiket: GP.semua('Tiket', function (t) { return t.status !== 'Selesai'; }).length };
  return o;
} };

/* ---------- Profil ---------- */
GP.A['akun.simpan'] = { tulis: true, fn: function (ctx, p) {
  var me = ctx.me, patch = {};
  ['nama', 'alamat', 'agama', 'tema', 'aksen', 'foto', 'wilayah_id'].forEach(function (k) { if (p[k] !== undefined) patch[k] = GP.s(p[k]).slice(0, 300); });
  if (p.email !== undefined) { var em = GP.s(p.email).toLowerCase(); var lain = em && GP.cariAkun(em); if (lain && lain.id !== me.id) throw GP.galat('VALIDATION', 'Email sudah dipakai akun lain.'); patch.email = em; }
  if (p.lat !== undefined) { patch.lat = GP.n(p.lat, ''); patch.lng = GP.n(p.lng, ''); }
  if (p.kontak_darurat !== undefined) patch.kontak_darurat = { nama: GP.s(p.kontak_darurat.nama), hp: GP.hp08(p.kontak_darurat.hp) };
  if (me.peran === 'kurir') {
    if (p.talangan !== undefined) patch.talangan = Math.max(0, Math.min(GP.batasTalangan(me), GP.n(p.talangan)));
    if (p.kapasitas !== undefined && me.armada === 'motor') patch.kapasitas = p.kapasitas === 'besar' ? 'besar' : 'sedang';
    if (p.bantu_aktif !== undefined) patch.bantu_aktif = GP.b(p.bantu_aktif);
  }
  if ((me.peran === 'kurir' || me.peran === 'helper') && p.kategori_minta !== undefined) patch.kategori_minta = (p.kategori_minta || []).slice(0, 10);
  if (patch.foto && patch.foto.indexOf('data:') === 0) patch.foto = GP.env.berkas(patch.foto, { nama: 'foto-' + me.id, publik: true }).url;
  GP.ubah('Pengguna', me.id, patch);
  return GP.publikUser(GP.ambil('Pengguna', me.id), true);
} };
/* Data sensitif (HP, plat, rekening, armada) wajib sandi & tercatat di log. */
GP.A['akun.sensitif'] = { tulis: true, fn: function (ctx, p) {
  var me = ctx.me; if (!GP.cekSandi(me, p.sandi)) throw GP.galat('VALIDATION', 'Kata sandi salah.', { sandi: 'Salah.' });
  var patch = {}, catat = [];
  if (p.hp) { var hp = GP.hp08(p.hp); var lain = GP.cariAkun(hp); if (lain && lain.id !== me.id) throw GP.galat('VALIDATION', 'Nomor HP sudah dipakai.'); patch.hp = hp; catat.push('hp'); }
  if (p.rekening) { patch.rekening = { jenis: GP.s(p.rekening.jenis), bank: GP.s(p.rekening.bank), no: GP.s(p.rekening.no).replace(/[^\d]/g, ''), nama: GP.s(p.rekening.nama), verif: false }; catat.push('rekening'); }
  if (me.peran === 'kurir' && p.plat) { patch.plat = GP.s(p.plat).toUpperCase(); patch.status = 'Pending'; catat.push('plat'); }
  if (me.peran === 'kurir' && p.armada) { patch.armada = p.armada; patch.status = 'Pending'; patch.kapasitas = p.armada === 'motor' ? 'sedang' : 'sangat_besar'; catat.push('armada'); }
  GP.ubah('Pengguna', me.id, patch);
  GP.log(ctx, 'DATA_SENSITIF', me.id, catat.join(','));
  if (patch.rekening || patch.status === 'Pending') GP.notifAdmin('Perubahan data perlu verifikasi', me.nama + ' mengubah ' + catat.join(', ') + '.', '/admin/verifikasi');
  return GP.publikUser(GP.ambil('Pengguna', me.id), true);
} };
GP.A['akun.sandi'] = { tulis: true, fn: function (ctx, p) {
  if (!GP.cekSandi(ctx.me, p.lama)) throw GP.galat('VALIDATION', 'Kata sandi lama salah.', { lama: 'Salah.' });
  var s = GP.setSandi(p.baru); s.sesi_min = GP.env.now() - 1000;      // sesi di perangkat lain berakhir
  GP.ubah('Pengguna', ctx.me.id, s); GP.log(ctx, 'GANTI_SANDI', ctx.me.id, '');
  return GP.hasilMasuk(GP.ambil('Pengguna', ctx.me.id));
} };
GP.A['akun.dokumen'] = { tulis: true, fn: function (ctx, p) {
  var jenis = ['ktp', 'sim', 'stnk', 'skck', 'usaha', 'lapak', 'kendaraan'].indexOf(p.jenis) > -1 ? p.jenis : null;
  if (!jenis || !/^data:image\//.test(String(p.data || ''))) throw GP.galat('VALIDATION', 'Pilih foto dokumen.');
  var publik = jenis === 'usaha' || jenis === 'lapak';
  var b = GP.env.berkas(p.data, { nama: jenis + '-' + ctx.me.id, publik: publik });
  var dok = GP.j(ctx.me.dokumen, {}); dok[jenis] = { id: b.id, url: publik ? b.url : '', t: GP.env.now() };
  GP.ubah('Pengguna', ctx.me.id, { dokumen: dok });
  if (publik && ctx.me.peran === 'mitra') { var us = GP.semua('Usaha', function (s) { return s.pemilik_id === ctx.me.id; })[0]; if (us && jenis === 'usaha') GP.ubah('Usaha', us.id, { foto: b.url }); }
  return { jenis: jenis, ada: true };
} };

/* ---------- Verifikasi wajah: templat (vektor 128 angka) dibandingkan di server ---------- */
GP.jarakWajah = function (a, b) { if (!a || !b || a.length !== b.length) return 9; var s = 0; for (var i = 0; i < a.length; i++) { var d = a[i] - b[i]; s += d * d; } return Math.sqrt(s); };
GP.AMBANG_WAJAH = 0.5;
GP.cekDeskriptor = function (d) { if (!Array.isArray(d) || d.length !== 128 || d.some(function (x) { return typeof x !== 'number' || !isFinite(x); })) throw GP.galat('VALIDATION', 'Data wajah tidak terbaca. Ulangi dengan cahaya cukup.'); return d.map(function (x) { return Math.round(x * 1e5) / 1e5; }); };
GP.A['akun.wajahDaftar'] = { tulis: true, fn: function (ctx, p) {
  if (!GP.b(p.setuju)) throw GP.galat('VALIDATION', 'Setujui pemrosesan data biometrik dulu.');
  if (!GP.b(p.hidup)) throw GP.galat('VALIDATION', 'Cek kehidupan (kedip/tengok) belum berhasil.');
  var d = GP.cekDeskriptor(p.deskriptor), patch = { wajah_templat: d, wajah_setuju: true, wajah_gagal: 0, wajah_kunci: false };
  if (p.foto) patch.wajah_foto = GP.env.berkas(p.foto, { nama: 'selfie-' + ctx.me.id, publik: false }).id;
  if (GP.PENYEDIA.indexOf(ctx.me.peran) > -1) patch.verif_hari = GP.hariOps(GP.env.now());
  GP.ubah('Pengguna', ctx.me.id, patch);
  GP.tambah('Verifikasi', { id: GP.id('VRF'), pengguna_id: ctx.me.id, hasil: 'daftar', jarak: 0, hari: GP.hariOps(GP.env.now()), foto: patch.wajah_foto || '', dibuat: GP.env.now() });
  return GP.publikUser(GP.ambil('Pengguna', ctx.me.id), true);
} };
GP.A['akun.wajahCek'] = { tulis: true, fn: function (ctx, p) {
  var me = ctx.me, now = GP.env.now(), hari = GP.hariOps(now);
  if (GP.b(me.wajah_kunci)) throw GP.galat('LOCKED', 'Verifikasi terkunci setelah 3 kali gagal. Tunggu verifikasi manual admin (tiket sudah dibuat).');
  var t = GP.j(me.wajah_templat, null); if (!t) throw GP.galat('VALIDATION', 'Data wajah belum didaftarkan. Daftarkan wajah dulu di menu Akun.');
  if (!GP.b(p.hidup)) throw GP.galat('VALIDATION', 'Cek kehidupan (kedip/tengok) belum berhasil. Ulangi.');
  var jarak = GP.jarakWajah(t, GP.cekDeskriptor(p.deskriptor)), cocok = jarak < GP.AMBANG_WAJAH;
  var foto = p.foto ? GP.env.berkas(p.foto, { nama: 'verif-' + me.id + '-' + hari, publik: false }).id : '';
  GP.tambah('Verifikasi', { id: GP.id('VRF'), pengguna_id: me.id, hasil: cocok ? 'cocok' : 'tidak', jarak: Math.round(jarak * 1000) / 1000, hari: hari, foto: foto, dibuat: now });
  if (cocok) { GP.ubah('Pengguna', me.id, { verif_hari: hari, wajah_gagal: 0 }); return { cocok: true, jarak: jarak, me: GP.publikUser(GP.ambil('Pengguna', me.id), true) }; }
  var gagal = GP.n(me.wajah_gagal) + 1, patch = { wajah_gagal: gagal };
  if (gagal >= 3) {
    patch.wajah_kunci = true;
    GP.tambah('Tiket', { id: GP.id('TKT'), pengguna_id: me.id, pesanan_id: '', kategori: 'Verifikasi wajah', judul: 'Verifikasi wajah gagal 3 kali', isi: 'Mohon verifikasi manual.', status: 'Baru', pesan: [], otomatis: true, dibuat: now, diubah: now });
    GP.notifAdmin('Verifikasi wajah manual', me.nama + ' gagal verifikasi wajah 3 kali.', '/admin/verifikasi');
  }
  GP.ubah('Pengguna', me.id, patch);
  return { cocok: false, jarak: jarak, sisa: Math.max(0, 3 - gagal), terkunci: gagal >= 3 };
} };
GP.A['akun.wajahHapus'] = { tulis: true, fn: function (ctx, p) {
  if (!GP.cekSandi(ctx.me, p.sandi)) throw GP.galat('VALIDATION', 'Kata sandi salah.');
  GP.ubah('Pengguna', ctx.me.id, { wajah_templat: '', wajah_foto: '', wajah_setuju: false, verif_hari: '', online: false });
  GP.log(ctx, 'HAPUS_WAJAH', ctx.me.id, ''); return true;
} };

/* ---------- Status aktif penyedia (Rider/Driver/Helper) ---------- */
GP.syaratAktif = function (u, now) {
  var hari = GP.hariOps(now), alasan = [];
  if (u.status !== 'Aktif') alasan.push('Akun belum terverifikasi admin (status ' + u.status + ').');
  if (GP.fitur('wajah_wajib') && u.verif_hari !== hari) alasan.push('Verifikasi wajah hari ini belum dilakukan.');
  if (GP.n(u.suspend_sampai) > now) alasan.push('Akun disuspend sampai ' + GP.tgl(u.suspend_sampai) + ' ' + GP.jam(u.suspend_sampai) + ' WITA.');
  if (GP.b(u.setor_blokir)) alasan.push('Ada tagihan setoran yang belum dibayar.');
  return alasan;
};
GP.A['akun.online'] = { roles: ['kurir', 'helper'], tulis: true, fn: function (ctx, p) {
  var me = ctx.me, now = GP.env.now();
  if (GP.b(p.aktif)) {
    var alasan = GP.syaratAktif(me, now);
    if (alasan.length) throw GP.galat('VALIDATION', alasan[0], { alasan: alasan });
    GP.ubah('Pengguna', me.id, { online: true, online_hari: GP.hariOps(now), idle_sejak: GP.n(me.idle_sejak) || now, lewat_n: 0 });
    if (p.lat) GP.lokasi.simpan(me.id, p.lat, p.lng);
  } else GP.ubah('Pengguna', me.id, { online: false });
  return GP.publikUser(GP.ambil('Pengguna', me.id), true);
} };
GP.A['akun.istirahat'] = { roles: ['kurir', 'helper', 'mitra'], tulis: true, fn: function (ctx, p) {
  var menit = GP.b(p.selesai) ? 0 : GP.set('umum').istirahat_menit;
  GP.ubah('Pengguna', ctx.me.id, { istirahat_sampai: menit ? GP.env.now() + menit * 60e3 : 0 });
  return GP.publikUser(GP.ambil('Pengguna', ctx.me.id), true);
} };

/* Lokasi real-time disimpan di cache (bukan Sheets) agar cepat & hemat kuota. */
GP.lokasi = {
  simpan: function (uid, lat, lng) { if (!lat || !lng) return; GP.env.cachePut('lok_' + uid, JSON.stringify({ lat: GP.n(lat), lng: GP.n(lng), t: GP.env.now() }), 900); },
  ambil: function (uid) { var v = GP.env.cacheGet('lok_' + uid); if (v) { try { return JSON.parse(v); } catch (e) { } } var u = GP.ambil('Pengguna', uid); return u && u.lok_lat ? { lat: GP.n(u.lok_lat), lng: GP.n(u.lok_lng), t: GP.n(u.lok_t) } : null; }
};
GP.A['akun.lokasi'] = { roles: ['kurir', 'helper'], fn: function (ctx, p) { GP.lokasi.simpan(ctx.me.id, p.lat, p.lng); return true; } };

/* ---------- Notifikasi dalam aplikasi ---------- */
GP.A['notif.list'] = { fn: function (ctx) {
  return GP.semua('Notif', function (n) { return n.pengguna_id === ctx.me.id; }).sort(function (a, b) { return b.dibuat - a.dibuat; }).slice(0, 60)
    .map(function (n) { return { id: n.id, judul: n.judul, isi: n.isi, tautan: n.tautan, dibaca: GP.b(n.dibaca), dibuat: GP.n(n.dibuat) }; });
} };
GP.A['notif.baca'] = { tulis: true, fn: function (ctx, p) {
  GP.semua('Notif', function (n) { return n.pengguna_id === ctx.me.id && !GP.b(n.dibaca) && (!p.id || n.id === p.id); }).forEach(function (n) { GP.env.db.update('Notif', n.id, { dibaca: true }); });
  return true;
} };

/* ---------- Peminat (Segera Hadir): satu akun satu suara per layanan & wilayah ---------- */
GP.cekAmbang = function (layanan, wilayahId) {
  var pl = GP.peluncuran(layanan, wilayahId);
  if (pl.status !== 'segera' || GP.b(pl.usulan) || !GP.b(pl.usul_otomatis)) return;
  var minat = GP.semua('Peminat', function (x) { return x.layanan === layanan && x.wilayah_id === wilayahId; }).length;
  if (minat >= GP.n(pl.ambang_minat) && GP.hitungSuplai(layanan, wilayahId) >= GP.n(pl.ambang_mitra)) {
    pl.usulan = true; pl.diubah = GP.env.now();
    if (GP.ambil('Peluncuran', pl.id)) GP.ubah('Peluncuran', pl.id, { usulan: true }); else GP.tambah('Peluncuran', pl);
    var w = GP.ambil('Wilayah', wilayahId);
    GP.notifAdmin('Usulan buka layanan', GP.LAYANAN[layanan].nama + ' di ' + (w ? w.nama : wilayahId) + ' sudah memenuhi ambang. Setujui di Pusat Peluncuran.', '/admin/peluncuran');
  }
};
GP.A['minat.pilih'] = { tulis: true, fn: function (ctx, p) {
  if (!GP.LAYANAN[p.layanan]) throw GP.galat('VALIDATION', 'Layanan tidak dikenal.');
  var wid = p.wilayah_id || ctx.me.wilayah_id; GP.harus('Wilayah', wid, 'Wilayah');
  var ada = GP.semua('Peminat', function (x) { return x.pengguna_id === ctx.me.id && x.layanan === p.layanan && x.wilayah_id === wid; })[0];
  if (ada) GP.ubah('Peminat', ada.id, { kabari: GP.b(p.kabari) });
  else GP.tambah('Peminat', { id: GP.id('MNT'), pengguna_id: ctx.me.id, layanan: p.layanan, wilayah_id: wid, kabari: GP.b(p.kabari), dibuat: GP.env.now() });
  GP.cekAmbang(p.layanan, wid);
  return { minat: GP.semua('Peminat', function (x) { return x.layanan === p.layanan && x.wilayah_id === wid; }).length, sudah: true };
} };
GP.A['minat.saya'] = { fn: function (ctx) {
  return GP.semua('Peminat', function (x) { return x.pengguna_id === ctx.me.id; }).map(function (x) { return { layanan: x.layanan, wilayah_id: x.wilayah_id, kabari: GP.b(x.kabari) }; });
} };

/* ===== 20-katalog.js ===== */
/* =====================================================================
 * Logika_Katalog — pasar, usaha (Toko/Warung/Cafe/Warkop/Rumah Makan),
 * produk takaran/nominal, menu dengan opsi tambahan, stok, pencarian sinonim.
 * ===================================================================== */
var GP = GP || {};
GP.A = GP.A || {};

GP.KATEGORI = { belanja: ['Sayuran', 'Ikan & Laut', 'Daging & Ayam', 'Bumbu Dapur', 'Sembako', 'Buah', 'Lainnya'], makan: ['Makanan', 'Minuman', 'Camilan', 'Paket'] };
GP.SINONIM = { cabe: 'cabai', cabai: 'cabe', lombok: 'cabai', telor: 'telur', telur: 'telor', brambang: 'bawang', bawang: 'brambang', kol: 'kubis', kubis: 'kol',
  sereh: 'serai', serai: 'sereh', kunyit: 'kunir', kunir: 'kunyit', mie: 'mi', mi: 'mie', kopi: 'coffee', es: 'ice', daging: 'sapi', sapi: 'daging' };

GP.usahaBuka = function (us, now) {
  if (GP.b(us.tutup_manual) || us.status !== 'Aktif') return false;
  var j = GP.jamAngka(now), a = String(us.jam_buka || '00:00').split(':'), b = String(us.jam_tutup || '23:59').split(':');
  var buka = GP.n(a[0]) + GP.n(a[1]) / 60, tutup = GP.n(b[0]) + GP.n(b[1]) / 60;
  return tutup > buka ? (j >= buka && j < tutup) : (j >= buka || j < tutup);
};
GP.publikUsaha = function (us, lengkap, asal) {
  var ps = us.pasar_id ? GP.ambil('Pasar', us.pasar_id) : null;
  var o = { id: us.id, nama: us.nama, tipe: us.tipe, layanan: GP.TIPE_USAHA[us.tipe], pasar_id: us.pasar_id || '', pasar: ps ? ps.nama : '', alamat: us.alamat || (ps ? ps.alamat : ''),
    lat: GP.n(us.lat || (ps && ps.lat)), lng: GP.n(us.lng || (ps && ps.lng)), jam_buka: us.jam_buka, jam_tutup: us.jam_tutup, buka: GP.usahaBuka(us, GP.env.now()),
    foto: us.foto || '', rating: Math.round(GP.n(us.rating) * 10) / 10, ulasan_n: GP.n(us.ulasan_n), deskripsi: us.deskripsi || '', terjual: GP.n(us.terjual), status: us.status };
  if (asal && asal.lat) o.jarak = GP.jarak(asal.lat, asal.lng, o.lat, o.lng);
  if (lengkap) { o.tutup_manual = GP.b(us.tutup_manual); o.template_nota = us.template_nota || ''; o.pemilik_id = us.pemilik_id; o.wilayah_id = us.wilayah_id; }
  return o;
};
GP.statusStok = function (pr) {
  if (pr.stok === '' || pr.stok === null || pr.stok === undefined) return pr.status_stok || 'Tersedia';
  var s = GP.n(pr.stok); return s <= 0 ? 'Habis' : s <= 3 ? 'Menipis' : 'Tersedia';
};
GP.publikProduk = function (pr, us) {
  return { id: pr.id, usaha_id: pr.usaha_id, usaha: us ? us.nama : '', usaha_tipe: us ? us.tipe : '', nama: pr.nama, kategori: pr.kategori, satuan: pr.satuan, harga: GP.n(pr.harga),
    mode: pr.mode, takaran: GP.j(pr.takaran, [1]), nominal_min: GP.n(pr.nominal_min, 5000), stok: pr.stok === '' ? null : GP.n(pr.stok), status_stok: GP.statusStok(pr),
    opsi: GP.j(pr.opsi, []), foto: pr.foto || '', deskripsi: pr.deskripsi || '', terjual: GP.n(pr.terjual), aktif: GP.b(pr.aktif) };
};
GP.cocokCari = function (teks, q) {
  if (!q) return true;
  teks = String(teks || '').toLowerCase();
  return String(q).toLowerCase().split(/\s+/).filter(Boolean).every(function (w) { return teks.indexOf(w) > -1 || (GP.SINONIM[w] && teks.indexOf(GP.SINONIM[w]) > -1); });
};

/* ---------- Pelanggan: beranda, daftar usaha, produk ---------- */
GP.A['katalog.beranda'] = { fn: function (ctx, p) {
  var wid = p.wilayah_id || ctx.me.wilayah_id, asal = p.lat ? { lat: GP.n(p.lat), lng: GP.n(p.lng) } : (ctx.me.lat ? { lat: GP.n(ctx.me.lat), lng: GP.n(ctx.me.lng) } : null);
  var usaha = GP.semua('Usaha', function (s) { return s.wilayah_id === wid && s.status === 'Aktif'; }).map(function (s) { return GP.publikUsaha(s, false, asal); });
  usaha.sort(function (a, b) { return (b.buka - a.buka) || ((a.jarak || 0) - (b.jarak || 0)); });
  var ids = {}; usaha.forEach(function (u) { ids[u.id] = u; });
  var rek = GP.semua('Produk', function (x) { return ids[x.usaha_id] && GP.b(x.aktif) && GP.statusStok(x) !== 'Habis'; })
    .sort(function (a, b) { return GP.n(b.terjual) - GP.n(a.terjual); }).slice(0, 8).map(function (x) { return GP.publikProduk(x, ids[x.usaha_id]); });
  var aktif = GP.semua('Pesanan', function (x) { return x.pelanggan_id === ctx.me.id && ['selesai', 'batal'].indexOf(x.status) < 0; }).sort(function (a, b) { return b.dibuat - a.dibuat; })[0];
  return { usaha: usaha.slice(0, 12), rekomendasi: rek, pesanan_aktif: aktif ? { id: aktif.id, layanan: aktif.layanan, status: aktif.status, total: GP.n(aktif.total) } : null };
} };
GP.A['katalog.usaha'] = { fn: function (ctx, p) {
  var wid = p.wilayah_id || ctx.me.wilayah_id, asal = p.lat ? { lat: GP.n(p.lat), lng: GP.n(p.lng) } : (ctx.me.lat ? { lat: GP.n(ctx.me.lat), lng: GP.n(ctx.me.lng) } : null);
  var r = GP.semua('Usaha', function (s) { return s.wilayah_id === wid && s.status === 'Aktif' && (!p.layanan || GP.TIPE_USAHA[s.tipe] === p.layanan) && (!p.tipe || s.tipe === p.tipe) && (!p.pasar_id || s.pasar_id === p.pasar_id) && GP.cocokCari(s.nama + ' ' + s.tipe + ' ' + (s.deskripsi || ''), p.q); })
    .map(function (s) { return GP.publikUsaha(s, false, asal); });
  r.sort(function (a, b) { return (b.buka - a.buka) || (p.urut === 'rating' ? b.rating - a.rating : (a.jarak || 0) - (b.jarak || 0)); });
  return r;
} };
GP.A['katalog.produk'] = { fn: function (ctx, p) {
  var wid = p.wilayah_id || ctx.me.wilayah_id, usaha = {};
  GP.semua('Usaha', function (s) { return s.wilayah_id === wid && s.status === 'Aktif' && (!p.layanan || GP.TIPE_USAHA[s.tipe] === p.layanan) && (!p.pasar_id || s.pasar_id === p.pasar_id) && (!p.usaha_id || s.id === p.usaha_id); })
    .forEach(function (s) { usaha[s.id] = s; });
  var asal = p.lat ? { lat: GP.n(p.lat), lng: GP.n(p.lng) } : null;
  var r = GP.semua('Produk', function (x) { return usaha[x.usaha_id] && GP.b(x.aktif) && (!p.kategori || x.kategori === p.kategori) && GP.cocokCari(x.nama + ' ' + (x.sinonim || '') + ' ' + x.kategori, p.q); })
    .map(function (x) { var o = GP.publikProduk(x, usaha[x.usaha_id]); var us = GP.publikUsaha(usaha[x.usaha_id], false, asal); o.buka = us.buka; o.jarak = us.jarak; return o; });
  var urut = { harga: function (a, b) { return a.harga - b.harga; }, jarak: function (a, b) { return (a.jarak || 0) - (b.jarak || 0); }, nama: function (a, b) { return a.nama < b.nama ? -1 : 1; } };
  r.sort(function (a, b) { return ((a.status_stok === 'Habis') - (b.status_stok === 'Habis')) || (urut[p.urut] || function (x, y) { return y.terjual - x.terjual; })(a, b); });
  return r;
} };
GP.A['katalog.detailUsaha'] = { fn: function (ctx, p) {
  var us = GP.harus('Usaha', p.id, 'Usaha');
  var o = GP.publikUsaha(us, false, ctx.me.lat ? { lat: GP.n(ctx.me.lat), lng: GP.n(ctx.me.lng) } : null);
  o.produk = GP.semua('Produk', function (x) { return x.usaha_id === us.id && GP.b(x.aktif); }).map(function (x) { return GP.publikProduk(x, us); });
  o.ulasan = GP.ulasanUntuk(us.id, 5);
  return o;
} };

/* ---------- Mitra Gaspol: kelola usaha, produk, menu, stok ---------- */
GP.usahaSaya = function (me) { var us = GP.semua('Usaha', function (s) { return s.pemilik_id === me.id; })[0]; if (!us) throw GP.galat('NOT_FOUND', 'Data usaha belum ada.'); return us; };
GP.A['usaha.saya'] = { roles: ['mitra'], fn: function (ctx) {
  var us = GP.usahaSaya(ctx.me);
  var o = GP.publikUsaha(us, true);
  o.produk = GP.semua('Produk', function (x) { return x.usaha_id === us.id; }).map(function (x) { return GP.publikProduk(x, us); }).sort(function (a, b) { return (b.aktif - a.aktif) || (a.nama < b.nama ? -1 : 1); });
  o.kategori = GP.KATEGORI[GP.TIPE_USAHA[us.tipe]];
  return o;
} };
GP.A['usaha.simpan'] = { roles: ['mitra'], tulis: true, fn: function (ctx, p) {
  var us = GP.usahaSaya(ctx.me), patch = {};
  ['nama', 'deskripsi', 'alamat', 'template_nota'].forEach(function (k) { if (p[k] !== undefined) patch[k] = GP.s(p[k]).slice(0, k === 'template_nota' ? 4000 : 300); });
  ['jam_buka', 'jam_tutup'].forEach(function (k) { if (p[k] !== undefined) { if (!/^\d{2}:\d{2}$/.test(p[k])) throw GP.galat('VALIDATION', 'Format jam HH:MM.'); patch[k] = p[k]; } });
  if (p.tutup_manual !== undefined) patch.tutup_manual = GP.b(p.tutup_manual);
  if (p.lat !== undefined) { patch.lat = GP.n(p.lat, ''); patch.lng = GP.n(p.lng, ''); }
  if (p.foto && String(p.foto).indexOf('data:') === 0) patch.foto = GP.env.berkas(p.foto, { nama: 'usaha-' + us.id, publik: true }).url;
  GP.env.db.update('Usaha', us.id, patch);
  return GP.publikUsaha(GP.ambil('Usaha', us.id), true);
} };
GP.A['produk.simpan'] = { roles: ['mitra'], tulis: true, fn: function (ctx, p) {
  var us = GP.usahaSaya(ctx.me), layanan = GP.TIPE_USAHA[us.tipe];
  GP.wajib(p, ['nama', 'harga', 'kategori']);
  var mode = layanan === 'makan' ? 'menu' : (['takaran', 'nominal', 'keduanya'].indexOf(p.mode) > -1 ? p.mode : 'takaran');
  var takaran = (GP.j(p.takaran, []) || []).map(Number).filter(function (x) { return x > 0; }).slice(0, 6);
  if (mode !== 'nominal' && mode !== 'menu' && !takaran.length) takaran = [1];
  var opsi = (GP.j(p.opsi, []) || []).slice(0, 6).map(function (g) { return { grup: GP.s(g.grup).slice(0, 40), wajib: GP.b(g.wajib), multi: GP.b(g.multi), pilihan: (g.pilihan || []).slice(0, 10).map(function (x) { return { nama: GP.s(x.nama).slice(0, 40), harga: GP.n(x.harga) }; }).filter(function (x) { return x.nama; }) }; }).filter(function (g) { return g.grup && g.pilihan.length; });
  var row = { usaha_id: us.id, nama: GP.s(p.nama).slice(0, 80), kategori: p.kategori, satuan: GP.s(p.satuan) || (layanan === 'makan' ? 'porsi' : 'kg'), harga: Math.max(0, GP.n(p.harga)),
    mode: mode, takaran: takaran, nominal_min: Math.max(1000, GP.n(p.nominal_min, 5000)), stok: p.stok === '' || p.stok === null || p.stok === undefined ? '' : GP.n(p.stok),
    status_stok: ['Tersedia', 'Menipis', 'Habis'].indexOf(p.status_stok) > -1 ? p.status_stok : 'Tersedia', opsi: opsi, sinonim: GP.s(p.sinonim).slice(0, 120), deskripsi: GP.s(p.deskripsi).slice(0, 300),
    aktif: p.aktif === undefined ? true : GP.b(p.aktif), diubah: GP.env.now() };
  if (p.foto && String(p.foto).indexOf('data:') === 0) row.foto = GP.env.berkas(p.foto, { nama: 'produk-' + us.id, publik: true }).url;
  if (p.id) {
    var lama = GP.harus('Produk', p.id, 'Produk'); if (lama.usaha_id !== us.id) throw GP.galat('FORBIDDEN', 'Bukan produk usaha Anda.');
    GP.env.db.update('Produk', p.id, row);
    if (GP.n(lama.stok) !== GP.n(row.stok) || lama.status_stok !== row.status_stok) GP.log(ctx, 'STOK', p.id, (lama.stok === '' ? lama.status_stok : lama.stok) + ' → ' + (row.stok === '' ? row.status_stok : row.stok));
    return GP.publikProduk(GP.ambil('Produk', p.id), us);
  }
  row.id = GP.id('PRD'); row.terjual = 0; GP.tambah('Produk', row);
  return GP.publikProduk(row, us);
} };
GP.A['produk.stok'] = { roles: ['mitra'], tulis: true, fn: function (ctx, p) {
  var us = GP.usahaSaya(ctx.me), pr = GP.harus('Produk', p.id, 'Produk'); if (pr.usaha_id !== us.id) throw GP.galat('FORBIDDEN', 'Bukan produk Anda.');
  var patch = {}; if (p.stok !== undefined) patch.stok = p.stok === '' || p.stok === null ? '' : Math.max(0, GP.n(p.stok));
  if (p.status_stok) patch.status_stok = p.status_stok; if (p.aktif !== undefined) patch.aktif = GP.b(p.aktif);
  patch.diubah = GP.env.now(); GP.env.db.update('Produk', pr.id, patch);
  GP.log(ctx, 'STOK', pr.id, JSON.stringify(patch));
  return GP.publikProduk(GP.ambil('Produk', pr.id), us);
} };

/* ===== 30-pesanan.js ===== */
/* =====================================================================
 * Logika_Pesanan — hitung harga per layanan, buat pesanan, pembayaran,
 * konfirmasi & timbang mitra, alur kurir/helper, pembatalan, SOP,
 * timer Gaspol Bantu, penyelesaian & pembagian pendapatan.
 * ===================================================================== */
var GP = GP || {};
GP.A = GP.A || {};

GP.STATUS = {
  menunggu_bayar: 'Menunggu pembayaran', menunggu_konfirmasi: 'Menunggu konfirmasi mitra', diproses: 'Disiapkan mitra', siap: 'Siap dijemput',
  terjadwal: 'Terjadwal', mencari: 'Mencari mitra', tidak_ada_mitra: 'Belum ada mitra', menuju_jemput: 'Mitra menuju lokasi', tiba: 'Mitra tiba',
  bekerja: 'Sedang dikerjakan', konfirmasi_selesai: 'Menunggu konfirmasi selesai', diantar: 'Dalam pengantaran', ditahan: 'Ditahan (kendala SOP)',
  selesai: 'Selesai', batal: 'Dibatalkan'
};
GP.AKTIF = function (p) { return ['selesai', 'batal'].indexOf(p.status) < 0; };
GP.tl = function (p, kode, ket) { var t = GP.j(p.timeline, []); t.push({ k: kode, t: GP.env.now(), ket: ket || '' }); p.timeline = t; return t; };

/* ---------- Kapasitas & berat ---------- */
GP.ukuranDari = function (berat) { var k = GP.set('kapasitas'); for (var i = 0; i < k.length; i++) if (berat <= GP.n(k[i].berat)) return k[i].kode; return k[k.length - 1].kode; };
GP.urutUkuran = function (kode) { var k = GP.set('kapasitas'); for (var i = 0; i < k.length; i++) if (k[i].kode === kode) return i; return 0; };
GP.infoUkuran = function (kode) { var k = GP.set('kapasitas'); return k[GP.urutUkuran(kode)] || k[0]; };
GP.ukuranNaik = function (kode) { var k = GP.set('kapasitas'); return k[Math.min(k.length - 1, GP.urutUkuran(kode) + 1)].kode; };

/* ---------- Ongkir Belanja/Makan ---------- */
GP.ongkir = function (t, jarak, nUsaha, ukuran, armada) {
  var o = GP.n(t.ongkir_dasar) + GP.n(t.per_km) * Math.max(0, Math.ceil(jarak - GP.n(t.km_dasar))) + GP.n(t.per_usaha) * Math.max(0, nUsaha - 1);
  o = Math.max(o, GP.n(t.ongkir_min)) + GP.n(GP.infoUkuran(ukuran).tambah);
  if (armada !== 'motor') o = o * (1 + GP.n(t.mobil_naik_persen) / 100);
  return GP.bulat500(o);
};

/* ---------- Hitung harga (dipakai estimasi & pembuatan pesanan) ---------- */
GP.hitungToko = function (layanan, p, me) {
  var t = GP.set('tarif_' + layanan), items = p.items || [], masalah = [], per = {}, urutUsaha = [], now = GP.env.now();
  if (!items.length) throw GP.galat('VALIDATION', 'Keranjang masih kosong.');
  var hasil = items.map(function (it, i) {
    var pr = GP.ambil('Produk', it.produk_id);
    if (!pr || !GP.b(pr.aktif)) { masalah.push('Produk ke-' + (i + 1) + ' tidak tersedia lagi.'); return null; }
    var us = GP.ambil('Usaha', pr.usaha_id);
    if (!us || GP.TIPE_USAHA[us.tipe] !== layanan) { masalah.push(pr.nama + ' bukan bagian layanan ini.'); return null; }
    if (!GP.usahaBuka(us, now)) masalah.push(us.nama + ' sedang tutup.');
    var st = GP.statusStok(pr); if (st === 'Habis') masalah.push('Stok ' + pr.nama + ' habis.');
    var qty = Math.max(1, Math.round(GP.n(it.qty, 1))), mode = pr.mode === 'menu' ? 'menu' : (it.mode === 'nominal' && pr.mode !== 'takaran' ? 'nominal' : 'takaran');
    if (pr.mode === 'nominal') mode = 'nominal';
    var modal = 0, takaran = 0, nominal = 0, opsi = [], berat = 0, harga = GP.n(pr.harga);
    if (mode === 'menu') {
      var tambah = 0, grup = GP.j(pr.opsi, []);
      (it.opsi || []).forEach(function (o) { var g = grup.filter(function (x) { return x.grup === o.grup; })[0]; if (!g) return;
        (o.pilihan || []).forEach(function (nm) { var pl = g.pilihan.filter(function (x) { return x.nama === nm; })[0]; if (pl) { tambah += GP.n(pl.harga); opsi.push({ grup: g.grup, nama: pl.nama, harga: GP.n(pl.harga) }); } }); });
      grup.forEach(function (g) { if (g.wajib && !opsi.some(function (o) { return o.grup === g.grup; })) masalah.push('Pilih ' + g.grup + ' untuk ' + pr.nama + '.'); });
      harga = harga + tambah; modal = harga * qty; berat = 0.5 * qty;
    } else if (mode === 'nominal') {
      nominal = Math.max(GP.n(pr.nominal_min, 5000), Math.round(GP.n(it.nominal) / 500) * 500); modal = nominal * qty;
      berat = String(pr.satuan).toLowerCase() === 'kg' && harga ? nominal / harga * qty : 0.3 * qty;
    } else {
      var pilihan = GP.j(pr.takaran, [1]); takaran = GP.n(it.takaran, pilihan[0]);
      if (pilihan.indexOf(takaran) < 0) takaran = pilihan[0];
      modal = Math.round(harga * takaran) * qty; berat = String(pr.satuan).toLowerCase() === 'kg' ? takaran * qty : 0.3 * qty;
      if (pr.stok !== '' && pr.stok !== null && GP.n(pr.stok) < takaran * qty) masalah.push('Stok ' + pr.nama + ' tinggal ' + GP.n(pr.stok) + ' ' + pr.satuan + '.');
    }
    if (!per[us.id]) { per[us.id] = { usaha_id: us.id, nama: us.nama, tipe: us.tipe, lat: GP.n(us.lat), lng: GP.n(us.lng), modal: 0, komisi: 0, pemilik_id: us.pemilik_id }; urutUsaha.push(us.id); }
    per[us.id].modal += modal;
    return { produk_id: pr.id, usaha_id: us.id, nama: pr.nama, satuan: pr.satuan, mode: mode, takaran: takaran, nominal: nominal, qty: qty, harga: harga, modal: modal, opsi: opsi, catatan: GP.s(it.catatan).slice(0, 200), berat: berat };
  }).filter(Boolean);
  if (urutUsaha.length > GP.n(t.maks_usaha)) masalah.push('Maksimal ' + t.maks_usaha + (layanan === 'belanja' ? ' warung' : ' usaha') + ' per pesanan.');
  var tujuan = p.tujuan || {}, us0 = per[urutUsaha[0]] || {};
  if (!us0.lat) { var ps = us0.usaha_id && GP.ambil('Pasar', GP.ambil('Usaha', us0.usaha_id).pasar_id); if (ps) { us0.lat = GP.n(ps.lat); us0.lng = GP.n(ps.lng); } }
  var jarak = tujuan.lat ? GP.jarak(us0.lat, us0.lng, GP.n(tujuan.lat), GP.n(tujuan.lng)) : 2;
  var berat = hasil.reduce(function (s, x) { return s + x.berat; }, 0), auto = GP.ukuranDari(berat);
  var ukuran = GP.urutUkuran(p.ukuran || 'kecil') > GP.urutUkuran(auto) ? (p.ukuran || 'kecil') : auto, armada = GP.infoUkuran(ukuran).armada;
  var modal = hasil.reduce(function (s, x) { return s + x.modal; }, 0);
  var markup = GP.n(t.markup_persen) > 0 ? Math.min(GP.bulat500(modal * GP.n(t.markup_persen) / 100), GP.bulat500(modal * Math.max(GP.n(t.markup_persen), GP.n(t.markup_maks_persen)) / 100)) : 0;
  var ongkir = GP.ongkir(t, jarak, urutUsaha.length, ukuran, armada), layananBiaya = GP.n(t.biaya_layanan);
  urutUsaha.forEach(function (id) {
    var u = per[id], persen = layanan === 'makan' ? GP.n((t.komisi_tipe || {})[u.tipe], t.komisi_persen) : GP.n(t.komisi_persen);
    u.komisi = Math.round(u.modal * Math.min(persen, GP.n(t.komisi_maks, 100)) / 100);
  });
  var diskon = GP.diskonVoucher(me, p.voucher_id, modal + markup + ongkir + layananBiaya);
  var total = modal + markup + ongkir + layananBiaya - diskon;
  var codBoleh = GP.fitur('cod') && total <= GP.n(t.cod_maks) && urutUsaha.length <= 3;
  return { layanan: layanan, items: hasil, per_usaha: urutUsaha.map(function (id) { return per[id]; }), modal: modal, markup: markup, ongkir: ongkir, biaya_layanan: layananBiaya, diskon: diskon,
    total: total, jarak: jarak, berat: Math.round(berat * 100) / 100, ukuran: ukuran, ukuran_auto: auto, armada: armada, komisi: urutUsaha.reduce(function (s, id) { return s + per[id].komisi; }, 0),
    cod_boleh: codBoleh, cod_maks: GP.n(t.cod_maks), masalah: masalah, jemput: { lat: us0.lat, lng: us0.lng, alamat: us0.nama } };
};
GP.tarifJalan = function (t, armada, jarak) {
  var a = t[armada === 'motor' ? 'motor' : 'mobil'];
  return GP.bulat500(Math.max(GP.n(a.min), GP.n(a.dasar) + GP.n(a.per_km) * Math.max(0, jarak - GP.n(a.km_dasar))));
};
GP.komisiTerbatas = function (dasar, persen, maks, biayaLayanan) {
  var k = Math.round(dasar * GP.n(persen) / 100), batas = Math.round(dasar * GP.n(maks, 100) / 100) - GP.n(biayaLayanan);   // komisi + biaya layanan dihitung bersama terhadap batas
  return Math.max(0, Math.min(k, batas));
};
GP.hitungJalan = function (p, me) {
  var t = GP.set('tarif_jalan'), j = p.jemput || {}, d = p.tujuan || {};
  if (!j.lat || !d.lat) throw GP.galat('VALIDATION', 'Tentukan titik jemput dan tujuan di peta.');
  var jarak = Math.max(0.5, GP.jarak(GP.n(j.lat), GP.n(j.lng), GP.n(d.lat), GP.n(d.lng))), armada = p.armada === 'mobil' ? 'mobil' : 'motor';
  var tarif = GP.tarifJalan(t, armada, jarak), lay = GP.n(t.biaya_layanan), diskon = GP.diskonVoucher(me, p.voucher_id, tarif + lay);
  var komisi = GP.komisiTerbatas(tarif, t.komisi_persen, t.komisi_maks, lay), total = tarif + lay - diskon;
  return { layanan: 'jalan', armada: armada, jarak: jarak, ongkir: tarif, biaya_layanan: lay, diskon: diskon, total: total, komisi: komisi, modal: 0, markup: 0,
    pilihan: { motor: GP.tarifJalan(t, 'motor', jarak) + lay, mobil: GP.tarifJalan(t, 'mobil', jarak) + lay }, menit: Math.round(jarak * (armada === 'motor' ? 3 : 3.5) + 3),
    cod_boleh: GP.fitur('cod') && t.cod && total <= GP.n(t.cod_maks), cod_maks: GP.n(t.cod_maks), masalah: [], jemput: j, tujuan: d, items: [], per_usaha: [] };
};
GP.jasaBantu = function (tarifJam, menit, n, mulai, mendesak, t) {
  var jasa = tarifJam * menit / 60 * n, j = GP.jamAngka(mulai), malam = GP.n(t.malam_mulai) > GP.n(t.malam_selesai) ? (j >= GP.n(t.malam_mulai) || j < GP.n(t.malam_selesai)) : (j >= GP.n(t.malam_mulai) && j < GP.n(t.malam_selesai));
  if (malam) jasa = jasa * (1 + GP.n(t.malam_persen) / 100);
  if (mendesak) jasa = jasa * (1 + GP.n(t.mendesak_persen) / 100);
  return { jasa: GP.bulat500(jasa), malam: malam };
};
GP.menitTagih = function (menit, t) { var b = Math.max(1, GP.n(t.blok_menit, 15)); return Math.max(GP.n(t.durasi_min, 30), Math.ceil(Math.max(0, menit) / b) * b); };
GP.hitungBantu = function (p, me) {
  var t = GP.set('tarif_bantu'), k = GP.harus('KategoriBantu', p.kategori_id, 'Kategori bantuan'), lok = p.lokasi || {};
  if (!lok.lat) throw GP.galat('VALIDATION', 'Tandai lokasi bantuan di peta.');
  var n = Math.max(1, Math.min(GP.n(t.helper_maks, 3), Math.round(GP.n(p.helper_n, 1)))), menit = GP.menitTagih(GP.n(p.durasi_menit, 60), t);
  var mulai = p.waktu && GP.n(p.waktu) > GP.env.now() ? GP.n(p.waktu) : GP.env.now();
  var hj = GP.jasaBantu(GP.n(k.tarif_jam), menit, n, mulai, GP.b(p.mendesak), t);
  var perjalanan = GP.bulat500(GP.n(t.perjalanan_dasar) * n), lay = GP.n(t.biaya_layanan);
  var diskon = GP.diskonVoucher(me, p.voucher_id, hj.jasa + perjalanan + lay), total = hj.jasa + perjalanan + lay - diskon;
  var komisi = GP.komisiTerbatas(hj.jasa, GP.n(k.komisi, t.komisi_persen), t.komisi_maks, lay);
  return { layanan: 'bantu', kategori: { id: k.id, nama: k.nama, tarif_jam: GP.n(k.tarif_jam), komisi: GP.n(k.komisi, t.komisi_persen) }, menit: menit, helper_n: n, malam: hj.malam,
    ongkir: perjalanan, modal: hj.jasa, markup: 0, biaya_layanan: lay, diskon: diskon, total: total, komisi: komisi, mulai: mulai,
    cod_boleh: GP.fitur('cod') && t.cod && total <= GP.n(t.cod_maks), cod_maks: GP.n(t.cod_maks), masalah: [], jemput: lok, tujuan: lok, items: [], per_usaha: [] };
};
GP.hitung = function (p, me) {
  if (p.layanan === 'belanja' || p.layanan === 'makan') return GP.hitungToko(p.layanan, p, me);
  if (p.layanan === 'jalan') return GP.hitungJalan(p, me);
  if (p.layanan === 'bantu') return GP.hitungBantu(p, me);
  throw GP.galat('VALIDATION', 'Layanan tidak dikenal.');
};
GP.A['pesan.estimasi'] = { roles: ['pelanggan'], fn: function (ctx, p) { var h = GP.hitung(p, ctx.me); h.items = (h.items || []).map(function (x) { delete x.berat; return x; }); h.per_usaha = (h.per_usaha || []).map(function (u) { return { usaha_id: u.usaha_id, nama: u.nama, modal: u.modal }; }); delete h.komisi; return h; } };

/* ---------- Membuat pesanan ---------- */
GP.urutPesanan = function () { return 'GP-' + (8000 + GP.env.seq('pesanan')); };
GP.A['pesan.buat'] = { roles: ['pelanggan'], tulis: true, fn: function (ctx, p) {
  var me = ctx.me, now = GP.env.now(), wid = p.wilayah_id || me.wilayah_id;
  if (!GP.LAYANAN[p.layanan]) throw GP.galat('VALIDATION', 'Layanan tidak dikenal.');
  if (!GP.bolehPesan(me, p.layanan, wid)) throw GP.galat('VALIDATION', GP.LAYANAN[p.layanan].nama + ' belum dibuka di wilayahmu.');
  if (GP.n(me.suspend_sampai) > now) throw GP.galat('FORBIDDEN', 'Akun disuspend sampai ' + GP.tgl(me.suspend_sampai) + ' ' + GP.jam(me.suspend_sampai) + '. Ajukan banding lewat tiket.');
  if (GP.set('umum').wajah_semua && !GP.j(me.wajah_templat, null)) throw GP.galat('VALIDATION', 'Admin mewajibkan verifikasi wajah. Daftarkan wajah di menu Akun dulu.');
  var h = GP.hitung(p, me);
  if (h.masalah.length) throw GP.galat('VALIDATION', h.masalah[0], { masalah: h.masalah });
  var metode = ['qris', 'va', 'ewallet', 'cod'].indexOf(p.metode) > -1 ? p.metode : 'qris';
  if (metode === 'cod' && !h.cod_boleh) throw GP.galat('VALIDATION', 'Tunai (COD) hanya untuk total maksimal ' + GP.rp(h.cod_maks) + (p.layanan === 'belanja' ? ' dan maksimal 3 warung' : '') + '.');
  if (metode === 'ewallet' && !GP.fitur('ewallet')) throw GP.galat('VALIDATION', 'E-wallet belum dibuka.');
  var id = GP.urutPesanan(), toko = p.layanan === 'belanja' || p.layanan === 'makan';
  var o = { id: id, layanan: p.layanan, pelanggan_id: me.id, wilayah_id: wid, status: 'menunggu_bayar', usaha_ids: h.per_usaha.map(function (u) { return u.usaha_id; }),
    usaha_status: {}, kurir_id: '', kurir_ids: [], butuh_kurir: p.layanan === 'bantu' ? h.helper_n : 1, ukuran: h.ukuran || '', armada: h.armada || 'motor',
    jemput: toko ? h.jemput : h.jemput, tujuan: toko ? (p.tujuan || {}) : h.tujuan, jarak: h.jarak || 0, modal: h.modal, markup: h.markup, biaya_layanan: h.biaya_layanan, ongkir: h.ongkir,
    tambahan: 0, diskon: h.diskon, total: h.total, metode: metode, status_bayar: metode === 'cod' ? 'Tunai' : 'Belum', dibayar: 0, komisi: h.komisi, untung: 0,
    catatan: GP.s(p.catatan).slice(0, 300), cari: {}, timeline: [], batas_konfirmasi: 0, sop: null, bantu: null, batal: null, voucher_id: h.diskon ? p.voucher_id : '', dinilai: {}, struk_n: 0, dibuat: now, diubah: now, selesai_t: 0 };
  h.per_usaha.forEach(function (u) { o.usaha_status[u.usaha_id] = { s: 'baru', modal: u.modal, komisi: u.komisi }; });
  if (p.layanan === 'bantu') o.bantu = { kategori_id: h.kategori.id, kategori: h.kategori.nama, tarif_jam: h.kategori.tarif_jam, komisi_persen: h.kategori.komisi, deskripsi: GP.s(p.deskripsi).slice(0, 600),
    menit_estimasi: h.menit, helper_n: h.helper_n, mendesak: GP.b(p.mendesak), malam: h.malam, waktu: h.mulai, terjadwal: h.mulai > now + 60e3,
    foto: p.foto ? GP.env.berkas(p.foto, { nama: 'bantu-' + id, publik: true }).url : '', mulai_t: 0, selesai_t: 0, perpanjang: [], biaya_barang: 0 };
  if (p.layanan === 'jalan') o.jemput = h.jemput;
  GP.tl(o, 'dibuat');
  GP.tambah('Pesanan', o);
  h.items.forEach(function (it, i) {
    GP.tambah('ItemPesanan', { id: id + '-' + (i + 1), pesanan_id: id, usaha_id: it.usaha_id, produk_id: it.produk_id, nama: it.nama, satuan: it.satuan, mode: it.mode, takaran: it.takaran, nominal: it.nominal,
      qty: it.qty, harga: it.harga, modal: it.modal, opsi: it.opsi, catatan: it.catatan, aktual: '', modal_aktual: it.modal, status: 'ok' });
  });
  if (o.voucher_id) GP.env.db.update('Voucher', o.voucher_id, { terpakai: true });
  var bayar = null;
  if (metode === 'cod') GP.lanjutSetelahBayar(o, now);
  else bayar = GP.buatPembayaran(o, 'pesanan', o.total, metode);
  GP.log(ctx, 'PESAN', id, p.layanan + ' ' + GP.rp(o.total) + ' ' + metode);
  return { id: id, bayar: bayar, status: GP.ambil('Pesanan', id).status };
} };

/* Setelah lunas (atau COD): Belanja/Makan menunggu konfirmasi mitra; Jalan/Bantu mulai mencari mitra. */
GP.lanjutSetelahBayar = function (o, now) {
  var patch = {};
  if (o.layanan === 'belanja' || o.layanan === 'makan') {
    patch.status = 'menunggu_konfirmasi'; patch.batas_konfirmasi = now + GP.set('umum').konfirmasi_menit * 60e3;
    GP.tl(o, 'dibayar', o.metode === 'cod' ? 'Bayar tunai saat tiba' : '');
    (GP.j(o.usaha_ids, [])).forEach(function (uid) { var us = GP.ambil('Usaha', uid); if (us) GP.notif(us.pemilik_id, 'Pesanan baru ' + o.id, 'Konfirmasi dalam ' + GP.set('umum').konfirmasi_menit + ' menit.', '/', { wa: true, event: 'PESANAN_MASUK', ref: o.id }); });
  } else if (o.bantu && GP.j(o.bantu, {}).terjadwal) {
    patch.status = 'terjadwal'; GP.tl(o, 'dibayar', 'Terjadwal');
  } else {
    GP.tl(o, 'dibayar', o.metode === 'cod' ? 'Bayar tunai' : ''); patch.status = 'mencari'; patch.cari = GP.cari.awal(now);
  }
  patch.timeline = o.timeline;
  if (GP.ambil('Pesanan', o.id)) GP.ubah('Pesanan', o.id, patch); else Object.keys(patch).forEach(function (k) { o[k] = patch[k]; });
  if (patch.status === 'mencari') GP.cari.langkah(GP.ambil('Pesanan', o.id), now);
};

/* ---------- Pembayaran per pesanan (gateway berlisensi / simulasi) ---------- */
GP.buatPembayaran = function (o, jenis, jumlah, metode, uid) {
  var now = GP.env.now(), id = GP.id('PAY');
  var row = { id: id, pesanan_id: o ? o.id : '', pengguna_id: uid || (o ? o.pelanggan_id : ''), jenis: jenis, jumlah: Math.round(jumlah), metode: metode || 'qris', status: 'Menunggu',
    ref: (o ? o.id : 'TGH') + '-' + id.slice(-6), url: '', gateway: GP.set('umum').bayar_mode, kedaluwarsa: now + 30 * 60e3, dibuat: now, lunas_t: 0 };
  var g = GP.env.bayar.buat(row, o);
  row.url = g.url || ''; if (g.ref) row.ref = g.ref;
  GP.tambah('Pembayaran', row);
  return { id: id, jumlah: row.jumlah, metode: row.metode, url: row.url, token: g.token || '', simulasi: row.gateway === 'simulasi', kedaluwarsa: row.kedaluwarsa, ref: row.ref };
};
GP.bayarLunas = function (pb, info) {
  if (pb.status === 'Lunas') return false;
  var now = GP.env.now();
  GP.env.db.update('Pembayaran', pb.id, { status: 'Lunas', lunas_t: now, ref: info && info.ref ? info.ref : pb.ref });
  if (pb.jenis === 'setoran') { GP.mutasi(pb.pengguna_id, 'setoran', GP.n(pb.jumlah), '', 'Bayar tagihan setoran ' + pb.ref); GP.cekSetoran(pb.pengguna_id); return true; }
  var o = GP.ambil('Pesanan', pb.pesanan_id); if (!o) return true;
  var patch = { dibayar: GP.n(o.dibayar) + GP.n(pb.jumlah) };
  if (pb.jenis === 'pesanan') {
    patch.status_bayar = 'Lunas'; GP.ubah('Pesanan', o.id, patch);
    if (o.status === 'menunggu_bayar') GP.lanjutSetelahBayar(GP.ambil('Pesanan', o.id), now);
  } else { patch.status_bayar = 'Lunas'; GP.tl(o, 'bayar_tambahan', GP.rp(pb.jumlah)); patch.timeline = o.timeline; GP.ubah('Pesanan', o.id, patch); }
  GP.notif(o.pelanggan_id, 'Pembayaran diterima', GP.rp(pb.jumlah) + ' untuk ' + o.id + '.', '/pesanan/' + o.id);
  return true;
};
GP.A['bayar.cek'] = { tulis: true, fn: function (ctx, p) {
  var pb = GP.harus('Pembayaran', p.id, 'Pembayaran');
  if (pb.pengguna_id !== ctx.me.id && GP.ADMIN.indexOf(ctx.me.peran) < 0) throw GP.galat('FORBIDDEN', 'Bukan pembayaran Anda.');
  if (pb.status === 'Menunggu' && pb.gateway !== 'simulasi') { var s = GP.env.bayar.cek(pb); if (s.status === 'Lunas') GP.bayarLunas(pb, s); else if (s.status === 'Gagal') GP.env.db.update('Pembayaran', pb.id, { status: 'Gagal' }); }
  pb = GP.ambil('Pembayaran', pb.id);
  return { id: pb.id, status: pb.status, jumlah: GP.n(pb.jumlah), url: pb.url, pesanan_id: pb.pesanan_id, jenis: pb.jenis, kedaluwarsa: GP.n(pb.kedaluwarsa), simulasi: pb.gateway === 'simulasi', metode: pb.metode };
} };
GP.A['bayar.simulasi'] = { tulis: true, fn: function (ctx, p) {
  if (GP.set('umum').bayar_mode !== 'simulasi') throw GP.galat('FORBIDDEN', 'Mode simulasi tidak aktif. Gunakan gateway pembayaran.');
  var pb = GP.harus('Pembayaran', p.id, 'Pembayaran');
  if (pb.pengguna_id !== ctx.me.id) throw GP.galat('FORBIDDEN', 'Bukan pembayaran Anda.');
  GP.bayarLunas(pb, { ref: 'SIM-' + GP.env.acak(6) });
  return { status: 'Lunas', pesanan_id: pb.pesanan_id };
} };
GP.A['bayar.ulang'] = { roles: ['pelanggan'], tulis: true, fn: function (ctx, p) {
  var o = GP.harus('Pesanan', p.id, 'Pesanan'); if (o.pelanggan_id !== ctx.me.id || o.status !== 'menunggu_bayar') throw GP.galat('VALIDATION', 'Pesanan tidak menunggu pembayaran.');
  GP.semua('Pembayaran', function (x) { return x.pesanan_id === o.id && x.status === 'Menunggu'; }).forEach(function (x) { GP.env.db.update('Pembayaran', x.id, { status: 'Batal' }); });
  if (p.metode) GP.ubah('Pesanan', o.id, { metode: p.metode });
  return GP.buatPembayaran(GP.ambil('Pesanan', o.id), 'pesanan', o.total, p.metode || o.metode);
} };

/* ---------- Tampilan pesanan per peran ---------- */
GP.bolehLihat = function (o, me) {
  if (GP.ADMIN.indexOf(me.peran) > -1 || o.pelanggan_id === me.id || o.kurir_id === me.id || GP.j(o.kurir_ids, []).indexOf(me.id) > -1) return true;
  if (me.peran === 'mitra') { var us = GP.semua('Usaha', function (s) { return s.pemilik_id === me.id; })[0]; return us && GP.j(o.usaha_ids, []).indexOf(us.id) > -1; }
  var c = GP.j(o.cari, {}); return (c.tawar && c.tawar.id === me.id) || c.tahap === 'rebutan';
};
GP.publikPesanan = function (o, me) {
  var now = GP.env.now(), c = GP.j(o.cari, {}), aktif = GP.AKTIF(o), penumpang = me.id === o.pelanggan_id, admin = GP.ADMIN.indexOf(me.peran) > -1;
  var x = { id: o.id, layanan: o.layanan, status: o.status, status_label: GP.STATUS[o.status] || o.status, metode: o.metode, status_bayar: o.status_bayar, ukuran: o.ukuran, armada: o.armada,
    jemput: GP.j(o.jemput, {}), tujuan: GP.j(o.tujuan, {}), jarak: GP.n(o.jarak), modal: GP.n(o.modal), markup: GP.n(o.markup), biaya_layanan: GP.n(o.biaya_layanan), ongkir: GP.n(o.ongkir),
    tambahan: GP.n(o.tambahan), diskon: GP.n(o.diskon), total: GP.n(o.total), dibayar: GP.n(o.dibayar), catatan: o.catatan, timeline: GP.j(o.timeline, []), batas_konfirmasi: GP.n(o.batas_konfirmasi),
    sop: GP.j(o.sop, null), bantu: GP.j(o.bantu, null), batal: GP.j(o.batal, null), dinilai: GP.j(o.dinilai, {}), dibuat: GP.n(o.dibuat), selesai_t: GP.n(o.selesai_t), server_t: now,
    usaha_status: GP.j(o.usaha_status, {}), butuh_kurir: GP.n(o.butuh_kurir, 1) };
  var tj = GP.set('penugasan');
  x.cari = { tahap: c.tahap || '', mulai: GP.n(c.mulai), ditawari_n: (c.ditawari || []).length, eksklusif_s: tj.eksklusif_menit * 60, rebutan_s: tj.rebutan_menit * 60, rebutan_t: GP.n(c.rebutan_t), diterima_n: (c.diterima || []).length };
  if (me.peran === 'kurir' || me.peran === 'helper') { x.cari.tawar_saya = c.tawar && c.tawar.id === me.id ? { t: c.tawar.t, batas_s: tj.jawab_detik } : null; }
  var items = GP.semua('ItemPesanan', function (i) { return i.pesanan_id === o.id; });
  var usMe = me.peran === 'mitra' ? GP.semua('Usaha', function (s) { return s.pemilik_id === me.id; })[0] : null;
  if (usMe) items = items.filter(function (i) { return i.usaha_id === usMe.id; });
  x.items = items.map(function (i) { return { id: i.id, usaha_id: i.usaha_id, nama: i.nama, satuan: i.satuan, mode: i.mode, takaran: GP.n(i.takaran), nominal: GP.n(i.nominal), qty: GP.n(i.qty), harga: GP.n(i.harga), modal: GP.n(i.modal), opsi: GP.j(i.opsi, []), catatan: i.catatan, aktual: i.aktual === '' ? null : GP.n(i.aktual), modal_aktual: GP.n(i.modal_aktual), status: i.status }; });
  x.usaha = GP.j(o.usaha_ids, []).map(function (id) { var us = GP.ambil('Usaha', id); if (!us) return null; var pu = GP.publikUsaha(us); return { id: us.id, nama: us.nama, tipe: us.tipe, alamat: pu.alamat, lat: pu.lat, lng: pu.lng, hp: aktif && (penumpang || o.kurir_id === me.id) ? (GP.ambil('Pengguna', us.pemilik_id) || {}).hp : '' }; }).filter(Boolean);
  var kurir = GP.j(o.kurir_ids, []); if (!kurir.length && o.kurir_id) kurir = [o.kurir_id];
  x.kurir = kurir.map(function (id) { var k = GP.ambil('Pengguna', id); if (!k) return null; var pk = GP.publikUser(k); pk.sebutan = k.peran === 'kurir' ? (k.armada === 'motor' ? 'Rider Gaspol' : 'Driver Gaspol') : 'Helper Gaspol';
    if (aktif && (penumpang || admin)) { pk.hp = k.hp; pk.lokasi = GP.lokasi.ambil(k.id); } return pk; }).filter(Boolean);
  if (o.pelanggan_id !== me.id) { var pl = GP.ambil('Pengguna', o.pelanggan_id); x.pelanggan = pl ? { id: pl.id, nama: pl.nama, hp: aktif ? pl.hp : '' } : null; }
  if (penumpang || admin) {
    x.pembayaran = GP.semua('Pembayaran', function (b) { return b.pesanan_id === o.id; }).map(function (b) { return { id: b.id, jenis: b.jenis, jumlah: GP.n(b.jumlah), status: b.status, url: b.url, metode: b.metode, simulasi: b.gateway === 'simulasi' }; });
    x.refund = GP.semua('Refund', function (r) { return r.pesanan_id === o.id; }).map(function (r) { return { id: r.id, jumlah: GP.n(r.jumlah), alasan: r.alasan, status: r.status, metode: r.metode }; });
  }
  if (!penumpang && !admin) { delete x.markup; }
  if (usMe) { var st = x.usaha_status[usMe.id] || {}; x.saya = { usaha_id: usMe.id, s: st.s, modal: GP.n(st.modal), komisi: GP.n(st.komisi) }; }
  return x;
};
GP.A['pesan.saya'] = { roles: ['pelanggan'], fn: function (ctx, p) {
  return GP.semua('Pesanan', function (o) { return o.pelanggan_id === ctx.me.id && (!p.aktif || GP.AKTIF(o)); }).sort(function (a, b) { return b.dibuat - a.dibuat; }).slice(0, 50)
    .map(function (o) { return { id: o.id, layanan: o.layanan, status: o.status, status_label: GP.STATUS[o.status], total: GP.n(o.total), dibuat: GP.n(o.dibuat), metode: o.metode,
      judul: o.layanan === 'jalan' ? (GP.j(o.tujuan, {}).alamat || 'Perjalanan') : o.layanan === 'bantu' ? (GP.j(o.bantu, {}).kategori || 'Bantuan') : GP.j(o.usaha_ids, []).map(function (id) { return (GP.ambil('Usaha', id) || {}).nama; }).join(', '),
      perlu_ulasan: o.status === 'selesai' && !Object.keys(GP.j(o.dinilai, {})).length }; });
} };
/* Detail + perawatan malas: tahap penawaran, kedaluwarsa, batas SOP dihitung saat pesanan diperiksa. */
GP.A['pesan.detail'] = { fn: function (ctx, p) {
  var o = GP.harus('Pesanan', p.id, 'Pesanan');
  if (!GP.bolehLihat(o, ctx.me)) throw GP.galat('FORBIDDEN', 'Pesanan ini bukan milik Anda.');
  if (GP.perluRawat(o, GP.env.now())) { GP.env.lock(function () { GP.rawat(GP.ambil('Pesanan', o.id), GP.env.now()); }); o = GP.ambil('Pesanan', o.id); }
  return GP.publikPesanan(o, ctx.me);
} };

/* ---------- Mitra Gaspol: konfirmasi (≤10 menit), timbang, siap dijemput ---------- */
GP.A['pesanan.mitra'] = { roles: ['mitra'], fn: function (ctx, p) {
  var us = GP.usahaSaya(ctx.me), now = GP.env.now();
  var r = GP.semua('Pesanan', function (o) { return GP.j(o.usaha_ids, []).indexOf(us.id) > -1 && o.status !== 'menunggu_bayar'; });
  r.filter(function (o) { return GP.perluRawat(o, now); }).forEach(function (o) { GP.env.lock(function () { GP.rawat(GP.ambil('Pesanan', o.id), now); }); });
  var tab = p.tab || 'baru';
  r = GP.semua('Pesanan', function (o) { if (GP.j(o.usaha_ids, []).indexOf(us.id) < 0 || o.status === 'menunggu_bayar') return false;
    var st = (GP.j(o.usaha_status, {})[us.id] || {}).s;
    if (tab === 'baru') return st === 'baru' && GP.AKTIF(o);
    if (tab === 'proses') return (st === 'diterima' || st === 'siap') && GP.AKTIF(o);
    return !GP.AKTIF(o) || st === 'ditolak'; }).sort(function (a, b) { return b.dibuat - a.dibuat; }).slice(0, 40);
  return r.map(function (o) { return GP.publikPesanan(o, ctx.me); });
} };
GP.A['pesanan.konfirmasi'] = { roles: ['mitra'], tulis: true, fn: function (ctx, p) {
  var us = GP.usahaSaya(ctx.me), o = GP.harus('Pesanan', p.id, 'Pesanan'), now = GP.env.now(), ust = GP.j(o.usaha_status, {});
  if (!ust[us.id] || ust[us.id].s !== 'baru' || ['menunggu_konfirmasi', 'diproses'].indexOf(o.status) < 0) throw GP.galat('VALIDATION', 'Pesanan ini tidak menunggu konfirmasi Anda.');
  var items = GP.semua('ItemPesanan', function (i) { return i.pesanan_id === o.id && i.usaha_id === us.id; });
  var habis = GP.b(p.terima) ? (p.habis || []) : items.map(function (i) { return i.id; });
  if (!GP.b(p.terima) && !GP.s(p.alasan)) throw GP.galat('VALIDATION', 'Menolak hanya boleh karena stok habis. Tulis alasannya.');
  var refund = 0;
  items.forEach(function (i) {
    if (habis.indexOf(i.id) > -1) { GP.env.db.update('ItemPesanan', i.id, { status: 'habis', modal_aktual: 0 }); refund += GP.n(i.modal); }
    else { var pr = GP.ambil('Produk', i.produk_id); if (pr && pr.stok !== '' && pr.stok !== null) { var kurang = i.mode === 'takaran' ? GP.n(i.takaran) * GP.n(i.qty) : (i.mode === 'menu' ? GP.n(i.qty) : 0); if (kurang) GP.env.db.update('Produk', pr.id, { stok: Math.max(0, Math.round((GP.n(pr.stok) - kurang) * 100) / 100) }); } }
  });
  var semuaHabis = habis.length === items.length;
  ust[us.id].s = semuaHabis ? 'ditolak' : 'diterima'; ust[us.id].alasan = GP.s(p.alasan);
  if (refund) { ust[us.id].modal = GP.n(ust[us.id].modal) - refund; var tarif = GP.set('tarif_' + o.layanan); ust[us.id].komisi = Math.round(ust[us.id].modal * GP.n(o.layanan === 'makan' ? (tarif.komisi_tipe || {})[us.tipe] : tarif.komisi_persen, tarif.komisi_persen) / 100); }
  GP.tl(o, semuaHabis ? 'ditolak_mitra' : 'dikonfirmasi', us.nama + (refund ? ' · ' + habis.length + ' item habis' : ''));
  var patch = { usaha_status: ust, timeline: o.timeline };
  if (refund) {
    var markupHabis = GP.n(o.modal) ? GP.bulat500(GP.n(o.markup) * refund / GP.n(o.modal)) : 0;
    patch.modal = GP.n(o.modal) - refund; patch.markup = Math.max(0, GP.n(o.markup) - markupHabis); patch.total = GP.n(o.total) - refund - markupHabis;
    if (o.metode !== 'cod' && GP.n(o.dibayar) > 0) GP.buatRefund(o, refund + markupHabis, 'Stok habis di ' + us.nama);
  }
  GP.ubah('Pesanan', o.id, patch); o = GP.ambil('Pesanan', o.id);
  var semua = GP.j(o.usaha_ids, []).map(function (id) { return ust[id].s; });
  if (semua.every(function (s) { return s === 'ditolak'; })) { GP.batalkan(o, 'sistem', 'Stok habis di semua warung', { tanpaRefund: o.metode === 'cod' || refund > 0 && GP.n(o.dibayar) <= 0, sisaRefund: true }); }
  else if (semua.every(function (s) { return s !== 'baru'; }) && o.status === 'menunggu_konfirmasi') {
    GP.tl(o, 'diproses'); GP.ubah('Pesanan', o.id, { status: 'diproses', cari: GP.cari.awal(now), timeline: o.timeline });
    GP.notif(o.pelanggan_id, 'Pesanan dikonfirmasi', o.id + ' sedang disiapkan. Kami mencarikan rider terdekat.', '/pesanan/' + o.id);
    GP.cari.langkah(GP.ambil('Pesanan', o.id), now);
  }
  return GP.publikPesanan(GP.ambil('Pesanan', o.id), ctx.me);
} };
/* Timbang di lapak (Belanja) lalu tandai siap. Non-tunai: selisih dikembalikan; COD: dibayar sesuai modal riil. */
GP.A['pesanan.siap'] = { roles: ['mitra'], tulis: true, fn: function (ctx, p) {
  var us = GP.usahaSaya(ctx.me), o = GP.harus('Pesanan', p.id, 'Pesanan'), ust = GP.j(o.usaha_status, {});
  if (!ust[us.id] || ust[us.id].s !== 'diterima') throw GP.galat('VALIDATION', 'Pesanan belum dikonfirmasi atau sudah siap.');
  var items = GP.semua('ItemPesanan', function (i) { return i.pesanan_id === o.id && i.usaha_id === us.id && i.status === 'ok'; }), selisih = 0, timbang = {};
  (p.timbang || []).forEach(function (t) { timbang[t.id] = t; });
  if (o.layanan === 'belanja') items.forEach(function (i) {
    var t = timbang[i.id]; if (!t) return;
    var modalAktual = t.modal_aktual !== undefined ? GP.n(t.modal_aktual) : (i.mode === 'takaran' ? Math.round(GP.n(i.harga) * GP.n(t.aktual) * GP.n(i.qty)) : GP.n(i.modal));
    if (o.metode !== 'cod') modalAktual = Math.min(modalAktual, GP.n(i.modal)); else modalAktual = Math.min(modalAktual, Math.round(GP.n(i.modal) * 1.25));
    GP.env.db.update('ItemPesanan', i.id, { aktual: t.aktual !== undefined ? GP.n(t.aktual) : '', modal_aktual: modalAktual });
    selisih += GP.n(i.modal) - modalAktual;
  });
  ust[us.id].s = 'siap'; ust[us.id].modal = GP.n(ust[us.id].modal) - selisih;
  var tarif = GP.set('tarif_' + o.layanan); ust[us.id].komisi = Math.round(ust[us.id].modal * GP.n(o.layanan === 'makan' ? (tarif.komisi_tipe || {})[us.tipe] : tarif.komisi_persen, tarif.komisi_persen) / 100);
  GP.tl(o, 'siap_usaha', us.nama + (selisih ? ' · selisih timbang ' + GP.rp(selisih) : ''));
  var patch = { usaha_status: ust, timeline: o.timeline };
  if (selisih) {
    patch.modal = GP.n(o.modal) - selisih;
    if (o.metode === 'cod') patch.total = GP.n(o.total) - selisih;
    else if (selisih > 0) GP.buatRefund(o, selisih, 'Selisih timbangan ' + us.nama);
  }
  if (GP.j(o.usaha_ids, []).every(function (id) { return ['siap', 'ditolak'].indexOf(ust[id].s) > -1; })) { patch.status = 'siap'; GP.tl(o, 'siap'); patch.timeline = o.timeline; if (o.kurir_id) GP.notif(o.kurir_id, 'Pesanan siap dijemput', o.id + ' sudah siap di ' + us.nama + '.', '/tugas/' + o.id); }
  GP.ubah('Pesanan', o.id, patch);
  return GP.publikPesanan(GP.ambil('Pesanan', o.id), ctx.me);
} };

/* ---------- Kurir/Helper: langkah tugas ---------- */
GP.kurirPesanan = function (ctx, id) {
  var o = GP.harus('Pesanan', id, 'Pesanan'), ids = GP.j(o.kurir_ids, []);
  if (o.kurir_id !== ctx.me.id && ids.indexOf(ctx.me.id) < 0) throw GP.galat('FORBIDDEN', 'Tugas ini bukan milik Anda.');
  if (!GP.AKTIF(o)) throw GP.galat('VALIDATION', 'Tugas sudah ' + (GP.STATUS[o.status] || o.status).toLowerCase() + '.');
  return o;
};
GP.A['kurir.langkah'] = { roles: ['kurir', 'helper'], tulis: true, fn: function (ctx, p) {
  var o = GP.kurirPesanan(ctx, p.id), now = GP.env.now(), l = p.langkah, patch = {};
  if (o.status === 'ditahan') throw GP.galat('VALIDATION', 'Pesanan ditahan menunggu keputusan pelanggan.');
  if (o.layanan === 'belanja' || o.layanan === 'makan') {
    if (l === 'ambil') { if (o.status !== 'siap') throw GP.galat('VALIDATION', 'Pesanan belum siap dijemput dari semua ' + (o.layanan === 'belanja' ? 'warung' : 'usaha') + '.'); patch.status = 'diantar'; GP.tl(o, 'diantar'); GP.notif(o.pelanggan_id, 'Pesanan dalam pengantaran', 'Rider menuju lokasimu.', '/pesanan/' + o.id); }
    else if (l === 'selesai') { if (o.status !== 'diantar') throw GP.galat('VALIDATION', 'Ambil pesanan dulu.'); return GP.selesaikan(o, ctx); }
    else throw GP.galat('VALIDATION', 'Langkah tidak dikenal.');
  } else if (o.layanan === 'jalan') {
    if (l === 'tiba') { patch.status = 'tiba'; GP.tl(o, 'tiba'); GP.notif(o.pelanggan_id, 'Driver sudah tiba', 'Driver menunggu di titik jemput.', '/pesanan/' + o.id); }
    else if (l === 'jemput') { patch.status = 'diantar'; GP.tl(o, 'perjalanan'); }
    else if (l === 'selesai') { if (o.status !== 'diantar') throw GP.galat('VALIDATION', 'Jemput penumpang dulu.'); return GP.selesaikan(o, ctx); }
  } else if (o.layanan === 'bantu') {
    var b = GP.j(o.bantu, {});
    if (l === 'tiba') { if (!p.foto) throw GP.galat('VALIDATION', 'Check-in wajib dengan foto di lokasi.'); b.foto_checkin = GP.env.berkas(p.foto, { nama: 'checkin-' + o.id, publik: true }).url; b.tiba_t = now; patch.bantu = b; patch.status = 'tiba'; GP.tl(o, 'tiba'); GP.notif(o.pelanggan_id, 'Helper sudah tiba', 'Konfirmasi agar timer mulai berjalan.', '/pesanan/' + o.id); }
    else if (l === 'selesai') {
      if (o.status !== 'bekerja') throw GP.galat('VALIDATION', 'Timer belum berjalan.');
      if (!p.foto) throw GP.galat('VALIDATION', 'Unggah foto hasil pekerjaan.');
      b.selesai_t = now; b.foto_hasil = GP.env.berkas(p.foto, { nama: 'hasil-' + o.id, publik: true }).url;
      if (GP.n(p.biaya_barang) > 0) { b.biaya_barang = Math.round(GP.n(p.biaya_barang)); if (p.foto_nota) b.foto_nota = GP.env.berkas(p.foto_nota, { nama: 'nota-' + o.id, publik: true }).url; }
      b.konfirmasi_batas = now + GP.set('tarif_bantu').konfirmasi_menit * 60e3; patch.bantu = b; patch.status = 'konfirmasi_selesai'; GP.tl(o, 'selesai_helper');
      GP.notif(o.pelanggan_id, 'Pekerjaan selesai', 'Konfirmasi dalam ' + GP.set('tarif_bantu').konfirmasi_menit + ' menit, atau dianggap selesai otomatis.', '/pesanan/' + o.id);
    } else throw GP.galat('VALIDATION', 'Langkah tidak dikenal.');
  }
  patch.timeline = o.timeline; GP.ubah('Pesanan', o.id, patch);
  return GP.publikPesanan(GP.ambil('Pesanan', o.id), ctx.me);
} };

/* ---------- Gaspol Bantu: timer di server, perpanjangan, konfirmasi ---------- */
GP.A['bantu.mulai'] = { roles: ['pelanggan'], tulis: true, fn: function (ctx, p) {
  var o = GP.harus('Pesanan', p.id, 'Pesanan'); if (o.pelanggan_id !== ctx.me.id || o.status !== 'tiba' || o.layanan !== 'bantu') throw GP.galat('VALIDATION', 'Helper belum check-in.');
  var b = GP.j(o.bantu, {}); b.mulai_t = GP.env.now(); GP.tl(o, 'timer_mulai');
  GP.ubah('Pesanan', o.id, { status: 'bekerja', bantu: b, timeline: o.timeline });
  GP.j(o.kurir_ids, [o.kurir_id]).forEach(function (k) { GP.notif(k, 'Timer dimulai', 'Pelanggan mengonfirmasi. Selamat bekerja.', '/tugas/' + o.id); });
  return GP.publikPesanan(GP.ambil('Pesanan', o.id), ctx.me);
} };
GP.A['bantu.perpanjang'] = { roles: ['pelanggan'], tulis: true, fn: function (ctx, p) {
  var o = GP.harus('Pesanan', p.id, 'Pesanan'); if (o.pelanggan_id !== ctx.me.id || ['bekerja', 'tiba', 'menuju_jemput'].indexOf(o.status) < 0) throw GP.galat('VALIDATION', 'Perpanjangan hanya saat pekerjaan berjalan.');
  var menit = Math.max(15, Math.min(240, GP.n(p.menit, 30))), b = GP.j(o.bantu, {});
  b.perpanjang = (b.perpanjang || []).concat([{ menit: menit, t: GP.env.now() }]); b.menit_estimasi = GP.n(b.menit_estimasi) + menit;
  GP.tl(o, 'perpanjang', menit + ' menit'); GP.ubah('Pesanan', o.id, { bantu: b, timeline: o.timeline });
  GP.j(o.kurir_ids, [o.kurir_id]).forEach(function (k) { GP.notif(k, 'Durasi diperpanjang', 'Pelanggan menambah ' + menit + ' menit.', '/tugas/' + o.id); });
  return GP.publikPesanan(GP.ambil('Pesanan', o.id), ctx.me);
} };
GP.A['bantu.konfirmasi'] = { roles: ['pelanggan'], tulis: true, fn: function (ctx, p) {
  var o = GP.harus('Pesanan', p.id, 'Pesanan'); if (o.pelanggan_id !== ctx.me.id || o.status !== 'konfirmasi_selesai') throw GP.galat('VALIDATION', 'Belum ada pekerjaan yang menunggu konfirmasi.');
  if (GP.b(p.keluhan)) { GP.buatTiket(ctx.me, { pesanan_id: o.id, kategori: 'Gaspol Bantu', judul: 'Keluhan hasil pekerjaan ' + o.id, isi: GP.s(p.isi) || 'Hasil pekerjaan belum sesuai.' }); var b = GP.j(o.bantu, {}); b.konfirmasi_batas = 0; b.keluhan = true; GP.ubah('Pesanan', o.id, { bantu: b }); return GP.publikPesanan(GP.ambil('Pesanan', o.id), ctx.me); }
  return GP.selesaikan(o, ctx);
} };

/* ---------- Penyelesaian & pembagian pendapatan (Buku Pendapatan) ---------- */
GP.selesaikan = function (o, ctx) {
  var now = GP.env.now(), tunai = o.metode === 'cod', kurir = GP.j(o.kurir_ids, []); if (!kurir.length && o.kurir_id) kurir = [o.kurir_id];
  var patch = { status: 'selesai', selesai_t: now }, untung = 0, catatan = '';
  if (o.layanan === 'belanja' || o.layanan === 'makan') {
    var ust = GP.j(o.usaha_status, {}), modal = 0, komisi = 0;
    GP.j(o.usaha_ids, []).forEach(function (uid) {
      var s = ust[uid]; if (!s || s.s === 'ditolak') return; var us = GP.ambil('Usaha', uid);
      modal += GP.n(s.modal); komisi += GP.n(s.komisi);
      if (tunai) GP.mutasi(us.pemilik_id, 'komisi_tunai', -GP.n(s.komisi), o.id, 'Komisi pesanan tunai ' + o.id);
      else GP.mutasi(us.pemilik_id, 'pendapatan', GP.n(s.modal) - GP.n(s.komisi), o.id, 'Penjualan ' + o.id + ' (setelah komisi ' + GP.rp(s.komisi) + ')');
      GP.env.db.update('Usaha', uid, { terjual: GP.n(us.terjual) + 1 }); GP.tambahPoin(us.pemilik_id, 10);
    });
    GP.semua('ItemPesanan', function (i) { return i.pesanan_id === o.id && i.status === 'ok'; }).forEach(function (i) { var pr = GP.ambil('Produk', i.produk_id); if (pr) GP.env.db.update('Produk', pr.id, { terjual: GP.n(pr.terjual) + GP.n(i.qty) }); });
    var ongkir = GP.n(o.ongkir) + GP.n(o.tambahan), platform = GP.n(o.markup) + GP.n(o.biaya_layanan) - GP.n(o.diskon);
    if (tunai) GP.mutasi(kurir[0], 'komisi_tunai', -platform, o.id, 'Setoran biaya layanan pesanan tunai ' + o.id);
    else GP.mutasi(kurir[0], 'pendapatan', ongkir, o.id, 'Ongkir ' + o.id);
    patch.modal = modal; patch.komisi = komisi; untung = platform + komisi;
    if (tunai) patch.total = modal + GP.n(o.markup) + ongkir + GP.n(o.biaya_layanan) - GP.n(o.diskon);
  } else if (o.layanan === 'jalan') {
    var tarif = GP.n(o.ongkir) + GP.n(o.tambahan), k = GP.n(o.komisi);
    if (tunai) GP.mutasi(kurir[0], 'komisi_tunai', -(k + GP.n(o.biaya_layanan) - GP.n(o.diskon)), o.id, 'Komisi perjalanan tunai ' + o.id);
    else GP.mutasi(kurir[0], 'pendapatan', tarif - k, o.id, 'Perjalanan ' + o.id + ' (setelah komisi ' + GP.rp(k) + ')');
    untung = k + GP.n(o.biaya_layanan) - GP.n(o.diskon);
  } else if (o.layanan === 'bantu') {
    var t = GP.set('tarif_bantu'), b = GP.j(o.bantu, {}), menitNyata = b.mulai_t ? Math.round((GP.n(b.selesai_t || now) - GP.n(b.mulai_t)) / 60000) : GP.n(b.menit_estimasi);
    var menit = GP.menitTagih(menitNyata, t), jasa = GP.jasaBantu(GP.n(b.tarif_jam), menit, GP.n(b.helper_n, 1), GP.n(b.mulai_t || b.waktu), b.mendesak, t).jasa;
    var komisiB = GP.komisiTerbatas(jasa, GP.n(b.komisi_persen, t.komisi_persen), t.komisi_maks, GP.n(o.biaya_layanan));
    var perjalanan = GP.n(o.ongkir), barang = GP.n(b.biaya_barang), totalAkhir = jasa + perjalanan + GP.n(o.biaya_layanan) + barang + GP.n(o.tambahan) - GP.n(o.diskon);
    b.menit_nyata = menitNyata; b.menit_tagih = menit; b.jasa_akhir = jasa; patch.bantu = b; patch.modal = jasa; patch.komisi = komisiB; patch.total = totalAkhir;
    var bagi = Math.max(1, kurir.length);
    kurir.forEach(function (kid, i) {
      if (tunai) GP.mutasi(kid, 'komisi_tunai', -Math.round((komisiB + GP.n(o.biaya_layanan) - GP.n(o.diskon)) / bagi), o.id, 'Komisi pekerjaan tunai ' + o.id);
      else GP.mutasi(kid, 'pendapatan', Math.round((jasa - komisiB + perjalanan + GP.n(o.tambahan)) / bagi) + (i === 0 ? barang : 0), o.id, 'Jasa ' + menit + ' menit ' + o.id + (barang && i === 0 ? ' + ganti biaya barang' : ''));
    });
    if (!tunai) {
      var selisih = GP.n(o.dibayar) - totalAkhir;
      if (selisih > 0) GP.buatRefund(o, selisih, 'Selisih durasi Gaspol Bantu (' + menit + ' menit ditagih)');
      else if (selisih < 0) { var pb = GP.buatPembayaran(o, 'tambahan', -selisih, 'qris'); patch.status_bayar = 'Kurang'; catatan = 'Kekurangan ' + GP.rp(-selisih) + ' ditagih lewat tautan pembayaran.'; GP.notif(o.pelanggan_id, 'Tagihan kekurangan', 'Durasi lebih lama dari estimasi. Bayar ' + GP.rp(-selisih) + '.', '/bayar/' + pb.id); }
    }
    untung = komisiB + GP.n(o.biaya_layanan) - GP.n(o.diskon);
  }
  patch.untung = untung; GP.tl(o, 'selesai', catatan); patch.timeline = o.timeline;
  GP.ubah('Pesanan', o.id, patch);
  kurir.forEach(function (kid) { GP.env.db.update('Pengguna', kid, { tugas_id: '', idle_sejak: now }); GP.tambahPoin(kid, 10); GP.cekSetoran(kid); });
  GP.tambahPoin(o.pelanggan_id, 5);
  GP.notif(o.pelanggan_id, 'Pesanan selesai', o.id + ' selesai. Beri ulasan untuk membantu mitra.', '/ulasan/' + o.id, { wa: true, event: 'PESANAN_SELESAI', ref: o.id });
  return GP.publikPesanan(GP.ambil('Pesanan', o.id), ctx && ctx.me ? ctx.me : { id: '', peran: 'admin' });
};

/* ---------- Pembatalan & batas harian ---------- */
GP.batalkan = function (o, oleh, alasan, opsi) {
  opsi = opsi || {}; var now = GP.env.now();
  if (!GP.AKTIF(o)) throw GP.galat('VALIDATION', 'Pesanan sudah ' + GP.STATUS[o.status].toLowerCase() + '.');
  var refund = 0;
  if (!opsi.tanpaRefund && o.metode !== 'cod') {
    var sudah = GP.semua('Refund', function (r) { return r.pesanan_id === o.id; }).reduce(function (s, r) { return s + GP.n(r.jumlah); }, 0);
    refund = Math.max(0, GP.n(o.dibayar) - sudah - GP.n(opsi.biaya));
    if (refund > 0) GP.buatRefund(o, refund, 'Pembatalan: ' + alasan);
  }
  if (GP.n(opsi.biaya) > 0 && (o.kurir_id || GP.j(o.kurir_ids, []).length)) { var ks = GP.j(o.kurir_ids, []); if (!ks.length) ks = [o.kurir_id]; if (o.metode !== 'cod') GP.mutasi(ks[0], 'pendapatan', GP.n(opsi.biaya), o.id, 'Kompensasi pembatalan ' + o.id); }
  GP.semua('ItemPesanan', function (i) { return i.pesanan_id === o.id && i.status === 'ok'; }).forEach(function (i) {
    var ust = GP.j(o.usaha_status, {})[i.usaha_id]; if (!ust || ust.s === 'baru') return;
    var pr = GP.ambil('Produk', i.produk_id); if (pr && pr.stok !== '' && pr.stok !== null) { var balik = i.mode === 'takaran' ? GP.n(i.takaran) * GP.n(i.qty) : (i.mode === 'menu' ? GP.n(i.qty) : 0); GP.env.db.update('Produk', pr.id, { stok: Math.round((GP.n(pr.stok) + balik) * 100) / 100 }); }
  });
  if (o.voucher_id) GP.env.db.update('Voucher', o.voucher_id, { terpakai: false });
  GP.semua('Pembayaran', function (b) { return b.pesanan_id === o.id && b.status === 'Menunggu'; }).forEach(function (b) { GP.env.db.update('Pembayaran', b.id, { status: 'Batal' }); });
  var ks2 = GP.j(o.kurir_ids, []); if (o.kurir_id && ks2.indexOf(o.kurir_id) < 0) ks2.push(o.kurir_id);
  ks2.forEach(function (k) { GP.env.db.update('Pengguna', k, { tugas_id: '', idle_sejak: now }); GP.notif(k, 'Pesanan dibatalkan', o.id + ': ' + alasan, '/'); });
  GP.tl(o, 'batal', alasan);
  GP.ubah('Pesanan', o.id, { status: 'batal', batal: { oleh: oleh, alasan: alasan, t: now, refund: refund }, timeline: o.timeline, status_bayar: refund ? 'Refund' : o.status_bayar });
  GP.notif(o.pelanggan_id, 'Pesanan dibatalkan', o.id + ': ' + alasan + (refund ? '. Dana ' + GP.rp(refund) + ' dikembalikan ke metode bayar asal.' : ''), '/pesanan/' + o.id);
  GP.j(o.usaha_ids, []).forEach(function (uid) { var us = GP.ambil('Usaha', uid); if (us) GP.notif(us.pemilik_id, 'Pesanan dibatalkan', o.id + ': ' + alasan, '/'); });
  return GP.ambil('Pesanan', o.id);
};
GP.catatBatal = function (uid, peran, o, alasan, sah, foto) {
  var now = GP.env.now(), hari = GP.hariOps(now);
  GP.tambah('Pembatalan', { id: GP.id('BTL'), pesanan_id: o.id, pengguna_id: uid, peran: peran, alasan: alasan, hari: hari, sah: sah || 'Menunggu', foto: foto || '', diputus_oleh: '', dibuat: now });
  if (sah === 'Sah' || sah === 'Otomatis') return;
  GP.cekSuspendBatal(uid);
};
GP.cekSuspendBatal = function (uid) {
  var now = GP.env.now(), hari = GP.hariOps(now), umum = GP.set('umum');
  var n = GP.semua('Pembatalan', function (b) { return b.pengguna_id === uid && b.hari === hari && b.sah !== 'Sah' && b.sah !== 'Otomatis'; }).length;
  var u = GP.ambil('Pengguna', uid); if (!u) return n;
  if (n >= GP.n(umum.batal_maks)) {
    if (GP.n(u.suspend_sampai) <= now) {
      var sampai = GP.n(umum.suspend_jam) > 0 ? now + GP.n(umum.suspend_jam) * 3600e3 : GP.resetBerikut(now);
      GP.ubah('Pengguna', uid, { suspend_sampai: sampai, suspend_alasan: n + ' kali pembatalan hari ini', online: false });
      GP.notif(uid, 'Akun disuspend sementara', n + ' kali pembatalan hari ini. Suspend berakhir ' + GP.tgl(sampai) + ' ' + GP.jam(sampai) + ' WITA. Ajukan banding lewat tiket bila ada kekeliruan.', '/bantuan');
    }
  } else if (n === GP.n(umum.batal_maks) - 1) GP.notif(uid, 'Peringatan pembatalan', 'Ini pembatalan ke-' + n + ' hari ini. Satu kali lagi akun akan disuspend otomatis.', '/');
  return n;
};
GP.A['pesan.batal'] = { roles: ['pelanggan'], tulis: true, fn: function (ctx, p) {
  var o = GP.harus('Pesanan', p.id, 'Pesanan'), now = GP.env.now(), alasan = GP.s(p.alasan) || 'Dibatalkan pelanggan';
  if (o.pelanggan_id !== ctx.me.id) throw GP.galat('FORBIDDEN', 'Bukan pesanan Anda.');
  var st = o.status, c = GP.j(o.cari, {}), punyaKurir = o.kurir_id || GP.j(o.kurir_ids, []).length;
  if (st === 'menunggu_bayar') { GP.batalkan(o, 'pelanggan', alasan, { tanpaRefund: true }); return { batal: true }; }
  if (st === 'menunggu_konfirmasi') {
    var tanpaRespons = now > GP.n(o.batas_konfirmasi);
    GP.batalkan(o, 'pelanggan', tanpaRespons ? 'Mitra tidak merespons' : alasan);
    if (!tanpaRespons) GP.catatBatal(ctx.me.id, 'pelanggan', o, alasan, 'Menunggu');
    return { batal: true };
  }
  if (st === 'mencari' || st === 'tidak_ada_mitra' || st === 'terjadwal' || c.tahap === 'habis') { GP.batalkan(o, 'pelanggan', alasan); if (st !== 'tidak_ada_mitra' && c.tahap !== 'habis') GP.catatBatal(ctx.me.id, 'pelanggan', o, alasan, 'Menunggu'); return { batal: true }; }
  if ((o.layanan === 'jalan' || o.layanan === 'bantu') && (st === 'menuju_jemput' || st === 'tiba') && punyaKurir) {
    var biaya = GP.n(GP.set(o.layanan === 'jalan' ? 'tarif_jalan' : 'tarif_bantu').batal_biaya);
    GP.batalkan(o, 'pelanggan', alasan + ' (biaya pembatalan ' + GP.rp(biaya) + ')', { biaya: biaya });
    GP.catatBatal(ctx.me.id, 'pelanggan', o, alasan, 'Menunggu');
    return { batal: true, biaya: biaya };
  }
  if (['diproses', 'siap'].indexOf(st) > -1) {
    if (GP.semua('Pembatalan', function (b) { return b.pesanan_id === o.id && b.sah === 'Menunggu' && b.peran === 'pelanggan_minta'; }).length) throw GP.galat('VALIDATION', 'Permintaan pembatalan sudah dikirim. Tunggu keputusan admin.');
    GP.tambah('Pembatalan', { id: GP.id('BTL'), pesanan_id: o.id, pengguna_id: ctx.me.id, peran: 'pelanggan_minta', alasan: alasan, hari: GP.hariOps(now), sah: 'Menunggu', foto: '', diputus_oleh: '', dibuat: now });
    GP.notifAdmin('Permintaan pembatalan', o.id + ' sudah dikonfirmasi mitra. Pelanggan minta batal: ' + alasan, '/admin/pembatalan');
    return { batal: false, menunggu_admin: true };
  }
  throw GP.galat('VALIDATION', 'Pesanan sudah dalam pengantaran/pengerjaan. Pembatalan hanya lewat admin (buat tiket).');
} };
GP.A['kurir.batal'] = { roles: ['kurir', 'helper'], tulis: true, fn: function (ctx, p) {
  var o = GP.kurirPesanan(ctx, p.id), alasan = GP.s(p.alasan); if (!alasan) throw GP.galat('VALIDATION', 'Tulis alasan pembatalan.');
  if (['diantar', 'bekerja', 'konfirmasi_selesai'].indexOf(o.status) > -1) throw GP.galat('VALIDATION', 'Tidak bisa membatalkan saat pengantaran/pengerjaan. Gunakan "Tidak sesuai SOP" atau hubungi admin.');
  GP.lepasKurir(o, ctx.me.id, 'Mitra membatalkan: ' + alasan);
  GP.catatBatal(ctx.me.id, ctx.me.peran, o, alasan, 'Menunggu');
  return { ok: true };
} };
GP.lepasKurir = function (o, uid, ket) {
  var now = GP.env.now(), ks = GP.j(o.kurir_ids, []).filter(function (x) { return x !== uid; }), c = GP.j(o.cari, {});
  c = GP.cari.awal(now, (c.kecuali || []).concat([uid])); c.diterima = ks;
  GP.env.db.update('Pengguna', uid, { tugas_id: '', idle_sejak: now });
  var patch = { kurir_ids: ks, kurir_id: ks[0] || '', cari: c };
  if (o.layanan === 'jalan' || o.layanan === 'bantu') patch.status = ks.length >= GP.n(o.butuh_kurir, 1) ? o.status : 'mencari';
  GP.tl(o, 'cari_ulang', ket); patch.timeline = o.timeline;
  GP.ubah('Pesanan', o.id, patch);
  GP.notif(o.pelanggan_id, 'Mencari mitra pengganti', ket, '/pesanan/' + o.id);
  GP.cari.langkah(GP.ambil('Pesanan', o.id), now);
};

/* ---------- Tidak sesuai SOP: rider melapor + foto → pesanan Ditahan → pelanggan memilih ---------- */
GP.A['kurir.sop'] = { roles: ['kurir'], tulis: true, fn: function (ctx, p) {
  var o = GP.kurirPesanan(ctx, p.id), now = GP.env.now();
  if (!GP.s(p.alasan)) throw GP.galat('VALIDATION', 'Pilih alasan.'); if (!p.foto) throw GP.galat('VALIDATION', 'Foto bukti wajib diunggah.');
  var foto = GP.env.berkas(p.foto, { nama: 'sop-' + o.id, publik: true }).url;
  var sop = { alasan: p.alasan, ket: GP.s(p.ket), foto: foto, oleh: ctx.me.id, t: now, batas: now + GP.set('umum').sop_respon_menit * 60e3, status_sebelum: o.status, pilihan: '', sah: 'Menunggu' };
  GP.tl(o, 'ditahan', p.alasan);
  GP.ubah('Pesanan', o.id, { status: 'ditahan', sop: sop, timeline: o.timeline });
  GP.notif(o.pelanggan_id, 'Kendala SOP pesanan ' + o.id, 'Rider melaporkan: ' + p.alasan + '. Pilih ganti armada, tambah biaya, atau batalkan dalam ' + GP.set('umum').sop_respon_menit + ' menit.', '/pesanan/' + o.id, { wa: true, event: 'SOP', ref: o.id });
  GP.notifAdmin('Laporan SOP', o.id + ': ' + p.alasan, '/admin/pembatalan');
  return GP.publikPesanan(GP.ambil('Pesanan', o.id), ctx.me);
} };
GP.A['pesan.sopPilih'] = { roles: ['pelanggan'], tulis: true, fn: function (ctx, p) {
  var o = GP.harus('Pesanan', p.id, 'Pesanan'), now = GP.env.now(); if (o.pelanggan_id !== ctx.me.id || o.status !== 'ditahan') throw GP.galat('VALIDATION', 'Pesanan tidak sedang ditahan.');
  var sop = GP.j(o.sop, {}), t = GP.set('tarif_' + o.layanan), kurirLama = o.kurir_id;
  sop.pilihan = p.pilihan; sop.dipilih_t = now;
  if (p.pilihan === 'batal') { GP.ubah('Pesanan', o.id, { sop: sop }); GP.batalkan(GP.ambil('Pesanan', o.id), 'pelanggan', 'Kendala SOP: ' + sop.alasan); return GP.publikPesanan(GP.ambil('Pesanan', o.id), ctx.me); }
  var ukuranBaru = p.pilihan === 'ganti_armada' ? 'sangat_besar' : GP.ukuranNaik(o.ukuran), armadaBaru = GP.infoUkuran(ukuranBaru).armada;
  var nUsaha = GP.j(o.usaha_ids, []).length, ongkirBaru = t.ongkir_dasar ? GP.ongkir(t, GP.n(o.jarak), nUsaha, ukuranBaru, armadaBaru) : GP.n(o.ongkir), selisih = Math.max(0, ongkirBaru - GP.n(o.ongkir));
  var patch = { sop: sop, ukuran: ukuranBaru, armada: armadaBaru, ongkir: ongkirBaru, total: GP.n(o.total) + selisih };
  GP.tl(o, 'sop_' + p.pilihan, '+' + GP.rp(selisih)); patch.timeline = o.timeline;
  if (p.pilihan === 'ganti_armada' && armadaBaru !== 'motor') {
    patch.status = sop.status_sebelum === 'diantar' ? 'siap' : sop.status_sebelum; patch.kurir_id = ''; patch.kurir_ids = []; patch.cari = GP.cari.awal(now, [kurirLama]);
    if (kurirLama) { GP.env.db.update('Pengguna', kurirLama, { tugas_id: '' }); GP.tambah('Pembatalan', { id: GP.id('BTL'), pesanan_id: o.id, pengguna_id: kurirLama, peran: 'kurir', alasan: 'SOP: ' + sop.alasan, hari: GP.hariOps(now), sah: 'Menunggu', foto: sop.foto, diputus_oleh: '', dibuat: now }); }
  } else patch.status = sop.status_sebelum;
  GP.ubah('Pesanan', o.id, patch);
  if (selisih > 0 && o.metode !== 'cod') GP.buatPembayaran(GP.ambil('Pesanan', o.id), 'tambahan', selisih, 'qris');
  if (patch.cari) GP.cari.langkah(GP.ambil('Pesanan', o.id), now);
  if (kurirLama && p.pilihan !== 'ganti_armada') GP.notif(kurirLama, 'Pelanggan memilih tambah biaya', 'Lanjutkan pengantaran ' + o.id + ' (ongkir baru ' + GP.rp(ongkirBaru) + ').', '/tugas/' + o.id);
  return GP.publikPesanan(GP.ambil('Pesanan', o.id), ctx.me);
} };
/* Pilihan saat tidak ada mitra: tunggu lagi, tambah tip, ganti armada. */
GP.A['pesan.cariUlang'] = { roles: ['pelanggan'], tulis: true, fn: function (ctx, p) {
  var o = GP.harus('Pesanan', p.id, 'Pesanan'), now = GP.env.now(), c = GP.j(o.cari, {});
  if (o.pelanggan_id !== ctx.me.id || (o.status !== 'tidak_ada_mitra' && c.tahap !== 'habis')) throw GP.galat('VALIDATION', 'Pencarian masih berjalan.');
  var patch = { cari: GP.cari.awal(now, c.kecuali || []) }, tip = Math.max(0, Math.round(GP.n(p.tip)));
  if (o.layanan === 'jalan' || o.layanan === 'bantu') patch.status = 'mencari';
  if (tip) { patch.tambahan = GP.n(o.tambahan) + tip; patch.total = GP.n(o.total) + tip; }
  if (p.armada && p.armada !== o.armada && o.layanan === 'jalan') { var t = GP.set('tarif_jalan'), baru = GP.tarifJalan(t, p.armada, GP.n(o.jarak)); patch.armada = p.armada; patch.total = GP.n(patch.total || o.total) - GP.n(o.ongkir) + baru; patch.ongkir = baru; patch.komisi = GP.komisiTerbatas(baru, t.komisi_persen, t.komisi_maks, o.biaya_layanan); tip += baru - GP.n(o.ongkir); }
  if (p.armada === 'mobil' && (o.layanan === 'belanja' || o.layanan === 'makan')) { var tt = GP.set('tarif_' + o.layanan), ob = GP.ongkir(tt, GP.n(o.jarak), GP.j(o.usaha_ids, []).length, 'sangat_besar', 'mobil'); tip += ob - GP.n(o.ongkir); patch.ongkir = ob; patch.armada = 'mobil'; patch.ukuran = 'sangat_besar'; patch.total = GP.n(patch.total || o.total) + ob - GP.n(o.ongkir); }
  GP.tl(o, 'cari_ulang', p.armada ? 'Ganti ke ' + p.armada : tip ? 'Tambah tip ' + GP.rp(tip) : 'Tunggu lagi'); patch.timeline = o.timeline;
  GP.ubah('Pesanan', o.id, patch);
  if (tip > 0 && o.metode !== 'cod') GP.buatPembayaran(GP.ambil('Pesanan', o.id), 'tambahan', tip, 'qris');
  GP.cari.langkah(GP.ambil('Pesanan', o.id), now);
  return GP.publikPesanan(GP.ambil('Pesanan', o.id), ctx.me);
} };

/* ---------- Perawatan malas (dipanggil saat pesanan diperiksa & oleh pemicu 1 menit) ---------- */
GP.perluRawat = function (o, now) {
  if (!GP.AKTIF(o)) return false;
  if (o.status === 'menunggu_bayar') return GP.semua('Pembayaran', function (b) { return b.pesanan_id === o.id && b.status === 'Menunggu' && GP.n(b.kedaluwarsa) < now; }).length > 0;
  if (o.status === 'ditahan') return GP.n(GP.j(o.sop, {}).batas) < now;
  if (o.status === 'konfirmasi_selesai') { var b = GP.j(o.bantu, {}); return GP.n(b.konfirmasi_batas) > 0 && GP.n(b.konfirmasi_batas) < now; }
  if (o.status === 'terjadwal') return GP.n(GP.j(o.bantu, {}).waktu) - 15 * 60e3 < now;
  return GP.cari.perlu(o, now);
};
GP.rawat = function (o, now) {
  if (!o || !GP.perluRawat(o, now)) return false;
  if (o.status === 'menunggu_bayar') { GP.batalkan(o, 'sistem', 'Pembayaran kedaluwarsa', { tanpaRefund: true }); return true; }
  if (o.status === 'ditahan') { GP.batalkan(o, 'sistem', 'Pelanggan tidak merespons kendala SOP dalam ' + GP.set('umum').sop_respon_menit + ' menit'); return true; }
  if (o.status === 'konfirmasi_selesai') { GP.selesaikan(o, null); return true; }
  if (o.status === 'terjadwal') { GP.tl(o, 'mulai_cari'); GP.ubah('Pesanan', o.id, { status: 'mencari', cari: GP.cari.awal(now), timeline: o.timeline }); GP.cari.langkah(GP.ambil('Pesanan', o.id), now); return true; }
  return GP.cari.langkah(o, now);
};
GP.pemeliharaan = function (now) {
  now = now || GP.env.now(); var n = 0;
  GP.semua('Pesanan', function (o) { return GP.AKTIF(o); }).forEach(function (o) { if (GP.rawat(GP.ambil('Pesanan', o.id), now)) n++; });
  GP.semua('Peluncuran', function (p) { return GP.n(p.jadwal) > 0 && GP.n(p.jadwal) <= now && p.status !== 'aktif'; }).forEach(function (p) { GP.bukaLayanan(p, { me: null }, 'aktif'); n++; });
  return n;
};

/* ---------- Struk & QR verifikasi ber-HMAC ---------- */
GP.kodeStruk = function (id) { return id + '.' + GP.env.hmac('struk:' + id).slice(0, 10); };
GP.A['struk.data'] = { fn: function (ctx, p) {
  var o = GP.harus('Pesanan', p.id, 'Pesanan'); if (!GP.bolehLihat(o, ctx.me)) throw GP.galat('FORBIDDEN', 'Bukan pesanan Anda.');
  var x = GP.publikPesanan(o, ctx.me), us = ctx.me.peran === 'mitra' ? GP.usahaSaya(ctx.me) : null;
  return { pesanan: x, kode: GP.kodeStruk(o.id), app: GP.set('umum').nama, usaha: us ? { nama: us.nama, alamat: us.alamat, template: us.template_nota || '', hp: ctx.me.hp } : null, cetak_ke: GP.n(o.struk_n) };
} };
GP.A['struk.cetak'] = { tulis: true, fn: function (ctx, p) { var o = GP.harus('Pesanan', p.id, 'Pesanan'); if (!GP.bolehLihat(o, ctx.me)) throw GP.galat('FORBIDDEN', 'Bukan pesanan Anda.'); GP.env.db.update('Pesanan', o.id, { struk_n: GP.n(o.struk_n) + 1 }); GP.log(ctx, 'CETAK', o.id, (p.jenis || 'struk') + ' ke-' + (GP.n(o.struk_n) + 1)); return true; } };
GP.A['verif.struk'] = { publik: true, fn: function (ctx, p) {
  var k = String(p.kode || ''), id = k.split('.')[0];
  if (!id || !GP.samaAman(GP.kodeStruk(id), k)) return { asli: false };
  var o = GP.ambil('Pesanan', id); if (!o) return { asli: false };
  var pl = GP.ambil('Pengguna', o.pelanggan_id), nm = pl ? String(pl.nama).split(' ').map(function (w) { return w[0] + '***'; }).join(' ') : '';
  return { asli: true, id: o.id, layanan: GP.LAYANAN[o.layanan].nama, total: GP.n(o.total), status: GP.STATUS[o.status], tanggal: GP.tgl(o.dibuat) + ' ' + GP.jam(o.dibuat), pelanggan: nm };
} };

/* ===== 35-penugasan.js ===== */
/* =====================================================================
 * Logika_Penugasan (PRD 5.17) — Tahap 1: penawaran eksklusif ke satu
 * mitra terdekat (maks. 3 menit, tiap mitra 60 detik menjawab), lalu
 * Tahap 2: Mode Rebutan (siapa cepat menekan Ambil). Kecepatan
 * berkendara tidak pernah dinilai.
 * ===================================================================== */
var GP = GP || {};
GP.A = GP.A || {};

GP.cari = {
  awal: function (now, kecuali) { return { tahap: 'eksklusif', mulai: now, tawar: null, ditawari: [], tolak: [], diterima: [], kecuali: kecuali || [], rebutan_t: 0, habis_t: 0 }; },
  /* Titik acuan jarak: usaha pertama (Belanja/Makan), titik jemput (Jalan), lokasi pekerjaan (Bantu). */
  acuan: function (o) {
    if (o.layanan === 'belanja' || o.layanan === 'makan') { var us = GP.ambil('Usaha', GP.j(o.usaha_ids, [])[0]); if (us) { var pu = GP.publikUsaha(us); return { lat: pu.lat, lng: pu.lng }; } }
    var j = GP.j(o.jemput, {}); return { lat: GP.n(j.lat), lng: GP.n(j.lng) };
  },
  /* Syarat mitra layak (PRD 5.17 tahap 1 butir 2). */
  layak: function (u, o, now, cfg) {
    var hari = GP.hariOps(now);
    if (o.layanan === 'bantu') { if (u.peran === 'kurir' && !GP.b(u.bantu_aktif)) return false; if (u.peran !== 'helper' && u.peran !== 'kurir') return false;
      var kb = GP.j(o.bantu, {}).kategori_id; if (GP.j(u.kategori_bantu, []).indexOf(kb) < 0) return false; }
    else if (u.peran !== 'kurir') return false;
    if (u.status !== 'Aktif' || !GP.b(u.online) || u.online_hari !== hari) return false;
    if (GP.fitur('wajah_wajib') && u.verif_hari !== hari) return false;
    if (GP.n(u.istirahat_sampai) > now || GP.n(u.suspend_sampai) > now || GP.b(u.setor_blokir)) return false;
    if (u.tugas_id) { var t = GP.ambil('Pesanan', u.tugas_id); if (t && GP.AKTIF(t)) return false; }
    if (o.layanan === 'jalan' && (o.armada === 'motor') !== (u.armada === 'motor')) return false;
    if ((o.layanan === 'belanja' || o.layanan === 'makan')) {
      var butuh = GP.infoUkuran(o.ukuran).armada;
      if (butuh !== 'motor' && u.armada === 'motor') return false;
      if (u.armada === 'motor' && GP.urutUkuran(o.ukuran) > GP.urutUkuran(u.kapasitas || 'sedang')) return false;
      if (o.metode === 'cod' && o.layanan === 'belanja' && GP.n(u.talangan) < GP.n(o.modal)) return false;   // rider menalangi modal belanja
    }
    return true;
  },
  kandidat: function (o, now, radius, kecuali) {
    var cfg = GP.set('penugasan'), a = GP.cari.acuan(o), out = [];
    GP.semua('Pengguna', function (u) { return (u.peran === 'kurir' || u.peran === 'helper') && (kecuali || []).indexOf(u.id) < 0; }).forEach(function (u) {
      if (!GP.cari.layak(u, o, now, cfg)) return;
      var lok = GP.lokasi.ambil(u.id);
      if (!lok || (!(GP.env.demo && GP.b(u.bot)) && now - GP.n(lok.t) > cfg.lokasi_detik * 1000)) return;   // lokasi tidak lebih lama dari 2 menit
      var d = GP.jarak(a.lat, a.lng, lok.lat, lok.lng); if (d > radius) return;
      out.push({ id: u.id, jarak: d, idle: GP.n(u.idle_sejak) || now });
    });
    var sel = cfg.selisih_m / 1000;   // selisih jarak sangat kecil → yang lebih lama menunggu didahulukan
    out.sort(function (x, y) { return Math.abs(x.jarak - y.jarak) <= sel ? x.idle - y.idle : x.jarak - y.jarak; });
    return out;
  },
  radius: function (c, now) { var cfg = GP.set('penugasan'); if (c.tahap !== 'rebutan') return cfg.radius_km; return Math.min(cfg.perluas_maks_km, cfg.radius_km + cfg.perluas_km * Math.floor((now - GP.n(c.rebutan_t)) / 60000)); },
  sedangCari: function (o) {
    if (!GP.AKTIF(o) || o.status === 'ditahan') return false;
    var c = GP.j(o.cari, {}); if (!c.tahap || c.tahap === 'selesai' || c.tahap === 'habis') return false;
    return (c.diterima || []).length < GP.n(o.butuh_kurir, 1);
  },
  perlu: function (o, now) {
    if (!GP.cari.sedangCari(o)) return false;
    var c = GP.j(o.cari, {}), cfg = GP.set('penugasan');
    if (c.tahap === 'eksklusif') return (!c.tawar && now - GP.n(c.cek_t) >= 8000) || (c.tawar && now - GP.n(c.tawar.t) >= cfg.jawab_detik * 1000) || now - GP.n(c.mulai) >= cfg.eksklusif_menit * 60e3;
    if (c.tahap === 'rebutan') return now - GP.n(c.rebutan_t) >= cfg.rebutan_menit * 60e3;
    return false;
  },
  /* Majukan pencarian sesuai waktu. Mengembalikan true bila ada perubahan. */
  langkah: function (o, now) {
    if (!o || !GP.cari.sedangCari(o)) return false;
    var c = GP.j(o.cari, {}), cfg = GP.set('penugasan'), ubah = false;
    if (c.tahap === 'eksklusif') {
      if (c.tawar && now - GP.n(c.tawar.t) < cfg.jawab_detik * 1000 && now - GP.n(c.mulai) < cfg.eksklusif_menit * 60e3) return false;
      if (c.tawar) { GP.cari.lewat(c.tawar.id, o); c.tawar = null; ubah = true; }
      if (now - GP.n(c.mulai) >= cfg.eksklusif_menit * 60e3) {
        c.tahap = 'rebutan'; c.rebutan_t = now; ubah = true;
        GP.tl(o, 'rebutan', 'Dibuka untuk semua mitra terdekat');
        GP.cari.kandidat(o, now, GP.cari.radius(c, now), c.kecuali.concat(c.diterima)).forEach(function (k) { GP.notif(k.id, 'Pesanan rebutan ' + o.id, 'Tekan Ambil di tab Rebutan bila siap.', '/'); });
      } else {
        var kec = c.kecuali.concat(c.ditawari).concat(c.diterima), k = GP.cari.kandidat(o, now, cfg.radius_km, kec)[0];
        if (k) { c.tawar = { id: k.id, t: now }; c.ditawari.push(k.id); ubah = true; var u = GP.ambil('Pengguna', k.id); GP.env.db.update('Pengguna', k.id, { tawar_n: GP.n(u.tawar_n) + 1 }); GP.notif(k.id, 'Penawaran eksklusif ' + o.id, 'Jawab dalam ' + cfg.jawab_detik + ' detik.', '/'); }
        else if (now - GP.n(c.cek_t) >= 8000) { c.cek_t = now; ubah = true; }   // belum ada mitra layak: cek ulang ±8 detik lagi
      }
    } else if (c.tahap === 'rebutan' && now - GP.n(c.rebutan_t) >= cfg.rebutan_menit * 60e3) {
      c.tahap = 'habis'; c.habis_t = now; ubah = true;
      GP.tl(o, 'tidak_ada_mitra');
      var patch = { cari: c, timeline: o.timeline }; if (o.layanan === 'jalan' || o.layanan === 'bantu') patch.status = 'tidak_ada_mitra';
      GP.ubah('Pesanan', o.id, patch);
      GP.notif(o.pelanggan_id, 'Belum ada mitra tersedia', 'Pilih: tunggu lagi, tambah tip, ganti armada, atau batalkan dengan refund penuh.', '/pesanan/' + o.id);
      GP.notifAdmin('Pesanan tanpa mitra', o.id + ' belum mendapat mitra. Tugaskan manual bila perlu.', '/admin/pesanan');
      return true;
    }
    if (ubah) GP.ubah('Pesanan', o.id, { cari: c, timeline: o.timeline });
    return ubah;
  },
  /* Melewatkan penawaran (tidak menjawab). 3 kali berturut-turut → otomatis offline. */
  lewat: function (uid, o) {
    var u = GP.ambil('Pengguna', uid); if (!u) return;
    var n = GP.n(u.lewat_n) + 1, cfg = GP.set('penugasan'), patch = { lewat_n: n };
    if (n >= cfg.lewat_maks) { patch.online = false; patch.lewat_n = 0; GP.notif(uid, 'Status dijadikan offline', 'Anda melewatkan ' + n + ' penawaran berturut-turut. Aktifkan lagi bila siap menerima pesanan.', '/'); }
    GP.env.db.update('Pengguna', uid, patch);
  },
  /* Menerima: dikunci (LockService / transaksi) agar satu pesanan hanya diterima satu mitra. */
  terima: function (o, me, now, lewatRebutan) {
    var c = GP.j(o.cari, {}), butuh = GP.n(o.butuh_kurir, 1);
    c.diterima = (c.diterima || []).concat([me.id]); c.tawar = null;
    if (c.diterima.length >= butuh) c.tahap = 'selesai';
    var patch = { cari: c, kurir_ids: c.diterima, kurir_id: c.diterima[0] };
    GP.tl(o, 'diterima_mitra', me.nama + (lewatRebutan ? ' (rebutan)' : ''));
    if (c.tahap === 'selesai' && (o.layanan === 'jalan' || o.layanan === 'bantu')) patch.status = 'menuju_jemput';
    patch.timeline = o.timeline;
    GP.ubah('Pesanan', o.id, patch);
    GP.env.db.update('Pengguna', me.id, { tugas_id: o.id, terima_n: GP.n(me.terima_n) + 1, lewat_n: 0 });
    var sebutan = me.peran === 'helper' ? 'Helper' : me.armada === 'motor' ? 'Rider' : 'Driver';
    GP.notif(o.pelanggan_id, sebutan + ' ditemukan', me.nama + (me.plat ? ' · ' + me.plat : '') + ' menerima pesanan ' + o.id + '.', '/pesanan/' + o.id, { wa: true, event: 'KURIR_DITUGASKAN', ref: o.id });
    return GP.ambil('Pesanan', o.id);
  }
};

/* ---------- Aplikasi mitra antar/jalan/bantu ---------- */
GP.ringkasTawaran = function (o, me, now) {
  var a = GP.cari.acuan(o), lok = GP.lokasi.ambil(me.id), t = GP.j(o.tujuan, {}), b = GP.j(o.bantu, null);
  var pend = o.layanan === 'jalan' ? GP.n(o.ongkir) - GP.n(o.komisi) : o.layanan === 'bantu' ? Math.round((GP.n(o.modal) - GP.n(o.komisi) + GP.n(o.ongkir)) / GP.n(o.butuh_kurir, 1)) : GP.n(o.ongkir);
  return { id: o.id, layanan: o.layanan, jarak_ke_jemput: lok ? GP.jarak(lok.lat, lok.lng, a.lat, a.lng) : null, jarak: GP.n(o.jarak), pendapatan: pend, metode: o.metode, ukuran: o.ukuran, armada: o.armada,
    jemput: o.layanan === 'belanja' || o.layanan === 'makan' ? { alamat: GP.j(o.usaha_ids, []).map(function (id) { return (GP.ambil('Usaha', id) || {}).nama; }).join(' → '), lat: a.lat, lng: a.lng } : GP.j(o.jemput, {}),
    tujuan: t, talangan: o.metode === 'cod' && o.layanan === 'belanja' ? GP.n(o.modal) : 0, bantu: b ? { kategori: b.kategori, menit: b.menit_estimasi, deskripsi: b.deskripsi, helper_n: b.helper_n } : null, dibuat: GP.n(o.dibuat) };
};
GP.A['kurir.dasbor'] = { roles: ['kurir', 'helper'], fn: function (ctx, p) {
  var me = ctx.me, now = GP.env.now(), cfg = GP.set('penugasan');
  if (p.lat) GP.lokasi.simpan(me.id, p.lat, p.lng);
  var buka = GP.semua('Pesanan', function (o) { return GP.cari.sedangCari(o); });
  var basi = buka.filter(function (o) { return GP.cari.perlu(o, now); });
  if (basi.length) { GP.env.lock(function () { basi.forEach(function (o) { GP.rawat(GP.ambil('Pesanan', o.id), now); }); }); me = GP.ambil('Pengguna', me.id); buka = GP.semua('Pesanan', function (o) { return GP.cari.sedangCari(o); }); }
  var pu = GP.publikUser(me, true), tawaran = [], rebutan = [];
  if (pu.online && !pu.tugas_id) {
    buka.forEach(function (o) {
      var c = GP.j(o.cari, {});
      if (c.tahap === 'eksklusif' && c.tawar && c.tawar.id === me.id) { var x = GP.ringkasTawaran(o, me, now); x.sisa_s = Math.max(0, Math.round((GP.n(c.tawar.t) + cfg.jawab_detik * 1000 - now) / 1000)); x.batas_s = cfg.jawab_detik; tawaran.push(x); }
      else if (c.tahap === 'rebutan' && (c.kecuali || []).indexOf(me.id) < 0 && (c.diterima || []).indexOf(me.id) < 0 && GP.cari.layak(me, o, now, cfg)) {
        var a = GP.cari.acuan(o), lok = GP.lokasi.ambil(me.id);
        if (lok && GP.jarak(a.lat, a.lng, lok.lat, lok.lng) <= GP.cari.radius(c, now)) { var r = GP.ringkasTawaran(o, me, now); r.sisa_s = Math.max(0, Math.round((GP.n(c.rebutan_t) + cfg.rebutan_menit * 60e3 - now) / 1000)); rebutan.push(r); }
      }
    });
  }
  var tugas = null; if (me.tugas_id) { var t = GP.ambil('Pesanan', me.tugas_id); if (t && GP.AKTIF(t)) tugas = GP.publikPesanan(t, me); }
  var hari = GP.hariOps(now), mts = GP.semua('Mutasi', function (m) { return m.pengguna_id === me.id; });
  var hariIni = mts.filter(function (m) { return GP.hariOps(m.dibuat) === hari && m.jenis === 'pendapatan'; }).reduce(function (s, m) { return s + GP.n(m.jumlah); }, 0);
  var saldo = mts.reduce(function (s, m) { return s + GP.n(m.jumlah); }, 0);
  var selesaiHariIni = GP.semua('Pesanan', function (o) { return o.status === 'selesai' && GP.hariOps(o.selesai_t) === hari && (o.kurir_id === me.id || GP.j(o.kurir_ids, []).indexOf(me.id) > -1); }).length;
  return { me: pu, tawaran: tawaran, rebutan: rebutan, tugas: tugas, syarat: GP.syaratAktif(me, now), ringkas: { pendapatan_hari_ini: hariIni, saldo: Math.max(0, saldo), tagihan: saldo < 0 ? -saldo : 0, selesai_hari_ini: selesaiHariIni,
    respon: GP.n(me.tawar_n) ? Math.round(GP.n(me.terima_n) / GP.n(me.tawar_n) * 100) : 100, talangan: GP.n(me.talangan), talangan_maks: GP.batasTalangan(me) }, server_t: now, poll_s: tawaran.length || rebutan.length ? 5 : pu.online ? 10 : 30 };
} };
GP.A['kurir.terima'] = { roles: ['kurir', 'helper'], tulis: true, fn: function (ctx, p) {
  var o = GP.harus('Pesanan', p.id, 'Pesanan'), now = GP.env.now(), c = GP.j(o.cari, {}), cfg = GP.set('penugasan');
  if (!GP.cari.sedangCari(o) || c.tahap !== 'eksklusif' || !c.tawar || c.tawar.id !== ctx.me.id) throw GP.galat('CONFLICT', 'Penawaran sudah berakhir atau dialihkan.');
  if (now - GP.n(c.tawar.t) > cfg.jawab_detik * 1000 + 3000) throw GP.galat('CONFLICT', 'Waktu menjawab habis.');
  if (ctx.me.tugas_id) { var t = GP.ambil('Pesanan', ctx.me.tugas_id); if (t && GP.AKTIF(t)) throw GP.galat('VALIDATION', 'Selesaikan tugas aktif dulu.'); }
  return GP.publikPesanan(GP.cari.terima(o, ctx.me, now, false), ctx.me);
} };
GP.A['kurir.tolak'] = { roles: ['kurir', 'helper'], tulis: true, fn: function (ctx, p) {
  var o = GP.harus('Pesanan', p.id, 'Pesanan'), now = GP.env.now(), c = GP.j(o.cari, {});
  if (c.tawar && c.tawar.id === ctx.me.id) {
    c.tawar = null; c.tolak = (c.tolak || []).concat([ctx.me.id]);   // menolak tidak dihitung pembatalan
    GP.ubah('Pesanan', o.id, { cari: c }); GP.env.db.update('Pengguna', ctx.me.id, { lewat_n: 0 });
    GP.cari.langkah(GP.ambil('Pesanan', o.id), now);
  }
  return true;
} };
GP.A['kurir.ambil'] = { roles: ['kurir', 'helper'], tulis: true, fn: function (ctx, p) {
  var o = GP.harus('Pesanan', p.id, 'Pesanan'), now = GP.env.now(), c = GP.j(o.cari, {}), cfg = GP.set('penugasan');
  if (!GP.cari.sedangCari(o) || c.tahap !== 'rebutan') throw GP.galat('CONFLICT', 'Sudah diambil mitra lain.');
  if ((c.diterima || []).indexOf(ctx.me.id) > -1) throw GP.galat('CONFLICT', 'Anda sudah mengambil pesanan ini.');
  if (!GP.cari.layak(ctx.me, o, now, cfg)) throw GP.galat('VALIDATION', 'Anda belum memenuhi syarat untuk pesanan ini (status, armada, talangan, atau tugas aktif).');
  return GP.publikPesanan(GP.cari.terima(o, ctx.me, now, true), ctx.me);
} };

/* ===== 40-uang.js ===== */
/* =====================================================================
 * Logika_Uang — Buku Pendapatan (bukan dompet/top-up), tagihan setoran
 * COD, batas talangan bertahap, refund ke metode asal, pencairan (payout),
 * voucher pelanggan.
 * ===================================================================== */
var GP = GP || {};
GP.A = GP.A || {};

GP.mutasi = function (uid, jenis, jumlah, pesananId, ket) {
  jumlah = Math.round(GP.n(jumlah)); if (!uid || !jumlah) return null;
  return GP.tambah('Mutasi', { id: GP.id('MUT'), pengguna_id: uid, jenis: jenis, jumlah: jumlah, pesanan_id: pesananId || '', ket: String(ket || '').slice(0, 200), dibuat: GP.env.now() });
};
GP.saldo = function (uid) { return GP.semua('Mutasi', function (m) { return m.pengguna_id === uid; }).reduce(function (s, m) { return s + GP.n(m.jumlah); }, 0); };
/* Tagihan setoran = saldo negatif. Lewat batas → blokir sementara sampai dibayar ("Gagal setor"). */
GP.cekSetoran = function (uid) {
  var u = GP.ambil('Pengguna', uid); if (!u) return;
  var s = GP.saldo(uid), batas = GP.n(GP.set('umum').batas_tagihan);
  if (s < -batas && !GP.b(u.setor_blokir)) { GP.env.db.update('Pengguna', uid, { setor_blokir: true, online: false }); GP.notif(uid, 'Akun diblokir sementara', 'Tagihan setoran ' + GP.rp(-s) + ' melewati batas ' + GP.rp(batas) + '. Bayar lewat menu Pendapatan → Bayar Tagihan.', '/uang', { wa: true, event: 'TAGIHAN', ref: uid }); }
  else if (s >= -batas && GP.b(u.setor_blokir)) { GP.env.db.update('Pengguna', uid, { setor_blokir: false }); GP.notif(uid, 'Blokir setoran dibuka', 'Terima kasih, tagihan sudah dibayar.', '/'); }
};
GP.batasTalangan = function (u) {
  var lv = GP.set('umum').talangan_level || GP.DEFAULT.umum.talangan_level, batas = 100000, sel = GP.n(u.terima_n), rt = GP.n(u.rating);
  lv.forEach(function (l) { if (sel >= GP.n(l.selesai) && (rt >= GP.n(l.rating) || !GP.n(l.rating)) && !GP.b(u.setor_blokir)) batas = Math.max(batas, GP.n(l.batas)); });
  return batas;
};

/* Refund otomatis ke metode bayar asal lewat gateway; bila gagal (mis. QRIS lewat batas waktu) admin/pelanggan isi rekening tujuan. */
GP.buatRefund = function (o, jumlah, alasan) {
  jumlah = Math.round(GP.n(jumlah)); if (jumlah <= 0) return null;
  var now = GP.env.now(), r = { id: GP.id('RFD'), pesanan_id: o.id, pengguna_id: o.pelanggan_id, jumlah: jumlah, alasan: alasan, metode: 'asal', tujuan: null, status: 'Diproses', ref: '', dibuat: now, diubah: now };
  var maksVoucher = GP.n(GP.set('umum').refund_voucher_maks);
  if (maksVoucher > 0 && jumlah <= maksVoucher) {
    var v = GP.buatVoucher(o.pelanggan_id, jumlah, 'Kembalian ' + o.id, 90); r.metode = 'voucher'; r.status = 'Selesai'; r.ref = v.kode;
  } else {
    var pb = GP.semua('Pembayaran', function (b) { return b.pesanan_id === o.id && b.status === 'Lunas'; })[0];
    var g = pb ? GP.env.bayar.refund(pb, jumlah, alasan) : { ok: false };
    if (g.ok) { r.status = g.status || 'Dikirim'; r.ref = g.ref || ''; } else r.metode = pb ? 'asal' : 'transfer';
  }
  GP.tambah('Refund', r);
  GP.notif(o.pelanggan_id, 'Pengembalian dana ' + GP.rp(jumlah), alasan + '. Status: ' + r.status + (r.metode === 'voucher' ? ' (voucher ' + r.ref + ')' : '') + '.', '/pesanan/' + o.id);
  return r;
};
GP.A['refund.saya'] = { roles: ['pelanggan'], fn: function (ctx) {
  return GP.semua('Refund', function (r) { return r.pengguna_id === ctx.me.id; }).sort(function (a, b) { return b.dibuat - a.dibuat; })
    .map(function (r) { return { id: r.id, pesanan_id: r.pesanan_id, jumlah: GP.n(r.jumlah), alasan: r.alasan, metode: r.metode, status: r.status, perlu_tujuan: r.status === 'Diproses' && r.metode === 'transfer' && !GP.j(r.tujuan, null), dibuat: GP.n(r.dibuat) }; });
} };
GP.A['refund.tujuan'] = { roles: ['pelanggan'], tulis: true, fn: function (ctx, p) {
  var r = GP.harus('Refund', p.id, 'Refund'); if (r.pengguna_id !== ctx.me.id || r.status !== 'Diproses') throw GP.galat('VALIDATION', 'Refund tidak bisa diubah.');
  GP.wajib(p, ['jenis', 'no', 'nama']);
  GP.ubah('Refund', r.id, { tujuan: { jenis: GP.s(p.jenis), no: GP.s(p.no).replace(/[^\d]/g, ''), nama: GP.s(p.nama) }, metode: 'transfer' });
  GP.notifAdmin('Rekening refund diisi', 'Refund ' + r.id + ' siap dikirim lewat payout.', '/admin/keuangan');
  return true;
} };

/* ---------- Buku Pendapatan mitra ---------- */
GP.A['uang.ringkas'] = { roles: ['mitra', 'kurir', 'helper'], fn: function (ctx) {
  var me = ctx.me, umum = GP.set('umum'), mts = GP.semua('Mutasi', function (m) { return m.pengguna_id === me.id; }).sort(function (a, b) { return b.dibuat - a.dibuat; });
  var saldo = mts.reduce(function (s, m) { return s + GP.n(m.jumlah); }, 0), hari = GP.hariOps(GP.env.now());
  var masukHari = mts.filter(function (m) { return GP.hariOps(m.dibuat) === hari && GP.n(m.jumlah) > 0 && m.jenis !== 'setoran'; }).reduce(function (s, m) { return s + GP.n(m.jumlah); }, 0);
  var rek = GP.j(me.rekening, null);
  return { saldo: Math.max(0, saldo), tagihan: saldo < 0 ? -saldo : 0, pendapatan_hari_ini: masukHari, min_payout: GP.n(umum.min_payout), jadwal: umum.payout_jadwal, batas_tagihan: GP.n(umum.batas_tagihan),
    rekening: rek ? { jenis: rek.jenis, bank: rek.bank, no: String(rek.no || '').replace(/.(?=.{4})/g, '•'), nama: rek.nama, verif: GP.b(rek.verif) } : null, setor_blokir: GP.b(me.setor_blokir),
    talangan: GP.n(me.talangan), talangan_maks: GP.batasTalangan(me),
    mutasi: mts.slice(0, 60).map(function (m) { return { id: m.id, jenis: m.jenis, jumlah: GP.n(m.jumlah), pesanan_id: m.pesanan_id, ket: m.ket, dibuat: GP.n(m.dibuat) }; }),
    payout: GP.semua('Payout', function (x) { return x.pengguna_id === me.id; }).sort(function (a, b) { return b.dibuat - a.dibuat; }).slice(0, 20).map(function (x) { return { id: x.id, jumlah: GP.n(x.jumlah), biaya: GP.n(x.biaya), status: x.status, dibuat: GP.n(x.dibuat), ref: x.ref }; }),
    tagihan_menunggu: GP.semua('Pembayaran', function (b) { return b.pengguna_id === me.id && b.jenis === 'setoran' && b.status === 'Menunggu'; }).map(function (b) { return { id: b.id, jumlah: GP.n(b.jumlah), url: b.url, simulasi: b.gateway === 'simulasi' }; }) };
} };
GP.cairkan = function (u, jumlah, oleh) {
  var rek = GP.j(u.rekening, null), umum = GP.set('umum'), saldo = GP.saldo(u.id);
  if (!rek || !rek.no) throw GP.galat('VALIDATION', 'Isi rekening atau e-wallet pencairan di menu Akun dulu.');
  if (!GP.b(rek.verif)) throw GP.galat('VALIDATION', 'Rekening/e-wallet masih menunggu verifikasi admin.');
  jumlah = Math.floor(Math.min(GP.n(jumlah) || saldo, saldo));
  if (jumlah < GP.n(umum.min_payout)) throw GP.galat('VALIDATION', 'Saldo minimal pencairan ' + GP.rp(umum.min_payout) + '.');
  var now = GP.env.now(), x = { id: GP.id('PYO'), pengguna_id: u.id, jumlah: jumlah, biaya: 0, tujuan: rek, status: 'Diproses', ref: '', dibuat: now, diubah: now };
  var g = GP.env.bayar.payout ? GP.env.bayar.payout(x) : { ok: false };
  if (g.ok) { x.status = 'Dikirim'; x.ref = g.ref || ''; x.biaya = GP.n(g.biaya); }
  GP.tambah('Payout', x);
  GP.mutasi(u.id, 'payout', -jumlah, '', 'Pencairan ke ' + (rek.bank || rek.jenis) + ' ' + String(rek.no).slice(-4) + (oleh ? ' (' + oleh + ')' : ''));
  GP.notif(u.id, 'Pencairan ' + GP.rp(jumlah) + ' diproses', 'Dana dikirim ke ' + (rek.bank || rek.jenis) + ' ••' + String(rek.no).slice(-4) + '. Biaya transfer ditanggung penerima.', '/uang');
  return x;
};
GP.A['uang.cairkan'] = { roles: ['mitra', 'kurir', 'helper'], tulis: true, fn: function (ctx, p) { var x = GP.cairkan(ctx.me, p.jumlah, 'manual'); return { id: x.id, jumlah: x.jumlah, status: x.status }; } };
GP.A['uang.bayarTagihan'] = { roles: ['mitra', 'kurir', 'helper'], tulis: true, fn: function (ctx, p) {
  var s = GP.saldo(ctx.me.id); if (s >= 0) throw GP.galat('VALIDATION', 'Tidak ada tagihan setoran.');
  GP.semua('Pembayaran', function (b) { return b.pengguna_id === ctx.me.id && b.jenis === 'setoran' && b.status === 'Menunggu'; }).forEach(function (b) { GP.env.db.update('Pembayaran', b.id, { status: 'Batal' }); });
  var jumlah = Math.min(-s, Math.max(10000, GP.n(p.jumlah) || -s));
  return GP.buatPembayaran(null, 'setoran', jumlah, p.metode === 'va' ? 'va' : 'qris', ctx.me.id);
} };
/* Pencairan otomatis harian/mingguan (dipanggil pemicu terjadwal). Admin hanya menangani kendala. */
GP.payoutOtomatis = function (now) {
  var umum = GP.set('umum'), d = new Date(GP.n(now) + GP.WITA);
  if (umum.payout_jadwal === 'mingguan' && d.getUTCDay() !== 1) return 0;
  var n = 0;
  GP.semua('Pengguna', function (u) { return GP.PENYEDIA.indexOf(u.peran) > -1 && u.status === 'Aktif'; }).forEach(function (u) {
    var rek = GP.j(u.rekening, null); if (!rek || !GP.b(rek.verif)) return;
    if (GP.saldo(u.id) >= GP.n(umum.min_payout)) { try { GP.cairkan(u, 0, 'otomatis'); n++; } catch (e) { } }
  });
  return n;
};

/* ---------- Voucher pelanggan ---------- */
GP.buatVoucher = function (uid, nilai, sumber, hari) {
  var v = { id: GP.id('VCR'), pengguna_id: uid, kode: 'GP' + GP.env.acak(6).toUpperCase(), nilai: Math.round(GP.n(nilai)), sumber: sumber, terpakai: false, kedaluwarsa: GP.env.now() + (hari || 30) * 864e5, dibuat: GP.env.now() };
  GP.tambah('Voucher', v); GP.notif(uid, 'Voucher ' + GP.rp(v.nilai), sumber + '. Berlaku ' + (hari || 30) + ' hari.', '/akun'); return v;
};
GP.diskonVoucher = function (me, vid, total) {
  if (!vid || !me) return 0;
  var v = GP.ambil('Voucher', vid);
  if (!v || v.pengguna_id !== me.id || GP.b(v.terpakai) || GP.n(v.kedaluwarsa) < GP.env.now()) throw GP.galat('VALIDATION', 'Voucher tidak berlaku.');
  return Math.min(GP.n(v.nilai), Math.max(0, GP.n(total)));
};
GP.A['voucher.saya'] = { roles: ['pelanggan'], fn: function (ctx) {
  var now = GP.env.now();
  return GP.semua('Voucher', function (v) { return v.pengguna_id === ctx.me.id && !GP.b(v.terpakai) && GP.n(v.kedaluwarsa) > now; }).map(function (v) { return { id: v.id, kode: v.kode, nilai: GP.n(v.nilai), sumber: v.sumber, kedaluwarsa: GP.n(v.kedaluwarsa) }; });
} };

/* ===== 50-sosial.js ===== */
/* =====================================================================
 * Logika_Sosial — ulasan & rating dua arah, pencapaian & poin kontribusi
 * (bukan kecepatan berkendara), program hadiah, laporan pribadi,
 * tiket keluhan, chat bot (panduan + AI).
 * ===================================================================== */
var GP = GP || {};
GP.A = GP.A || {};

GP.LABEL = {
  usaha: ['Barang segar', 'Sesuai pesanan', 'Timbangan jujur', 'Kemasan rapi', 'Respons cepat'],
  kurir: ['Ramah', 'Tepat waktu', 'Barang utuh', 'Aman berkendara', 'Komunikasi baik'],
  helper: ['Sopan', 'Tepat waktu', 'Hasil rapi', 'Jujur', 'Komunikatif'],
  pelanggan: ['Ramah', 'Tepat lokasi', 'Mudah dihubungi', 'Pembayaran lancar']
};
GP.samarNama = function (n) { return String(n || 'Sobat').split(' ').map(function (w, i) { return i === 0 ? w : w.charAt(0) + '.'; }).join(' '); };

/* ---------- Ulasan ---------- */
GP.ringkasUlasan = function (rows) {
  var per = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 }, lab = {}, total = 0;
  rows.forEach(function (r) { per[GP.n(r.bintang)] = (per[GP.n(r.bintang)] || 0) + 1; total += GP.n(r.bintang); GP.j(r.label, []).forEach(function (l) { lab[l] = (lab[l] || 0) + 1; }); });
  return { rata: rows.length ? Math.round(total / rows.length * 10) / 10 : 0, n: rows.length, per_bintang: per, label_teratas: Object.keys(lab).sort(function (a, b) { return lab[b] - lab[a]; }).slice(0, 3).map(function (k) { return { label: k, n: lab[k] }; }) };
};
GP.publikUlasan = function (r, lengkap) {
  var dari = GP.ambil('Pengguna', r.dari_id), o = { id: r.id, bintang: GP.n(r.bintang), label: GP.j(r.label, []), komentar: r.komentar, foto: r.foto || '', balasan: r.balasan || '', balasan_t: GP.n(r.balasan_t),
    dari: GP.samarNama(dari ? dari.nama : ''), dibuat: GP.n(r.dibuat), pesanan_id: r.pesanan_id, untuk_jenis: r.untuk_jenis };
  if (lengkap) { o.dari_id = r.dari_id; o.untuk_id = r.untuk_id; o.sembunyi = GP.b(r.sembunyi); o.laporan = GP.n(r.laporan); o.privat = GP.b(r.privat); }
  return o;
};
GP.ulasanUntuk = function (id, n) {
  var rows = GP.semua('Ulasan', function (r) { return r.untuk_id === id && !GP.b(r.privat) && !GP.b(r.sembunyi); }).sort(function (a, b) { return b.dibuat - a.dibuat; });
  return { ringkas: GP.ringkasUlasan(rows), daftar: rows.slice(0, n || 20).map(function (r) { return GP.publikUlasan(r); }) };
};
GP.perbaruiRating = function (jenis, id) {
  var rows = GP.semua('Ulasan', function (r) { return r.untuk_id === id && !GP.b(r.privat) && !GP.b(r.sembunyi); }), rk = GP.ringkasUlasan(rows);
  if (jenis === 'usaha') GP.env.db.update('Usaha', id, { rating: rk.rata, ulasan_n: rk.n }); else GP.env.db.update('Pengguna', id, { rating: rk.rata, ulasan_n: rk.n });
  var u = GP.set('umum'), akhir = rows.sort(function (a, b) { return b.dibuat - a.dibuat; }).slice(0, GP.n(u.rating_n, 20));
  if (akhir.length >= GP.n(u.rating_n, 20)) {
    var rata = akhir.reduce(function (s, r) { return s + GP.n(r.bintang); }, 0) / akhir.length;
    if (rata < GP.n(u.rating_tinjau) && !GP.semua('Tiket', function (t) { return t.kategori === 'Peninjauan rating' && t.pengguna_id === id && t.status !== 'Selesai'; }).length) {
      var nm = jenis === 'usaha' ? (GP.ambil('Usaha', id) || {}).nama : (GP.ambil('Pengguna', id) || {}).nama;
      GP.tambah('Tiket', { id: GP.id('TKT'), pengguna_id: id, pesanan_id: '', kategori: 'Peninjauan rating', judul: 'Rating ' + nm + ' ' + (Math.round(rata * 10) / 10) + ' dalam ' + akhir.length + ' pesanan terakhir', isi: 'Dibuat otomatis oleh sistem.', status: 'Baru', pesan: [], otomatis: true, dibuat: GP.env.now(), diubah: GP.env.now() });
      GP.notifAdmin('Peninjauan rating', nm + ' di bawah ' + u.rating_tinjau + '.', '/admin/tiket');
    }
  }
};
GP.A['ulasan.kirim'] = { tulis: true, fn: function (ctx, p) {
  if (!GP.fitur('ulasan')) throw GP.galat('VALIDATION', 'Fitur ulasan belum dibuka.');
  var me = ctx.me, o = GP.harus('Pesanan', p.pesanan_id, 'Pesanan'), now = GP.env.now();
  if (o.status !== 'selesai') throw GP.galat('VALIDATION', 'Ulasan hanya untuk pesanan yang selesai.');
  if (now - GP.n(o.selesai_t) > 7 * 864e5) throw GP.galat('VALIDATION', 'Batas memberi ulasan 7 hari setelah pesanan selesai.');
  var jenis = p.untuk, untuk = p.untuk_id, privat = false, kurir = GP.j(o.kurir_ids, []); if (!kurir.length && o.kurir_id) kurir = [o.kurir_id];
  if (me.id === o.pelanggan_id) {
    if (jenis === 'usaha' && GP.j(o.usaha_ids, []).indexOf(untuk) < 0) throw GP.galat('VALIDATION', 'Usaha tidak ada di pesanan ini.');
    if ((jenis === 'kurir' || jenis === 'helper') && kurir.indexOf(untuk) < 0) throw GP.galat('VALIDATION', 'Mitra tidak ada di pesanan ini.');
  } else if (kurir.indexOf(me.id) > -1 || (me.peran === 'mitra' && GP.j(o.usaha_ids, []).indexOf(GP.usahaSaya(me).id) > -1)) { jenis = 'pelanggan'; untuk = o.pelanggan_id; privat = true; }
  else throw GP.galat('FORBIDDEN', 'Anda tidak terlibat di pesanan ini.');
  var b = Math.round(GP.n(p.bintang)); if (b < 1 || b > 5) throw GP.galat('VALIDATION', 'Pilih bintang 1–5.');
  if (GP.semua('Ulasan', function (r) { return r.pesanan_id === o.id && r.dari_id === me.id && r.untuk_id === untuk; }).length) throw GP.galat('VALIDATION', 'Ulasan untuk pesanan ini sudah dikirim. Ubah dalam 24 jam bila perlu.');
  var label = (p.label || []).filter(function (l) { return (GP.LABEL[jenis] || []).indexOf(l) > -1; });
  var foto = p.foto ? GP.env.berkas(p.foto, { nama: 'ulasan-' + o.id, publik: true }).url : '';
  GP.tambah('Ulasan', { id: GP.id('ULS'), pesanan_id: o.id, dari_id: me.id, untuk_id: untuk, untuk_jenis: jenis, bintang: b, label: label, komentar: GP.s(p.komentar).slice(0, 500), foto: foto, balasan: '', balasan_t: 0, privat: privat, sembunyi: false, laporan: 0, dibuat: now, diubah: now });
  var din = GP.j(o.dinilai, {}); din[me.id + '>' + untuk] = b; GP.env.db.update('Pesanan', o.id, { dinilai: din });
  if (!privat) { GP.perbaruiRating(jenis, untuk); if (b === 5) GP.tambahPoin(jenis === 'usaha' ? (GP.ambil('Usaha', untuk) || {}).pemilik_id : untuk, 5);
    var pemilik = jenis === 'usaha' ? (GP.ambil('Usaha', untuk) || {}).pemilik_id : untuk; GP.notif(pemilik, 'Ulasan baru ' + b + '★', GP.s(p.komentar).slice(0, 80) || label.join(', '), '/ulasan-saya'); }
  return true;
} };
GP.A['ulasan.ubah'] = { tulis: true, fn: function (ctx, p) {
  var r = GP.harus('Ulasan', p.id, 'Ulasan'); if (r.dari_id !== ctx.me.id) throw GP.galat('FORBIDDEN', 'Bukan ulasan Anda.');
  if (GP.env.now() - GP.n(r.dibuat) > 24 * 3600e3) throw GP.galat('VALIDATION', 'Ulasan hanya bisa diubah dalam 24 jam.');
  var b = Math.round(GP.n(p.bintang, r.bintang)); GP.ubah('Ulasan', r.id, { bintang: Math.max(1, Math.min(5, b)), komentar: GP.s(p.komentar).slice(0, 500), label: p.label || GP.j(r.label, []) });
  if (!GP.b(r.privat)) GP.perbaruiRating(r.untuk_jenis, r.untuk_id); return true;
} };
GP.pemilikTarget = function (r) { return r.untuk_jenis === 'usaha' ? (GP.ambil('Usaha', r.untuk_id) || {}).pemilik_id : r.untuk_id; };
GP.A['ulasan.balas'] = { roles: ['mitra', 'kurir', 'helper'], tulis: true, fn: function (ctx, p) {
  var r = GP.harus('Ulasan', p.id, 'Ulasan'); if (GP.pemilikTarget(r) !== ctx.me.id) throw GP.galat('FORBIDDEN', 'Ulasan ini bukan untuk Anda.');
  if (r.balasan) throw GP.galat('VALIDATION', 'Balasan hanya boleh satu kali.');
  if (!GP.s(p.balasan)) throw GP.galat('VALIDATION', 'Tulis balasan.');
  GP.ubah('Ulasan', r.id, { balasan: GP.s(p.balasan).slice(0, 400), balasan_t: GP.env.now() }); return true;
} };
GP.A['ulasan.lapor'] = { tulis: true, fn: function (ctx, p) { var r = GP.harus('Ulasan', p.id, 'Ulasan'); GP.env.db.update('Ulasan', r.id, { laporan: GP.n(r.laporan) + 1 }); GP.log(ctx, 'LAPOR_ULASAN', r.id, GP.s(p.alasan)); return true; } };
GP.A['ulasan.list'] = { fn: function (ctx, p) { return GP.ulasanUntuk(p.untuk_id, 40); } };
GP.A['ulasan.saya'] = { roles: ['mitra', 'kurir', 'helper'], fn: function (ctx) {
  var id = ctx.me.peran === 'mitra' ? GP.usahaSaya(ctx.me).id : ctx.me.id;
  var rows = GP.semua('Ulasan', function (r) { return r.untuk_id === id && !GP.b(r.privat); }).sort(function (a, b) { return b.dibuat - a.dibuat; });
  return { ringkas: GP.ringkasUlasan(rows.filter(function (r) { return !GP.b(r.sembunyi); })), daftar: rows.slice(0, 60).map(function (r) { var o = GP.publikUlasan(r); o.sembunyi = GP.b(r.sembunyi); return o; }) };
} };

/* ---------- Pencapaian (poin kontribusi: ketepatan, rating, keselamatan, layanan baik) ---------- */
GP.LEVEL = [{ nama: 'Perunggu', poin: 0 }, { nama: 'Perak', poin: 200 }, { nama: 'Emas', poin: 600 }, { nama: 'Platinum', poin: 1500 }];
GP.tambahPoin = function (uid, n) { if (!uid || !GP.fitur('pencapaian')) return; var u = GP.ambil('Pengguna', uid); if (u) GP.env.db.update('Pengguna', uid, { poin: GP.n(u.poin) + n }); };
GP.statistik = function (u, mulai, akhir) {
  mulai = mulai || 0; akhir = akhir || 9e15;
  var usaha = u.peran === 'mitra' ? GP.semua('Usaha', function (s) { return s.pemilik_id === u.id; })[0] : null;
  var pes = GP.semua('Pesanan', function (o) { if (o.status !== 'selesai' || GP.n(o.selesai_t) < mulai || GP.n(o.selesai_t) > akhir) return false;
    if (u.peran === 'pelanggan') return o.pelanggan_id === u.id; if (usaha) return GP.j(o.usaha_ids, []).indexOf(usaha.id) > -1;
    return o.kurir_id === u.id || GP.j(o.kurir_ids, []).indexOf(u.id) > -1; });
  var target = usaha ? usaha.id : u.id, ul = GP.semua('Ulasan', function (r) { return r.untuk_id === target && !GP.b(r.privat) && !GP.b(r.sembunyi) && GP.n(r.dibuat) >= mulai && GP.n(r.dibuat) <= akhir; });
  var lab = {}; ul.forEach(function (r) { GP.j(r.label, []).forEach(function (l) { lab[l] = (lab[l] || 0) + 1; }); });
  return { selesai: pes.length, pesanan: pes, rating: GP.ringkasUlasan(ul).rata, ulasan_n: ul.length, label: lab, bintang5: ul.filter(function (r) { return GP.n(r.bintang) === 5; }).length };
};
GP.lencana = function (u, st) {
  var L = [{ kode: 'pertama', nama: 'Langkah Pertama', ket: '1 pesanan selesai', ok: st.selesai >= 1 }, { kode: 'rajin', nama: 'Rajin', ket: '25 pesanan selesai', ok: st.selesai >= 25 },
    { kode: 'andalan', nama: 'Andalan Warga', ket: '100 pesanan selesai', ok: st.selesai >= 100 }, { kode: 'bintang', nama: 'Bintang Lima', ket: '10 ulasan bintang 5', ok: st.bintang5 >= 10 }];
  if (u.peran === 'mitra') L.push({ kode: 'jujur', nama: 'Timbangan Jujur', ket: '10 label "Timbangan jujur"', ok: (st.label['Timbangan jujur'] || 0) >= 10 }, { kode: 'segar', nama: 'Selalu Segar', ket: '10 label "Barang segar"', ok: (st.label['Barang segar'] || 0) >= 10 });
  if (u.peran === 'kurir') L.push({ kode: 'aman', nama: 'Aman Berkendara', ket: '10 label "Aman berkendara"', ok: (st.label['Aman berkendara'] || 0) >= 10 }, { kode: 'tepat', nama: 'Tepat Waktu', ket: '10 label "Tepat waktu"', ok: (st.label['Tepat waktu'] || 0) >= 10 });
  if (u.peran === 'helper') L.push({ kode: 'rapi', nama: 'Hasil Rapi', ket: '10 label "Hasil rapi"', ok: (st.label['Hasil rapi'] || 0) >= 10 }, { kode: 'jujur', nama: 'Terpercaya', ket: '10 label "Jujur"', ok: (st.label['Jujur'] || 0) >= 10 });
  return L;
};
GP.progresProgram = function (pg, u) {
  var s = GP.j(pg.syarat, {}), st = GP.statistik(u, GP.n(pg.mulai), GP.n(pg.selesai)), nilai = 0;
  if (s.metrik === 'poin') nilai = GP.n(u.poin); else if (s.metrik === 'rating') nilai = st.rating; else nilai = st.selesai;
  var ok = nilai >= GP.n(s.target) && (!s.min_rating || st.rating >= GP.n(s.min_rating) || !st.ulasan_n);
  return { nilai: nilai, target: GP.n(s.target), ok: ok };
};
GP.A['capai.saya'] = { fn: function (ctx) {
  if (!GP.fitur('pencapaian')) return { nonaktif: true };
  var me = ctx.me, now = GP.env.now(), st = GP.statistik(me), poin = GP.n(me.poin), lv = GP.LEVEL[0], berikut = null;
  GP.LEVEL.forEach(function (l, i) { if (poin >= l.poin) { lv = l; berikut = GP.LEVEL[i + 1] || null; } });
  var klaim = GP.semua('Klaim', function (k) { return k.pengguna_id === me.id; }).map(function (k) { return k.program_id; });
  var prog = GP.fitur('program') ? GP.semua('Program', function (p) { return GP.b(p.aktif) && (p.peran === 'semua' || p.peran === me.peran) && GP.n(p.mulai) <= now && GP.n(p.selesai) >= now; }).map(function (p) {
    var pr = GP.progresProgram(p, me), sudah = klaim.indexOf(p.id) > -1;
    return { id: p.id, nama: p.nama, syarat: GP.j(p.syarat, {}), hadiah_jenis: p.hadiah_jenis, hadiah_nilai: GP.n(p.hadiah_nilai), hadiah_ket: p.hadiah_ket, selesai: GP.n(p.selesai), progres: pr.nilai, target: pr.target,
      sudah_klaim: sudah, bisa_klaim: pr.ok && !sudah && (GP.n(p.kuota) === 0 || GP.n(p.klaim_n) < GP.n(p.kuota)), sisa_kuota: GP.n(p.kuota) ? GP.n(p.kuota) - GP.n(p.klaim_n) : null };
  }) : [];
  var papan = GP.set('umum').papan_peringkat ? GP.semua('Pengguna', function (u) { return u.peran === me.peran && u.wilayah_id === me.wilayah_id && u.status === 'Aktif'; })
    .sort(function (a, b) { return GP.n(b.poin) - GP.n(a.poin); }).slice(0, 10).map(function (u) { return { nama: GP.samarNama(u.nama), poin: GP.n(u.poin), saya: u.id === me.id }; }) : null;
  return { poin: poin, level: lv.nama, berikut: berikut, lencana: GP.lencana(me, st), statistik: { selesai: st.selesai, rating: st.rating, ulasan_n: st.ulasan_n }, program: prog, papan: papan };
} };
GP.A['program.klaim'] = { tulis: true, fn: function (ctx, p) {
  var pg = GP.harus('Program', p.id, 'Program'), me = ctx.me, now = GP.env.now();
  if (!GP.b(pg.aktif) || GP.n(pg.selesai) < now) throw GP.galat('VALIDATION', 'Program sudah berakhir.');
  if (GP.semua('Klaim', function (k) { return k.pengguna_id === me.id && k.program_id === pg.id; }).length) throw GP.galat('VALIDATION', 'Hadiah sudah diklaim.');
  if (GP.n(pg.kuota) && GP.n(pg.klaim_n) >= GP.n(pg.kuota)) throw GP.galat('VALIDATION', 'Kuota hadiah sudah habis.');
  if (!GP.progresProgram(pg, me).ok) throw GP.galat('VALIDATION', 'Syarat program belum terpenuhi.');
  var status = 'Selesai';
  if (pg.hadiah_jenis === 'bonus') GP.mutasi(me.id, 'bonus', GP.n(pg.hadiah_nilai), '', 'Bonus program ' + pg.nama);
  else if (pg.hadiah_jenis === 'voucher') GP.buatVoucher(me.id, GP.n(pg.hadiah_nilai), 'Hadiah program ' + pg.nama, 30);
  else { status = 'Menunggu kirim'; GP.notifAdmin('Klaim hadiah fisik', me.nama + ' mengklaim ' + (pg.hadiah_ket || pg.nama) + '.', '/admin/program'); }
  GP.tambah('Klaim', { id: GP.id('KLM'), program_id: pg.id, pengguna_id: me.id, status: status, dibuat: now });
  GP.env.db.update('Program', pg.id, { klaim_n: GP.n(pg.klaim_n) + 1 });
  GP.log(ctx, 'KLAIM', pg.id, pg.hadiah_jenis + ' ' + pg.hadiah_nilai);
  return { status: status };
} };

/* ---------- Laporan pribadi (harian/mingguan/bulanan) ---------- */
GP.kunciPeriode = function (t, periode) {
  var d = new Date(GP.n(t) + GP.WITA);
  if (periode === 'bulanan') return d.toISOString().slice(0, 7);
  if (periode === 'mingguan') { var m = new Date(d); m.setUTCDate(d.getUTCDate() - ((d.getUTCDay() + 6) % 7)); return 'Mg ' + m.toISOString().slice(5, 10); }
  return d.toISOString().slice(0, 10);
};
GP.A['laporan.saya'] = { fn: function (ctx, p) {
  var me = ctx.me, now = GP.env.now(), periode = ['harian', 'mingguan', 'bulanan'].indexOf(p.periode) > -1 ? p.periode : 'harian';
  var jangka = { harian: 14 * 864e5, mingguan: 8 * 7 * 864e5, bulanan: 183 * 864e5 }[periode], mulai = now - jangka, seri = {}, baris = [], ringkas = {};
  var tambahSeri = function (t, v) { var k = GP.kunciPeriode(t, periode); seri[k] = (seri[k] || 0) + v; };
  if (me.peran === 'pelanggan') {
    var ps = GP.semua('Pesanan', function (o) { return o.pelanggan_id === me.id && GP.n(o.dibuat) >= mulai; });
    var sel = ps.filter(function (o) { return o.status === 'selesai'; });
    sel.forEach(function (o) { tambahSeri(o.selesai_t, GP.n(o.total)); });
    var perLay = {}; sel.forEach(function (o) { perLay[o.layanan] = (perLay[o.layanan] || 0) + GP.n(o.total); });
    ringkas = { pengeluaran: sel.reduce(function (s, o) { return s + GP.n(o.total); }, 0), pesanan: sel.length, batal: ps.filter(function (o) { return o.status === 'batal'; }).length, per_layanan: perLay };
    baris = ps.sort(function (a, b) { return b.dibuat - a.dibuat; }).map(function (o) { return { tanggal: GP.n(o.dibuat), id: o.id, layanan: o.layanan, status: GP.STATUS[o.status], total: GP.n(o.total) }; });
  } else if (me.peran === 'mitra') {
    var us = GP.usahaSaya(me), item = {}, pes = GP.semua('Pesanan', function (o) { return o.status === 'selesai' && GP.n(o.selesai_t) >= mulai && GP.j(o.usaha_ids, []).indexOf(us.id) > -1; });
    var jual = 0, kom = 0;
    pes.forEach(function (o) { var s = GP.j(o.usaha_status, {})[us.id] || {}; jual += GP.n(s.modal); kom += GP.n(s.komisi); tambahSeri(o.selesai_t, GP.n(s.modal)); baris.push({ tanggal: GP.n(o.selesai_t), id: o.id, penjualan: GP.n(s.modal), komisi: GP.n(s.komisi), bersih: GP.n(s.modal) - GP.n(s.komisi), metode: o.metode }); });
    GP.semua('ItemPesanan', function (i) { return i.usaha_id === us.id && i.status === 'ok' && pes.some(function (o) { return o.id === i.pesanan_id; }); }).forEach(function (i) { item[i.nama] = (item[i.nama] || 0) + GP.n(i.qty); });
    ringkas = { penjualan: jual, komisi: kom, bersih: jual - kom, pesanan: pes.length, terlaris: Object.keys(item).sort(function (a, b) { return item[b] - item[a]; }).slice(0, 5).map(function (k) { return { nama: k, qty: item[k] }; }),
      stok_menipis: GP.semua('Produk', function (x) { return x.usaha_id === us.id && GP.b(x.aktif) && GP.statusStok(x) !== 'Tersedia'; }).map(function (x) { return { nama: x.nama, status: GP.statusStok(x), stok: x.stok }; }) };
  } else if (me.peran === 'kurir' || me.peran === 'helper') {
    var m = GP.semua('Mutasi', function (x) { return x.pengguna_id === me.id && GP.n(x.dibuat) >= mulai && x.jenis === 'pendapatan'; });
    m.forEach(function (x) { tambahSeri(x.dibuat, GP.n(x.jumlah)); });
    var kerja = GP.semua('Pesanan', function (o) { return o.status === 'selesai' && GP.n(o.selesai_t) >= mulai && (o.kurir_id === me.id || GP.j(o.kurir_ids, []).indexOf(me.id) > -1); });
    var menit = kerja.reduce(function (s, o) { var b = GP.j(o.bantu, null); return s + (b ? GP.n(b.menit_nyata) : Math.round(GP.n(o.jarak) * 3 + 10)); }, 0);
    ringkas = { pendapatan: m.reduce(function (s, x) { return s + GP.n(x.jumlah); }, 0), pekerjaan: kerja.length, jarak_km: Math.round(kerja.reduce(function (s, o) { return s + GP.n(o.jarak); }, 0) * 10) / 10,
      jam_kerja: Math.round(menit / 6) / 10, rating: GP.n(me.rating), pembatalan: GP.semua('Pembatalan', function (b) { return b.pengguna_id === me.id && GP.n(b.dibuat) >= mulai; }).length,
      respon: GP.n(me.tawar_n) ? Math.round(GP.n(me.terima_n) / GP.n(me.tawar_n) * 100) : 100 };
    baris = kerja.sort(function (a, b) { return b.selesai_t - a.selesai_t; }).map(function (o) { return { tanggal: GP.n(o.selesai_t), id: o.id, layanan: o.layanan, jarak: GP.n(o.jarak), metode: o.metode }; });
  }
  var keys = Object.keys(seri).sort();
  return { periode: periode, ringkas: ringkas, seri: keys.map(function (k) { return { label: k, nilai: seri[k] }; }), baris: baris.slice(0, 200) };
} };

/* ---------- Tiket keluhan ---------- */
GP.buatTiket = function (me, p) {
  var now = GP.env.now(), t = { id: GP.id('TKT'), pengguna_id: me.id, pesanan_id: p.pesanan_id || '', kategori: GP.s(p.kategori) || 'Umum', judul: GP.s(p.judul).slice(0, 120) || 'Keluhan', isi: GP.s(p.isi).slice(0, 2000),
    status: 'Baru', pesan: [{ dari: me.id, nama: me.nama, isi: GP.s(p.isi).slice(0, 2000), t: now }], keputusan: '', otomatis: false, dibuat: now, diubah: now };
  GP.tambah('Tiket', t); GP.notifAdmin('Tiket baru ' + t.id, t.judul, '/admin/tiket'); return t;
};
GP.publikTiket = function (t) { return { id: t.id, pesanan_id: t.pesanan_id, kategori: t.kategori, judul: t.judul, isi: t.isi, status: t.status, pesan: GP.j(t.pesan, []), keputusan: t.keputusan, dibuat: GP.n(t.dibuat), diubah: GP.n(t.diubah), otomatis: GP.b(t.otomatis) }; };
GP.A['tiket.buat'] = { tulis: true, fn: function (ctx, p) { GP.wajib(p, ['judul', 'isi']); if (p.pesanan_id) { var o = GP.harus('Pesanan', p.pesanan_id, 'Pesanan'); if (!GP.bolehLihat(o, ctx.me)) throw GP.galat('FORBIDDEN', 'Bukan pesanan Anda.'); } return GP.publikTiket(GP.buatTiket(ctx.me, p)); } };
GP.A['tiket.saya'] = { fn: function (ctx) { return GP.semua('Tiket', function (t) { return t.pengguna_id === ctx.me.id && !GP.b(t.otomatis); }).sort(function (a, b) { return b.diubah - a.diubah; }).map(GP.publikTiket); } };
GP.A['tiket.detail'] = { fn: function (ctx, p) { var t = GP.harus('Tiket', p.id, 'Tiket'); if (t.pengguna_id !== ctx.me.id && GP.ADMIN.indexOf(ctx.me.peran) < 0) throw GP.galat('FORBIDDEN', 'Bukan tiket Anda.'); return GP.publikTiket(t); } };
GP.A['tiket.balas'] = { tulis: true, fn: function (ctx, p) {
  var t = GP.harus('Tiket', p.id, 'Tiket'), admin = GP.ADMIN.indexOf(ctx.me.peran) > -1;
  if (t.pengguna_id !== ctx.me.id && !admin) throw GP.galat('FORBIDDEN', 'Bukan tiket Anda.');
  if (!GP.s(p.isi)) throw GP.galat('VALIDATION', 'Tulis pesan.');
  var ps = GP.j(t.pesan, []); ps.push({ dari: ctx.me.id, nama: admin ? 'Tim Gaspol' : ctx.me.nama, isi: GP.s(p.isi).slice(0, 2000), t: GP.env.now(), admin: admin });
  var patch = { pesan: ps }; if (admin && t.status === 'Baru') patch.status = 'Diproses'; if (!admin && t.status === 'Selesai') patch.status = 'Diproses';
  GP.ubah('Tiket', t.id, patch);
  if (admin) GP.notif(t.pengguna_id, 'Balasan tiket ' + t.id, GP.s(p.isi).slice(0, 100), '/tiket/' + t.id); else GP.notifAdmin('Balasan tiket ' + t.id, GP.s(p.isi).slice(0, 100), '/admin/tiket');
  return GP.publikTiket(GP.ambil('Tiket', t.id));
} };

/* ---------- Chat bot dua lapis: panduan cepat (admin) + AI dengan batas harian ---------- */
GP.KATA_UANG = /(uang|refund|saldo|cair|pencairan|transfer|tagihan|setor|bayar|dana|potong|komisi|kembali)/i;
GP.A['bot.tanya'] = { fn: function (ctx, p) {
  var q = GP.s(p.q).slice(0, 400); if (!q) throw GP.galat('VALIDATION', 'Tulis pertanyaan.');
  var pan = GP.set('chatbot').panduan || [], kata = q.toLowerCase().split(/[^a-z0-9]+/).filter(function (w) { return w.length > 2; });
  var skor = pan.map(function (x) { var k = (x.kata + ' ' + x.tanya).toLowerCase(); return { x: x, s: kata.filter(function (w) { return k.indexOf(w) > -1; }).length }; }).sort(function (a, b) { return b.s - a.s; });
  var uang = GP.KATA_UANG.test(q), tiket = uang ? 'Untuk urusan uang yang perlu dicek, buat tiket keluhan agar tim Gaspol menindaklanjuti.' : '';
  if (skor[0] && skor[0].s >= 2) return { jawab: skor[0].x.jawab, sumber: 'panduan', saran_tiket: uang, catatan: tiket };
  if (!GP.fitur('chatbot')) return { jawab: 'Maaf, saya belum menemukan jawabannya. Silakan buat tiket keluhan.', sumber: 'panduan', saran_tiket: true };
  var kunci = 'bot_' + ctx.me.id + '_' + GP.hariOps(GP.env.now()), n = GP.n(GP.env.cacheGet(kunci)), batas = GP.n(GP.set('umum').bot_limit, 20);
  if (n >= batas) return { jawab: 'Batas ' + batas + ' pertanyaan AI hari ini sudah habis. Coba menu panduan cepat atau buat tiket.', sumber: 'batas', saran_tiket: true };
  GP.env.cachePut(kunci, String(n + 1), 86400);
  var konteks = pan.map(function (x) { return 'T: ' + x.tanya + '\nJ: ' + x.jawab; }).join('\n\n');
  var sistem = 'Kamu adalah Gaspol Bot, asisten aplikasi layanan lokal Gaspol (Belanja pasar, Makan, Jalan/antar penumpang, Bantu/jasa per jam) di Indonesia. ' +
    'Jawab singkat (maks 4 kalimat), ramah, Bahasa Indonesia sederhana, HANYA berdasarkan panduan resmi berikut dan pengetahuan umum cara memakai aplikasi. ' +
    'Jangan mengarang kebijakan, angka tarif, atau janji. Urusan uang (refund, saldo, potongan, tagihan) arahkan ke tiket keluhan. Pengguna berperan: ' + (GP.PERAN[ctx.me.peran] || ctx.me.peran) + '.\n\nPANDUAN:\n' + konteks;
  try { var h = GP.env.ai(sistem + '\n\nPERTANYAAN: ' + q); return { jawab: String(h || '').trim().slice(0, 1200) || 'Maaf, coba tanyakan dengan kata lain.', sumber: 'ai', saran_tiket: uang, catatan: tiket, sisa: batas - n - 1 }; }
  catch (e) { return { jawab: 'Maaf, asisten AI sedang tidak tersedia. ' + (skor[0] && skor[0].s ? 'Mungkin ini membantu: ' + skor[0].x.jawab : 'Silakan buat tiket keluhan.'), sumber: 'cadangan', saran_tiket: true }; }
} };

/* ===== 60-admin.js ===== */
/* =====================================================================
 * Logika_Admin — dashboard, Pusat Peluncuran, tarif/komisi/mark-up per
 * layanan, kategori Bantu, verifikasi, pengguna, pesanan, pembatalan & SOP,
 * keuangan, tiket, moderasi ulasan, program hadiah, laporan, log, rahasia.
 * Super Admin = akses penuh; Staf Admin = operasional.
 * ===================================================================== */
var GP = GP || {};
GP.A = GP.A || {};
GP.adm = function (fn, opsi) { opsi = opsi || {}; return { roles: opsi.super ? ['superadmin'] : ['admin', 'superadmin'], tulis: !!opsi.tulis, fn: fn }; };   // literal: aman walau urutan berkas GAS berbeda

GP.A['admin.dasbor'] = GP.adm(function (ctx) {
  var now = GP.env.now(), hari = GP.hariOps(now), mulai = now - 14 * 864e5, ps = GP.semua('Pesanan'), seri = {};
  for (var i = 13; i >= 0; i--) seri[GP.tgl(now - i * 864e5)] = { pesanan: 0, gmv: 0, untung: 0 };
  ps.forEach(function (o) { if (o.status === 'selesai' && GP.n(o.selesai_t) >= mulai) { var k = GP.tgl(o.selesai_t); if (seri[k]) { seri[k].pesanan++; seri[k].gmv += GP.n(o.total); seri[k].untung += GP.n(o.untung); } } });
  var hariIni = ps.filter(function (o) { return GP.hariOps(o.dibuat) === hari; }), perLay = {};
  Object.keys(GP.LAYANAN).forEach(function (l) { perLay[l] = { aktif: ps.filter(function (o) { return o.layanan === l && GP.AKTIF(o); }).length, hari_ini: hariIni.filter(function (o) { return o.layanan === l; }).length }; });
  var online = GP.semua('Pengguna', function (u) { return (u.peran === 'kurir' || u.peran === 'helper') && GP.b(u.online) && u.online_hari === hari; }).length;
  return {
    kpi: { pesanan_hari_ini: hariIni.length, selesai_hari_ini: hariIni.filter(function (o) { return o.status === 'selesai'; }).length, gmv_hari_ini: hariIni.filter(function (o) { return o.status === 'selesai'; }).reduce(function (s, o) { return s + GP.n(o.total); }, 0),
      untung_hari_ini: hariIni.filter(function (o) { return o.status === 'selesai'; }).reduce(function (s, o) { return s + GP.n(o.untung); }, 0), mitra_online: online,
      pengguna: GP.semua('Pengguna').length, mitra_aktif: GP.semua('Pengguna', function (u) { return GP.PENYEDIA.indexOf(u.peran) > -1 && u.status === 'Aktif'; }).length },
    antrean: { verifikasi: GP.semua('Pengguna', function (u) { return u.status === 'Pending' || GP.b(u.wajah_kunci) || (GP.j(u.rekening, {}) || {}).no && !GP.b((GP.j(u.rekening, {}) || {}).verif) || GP.j(u.kategori_minta, []).length; }).length,
      tiket: GP.semua('Tiket', function (t) { return t.status !== 'Selesai'; }).length, pembatalan: GP.semua('Pembatalan', function (b) { return b.sah === 'Menunggu'; }).length,
      refund: GP.semua('Refund', function (r) { return r.status === 'Diproses'; }).length, payout: GP.semua('Payout', function (x) { return x.status === 'Diproses'; }).length,
      tanpa_mitra: ps.filter(function (o) { return o.status === 'tidak_ada_mitra' || (GP.AKTIF(o) && GP.j(o.cari, {}).tahap === 'habis'); }).length,
      usulan: GP.semua('Peluncuran', function (p) { return GP.b(p.usulan) && p.status === 'segera'; }).length, ulasan_dilaporkan: GP.semua('Ulasan', function (r) { return GP.n(r.laporan) > 0 && !GP.b(r.sembunyi); }).length },
    per_layanan: perLay, seri: Object.keys(seri).map(function (k) { return { tgl: k, pesanan: seri[k].pesanan, gmv: seri[k].gmv, untung: seri[k].untung }; }),
    terbaru: ps.sort(function (a, b) { return b.dibuat - a.dibuat; }).slice(0, 8).map(function (o) { return { id: o.id, layanan: o.layanan, status: o.status, status_label: GP.STATUS[o.status], total: GP.n(o.total), dibuat: GP.n(o.dibuat) }; })
  };
});

/* ---------- Pusat Peluncuran (Segera Hadir) ---------- */
GP.bukaLayanan = function (pl, ctx, status) {
  var lama = pl.status, now = GP.env.now();
  pl.status = status; pl.usulan = false; pl.diubah = now; pl.oleh = ctx && ctx.me ? ctx.me.id : 'jadwal'; if (status === 'aktif') pl.jadwal = 0;
  if (GP.ambil('Peluncuran', pl.id)) GP.env.db.update('Peluncuran', pl.id, pl); else GP.tambah('Peluncuran', pl);
  GP.log(ctx, 'PELUNCURAN', pl.id, lama + ' → ' + status);
  if (status === 'aktif' && lama !== 'aktif') {
    var w = GP.ambil('Wilayah', pl.wilayah_id), nama = GP.LAYANAN[pl.layanan].nama, kabari = {};
    GP.semua('Peminat', function (x) { return x.layanan === pl.layanan && x.wilayah_id === pl.wilayah_id && GP.b(x.kabari); }).forEach(function (x) { kabari[x.pengguna_id] = 1; });
    GP.semua('Pengguna', function (u) { return u.wilayah_id === pl.wilayah_id && u.status === 'Aktif'; }).forEach(function (u) {
      GP.notif(u.id, nama + ' sudah dibuka! 🎉', nama + ' kini aktif di ' + (w ? w.nama : 'wilayahmu') + '. Yuk coba sekarang.', '/layanan/' + pl.layanan, { wa: !!kabari[u.id], event: 'LAYANAN_DIBUKA', ref: pl.id });
    });
  }
  return pl;
};
GP.A['admin.peluncuran'] = GP.adm(function (ctx) {
  var now = GP.env.now(), wil = GP.semua('Wilayah'), minat = GP.semua('Peminat'), seri = {};
  for (var i = 13; i >= 0; i--) seri[GP.tgl(now - i * 864e5)] = {};
  minat.forEach(function (m) { var k = GP.tgl(m.dibuat); if (seri[k]) seri[k][m.wilayah_id] = (seri[k][m.wilayah_id] || 0) + 1; });
  return {
    wilayah: wil.map(function (w) { return { id: w.id, nama: w.nama, kota: w.kota, aktif: GP.b(w.aktif), lat: GP.n(w.lat), lng: GP.n(w.lng) }; }),
    matriks: wil.map(function (w) { var o = { wilayah_id: w.id }; Object.keys(GP.LAYANAN).forEach(function (l) { var pl = GP.peluncuran(l, w.id);
      o[l] = { status: pl.status, minat: minat.filter(function (m) { return m.layanan === l && m.wilayah_id === w.id; }).length, kabari: minat.filter(function (m) { return m.layanan === l && m.wilayah_id === w.id && GP.b(m.kabari); }).length,
        mitra: GP.hitungSuplai(l, w.id), ambang_minat: GP.n(pl.ambang_minat), ambang_mitra: GP.n(pl.ambang_mitra), usulan: GP.b(pl.usulan), usul_otomatis: GP.b(pl.usul_otomatis), jadwal: GP.n(pl.jadwal), pesan: pl.pesan || '', uji_akun: GP.j(pl.uji_akun, []) }; }); return o; }),
    seri: Object.keys(seri).map(function (k) { return { tgl: k, per: seri[k] }; }), fitur: GP.set('fitur'),
    log: GP.semua('Log', function (l) { return l.aksi === 'PELUNCURAN'; }).sort(function (a, b) { return b.dibuat - a.dibuat; }).slice(0, 30).map(function (l) { return { objek: l.objek, detail: l.detail, oleh: l.oleh, dibuat: GP.n(l.dibuat) }; })
  };
});
GP.A['admin.peluncuranSimpan'] = GP.adm(function (ctx, p) {
  if (!GP.LAYANAN[p.layanan]) throw GP.galat('VALIDATION', 'Layanan tidak dikenal.'); GP.harus('Wilayah', p.wilayah_id, 'Wilayah');
  var pl = GP.peluncuran(p.layanan, p.wilayah_id);
  ['ambang_minat', 'ambang_mitra'].forEach(function (k) { if (p[k] !== undefined) pl[k] = Math.max(0, GP.n(p[k])); });
  if (p.pesan !== undefined) pl.pesan = GP.s(p.pesan).slice(0, 200);
  if (p.usul_otomatis !== undefined) pl.usul_otomatis = GP.b(p.usul_otomatis);
  if (p.jadwal !== undefined) pl.jadwal = GP.n(p.jadwal);
  if (p.uji_akun !== undefined) pl.uji_akun = (p.uji_akun || []).map(function (x) { return /^\d/.test(x) ? GP.hp08(x) : x; }).slice(0, 100);
  if (p.status && ['segera', 'uji', 'aktif', 'jeda'].indexOf(p.status) > -1 && p.status !== pl.status) return GP.bukaLayanan(pl, ctx, p.status);
  pl.diubah = GP.env.now(); if (GP.ambil('Peluncuran', pl.id)) GP.env.db.update('Peluncuran', pl.id, pl); else GP.tambah('Peluncuran', pl);
  GP.cekAmbang(p.layanan, p.wilayah_id); GP.log(ctx, 'PELUNCURAN_ATUR', pl.id, JSON.stringify(p));
  return GP.ambil('Peluncuran', pl.id);
}, { tulis: true });
GP.A['admin.peminatEkspor'] = GP.adm(function (ctx, p) {
  return GP.semua('Peminat', function (m) { return GP.b(m.kabari) && (!p.layanan || m.layanan === p.layanan) && (!p.wilayah_id || m.wilayah_id === p.wilayah_id); }).map(function (m) {
    var u = GP.ambil('Pengguna', m.pengguna_id) || {}, w = GP.ambil('Wilayah', m.wilayah_id) || {};
    return { nama: u.nama, hp: u.hp, layanan: GP.LAYANAN[m.layanan].nama, wilayah: w.nama, tanggal: GP.tgl(m.dibuat) };
  });
});
GP.A['admin.wilayahSimpan'] = GP.adm(function (ctx, p) {
  GP.wajib(p, ['nama']); var row = { nama: GP.s(p.nama), kota: GP.s(p.kota), lat: GP.n(p.lat), lng: GP.n(p.lng), aktif: p.aktif === undefined ? true : GP.b(p.aktif) };
  if (p.id) GP.env.db.update('Wilayah', p.id, row); else { row.id = GP.id('WIL'); GP.tambah('Wilayah', row); }
  GP.log(ctx, 'WILAYAH', p.id || row.id, row.nama); return true;
}, { tulis: true, super: true });
GP.A['admin.pasar'] = GP.adm(function () { return GP.semua('Pasar').map(function (p) { return { id: p.id, nama: p.nama, wilayah_id: p.wilayah_id, alamat: p.alamat, lat: GP.n(p.lat), lng: GP.n(p.lng), aktif: GP.b(p.aktif) }; }); });
GP.A['admin.pasarSimpan'] = GP.adm(function (ctx, p) {
  GP.wajib(p, ['nama', 'wilayah_id']); var row = { nama: GP.s(p.nama), wilayah_id: p.wilayah_id, alamat: GP.s(p.alamat), lat: GP.n(p.lat), lng: GP.n(p.lng), aktif: p.aktif === undefined ? true : GP.b(p.aktif) };
  if (p.id) GP.env.db.update('Pasar', p.id, row); else { row.id = GP.id('PSR'); GP.tambah('Pasar', row); }
  GP.log(ctx, 'PASAR', p.id || row.id, row.nama); return true;
}, { tulis: true });

/* ---------- Tarif, komisi, mark-up, kapasitas, penugasan, pengaturan (per layanan, dengan riwayat) ---------- */
GP.KUNCI_SET = ['tarif_belanja', 'tarif_makan', 'tarif_jalan', 'tarif_bantu', 'kapasitas', 'penugasan', 'umum', 'fitur', 'chatbot', 'peluncuran'];
GP.A['admin.pengaturan'] = GP.adm(function (ctx, p) {
  var o = {}; GP.KUNCI_SET.forEach(function (k) { o[k] = GP.set(k); });
  o.riwayat = GP.semua('Log', function (l) { return l.aksi === 'PENGATURAN'; }).sort(function (a, b) { return b.dibuat - a.dibuat; }).slice(0, 40).map(function (l) { return { objek: l.objek, detail: l.detail, oleh: l.oleh, dibuat: GP.n(l.dibuat) }; });
  o.default = GP.DEFAULT; o.rahasia = GP.env.rahasia ? GP.env.rahasia.daftar() : [];
  return o;
});
GP.A['admin.pengaturanSimpan'] = GP.adm(function (ctx, p) {
  if (GP.KUNCI_SET.indexOf(p.kunci) < 0) throw GP.galat('VALIDATION', 'Pengaturan tidak dikenal.');
  var v = p.nilai, lama = GP.set(p.kunci);
  if (/^tarif_/.test(p.kunci)) {
    if (GP.n(v.komisi_persen) > GP.n(v.komisi_maks)) throw GP.galat('VALIDATION', 'Komisi melebihi batas maksimal ' + v.komisi_maks + '%. Sistem menolak nilai di atas batas.', { komisi_persen: 'Melebihi batas.' });
    if (v.komisi_tipe) Object.keys(v.komisi_tipe).forEach(function (t) { if (GP.n(v.komisi_tipe[t]) > GP.n(v.komisi_maks)) throw GP.galat('VALIDATION', 'Komisi ' + t + ' melebihi batas maksimal.'); });
    if (v.markup_persen !== undefined && GP.n(v.markup_persen) > GP.n(v.markup_maks_persen || 100)) throw GP.galat('VALIDATION', 'Mark-up melebihi batas maksimal.');
  }
  if (p.kunci === 'umum' && v.bayar_mode && ['simulasi', 'midtrans'].indexOf(v.bayar_mode) < 0) throw GP.galat('VALIDATION', 'Mode pembayaran tidak dikenal.');
  var row = GP.ambil('Pengaturan', p.kunci), now = GP.env.now();
  if (row) GP.env.db.update('Pengaturan', p.kunci, { nilai: v, diubah: now, oleh: ctx.me.id }); else GP.tambah('Pengaturan', { id: p.kunci, nilai: v, diubah: now, oleh: ctx.me.id });
  var beda = []; if (!Array.isArray(v)) Object.keys(v).forEach(function (k) { if (JSON.stringify(v[k]) !== JSON.stringify(lama[k])) beda.push(k + ': ' + JSON.stringify(lama[k]) + ' → ' + JSON.stringify(v[k])); });
  GP.log(ctx, 'PENGATURAN', p.kunci, beda.join('; ').slice(0, 480) || 'diperbarui');
  return GP.set(p.kunci);
}, { tulis: true, super: true });
GP.A['admin.rahasiaSimpan'] = GP.adm(function (ctx, p) { if (!GP.env.rahasia) throw GP.galat('VALIDATION', 'Tidak tersedia di mode demo.'); var r = GP.env.rahasia.simpan(p.kunci, p.nilai); GP.log(ctx, 'RAHASIA', p.kunci, r.ada ? 'diperbarui' : 'dihapus'); return r; }, { tulis: true, super: true });
GP.A['admin.notifUji'] = GP.adm(function (ctx, p) { GP.env.kirim('WA', GP.hp62(p.hp || ctx.me.hp), ctx.me.nama, 'Uji', 'Uji notifikasi Gaspol berhasil ✅', 'UJI', '', true); return { antre: true }; }, { tulis: true, super: true });
GP.A['admin.kategoriBantu'] = GP.adm(function () { return GP.semua('KategoriBantu').sort(function (a, b) { return GP.n(a.urut) - GP.n(b.urut); }).map(function (k) { return { id: k.id, nama: k.nama, contoh: k.contoh, tarif_jam: GP.n(k.tarif_jam), komisi: GP.n(k.komisi), ikon: k.ikon, aktif: GP.b(k.aktif), urut: GP.n(k.urut) }; }); });
GP.A['admin.kategoriBantuSimpan'] = GP.adm(function (ctx, p) {
  GP.wajib(p, ['nama', 'tarif_jam']); var t = GP.set('tarif_bantu');
  if (GP.n(p.komisi) > GP.n(t.komisi_maks)) throw GP.galat('VALIDATION', 'Komisi melebihi batas maksimal ' + t.komisi_maks + '%.');
  var row = { nama: GP.s(p.nama), contoh: GP.s(p.contoh), tarif_jam: Math.max(0, GP.n(p.tarif_jam)), komisi: GP.n(p.komisi, t.komisi_persen), ikon: GP.s(p.ikon) || 'tangan', aktif: p.aktif === undefined ? true : GP.b(p.aktif), urut: GP.n(p.urut, 9) };
  if (p.id) { var lama = GP.harus('KategoriBantu', p.id, 'Kategori'); GP.env.db.update('KategoriBantu', p.id, row); GP.log(ctx, 'PENGATURAN', 'kategori_bantu', row.nama + ' tarif ' + lama.tarif_jam + ' → ' + row.tarif_jam); }
  else { row.id = GP.id('KTB'); GP.tambah('KategoriBantu', row); GP.log(ctx, 'PENGATURAN', 'kategori_bantu', 'tambah ' + row.nama); }
  return true;
}, { tulis: true, super: true });

/* ---------- Verifikasi (usaha, rider/driver, helper, rekening, kategori Bantu, wajah terkunci) ---------- */
GP.A['admin.verifikasi'] = GP.adm(function (ctx, p) {
  return GP.semua('Pengguna', function (u) { var rek = GP.j(u.rekening, {}) || {};
    return u.status === 'Pending' || GP.b(u.wajah_kunci) || (rek.no && !GP.b(rek.verif)) || GP.j(u.kategori_minta, []).length; }).sort(function (a, b) { return a.dibuat - b.dibuat; }).map(function (u) {
    var o = GP.publikUser(u, true), us = u.peran === 'mitra' ? GP.semua('Usaha', function (s) { return s.pemilik_id === u.id; })[0] : null, rek = GP.j(u.rekening, null);
    o.usaha = us ? GP.publikUsaha(us, true) : null; o.dibuat = GP.n(u.dibuat); o.rekening_lengkap = rek;
    o.perlu = []; if (u.status === 'Pending') o.perlu.push('akun'); if (GP.b(u.wajah_kunci)) o.perlu.push('wajah'); if (rek && rek.no && !GP.b(rek.verif)) o.perlu.push('rekening'); if (GP.j(u.kategori_minta, []).length) o.perlu.push('kategori');
    o.riwayat_wajah = GP.semua('Verifikasi', function (v) { return v.pengguna_id === u.id; }).sort(function (a, b) { return b.dibuat - a.dibuat; }).slice(0, 5).map(function (v) { return { hasil: v.hasil, jarak: GP.n(v.jarak), hari: v.hari, foto: v.foto, dibuat: GP.n(v.dibuat) }; });
    o.wajah_foto = u.wajah_foto || '';
    return o;
  });
});
GP.A['admin.berkas'] = GP.adm(function (ctx, p) { GP.log(ctx, 'LIHAT_BERKAS', p.id, ''); return { data: GP.env.berkasLihat(p.id) }; });
GP.A['admin.verifikasiPutus'] = GP.adm(function (ctx, p) {
  var u = GP.harus('Pengguna', p.id, 'Pengguna'), patch = {}, catat = [];
  if (p.akun) {
    patch.status = p.akun === 'setuju' ? 'Aktif' : 'Ditolak'; catat.push('akun ' + patch.status);
    var us = GP.semua('Usaha', function (s) { return s.pemilik_id === u.id; })[0]; if (us) GP.env.db.update('Usaha', us.id, { status: patch.status });
    GP.notif(u.id, p.akun === 'setuju' ? 'Akun terverifikasi ✅' : 'Verifikasi ditolak', p.akun === 'setuju' ? 'Selamat bergabung sebagai ' + GP.PERAN[u.peran] + '. Bila layanan di wilayahmu masih Segera Hadir, status Anda "Terverifikasi, menunggu peluncuran".' : (GP.s(p.catatan) || 'Lengkapi dokumen lalu hubungi admin.'), '/akun', { wa: true, event: 'VERIFIKASI', ref: u.id });
    Object.keys(GP.LAYANAN).forEach(function (l) { GP.cekAmbang(l, u.wilayah_id); });
  }
  if (p.rekening) { var rek = GP.j(u.rekening, {}); rek.verif = p.rekening === 'setuju'; patch.rekening = rek; catat.push('rekening ' + p.rekening); GP.notif(u.id, 'Rekening ' + (rek.verif ? 'terverifikasi' : 'ditolak'), rek.verif ? 'Pencairan otomatis sudah aktif.' : 'Periksa kembali data rekening.', '/uang'); }
  if (p.kategori) { patch.kategori_bantu = (p.kategori || []).slice(0, 20); patch.kategori_minta = []; catat.push('kategori ' + patch.kategori_bantu.join(',')); GP.notif(u.id, 'Kategori Bantu disetujui', 'Kategori aktif: ' + patch.kategori_bantu.length + '.', '/'); }
  if (p.buka_wajah) { patch.wajah_kunci = false; patch.wajah_gagal = 0; if (p.buka_wajah === 'manual') patch.verif_hari = GP.hariOps(GP.env.now()); catat.push('wajah dibuka ' + p.buka_wajah);
    GP.semua('Tiket', function (t) { return t.pengguna_id === u.id && t.kategori === 'Verifikasi wajah' && t.status !== 'Selesai'; }).forEach(function (t) { GP.env.db.update('Tiket', t.id, { status: 'Selesai', keputusan: 'Diverifikasi manual' }); });
    GP.notif(u.id, 'Verifikasi wajah dibuka', p.buka_wajah === 'manual' ? 'Admin memverifikasi Anda secara manual untuk hari ini.' : 'Silakan ulangi verifikasi wajah.', '/'); }
  if (p.catatan !== undefined) patch.catatan_admin = GP.s(p.catatan).slice(0, 300);
  GP.ubah('Pengguna', u.id, patch); GP.log(ctx, 'VERIFIKASI', u.id, catat.join('; '));
  return true;
}, { tulis: true });

/* ---------- Pengguna ---------- */
GP.A['admin.pengguna'] = GP.adm(function (ctx, p) {
  return GP.semua('Pengguna', function (u) { return (!p.peran || u.peran === p.peran) && (!p.status || u.status === p.status) && GP.cocokCari(u.nama + ' ' + u.hp + ' ' + u.email + ' ' + u.plat, p.q); })
    .sort(function (a, b) { return b.dibuat - a.dibuat; }).slice(0, 200).map(function (u) { var o = GP.publikUser(u, true); o.dibuat = GP.n(u.dibuat); o.saldo = GP.saldo(u.id); o.respon = GP.n(u.tawar_n) ? Math.round(GP.n(u.terima_n) / GP.n(u.tawar_n) * 100) : null; return o; });
});
GP.A['admin.penggunaUbah'] = GP.adm(function (ctx, p) {
  var u = GP.harus('Pengguna', p.id, 'Pengguna'), patch = {}, catat = [];
  if (p.status && ['Aktif', 'Pending', 'Ditolak', 'Blokir'].indexOf(p.status) > -1) { patch.status = p.status; if (p.status === 'Blokir') { patch.online = false; patch.sesi_min = GP.env.now(); } catat.push('status ' + p.status); }
  if (p.suspend !== undefined) { patch.suspend_sampai = GP.n(p.suspend) > 0 ? GP.env.now() + GP.n(p.suspend) * 3600e3 : 0; patch.suspend_alasan = GP.s(p.alasan); if (patch.suspend_sampai) patch.online = false; catat.push('suspend ' + p.suspend + ' jam'); }
  if (p.setor_blokir !== undefined) { patch.setor_blokir = GP.b(p.setor_blokir); catat.push('blokir setoran ' + patch.setor_blokir); }
  if (p.peran) { if (ctx.me.peran !== 'superadmin') throw GP.galat('FORBIDDEN', 'Hanya Super Admin yang bisa mengubah peran.'); if (u.id === ctx.me.id) throw GP.galat('VALIDATION', 'Tidak bisa mengubah peran sendiri.'); patch.peran = p.peran; patch.sesi_min = GP.env.now(); catat.push('peran ' + u.peran + ' → ' + p.peran); }
  if (p.reset_sandi) { if (ctx.me.peran !== 'superadmin') throw GP.galat('FORBIDDEN', 'Hanya Super Admin.'); var baru = GP.env.acak(8); var s = GP.setSandi(baru); patch.sandi_hash = s.sandi_hash; patch.sandi_salt = s.sandi_salt; patch.sesi_min = GP.env.now(); catat.push('reset sandi'); GP.ubah('Pengguna', u.id, patch); GP.log(ctx, 'PENGGUNA', u.id, catat.join('; ')); return { sandi_sementara: baru }; }
  GP.ubah('Pengguna', u.id, patch); GP.log(ctx, 'PENGGUNA', u.id, catat.join('; '));
  if (patch.status === 'Blokir' || patch.suspend_sampai) GP.notif(u.id, patch.status === 'Blokir' ? 'Akun diblokir' : 'Akun disuspend', GP.s(p.alasan) || 'Hubungi admin untuk informasi.', '/bantuan');
  return true;
}, { tulis: true });

/* ---------- Pesanan & penugasan manual ---------- */
GP.A['admin.pesanan'] = GP.adm(function (ctx, p) {
  var now = GP.env.now();
  return GP.semua('Pesanan', function (o) { return (!p.layanan || o.layanan === p.layanan) && (!p.status || (p.status === 'aktif' ? GP.AKTIF(o) : p.status === 'dicari' ? GP.cari.sedangCari(o) || o.status === 'tidak_ada_mitra' : o.status === p.status)) && GP.cocokCari(o.id + ' ' + o.catatan, p.q); })
    .sort(function (a, b) { return b.dibuat - a.dibuat; }).slice(0, 150).map(function (o) { var c = GP.j(o.cari, {}), pl = GP.ambil('Pengguna', o.pelanggan_id) || {}, k = GP.ambil('Pengguna', o.kurir_id) || {};
      return { id: o.id, layanan: o.layanan, status: o.status, status_label: GP.STATUS[o.status], total: GP.n(o.total), metode: o.metode, dibuat: GP.n(o.dibuat), pelanggan: pl.nama, kurir: k.nama || '', wilayah_id: o.wilayah_id,
        cari: { tahap: c.tahap || '', ditawari: (c.ditawari || []).map(function (id) { return (GP.ambil('Pengguna', id) || {}).nama; }), tawar: c.tawar ? (GP.ambil('Pengguna', c.tawar.id) || {}).nama : '', mulai: GP.n(c.mulai), detik: c.mulai ? Math.round((now - GP.n(c.mulai)) / 1000) : 0 } }; });
});
GP.A['admin.kandidat'] = GP.adm(function (ctx, p) { var o = GP.harus('Pesanan', p.id, 'Pesanan'); return GP.cari.kandidat(o, GP.env.now(), 50, []).slice(0, 20).map(function (k) { var u = GP.ambil('Pengguna', k.id); return { id: k.id, nama: u.nama, armada: u.armada, jarak: k.jarak, rating: GP.n(u.rating) }; }); });
GP.A['admin.pesananAksi'] = GP.adm(function (ctx, p) {
  var o = GP.harus('Pesanan', p.id, 'Pesanan'), now = GP.env.now();
  if (p.aksi === 'batal') { GP.batalkan(o, 'admin', GP.s(p.alasan) || 'Dibatalkan admin', { tanpaRefund: GP.b(p.tanpa_refund) }); }
  else if (p.aksi === 'tugaskan') { var k = GP.harus('Pengguna', p.kurir_id, 'Mitra'); if (!GP.cari.sedangCari(o) && o.status !== 'tidak_ada_mitra' && GP.j(o.cari, {}).tahap !== 'habis') throw GP.galat('VALIDATION', 'Pesanan tidak sedang mencari mitra.');
    var c = GP.j(o.cari, {}); c.tahap = c.tahap === 'habis' ? 'rebutan' : c.tahap; GP.env.db.update('Pesanan', o.id, { cari: c }); GP.cari.terima(GP.ambil('Pesanan', o.id), k, now, false); GP.notif(k.id, 'Ditugaskan admin', 'Anda ditugaskan ke ' + o.id + '.', '/tugas/' + o.id); }
  else if (p.aksi === 'selesai') { GP.selesaikan(o, ctx); }
  else if (p.aksi === 'refund') { GP.buatRefund(o, GP.n(p.jumlah), GP.s(p.alasan) || 'Refund oleh admin'); }
  else if (p.aksi === 'cari_ulang') { var patch = { cari: GP.cari.awal(now) }; if (o.status === 'tidak_ada_mitra') patch.status = 'mencari'; GP.ubah('Pesanan', o.id, patch); GP.cari.langkah(GP.ambil('Pesanan', o.id), now); }
  else throw GP.galat('VALIDATION', 'Aksi tidak dikenal.');
  GP.log(ctx, 'PESANAN_' + String(p.aksi).toUpperCase(), o.id, GP.s(p.alasan) + (p.jumlah ? ' ' + p.jumlah : ''));
  return GP.publikPesanan(GP.ambil('Pesanan', o.id), ctx.me);
}, { tulis: true });

/* ---------- Pembatalan & laporan SOP ---------- */
GP.A['admin.pembatalan'] = GP.adm(function (ctx, p) {
  return GP.semua('Pembatalan', function (b) { return !p.status || b.sah === p.status; }).sort(function (a, b) { return b.dibuat - a.dibuat; }).slice(0, 150).map(function (b) {
    var u = GP.ambil('Pengguna', b.pengguna_id) || {}, o = GP.ambil('Pesanan', b.pesanan_id) || {};
    return { id: b.id, pesanan_id: b.pesanan_id, layanan: o.layanan, status_pesanan: GP.STATUS[o.status], pengguna: u.nama, peran: b.peran, alasan: b.alasan, hari: b.hari, sah: b.sah, foto: b.foto, dibuat: GP.n(b.dibuat),
      sop: GP.j(o.sop, null), hari_ini_n: GP.semua('Pembatalan', function (x) { return x.pengguna_id === b.pengguna_id && x.hari === b.hari && x.sah !== 'Sah' && x.sah !== 'Otomatis'; }).length };
  });
});
GP.A['admin.pembatalanPutus'] = GP.adm(function (ctx, p) {
  var b = GP.harus('Pembatalan', p.id, 'Pembatalan'), o = GP.ambil('Pesanan', b.pesanan_id), sah = p.sah === 'Sah' ? 'Sah' : 'Tidak sah';
  GP.env.db.update('Pembatalan', b.id, { sah: sah, diputus_oleh: ctx.me.id });
  if (b.peran === 'pelanggan_minta' && o) {
    if (sah === 'Sah' && GP.AKTIF(o)) GP.batalkan(o, 'admin', 'Disetujui admin: ' + b.alasan);
    else GP.notif(o.pelanggan_id, 'Permintaan pembatalan ditolak', 'Pesanan ' + o.id + ' tetap diproses.' + (GP.s(p.catatan) ? ' ' + p.catatan : ''), '/pesanan/' + o.id);
  } else if (sah === 'Sah') {
    var u = GP.ambil('Pengguna', b.pengguna_id), n = GP.semua('Pembatalan', function (x) { return x.pengguna_id === b.pengguna_id && x.hari === b.hari && x.sah !== 'Sah' && x.sah !== 'Otomatis'; }).length;
    if (u && n < GP.n(GP.set('umum').batal_maks) && GP.n(u.suspend_sampai) > GP.env.now()) { GP.env.db.update('Pengguna', u.id, { suspend_sampai: 0, suspend_alasan: '' }); GP.notif(u.id, 'Suspend dicabut', 'Pembatalan Anda dinyatakan sah oleh admin.', '/'); }
  }
  if (o && GP.j(o.sop, null) && b.peran === 'kurir') { var s = GP.j(o.sop, {}); s.sah = sah; GP.env.db.update('Pesanan', o.id, { sop: s }); }
  GP.log(ctx, 'PEMBATALAN', b.id, sah + ' ' + GP.s(p.catatan)); return true;
}, { tulis: true });

/* ---------- Keuangan: pembayaran masuk, refund, payout, setoran, talangan ---------- */
GP.A['admin.keuangan'] = GP.adm(function (ctx) {
  var nm = function (id) { return (GP.ambil('Pengguna', id) || {}).nama || id; };
  var saldo = {}; GP.semua('Mutasi').forEach(function (m) { saldo[m.pengguna_id] = (saldo[m.pengguna_id] || 0) + GP.n(m.jumlah); });
  var pb = GP.semua('Pembayaran').sort(function (a, b) { return b.dibuat - a.dibuat; });
  return {
    ringkas: { masuk: pb.filter(function (b) { return b.status === 'Lunas'; }).reduce(function (s, b) { return s + GP.n(b.jumlah); }, 0), refund: GP.semua('Refund').reduce(function (s, r) { return s + GP.n(r.jumlah); }, 0),
      payout: GP.semua('Payout').reduce(function (s, x) { return s + GP.n(x.jumlah); }, 0), hutang_mitra: Object.keys(saldo).reduce(function (s, k) { return s + Math.max(0, saldo[k]); }, 0),
      tagihan_setoran: Object.keys(saldo).reduce(function (s, k) { return s + Math.max(0, -saldo[k]); }, 0), untung: GP.semua('Pesanan', function (o) { return o.status === 'selesai'; }).reduce(function (s, o) { return s + GP.n(o.untung); }, 0) },
    pembayaran: pb.slice(0, 60).map(function (b) { return { id: b.id, pesanan_id: b.pesanan_id, pengguna: nm(b.pengguna_id), jenis: b.jenis, jumlah: GP.n(b.jumlah), metode: b.metode, status: b.status, gateway: b.gateway, dibuat: GP.n(b.dibuat) }; }),
    refund: GP.semua('Refund').sort(function (a, b) { return b.dibuat - a.dibuat; }).slice(0, 60).map(function (r) { return { id: r.id, pesanan_id: r.pesanan_id, pengguna: nm(r.pengguna_id), jumlah: GP.n(r.jumlah), alasan: r.alasan, metode: r.metode, tujuan: GP.j(r.tujuan, null), status: r.status, dibuat: GP.n(r.dibuat) }; }),
    payout: GP.semua('Payout').sort(function (a, b) { return b.dibuat - a.dibuat; }).slice(0, 60).map(function (x) { return { id: x.id, pengguna: nm(x.pengguna_id), jumlah: GP.n(x.jumlah), tujuan: GP.j(x.tujuan, null), status: x.status, ref: x.ref, dibuat: GP.n(x.dibuat) }; }),
    setoran: Object.keys(saldo).filter(function (k) { return saldo[k] < 0; }).map(function (k) { var u = GP.ambil('Pengguna', k) || {}; return { id: k, nama: u.nama, peran: u.peran, tagihan: -saldo[k], blokir: GP.b(u.setor_blokir) }; }).sort(function (a, b) { return b.tagihan - a.tagihan; }),
    talangan: GP.semua('Pengguna', function (u) { return u.peran === 'kurir' && u.status === 'Aktif'; }).map(function (u) { return { id: u.id, nama: u.nama, talangan: GP.n(u.talangan), maks: GP.batasTalangan(u), rating: GP.n(u.rating) }; })
  };
});
GP.A['admin.refundUbah'] = GP.adm(function (ctx, p) { var r = GP.harus('Refund', p.id, 'Refund'); GP.ubah('Refund', r.id, { status: p.status, ref: GP.s(p.ref) || r.ref }); GP.notif(r.pengguna_id, 'Status refund: ' + p.status, GP.rp(r.jumlah) + ' untuk ' + r.pesanan_id + '.', '/pesanan/' + r.pesanan_id); GP.log(ctx, 'REFUND', r.id, p.status + ' ' + GP.s(p.ref)); return true; }, { tulis: true });
GP.A['admin.payoutUbah'] = GP.adm(function (ctx, p) {
  var x = GP.harus('Payout', p.id, 'Payout'); GP.ubah('Payout', x.id, { status: p.status, ref: GP.s(p.ref) || x.ref });
  if (p.status === 'Gagal' && x.status !== 'Gagal') GP.mutasi(x.pengguna_id, 'koreksi', GP.n(x.jumlah), '', 'Pencairan ' + x.id + ' gagal, saldo dikembalikan');
  GP.notif(x.pengguna_id, 'Pencairan ' + p.status, GP.rp(x.jumlah) + (p.status === 'Gagal' ? ' dikembalikan ke Buku Pendapatan.' : ' sudah dikirim.'), '/uang'); GP.log(ctx, 'PAYOUT', x.id, p.status); return true;
}, { tulis: true });
GP.A['admin.payoutJalankan'] = GP.adm(function (ctx) { var n = GP.payoutOtomatis(GP.env.now()); GP.log(ctx, 'PAYOUT_MASSAL', '', n + ' pencairan'); return { n: n }; }, { tulis: true, super: true });

/* ---------- Tiket, ulasan, program ---------- */
GP.A['admin.tiket'] = GP.adm(function (ctx, p) {
  return GP.semua('Tiket', function (t) { return !p.status || t.status === p.status; }).sort(function (a, b) { return (a.status === 'Selesai') - (b.status === 'Selesai') || b.diubah - a.diubah; }).slice(0, 150)
    .map(function (t) { var o = GP.publikTiket(t); o.pengguna = (GP.ambil('Pengguna', t.pengguna_id) || {}).nama || (GP.ambil('Usaha', t.pengguna_id) || {}).nama || t.pengguna_id; return o; });
});
GP.A['admin.tiketPutus'] = GP.adm(function (ctx, p) {
  var t = GP.harus('Tiket', p.id, 'Tiket'), ps = GP.j(t.pesan, []); if (GP.s(p.isi)) ps.push({ dari: ctx.me.id, nama: 'Tim Gaspol', isi: GP.s(p.isi), t: GP.env.now(), admin: true });
  GP.ubah('Tiket', t.id, { status: p.status || t.status, keputusan: GP.s(p.keputusan) || t.keputusan, pesan: ps });
  GP.notif(t.pengguna_id, 'Tiket ' + t.id + ': ' + (p.status || t.status), GP.s(p.keputusan || p.isi).slice(0, 120), '/tiket/' + t.id); GP.log(ctx, 'TIKET', t.id, p.status + ' ' + GP.s(p.keputusan)); return true;
}, { tulis: true });
GP.A['admin.ulasan'] = GP.adm(function (ctx, p) {
  return GP.semua('Ulasan', function (r) { return !p.dilaporkan || GP.n(r.laporan) > 0; }).sort(function (a, b) { return GP.n(b.laporan) - GP.n(a.laporan) || b.dibuat - a.dibuat; }).slice(0, 150).map(function (r) {
    var o = GP.publikUlasan(r, true); o.untuk = r.untuk_jenis === 'usaha' ? (GP.ambil('Usaha', r.untuk_id) || {}).nama : (GP.ambil('Pengguna', r.untuk_id) || {}).nama; o.dari_nama = (GP.ambil('Pengguna', r.dari_id) || {}).nama; return o; });
});
GP.A['admin.ulasanModerasi'] = GP.adm(function (ctx, p) { var r = GP.harus('Ulasan', p.id, 'Ulasan'); GP.ubah('Ulasan', r.id, { sembunyi: GP.b(p.sembunyi), laporan: GP.b(p.sembunyi) ? GP.n(r.laporan) : 0 }); if (!GP.b(r.privat)) GP.perbaruiRating(r.untuk_jenis, r.untuk_id); GP.log(ctx, 'MODERASI', r.id, GP.b(p.sembunyi) ? 'disembunyikan' : 'ditampilkan'); return true; }, { tulis: true });
GP.A['admin.program'] = GP.adm(function () {
  return { program: GP.semua('Program').sort(function (a, b) { return b.dibuat - a.dibuat; }).map(function (p) { return { id: p.id, nama: p.nama, peran: p.peran, syarat: GP.j(p.syarat, {}), mulai: GP.n(p.mulai), selesai: GP.n(p.selesai), hadiah_jenis: p.hadiah_jenis, hadiah_nilai: GP.n(p.hadiah_nilai), hadiah_ket: p.hadiah_ket, kuota: GP.n(p.kuota), klaim_n: GP.n(p.klaim_n), aktif: GP.b(p.aktif) }; }),
    klaim: GP.semua('Klaim').sort(function (a, b) { return b.dibuat - a.dibuat; }).slice(0, 100).map(function (k) { return { id: k.id, program: (GP.ambil('Program', k.program_id) || {}).nama, pengguna: (GP.ambil('Pengguna', k.pengguna_id) || {}).nama, status: k.status, dibuat: GP.n(k.dibuat) }; }) };
});
GP.A['admin.programSimpan'] = GP.adm(function (ctx, p) {
  GP.wajib(p, ['nama', 'peran', 'hadiah_jenis']);
  var row = { nama: GP.s(p.nama), peran: p.peran, syarat: { metrik: p.metrik || 'selesai', target: GP.n(p.target, 10), min_rating: GP.n(p.min_rating) }, mulai: GP.n(p.mulai) || GP.env.now(), selesai: GP.n(p.selesai) || GP.env.now() + 30 * 864e5,
    hadiah_jenis: p.hadiah_jenis, hadiah_nilai: GP.n(p.hadiah_nilai), hadiah_ket: GP.s(p.hadiah_ket), kuota: GP.n(p.kuota), aktif: p.aktif === undefined ? true : GP.b(p.aktif) };
  if (p.id) GP.env.db.update('Program', p.id, row); else { row.id = GP.id('PRG'); row.klaim_n = 0; row.dibuat = GP.env.now(); GP.tambah('Program', row);
    GP.semua('Pengguna', function (u) { return (row.peran === 'semua' || u.peran === row.peran) && u.status === 'Aktif'; }).forEach(function (u) { GP.notif(u.id, 'Program baru: ' + row.nama, 'Lihat syarat dan hadiahnya di menu Pencapaian.', '/capai'); }); }
  GP.log(ctx, 'PROGRAM', p.id || row.id, row.nama); return true;
}, { tulis: true });
GP.A['admin.klaimUbah'] = GP.adm(function (ctx, p) { var k = GP.harus('Klaim', p.id, 'Klaim'); GP.env.db.update('Klaim', k.id, { status: p.status }); GP.notif(k.pengguna_id, 'Hadiah: ' + p.status, 'Status klaim hadiah Anda diperbarui.', '/capai'); return true; }, { tulis: true });

/* ---------- Laporan admin & log ---------- */
GP.A['admin.laporan'] = GP.adm(function (ctx, p) {
  var periode = ['harian', 'mingguan', 'bulanan'].indexOf(p.periode) > -1 ? p.periode : 'harian', now = GP.env.now();
  var jangka = { harian: 30 * 864e5, mingguan: 12 * 7 * 864e5, bulanan: 365 * 864e5 }[periode], mulai = now - jangka, seri = {}, perLay = {}, perWil = {};
  var sel = GP.semua('Pesanan', function (o) { return o.status === 'selesai' && GP.n(o.selesai_t) >= mulai && (!p.wilayah_id || o.wilayah_id === p.wilayah_id); });
  sel.forEach(function (o) {
    var k = GP.kunciPeriode(o.selesai_t, periode); seri[k] = seri[k] || { pesanan: 0, gmv: 0, untung: 0 }; seri[k].pesanan++; seri[k].gmv += GP.n(o.total); seri[k].untung += GP.n(o.untung);
    perLay[o.layanan] = perLay[o.layanan] || { pesanan: 0, gmv: 0, untung: 0 }; perLay[o.layanan].pesanan++; perLay[o.layanan].gmv += GP.n(o.total); perLay[o.layanan].untung += GP.n(o.untung);
    var w = (GP.ambil('Wilayah', o.wilayah_id) || {}).nama || o.wilayah_id; perWil[w] = (perWil[w] || 0) + GP.n(o.total);
  });
  var batal = GP.semua('Pesanan', function (o) { return o.status === 'batal' && GP.n(o.dibuat) >= mulai; }).length;
  return { periode: periode, ringkas: { pesanan: sel.length, gmv: sel.reduce(function (s, o) { return s + GP.n(o.total); }, 0), untung: sel.reduce(function (s, o) { return s + GP.n(o.untung); }, 0), batal: batal,
      rata: sel.length ? Math.round(sel.reduce(function (s, o) { return s + GP.n(o.total); }, 0) / sel.length) : 0 },
    seri: Object.keys(seri).sort().map(function (k) { return { label: k, pesanan: seri[k].pesanan, gmv: seri[k].gmv, untung: seri[k].untung }; }), per_layanan: perLay, per_wilayah: perWil,
    baris: sel.sort(function (a, b) { return b.selesai_t - a.selesai_t; }).slice(0, 300).map(function (o) { return { tanggal: GP.n(o.selesai_t), id: o.id, layanan: o.layanan, metode: o.metode, total: GP.n(o.total), markup: GP.n(o.markup), komisi: GP.n(o.komisi), layanan_biaya: GP.n(o.biaya_layanan), untung: GP.n(o.untung) }; }) };
});
GP.A['admin.log'] = GP.adm(function (ctx, p) { return GP.semua('Log', function (l) { return GP.cocokCari(l.aksi + ' ' + l.objek + ' ' + l.detail + ' ' + l.oleh, p.q); }).sort(function (a, b) { return b.dibuat - a.dibuat; }).slice(0, 200).map(function (l) { return { aksi: l.aksi, objek: l.objek, detail: l.detail, oleh: l.oleh, dibuat: GP.n(l.dibuat) }; }); });

/* ===== 90-seed.js ===== */
/* =====================================================================
 * Logika_Seed — data awal. seedMaster: wilayah, pasar, kategori Bantu,
 * status peluncuran (semua Segera Hadir). seedDemo: akun & transaksi
 * contoh (dipakai mode demo, atau opsional lewat isiDataContoh()).
 * ===================================================================== */
var GP = GP || {};

GP.seedMaster = function (now) {
  var db = GP.env.db, n = 0;
  if (!GP.semua('Wilayah').length) {
    db.insert('Wilayah', [{ id: 'WIL-MKS', nama: 'Makassar Kota', kota: 'Makassar', lat: -5.1420, lng: 119.4250, aktif: true },
      { id: 'WIL-GWA', nama: 'Gowa · Sungguminasa', kota: 'Gowa', lat: -5.2010, lng: 119.4530, aktif: true }]); n++;
  }
  if (!GP.semua('Pasar').length) {
    db.insert('Pasar', [{ id: 'PSR-TERONG', nama: 'Pasar Terong', wilayah_id: 'WIL-MKS', alamat: 'Jl. Terong, Makassar', lat: -5.1339, lng: 119.4232, aktif: true },
      { id: 'PSR-PABAENG', nama: "Pasar Pa'baeng-baeng", wilayah_id: 'WIL-MKS', alamat: 'Jl. Sultan Alauddin, Makassar', lat: -5.1683, lng: 119.4332, aktif: true },
      { id: 'PSR-MINASA', nama: 'Pasar Minasa Maupa', wilayah_id: 'WIL-GWA', alamat: 'Sungguminasa, Gowa', lat: -5.2036, lng: 119.4472, aktif: true }]); n++;
  }
  if (!GP.semua('KategoriBantu').length) {
    db.insert('KategoriBantu', [
      { id: 'KTB-ANTRE', nama: 'Antre dan Tunggu', contoh: 'Antre loket atau layanan, menunggu paket atau tamu', tarif_jam: 25000, komisi: 10, ikon: 'jam', aktif: true, urut: 1 },
      { id: 'KTB-TITIP', nama: 'Titip Beli dan Titip Urus', contoh: 'Membeli barang, mengantar atau mengambil dokumen ringan', tarif_jam: 25000, komisi: 10, ikon: 'tas', aktif: true, urut: 2 },
      { id: 'KTB-ANGKAT', nama: 'Angkat dan Bawa Barang', contoh: 'Mengangkat barang, bantu pindahan ringan', tarif_jam: 40000, komisi: 10, ikon: 'kotak', aktif: true, urut: 3 },
      { id: 'KTB-BERSIH', nama: 'Bersih-bersih Ringan', contoh: 'Merapikan ruangan, membersihkan ringan', tarif_jam: 35000, komisi: 10, ikon: 'kilau', aktif: true, urut: 4 },
      { id: 'KTB-UMUM', nama: 'Bantu Umum (Lainnya)', contoh: 'Kebutuhan lain yang dijelaskan pelanggan', tarif_jam: 30000, komisi: 10, ikon: 'tangan', aktif: true, urut: 5 }]); n++;
  }
  return n;
};

GP.seedDemo = function (now) {
  if (GP.ambil('Pengguna', 'USR-ALIA')) return 0;
  var db = GP.env.db, sandi = GP.setSandi('gaspol123'), hari = GP.hariOps(now);
  var u = function (o) { var d = { sandi_hash: sandi.sandi_hash, sandi_salt: sandi.sandi_salt, sesi_min: 0, status: 'Aktif', wilayah_id: 'WIL-MKS', tema: 'terang', dokumen: {}, kategori_bantu: [], kategori_minta: [],
    rating: 0, ulasan_n: 0, poin: 0, talangan: 100000, tawar_n: 0, terima_n: 0, lewat_n: 0, dibuat: now - 40 * 864e5, diubah: now, bot: true, email: '' }; Object.keys(o).forEach(function (k) { d[k] = o[k]; }); return d; };
  var veri = { verif_hari: hari, online: true, online_hari: hari, wajah_setuju: true, idle_sejak: now - 600e3 };
  var tpl = function () { var v = []; for (var i = 0; i < 128; i++) v.push(Math.round(Math.sin(i * 1.7) * 1e4) / 1e5); return v; };
  db.insert('Pengguna', [
    u({ id: 'USR-ADMIN', nama: 'Tim Gaspol', hp: '081200000000', email: 'admin@gaspol.id', peran: 'superadmin', bot: false }),
    u({ id: 'USR-ALIA', nama: 'Alia Rahman', hp: '081200000001', email: 'alia@contoh.id', peran: 'pelanggan', alamat: 'Jl. Kemang Raya No. 45, Makassar', lat: -5.1452, lng: 119.4305, bot: false, poin: 85 }),
    u({ id: 'USR-SARI', nama: 'Bu Sari', hp: '081200000011', peran: 'mitra', poin: 340 }),
    u({ id: 'USR-JAYA', nama: 'Pak Jaya', hp: '081200000012', peran: 'mitra', poin: 210 }),
    u({ id: 'USR-NUR', nama: 'Ibu Nur', hp: '081200000013', peran: 'mitra', poin: 150 }),
    u({ id: 'USR-RUDI', nama: 'Daeng Rudi', hp: '081200000014', peran: 'mitra', poin: 120 }),
    u({ id: 'USR-WATI', nama: 'Bu Wati', hp: '081200000015', peran: 'mitra', poin: 260 }),
    u({ id: 'USR-SINTA', nama: 'Sinta Lestari', hp: '081200000016', peran: 'mitra', poin: 90 }),
    u(Object.assign({ id: 'USR-BUDI', nama: 'Budi Santoso', hp: '081200000021', peran: 'kurir', armada: 'motor', plat: 'DD 4123 XY', kapasitas: 'besar', rating: 4.9, ulasan_n: 12, poin: 520, talangan: 100000, tawar_n: 40, terima_n: 37, wajah_templat: tpl(), lok_lat: -5.1352, lok_lng: 119.4245, lok_t: now }, veri)),
    u(Object.assign({ id: 'USR-RAHMAT', nama: 'Rahmat Hidayat', hp: '081200000022', peran: 'kurir', armada: 'motor', plat: 'DD 2291 KB', kapasitas: 'sedang', rating: 4.8, ulasan_n: 9, poin: 410, tawar_n: 30, terima_n: 26, wajah_templat: tpl(), lok_lat: -5.1371, lok_lng: 119.4270, lok_t: now }, veri)),
    u(Object.assign({ id: 'USR-ANDI', nama: 'Andi Saputra', hp: '081200000023', peran: 'kurir', armada: 'mobil', plat: 'DD 1789 KA', kapasitas: 'sangat_besar', rating: 4.7, ulasan_n: 5, poin: 180, tawar_n: 10, terima_n: 9, wajah_templat: tpl(), lok_lat: -5.1398, lok_lng: 119.4282, lok_t: now }, veri)),
    u(Object.assign({ id: 'USR-RINA', nama: 'Rina Maharani', hp: '081200000031', peran: 'helper', rating: 4.9, ulasan_n: 7, poin: 300, kategori_bantu: ['KTB-ANTRE', 'KTB-TITIP', 'KTB-BERSIH', 'KTB-UMUM'], tawar_n: 12, terima_n: 11, wajah_templat: tpl(), lok_lat: -5.1440, lok_lng: 119.4290, lok_t: now }, veri)),
    u(Object.assign({ id: 'USR-YUSUF', nama: 'Yusuf Pratama', hp: '081200000032', peran: 'helper', rating: 4.6, ulasan_n: 4, poin: 140, kategori_bantu: ['KTB-ANTRE', 'KTB-TITIP', 'KTB-ANGKAT', 'KTB-BERSIH', 'KTB-UMUM'], tawar_n: 8, terima_n: 6, wajah_templat: tpl(), lok_lat: -5.1470, lok_lng: 119.4330, lok_t: now }, veri)),
    u({ id: 'USR-HERMAN', nama: 'Herman Syah', hp: '081200000024', peran: 'kurir', armada: 'motor', plat: 'DD 5512 QA', kapasitas: 'sedang', status: 'Pending', dokumen: { ktp: { id: '', t: now }, sim: { id: '', t: now }, stnk: { id: '', t: now } }, dibuat: now - 864e5 }),
    u({ id: 'USR-DEWI', nama: 'Dewi Anggraini', hp: '081200000002', peran: 'pelanggan', alamat: 'Jl. Hertasning, Makassar', lat: -5.1612, lng: 119.4470, bot: false }),
    u({ id: 'USR-FAJAR', nama: 'Fajar Nugraha', hp: '081200000003', peran: 'pelanggan', wilayah_id: 'WIL-GWA', lat: -5.2005, lng: 119.4510, bot: false })
  ]);
  var us = function (id, pemilik, nama, tipe, pasar, lat, lng, buka, tutup, rating, n, desk) { return { id: id, pemilik_id: pemilik, nama: nama, tipe: tipe, pasar_id: pasar, wilayah_id: 'WIL-MKS', alamat: pasar ? '' : 'Makassar', lat: lat, lng: lng, jam_buka: buka, jam_tutup: tutup, tutup_manual: false, foto: '', deskripsi: desk, rating: rating, ulasan_n: n, status: 'Aktif', template_nota: '', terjual: n * 3, dibuat: now - 40 * 864e5 }; };
  db.insert('Usaha', [
    us('USH-SAYUR', 'USR-SARI', 'Warung Sayur Berkah', 'Warung', 'PSR-TERONG', -5.1341, 119.4229, '05:00', '22:00', 4.8, 24, 'Sayur segar dipetik pagi, timbangan jujur.'),
    us('USH-IKAN', 'USR-JAYA', 'Toko Ikan Segar Jaya', 'Toko', 'PSR-TERONG', -5.1336, 119.4237, '05:00', '21:00', 4.9, 18, 'Ikan & hasil laut langsung dari pelelangan Paotere.'),
    us('USH-BUMBU', 'USR-NUR', 'Kedai Bumbu Nusantara', 'Warung', 'PSR-TERONG', -5.1344, 119.4226, '06:00', '21:00', 4.7, 11, 'Bumbu dapur, sembako, dan telur.'),
    us('USH-WARKOP', 'USR-RUDI', 'Warkop Pagi Ceria', 'Warkop', '', -5.1398, 119.4268, '06:00', '23:59', 4.6, 9, 'Kopi susu, teh tarik, gorengan hangat.'),
    us('USH-COTO', 'USR-WATI', 'RM Coto Gaspol Rasa', 'Rumah Makan', '', -5.1425, 119.4211, '07:00', '22:00', 4.8, 15, 'Coto, konro, dan es pisang ijo khas Makassar.'),
    us('USH-CAFE', 'USR-SINTA', 'Cafe Senja Teduh', 'Cafe', '', -5.1466, 119.4318, '09:00', '23:00', 4.7, 6, 'Kopi gula aren, matcha, dan pastri.')
  ]);
  var pid = 0, pr = function (usaha, nama, kat, satuan, harga, mode, takaran, opsi, sinonim, stok, terjual) {
    pid++; return { id: 'PRD-' + (100 + pid), usaha_id: usaha, nama: nama, kategori: kat, satuan: satuan, harga: harga, mode: mode, takaran: takaran || [1], nominal_min: 5000, stok: stok === undefined ? '' : stok,
      status_stok: 'Tersedia', opsi: opsi || [], sinonim: sinonim || '', foto: '', deskripsi: '', aktif: true, terjual: terjual || 0, diubah: now };
  };
  var gula = { grup: 'Gula', wajib: true, multi: false, pilihan: [{ nama: 'Normal', harga: 0 }, { nama: 'Kurang manis', harga: 0 }, { nama: 'Tanpa gula', harga: 0 }] };
  var suhu = { grup: 'Penyajian', wajib: true, multi: false, pilihan: [{ nama: 'Es', harga: 0 }, { nama: 'Panas', harga: 0 }] };
  db.insert('Produk', [
    pr('USH-SAYUR', 'Bayam Segar', 'Sayuran', 'ikat', 5000, 'takaran', [1, 2, 3], null, '', 30, 41),
    pr('USH-SAYUR', 'Kangkung', 'Sayuran', 'ikat', 4000, 'takaran', [1, 2, 3], null, '', 25, 33),
    pr('USH-SAYUR', 'Tomat Merah', 'Sayuran', 'kg', 20000, 'keduanya', [0.25, 0.5, 1], null, '', 12, 52),
    pr('USH-SAYUR', 'Cabai Merah Keriting', 'Bumbu Dapur', 'kg', 48000, 'keduanya', [0.25, 0.5], null, 'cabe lombok', 3, 47),
    pr('USH-SAYUR', 'Wortel', 'Sayuran', 'kg', 16000, 'keduanya', [0.25, 0.5, 1], null, '', 8, 18),
    pr('USH-SAYUR', 'Jeruk Nipis', 'Buah', 'kg', 24000, 'nominal', [1], null, 'limau', 5, 12),
    pr('USH-IKAN', 'Ikan Kembung', 'Ikan & Laut', 'kg', 44000, 'takaran', [0.5, 1], null, 'banjar', 10, 29),
    pr('USH-IKAN', 'Udang Segar', 'Ikan & Laut', 'kg', 90000, 'takaran', [0.25, 0.5, 1], null, '', 6, 14),
    pr('USH-IKAN', 'Cumi-cumi', 'Ikan & Laut', 'kg', 70000, 'takaran', [0.25, 0.5, 1], null, 'sotong', 4, 9),
    pr('USH-IKAN', 'Ikan Bandeng', 'Ikan & Laut', 'kg', 38000, 'takaran', [0.5, 1], null, 'bolu', 9, 16),
    pr('USH-BUMBU', 'Bawang Merah', 'Bumbu Dapur', 'kg', 40000, 'keduanya', [0.25, 0.5, 1], null, 'brambang', 10, 35),
    pr('USH-BUMBU', 'Bawang Putih', 'Bumbu Dapur', 'kg', 36000, 'keduanya', [0.25, 0.5], null, '', 8, 22),
    pr('USH-BUMBU', 'Serai', 'Bumbu Dapur', 'ikat', 2000, 'takaran', [1, 2, 5], null, 'sereh', '', 15),
    pr('USH-BUMBU', 'Telur Ayam', 'Sembako', 'kg', 30000, 'takaran', [0.5, 1], null, 'telor', 15, 40),
    pr('USH-BUMBU', 'Beras Pulen', 'Sembako', 'kg', 14000, 'takaran', [1, 2, 5], null, '', 50, 28),
    pr('USH-BUMBU', 'Minyak Goreng', 'Sembako', 'liter', 18000, 'takaran', [1, 2], null, '', 20, 19),
    pr('USH-WARKOP', 'Kopi Susu', 'Minuman', 'gelas', 12000, 'menu', [1], [gula, suhu], 'coffee', '', 60),
    pr('USH-WARKOP', 'Teh Tarik', 'Minuman', 'gelas', 10000, 'menu', [1], [gula, suhu], '', '', 31),
    pr('USH-WARKOP', 'Pisang Goreng', 'Camilan', 'porsi', 8000, 'menu', [1], [{ grup: 'Sambal', wajib: false, multi: false, pilihan: [{ nama: 'Sambal tomat', harga: 0 }, { nama: 'Tanpa sambal', harga: 0 }] }], 'gorengan', '', 44),
    pr('USH-WARKOP', 'Roti Bakar', 'Camilan', 'porsi', 15000, 'menu', [1], [{ grup: 'Topping', wajib: true, multi: true, pilihan: [{ nama: 'Cokelat', harga: 0 }, { nama: 'Keju', harga: 3000 }, { nama: 'Srikaya', harga: 2000 }] }], '', '', 20),
    pr('USH-COTO', 'Coto Makassar', 'Makanan', 'porsi', 25000, 'menu', [1], [{ grup: 'Pendamping', wajib: true, multi: false, pilihan: [{ nama: 'Ketupat', harga: 3000 }, { nama: 'Burasa', harga: 4000 }, { nama: 'Nasi', harga: 4000 }] }, { grup: 'Level pedas', wajib: false, multi: false, pilihan: [{ nama: 'Tidak pedas', harga: 0 }, { nama: 'Sedang', harga: 0 }, { nama: 'Pedas', harga: 0 }] }], '', '', 58),
    pr('USH-COTO', 'Konro Bakar', 'Makanan', 'porsi', 45000, 'menu', [1], null, '', '', 26),
    pr('USH-COTO', 'Nasi Kuning', 'Makanan', 'porsi', 15000, 'menu', [1], null, '', '', 18),
    pr('USH-COTO', 'Es Pisang Ijo', 'Minuman', 'porsi', 15000, 'menu', [1], null, '', '', 37),
    pr('USH-CAFE', 'Es Kopi Susu Gula Aren', 'Minuman', 'gelas', 22000, 'menu', [1], [{ grup: 'Level manis', wajib: true, multi: false, pilihan: [{ nama: 'Normal', harga: 0 }, { nama: 'Kurang manis', harga: 0 }] }, { grup: 'Tambahan', wajib: false, multi: true, pilihan: [{ nama: 'Extra shot', harga: 5000 }, { nama: 'Oat milk', harga: 6000 }] }], 'coffee aren', '', 49),
    pr('USH-CAFE', 'Matcha Latte', 'Minuman', 'gelas', 25000, 'menu', [1], [suhu], '', '', 21),
    pr('USH-CAFE', 'Croissant Mentega', 'Camilan', 'porsi', 18000, 'menu', [1], null, '', 12, 15)
  ]);
  /* Status peluncuran demo: Belanja & Makan aktif, Bantu uji terbatas, Jalan masih Segera Hadir. */
  var pl = function (l, w, st, mn, mt) { return { id: l + '_' + w, layanan: l, wilayah_id: w, status: st, ambang_minat: mn, ambang_mitra: mt, pesan: '', jadwal: 0, usul_otomatis: true, usulan: false, uji_akun: [], diubah: now, oleh: 'seed' }; };
  db.insert('Peluncuran', [pl('belanja', 'WIL-MKS', 'aktif', 100, 10), pl('makan', 'WIL-MKS', 'aktif', 100, 10), pl('bantu', 'WIL-MKS', 'uji', 100, 5), pl('jalan', 'WIL-MKS', 'segera', 100, 10),
    pl('belanja', 'WIL-GWA', 'segera', 100, 10), pl('makan', 'WIL-GWA', 'segera', 100, 10), pl('jalan', 'WIL-GWA', 'segera', 100, 10), pl('bantu', 'WIL-GWA', 'segera', 100, 10)]);
  var minat = [], mi = 0, tambahMinat = function (layanan, w, jumlah) { for (var i = 0; i < jumlah; i++) minat.push({ id: 'MNT-' + (++mi), pengguna_id: 'DEMO-' + layanan + w + i, layanan: layanan, wilayah_id: w, kabari: i % 3 !== 0, dibuat: now - Math.floor(Math.random() * 14) * 864e5 }); };
  tambahMinat('jalan', 'WIL-MKS', 37); tambahMinat('belanja', 'WIL-GWA', 22); tambahMinat('makan', 'WIL-GWA', 15); tambahMinat('bantu', 'WIL-GWA', 6); tambahMinat('jalan', 'WIL-GWA', 11);
  db.insert('Peminat', minat);
  db.insert('Program', [
    { id: 'PRG-RIDER', nama: 'Rider Rajin Desember', peran: 'kurir', syarat: { metrik: 'selesai', target: 20, min_rating: 4.5 }, mulai: now - 12 * 864e5, selesai: now + 18 * 864e5, hadiah_jenis: 'bonus', hadiah_nilai: 50000, hadiah_ket: 'Bonus Buku Pendapatan', kuota: 50, klaim_n: 3, aktif: true, dibuat: now - 12 * 864e5 },
    { id: 'PRG-SOBAT', nama: 'Sobat Setia', peran: 'pelanggan', syarat: { metrik: 'selesai', target: 5 }, mulai: now - 12 * 864e5, selesai: now + 18 * 864e5, hadiah_jenis: 'voucher', hadiah_nilai: 10000, hadiah_ket: 'Voucher diskon', kuota: 0, klaim_n: 12, aktif: true, dibuat: now - 12 * 864e5 },
    { id: 'PRG-WARUNG', nama: 'Warung Jujur Bulan Ini', peran: 'mitra', syarat: { metrik: 'selesai', target: 30, min_rating: 4.7 }, mulai: now - 12 * 864e5, selesai: now + 18 * 864e5, hadiah_jenis: 'fisik', hadiah_nilai: 0, hadiah_ket: 'Timbangan digital', kuota: 5, klaim_n: 0, aktif: true, dibuat: now - 12 * 864e5 }]);
  db.insert('Voucher', [{ id: 'VCR-SAMBUT', pengguna_id: 'USR-ALIA', kode: 'GPSAMBUT', nilai: 5000, sumber: 'Hadiah pendaftaran', terpakai: false, kedaluwarsa: now + 20 * 864e5, dibuat: now - 3 * 864e5 }]);
  GP.seedRiwayat(now);
  return 1;
};

/* Riwayat 14 hari (untuk grafik dashboard, laporan, ulasan, Buku Pendapatan). */
GP.seedRiwayat = function (now) {
  var db = GP.env.db, pes = [], items = [], mut = [], ul = [], seq = 0, acak = function (a) { return a[Math.floor(Math.random() * a.length)]; };
  var pola = [['belanja', 'USH-SAYUR', 'USR-SARI', [['Tomat Merah', 0.5, 20000], ['Bayam Segar', 2, 5000]]], ['belanja', 'USH-IKAN', 'USR-JAYA', [['Ikan Kembung', 1, 44000]]],
    ['makan', 'USH-COTO', 'USR-WATI', [['Coto Makassar', 2, 28000]]], ['makan', 'USH-WARKOP', 'USR-RUDI', [['Kopi Susu', 2, 12000], ['Pisang Goreng', 1, 8000]]], ['belanja', 'USH-BUMBU', 'USR-NUR', [['Telur Ayam', 1, 30000], ['Bawang Merah', 0.25, 40000]]]];
  var pelanggan = ['USR-ALIA', 'USR-DEWI'], kurir = ['USR-BUDI', 'USR-RAHMAT', 'USR-ANDI'];
  for (var d = 13; d >= 1; d--) {
    var n = 2 + (d % 3);
    for (var i = 0; i < n; i++) {
      var p = acak(pola), t = now - d * 864e5 + (8 + i * 2) * 3600e3, id = 'GP-' + (7000 + (++seq)), k = acak(kurir), pl = acak(pelanggan), modal = 0, tarif = GP.set('tarif_' + p[0]);
      p[3].forEach(function (x, j) { var m = Math.round(x[1] * x[2]); modal += m; items.push({ id: id + '-' + (j + 1), pesanan_id: id, usaha_id: p[1], produk_id: '', nama: x[0], satuan: '', mode: p[0] === 'makan' ? 'menu' : 'takaran', takaran: x[1], nominal: 0, qty: p[0] === 'makan' ? x[1] : 1, harga: x[2], modal: m, opsi: [], catatan: '', aktual: '', modal_aktual: m, status: 'ok' }); });
      var markup = GP.bulat500(modal * GP.n(tarif.markup_persen) / 100), ongkir = 10000 + (i % 2) * 3000, kom = Math.round(modal * (p[0] === 'makan' ? 0.15 : 0.1)), lay = GP.n(tarif.biaya_layanan), total = modal + markup + ongkir + lay, cod = i % 3 === 0;
      var ust = {}; ust[p[1]] = { s: 'siap', modal: modal, komisi: kom };
      pes.push({ id: id, layanan: p[0], pelanggan_id: pl, wilayah_id: 'WIL-MKS', status: 'selesai', usaha_ids: [p[1]], usaha_status: ust, kurir_id: k, kurir_ids: [k], butuh_kurir: 1, ukuran: 'kecil', armada: 'motor', jemput: {}, tujuan: { alamat: 'Makassar' },
        jarak: 2 + (i % 3), modal: modal, markup: markup, biaya_layanan: lay, ongkir: ongkir, tambahan: 0, diskon: 0, total: total, metode: cod ? 'cod' : 'qris', status_bayar: cod ? 'Tunai' : 'Lunas', dibayar: cod ? 0 : total,
        komisi: kom, untung: markup + lay + kom, catatan: '', cari: { tahap: 'selesai' }, timeline: [{ k: 'dibuat', t: t }, { k: 'selesai', t: t + 40 * 60e3 }], batas_konfirmasi: 0, sop: null, bantu: null, batal: null, voucher_id: '', dinilai: { x: 5 }, struk_n: 0, dibuat: t, diubah: t + 40 * 60e3, selesai_t: t + 40 * 60e3 });
      if (cod) { mut.push({ id: 'MUT-H' + seq + 'a', pengguna_id: k, jenis: 'komisi_tunai', jumlah: -(markup + lay), pesanan_id: id, ket: 'Setoran biaya layanan pesanan tunai ' + id, dibuat: t + 40 * 60e3 }); mut.push({ id: 'MUT-H' + seq + 'b', pengguna_id: p[2], jenis: 'komisi_tunai', jumlah: -kom, pesanan_id: id, ket: 'Komisi pesanan tunai ' + id, dibuat: t + 40 * 60e3 }); }
      else { mut.push({ id: 'MUT-H' + seq + 'a', pengguna_id: k, jenis: 'pendapatan', jumlah: ongkir, pesanan_id: id, ket: 'Ongkir ' + id, dibuat: t + 40 * 60e3 }); mut.push({ id: 'MUT-H' + seq + 'b', pengguna_id: p[2], jenis: 'pendapatan', jumlah: modal - kom, pesanan_id: id, ket: 'Penjualan ' + id, dibuat: t + 40 * 60e3 }); }
      if (i % 2 === 0) {
        var b = acak([5, 5, 5, 4, 5]);
        ul.push({ id: 'ULS-H' + seq + 'a', pesanan_id: id, dari_id: pl, untuk_id: p[1], untuk_jenis: 'usaha', bintang: b, label: p[0] === 'belanja' ? ['Barang segar', 'Timbangan jujur'] : ['Sesuai pesanan'], komentar: acak(['Segar dan rapi, mantap!', 'Sesuai pesanan, terima kasih.', 'Cepat dan bersih.', '']), foto: '', balasan: d % 4 === 0 ? 'Terima kasih, Kak!' : '', balasan_t: 0, privat: false, sembunyi: false, laporan: 0, dibuat: t + 50 * 60e3, diubah: t + 50 * 60e3 });
        ul.push({ id: 'ULS-H' + seq + 'b', pesanan_id: id, dari_id: pl, untuk_id: k, untuk_jenis: 'kurir', bintang: 5, label: ['Ramah', 'Aman berkendara'], komentar: acak(['Ramah, barang utuh.', 'Tepat waktu!', '']), foto: '', balasan: '', balasan_t: 0, privat: false, sembunyi: false, laporan: 0, dibuat: t + 50 * 60e3, diubah: t + 50 * 60e3 });
      }
    }
  }
  ul.push({ id: 'ULS-LAPOR', pesanan_id: 'GP-7001', dari_id: 'USR-DEWI', untuk_id: 'USH-WARKOP', untuk_jenis: 'usaha', bintang: 1, label: [], komentar: 'Pelayanan buruk sekali!!! jangan beli di sini', foto: '', balasan: '', balasan_t: 0, privat: false, sembunyi: false, laporan: 2, dibuat: now - 2 * 864e5, diubah: now - 2 * 864e5 });
  mut.push({ id: 'MUT-BONUS', pengguna_id: 'USR-BUDI', jenis: 'bonus', jumlah: 25000, pesanan_id: '', ket: 'Bonus program minggu lalu', dibuat: now - 5 * 864e5 });
  db.insert('Pesanan', pes); db.insert('ItemPesanan', items); db.insert('Mutasi', mut); db.insert('Ulasan', ul);
  db.insert('Tiket', [{ id: 'TKT-CONTOH', pengguna_id: 'USR-ALIA', pesanan_id: 'GP-7003', kategori: 'Pesanan', judul: 'Tomat kurang segar', isi: 'Sebagian tomat agak lembek.', status: 'Diproses', pesan: [{ dari: 'USR-ALIA', nama: 'Alia Rahman', isi: 'Sebagian tomat agak lembek.', t: now - 864e5 }, { dari: 'USR-ADMIN', nama: 'Tim Gaspol', isi: 'Maaf, Kak. Kami cek ke mitra.', t: now - 20 * 3600e3, admin: true }], keputusan: '', otomatis: false, dibuat: now - 864e5, diubah: now - 20 * 3600e3 }]);
  ['USH-SAYUR', 'USH-IKAN', 'USH-BUMBU', 'USH-WARKOP', 'USH-COTO', 'USR-BUDI', 'USR-RAHMAT', 'USR-ANDI'].forEach(function (id) { GP.perbaruiRating(/^USH/.test(id) ? 'usaha' : 'kurir', id); });
  GP.env.db.update('Pengguna', 'USR-BUDI', { rekening: { jenis: 'bank', bank: 'BRI', no: '012301234567890', nama: 'Budi Santoso', verif: true } });
  GP.env.db.update('Pengguna', 'USR-SARI', { rekening: { jenis: 'ewallet', bank: 'DANA', no: '081200000011', nama: 'Sari', verif: true } });
};
