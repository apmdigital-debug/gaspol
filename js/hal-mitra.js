/* =====================================================================
 * hal-mitra.js — Mitra Gaspol (Toko/Warung/Cafe/Warkop/Rumah Makan):
 * pesanan masuk (konfirmasi ≤10 menit), tolak karena stok habis, timbang
 * di lapak / pesanan siap, cetak nota, kelola produk/menu & stok, profil
 * usaha + templat nota. Juga halaman Pendapatan (/uang) untuk semua mitra.
 * ===================================================================== */
var _jmlBaru = -1;
Router.daftar('/mitra', { judul: 'Beranda Mitra', peran: ['mitra'], nav: '/', muat: function () { return [['pesanan.mitra', { tab: 'baru' }], ['uang.ringkas', {}]]; }, render: function (ctx) {
  var tab = HST.mitraTab || 'baru', me = Sesi.me, us = (Sesi.boot || {}).usaha;
  return Promise.all([Q('pesanan.mitra', { tab: 'baru' }, { ttl: 8000 }), Q('pesanan.mitra', { tab: 'proses' }, { ttl: 8000 }), Q('uang.ringkas', {}), tab === 'selesai' ? Q('pesanan.mitra', { tab: 'selesai' }) : Promise.resolve([])]).then(function (r) {
    if (ctx.basi()) return;
    var baru = r[0], proses = r[1], uang = r[2], daftar = tab === 'baru' ? baru : tab === 'proses' ? proses : r[3];
    if (_jmlBaru >= 0 && baru.length > _jmlBaru) { try { navigator.vibrate && navigator.vibrate([200, 100, 200]); } catch (e) { } UI.toast('Pesanan baru masuk!', 'ok'); }
    _jmlBaru = baru.length;
    var pending = me.status !== 'Aktif';
    ctx.el.innerHTML = '<header class="hdr"><div class="baris"><span class="avatar">' + ic('toko') + '</span><div class="tumbuh"><h2 class="potong">' + esc(us ? us.nama : 'Usaha saya') + '</h2><div class="baris"><span class="lencana" style="background:' + (us && us.buka ? 'var(--mint-tua);color:#fff' : 'rgba(255,255,255,.5)') + '">' + (us && us.buka ? 'Buka' : 'Tutup') + '</span><span class="mini">· ' + esc(me.sebutan || 'Mitra Gaspol') + '</span></div></div>' +
      '<a class="hdr-tombol" href="#/notif" aria-label="Notifikasi">' + ic('lonceng') + ((Sesi.boot || {}).notif_belum ? '<span class="titik"></span>' : '') + '</a></div></header><div class="isi">' +
      (pending ? '<a class="kartu klik kuning" href="#/lengkapi"><div class="baris">' + ic('jam') + '<div class="tumbuh"><b>Menunggu verifikasi admin</b><p class="kecil">Lengkapi KTP, foto usaha & lapak, dan verifikasi wajah. Admin melakukan survei lokasi.</p></div>' + ic('kanan', 's') + '</div></a>' : '') +
      '<div class="kartu"><div class="kartu-judul"><h3>' + ic('dompet', 's') + ' Buku Pendapatan</h3><a class="tautan" href="#/uang">Rincian</a></div><span class="mini abu">Pendapatan hari ini</span><h1 class="angka">' + rp(uang.pendapatan_hari_ini) + '</h1>' +
      '<div class="baris antara"><div><span class="mini abu">Saldo siap cair</span><br><b class="angka">' + rp(uang.saldo) + '</b> <span class="mini abu">min. ' + rp(uang.min_payout) + '</span></div><a class="btn btn-utama btn-kecil" href="#/uang">' + ic('uang', 's') + ' Cairkan</a></div>' + (uang.tagihan ? '<div class="peringatan">' + ic('awas', 's') + '<span>Tagihan komisi tunai ' + rp(uang.tagihan) + ' akan dipotong otomatis dari pendapatan berikutnya.</span></div>' : '') + '</div>' +
      '<div class="chips">' + [['baru', 'Pesanan baru', baru.length], ['proses', 'Disiapkan', proses.length], ['selesai', 'Selesai', null]].map(function (t) { return '<button class="chip' + (tab === t[0] ? ' aktif' : '') + '" data-aksi="tab" data-t="' + t[0] + '">' + t[1] + (t[2] != null ? ' (' + t[2] + ')' : '') + '</button>'; }).join('') + '</div>' +
      '<div class="daftar">' + (daftar.length ? daftar.map(kartuPesananMitra).join('') : UI.kosong('struk', tab === 'baru' ? 'Belum ada pesanan baru. Notifikasi muncul otomatis.' : 'Belum ada.')) + '</div>' +
      '<div class="grid2"><a class="btn btn-garis btn-kecil" href="#/mitra/produk">' + ic('kotak', 's') + ' Stok & menu</a><a class="btn btn-garis btn-kecil" href="#/mitra/usaha">' + ic('toko', 's') + ' Profil & nota</a><a class="btn btn-garis btn-kecil" href="#/laporan">' + ic('grafik', 's') + ' Laporan</a><a class="btn btn-garis btn-kecil" href="#/capai">' + ic('piala', 's') + ' Pencapaian</a></div></div>';
    ctx.aksi('tab', function (b) { HST.mitraTab = b.dataset.t; ctx.muatUlang(); });
    ctx.aksi('terima', function (b) { var o = daftar.filter(function (x) { return x.id === b.dataset.id; })[0]; UI.sibuk(b, function () { return T('pesanan.konfirmasi', { id: o.id, terima: true }).then(function () { UI.toast('Dikonfirmasi. ' + (o.layanan === 'belanja' ? 'Silakan timbang.' : 'Silakan siapkan.'), 'ok'); HST.mitraTab = 'proses'; ctx.muatUlang(); }, UI.galat); }); });
    ctx.aksi('tolak', function (b) { tolakPesanan(daftar.filter(function (x) { return x.id === b.dataset.id; })[0], ctx); });
    ctx.aksi('timbang', function (b) { timbangPesanan(daftar.filter(function (x) { return x.id === b.dataset.id; })[0], ctx); });
    ctx.aksi('nota', function (b) { Struk.bukaPesanan(b.dataset.id, 'NOTA'); });
    ctx.interval(function () { Q('pesanan.mitra', { tab: 'baru' }, { ttl: 0 }); Q('pesanan.mitra', { tab: 'proses' }, { ttl: 0 }); }, 10000);
  });
} });
function kartuPesananMitra(o) {
  var s = o.saya || {}, pl = o.pelanggan || {}, sisa = o.batas_konfirmasi;
  return '<div class="kartu"><div class="baris antara atas"><div><span class="mini abu">Order #' + esc(o.id) + ' · ' + jam(o.dibuat) + ' WITA</span><h3>' + esc(pl.nama || 'Pelanggan') + '</h3></div>' +
    (s.s === 'baru' ? '<span class="hitung">' + ic('jam', 'xs') + 'Konfirmasi <span data-hitung="' + sisa + '">--:--</span></span>' : '<span class="lencana ' + (s.s === 'siap' ? 'mint' : s.s === 'ditolak' ? 'merah' : 'ungu') + '">' + ({ diterima: 'Disiapkan', siap: 'Siap dijemput', ditolak: 'Ditolak' }[s.s] || o.status_label) + '</span>') + '</div>' +
    '<div class="kartu mint rapat" style="background:var(--permukaan-2)">' + o.items.map(function (i) { return '<div class="baris antara"><span class="kecil' + (i.status === 'habis' ? ' abu" style="text-decoration:line-through' : '') + '"><b>' + (i.mode === 'menu' ? i.qty + '×' : '') + '</b> ' + esc(i.nama) + '<br><span class="mini abu">' + esc(ringkasItem(i)) + (i.aktual != null ? ' · timbang ' + angka(i.aktual) + ' ' + esc(i.satuan) : '') + (i.opsi.length && i.mode === 'menu' ? '' : '') + '</span>' + (i.catatan ? '<br><span class="mini koral">“' + esc(i.catatan) + '”</span>' : '') + '</span><b class="kecil angka">' + rp(i.modal_aktual || i.modal) + '</b></div>'; }).join('') +
    '<div class="pemisah"></div><div class="baris antara"><span class="kecil">Total ' + (o.layanan === 'belanja' ? '(harga modal)' : '') + '</span><b class="harga">' + rp(s.modal) + '</b></div></div>' +
    (o.catatan ? '<div class="peringatan">' + ic('pensil', 's') + '<span><b>Catatan pelanggan:</b> “' + esc(o.catatan) + '”</span></div>' : '') +
    (o.kurir.length ? '<p class="kecil abu-2">' + ic('motor', 'xs') + ' Rider: <b>' + esc(o.kurir[0].nama) + '</b> ' + esc(o.kurir[0].plat || '') + '</p>' : s.s && s.s !== 'baru' && o.status !== 'batal' && o.status !== 'selesai' ? '<p class="mini abu">' + ic('jam', 'xs') + ' Mencari rider terdekat…</p>' : '') +
    (s.s === 'baru' ? '<div class="grid2"><button class="btn btn-koral btn-kecil" data-aksi="tolak" data-id="' + o.id + '">Tolak (stok habis)</button><button class="btn btn-utama btn-kecil" data-aksi="terima" data-id="' + o.id + '">' + ic('cek', 's') + ' Terima' + (o.layanan === 'belanja' ? ' & timbang' : '') + '</button></div>' : '') +
    (s.s === 'diterima' ? '<button class="btn btn-utama btn-kecil" data-aksi="timbang" data-id="' + o.id + '">' + ic(o.layanan === 'belanja' ? 'timbang' : 'cek', 's') + (o.layanan === 'belanja' ? ' Timbang & siap dijemput' : ' Pesanan siap') + '</button>' : '') +
    (o.status !== 'batal' && s.s !== 'baru' ? '<button class="btn btn-garis btn-kecil" data-aksi="nota" data-id="' + o.id + '">' + ic('printer', 's') + ' Cetak nota</button>' : '') + '</div>';
}
function tolakPesanan(o, ctx) {
  var s = UI.sheet('<h2>Tolak / stok habis</h2><p class="kecil abu-2">Menolak hanya boleh karena stok habis. Centang item yang habis; sisanya tetap disiapkan. Dana item habis dikembalikan otomatis ke pelanggan.</p>' +
    o.items.map(function (i) { return '<label class="cek"><input type="checkbox" value="' + i.id + '"> <span>' + esc(i.nama) + ' <span class="abu">· ' + esc(ringkasItem(i)) + '</span></span></label>'; }).join('') +
    UI.medan({ n: 'alasan', l: 'Alasan', t: 'text', v: 'Stok habis', wajib: true }) + '<div class="grid2"><button class="btn btn-garis" data-tutup>Batal</button><button class="btn btn-koral isi" data-kirim>Kirim</button></div>');
  s.el.querySelector('[data-kirim]').onclick = function (e) {
    var habis = Array.prototype.map.call(s.el.querySelectorAll('input[type=checkbox]:checked'), function (x) { return x.value; }), alasan = s.el.querySelector('[name=alasan]').value;
    if (!habis.length) { UI.toast('Centang item yang habis.', 'galat'); return; }
    var semua = habis.length === o.items.length;
    UI.sibuk(e.target, function () { return T('pesanan.konfirmasi', { id: o.id, terima: !semua, habis: semua ? [] : habis, alasan: alasan }).then(function () { s.tutup(); UI.toast(semua ? 'Pesanan ditolak, dana pelanggan dikembalikan.' : 'Item habis ditandai. Sisanya disiapkan.', 'ok'); ctx.muatUlang(); }, UI.galat); });
  };
}
function timbangPesanan(o, ctx) {
  var belanja = o.layanan === 'belanja', cod = o.metode === 'cod';
  var s = UI.sheet('<h2>' + (belanja ? 'Timbang di lapak' : 'Pesanan siap?') + '</h2>' + (belanja ? '<p class="kecil abu-2">Isi berat aktual. ' + (cod ? 'Pelanggan COD membayar sesuai timbangan.' : 'Bila lebih ringan, selisih dikembalikan otomatis ke metode bayar pelanggan. Tidak boleh melebihi yang dibayar.') + '</p>' +
    o.items.filter(function (i) { return i.status === 'ok'; }).map(function (i) { return '<div class="kartu rapat garis"><div class="baris antara"><b class="kecil">' + esc(i.nama) + '</b><span class="mini abu">' + esc(ringkasItem(i)) + ' · ' + rp(i.modal) + '</span></div>' +
      (i.mode === 'takaran' && /kg|liter/.test(i.satuan) ? '<div class="baris"><input class="inp tumbuh" type="number" step="0.01" inputmode="decimal" data-aktual="' + i.id + '" data-harga="' + i.harga + '" data-qty="' + i.qty + '" value="' + (i.takaran) + '" aria-label="Berat aktual"><span class="kecil">' + esc(i.satuan) + '</span><b class="kecil angka" data-modal="' + i.id + '">' + rp(i.modal) + '</b></div>' : '<span class="mini abu">' + (i.mode === 'nominal' ? 'Ditimbang senilai uang' : 'Per ' + esc(i.satuan)) + '</span>') + '</div>'; }).join('') : '<p class="kecil abu-2">Rider akan diberi tahu bahwa pesanan siap dijemput.</p>') +
    '<div class="grid2"><button class="btn btn-garis" data-tutup>Batal</button><button class="btn btn-utama" data-kirim>' + ic('cek', 's') + ' Siap dijemput</button></div>');
  s.el.addEventListener('input', function (e) { var a = e.target.dataset.aktual; if (!a) return; var v = Math.round(Number(e.target.value) * Number(e.target.dataset.harga) * Number(e.target.dataset.qty)); s.el.querySelector('[data-modal="' + a + '"]').textContent = rp(v); });
  s.el.querySelector('[data-kirim]').onclick = function (e) {
    var tb = Array.prototype.map.call(s.el.querySelectorAll('[data-aktual]'), function (x) { return { id: x.dataset.aktual, aktual: Number(x.value) }; });
    UI.sibuk(e.target, function () { return T('pesanan.siap', { id: o.id, timbang: tb }).then(function () { s.tutup(); UI.toast('Pesanan siap dijemput.', 'ok'); ctx.muatUlang(); }, UI.galat); });
  };
}

/* ---------- Kelola produk / menu & stok ---------- */
Router.daftar('/mitra/produk', { judul: 'Stok & menu', peran: ['mitra'], nav: '/mitra/produk', muat: function () { return [['usaha.saya', {}]]; }, render: function (ctx) {
  return Q('usaha.saya', {}).then(function (u) {
    if (ctx.basi()) return;
    var cari = HST.prodCari || '', makan = u.layanan === 'makan';
    var pr = u.produk.filter(function (p) { return !cari || p.nama.toLowerCase().indexOf(cari.toLowerCase()) > -1; });
    ctx.el.innerHTML = kepala(makan ? 'Kelola menu' : 'Kelola stok', { tanpaKembali: true, kanan: '<button class="hdr-tombol" data-aksi="baru" aria-label="Tambah produk">' + ic('plus') + '</button>' }) + '<div class="isi">' +
      '<form class="cari" id="fC">' + ic('cari', 's') + '<input name="q" value="' + esc(cari) + '" placeholder="Cari ' + (makan ? 'menu' : 'produk') + '…"></form>' +
      '<div class="baris bungkus"><span class="lencana mint">' + u.produk.filter(function (p) { return p.status_stok === 'Tersedia'; }).length + ' tersedia</span><span class="lencana kuning">' + u.produk.filter(function (p) { return p.status_stok === 'Menipis'; }).length + ' menipis</span><span class="lencana merah">' + u.produk.filter(function (p) { return p.status_stok === 'Habis'; }).length + ' habis</span></div>' +
      (pr.length ? pr.map(function (p) { return '<div class="kartu rapat' + (p.aktif ? '' : '" style="opacity:.6') + '"><div class="item"><div class="thumb">' + gambarProduk(p.kategori, p.foto) + '</div><div class="tumbuh"><div class="baris antara"><b class="potong">' + esc(p.nama) + '</b><button class="btn btn-hantu btn-mini" data-aksi="ubah" data-id="' + p.id + '">' + ic('pensil', 's') + '</button></div>' +
        '<span class="harga kecil">' + rp(p.harga) + ' <span class="abu mini">/' + esc(p.satuan) + (p.mode === 'keduanya' ? ' · takaran & nominal' : p.mode === 'nominal' ? ' · nominal' : '') + '</span></span><p class="mini abu">' + esc(p.kategori) + (p.stok != null ? ' · stok ' + angka(p.stok) + ' ' + esc(p.satuan) : '') + ' · terjual ' + p.terjual + '</p></div></div>' +
        '<div class="seg">' + ['Tersedia', 'Menipis', 'Habis'].map(function (s) { return '<button class="' + (p.status_stok === s ? 'aktif' : '') + '" data-aksi="stok" data-id="' + p.id + '" data-s="' + s + '">' + s + '</button>'; }).join('') + '</div></div>'; }).join('') : UI.kosong('kotak', 'Belum ada produk.', '<button class="btn btn-utama btn-kecil" data-aksi="baru">Tambah produk</button>')) +
      '<p class="mini abu">Riwayat perubahan stok tercatat. Stok dicek ulang sebelum pelanggan membayar.</p></div>';
    ctx.el.querySelector('#fC').onsubmit = function (e) { e.preventDefault(); HST.prodCari = this.q.value.trim(); ctx.muatUlang(); };
    ctx.aksi('stok', function (b) { var p = u.produk.filter(function (x) { return x.id === b.dataset.id; })[0]; T('produk.stok', { id: b.dataset.id, status_stok: b.dataset.s, stok: b.dataset.s === 'Habis' && p.stok != null ? 0 : undefined }).then(function () { ctx.muatUlang(); }, UI.galat); });
    ctx.aksi('ubah', function (b) { formProduk(u, u.produk.filter(function (x) { return x.id === b.dataset.id; })[0], ctx); });
    ctx.aksi('baru', function () { formProduk(u, null, ctx); });
  });
} });
function opsiKeTeks(opsi) { return (opsi || []).map(function (g) { return g.grup + (g.wajib ? '*' : '') + (g.multi ? '+' : '') + ': ' + g.pilihan.map(function (p) { return p.nama + (p.harga ? '=' + p.harga : ''); }).join(', '); }).join('\n'); }
function teksKeOpsi(t) { return String(t || '').split('\n').map(function (b) { var m = b.split(':'); if (m.length < 2) return null; var g = m[0].trim(); return { grup: g.replace(/[*+]/g, '').trim(), wajib: /\*/.test(g), multi: /\+/.test(g), pilihan: m.slice(1).join(':').split(',').map(function (x) { var kv = x.split('='); return { nama: kv[0].trim(), harga: Number(kv[1]) || 0 }; }).filter(function (x) { return x.nama; }) }; }).filter(Boolean); }
function formProduk(u, p, ctx) {
  var makan = u.layanan === 'makan'; p = p || { satuan: makan ? 'porsi' : 'kg', mode: makan ? 'menu' : 'takaran', takaran: [0.25, 0.5, 1], nominal_min: 5000, aktif: true, kategori: u.kategori[0] };
  var medan = [{ n: 'nama', l: 'Nama ' + (makan ? 'menu' : 'produk'), v: p.nama, wajib: true }, { n: 'kategori', l: 'Kategori', t: 'select', o: u.kategori, v: p.kategori }, { n: 'harga', l: makan ? 'Harga per porsi/gelas (Rp)' : 'Harga modal per satuan (Rp)', t: 'number', v: p.harga, wajib: true, ket: makan ? '' : 'Mitra menerima harga modal. Biaya layanan (mark-up) ditambahkan aplikasi untuk pelanggan.' },
    { n: 'satuan', l: 'Satuan', t: 'select', o: makan ? ['porsi', 'gelas', 'paket', 'pcs'] : ['kg', 'ikat', 'biji', 'bungkus', 'liter', 'pcs'], v: p.satuan }];
  if (!makan) medan.push({ n: 'mode', l: 'Cara beli', t: 'select', o: [['takaran', 'Takaran (¼ kg, ½ kg, 1 ikat…)'], ['nominal', 'Nominal uang (Rp5.000…)'], ['keduanya', 'Takaran & nominal']], v: p.mode }, { n: 'takaran', l: 'Pilihan takaran (pisahkan koma)', v: (p.takaran || []).join(', '), ph: '0.25, 0.5, 1' }, { n: 'nominal_min', l: 'Nominal minimal (Rp)', t: 'number', v: p.nominal_min });
  else medan.push({ n: 'opsi', l: 'Pilihan tambahan', t: 'textarea', v: opsiKeTeks(p.opsi), ph: 'Level pedas*: Tidak pedas, Sedang, Pedas\nTopping+: Keju=3000, Cokelat', ket: 'Satu grup per baris. * = wajib dipilih, + = boleh lebih dari satu, =3000 = tambahan harga.' });
  medan.push({ n: 'stok', l: 'Jumlah stok (opsional, kosongkan bila tidak dihitung)', t: 'number', v: p.stok == null ? '' : p.stok, step: 'any' }, { n: 'sinonim', l: 'Kata lain untuk pencarian', v: p.sinonim, ph: 'cabe, lombok' }, { n: 'aktif', l: 'Tampilkan di katalog', t: 'cek', v: p.aktif });
  UI.formulir(p.id ? 'Ubah ' + p.nama : 'Tambah ' + (makan ? 'menu' : 'produk'), medan, { ok: 'Simpan' }).then(function (v) { if (!v) return;
    var d = { id: p.id, nama: v.nama, kategori: v.kategori, harga: v.harga, satuan: v.satuan, mode: makan ? 'menu' : v.mode, takaran: makan ? [1] : String(v.takaran || '1').split(',').map(function (x) { return Number(x.trim()); }).filter(Boolean), nominal_min: v.nominal_min, opsi: makan ? teksKeOpsi(v.opsi) : [], stok: v.stok, sinonim: v.sinonim, aktif: v.aktif, status_stok: p.status_stok };
    pilihFotoOpsional(p).then(function (foto) { if (foto) d.foto = foto; T('produk.simpan', d).then(function () { UI.toast('Tersimpan.', 'ok'); ctx.muatUlang(); }, UI.galat); });
  });
}
function pilihFotoOpsional(p) { return UI.konfirmasi(p.foto ? 'Ganti foto?' : 'Tambah foto?', 'Foto membantu pelanggan memilih. Bisa dilewati.', { ok: 'Pilih foto', batal: 'Lewati' }).then(function (y) { return y ? pilihFoto({ maks: 900 }) : null; }); }

/* ---------- Profil usaha, jam operasional, templat nota ---------- */
Router.daftar('/mitra/usaha', { judul: 'Profil usaha', polos: true, peran: ['mitra'], render: function (ctx) {
  return Q('usaha.saya', {}).then(function (u) {
    ctx.el.innerHTML = kepala('Profil usaha', { balik: '/akun' }) + '<div class="isi"><div class="kartu baris"><div class="thumb l">' + gambarProduk(u.layanan === 'makan' ? 'Makanan' : 'Sayuran', u.foto) + '</div><div class="tumbuh"><b>' + esc(u.nama) + '</b><p class="kecil abu">' + esc(u.tipe) + (u.pasar ? ' · ' + esc(u.pasar) : '') + '</p>' + UI.bintang(u.rating, u.ulasan_n) + '</div><button class="btn btn-garis btn-kecil" data-aksi="foto">' + ic('kamera', 's') + '</button></div>' +
      '<div class="kartu"><label class="cek" style="padding:0"><span class="tumbuh"><b>Tutup sementara</b><br><span class="mini abu">Pelanggan tidak bisa memesan sampai dibuka lagi</span></span><span class="saklar"><input type="checkbox" data-tutup-manual' + (u.tutup_manual ? ' checked' : '') + '><span></span></span></label></div>' +
      '<form class="kartu kolom lebar" id="fU" novalidate>' + [{ n: 'nama', l: 'Nama usaha', v: u.nama, wajib: true }, { n: 'deskripsi', l: 'Deskripsi', t: 'textarea', v: u.deskripsi }, { n: 'alamat', l: 'Alamat', v: u.alamat }].map(UI.medan).join('') +
      '<div class="grid2">' + UI.medan({ n: 'jam_buka', l: 'Jam buka', t: 'time', v: u.jam_buka }) + UI.medan({ n: 'jam_tutup', l: 'Jam tutup', t: 'time', v: u.jam_tutup }) + '</div><button type="button" class="btn btn-garis btn-kecil" data-aksi="pin">' + ic('pin', 's') + ' Pin lokasi usaha di peta</button><button class="btn btn-utama" type="submit">Simpan profil</button></form>' +
      '<div class="kartu"><div class="kartu-judul"><h3>' + ic('struk', 's') + ' Templat nota</h3><button class="btn btn-garis btn-mini" data-aksi="pratinjau">Pratinjau</button></div><p class="mini abu">Direktif: [C] tengah, [B] tebal, [2] besar, [LR]kiri||kanan, [-] garis, [BOX] sorot, [QR] kode verifikasi, [BAR] barcode, {{#ITEM}}…{{/ITEM}} daftar item, {{TOTAL|rp}} rupiah.</p>' +
      '<textarea class="inp" style="min-height:220px;padding:10px;font-family:ui-monospace,monospace;font-size:12px" data-tpl>' + esc(u.template_nota || Struk.TEMPLAT.NOTA) + '</textarea><div class="grid2"><button class="btn btn-garis btn-kecil" data-aksi="bawaan">Kembalikan bawaan</button><button class="btn btn-utama btn-kecil" data-aksi="simpanTpl">Simpan templat</button></div></div>' +
      '<div class="kartu"><h3>' + ic('printer', 's') + ' Printer</h3>' + Struk.formPrinter() + '</div></div>';
    var f = ctx.el.querySelector('#fU');
    f.onsubmit = function (e) { e.preventDefault(); UI.sibuk(f.querySelector('[type=submit]'), function () { return T('usaha.simpan', UI.bacaForm(f)).then(function () { UI.toast('Profil disimpan.', 'ok'); Sesi.muatBoot(true); }, UI.galat); }); };
    ctx.on('change', '[data-tutup-manual]', function (el) { T('usaha.simpan', { tutup_manual: el.checked }).then(function () { UI.toast(el.checked ? 'Usaha ditutup sementara.' : 'Usaha dibuka.', 'ok'); Sesi.muatBoot(true); }, UI.galat); });
    ctx.aksi('foto', function (b) { pilihFoto({ maks: 1000 }).then(function (d) { if (d) UI.sibuk(b, function () { return T('usaha.simpan', { foto: d }).then(function () { ctx.muatUlang(); }, UI.galat); }); }); });
    ctx.aksi('pin', function () { Peta.pilih({ judul: 'Lokasi usaha', awal: u.lat ? { lat: u.lat, lng: u.lng } : null }).then(function (t) { if (t) T('usaha.simpan', { lat: t.lat, lng: t.lng }).then(function () { UI.toast('Lokasi disimpan.', 'ok'); }, UI.galat); }); });
    ctx.aksi('simpanTpl', function (b) { UI.sibuk(b, function () { return T('usaha.simpan', { template_nota: ctx.el.querySelector('[data-tpl]').value }).then(function () { UI.toast('Templat disimpan.', 'ok'); }, UI.galat); }); });
    ctx.aksi('bawaan', function () { ctx.el.querySelector('[data-tpl]').value = Struk.TEMPLAT.NOTA; });
    ctx.aksi('pratinjau', function () { Struk.pratinjauContoh(ctx.el.querySelector('[data-tpl]').value, u); });
    Struk.pasangFormPrinter(ctx.el);
  });
} });

/* ---------- Buku Pendapatan & pencairan (semua mitra) ---------- */
Router.daftar('/uang', { judul: 'Pendapatan', nav: '/uang', peran: ['mitra', 'kurir', 'helper'], muat: function () { return [['uang.ringkas', {}]]; }, render: function (ctx) {
  return Q('uang.ringkas', {}).then(function (u) {
    if (ctx.basi()) return;
    var me = Sesi.me, nama = { pendapatan: 'Pendapatan', komisi_tunai: 'Tagihan komisi tunai', payout: 'Pencairan', setoran: 'Bayar tagihan', bonus: 'Bonus program', koreksi: 'Koreksi' };
    ctx.el.innerHTML = kepala('Buku Pendapatan', { tanpaKembali: true }) + '<div class="isi">' +
      '<div class="kartu ungu"><span class="kecil" style="opacity:.85">Saldo pendapatan</span><h1 style="color:#fff" class="angka">' + rp(u.saldo) + '</h1><p class="mini" style="opacity:.85">Hari ini +' + rp(u.pendapatan_hari_ini) + ' · Pencairan otomatis ' + esc(u.jadwal) + ', minimal ' + rp(u.min_payout) + '. Biaya transfer ditanggung penerima.</p>' +
      '<button class="btn" style="background:var(--mint);color:var(--on-mint)" data-aksi="cair"' + (u.saldo < u.min_payout ? ' disabled' : '') + '>' + ic('uang', 's') + ' Cairkan sekarang</button></div>' +
      (u.tagihan ? '<div class="kartu koral"><div class="baris antara"><div><span class="kecil">Tagihan setoran COD</span><h2 class="angka koral">' + rp(u.tagihan) + '</h2><p class="mini">Dipotong otomatis dari pendapatan berikutnya. Lewat ' + rp(u.batas_tagihan) + ' akun diblokir sementara.</p></div><button class="btn btn-koral isi btn-kecil" data-aksi="bayarTagihan">Bayar tagihan</button></div>' + (u.setor_blokir ? '<div class="peringatan bahaya">' + ic('kunci', 's') + '<span>Akun diblokir sementara karena tagihan setoran.</span></div>' : '') +
        u.tagihan_menunggu.map(function (b) { return '<a class="tautan" href="#/bayar/' + b.id + '">Lanjutkan pembayaran ' + rp(b.jumlah) + '</a>'; }).join('') + '</div>' : '') +
      '<div class="kartu"><div class="baris"><span class="avatar">' + ic('dompet', 's') + '</span><div class="tumbuh"><b class="kecil">Tujuan pencairan</b><p class="mini abu">' + (u.rekening ? esc((u.rekening.bank || u.rekening.jenis) + ' ' + u.rekening.no + ' a.n. ' + u.rekening.nama) + (u.rekening.verif ? ' · <span class="hijau">terverifikasi</span>' : ' · menunggu verifikasi admin') : 'Belum diisi') + '</p></div><a class="btn btn-garis btn-mini" href="#/akun/sensitif">Ubah</a></div></div>' +
      (me.peran === 'kurir' ? '<div class="kartu"><div class="baris antara"><div><b class="kecil">' + ic('perisai', 'xs') + ' Batas talangan COD</b><p class="mini abu">Dibuka bertahap sesuai rating, verifikasi & riwayat setoran. Makin besar talangan, makin besar peluang pesanan.</p></div><b class="angka">' + rp(u.talangan) + '</b></div><div class="bar mint"><i style="width:' + Math.min(100, u.talangan / u.talangan_maks * 100) + '%"></i></div><p class="mini abu">Maksimal level kamu: ' + rp(u.talangan_maks) + ' · <a href="#/akun/profil">ubah</a></p></div>' : '') +
      '<div class="kartu"><h3>Mutasi</h3>' + (u.mutasi.length ? u.mutasi.map(function (m) { return '<div class="baris antara atas"><div class="tumbuh"><b class="kecil">' + esc(nama[m.jenis] || m.jenis) + '</b><p class="mini abu">' + esc(m.ket) + ' · ' + tglJam(m.dibuat) + '</p></div><b class="angka ' + (m.jumlah < 0 ? 'koral' : 'hijau') + '">' + (m.jumlah > 0 ? '+' : '') + rp(m.jumlah) + '</b></div>'; }).join('<div class="pemisah"></div>') : '<p class="kecil abu">Belum ada mutasi.</p>') + '</div>' +
      (u.payout.length ? '<div class="kartu"><h3>Riwayat pencairan</h3>' + u.payout.map(function (p) { return '<div class="baris antara"><span class="kecil">' + tglJam(p.dibuat) + '</span><span class="lencana ' + (p.status === 'Dikirim' ? 'mint' : p.status === 'Gagal' ? 'merah' : 'kuning') + '">' + rp(p.jumlah) + ' · ' + p.status + '</span></div>'; }).join('') + '</div>' : '') +
      '<p class="mini abu tengah">Buku Pendapatan adalah catatan hak pendapatan, bukan uang elektronik. Tidak ada top-up.</p></div>';
    ctx.aksi('cair', function (b) { if (!u.rekening || !u.rekening.verif) { UI.toast('Isi & tunggu verifikasi rekening dulu.', 'galat'); return; }
      UI.formulir('Cairkan pendapatan', [{ n: 'jumlah', l: 'Jumlah (Rp)', t: 'number', v: u.saldo, min: u.min_payout, max: u.saldo, wajib: true }], { ok: 'Cairkan', ket: 'Dikirim ke ' + esc((u.rekening.bank || u.rekening.jenis) + ' ' + u.rekening.no) + '. Biaya transfer ditanggung penerima.' })
        .then(function (v) { if (v) T('uang.cairkan', { jumlah: v.jumlah }).then(function (r) { UI.toast('Pencairan ' + rp(r.jumlah) + ' ' + r.status.toLowerCase() + '.', 'ok'); ctx.muatUlang(); }, UI.galat); }); });
    ctx.aksi('bayarTagihan', function (b) { UI.sibuk(b, function () { return T('uang.bayarTagihan', { jumlah: u.tagihan }).then(function (r) { Router.ke('/bayar/' + r.id); }, UI.galat); }); });
  });
} });
