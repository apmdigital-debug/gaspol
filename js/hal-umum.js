/* =====================================================================
 * hal-umum.js — halaman untuk semua peran: sambutan, masuk, daftar,
 * kelengkapan verifikasi, wajah, akun & keamanan, notifikasi, bantuan
 * (chat bot + tiket), laporan, pencapaian, ulasan saya, Segera Hadir.
 * ===================================================================== */
var LAY = { belanja: ['Gaspol Belanja', 'keranjang'], makan: ['Gaspol Makan', 'makan'], jalan: ['Gaspol Jalan', 'motor'], bantu: ['Gaspol Bantu', 'tangan'] };
var PERAN_DAFTAR = [['pelanggan', 'Sobat Gaspol', 'Pesan belanja, makan, jalan, dan bantuan', 'akun'], ['mitra', 'Mitra Gaspol', 'Pemilik Toko, Warung, Cafe, Warkop, Rumah Makan', 'toko'],
  ['kurir', 'Rider / Driver Gaspol', 'Antar pesanan & penumpang (motor/mobil)', 'motor'], ['helper', 'Helper Gaspol', 'Jasa bantu per jam: antre, titip, angkat, bersih', 'tangan']];
function logoBlok() { return '<div class="logo-blok"><span class="kotak">' + ic('petir', 'l') + '</span>Gaspol</div>'; }
function pilihWilayahOpsi(sel) { return ((Sesi.info || {}).wilayah || []).map(function (w) { return [w.id, w.nama]; }); }

/* ---------- Sambutan ---------- */
Router.daftar('/selamat', { publik: true, tamu: true, polos: true, judul: 'Selamat datang', render: function (ctx) {
  var i = Sesi.info || {};
  ctx.el.innerHTML = '<div class="splash"><div class="logo">' + logoBlok() + '<p style="font-size:17px;max-width:280px">' + esc(i.tagline || 'Belanja, makan, jalan, dan dibantu, semua sampai dengan aman.') + '</p>' +
    '<div class="layanan" style="max-width:340px;margin-top:18px">' + Object.keys(LAY).map(function (l) { return '<div class="lay ' + l + '"><span class="bulat">' + ic(LAY[l][1]) + '</span><span class="nama" style="color:var(--on-mint)">' + LAY[l][0].replace('Gaspol ', '') + '</span></div>'; }).join('') + '</div></div>' +
    '<div class="bawah"><h2>Selamat datang di Gaspol!</h2><p class="abu-2">Satu aplikasi untuk semua kebutuhan harianmu.</p>' +
    '<a class="btn btn-utama btn-penuh" href="#/daftar">Daftar</a><a class="btn btn-garis ungu btn-penuh" href="#/masuk">Masuk</a>' +
    (DEMO ? '<button class="btn btn-hantu" data-aksi="demo">' + ic('kilau', 's') + ' Coba cepat dengan akun demo</button>' : '') +
    '<p class="mini abu tengah">Dengan melanjutkan, kamu menyetujui <a href="#/syarat">Syarat & Ketentuan</a> serta <a href="#/syarat">Kebijakan Privasi</a>.</p></div></div>';
  ctx.aksi('demo', function () { Demo.panel(); });
} });

/* ---------- Masuk: sandi / OTP / sidik jari ---------- */
function dataJari() { try { return JSON.parse(localStorage.getItem('gp_jari') || 'null'); } catch (e) { return null; } }
function b64u(buf) { return btoa(String.fromCharCode.apply(null, new Uint8Array(buf))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); }
function dariB64u(s) { s = s.replace(/-/g, '+').replace(/_/g, '/'); while (s.length % 4) s += '='; var b = atob(s), a = new Uint8Array(b.length); for (var i = 0; i < b.length; i++) a[i] = b.charCodeAt(i); return a.buffer; }
function masukSidikJari() {
  var j = dataJari(); if (!j) return Promise.reject(new Error('Sidik jari belum diaktifkan di perangkat ini.'));
  var ch = crypto.getRandomValues(new Uint8Array(32));
  return navigator.credentials.get({ publicKey: { challenge: ch, allowCredentials: [{ id: dariB64u(j.cred), type: 'public-key' }], userVerification: 'required', timeout: 60000 } })
    .then(function () { return Sesi.masuk({ perangkat_id: j.perangkat_id, kunci: j.kunci }, 'auth.masukPerangkat'); });
}
Router.daftar('/masuk', { publik: true, tamu: true, polos: true, judul: 'Masuk', render: function (ctx) {
  var mode = HST.masukMode || 'sandi', jari = dataJari();
  ctx.el.innerHTML = kepala('Masuk', { balik: '/selamat' }) + '<div class="isi">' +
    '<div class="seg" role="tablist"><button class="' + (mode === 'sandi' ? 'aktif' : '') + '" data-aksi="mode" data-m="sandi">Kata sandi</button><button class="' + (mode === 'otp' ? 'aktif' : '') + '" data-aksi="mode" data-m="otp">Kode OTP</button></div>' +
    '<form class="kartu kolom lebar" id="fMasuk" novalidate>' + UI.medan({ n: 'id', l: 'Nomor HP atau email', t: 'text', wajib: true, ph: '08xxxxxxxxxx', v: HST.masukId || '' }) +
    (mode === 'sandi' ? UI.medan({ n: 'sandi', l: 'Kata sandi', t: 'password', wajib: true }) : '<div class="baris atas"><div class="tumbuh">' + UI.medan({ n: 'otp', l: 'Kode OTP (6 angka)', t: 'number', ph: '••••••' }) + '</div><button type="button" class="btn btn-garis btn-kecil" style="margin-top:26px" data-aksi="kirimOtp">Kirim kode</button></div>') +
    '<button class="btn btn-utama btn-penuh" type="submit">Masuk</button></form>' +
    (jari ? '<button class="btn btn-garis btn-penuh" data-aksi="jari">' + ic('jari') + ' Masuk dengan sidik jari (' + esc(jari.nama) + ')</button>' : '') +
    '<p class="tengah abu-2">Belum punya akun? <a href="#/daftar" class="tebal">Daftar</a></p>' +
    (DEMO ? '<div class="kartu mint"><div class="baris">' + ic('kilau') + '<div class="tumbuh"><b>Mode demo</b><p class="kecil abu-2">Masuk sekali klik sebagai pelanggan, mitra, rider, helper, atau admin.</p></div><button class="btn btn-ungu btn-kecil" data-aksi="demo">Pilih akun</button></div></div>' : '') + '</div>';
  var f = ctx.el.querySelector('#fMasuk');
  f.onsubmit = function (e) { e.preventDefault(); var v = UI.bacaForm(f); HST.masukId = v.id; var b = f.querySelector('[type=submit]');
    UI.sibuk(b, function () { return Sesi.masuk(mode === 'sandi' ? { id: v.id, sandi: v.sandi } : { id: v.id, otp: String(v.otp || '') }).then(function () { Polling.mulai(); Router.ke(/admin/.test(Sesi.me.peran) ? '/admin' : '/', true); }, function (er) { UI.tandaiGalat(f, er.fields); UI.galat(er); }); }); };
  ctx.aksi('mode', function (b) { HST.masukMode = b.dataset.m; ctx.muatUlang(); });
  ctx.aksi('kirimOtp', function (b) { var id = f.id.value; UI.sibuk(b, function () { return T('auth.otp', { hp: id }).then(function (r) { UI.toast(r.kode_demo ? 'Kode demo: ' + r.kode_demo : 'Kode dikirim ke WhatsApp.', 'ok'); if (r.kode_demo) f.otp.value = r.kode_demo; }, UI.galat); }); });
  ctx.aksi('jari', function (b) { UI.sibuk(b, function () { return masukSidikJari().then(function () { Router.ke('/', true); }, function (e) { UI.toast(e.name === 'NotAllowedError' ? 'Dibatalkan.' : e.message, 'galat'); }); }); });
  ctx.aksi('demo', function () { Demo.panel(); });
} });

/* ---------- Daftar: pilih peran → data → (mitra) verifikasi ---------- */
Router.daftar('/daftar', { publik: true, tamu: true, polos: true, judul: 'Daftar', render: function (ctx) {
  var peran = ctx.q.peran;
  if (!peran) {
    ctx.el.innerHTML = kepala('Pilih peran', { balik: '/selamat' }) + '<div class="isi"><p class="abu-2">Kamu mendaftar sebagai apa? Peran mitra perlu verifikasi admin sebelum aktif.</p>' +
      PERAN_DAFTAR.map(function (p) { return '<a class="kartu klik baris" href="#/daftar?peran=' + p[0] + '"><span class="avatar l" style="background:var(--mint-soft);color:var(--mint-tua)">' + ic(p[3]) + '</span><div class="tumbuh"><h3>' + p[1] + '</h3><p class="kecil abu-2">' + p[2] + '</p></div>' + ic('kanan', 's') + '</a>'; }).join('') +
      '<p class="mini abu">Istilah "Mitra" menunjukkan hubungan kemitraan, bukan karyawan.</p></div>';
    return;
  }
  var i = Sesi.info || {}, p = PERAN_DAFTAR.filter(function (x) { return x[0] === peran; })[0] || PERAN_DAFTAR[0];
  var medan = [{ n: 'nama', l: peran === 'mitra' ? 'Nama pemilik' : 'Nama lengkap', wajib: true }, { n: 'hp', l: 'Nomor HP (WhatsApp)', t: 'tel', wajib: true, ph: '08xxxxxxxxxx' }, { n: 'email', l: 'Email (opsional)', t: 'email' },
    { n: 'sandi', l: 'Kata sandi', t: 'password', wajib: true, ket: 'Minimal 6 karakter.' }, { n: 'wilayah_id', l: 'Wilayah', t: 'select', o: pilihWilayahOpsi(), wajib: true }];
  if (peran === 'mitra') medan.push({ n: 'u_nama', l: 'Nama usaha', wajib: true }, { n: 'u_tipe', l: 'Tipe usaha', t: 'select', o: (i.tipe_usaha || ['Toko', 'Warung', 'Cafe', 'Warkop', 'Rumah Makan']), wajib: true },
    { n: 'u_pasar', l: 'Pasar (untuk Toko/Warung)', t: 'select', o: [['', '— Tidak di pasar —']].concat((i.pasar || []).map(function (x) { return [x.id, x.nama]; })) }, { n: 'u_alamat', l: 'Alamat usaha' });
  if (peran === 'kurir') medan.push({ n: 'armada', l: 'Armada', t: 'select', o: [['motor', 'Motor (Rider Gaspol)'], ['mobil', 'Mobil (Driver Gaspol)'], ['pickup', 'Pick-up (Driver Gaspol)']], wajib: true }, { n: 'plat', l: 'Nomor plat', wajib: true, ph: 'DD 1234 XY' }, { n: 'motor_besar', l: 'Motor saya mampu membawa paket besar (20–50 kg)', t: 'cek' });
  if (peran === 'helper') medan.push({ n: 'info_helper', l: 'Kategori bantuan diajukan setelah daftar dan disetujui admin per kategori.', t: 'cek', v: true });
  ctx.el.innerHTML = kepala('Daftar ' + p[1], { balik: '/daftar' }) + '<div class="isi"><form class="kartu kolom lebar" id="fDaftar" novalidate>' + medan.filter(function (m) { return m.n !== 'info_helper'; }).map(UI.medan).join('') +
    (peran !== 'pelanggan' ? '<div class="peringatan info">' + ic('info', 's') + '<span>Setelah daftar, lengkapi KTP' + (peran === 'kurir' ? ', SIM, STNK' : peran === 'helper' ? ' (SKCK opsional)' : ', foto usaha & lapak') + ' dan <b>verifikasi wajah</b>. Admin juga melakukan ' + (peran === 'mitra' ? 'survei lokasi' : 'tatap muka') + '.</span></div>' : '') +
    '<label class="cek"><input type="checkbox" name="setuju"> <span>Saya menyetujui <a href="#/syarat" target="_blank">Syarat & Ketentuan</a> dan <a href="#/syarat" target="_blank">Kebijakan Privasi</a> Gaspol.</span></label>' +
    '<button class="btn btn-utama btn-penuh" type="submit">Buat akun</button></form></div>';
  var f = ctx.el.querySelector('#fDaftar'); if (Sesi.wilayah().id) f.wilayah_id.value = Sesi.wilayah().id;
  f.onsubmit = function (e) { e.preventDefault(); var v = UI.bacaForm(f);
    var data = { peran: peran, nama: v.nama, hp: v.hp, email: v.email, sandi: v.sandi, wilayah_id: v.wilayah_id, setuju: v.setuju, armada: v.armada, plat: v.plat, motor_besar: v.motor_besar };
    if (peran === 'mitra') data.usaha = { nama: v.u_nama, tipe: v.u_tipe, pasar_id: v.u_pasar, alamat: v.u_alamat };
    var ps = (i.pasar || []).filter(function (x) { return x.id === v.u_pasar; })[0]; if (ps && data.usaha) { data.usaha.lat = ps.lat; data.usaha.lng = ps.lng; }
    UI.sibuk(f.querySelector('[type=submit]'), function () { return Sesi.masuk(data, 'auth.daftar').then(function () { Polling.mulai(); UI.toast('Akun dibuat. Selamat datang!', 'ok'); Router.ke(peran === 'pelanggan' ? '/' : '/lengkapi', true); }, function (er) { UI.tandaiGalat(f, er.fields); UI.galat(er); }); }); };
} });

/* ---------- Kelengkapan verifikasi mitra/rider/helper ---------- */
var DOK = { mitra: [['ktp', 'Foto KTP'], ['usaha', 'Foto usaha (tampak depan)'], ['lapak', 'Foto lapak / dapur']], kurir: [['ktp', 'Foto KTP'], ['sim', 'Foto SIM'], ['stnk', 'Foto STNK'], ['kendaraan', 'Foto kendaraan & plat']], helper: [['ktp', 'Foto KTP'], ['skck', 'SKCK (opsional)']] };
Router.daftar('/lengkapi', { judul: 'Lengkapi verifikasi', polos: true, peran: ['mitra', 'kurir', 'helper'], render: function (ctx) {
  return Sesi.muatBoot(true).then(function (b) {
    var me = b.me, dok = me.dokumen || {}, info = Sesi.info || {}, kat = info.kategori_bantu || [];
    var butir = (DOK[me.peran] || []).map(function (d) { var ada = dok[d[0]]; return '<button class="opsi' + (ada ? ' aktif' : '') + '" data-aksi="unggah" data-j="' + d[0] + '">' + ic(ada ? 'cek' : 'kamera') + '<span class="tumbuh">' + d[1] + '</span><span class="lencana ' + (ada ? 'mint' : '') + '">' + (ada ? 'Terunggah' : 'Unggah') + '</span></button>'; }).join('');
    ctx.el.innerHTML = kepala('Kelengkapan verifikasi', { balik: '/' }) + '<div class="isi">' +
      '<div class="kartu ' + (me.status === 'Aktif' ? 'mint' : 'kuning') + '"><div class="baris">' + ic(me.status === 'Aktif' ? 'perisai' : 'jam') + '<div class="tumbuh"><b>Status: ' + (me.status === 'Aktif' ? 'Terverifikasi' : me.status === 'Pending' ? 'Menunggu verifikasi admin' : me.status) + '</b><p class="kecil">' + (me.status === 'Aktif' ? 'Bila layanan di wilayahmu masih "Segera hadir", status: Terverifikasi, menunggu peluncuran.' : 'Lengkapi dokumen berikut agar admin bisa memverifikasi.') + '</p></div></div></div>' +
      '<div class="kartu"><h3>Dokumen</h3><div class="pilih-kartu">' + butir + '</div><p class="mini abu">KTP, SIM, STNK, dan SKCK disimpan tertutup (hanya admin yang bisa melihat).</p></div>' +
      '<div class="kartu"><div class="baris"><span class="avatar">' + ic('wajah') + '</span><div class="tumbuh"><h3>Verifikasi wajah</h3><p class="kecil abu-2">' + (me.punya_wajah ? 'Templat wajah tersimpan ✓' : 'Wajib untuk mitra. Selfie + cek kedip.') + '</p></div><a class="btn btn-utama btn-kecil" href="#/wajah?mode=daftar">' + (me.punya_wajah ? 'Ulangi' : 'Mulai') + '</a></div></div>' +
      (me.peran === 'helper' || me.peran === 'kurir' ? '<div class="kartu"><h3>' + (me.peran === 'kurir' ? 'Ikut Gaspol Bantu (opsional)' : 'Kategori bantuan') + '</h3><p class="kecil abu-2">Pilih kategori yang ingin kamu kerjakan. Admin menyetujui per kategori.</p>' +
        kat.map(function (k) { var setuju = me.kategori_bantu.indexOf(k.id) > -1, minta = me.kategori_minta.indexOf(k.id) > -1; return '<label class="cek"><input type="checkbox" name="kat" value="' + k.id + '"' + (setuju || minta ? ' checked' : '') + (setuju ? ' disabled' : '') + '> <span><b>' + esc(k.nama) + '</b> ' + (setuju ? '<span class="lencana mint">Disetujui</span>' : minta ? '<span class="lencana kuning">Diajukan</span>' : '') + '<br><span class="kecil abu">' + esc(k.contoh) + '</span></span></label>'; }).join('') +
        '<button class="btn btn-garis btn-kecil" data-aksi="ajukan">Ajukan kategori</button></div>' : '') +
      '<div class="kartu"><div class="baris"><span class="avatar">' + ic('dompet') + '</span><div class="tumbuh"><h3>Rekening / e-wallet pencairan</h3><p class="kecil abu-2">' + (me.rekening ? esc((me.rekening.bank || me.rekening.jenis) + ' ••' + String(me.rekening.no).slice(-4)) + (me.rekening.verif ? ' · terverifikasi' : ' · menunggu verifikasi') : 'Belum diisi') + '</p></div><a class="btn btn-garis btn-kecil" href="#/akun/sensitif">Isi</a></div></div>' +
      '<a class="btn btn-utama btn-penuh" href="#/">Ke beranda</a></div>';
    ctx.aksi('unggah', function (b) { pilihFoto({ maks: 1400 }).then(function (d) { if (!d) return; UI.sibuk(b, function () { return T('akun.dokumen', { jenis: b.dataset.j, data: d }).then(function () { UI.toast('Terunggah ✓', 'ok'); ctx.muatUlang(); }, UI.galat); }); }); });
    ctx.aksi('ajukan', function (b) { var pil = Array.prototype.map.call(ctx.el.querySelectorAll('input[name=kat]:checked:not(:disabled)'), function (x) { return x.value; }); UI.sibuk(b, function () { return T('akun.simpan', { kategori_minta: pil, bantu_aktif: me.peran === 'kurir' ? pil.length > 0 || me.kategori_bantu.length > 0 : undefined }).then(function () { UI.toast('Diajukan ke admin.', 'ok'); ctx.muatUlang(); }, UI.galat); }); });
  });
} });

/* ---------- Verifikasi wajah (daftar / harian) ---------- */
Router.daftar('/wajah', { judul: 'Verifikasi wajah', polos: true, tanpaSegar: true, render: function (ctx) {
  var daftar = ctx.q.mode === 'daftar', me = Sesi.me;
  ctx.el.innerHTML = kepala(daftar ? 'Daftarkan wajah' : 'Verifikasi wajah harian', { balik: '/' }) + '<div class="isi">' +
    '<div class="kartu"><p class="kecil abu-2">' + (daftar ? 'Kami menyimpan <b>templat wajah (deretan angka)</b> untuk pencocokan, bukan foto untuk ditampilkan. Foto selfie disimpan tertutup untuk tinjauan admin. Kamu bisa menghapus data wajah kapan saja di menu Akun.' : 'Wajib sebelum aktif menerima pesanan. Direset setiap pukul 05.00 WITA. 3 kali gagal = dikunci & diverifikasi manual admin.') + '</p>' +
    (daftar ? '<label class="cek"><input type="checkbox" id="setujuBio"> <span>Saya menyetujui pemrosesan data biometrik (wajah) sesuai Kebijakan Privasi.</span></label>' : '') + '</div>' +
    '<button class="btn btn-utama btn-penuh" data-aksi="mulai">' + ic('kamera') + ' Buka kamera</button><div id="hasilWajah"></div></div>';
  ctx.aksi('mulai', function (b) {
    if (daftar && !ctx.el.querySelector('#setujuBio').checked) { UI.toast('Centang persetujuan data biometrik dulu.', 'galat'); return; }
    Wajah.ambil({ judul: daftar ? 'Daftarkan wajah' : 'Verifikasi wajah' }).then(function (h) {
      if (!h) return;
      return T(daftar ? 'akun.wajahDaftar' : 'akun.wajahCek', { deskriptor: h.deskriptor, foto: h.foto, hidup: h.hidup, setuju: true }).then(function (r) {
        var cocok = daftar || r.cocok;
        ctx.el.querySelector('#hasilWajah').innerHTML = '<div class="peringatan ' + (cocok ? 'ok' : 'bahaya') + '">' + ic(cocok ? 'cek' : 'awas', 's') + '<span>' + (daftar ? 'Wajah terdaftar. Verifikasi hari ini juga tercatat.' : cocok ? 'Wajah cocok. Kamu bisa aktif sekarang.' : 'Wajah tidak cocok' + (r.terkunci ? '. Verifikasi dikunci, admin akan memverifikasi manual.' : '. Sisa percobaan: ' + r.sisa + '.')) + '</span></div>';
        Sesi.muatBoot(true); if (cocok) setTimeout(function () { Router.ke('/', true); }, 1200);
      });
    }).catch(UI.galat);
  });
} });

/* ---------- Akun ---------- */
Router.daftar('/akun', { judul: 'Akun', nav: '/akun', render: function (ctx) {
  var me = Sesi.me, b = Sesi.boot || {}, w = Sesi.wilayah(), sebutan = me.sebutan || '';
  var menu = [];
  if (me.peran === 'pelanggan') menu.push(['/akun/pembayaran', 'dompet', 'Metode bayar, refund & voucher']);
  if (/mitra|kurir|helper/.test(me.peran)) menu.push(['/lengkapi', 'perisai', 'Kelengkapan verifikasi'], ['/uang', 'dompet', 'Pendapatan & pencairan'], ['/ulasan-saya', 'bintang', 'Ulasan untuk saya']);
  if (me.peran === 'mitra') menu.push(['/mitra/usaha', 'toko', 'Profil usaha, jam & templat nota']);
  menu.push(['/laporan', 'grafik', 'Laporan saya'], ['/capai', 'piala', 'Pencapaian & program hadiah'], ['/akun/profil', 'akun', 'Profil & kontak darurat'], ['/akun/keamanan', 'kunci', 'Keamanan: sandi, sidik jari, wajah'],
    ['/akun/sensitif', 'awas', 'Data sensitif (HP, rekening' + (me.peran === 'kurir' ? ', plat' : '') + ')'], ['/sholat', 'bulan', 'Pengingat waktu sholat'], ['/bantuan', 'pelampung', 'Bantuan & tiket keluhan'], ['/syarat', 'dokumen', 'Syarat & Kebijakan Privasi']);
  if (/admin/.test(me.peran)) menu.unshift(['/admin', 'grid', 'Panel admin']);
  ctx.el.innerHTML = '<header class="hdr"><div class="baris"><span class="avatar l">' + (me.foto ? '<img src="' + esc(me.foto) + '" alt="">' : inisial(me.nama)) + '</span><div class="tumbuh"><h2>' + esc(me.nama) + '</h2><p class="kecil">' + esc(sebutan) + ' · ' + esc(me.hp) + '</p></div></div>' +
    '<div class="baris bungkus"><span class="lencana" style="background:rgba(255,255,255,.5)">' + ic('pin', 'xs') + esc(w.nama) + '</span><span class="lencana" style="background:rgba(255,255,255,.5)">' + esc(me.status) + '</span>' + (me.poin ? '<span class="lencana" style="background:rgba(255,255,255,.5)">' + ic('piala', 'xs') + me.poin + ' poin</span>' : '') + '</div></header>' +
    '<div class="isi"><div class="kartu"><h3>Tampilan</h3><div class="seg">' + [['terang', 'Terang'], ['gelap', 'Gelap'], ['sistem', 'Ikuti sistem']].map(function (t) { return '<button class="' + ((me.tema || 'terang') === t[0] ? 'aktif' : '') + '" data-aksi="tema" data-t="' + t[0] + '">' + t[1] + '</button>'; }).join('') + '</div>' +
    '<div class="baris"><span class="kecil abu-2 tumbuh">Warna aksen</span>' + [['mint', '#3DD6B5'], ['ungu', '#9F93FD'], ['koral', '#F9A394']].map(function (a) { return '<button aria-label="Aksen ' + a[0] + '" data-aksi="aksen" data-a="' + a[0] + '" style="width:34px;height:34px;border-radius:50%;border:3px solid ' + ((me.aksen || 'mint') === a[0] ? 'var(--teks)' : 'transparent') + ';background:' + a[1] + ';cursor:pointer"></button>'; }).join('') + '</div></div>' +
    '<div class="kartu" style="padding:6px 8px">' + menu.map(function (m) { return '<a class="opsi" href="#' + m[0] + '" style="border:0;min-height:52px">' + ic(m[1], 's') + '<span class="tumbuh">' + m[2] + '</span>' + ic('kanan', 's') + '</a>'; }).join('') + '</div>' +
    (DEMO ? '<button class="btn btn-ungu" data-aksi="demo">' + ic('kilau', 's') + ' Panel mode demo (ganti akun, majukan jam)</button>' : '') +
    '<button class="btn btn-garis" data-aksi="pasang">' + ic('unduh', 's') + ' Pasang aplikasi di HP</button>' +
    '<button class="btn btn-koral" data-aksi="keluar">' + ic('keluar', 's') + ' Keluar</button><p class="mini abu tengah">Gaspol v' + esc((Sesi.info || {}).versi || '1.0.0') + (DEMO ? ' · mode demo' : '') + '</p></div>';
  ctx.aksi('tema', function (b) { Tema.terapkan(b.dataset.t, me.aksen); T('akun.simpan', { tema: b.dataset.t }).then(function () { Sesi.muatBoot(true).then(function () { ctx.muatUlang(); }); }); });
  ctx.aksi('aksen', function (b) { Tema.terapkan(me.tema, b.dataset.a); T('akun.simpan', { aksen: b.dataset.a }).then(function () { Sesi.muatBoot(true).then(function () { ctx.muatUlang(); }); }); });
  ctx.aksi('keluar', function () { UI.konfirmasi('Keluar dari akun?', 'Kamu bisa masuk lagi kapan saja.', { ok: 'Keluar' }).then(function (y) { if (y) Sesi.keluar(); }); });
  ctx.aksi('pasang', pasangAplikasi); ctx.aksi('demo', function () { Demo.panel(); });
} });
Router.daftar('/akun/profil', { judul: 'Profil', polos: true, render: function (ctx) {
  var me = Sesi.me, kd = me.kontak_darurat || {};
  var medan = [{ n: 'nama', l: 'Nama', v: me.nama, wajib: true }, { n: 'email', l: 'Email', t: 'email', v: me.email }, { n: 'alamat', l: 'Alamat utama', t: 'textarea', v: me.alamat }, { n: 'wilayah_id', l: 'Wilayah', t: 'select', o: pilihWilayahOpsi(), v: me.wilayah_id },
    { n: 'kd_nama', l: 'Kontak darurat — nama', v: kd.nama }, { n: 'kd_hp', l: 'Kontak darurat — nomor HP', t: 'tel', v: kd.hp }, { n: 'agama', l: 'Agama (opsional, tidak ditampilkan ke pengguna lain)', t: 'select', o: [['', '— Tidak diisi —'], 'Islam', 'Kristen', 'Katolik', 'Hindu', 'Buddha', 'Konghucu', 'Lainnya'], v: me.agama }];
  if (me.peran === 'kurir') medan.push({ n: 'talangan', l: 'Batas talangan COD (Rp)', t: 'number', v: me.talangan, ket: 'Patokan Rp100.000. Batas naik bertahap sesuai level kepercayaan. Makin besar talangan, makin banyak pesanan COD Belanja yang bisa kamu terima.' });
  ctx.el.innerHTML = kepala('Profil', { balik: '/akun' }) + '<div class="isi"><div class="kartu baris"><span class="avatar l">' + (me.foto ? '<img src="' + esc(me.foto) + '" alt="">' : inisial(me.nama)) + '</span><button class="btn btn-garis btn-kecil" data-aksi="foto">' + ic('kamera', 's') + ' Ganti foto</button><button class="btn btn-garis btn-kecil" data-aksi="lokasi">' + ic('pin', 's') + ' Pin alamat</button></div>' +
    '<form class="kartu kolom lebar" id="fProfil" novalidate>' + medan.map(UI.medan).join('') + '<button class="btn btn-utama" type="submit">Simpan</button></form></div>';
  var f = ctx.el.querySelector('#fProfil');
  f.onsubmit = function (e) { e.preventDefault(); var v = UI.bacaForm(f); UI.sibuk(f.querySelector('[type=submit]'), function () { return T('akun.simpan', { nama: v.nama, email: v.email, alamat: v.alamat, wilayah_id: v.wilayah_id, agama: v.agama, talangan: v.talangan, kontak_darurat: { nama: v.kd_nama, hp: v.kd_hp } }).then(function () { return Sesi.muatBoot(true); }).then(function () { UI.toast('Profil disimpan.', 'ok'); }, function (er) { UI.tandaiGalat(f, er.fields); UI.galat(er); }); }); };
  ctx.aksi('foto', function (b) { pilihFoto({ maks: 500 }).then(function (d) { if (d) UI.sibuk(b, function () { return T('akun.simpan', { foto: d }).then(function () { return Sesi.muatBoot(true); }).then(function () { ctx.muatUlang(); }, UI.galat); }); }); });
  ctx.aksi('lokasi', function () { Peta.pilih({ judul: 'Pin alamat utama', awal: me.lat ? { lat: me.lat, lng: me.lng } : null }).then(function (t) { if (t) T('akun.simpan', { lat: t.lat, lng: t.lng, alamat: t.alamat || me.alamat }).then(function () { return Sesi.muatBoot(true); }).then(function () { UI.toast('Lokasi disimpan.', 'ok'); ctx.muatUlang(); }, UI.galat); }); });
} });
Router.daftar('/akun/sensitif', { judul: 'Data sensitif', polos: true, render: function (ctx) {
  var me = Sesi.me, r = me.rekening || {};
  var medan = [{ n: 'hp', l: 'Nomor HP baru (kosongkan bila tidak diubah)', t: 'tel' }];
  if (/mitra|kurir|helper/.test(me.peran)) medan.push({ n: 'r_jenis', l: 'Jenis pencairan', t: 'select', o: [['bank', 'Rekening bank'], ['ewallet', 'E-wallet']], v: r.jenis }, { n: 'r_bank', l: 'Bank / e-wallet', v: r.bank, ph: 'BRI / BCA / DANA / OVO' }, { n: 'r_no', l: 'Nomor rekening / HP e-wallet', v: '' , ph: r.no ? 'Tersimpan ••' + String(r.no).slice(-4) : '' }, { n: 'r_nama', l: 'Nama pemilik', v: r.nama });
  if (me.peran === 'kurir') medan.push({ n: 'plat', l: 'Nomor plat baru (perlu verifikasi ulang)', ph: me.plat });
  medan.push({ n: 'sandi', l: 'Kata sandi (wajib untuk mengubah data sensitif)', t: 'password', wajib: true });
  ctx.el.innerHTML = kepala('Data sensitif', { balik: '/akun' }) + '<div class="isi"><div class="peringatan">' + ic('kunci', 's') + '<span>Perubahan HP, rekening, atau plat memerlukan kata sandi dan tercatat di log. Rekening & plat baru diverifikasi admin.</span></div><form class="kartu kolom lebar" id="fSen" novalidate>' + medan.map(UI.medan).join('') + '<button class="btn btn-utama" type="submit">Simpan</button></form></div>';
  var f = ctx.el.querySelector('#fSen');
  f.onsubmit = function (e) { e.preventDefault(); var v = UI.bacaForm(f), d = { sandi: v.sandi }; if (v.hp) d.hp = v.hp; if (v.plat) d.plat = v.plat; if (v.r_no) d.rekening = { jenis: v.r_jenis, bank: v.r_bank, no: v.r_no, nama: v.r_nama };
    UI.sibuk(f.querySelector('[type=submit]'), function () { return T('akun.sensitif', d).then(function () { return Sesi.muatBoot(true); }).then(function () { UI.toast('Tersimpan. Perubahan rekening/plat menunggu verifikasi admin.', 'ok'); Router.ke('/akun'); }, function (er) { UI.tandaiGalat(f, er.fields); UI.galat(er); }); }); };
} });
Router.daftar('/akun/keamanan', { judul: 'Keamanan', polos: true, render: function (ctx) {
  var me = Sesi.me, jari = dataJari(), dukung = !!window.PublicKeyCredential;
  return Q('akun.perangkat', {}, { ttl: 0 }).then(function (dev) {
    ctx.el.innerHTML = kepala('Keamanan', { balik: '/akun' }) + '<div class="isi">' +
      '<div class="kartu"><div class="baris"><span class="avatar">' + ic('jari') + '</span><div class="tumbuh"><h3>Login sidik jari</h3><p class="kecil abu-2">' + (jari ? 'Aktif di perangkat ini.' : dukung ? 'Masuk cepat tanpa sandi di HP ini. Data sidik jari tetap di HP-mu dan tidak dikirim ke server.' : 'Browser ini belum mendukung WebAuthn.') + '</p></div>' +
      (jari ? '<button class="btn btn-koral btn-kecil" data-aksi="matikanJari">Matikan</button>' : '<button class="btn btn-utama btn-kecil" data-aksi="jari"' + (dukung ? '' : ' disabled') + '>Aktifkan</button>') + '</div>' +
      (dev.length ? '<div class="pemisah"></div><h4>Perangkat terdaftar</h4>' + dev.map(function (d) { return '<div class="baris"><span class="tumbuh kecil">' + esc(d.nama) + ' · ' + tgl(d.dibuat) + '</span><button class="btn btn-garis btn-mini" data-aksi="cabut" data-id="' + d.id + '">Cabut</button></div>'; }).join('') : '') + '</div>' +
      '<div class="kartu"><div class="baris"><span class="avatar">' + ic('wajah') + '</span><div class="tumbuh"><h3>Data wajah</h3><p class="kecil abu-2">' + (me.punya_wajah ? 'Templat tersimpan.' : 'Belum ada.') + '</p></div>' + (me.punya_wajah ? '<button class="btn btn-koral btn-kecil" data-aksi="hapusWajah">Hapus</button>' : '<a class="btn btn-utama btn-kecil" href="#/wajah?mode=daftar">Daftarkan</a>') + '</div></div>' +
      '<form class="kartu kolom lebar" id="fSandi" novalidate><h3>Ganti kata sandi</h3>' + UI.medan({ n: 'lama', l: 'Sandi lama', t: 'password', wajib: true }) + UI.medan({ n: 'baru', l: 'Sandi baru', t: 'password', wajib: true, ket: 'Semua perangkat lain akan keluar.' }) + '<button class="btn btn-utama" type="submit">Ganti sandi</button></form></div>';
    var f = ctx.el.querySelector('#fSandi');
    f.onsubmit = function (e) { e.preventDefault(); var v = UI.bacaForm(f); UI.sibuk(f.querySelector('[type=submit]'), function () { return T('akun.sandi', v).then(function (r) { Sesi.simpan(r.token, r.me); UI.toast('Sandi diganti.', 'ok'); f.reset(); }, function (er) { UI.tandaiGalat(f, er.fields); UI.galat(er); }); }); };
    ctx.aksi('jari', function (b) {
      UI.formulir('Aktifkan sidik jari', [{ n: 'sandi', l: 'Kata sandi', t: 'password', wajib: true }], { ok: 'Lanjut' }).then(function (v) { if (!v) return;
        UI.sibuk(b, function () { return T('auth.perangkatDaftar', { sandi: v.sandi, nama: (navigator.userAgent.match(/\(([^;)]+)/) || [0, 'Perangkat'])[1] }).then(function (r) {
          return navigator.credentials.create({ publicKey: { challenge: crypto.getRandomValues(new Uint8Array(32)), rp: { name: 'Gaspol' }, user: { id: new TextEncoder().encode(me.id), name: me.hp, displayName: me.nama },
            pubKeyCredParams: [{ type: 'public-key', alg: -7 }, { type: 'public-key', alg: -257 }], authenticatorSelection: { authenticatorAttachment: 'platform', userVerification: 'required' }, timeout: 60000 } })
            .then(function (cred) { localStorage.setItem('gp_jari', JSON.stringify({ uid: me.id, nama: me.nama, perangkat_id: r.perangkat_id, kunci: r.kunci, cred: b64u(cred.rawId) })); UI.toast('Sidik jari aktif ✓', 'ok'); ctx.muatUlang(); },
              function (e) { T('akun.perangkatCabut', { id: r.perangkat_id }); throw new Error(e.name === 'NotAllowedError' ? 'Dibatalkan.' : 'Sidik jari tidak tersedia di perangkat ini.'); });
        }).catch(UI.galat); }); });
    });
    ctx.aksi('matikanJari', function () { var j = dataJari(); localStorage.removeItem('gp_jari'); if (j) T('akun.perangkatCabut', { id: j.perangkat_id }).catch(function () { }); ctx.muatUlang(); });
    ctx.aksi('cabut', function (b) { T('akun.perangkatCabut', { id: b.dataset.id }).then(function () { var j = dataJari(); if (j && j.perangkat_id === b.dataset.id) localStorage.removeItem('gp_jari'); ctx.muatUlang(); }, UI.galat); });
    ctx.aksi('hapusWajah', function () { UI.formulir('Hapus data wajah', [{ n: 'sandi', l: 'Kata sandi', t: 'password', wajib: true }], { ok: 'Hapus', ket: me.peran !== 'pelanggan' ? 'Tanpa data wajah kamu tidak bisa aktif menerima pesanan.' : '' }).then(function (v) { if (v) T('akun.wajahHapus', v).then(function () { return Sesi.muatBoot(true); }).then(function () { UI.toast('Data wajah dihapus.', 'ok'); ctx.muatUlang(); }, UI.galat); }); });
  });
} });

/* ---------- Notifikasi ---------- */
Router.daftar('/notif', { judul: 'Aktivitas', nav: '/notif', muat: function () { return [['notif.list', {}]]; }, render: function (ctx) {
  return Q('notif.list', {}).then(function (d) {
    if (ctx.basi()) return;
    ctx.el.innerHTML = kepala('Aktivitas', { tanpaKembali: true, kanan: d.some(function (n) { return !n.dibaca; }) ? '<button class="hdr-tombol" data-aksi="bacaSemua" aria-label="Tandai semua dibaca">' + ic('cek') + '</button>' : '' }) +
      '<div class="isi rapat">' + (d.length ? d.map(function (n) { return '<a class="kartu rapat klik" href="#' + esc(n.tautan || '/') + '" data-aksi="baca" data-id="' + n.id + '" style="' + (n.dibaca ? '' : 'border-left:4px solid var(--mint)') + '"><div class="baris antara atas"><b class="kecil">' + esc(n.judul) + '</b><span class="mini abu">' + relatif(n.dibuat) + '</span></div><p class="kecil abu-2">' + esc(n.isi) + '</p></a>'; }).join('') : UI.kosong('lonceng', 'Belum ada aktivitas.')) + '</div>';
    ctx.aksi('baca', function (a) { T('notif.baca', { id: a.dataset.id }, { diam: true }).then(function () { Sesi.muatBoot(true).then(function () { Shell.segarkanNav(); }); }).catch(function () { }); });
    ctx.aksi('bacaSemua', function () { T('notif.baca', {}).then(function () { return Sesi.muatBoot(true); }).then(function () { ctx.muatUlang(); Shell.segarkanNav(); }); });
  });
} });

/* ---------- Bantuan: chat bot dua lapis + tiket ---------- */
var _obrolan = [];
Router.daftar('/bantuan', { judul: 'Bantuan', polos: true, tanpaSegar: true, muat: function () { return [['tiket.saya', {}]]; }, render: function (ctx) {
  var pan = ((Sesi.info || {}).panduan || {}), tab = HST.bantuanTab || 'bot';
  return Q('tiket.saya', {}).then(function (tk) {
    ctx.el.innerHTML = kepala('Bantuan', { balik: '/akun', kanan: (Sesi.info || {}).wa_admin ? '<a class="hdr-tombol" href="' + waLink(Sesi.info.wa_admin, 'Halo Tim Gaspol, saya butuh bantuan.') + '" target="_blank" rel="noopener" aria-label="WhatsApp admin">' + ic('wa') + '</a>' : '' }) + '<div class="isi">' +
      '<div class="seg"><button class="' + (tab === 'bot' ? 'aktif' : '') + '" data-aksi="tab" data-t="bot">Chat bot</button><button class="' + (tab === 'tiket' ? 'aktif' : '') + '" data-aksi="tab" data-t="tiket">Tiket keluhan (' + tk.length + ')</button></div>' +
      (tab === 'bot' ? '<div class="kartu"><div class="chat" id="chat"><div class="gel bot">' + esc(pan.sapaan || 'Halo! Ada yang bisa dibantu?') + '</div>' + _obrolan.map(function (m) { return '<div class="gel ' + m[0] + '">' + esc(m[1]) + '</div>'; }).join('') + '</div>' +
        '<div class="chips">' + (pan.panduan || []).map(function (p, i) { return '<button class="chip" data-aksi="faq" data-i="' + i + '">' + esc(p.tanya) + '</button>'; }).join('') + '</div>' +
        '<form class="baris" id="fBot"><input class="inp tumbuh" name="q" placeholder="Tulis pertanyaan…" autocomplete="off"><button class="btn btn-utama btn-ikon kotak" aria-label="Kirim">' + ic('panah') + '</button></form><p class="mini abu">Chat bot menjawab berdasarkan panduan resmi. Urusan uang diarahkan ke tiket.</p></div>'
        : '<button class="btn btn-utama" data-aksi="buatTiket">' + ic('plus', 's') + ' Buat tiket keluhan</button>' + (tk.length ? tk.map(function (t) { return '<a class="kartu rapat klik" href="#/tiket/' + t.id + '"><div class="baris antara"><b class="kecil">' + esc(t.judul) + '</b>' + UI.lencanaStatus(t.status === 'Selesai' ? 'selesai' : t.status === 'Baru' ? 'menunggu_bayar' : 'mencari', t.status) + '</div><p class="mini abu">' + esc(t.id) + (t.pesanan_id ? ' · ' + esc(t.pesanan_id) : '') + ' · ' + relatif(t.diubah) + '</p></a>'; }).join('') : UI.kosong('pelampung', 'Belum ada tiket.'))) + '</div>';
    var chat = ctx.el.querySelector('#chat'); if (chat) chat.lastElementChild.scrollIntoView({ block: 'nearest' });
    var tambah = function (siapa, teks) { _obrolan.push([siapa, teks]); if (_obrolan.length > 30) _obrolan.shift(); chat.insertAdjacentHTML('beforeend', '<div class="gel ' + siapa + '">' + esc(teks) + '</div>'); chat.lastElementChild.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); };
    var tanya = function (q) { tambah('saya', q); T('bot.tanya', { q: q }, { diam: true }).then(function (r) { tambah('bot', r.jawab + (r.catatan ? '\n\n' + r.catatan : '')); if (r.saran_tiket) chat.insertAdjacentHTML('beforeend', '<button class="btn btn-garis btn-mini" style="justify-self:start" data-aksi="buatTiket">Buat tiket</button>'); }, function (e) { tambah('bot', e.message); }); };
    var f = ctx.el.querySelector('#fBot'); if (f) f.onsubmit = function (e) { e.preventDefault(); var q = f.q.value.trim(); if (q) { f.q.value = ''; tanya(q); } };
    ctx.aksi('faq', function (b) { var p = pan.panduan[+b.dataset.i]; tambah('saya', p.tanya); tambah('bot', p.jawab); });
    ctx.aksi('tab', function (b) { HST.bantuanTab = b.dataset.t; ctx.muatUlang(); });
    ctx.aksi('buatTiket', function () { bukaFormTiket(ctx.q.pesanan || ''); });
  });
} });
function bukaFormTiket(pesananId) {
  UI.formulir('Buat tiket keluhan', [{ n: 'kategori', l: 'Kategori', t: 'select', o: ['Pesanan', 'Pembayaran & refund', 'Pendapatan & pencairan', 'Akun & verifikasi', 'Keselamatan', 'Banding suspend', 'Lainnya'] },
    { n: 'pesanan_id', l: 'Nomor pesanan (opsional)', v: pesananId, ph: 'GP-8001' }, { n: 'judul', l: 'Judul singkat', wajib: true }, { n: 'isi', l: 'Alasan / keluhan', t: 'textarea', wajib: true }], { ok: 'Kirim tiket' })
    .then(function (v) { if (v) T('tiket.buat', v).then(function (t) { UI.toast('Tiket ' + t.id + ' dibuat.', 'ok'); Router.ke('/tiket/' + t.id); }, UI.galat); });
}
Router.daftar('/tiket/:id', { judul: 'Tiket', polos: true, muat: function (q, p) { return [['tiket.detail', { id: p.id }]]; }, render: function (ctx) {
  return Q('tiket.detail', { id: ctx.p.id }, { ttl: 5000 }).then(function (t) {
    ctx.el.innerHTML = kepala('Tiket ' + t.id, { balik: '/bantuan' }) + '<div class="isi"><div class="kartu"><div class="baris antara"><h3>' + esc(t.judul) + '</h3>' + UI.lencanaStatus(t.status === 'Selesai' ? 'selesai' : 'mencari', t.status) + '</div><p class="kecil abu">' + esc(t.kategori) + (t.pesanan_id ? ' · <a href="#/pesanan/' + esc(t.pesanan_id) + '">' + esc(t.pesanan_id) + '</a>' : '') + '</p>' + (t.keputusan ? '<div class="peringatan ok">' + ic('cek', 's') + '<span><b>Keputusan:</b> ' + esc(t.keputusan) + '</span></div>' : '') + '</div>' +
      '<div class="chat">' + t.pesan.map(function (m) { return '<div class="gel ' + (m.admin ? 'bot' : 'saya') + '"><b class="mini">' + esc(m.nama) + ' · ' + tglJam(m.t) + '</b>\n' + esc(m.isi) + '</div>'; }).join('') + '</div>' +
      '<form class="baris" id="fBalas"><input class="inp tumbuh" name="isi" placeholder="Tulis balasan…"><button class="btn btn-utama btn-ikon kotak" aria-label="Kirim">' + ic('panah') + '</button></form></div>';
    var f = ctx.el.querySelector('#fBalas'); f.onsubmit = function (e) { e.preventDefault(); var isi = f.isi.value.trim(); if (!isi) return; T('tiket.balas', { id: t.id, isi: isi }).then(function () { ctx.muatUlang(); }, UI.galat); };
  });
} });

/* ---------- Laporan pribadi ---------- */
Router.daftar('/laporan', { judul: 'Laporan', polos: true, muat: function () { return [['laporan.saya', { periode: HST.lapPeriode || 'harian' }]]; }, render: function (ctx) {
  var per = HST.lapPeriode || 'harian', me = Sesi.me;
  return Q('laporan.saya', { periode: per }).then(function (d) {
    if (ctx.basi()) return;
    var r = d.ringkas, stat = [];
    if (me.peran === 'pelanggan') stat = [['Pengeluaran', rp(r.pengeluaran)], ['Pesanan selesai', r.pesanan], ['Dibatalkan', r.batal]];
    else if (me.peran === 'mitra') stat = [['Penjualan', rp(r.penjualan)], ['Komisi', rp(r.komisi)], ['Bersih', rp(r.bersih)], ['Pesanan', r.pesanan]];
    else stat = [['Pendapatan', rp(r.pendapatan)], ['Pekerjaan', r.pekerjaan], ['Jarak', angka(r.jarak_km, 1) + ' km'], ['Jam kerja', angka(r.jam_kerja, 1) + ' jam'], ['Rating', (r.rating || 0).toFixed(1)], ['Respons', r.respon + '%'], ['Pembatalan', r.pembatalan]];
    ctx.el.innerHTML = kepala('Laporan saya', { balik: '/akun' }) + '<div class="isi"><div class="seg">' + ['harian', 'mingguan', 'bulanan'].map(function (p) { return '<button class="' + (p === per ? 'aktif' : '') + '" data-aksi="per" data-p="' + p + '">' + p[0].toUpperCase() + p.slice(1) + '</button>'; }).join('') + '</div>' +
      '<div class="stat-grid">' + stat.map(function (s) { return '<div class="kartu stat"><span>' + s[0] + '</span><b>' + s[1] + '</b></div>'; }).join('') + '</div>' +
      '<div class="kartu"><h3>' + (me.peran === 'pelanggan' ? 'Pengeluaran' : me.peran === 'mitra' ? 'Penjualan' : 'Pendapatan') + ' per ' + (per === 'harian' ? 'hari' : per === 'mingguan' ? 'minggu' : 'bulan') + '</h3>' + UI.grafik(d.seri, { rp: true, warna: 'ungu', label: 'Grafik laporan' }) + '</div>' +
      (r.terlaris ? '<div class="kartu"><h3>Terlaris</h3>' + (r.terlaris.length ? r.terlaris.map(function (t, i) { return '<div class="baris antara"><span>' + (i + 1) + '. ' + esc(t.nama) + '</span><b class="angka">' + angka(t.qty) + '</b></div>'; }).join('') : '<p class="abu kecil">Belum ada.</p>') + (r.stok_menipis && r.stok_menipis.length ? '<div class="peringatan">' + ic('awas', 's') + '<span>Stok perlu dicek: ' + r.stok_menipis.map(function (s) { return esc(s.nama) + ' (' + s.status + ')'; }).join(', ') + '</span></div>' : '') + '</div>' : '') +
      '<div class="kartu"><div class="kartu-judul"><h3>Rincian</h3><div class="baris"><button class="btn btn-garis btn-mini" data-aksi="csv">' + ic('unduh', 'xs') + ' Excel (CSV)</button><button class="btn btn-garis btn-mini" data-aksi="pdf">' + ic('printer', 'xs') + ' PDF</button></div></div>' +
      '<div class="tabel-bungkus"><table class="tabel"><thead><tr>' + (d.baris[0] ? Object.keys(d.baris[0]).map(function (k) { return '<th>' + esc(k) + '</th>'; }).join('') : '<th>Data</th>') + '</tr></thead><tbody>' +
      (d.baris.slice(0, 60).map(function (b) { return '<tr>' + Object.keys(b).map(function (k) { var v = b[k]; return '<td class="' + (typeof v === 'number' && k !== 'tanggal' ? 'ka' : '') + '">' + (k === 'tanggal' ? tglJam(v) : typeof v === 'number' && /total|penjualan|komisi|bersih|untung|markup/.test(k) ? rp(v) : esc(v)) + '</td>'; }).join('') + '</tr>'; }).join('') || '<tr><td class="abu">Belum ada data.</td></tr>') + '</tbody></table></div></div></div>';
    ctx.aksi('per', function (b) { HST.lapPeriode = b.dataset.p; ctx.muatUlang(); });
    ctx.aksi('csv', function () { unduhCSV('laporan-' + per, d.baris.map(function (b) { var o = Object.assign({}, b); if (o.tanggal) o.tanggal = tglJam(o.tanggal); return o; })); });
    ctx.aksi('pdf', function () { window.print(); });
  });
} });

/* ---------- Pencapaian & program hadiah ---------- */
Router.daftar('/capai', { judul: 'Pencapaian', polos: true, muat: function () { return [['capai.saya', {}]]; }, render: function (ctx) {
  return Q('capai.saya', {}).then(function (d) {
    if (d.nonaktif) { ctx.el.innerHTML = kepala('Pencapaian', { balik: '/akun' }) + '<div class="isi">' + UI.kosong('piala', 'Fitur pencapaian segera hadir.') + '</div>'; return; }
    var persen = d.berikut ? Math.min(100, Math.round((d.poin) / d.berikut.poin * 100)) : 100;
    ctx.el.innerHTML = kepala('Pencapaian', { balik: '/akun' }) + '<div class="isi">' +
      '<div class="kartu ungu"><div class="baris antara"><div><p class="kecil" style="opacity:.85">Level</p><h2>' + esc(d.level) + '</h2></div><div class="tengah"><b style="font-size:28px;font-family:var(--f-judul)">' + d.poin + '</b><p class="mini">poin kontribusi</p></div></div>' +
      '<div class="bar" style="background:rgba(255,255,255,.25)"><i style="width:' + persen + '%;background:#fff"></i></div><p class="mini" style="opacity:.9">' + (d.berikut ? (d.berikut.poin - d.poin) + ' poin lagi ke ' + d.berikut.nama : 'Level tertinggi!') + ' · Poin dinilai dari ketepatan, rating, keselamatan & layanan baik — bukan kecepatan berkendara.</p></div>' +
      '<div class="kartu"><h3>Lencana</h3><div class="grid3">' + d.lencana.map(function (l) { return '<div class="tengah kolom" style="opacity:' + (l.ok ? 1 : .4) + '"><span class="avatar l" style="margin:0 auto;background:' + (l.ok ? 'var(--kuning-soft)' : 'var(--permukaan-2)') + ';color:' + (l.ok ? 'var(--kuning-tua)' : 'var(--abu)') + '">' + ic('piala') + '</span><b class="mini">' + esc(l.nama) + '</b><span class="mini abu">' + esc(l.ket) + '</span></div>'; }).join('') + '</div></div>' +
      '<div class="sek-judul"><h3>Program hadiah</h3></div>' + (d.program.length ? d.program.map(function (p) { var pr = Math.min(100, Math.round(p.progres / Math.max(1, p.target) * 100));
        return '<div class="kartu"><div class="baris antara"><h3>' + esc(p.nama) + '</h3><span class="lencana ' + (p.hadiah_jenis === 'bonus' ? 'mint' : p.hadiah_jenis === 'voucher' ? 'ungu' : 'kuning') + '">' + (p.hadiah_jenis === 'fisik' ? esc(p.hadiah_ket) : rp(p.hadiah_nilai) + ' ' + p.hadiah_jenis) + '</span></div>' +
          '<p class="kecil abu-2">Syarat: ' + p.target + ' ' + (p.syarat.metrik === 'poin' ? 'poin' : p.syarat.metrik === 'rating' ? 'rating' : 'pesanan selesai') + (p.syarat.min_rating ? ', rating min ' + p.syarat.min_rating : '') + ' · berakhir ' + tgl(p.selesai) + (p.sisa_kuota != null ? ' · sisa kuota ' + p.sisa_kuota : '') + '</p>' +
          '<div class="bar mint"><i style="width:' + pr + '%"></i></div><div class="baris antara"><span class="kecil angka">' + angka(p.progres, 1) + ' / ' + p.target + '</span>' + (p.sudah_klaim ? '<span class="lencana mint">Sudah diklaim</span>' : '<button class="btn btn-utama btn-mini" data-aksi="klaim" data-id="' + p.id + '"' + (p.bisa_klaim ? '' : ' disabled') + '>Klaim hadiah</button>') + '</div></div>'; }).join('') : UI.kosong('hadiah', 'Belum ada program untuk peranmu.')) +
      (d.papan ? '<div class="kartu"><h3>Papan peringkat wilayah</h3>' + d.papan.map(function (x, i) { return '<div class="baris antara" style="' + (x.saya ? 'font-weight:700;color:var(--mint-tua)' : '') + '"><span>' + (i + 1) + '. ' + esc(x.nama) + (x.saya ? ' (kamu)' : '') + '</span><span class="angka">' + x.poin + '</span></div>'; }).join('') + '</div>' : '') + '</div>';
    ctx.aksi('klaim', function (b) { UI.sibuk(b, function () { return T('program.klaim', { id: b.dataset.id }).then(function (r) { UI.toast(r.status === 'Selesai' ? 'Hadiah masuk!' : 'Klaim tercatat, hadiah fisik akan dikirim admin.', 'ok'); ctx.muatUlang(); }, UI.galat); }); });
  });
} });

/* ---------- Ulasan untuk saya (mitra/rider/helper) ---------- */
Router.daftar('/ulasan-saya', { judul: 'Ulasan', polos: true, peran: ['mitra', 'kurir', 'helper'], muat: function () { return [['ulasan.saya', {}]]; }, render: function (ctx) {
  return Q('ulasan.saya', {}).then(function (d) {
    var r = d.ringkas, maks = Math.max.apply(null, [1].concat(Object.keys(r.per_bintang).map(function (k) { return r.per_bintang[k]; })));
    ctx.el.innerHTML = kepala('Ulasan untuk saya', { balik: '/akun' }) + '<div class="isi"><div class="kartu"><div class="baris"><div class="tengah" style="min-width:96px"><b style="font-size:34px;font-family:var(--f-judul)">' + r.rata.toFixed(1) + '</b><div class="bintang">' + ic('bintang', 's isi') + '</div><p class="mini abu">' + r.n + ' ulasan</p></div><div class="tumbuh kolom" style="gap:4px">' +
      [5, 4, 3, 2, 1].map(function (b) { return '<div class="baris"><span class="mini" style="width:12px">' + b + '</span><div class="bar tumbuh" style="height:8px"><i style="width:' + Math.round((r.per_bintang[b] || 0) / maks * 100) + '%;background:var(--kuning)"></i></div><span class="mini abu" style="width:24px">' + (r.per_bintang[b] || 0) + '</span></div>'; }).join('') + '</div></div>' +
      (r.label_teratas.length ? '<div class="baris bungkus">' + r.label_teratas.map(function (l) { return '<span class="lencana mint">' + esc(l.label) + ' · ' + l.n + '</span>'; }).join('') + '</div>' : '') + '</div>' +
      d.daftar.map(function (u) { return '<div class="kartu rapat"><div class="baris antara"><b class="kecil">' + esc(u.dari) + '</b>' + UI.bintang(u.bintang) + '</div>' + (u.label.length ? '<div class="baris bungkus">' + u.label.map(function (l) { return '<span class="lencana">' + esc(l) + '</span>'; }).join('') + '</div>' : '') + (u.komentar ? '<p class="kecil">' + esc(u.komentar) + '</p>' : '') + (u.sembunyi ? '<span class="lencana merah">Disembunyikan admin</span>' : '') +
        (u.balasan ? '<div class="kartu mint rapat"><b class="mini">Balasanmu</b><p class="kecil">' + esc(u.balasan) + '</p></div>' : '<button class="btn btn-garis btn-mini" style="justify-self:start" data-aksi="balas" data-id="' + u.id + '">Balas (1×)</button>') + '<span class="mini abu">' + esc(u.pesanan_id) + ' · ' + relatif(u.dibuat) + '</span></div>'; }).join('') + '</div>';
    ctx.aksi('balas', function (b) { UI.formulir('Balas ulasan', [{ n: 'balasan', l: 'Balasan (hanya satu kali)', t: 'textarea', wajib: true }], { ok: 'Kirim' }).then(function (v) { if (v) T('ulasan.balas', { id: b.dataset.id, balasan: v.balasan }).then(function () { ctx.muatUlang(); }, UI.galat); }); });
  });
} });

/* ---------- Pratinjau layanan "Segera hadir" + Saya berminat ---------- */
Router.daftar('/layanan/:id', { judul: 'Layanan', polos: true, render: function (ctx) {
  var l = ctx.p.id, L = LAY[l]; if (!L) { Router.ke('/'); return; }
  if (Sesi.bisaPesan(l) && Sesi.me.peran === 'pelanggan') { Router.ke('/' + l, true); return; }
  var s = Sesi.layanan(l), w = Sesi.wilayah(), i = Sesi.info || {}, t = i.tarif || {};
  return Q('minat.saya', {}).then(function (mn) {
    var sudah = mn.some(function (m) { return m.layanan === l && m.wilayah_id === w.id; }), persen = Math.min(100, Math.round(s.minat / Math.max(1, s.ambang_minat) * 100));
    var contoh = l === 'bantu' ? (i.kategori_bantu || []).slice(0, 3).map(function (k) { return [k.nama, k.contoh, rp(k.tarif_jam) + '/jam']; })
      : l === 'jalan' ? [['Motor', 'Rider Gaspol, 2 km pertama', rp((t.jalan || {}).motor ? t.jalan.motor.dasar : 8000)], ['Mobil', 'Driver Gaspol, 2 km pertama', rp((t.jalan || {}).mobil ? t.jalan.mobil.dasar : 15000)]]
      : l === 'belanja' ? [['Ongkir 3 km pertama', 'Warung tambahan ' + rp((t.belanja || {}).per_usaha || 5000), rp((t.belanja || {}).ongkir_dasar || 8000)], ['Biaya layanan', 'Persen dari harga belanja', ((t.belanja || {}).markup_persen || 5) + '%']]
      : [['Ongkir dasar', 'Dari cafe/warkop/rumah makan', rp((t.makan || {}).ongkir_dasar || 8000)]];
    ctx.el.innerHTML = kepala(L[0], { balik: '/', kanan: '<span class="lencana ' + (s.status === 'jeda' ? 'merah' : 'ungu') + '">' + ic('petir', 'xs') + (s.status === 'jeda' ? 'Dijeda' : 'Segera hadir') + '</span>' }) + '<div class="isi">' +
      '<div class="kartu"><div class="baris">' + ic('pin', 's') + '<div class="tumbuh"><p class="mini abu">Wilayah aktif</p><b>' + esc(w.nama) + '</b></div></div></div>' +
      '<div class="kartu"><div class="baris antara"><b class="kecil">' + ic('pengguna', 's') + ' ' + s.minat + ' dari ' + s.ambang_minat + ' peminat di wilayahmu</b><span class="lencana ungu">' + persen + '%</span></div><div class="bar"><i style="width:' + persen + '%"></i></div>' +
      '<p class="mini abu">Mitra siap: ' + s.mitra + ' dari ' + s.ambang_mitra + '. ' + (s.pesan ? esc(s.pesan) : 'Bantu penuhi kuota agar layanan segera dibuka di area ini.') + '</p></div>' +
      '<h3>Cara kerja</h3><div class="grid3">' + [['papan', '1. Pilih', l === 'jalan' ? 'Titik jemput & tujuan' : l === 'bantu' ? 'Kategori & durasi' : 'Produk & jumlah'], ['pengguna', '2. Dapat mitra', 'Mitra terdekat merespons'], ['cek', '3. Beres', 'Pantau sampai selesai']].map(function (c) { return '<div class="kartu rapat tengah"><span class="avatar" style="margin:0 auto">' + ic(c[0], 's') + '</span><b class="mini">' + c[1] + '</b><span class="mini abu">' + c[2] + '</span></div>'; }).join('') + '</div>' +
      '<div class="sek-judul"><h3>Contoh tarif awal</h3><span class="mini abu">Estimasi transparan</span></div>' + contoh.map(function (c) { return '<div class="kartu rapat"><div class="baris antara"><div><b class="kecil">' + esc(c[0]) + '</b><p class="mini abu">' + esc(c[1]) + '</p></div><b class="harga kecil">' + esc(c[2]) + '</b></div></div>'; }).join('') +
      (l === 'jalan' ? '<div class="peringatan info">' + ic('perisai', 's') + '<span>Keselamatan dulu: verifikasi wajah harian driver, tombol darurat (SOS), bagikan perjalanan, foto driver & plat tampil sebelum berangkat. Tidak ada hadiah untuk kecepatan.</span></div>' : '') +
      '<div class="kartu"><label class="cek" style="padding:0"><span class="tumbuh"><b>Beri tahu saya saat buka</b><br><span class="mini abu">Dengan mengaktifkan, kamu setuju dihubungi lewat WhatsApp untuk info peluncuran.</span></span><span class="saklar"><input type="checkbox" id="kabari"' + (sudah ? ' checked' : '') + '><span></span></span></label></div>' +
      '<button class="btn ' + (sudah ? 'btn-garis' : 'btn-utama') + ' btn-penuh" data-aksi="minat">' + ic(sudah ? 'cek' : 'jempol' in IKON ? 'jempol' : 'bintang', 's') + (sudah ? ' Kamu sudah berminat' : ' Saya berminat') + '</button>' +
      (Sesi.me.peran !== 'pelanggan' ? '<p class="mini abu tengah">Kamu juga bisa pra-daftar sebagai mitra agar dihitung sebagai suplai wilayah.</p>' : '') + '</div>';
    ctx.aksi('minat', function (b) { UI.sibuk(b, function () { return T('minat.pilih', { layanan: l, wilayah_id: w.id, kabari: ctx.el.querySelector('#kabari').checked }).then(function (r) { UI.toast('Terima kasih! ' + r.minat + ' peminat sekarang.', 'ok'); Sesi.muatInfo(); setTimeout(function () { Sesi.muatInfo(); }, 300); ctx.muatUlang(); }, UI.galat); }); });
  });
} });

/* ---------- Pengingat sholat ---------- */
Router.daftar('/sholat', { judul: 'Waktu sholat', polos: true, render: function (ctx) {
  var me = Sesi.me, cfg = Sholat.pengaturan(), w = Sesi.wilayah(), lok = { lat: me.lat || w.lat || -5.14, lng: me.lng || w.lng || 119.43 }, j = Sholat.hitung(new Date(), lok.lat, lok.lng);
  var islam = me.agama === 'Islam', berikut = Sholat.berikut(j);
  ctx.el.innerHTML = kepala('Waktu sholat', { balik: '/akun' }) + '<div class="isi">' +
    (!islam ? '<div class="peringatan info">' + ic('info', 's') + '<span>Pengingat aktif hanya bila agama di profil diisi Islam dan pengingat dinyalakan. Data agama opsional dan tidak ditampilkan ke pengguna lain. <a href="#/akun/profil">Atur di Profil</a>.</span></div>' : '') +
    '<div class="kartu ungu"><p class="kecil" style="opacity:.85">' + esc(w.nama) + ' · metode Kemenag RI</p><h2>' + (berikut ? berikut.nama + ' ' + berikut.jam : '-') + '</h2><p class="mini">' + (berikut ? 'dalam ' + berikut.sisa : '') + '</p></div>' +
    '<div class="kartu">' + Sholat.NAMA.map(function (n) { return '<div class="baris antara" style="min-height:44px"><span>' + n + '</span><div class="baris"><b class="angka">' + j[n] + '</b><label class="saklar"><input type="checkbox" data-w="' + n + '"' + (cfg.mati.indexOf(n) < 0 ? ' checked' : '') + '><span></span></label></div></div>'; }).join('') + '</div>' +
    '<div class="kartu kolom lebar"><label class="cek" style="padding:0"><span class="tumbuh"><b>Pengingat aktif</b><br><span class="mini abu">Banner & suara di dalam aplikasi</span></span><span class="saklar"><input type="checkbox" id="sAktif"' + (cfg.aktif ? ' checked' : '') + '><span></span></span></label>' +
    UI.medan({ n: 'menit', l: 'Ingatkan berapa menit sebelum azan', t: 'number', v: cfg.menit, min: 0, max: 60 }) +
    (/kurir|helper|mitra/.test(me.peran) ? '<p class="mini abu">Saat waktu sholat, kamu bisa menekan <b>Istirahat Sholat</b> di Beranda untuk menjeda tugas baru tanpa mengubah verifikasi hari ini.</p>' : '') + '<p class="mini abu">Notifikasi saat aplikasi tertutup (push) akan hadir di tahap lanjutan.</p></div></div>';
  var simpan = function () { var c = { aktif: ctx.el.querySelector('#sAktif').checked, menit: Number(ctx.el.querySelector('[name=menit]').value) || 0, mati: Array.prototype.filter.call(ctx.el.querySelectorAll('[data-w]'), function (x) { return !x.checked; }).map(function (x) { return x.dataset.w; }) }; Sholat.simpan(c); UI.toast('Tersimpan.', 'ok'); };
  ctx.on('change', 'input', simpan);
} });

/* ---------- Syarat & Kebijakan Privasi (draf, ditinjau konsultan hukum) ---------- */
Router.daftar('/syarat', { publik: true, polos: true, judul: 'Syarat & Privasi', render: function (ctx) {
  ctx.el.innerHTML = kepala('Syarat & Kebijakan Privasi', { balik: Sesi.me ? '/akun' : '/selamat' }) + '<div class="isi"><div class="peringatan">' + ic('info', 's') + '<span>Draf standar platform jasa. Wajib ditinjau konsultan hukum sebelum aplikasi dibuka untuk umum.</span></div>' +
    [['Kemitraan', 'Mitra Gaspol, Rider/Driver, dan Helper adalah mitra independen, bukan karyawan Gaspol. Mitra bebas menerima atau menolak penawaran.'],
     ['Pembayaran', 'Pelanggan membayar per pesanan melalui penyedia pembayaran berlisensi (QRIS, virtual account, e-wallet) atau tunai dengan batas. Gaspol tidak menyediakan dompet atau top-up. Pendapatan mitra dicatat di Buku Pendapatan dan dicairkan ke rekening/e-wallet terverifikasi.'],
     ['Pengembalian dana', 'Refund (pembatalan sah, stok habis, selisih timbangan, selisih durasi Bantu) dikembalikan ke metode bayar asal. Bila tidak memungkinkan, dikirim ke rekening yang diisi pelanggan.'],
     ['Pembatalan', 'Pembatalan mengikuti tahap pesanan. Tiga pembatalan tidak sah dalam satu hari (reset 05.00 WITA) menyebabkan suspend sementara; banding lewat tiket.'],
     ['Data biometrik', 'Verifikasi wajah memakai templat angka untuk pencocokan. Foto selfie disimpan tertutup untuk tinjauan admin. Persetujuan eksplisit diperlukan dan pengguna dapat menghapus data wajahnya kapan saja. Sidik jari tidak pernah dikirim ke server.'],
     ['Data pribadi', 'Nomor HP hanya ditampilkan ke pihak terkait selama pesanan aktif. Lokasi mitra dibagikan hanya saat bekerja. Data agama opsional dan tidak ditampilkan ke pengguna lain.'],
     ['Bantuan yang dilarang', 'Kegiatan ilegal atau berbahaya, kekerasan, penagihan utang, menguntit, membawa barang terlarang, perawatan medis, mengasuh anak, dan pekerjaan berisiko yang butuh keahlian berlisensi. Helper berhak menghentikan pekerjaan yang tidak aman.'],
     ['Keselamatan', 'Gaspol tidak memberi hadiah untuk kecepatan berkendara. Tombol darurat (SOS), bagikan perjalanan, dan ulasan dua arah tersedia.']].map(function (s) { return '<div class="kartu"><h3>' + s[0] + '</h3><p class="kecil abu-2">' + s[1] + '</p></div>'; }).join('') + '</div>';
} });

/* ---------- Verifikasi keaslian struk (publik, dari QR ber-HMAC) ---------- */
Router.daftar('/verif/:kode', { publik: true, polos: true, judul: 'Verifikasi struk', render: function (ctx) {
  return T('verif.struk', { kode: ctx.p.kode }).then(function (r) {
    ctx.el.innerHTML = kepala('Verifikasi struk', { balik: '/' }) + '<div class="isi"><div class="kartu tengah ' + (r.asli ? 'mint' : 'koral') + '"><span class="avatar l" style="margin:0 auto">' + ic(r.asli ? 'perisai' : 'awas', 'l') + '</span><h2>' + (r.asli ? 'Struk ASLI' : 'Struk TIDAK dikenali') + '</h2>' +
      (r.asli ? '<div class="rinci" style="text-align:left"><div><span>Nomor</span><b>' + esc(r.id) + '</b></div><div><span>Layanan</span><span>' + esc(r.layanan) + '</span></div><div><span>Tanggal</span><span>' + esc(r.tanggal) + '</span></div><div><span>Pelanggan</span><span>' + esc(r.pelanggan) + '</span></div><div><span>Status</span><span>' + esc(r.status) + '</span></div><div class="total"><span>Total</span><span>' + rp(r.total) + '</span></div></div>' : '<p class="kecil">Kode QR tidak cocok dengan data Gaspol. Mungkin struk telah diubah.</p>') + '</div></div>';
  });
} });
