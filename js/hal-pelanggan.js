/* =====================================================================
 * hal-pelanggan.js — Sobat Gaspol: beranda, Belanja (takaran/nominal, maks
 * 3 warung), Makan (menu + opsi), keranjang, checkout (kapasitas, COD),
 * pembayaran, pelacakan (peta, timeline, SOP, tanpa mitra, timer Bantu),
 * Jalan (SOS), Bantu (per jam), ulasan, refund & voucher.
 * ===================================================================== */
var KAT_BELANJA = ['Semua', 'Sayuran', 'Ikan & Laut', 'Daging & Ayam', 'Bumbu Dapur', 'Sembako', 'Buah'];
var LABEL_ULASAN = { usaha: ['Barang segar', 'Sesuai pesanan', 'Timbangan jujur', 'Kemasan rapi', 'Respons cepat'], kurir: ['Ramah', 'Tepat waktu', 'Barang utuh', 'Aman berkendara', 'Komunikasi baik'], helper: ['Sopan', 'Tepat waktu', 'Hasil rapi', 'Jujur', 'Komunikatif'], pelanggan: ['Ramah', 'Tepat lokasi', 'Mudah dihubungi', 'Pembayaran lancar'] };
var METODE = [['qris', 'QRIS', 'Scan dengan semua e-wallet & m-banking', 'kotak'], ['va', 'Virtual Account', 'BCA, BNI, BRI, Permata, dll.', 'uang'], ['ewallet', 'E-Wallet', 'GoPay, ShopeePay, dll.', 'dompet'], ['cod', 'Tunai (COD)', 'Bayar saat tiba, ada batasnya', 'uang']];
function takaranLabel(t, satuan) { var m = { 0.25: '¼', 0.5: '½', 0.75: '¾' }; return (m[t] || angka(t)) + ' ' + satuan; }
function ringkasItem(x) { return x.mode === 'nominal' ? 'Nominal ' + rp(x.nominal) : x.mode === 'menu' ? x.qty + '× ' + (x.opsi || []).map(function (o) { return o.nama || (o.pilihan || []).join(', '); }).join(', ') : takaranLabel(x.takaran, x.satuan) + (x.qty > 1 ? ' × ' + x.qty : ''); }
function hargaItem(x) { if (x.mode === 'nominal') return x.nominal * x.qty; if (x.mode === 'menu') return (x.harga + (x.opsi || []).reduce(function (s, o) { return s + (o.harga || 0); }, 0)) * x.qty; return Math.round(x.harga * x.takaran) * x.qty; }

/* Hitung mundur & timer di layar (tanpa render ulang) */
function tikWaktu() {
  var now = Sesi.waktu();
  document.querySelectorAll('[data-hitung]').forEach(function (el) { var s = Math.max(0, (Number(el.dataset.hitung) - now) / 1000); el.textContent = durasi(s); if (s > 0) el.dataset.jalan = '1'; else if (el.dataset.jalan === '1' && el.dataset.habis !== '1') { el.dataset.habis = '1'; Router.segarkanDiam(); } });
  document.querySelectorAll('[data-timer]').forEach(function (el) { el.textContent = durasi((now - Number(el.dataset.timer)) / 1000); });
}
setInterval(tikWaktu, 1000);

/* ---------- Beranda (per peran) ---------- */
Router.daftar('/', { judul: 'Beranda', nav: '/', alih: function (me) { if (/admin/.test(me.peran)) return '/admin'; }, muat: function () { return [['katalog.beranda', {}]]; }, render: function (ctx) {
  var me = Sesi.me;
  if (me.peran === 'mitra') return Halaman['/mitra'].render(ctx);
  if (me.peran === 'kurir' || me.peran === 'helper') return Halaman['/kurir'].render(ctx);
  return Q('katalog.beranda', {}).then(function (d) {
    if (ctx.basi()) return;
    var w = Sesi.wilayah(), kat = HST.berandaKat || 'Semua', ap = d.pesanan_aktif;
    var usaha = d.usaha.filter(function (u) { return kat === 'Semua' || (kat === 'Makan' ? u.layanan === 'makan' : u.layanan === 'belanja'); });
    var sholat = me.agama === 'Islam' && window.Sholat ? Sholat.berikut(Sholat.hitung(new Date(), me.lat || w.lat, me.lng || w.lng)) : null;
    ctx.el.innerHTML = '<header class="hdr"><div class="baris"><span class="avatar">' + (me.foto ? '<img src="' + esc(me.foto) + '" alt="">' : inisial(me.nama)) + '</span><div class="tumbuh"><span class="sapa">Sobat Gaspol</span><h2>Halo, ' + esc(me.nama.split(' ')[0]) + '</h2></div>' +
      '<a class="hdr-tombol" href="#/notif" aria-label="Notifikasi">' + ic('lonceng') + ((Sesi.boot || {}).notif_belum ? '<span class="titik"></span>' : '') + '</a></div>' +
      '<button class="lokasi" data-aksi="wilayah">' + ic('pin', 'xs') + '<span class="potong">' + esc(w.nama) + '</span>' + ic('bawah', 'xs') + '</button>' +
      '<form class="cari" id="fCari">' + ic('cari', 's') + '<input name="q" placeholder="Cari sayur, makanan, atau jasa bantu…" aria-label="Cari"></form></header>' +
      '<div class="isi"><div class="layanan">' + Object.keys(LAY).map(function (l) { var s = Sesi.layanan(l), buka = s.status === 'aktif' || s.status === 'uji';
        return '<a class="lay ' + l + (buka ? '' : ' tutup') + '" href="#/' + (buka ? l : 'layanan/' + l) + '"><span class="bulat">' + ic(LAY[l][1], 'l') + '</span><span class="nama">' + LAY[l][0] + '</span>' + (s.status === 'uji' ? '<span class="lencana kuning">Uji terbatas</span>' : !buka ? '<span class="lencana ungu">Segera hadir</span>' : '') + '</a>'; }).join('') + '</div>' +
      (ap ? '<a class="kartu klik mint" href="#/pesanan/' + ap.id + '"><div class="baris">' + ic(LAY[ap.layanan][1]) + '<div class="tumbuh"><b>Pesanan aktif ' + esc(ap.id) + '</b><p class="kecil">' + esc(ap.status.replace(/_/g, ' ')) + ' · ' + rp(ap.total) + '</p></div>' + ic('kanan', 's') + '</div></a>' : '') +
      '<div class="kartu ungu"><div class="baris"><div class="tumbuh"><span class="lencana" style="background:rgba(255,255,255,.2);color:#fff">Promo hari ini</span><h3 style="margin-top:8px">Belanja eceran mulai Rp5.000</h3><p class="mini" style="opacity:.85">Langsung dari pasar terdekat ke rumahmu.</p></div><a class="btn btn-kecil" style="background:var(--koral);color:#fff" href="#/belanja">Belanja</a></div></div>' +
      (sholat ? '<a class="kartu rapat klik" href="#/sholat"><div class="baris"><span class="avatar" style="background:var(--ungu-soft);color:var(--ungu-tua)">' + ic('bulan', 's') + '</span><div class="tumbuh"><b class="kecil">Jadwal sholat</b><p class="mini abu">' + esc(w.nama) + ' · berikutnya ' + sholat.nama + '</p></div><b class="angka">' + sholat.jam + '</b></div></a>' : '') +
      '<div class="sek-judul"><h3>Pasar & warung terdekat</h3><a href="#/belanja">Lihat semua</a></div>' +
      '<div class="chips">' + ['Semua', 'Belanja', 'Makan'].map(function (k) { return '<button class="chip' + (k === kat ? ' aktif' : '') + '" data-aksi="kat" data-k="' + k + '">' + k + '</button>'; }).join('') + '</div>' +
      '<div class="daftar">' + (usaha.length ? usaha.slice(0, 6).map(kartuUsaha).join('') : UI.kosong('toko', 'Belum ada mitra aktif di wilayah ini.')) + '</div>' +
      (d.rekomendasi.length ? '<div class="sek-judul"><h3>Rekomendasi</h3><a href="#/belanja">Lihat semua</a></div><div class="produk-grid">' + d.rekomendasi.map(function (p) { return kartuProduk(p, true); }).join('') + '</div>' : '') + '</div>' +
      (Sesi.fitur('chatbot') ? '<a class="fab" href="#/bantuan" aria-label="Chat bot bantuan">' + ic('chat') + '</a>' : '');
    ctx.el.querySelector('#fCari').onsubmit = function (e) { e.preventDefault(); var q = this.q.value.trim(); if (q) Router.ke('/belanja?q=' + encodeURIComponent(q)); };
    ctx.aksi('kat', function (b) { HST.berandaKat = b.dataset.k; ctx.muatUlang(); });
    ctx.aksi('wilayah', pilihWilayah);
    ctx.aksi('tambah', function (b) { bukaProduk(JSON.parse(b.dataset.p)); });
  });
} });
function pilihWilayah() {
  var i = Sesi.info || {}, s = UI.sheet('<h2>Pilih wilayah</h2>' + (i.wilayah || []).map(function (w) { return '<button class="opsi' + (w.id === Sesi.wilayah().id ? ' aktif' : '') + '" data-w="' + w.id + '"><span class="radio"></span><span class="tumbuh"><b>' + esc(w.nama) + '</b><br><span class="mini abu">' + esc(w.kota) + '</span></span></button>'; }).join(''));
  s.el.addEventListener('click', function (e) { var b = e.target.closest('[data-w]'); if (!b) return; s.tutup(); T('akun.simpan', { wilayah_id: b.dataset.w }).then(function () { localStorage.setItem('gp_wil', b.dataset.w); Data.hapusSemua(); return Sesi.muatBoot(true); }).then(function () { Router.tampilkan(); }, UI.galat); });
}
function kartuUsaha(u) {
  return '<a class="kartu rapat klik" href="#/' + (u.layanan === 'makan' ? 'makan/' : 'belanja?usaha=') + u.id + '"><div class="item"><div class="thumb l">' + gambarProduk(u.layanan === 'makan' ? 'Makanan' : u.tipe === 'Toko' ? 'Ikan & Laut' : 'Sayuran', u.foto) + '</div><div class="tumbuh kolom" style="gap:3px"><b class="potong">' + esc(u.nama) + '</b>' +
    '<span class="kecil abu-2">' + (u.jarak != null ? angka(u.jarak, 1) + ' km · ' : '') + '<span class="' + (u.buka ? 'hijau tebal' : 'koral') + '">' + (u.buka ? 'Buka' : 'Tutup') + '</span> · ' + esc(u.tipe) + '</span>' + UI.bintang(u.rating, u.ulasan_n) + '</div></div></a>';
}
function kartuProduk(p, ringkas) {
  return '<div class="produk"><div class="gambar">' + gambarProduk(p.kategori, p.foto) + '</div><b class="kecil potong">' + esc(p.nama) + '</b><span class="mini abu potong">' + esc(p.usaha) + '</span>' +
    '<span class="harga kecil">' + rp(p.harga) + (p.mode === 'menu' ? '' : '<span class="mini abu"> /' + esc(p.satuan) + '</span>') + '</span>' + (p.status_stok !== 'Tersedia' ? '<span class="lencana ' + (p.status_stok === 'Habis' ? 'merah' : 'kuning') + '" style="justify-self:start">' + p.status_stok + '</span>' : '') +
    (p.status_stok === 'Habis' ? '' : '<button class="tambah" data-aksi="tambah" data-p=\'' + esc(JSON.stringify(p)) + '\' aria-label="Tambah ' + esc(p.nama) + '">' + ic('plus') + '</button>') + '</div>';
}

/* ---------- Tambah produk ke keranjang (takaran / nominal / menu + opsi) ---------- */
function bukaProduk(p) {
  var l = p.mode === 'menu' ? 'makan' : 'belanja', mode = p.mode === 'nominal' ? 'nominal' : p.mode === 'menu' ? 'menu' : 'takaran', tk = p.takaran[0], qty = 1, nominal = Math.max(p.nominal_min || 5000, 5000), opsi = {};
  var html = function () {
    var harga = mode === 'nominal' ? nominal * qty : mode === 'menu' ? (p.harga + Object.keys(opsi).reduce(function (s, g) { return s + opsi[g].reduce(function (a, n) { var pl = (p.opsi.filter(function (x) { return x.grup === g; })[0].pilihan.filter(function (x) { return x.nama === n; })[0] || {}); return a + (pl.harga || 0); }, 0); }, 0)) * qty : Math.round(p.harga * tk) * qty;
    return '<div class="item"><div class="thumb l">' + gambarProduk(p.kategori, p.foto) + '</div><div class="tumbuh"><span class="mini abu">' + esc(p.usaha) + '</span><h2>' + esc(p.nama) + '</h2><span class="harga">' + rp(p.harga) + (mode !== 'menu' ? ' /' + esc(p.satuan) : '') + '</span></div></div>' +
      (p.mode === 'keduanya' ? '<div class="seg"><button data-m="takaran" class="' + (mode === 'takaran' ? 'aktif' : '') + '">Takaran</button><button data-m="nominal" class="' + (mode === 'nominal' ? 'aktif' : '') + '">Nominal uang</button></div>' : '') +
      (mode === 'takaran' ? '<div class="kolom"><span class="kecil tebal abu-2">Takaran</span><div class="baris bungkus">' + p.takaran.map(function (t) { return '<button class="chip' + (t === tk ? ' aktif' : '') + '" data-t="' + t + '">' + takaranLabel(t, p.satuan) + ' · ' + rp(Math.round(p.harga * t)) + '</button>'; }).join('') + '</div></div>' : '') +
      (mode === 'nominal' ? '<div class="kolom"><span class="kecil tebal abu-2">Beli senilai (pedagang menimbang sesuai uang)</span><div class="baris bungkus">' + [5000, 10000, 15000, 20000].map(function (n) { return '<button class="chip' + (n === nominal ? ' aktif' : '') + '" data-n="' + n + '">' + rp(n) + '</button>'; }).join('') + '</div><input class="inp" type="number" min="' + (p.nominal_min || 5000) + '" step="1000" value="' + nominal + '" data-nominal aria-label="Nominal"></div>' : '') +
      (mode === 'menu' ? p.opsi.map(function (g) { return '<div class="kolom"><span class="kecil tebal abu-2">' + esc(g.grup) + (g.wajib ? ' <span class="koral">*</span>' : '') + (g.multi ? ' (boleh lebih dari satu)' : '') + '</span><div class="baris bungkus">' + g.pilihan.map(function (x) { var on = (opsi[g.grup] || []).indexOf(x.nama) > -1; return '<button class="chip' + (on ? ' aktif' : '') + '" data-g="' + esc(g.grup) + '" data-o="' + esc(x.nama) + '" data-multi="' + (g.multi ? 1 : 0) + '">' + esc(x.nama) + (x.harga ? ' +' + rp(x.harga) : '') + '</button>'; }).join('') + '</div></div>'; }).join('') : '') +
      '<div class="fld"><label>Catatan untuk ' + (mode === 'menu' ? 'penjual' : 'pedagang') + '</label><input data-catatan placeholder="' + (mode === 'menu' ? 'Contoh: tanpa bawang goreng' : 'Contoh: pilih yang masih segar ya') + '"></div>' +
      '<div class="baris antara"><div class="stepper"><button data-q="-1" aria-label="Kurangi">' + ic('minus', 's') + '</button><b>' + qty + '</b><button class="plus" data-q="1" aria-label="Tambah">' + ic('plus', 's') + '</button></div><b class="harga" style="font-size:18px">' + rp(harga) + '</b></div>' +
      '<button class="btn btn-utama btn-penuh" data-masuk>' + ic('keranjang', 's') + ' Masukkan keranjang</button>';
  };
  var s = UI.sheet('<div id="isiP"></div>', { fokus: false }), isi = s.el.querySelector('#isiP'), catatan = '';
  var gambar = function () { var c = isi.querySelector('[data-catatan]'); if (c) catatan = c.value; isi.innerHTML = html(); isi.querySelector('[data-catatan]').value = catatan; };
  gambar();
  s.el.addEventListener('click', function (e) {
    var b = e.target.closest('button'); if (!b) return;
    if (b.dataset.m) { mode = b.dataset.m; gambar(); } else if (b.dataset.t) { tk = Number(b.dataset.t); gambar(); } else if (b.dataset.n) { nominal = Number(b.dataset.n); gambar(); }
    else if (b.dataset.q) { qty = Math.max(1, qty + Number(b.dataset.q)); gambar(); }
    else if (b.dataset.g) { var g = b.dataset.g, o = b.dataset.o; if (b.dataset.multi === '1') { opsi[g] = opsi[g] || []; var i = opsi[g].indexOf(o); if (i > -1) opsi[g].splice(i, 1); else opsi[g].push(o); } else opsi[g] = [o]; gambar(); }
    else if (b.hasAttribute('data-masuk')) {
      var kurang = mode === 'menu' ? p.opsi.filter(function (g) { return g.wajib && !(opsi[g.grup] || []).length; }) : [];
      if (kurang.length) { UI.toast('Pilih ' + kurang[0].grup + ' dulu.', 'galat'); return; }
      var maks = (((Sesi.info || {}).tarif || {})[l] || {}).maks_usaha || 3, us = Keranjang.usaha(l);
      if (us.indexOf(p.usaha_id) < 0 && us.length >= maks) { UI.toast('Maksimal ' + maks + (l === 'belanja' ? ' warung' : ' usaha') + ' per pesanan.', 'galat'); return; }
      var opsiArr = Object.keys(opsi).filter(function (g) { return opsi[g].length; }).map(function (g) { return { grup: g, pilihan: opsi[g], harga: opsi[g].reduce(function (a, n) { var pl = (p.opsi.filter(function (x) { return x.grup === g; })[0].pilihan.filter(function (x) { return x.nama === n; })[0] || {}); return a + (pl.harga || 0); }, 0), nama: opsi[g].join(', ') }; });
      Keranjang.tambah(l, { produk_id: p.id, usaha_id: p.usaha_id, usaha: p.usaha, nama: p.nama, kategori: p.kategori, satuan: p.satuan, harga: p.harga, foto: p.foto, mode: mode, takaran: mode === 'takaran' ? tk : 0, nominal: mode === 'nominal' ? Number((isi.querySelector('[data-nominal]') || {}).value || nominal) : 0, qty: qty, opsi: opsiArr, catatan: (isi.querySelector('[data-catatan]') || {}).value || '' });
      s.tutup(); UI.toast(p.nama + ' masuk keranjang', 'ok'); Router.segarkanDiam();
    }
  });
  s.el.addEventListener('input', function (e) { if (e.target.hasAttribute('data-nominal')) nominal = Math.max(p.nominal_min || 5000, Number(e.target.value) || 0); });
}
function barKeranjang(l) { var n = Keranjang.jumlah(l), us = Keranjang.usaha(l).length; if (!n) return ''; var tot = Keranjang.ambil(l).reduce(function (s, x) { return s + hargaItem(x); }, 0);
  return '<a class="aksi-bawah" href="#/keranjang/' + l + '" style="text-decoration:none;color:inherit;background:var(--ungu)"><div class="baris" style="color:#fff"><div class="tumbuh"><b>' + n + ' item · ' + us + '/' + ((((Sesi.info || {}).tarif || {})[l] || {}).maks_usaha || 3) + (l === 'belanja' ? ' warung' : ' usaha') + ' · ' + rp(tot) + '</b><p class="mini" style="opacity:.85">Belum termasuk ongkir & biaya layanan</p></div><span class="btn btn-kecil" style="background:var(--mint);color:var(--on-mint)">Keranjang ' + ic('panah', 'xs') + '</span></div></a>'; }

/* ---------- Gaspol Belanja ---------- */
Router.daftar('/belanja', { judul: 'Gaspol Belanja', polos: true, aksiBawah: true, peran: ['pelanggan'], alih: function () { if (!Sesi.bisaPesan('belanja')) return '/layanan/belanja'; },
  muat: function (q) { return [['katalog.produk', { layanan: 'belanja', kategori: '', q: '', urut: 'jarak' }]]; }, render: function (ctx) {
  var st = HST.belanja = HST.belanja || { kat: 'Semua', urut: 'jarak', pasar: '' }, q = ctx.q.q || st.q || '', i = Sesi.info || {}, w = Sesi.wilayah();
  var pasar = (i.pasar || []).filter(function (p) { return p.wilayah_id === w.id; }), me = Sesi.me;
  if (!st.pasar && pasar.length) { pasar.forEach(function (p) { p._j = jarakKm(me.lat || w.lat, me.lng || w.lng, p.lat, p.lng); }); pasar.sort(function (a, b) { return a._j - b._j; }); st.pasar = pasar[0].id; }
  var ps = pasar.filter(function (p) { return p.id === st.pasar; })[0];
  var payload = { layanan: 'belanja', kategori: st.kat === 'Semua' ? '' : st.kat, q: q, urut: st.urut, pasar_id: ctx.q.usaha ? '' : st.pasar, usaha_id: ctx.q.usaha || '', lat: me.lat, lng: me.lng };
  return Q('katalog.produk', payload).then(function (pr) {
    if (ctx.basi()) return;
    var usahaNama = ctx.q.usaha && pr[0] ? pr[0].usaha : '';
    ctx.el.innerHTML = kepala('Gaspol Belanja', { balik: '/', kanan: '<a class="hdr-tombol" href="#/keranjang/belanja" aria-label="Keranjang">' + ic('keranjang') + (Keranjang.jumlah('belanja') ? '<span class="titik"></span>' : '') + '</a>' }) + '<div class="isi">' +
      (ctx.q.usaha ? '<div class="kartu rapat baris">' + ic('toko', 's') + '<b class="tumbuh">' + esc(usahaNama || 'Warung') + '</b><a class="tautan" href="#/belanja">Semua warung</a></div>' :
        '<div class="kartu rapat baris"><span class="avatar" style="background:var(--mint-soft);color:var(--mint-tua)">' + ic('pin', 's') + '</span><div class="tumbuh"><span class="mini abu" style="display:block">Pasar terdekat</span><b class="potong">' + esc(ps ? ps.nama : '-') + (ps && ps._j != null ? ' (' + angka(ps._j, 1) + ' km)' : '') + '</b></div><button class="btn btn-garis btn-kecil" data-aksi="pasar">Ubah</button></div>') +
      '<form class="cari" id="fCari">' + ic('cari', 's') + '<input name="q" value="' + esc(q) + '" placeholder="Cari bahan masakan (contoh: cabe, tomat, ikan)"></form>' +
      '<div class="baris"><span class="kecil abu-2">' + ic('saring', 'xs') + ' Urutkan:</span>' + [['harga', 'Harga'], ['jarak', 'Jarak'], ['nama', 'Nama']].map(function (u) { return '<button class="chip' + (st.urut === u[0] ? ' aktif' : '') + '" style="min-height:32px;box-shadow:none" data-aksi="urut" data-u="' + u[0] + '">' + u[1] + '</button>'; }).join('') + '</div>' +
      '<div class="chips">' + KAT_BELANJA.map(function (k) { return '<button class="chip' + (st.kat === k ? ' aktif' : '') + '" data-aksi="kat" data-k="' + k + '">' + k + '</button>'; }).join('') + '</div>' +
      '<div class="daftar">' + (pr.length ? pr.map(function (p) { return '<div class="kartu rapat"><div class="item"><div class="thumb l">' + gambarProduk(p.kategori, p.foto) + '</div><div class="tumbuh kolom" style="gap:2px"><div class="baris antara"><span class="mini abu potong">' + esc(p.usaha) + '</span><span class="lencana ' + (p.status_stok === 'Tersedia' ? 'mint' : p.status_stok === 'Habis' ? 'merah' : 'kuning') + '">' + p.status_stok + '</span></div><b>' + esc(p.nama) + '</b>' +
        '<div class="baris antara"><span class="harga">' + rp(p.harga) + '</span><span class="mini abu">per ' + esc(p.satuan) + (p.mode !== 'takaran' ? ' · bisa nominal' : '') + '</span></div></div></div>' +
        (p.status_stok === 'Habis' ? '' : '<button class="btn btn-utama btn-kecil" data-aksi="tambah" data-p=\'' + esc(JSON.stringify(p)) + '\'>' + ic('plus', 's') + ' Tambah</button>') + '</div>'; }).join('') : UI.kosong('cari', q ? 'Tidak ada hasil untuk "' + q + '".' : 'Belum ada produk.')) + '</div></div>' + barKeranjang('belanja');
    ctx.el.querySelector('#fCari').onsubmit = function (e) { e.preventDefault(); st.q = this.q.value.trim(); if (ctx.q.q) Router.ke('/belanja'); else ctx.muatUlang(); };
    ctx.aksi('kat', function (b) { st.kat = b.dataset.k; ctx.muatUlang(); });
    ctx.aksi('urut', function (b) { st.urut = b.dataset.u; ctx.muatUlang(); });
    ctx.aksi('tambah', function (b) { bukaProduk(JSON.parse(b.dataset.p)); });
    ctx.aksi('pasar', function () { var s = UI.sheet('<h2>Pilih pasar</h2>' + pasar.map(function (p) { return '<button class="opsi' + (p.id === st.pasar ? ' aktif' : '') + '" data-p="' + p.id + '"><span class="radio"></span><span class="tumbuh"><b>' + esc(p.nama) + '</b><br><span class="mini abu">' + esc(p.alamat) + (p._j != null ? ' · ' + angka(p._j, 1) + ' km' : '') + '</span></span></button>'; }).join(''));
      s.el.addEventListener('click', function (e) { var b = e.target.closest('[data-p]'); if (b) { st.pasar = b.dataset.p; s.tutup(); ctx.muatUlang(); } }); });
  });
} });

/* ---------- Gaspol Makan ---------- */
Router.daftar('/makan', { judul: 'Gaspol Makan', polos: true, aksiBawah: true, peran: ['pelanggan'], alih: function () { if (!Sesi.bisaPesan('makan')) return '/layanan/makan'; },
  muat: function () { return [['katalog.usaha', { layanan: 'makan', tipe: '' }]]; }, render: function (ctx) {
  var tipe = HST.makanTipe || '';
  return Q('katalog.usaha', { layanan: 'makan', tipe: tipe, lat: Sesi.me.lat, lng: Sesi.me.lng }).then(function (us) {
    if (ctx.basi()) return;
    ctx.el.innerHTML = kepala('Gaspol Makan', { balik: '/', kanan: '<a class="hdr-tombol" href="#/keranjang/makan" aria-label="Keranjang">' + ic('keranjang') + (Keranjang.jumlah('makan') ? '<span class="titik"></span>' : '') + '</a>' }) + '<div class="isi">' +
      '<div class="chips">' + [['', 'Semua'], ['Cafe', 'Cafe'], ['Warkop', 'Warkop'], ['Rumah Makan', 'Rumah Makan']].map(function (t) { return '<button class="chip' + (tipe === t[0] ? ' aktif' : '') + '" data-aksi="tipe" data-t="' + t[0] + '">' + t[1] + '</button>'; }).join('') + '</div>' +
      '<div class="daftar">' + (us.length ? us.map(function (u) { return kartuUsaha(u).replace('<b class="potong">', '<span class="lencana koral" style="justify-self:start">' + esc(u.tipe) + '</span><b class="potong">'); }).join('') : UI.kosong('makan', 'Belum ada usaha makanan di wilayah ini.')) + '</div></div>' + barKeranjang('makan');
    ctx.aksi('tipe', function (b) { HST.makanTipe = b.dataset.t; ctx.muatUlang(); });
  });
} });
Router.daftar('/makan/:id', { judul: 'Menu', polos: true, aksiBawah: true, peran: ['pelanggan'], muat: function (q, p) { return [['katalog.detailUsaha', { id: p.id }]]; }, render: function (ctx) {
  return Q('katalog.detailUsaha', { id: ctx.p.id }).then(function (u) {
    if (ctx.basi()) return;
    var grup = {}; u.produk.forEach(function (p) { (grup[p.kategori] = grup[p.kategori] || []).push(p); });
    ctx.el.innerHTML = '<header class="hdr"><div class="hdr-baris"><button class="hdr-tombol" onclick="Router.kembali(\'/makan\')" aria-label="Kembali">' + ic('kembali') + '</button><h2>' + esc(u.nama) + '</h2><a class="hdr-tombol" href="#/keranjang/makan" aria-label="Keranjang">' + ic('keranjang') + '</a></div>' +
      '<div class="baris bungkus"><span class="lencana" style="background:rgba(255,255,255,.5)">' + esc(u.tipe) + '</span><span class="lencana" style="background:rgba(255,255,255,.5)">' + (u.buka ? 'Buka' : 'Tutup') + ' · ' + esc(u.jam_buka) + '–' + esc(u.jam_tutup) + '</span>' + UI.bintang(u.rating, u.ulasan_n) + '</div></header><div class="isi">' +
      (!u.buka ? '<div class="peringatan bahaya">' + ic('jam', 's') + '<span>Usaha sedang tutup. Kamu belum bisa memesan.</span></div>' : '') + (u.deskripsi ? '<p class="kecil abu-2">' + esc(u.deskripsi) + '</p>' : '') +
      Object.keys(grup).map(function (k) { return '<h3>' + esc(k) + '</h3><div class="produk-grid">' + grup[k].map(function (p) { return kartuProduk(p); }).join('') + '</div>'; }).join('') +
      (u.ulasan.daftar.length ? '<div class="sek-judul"><h3>Ulasan</h3>' + UI.bintang(u.ulasan.ringkas.rata, u.ulasan.ringkas.n) + '</div>' + u.ulasan.daftar.slice(0, 3).map(function (r) { return '<div class="kartu rapat"><div class="baris antara"><b class="kecil">' + esc(r.dari) + '</b>' + UI.bintang(r.bintang) + '</div>' + (r.komentar ? '<p class="kecil">' + esc(r.komentar) + '</p>' : '') + (r.balasan ? '<p class="mini abu">↳ ' + esc(r.balasan) + '</p>' : '') + '</div>'; }).join('') : '') + '</div>' + barKeranjang('makan');
    ctx.aksi('tambah', function (b) { if (!u.buka) { UI.toast('Usaha sedang tutup.', 'galat'); return; } bukaProduk(JSON.parse(b.dataset.p)); });
  });
} });

/* ---------- Keranjang ---------- */
Router.daftar('/keranjang/:l', { judul: 'Keranjang', polos: true, aksiBawah: true, peran: ['pelanggan'], render: function (ctx) {
  var l = ctx.p.l, a = Keranjang.ambil(l), grup = {}, maks = (((Sesi.info || {}).tarif || {})[l] || {}).maks_usaha || 3;
  a.forEach(function (x, i) { x._i = i; (grup[x.usaha_id] = grup[x.usaha_id] || { nama: x.usaha, item: [] }).item.push(x); });
  var sub = a.reduce(function (s, x) { return s + hargaItem(x); }, 0);
  ctx.el.innerHTML = kepala('Keranjang ' + (l === 'belanja' ? 'Belanja' : 'Makan'), { balik: '/' + l }) + '<div class="isi">' +
    '<span class="lencana koral" style="justify-self:start">' + ic('info', 'xs') + ' Maksimal ' + maks + (l === 'belanja' ? ' warung' : ' usaha') + ' per pesanan</span>' +
    (a.length ? Object.keys(grup).map(function (k) { var g = grup[k]; return '<div class="kolom"><div class="baris">' + ic('toko', 's') + '<h3>' + esc(g.nama) + '</h3></div>' + g.item.map(function (x) {
      return '<div class="kartu rapat"><div class="item"><div class="thumb">' + gambarProduk(x.kategori, x.foto) + '</div><div class="tumbuh kolom" style="gap:2px"><div class="baris antara"><b class="potong">' + esc(x.nama) + '</b><button class="tautan abu" data-aksi="hapus" data-i="' + x._i + '">hapus</button></div>' +
        '<span class="lencana" style="justify-self:start">' + esc(ringkasItem(x)) + '</span>' + (x.catatan ? '<span class="mini abu">“' + esc(x.catatan) + '”</span>' : '') +
        '<div class="baris antara"><b class="harga">' + rp(hargaItem(x)) + '</b><div class="stepper"><button data-aksi="qty" data-i="' + x._i + '" data-d="-1" aria-label="Kurangi">' + ic('minus', 's') + '</button><b>' + x.qty + '</b><button class="plus" data-aksi="qty" data-i="' + x._i + '" data-d="1" aria-label="Tambah">' + ic('plus', 's') + '</button></div></div></div></div></div>'; }).join('') + '</div>'; }).join('') +
      '<div class="kartu rinci"><div><span>' + (l === 'belanja' ? 'Belanja' : 'Makanan') + ' (' + Object.keys(grup).length + (l === 'belanja' ? ' warung' : ' usaha') + ')</span><b>' + rp(sub) + '</b></div><div class="abu"><span>Biaya layanan & ongkir</span><span>dihitung di checkout</span></div></div>'
      : UI.kosong('keranjang', 'Keranjang masih kosong.', '<a class="btn btn-utama btn-kecil" href="#/' + l + '">Mulai ' + (l === 'belanja' ? 'belanja' : 'pesan') + '</a>')) + '</div>' +
    (a.length ? '<div class="aksi-bawah"><a class="btn btn-utama btn-penuh" href="#/checkout/' + l + '">Checkout ' + ic('panah', 's') + '</a></div>' : '');
  ctx.aksi('hapus', function (b) { var x = Keranjang.ambil(l); x.splice(+b.dataset.i, 1); Keranjang.simpan(l, x); ctx.muatUlang(); });
  ctx.aksi('qty', function (b) { var x = Keranjang.ambil(l), it = x[+b.dataset.i]; it.qty = Math.max(1, it.qty + Number(b.dataset.d)); Keranjang.simpan(l, x); ctx.muatUlang(); });
} });

/* ---------- Checkout bertahap (alamat, kapasitas, metode bayar, rincian) ---------- */
function opsiMetode(pilih, h) { var cod = h && h.cod_boleh, ew = Sesi.fitur('ewallet');
  return '<div class="pilih-kartu">' + METODE.map(function (m) { var mati = (m[0] === 'cod' && !cod) || (m[0] === 'ewallet' && !ew); return '<button class="opsi' + (pilih === m[0] ? ' aktif' : '') + '" data-aksi="metode" data-m="' + m[0] + '"' + (mati ? ' disabled' : '') + '><span class="avatar" style="background:var(--mint-soft);color:var(--mint-tua)">' + ic(m[3], 's') + '</span><span class="tumbuh"><b>' + m[1] + '</b><br><span class="mini abu">' + (m[0] === 'cod' && h ? 'Maks. ' + rp(h.cod_maks) + (h.layanan === 'belanja' ? ' & 3 warung' : '') + (mati ? ' — tidak tersedia untuk pesanan ini' : '') : m[2]) + '</span></span><span class="radio"></span></button>'; }).join('') + '</div>'; }
function rincianBiaya(h, l) { return '<div class="kartu rinci"><h3>Rincian biaya</h3>' + (l === 'jalan' ? '<div><span>Tarif perjalanan (' + angka(h.jarak, 1) + ' km)</span><span>' + rp(h.ongkir) + '</span></div>' : l === 'bantu' ? '<div><span>Jasa ' + h.menit + ' menit × ' + h.helper_n + ' helper' + (h.malam ? ' (malam)' : '') + '</span><span>' + rp(h.modal) + '</span></div><div><span>Biaya perjalanan helper</span><span>' + rp(h.ongkir) + '</span></div>' :
  '<div><span>Subtotal ' + (l === 'belanja' ? 'belanja' : 'makanan') + '</span><span>' + rp(h.modal) + '</span></div><div><span>Ongkir (' + angka(h.jarak, 1) + ' km · ' + esc(h.ukuran.replace('_', ' ')) + ' · ' + h.armada + ')</span><span>' + rp(h.ongkir) + '</span></div>' + (h.markup ? '<div><span>Biaya layanan</span><span>' + rp(h.markup) + '</span></div>' : '')) +
  (h.biaya_layanan ? '<div><span>Biaya layanan tetap</span><span>' + rp(h.biaya_layanan) + '</span></div>' : '') + (h.diskon ? '<div class="hijau"><span>Voucher</span><span>-' + rp(h.diskon) + '</span></div>' : '') + '<div class="total"><span>Total pembayaran</span><span class="koral">' + rp(h.total) + '</span></div></div>'; }
Router.daftar('/checkout/:l', { judul: 'Checkout', polos: true, aksiBawah: true, peran: ['pelanggan'], tanpaSegar: true, render: function (ctx) {
  var l = ctx.p.l, me = Sesi.me, st = HST['co_' + l] = HST['co_' + l] || { tujuan: me.lat ? { lat: me.lat, lng: me.lng, alamat: me.alamat } : null, ukuran: 'kecil', metode: 'qris', voucher: '', catatan: '' };
  var a = Keranjang.ambil(l); if (!a.length) { Router.ke('/keranjang/' + l, true); return; }
  var items = a.map(function (x) { return { produk_id: x.produk_id, mode: x.mode, takaran: x.takaran, nominal: x.nominal, qty: x.qty, opsi: (x.opsi || []).map(function (o) { return { grup: o.grup, pilihan: o.pilihan }; }), catatan: x.catatan }; });
  var payload = function () { return { layanan: l, items: items, tujuan: st.tujuan || { lat: Sesi.wilayah().lat, lng: Sesi.wilayah().lng }, ukuran: st.ukuran, metode: st.metode, voucher_id: st.voucher, catatan: st.catatan }; };
  return Promise.all([T('pesan.estimasi', payload(), { diam: true }), Q('voucher.saya', {})]).then(function (r) {
    var h = r[0], vc = r[1], kap = (Sesi.info || {}).kapasitas || [];
    if (st.metode === 'cod' && !h.cod_boleh) st.metode = 'qris';
    ctx.el.innerHTML = kepala('Checkout & pembayaran', { balik: '/keranjang/' + l }) + '<div class="isi">' +
      '<div class="kartu"><div class="baris"><span class="avatar" style="background:var(--mint-soft);color:var(--mint-tua)">' + ic('pin', 's') + '</span><div class="tumbuh"><span class="mini abu">Alamat pengantaran</span><b class="kecil">' + esc((st.tujuan && st.tujuan.alamat) || 'Belum dipilih — tandai di peta') + '</b><p class="mini abu">' + esc(me.nama) + ' · ' + esc(me.hp) + '</p></div><button class="btn btn-garis btn-kecil" data-aksi="alamat">Ubah</button></div>' +
      '<input class="inp" data-catatan placeholder="Catatan untuk rider (patokan, pagar warna…)" value="' + esc(st.catatan) + '"></div>' +
      (h.masalah.length ? '<div class="peringatan bahaya">' + ic('awas', 's') + '<span>' + h.masalah.map(esc).join('<br>') + '</span></div>' : '') +
      '<div class="kartu"><div class="kartu-judul"><h3>' + ic('kotak', 's') + ' Kapasitas pesanan</h3><span class="mini abu">± ' + angka(h.berat, 1) + ' kg</span></div><div class="baris bungkus">' +
      kap.map(function (k) { var kurang = kap.indexOf(kap.filter(function (x) { return x.kode === h.ukuran_auto; })[0]) > kap.indexOf(k); return '<button class="chip' + (h.ukuran === k.kode ? ' aktif' : '') + '" data-aksi="ukuran" data-u="' + k.kode + '"' + (kurang ? ' disabled style="opacity:.4"' : '') + '>' + esc(k.nama) + (k.armada !== 'motor' ? ' · Mobil' : '') + '</button>'; }).join('') +
      '</div><p class="mini abu">' + esc((kap.filter(function (k) { return k.kode === h.ukuran; })[0] || {}).dimensi || '') + '. Sistem memakai ukuran yang lebih besar antara pilihanmu dan perkiraan berat. Ongkir dihitung ulang otomatis.</p></div>' +
      '<div class="kartu"><h3>' + ic('struk', 's') + ' Daftar ' + (l === 'belanja' ? 'belanja' : 'pesanan') + '</h3>' + h.per_usaha.map(function (u) { return '<div class="baris antara"><span class="kecil">' + esc(u.nama) + '</span><b class="kecil angka">' + rp(u.modal) + '</b></div>'; }).join('') + '</div>' +
      '<div class="kartu"><h3>Metode pembayaran</h3>' + opsiMetode(st.metode, h) + '</div>' +
      (vc.length ? '<div class="kartu"><h3>Voucher</h3><div class="baris bungkus"><button class="chip' + (!st.voucher ? ' aktif' : '') + '" data-aksi="voucher" data-v="">Tanpa voucher</button>' + vc.map(function (v) { return '<button class="chip' + (st.voucher === v.id ? ' aktif' : '') + '" data-aksi="voucher" data-v="' + v.id + '">' + esc(v.kode) + ' · ' + rp(v.nilai) + '</button>'; }).join('') + '</div></div>' : '') +
      rincianBiaya(h, l) + '</div><div class="aksi-bawah"><button class="btn btn-utama btn-penuh" data-aksi="bayar"' + (h.masalah.length || !st.tujuan ? ' disabled' : '') + '>' + (st.metode === 'cod' ? 'Pesan, bayar tunai saat tiba' : 'Bayar sekarang ' + rp(h.total)) + ' ' + ic('panah', 's') + '</button></div>';
    ctx.on('change', '[data-catatan]', function (el) { st.catatan = el.value; });
    ctx.aksi('ukuran', function (b) { st.ukuran = b.dataset.u; ctx.muatUlang(); });
    ctx.aksi('metode', function (b) { st.metode = b.dataset.m; ctx.muatUlang(); });
    ctx.aksi('voucher', function (b) { st.voucher = b.dataset.v; ctx.muatUlang(); });
    ctx.aksi('alamat', function () { Peta.pilih({ judul: 'Alamat pengantaran', awal: st.tujuan, minta_alamat: true }).then(function (t) { if (t) { st.tujuan = t; ctx.muatUlang(); } }); });
    ctx.aksi('bayar', function (b) { st.catatan = ctx.el.querySelector('[data-catatan]').value;
      UI.sibuk(b, function () { return T('pesan.buat', payload()).then(function (r) { Keranjang.kosongkan(l); delete HST['co_' + l]; Sesi.muatBoot(true);
        if (r.bayar) Router.ke('/bayar/' + r.bayar.id + '?pesanan=' + r.id, true); else { UI.toast('Pesanan dibuat!', 'ok'); Router.ke('/pesanan/' + r.id, true); } }, function (e) { UI.galat(e); if (e.fields && e.fields.masalah) ctx.muatUlang(); }); }); });
  });
} });

/* ---------- Halaman pembayaran (gateway berlisensi / simulasi) ---------- */
Router.daftar('/bayar/:id', { judul: 'Pembayaran', polos: true, tanpaSegar: true, render: function (ctx) {
  return T('bayar.cek', { id: ctx.p.id }, { diam: true }).then(function (b) {
    var lanjut = b.jenis === 'setoran' ? '/uang' : '/pesanan/' + (b.pesanan_id || ctx.q.pesanan);
    if (b.status === 'Lunas') { ctx.el.innerHTML = kepala('Pembayaran', { balik: lanjut }) + '<div class="isi"><div class="kartu mint tengah lega"><span class="avatar l" style="margin:0 auto;background:var(--mint-tua);color:#fff">' + ic('cek', 'l') + '</span><h2>Pembayaran berhasil</h2><p>' + rp(b.jumlah) + '</p><a class="btn btn-utama" href="#' + lanjut + '">Lanjut</a></div></div>'; setTimeout(function () { if (!ctx.basi()) Router.ke(lanjut, true); }, 1500); return; }
    var nm = (METODE.filter(function (m) { return m[0] === b.metode; })[0] || METODE[0])[1];
    ctx.el.innerHTML = kepala('Pembayaran', { balik: lanjut }) + '<div class="isi"><div class="kartu tengah lega"><span class="mini abu">Total yang harus dibayar</span><h1 class="koral angka">' + rp(b.jumlah) + '</h1><p class="kecil">' + nm + ' · selesaikan dalam <span class="hitung" data-hitung="' + b.kedaluwarsa + '">--:--</span></p>' +
      (b.status !== 'Menunggu' ? '<div class="peringatan bahaya">' + ic('awas', 's') + '<span>Pembayaran ' + esc(b.status) + '.</span></div>' : b.simulasi ? '<div id="qr" style="justify-self:center;padding:12px;background:#fff;border-radius:16px"></div><div class="peringatan info">' + ic('info', 's') + '<span><b>Mode simulasi.</b> Gateway pembayaran belum disambungkan admin. Tekan tombol di bawah untuk mensimulasikan pembayaran berhasil.</span></div><button class="btn btn-utama" data-aksi="sim">' + ic('cek', 's') + ' Simulasikan pembayaran berhasil</button>'
        : '<a class="btn btn-utama" href="' + esc(b.url) + '" target="_blank" rel="noopener">' + ic('dompet', 's') + ' Buka halaman pembayaran</a><p class="mini abu">Halaman pembayaran resmi (QRIS / VA / e-wallet) terbuka di tab baru. Status diperbarui otomatis.</p>') +
      '<button class="btn btn-garis btn-kecil" data-aksi="cek">' + ic('segar', 's') + ' Cek status</button></div>' +
      '<p class="mini abu tengah">Gaspol tidak memakai dompet atau top-up. Pembayaran langsung ke penyedia pembayaran berlisensi.</p></div>';
    var qr = ctx.el.querySelector('#qr'); if (qr) Struk.qr(qr, 'GASPOL-SIM|' + b.id + '|' + b.jumlah, 180);
    ctx.aksi('sim', function (btn) { UI.sibuk(btn, function () { return T('bayar.simulasi', { id: b.id }).then(function () { ctx.muatUlang(); }, UI.galat); }); });
    ctx.aksi('cek', function () { ctx.muatUlang(); });
    ctx.interval(function () { T('bayar.cek', { id: b.id }, { diam: true }).then(function (x) { if (x.status !== 'Menunggu') ctx.muatUlang(); }).catch(function () { }); }, 4000);
  });
} });

/* ---------- Daftar pesanan ---------- */
Router.daftar('/pesanan', { judul: 'Pesanan', nav: '/pesanan', peran: ['pelanggan'], muat: function () { return [['pesan.saya', {}]]; }, render: function (ctx) {
  var tab = HST.pesTab || 'aktif';
  return Q('pesan.saya', {}).then(function (d) {
    if (ctx.basi()) return;
    var rows = d.filter(function (o) { return tab === 'aktif' ? ['selesai', 'batal'].indexOf(o.status) < 0 : ['selesai', 'batal'].indexOf(o.status) > -1; });
    ctx.el.innerHTML = kepala('Pesanan saya', { tanpaKembali: true }) + '<div class="isi"><div class="seg"><button class="' + (tab === 'aktif' ? 'aktif' : '') + '" data-aksi="tab" data-t="aktif">Aktif</button><button class="' + (tab === 'riwayat' ? 'aktif' : '') + '" data-aksi="tab" data-t="riwayat">Riwayat</button></div>' +
      (rows.length ? rows.map(function (o) { return '<a class="kartu rapat klik" href="#/pesanan/' + o.id + '"><div class="item"><span class="avatar" style="background:var(--mint-soft);color:var(--mint-tua)">' + ic(LAY[o.layanan][1], 's') + '</span><div class="tumbuh"><div class="baris antara"><b class="kecil">' + esc(o.id) + '</b>' + UI.lencanaStatus(o.status, o.status_label) + '</div><p class="kecil potong">' + esc(o.judul) + '</p><div class="baris antara"><span class="mini abu">' + tglJam(o.dibuat) + ' · ' + esc(o.metode.toUpperCase()) + '</span><b class="harga kecil">' + rp(o.total) + '</b></div>' + (o.perlu_ulasan ? '<span class="lencana kuning">Beri ulasan</span>' : '') + '</div></div></a>'; }).join('') : UI.kosong('struk', tab === 'aktif' ? 'Tidak ada pesanan aktif.' : 'Belum ada riwayat.', '<a class="btn btn-utama btn-kecil" href="#/">Pesan sekarang</a>')) + '</div>';
    ctx.aksi('tab', function (b) { HST.pesTab = b.dataset.t; ctx.muatUlang(); });
  });
} });

/* ---------- Pelacakan pesanan ---------- */
var TAHAP = {
  belanja: [['dibayar', 'Pesanan dibayar'], ['dikonfirmasi', 'Dikonfirmasi mitra'], ['siap', 'Disiapkan & ditimbang'], ['diantar', 'Dalam pengantaran'], ['selesai', 'Selesai']],
  makan: [['dibayar', 'Pesanan dibayar'], ['dikonfirmasi', 'Dikonfirmasi'], ['siap', 'Pesanan siap'], ['diantar', 'Dalam pengantaran'], ['selesai', 'Selesai']],
  jalan: [['dibayar', 'Pesanan dibuat'], ['diterima_mitra', 'Driver ditemukan'], ['tiba', 'Driver tiba'], ['perjalanan', 'Dalam perjalanan'], ['selesai', 'Selesai']],
  bantu: [['dibayar', 'Pesanan dibayar'], ['diterima_mitra', 'Helper ditemukan'], ['tiba', 'Helper check-in'], ['timer_mulai', 'Timer berjalan'], ['selesai_helper', 'Pekerjaan selesai'], ['selesai', 'Dikonfirmasi']]
};
function timelineHtml(o) {
  var tl = o.timeline, cari = function (k) { return tl.filter(function (x) { return x.k === k || (k === 'dikonfirmasi' && x.k === 'diproses'); }).pop(); }, kini = -1;
  var baris = (TAHAP[o.layanan] || []).map(function (t, i) { var x = cari(t[0]); if (x) kini = i; return { t: t, x: x }; });
  return '<div class="tl">' + baris.map(function (b, i) { var ok = !!b.x, k = i === kini + 1 && o.status !== 'batal' && o.status !== 'selesai';
    return '<div class="tl-i' + (ok ? ' ok' : '') + (k ? ' kini' : '') + '"><span class="tt">' + ic(ok ? 'cek' : k ? 'jam' : 'bendera', 'xs') + '</span><div><b class="' + (ok || k ? '' : 'abu') + '">' + b.t[1] + '</b>' + (b.x && b.x.ket ? '<p class="mini">' + esc(b.x.ket) + '</p>' : '') + '</div><span class="mini abu">' + (b.x ? jam(b.x.t) : '') + '</span></div>'; }).join('') + '</div>';
}
function kartuKurir(k, o) {
  return '<div class="kartu"><div class="item"><span class="avatar l">' + (k.foto ? '<img src="' + esc(k.foto) + '" alt="">' : inisial(k.nama)) + '</span><div class="tumbuh"><b>' + esc(k.nama) + ' ' + ic('perisai', 'xs') + '</b><p class="kecil abu-2">' + esc(k.sebutan) + (k.plat ? ' · <b>' + esc(k.plat) + '</b>' : '') + '</p>' + UI.bintang(k.rating, k.ulasan_n) + '</div></div>' +
    (k.hp ? '<div class="grid2"><a class="btn btn-utama btn-kecil" target="_blank" rel="noopener" href="' + waLink(k.hp, 'Halo ' + k.nama + ', saya pelanggan pesanan ' + o.id + '.') + '">' + ic('wa', 's') + ' Chat WhatsApp</a><a class="btn btn-garis btn-kecil" href="tel:' + esc(k.hp) + '">' + ic('telepon', 's') + ' Telepon</a></div>' : '') + '</div>';
}
Router.daftar('/pesanan/:id', { judul: function (ctx) { return 'Pesanan ' + ctx.p.id; }, polos: true, peran: ['pelanggan'], muat: function (q, p) { return [['pesan.detail', { id: p.id }]]; }, render: function (ctx) {
  return Q('pesan.detail', { id: ctx.p.id }, { ttl: 3000 }).then(function (o) {
    if (ctx.basi()) return;
    var aktif = ['selesai', 'batal'].indexOf(o.status) < 0, k0 = o.kurir[0], b = o.bantu || {}, c = o.cari, now = Sesi.waktu();
    var judul = o.status === 'menunggu_bayar' ? 'Menunggu pembayaran' : o.status === 'menunggu_konfirmasi' ? 'Menunggu konfirmasi mitra' : o.status === 'ditahan' ? 'Ada kendala SOP' : (o.layanan === 'belanja' || o.layanan === 'makan') && c.tahap && c.tahap !== 'selesai' && !k0 ? (c.tahap === 'eksklusif' ? 'Menawarkan ke rider terdekat' : c.tahap === 'rebutan' ? 'Dibuka untuk semua rider terdekat' : 'Belum ada rider') : o.status_label;
    var pb = (o.pembayaran || []).filter(function (x) { return x.status === 'Menunggu'; })[0];
    var h = kepala('Gaspol', { balik: '/pesanan', kanan: o.layanan === 'jalan' && aktif && k0 ? '<button class="btn btn-koral isi btn-kecil" data-aksi="sos">' + ic('sos', 's') + ' SOS</button>' : '<span style="width:44px"></span>' }).replace('<h2>Gaspol</h2>', '<div class="tengah tumbuh"><h2>Gaspol</h2><p class="mini">Lacak ' + esc(o.layanan === 'jalan' ? 'perjalanan' : 'pesanan') + ' #' + esc(o.id) + '</p></div>');
    ctx.el.innerHTML = h + '<div class="isi">' +
      (aktif && (o.jemput.lat || o.tujuan.lat) ? '<div id="petaLacak" class="peta"></div>' : '') +
      '<div class="kartu"><div class="baris bungkus">' + UI.lencanaStatus(o.status, o.status_label) + '<span class="mini abu">' + esc(LAY[o.layanan][0]) + ' · ' + tglJam(o.dibuat) + '</span></div><h2>' + esc(judul) + '</h2>' +
      (o.status === 'menunggu_konfirmasi' ? '<p class="kecil abu-2">Mitra wajib konfirmasi dalam <span class="hitung" data-hitung="' + o.batas_konfirmasi + '">--:--</span>.' + (now > o.batas_konfirmasi ? ' Mitra belum merespons — kamu boleh membatalkan tanpa dihitung.' : '') + '</p>' : '') +
      (c.tahap === 'eksklusif' && !k0 && aktif ? '<p class="kecil abu-2">Tahap 1: penawaran eksklusif ke satu mitra terdekat. Dibuka untuk semua dalam <span class="hitung" data-hitung="' + (c.mulai + c.eksklusif_s * 1000) + '">--:--</span>.</p><div class="bar"><i style="width:' + Math.min(100, (now - c.mulai) / (c.eksklusif_s * 10)) + '%"></i></div>' : '') +
      (c.tahap === 'rebutan' && !k0 && aktif ? '<p class="kecil abu-2">Tahap 2: mode rebutan — mitra pertama yang menekan Ambil mendapat pesanan. Sisa <span class="hitung" data-hitung="' + (c.rebutan_t + c.rebutan_s * 1000) + '">--:--</span>.</p>' : '') +
      (o.status === 'bekerja' ? '<div class="kartu mint tengah"><span class="mini abu">Timer berjalan (dari stempel waktu server)</span><b class="angka" style="font-size:34px;font-family:var(--f-judul)" data-timer="' + b.mulai_t + '">00:00</b><span class="mini abu">Estimasi ' + b.menit_estimasi + ' menit · ditagih per ' + 15 + ' menit, minimal 30 menit</span></div>' : '') +
      '</div>' +
      (pb ? '<a class="kartu klik kuning" href="#/bayar/' + pb.id + '?pesanan=' + o.id + '"><div class="baris">' + ic('dompet') + '<div class="tumbuh"><b>' + (pb.jenis === 'tambahan' ? 'Tagihan tambahan' : 'Selesaikan pembayaran') + ' ' + rp(pb.jumlah) + '</b><p class="kecil">Ketuk untuk membayar</p></div>' + ic('kanan', 's') + '</div></a>' : '') +
      (o.status === 'ditahan' && o.sop ? '<div class="kartu koral"><div class="baris">' + ic('awas') + '<div class="tumbuh"><h3>Ada penyesuaian kapasitas pesanan</h3><p class="kecil">Rider melaporkan: <b>' + esc(o.sop.alasan) + '</b>. Pilih dalam <span class="hitung" data-hitung="' + o.sop.batas + '">--:--</span>, atau pesanan dibatalkan otomatis dengan dana kembali.</p></div></div>' +
        (o.sop.foto ? '<img src="' + esc(o.sop.foto) + '" alt="Foto bukti dari rider" style="width:100%;max-height:200px;object-fit:cover;border-radius:12px">' : '') +
        '<div class="kolom"><button class="btn btn-utama" data-aksi="sop" data-p="ganti_armada">' + ic('mobil', 's') + ' Ganti armada (mobil/pick-up)</button><button class="btn btn-garis" data-aksi="sop" data-p="tambah_biaya">' + ic('plus', 's') + ' Tambah biaya (ukuran naik)</button><button class="btn btn-koral" data-aksi="sop" data-p="batal">Batalkan, dana kembali</button></div></div>' : '') +
      ((o.status === 'tidak_ada_mitra' || c.tahap === 'habis') && aktif ? '<div class="kartu kuning"><h3>Belum ada mitra tersedia</h3><p class="kecil">Pilih langkah berikutnya:</p><div class="grid2"><button class="btn btn-utama btn-kecil" data-aksi="ulang">Tunggu lagi</button><button class="btn btn-garis btn-kecil" data-aksi="tip">+ Tip</button>' +
        (o.layanan !== 'bantu' ? '<button class="btn btn-garis btn-kecil" data-aksi="armada">Ganti armada</button>' : '') + '<button class="btn btn-koral btn-kecil" data-aksi="batal">Batalkan (refund penuh)</button></div></div>' : '') +
      (o.status === 'tiba' && o.layanan === 'bantu' ? '<div class="kartu mint"><h3>Helper sudah check-in</h3>' + (b.foto_checkin ? '<img src="' + esc(b.foto_checkin) + '" alt="Foto check-in" style="width:100%;max-height:200px;object-fit:cover;border-radius:12px">' : '') + '<p class="kecil">Konfirmasi agar timer mulai berjalan.</p><button class="btn btn-utama" data-aksi="mulai">' + ic('jam', 's') + ' Konfirmasi & mulai timer</button></div>' : '') +
      (o.status === 'konfirmasi_selesai' ? '<div class="kartu mint"><h3>Pekerjaan dilaporkan selesai</h3>' + (b.foto_hasil ? '<img src="' + esc(b.foto_hasil) + '" alt="Foto hasil" style="width:100%;max-height:220px;object-fit:cover;border-radius:12px">' : '') + (b.biaya_barang ? '<p class="kecil">Biaya barang: <b>' + rp(b.biaya_barang) + '</b>' + (b.foto_nota ? ' · <a href="' + esc(b.foto_nota) + '" target="_blank">lihat nota</a>' : '') + '</p>' : '') +
        (b.keluhan ? '<p class="kecil">Keluhan sudah dikirim ke admin.</p>' : '<p class="kecil">Konfirmasi dalam <span class="hitung" data-hitung="' + b.konfirmasi_batas + '">--:--</span>. Tanpa respons dan keluhan, dianggap selesai otomatis.</p><div class="grid2"><button class="btn btn-utama" data-aksi="konfirmasi">Selesai, sesuai</button><button class="btn btn-koral" data-aksi="keluhan">Ada keluhan</button></div>') + '</div>' : '') +
      (o.layanan === 'bantu' && ['bekerja', 'tiba', 'menuju_jemput'].indexOf(o.status) > -1 ? '<button class="btn btn-garis" data-aksi="perpanjang">' + ic('plus', 's') + ' Minta perpanjangan durasi</button>' : '') +
      o.kurir.map(function (k) { return kartuKurir(k, o); }).join('') +
      (o.layanan === 'jalan' && aktif && k0 ? '<div class="peringatan info">' + ic('perisai', 's') + '<span>Cocokkan foto & plat driver sebelum naik. <button class="tautan" data-aksi="bagikan">Bagikan perjalanan</button> ke kontak darurat.</span></div>' : '') +
      '<div class="kartu"><h3>Status pesanan</h3>' + timelineHtml(o) + '</div>' +
      (o.items.length ? '<div class="kartu"><h3>' + (o.layanan === 'belanja' ? 'Daftar belanja' : 'Pesanan') + '</h3>' + o.usaha.map(function (u) { var st = (o.usaha_status[u.id] || {}).s; return '<div class="kolom"><div class="baris antara"><b class="kecil">' + ic('toko', 'xs') + ' ' + esc(u.nama) + '</b><span class="lencana ' + (st === 'ditolak' ? 'merah' : st === 'siap' ? 'mint' : '') + '">' + ({ baru: 'Menunggu', diterima: 'Disiapkan', siap: 'Siap', ditolak: 'Stok habis' }[st] || st) + '</span></div>' +
        o.items.filter(function (i) { return i.usaha_id === u.id; }).map(function (i) { return '<div class="baris antara"><span class="kecil' + (i.status === 'habis' ? ' abu" style="text-decoration:line-through' : '') + '">' + esc(i.nama) + ' <span class="abu">· ' + esc(ringkasItem(i)) + '</span>' + (i.aktual != null ? ' <span class="lencana biru">ditimbang ' + angka(i.aktual) + ' ' + esc(i.satuan) + '</span>' : '') + '</span><span class="kecil angka">' + rp(i.modal_aktual || i.modal) + '</span></div>'; }).join('') +
        (u.hp ? '<a class="tautan" target="_blank" rel="noopener" href="' + waLink(u.hp, 'Halo ' + u.nama + ', soal pesanan ' + o.id) + '">' + ic('wa', 'xs') + ' Chat penjual</a>' : '') + '</div>'; }).join('<div class="pemisah"></div>') + '</div>' : '') +
      (o.layanan === 'bantu' ? '<div class="kartu"><h3>' + esc(b.kategori) + '</h3><p class="kecil">' + esc(b.deskripsi) + '</p><p class="mini abu">' + esc(o.tujuan.alamat || '') + ' · estimasi ' + b.menit_estimasi + ' menit · ' + b.helper_n + ' helper' + (b.menit_tagih ? ' · ditagih ' + b.menit_tagih + ' menit (nyata ' + b.menit_nyata + ')' : '') + '</p></div>' : '') +
      (o.layanan === 'jalan' ? '<div class="kartu"><div class="baris">' + ic('pin', 's') + '<div class="tumbuh"><span class="mini abu">Jemput</span><b class="kecil">' + esc(o.jemput.alamat || '-') + '</b></div></div><div class="baris">' + ic('bendera', 's') + '<div class="tumbuh"><span class="mini abu">Tujuan</span><b class="kecil">' + esc(o.tujuan.alamat || '-') + '</b></div></div></div>' : '') +
      '<div class="kartu rinci"><div><span>Metode</span><b>' + esc(o.metode.toUpperCase()) + ' · ' + esc(o.status_bayar) + '</b></div>' + (o.modal ? '<div><span>' + (o.layanan === 'bantu' ? 'Jasa' : 'Subtotal') + '</span><span>' + rp(o.modal) + '</span></div>' : '') + '<div><span>' + (o.layanan === 'jalan' ? 'Tarif' : o.layanan === 'bantu' ? 'Perjalanan helper' : 'Ongkir') + '</span><span>' + rp(o.ongkir) + '</span></div>' +
      (o.markup ? '<div><span>Biaya layanan</span><span>' + rp(o.markup) + '</span></div>' : '') + (o.biaya_layanan ? '<div><span>Biaya layanan tetap</span><span>' + rp(o.biaya_layanan) + '</span></div>' : '') + (o.tambahan ? '<div><span>Tambahan / tip</span><span>' + rp(o.tambahan) + '</span></div>' : '') + (o.diskon ? '<div class="hijau"><span>Voucher</span><span>-' + rp(o.diskon) + '</span></div>' : '') + '<div class="total"><span>Total</span><span>' + rp(o.total) + '</span></div></div>' +
      ((o.refund || []).length ? '<div class="kartu"><h3>Pengembalian dana</h3>' + o.refund.map(function (r) { return '<div class="baris antara"><span class="kecil">' + esc(r.alasan) + '</span><span class="lencana ' + (r.status === 'Selesai' ? 'mint' : 'kuning') + '">' + rp(r.jumlah) + ' · ' + r.status + '</span></div>'; }).join('') + '<p class="mini abu">Dikembalikan ke metode bayar asal. Status: Diproses → Dikirim → Selesai.</p></div>' : '') +
      (o.batal ? '<div class="peringatan bahaya">' + ic('awas', 's') + '<span>Dibatalkan oleh ' + esc(o.batal.oleh) + ': ' + esc(o.batal.alasan) + '</span></div>' : '') +
      '<div class="grid2">' + (o.status === 'selesai' && Sesi.fitur('ulasan') ? '<a class="btn btn-utama btn-kecil" href="#/ulasan/' + o.id + '">' + ic('bintang', 's') + ' Beri ulasan</a>' : '') + (o.status !== 'menunggu_bayar' ? '<button class="btn btn-garis btn-kecil" data-aksi="struk">' + ic('struk', 's') + ' Struk</button>' : '') +
      '<a class="btn btn-garis btn-kecil" href="#/bantuan?pesanan=' + o.id + '" onclick="HST.bantuanTab=\'tiket\'">' + ic('pelampung', 's') + ' Bantuan</a>' + (aktif && ['diantar', 'bekerja', 'konfirmasi_selesai', 'ditahan'].indexOf(o.status) < 0 ? '<button class="btn btn-koral btn-kecil" data-aksi="batal">Batalkan</button>' : '') + '</div></div>';
    if (aktif) {
      ctx.nanti(function () { var titik = []; if (o.layanan === 'belanja' || o.layanan === 'makan') o.usaha.forEach(function (u) { titik.push({ lat: u.lat, lng: u.lng, ikon: 'toko', warna: '#5C4FB5', label: u.nama }); }); else if (o.jemput.lat) titik.push({ lat: o.jemput.lat, lng: o.jemput.lng, ikon: 'pin', warna: '#006B58', label: 'Jemput' });
        if (o.tujuan.lat && o.layanan !== 'bantu') titik.push({ lat: o.tujuan.lat, lng: o.tujuan.lng, ikon: 'rumah', warna: '#F27C6B', label: 'Tujuan' });
        o.kurir.forEach(function (k) { if (k.lokasi) titik.push({ lat: k.lokasi.lat, lng: k.lokasi.lng, ikon: o.layanan === 'bantu' ? 'tangan' : k.armada === 'motor' ? 'motor' : 'mobil', warna: '#2D3142', label: k.nama }); });
        Peta.lekat('petaLacak', 'lacak-' + o.id, { titik: titik, garis: true, gmaps: o.tujuan.lat ? o.tujuan : o.jemput }); });
      ctx.interval(function () { Q('pesan.detail', { id: o.id }, { ttl: 0 }); }, 5000);
    }
    var aksiP = function (nama, data, pesan) { return T(nama, Object.assign({ id: o.id }, data || {})).then(function () { if (pesan) UI.toast(pesan, 'ok'); Sesi.muatBoot(true); ctx.muatUlang(); }, UI.galat); };
    ctx.aksi('sop', function (b) { UI.konfirmasi('Konfirmasi pilihan', { ganti_armada: 'Pesanan dialihkan ke mobil/pick-up. Ongkir naik dan dicari mitra baru.', tambah_biaya: 'Ukuran pesanan naik satu tingkat dan ongkir ditambah. Rider melanjutkan pengantaran.', batal: 'Pesanan dibatalkan dan dana dikembalikan.' }[b.dataset.p], { ok: 'Ya, lanjut' }).then(function (y) { if (y) aksiP('pesan.sopPilih', { pilihan: b.dataset.p }, 'Pilihan dikirim ke rider.'); }); });
    ctx.aksi('ulang', function () { aksiP('pesan.cariUlang', {}, 'Mencari ulang…'); });
    ctx.aksi('tip', function () { UI.formulir('Tambah tip', [{ n: 'tip', l: 'Jumlah tip (Rp)', t: 'number', v: 3000, min: 1000, step: 1000, wajib: true }], { ok: 'Tambah & cari ulang' }).then(function (v) { if (v) aksiP('pesan.cariUlang', { tip: v.tip }); }); });
    ctx.aksi('armada', function () { aksiP('pesan.cariUlang', { armada: o.armada === 'motor' ? 'mobil' : 'motor' }); });
    ctx.aksi('mulai', function (b) { UI.sibuk(b, function () { return aksiP('bantu.mulai', {}, 'Timer dimulai.'); }); });
    ctx.aksi('konfirmasi', function (b) { UI.sibuk(b, function () { return aksiP('bantu.konfirmasi', {}, 'Terima kasih! Pesanan selesai.'); }); });
    ctx.aksi('keluhan', function () { UI.formulir('Keluhan hasil pekerjaan', [{ n: 'isi', l: 'Jelaskan keluhanmu', t: 'textarea', wajib: true }], { ok: 'Kirim keluhan' }).then(function (v) { if (v) aksiP('bantu.konfirmasi', { keluhan: true, isi: v.isi }, 'Keluhan dikirim ke admin.'); }); });
    ctx.aksi('perpanjang', function () { UI.formulir('Perpanjang durasi', [{ n: 'menit', l: 'Tambah', t: 'select', o: [[15, '15 menit'], [30, '30 menit'], [60, '1 jam'], [120, '2 jam']], v: 30 }], { ok: 'Perpanjang', ket: 'Tarif dihitung dari waktu nyata sampai selesai. Selisih ditagihkan lewat tautan pembayaran atau dikembalikan.' }).then(function (v) { if (v) aksiP('bantu.perpanjang', { menit: Number(v.menit) }, 'Durasi diperpanjang.'); }); });
    ctx.aksi('batal', function () {
      var bebas = ['menunggu_bayar', 'menunggu_konfirmasi', 'mencari', 'tidak_ada_mitra', 'terjadwal'].indexOf(o.status) > -1 || c.tahap === 'habis';
      UI.formulir('Batalkan pesanan?', [{ n: 'alasan', l: 'Alasan', t: 'select', o: ['Berubah pikiran', 'Salah alamat', 'Mitra tidak ada respons', 'Terlalu lama', 'Lainnya'] }], { ok: 'Batalkan', ket: bebas ? 'Dana yang sudah dibayar dikembalikan otomatis ke metode bayar asal.' : (o.layanan === 'jalan' || o.layanan === 'bantu') ? 'Mitra sudah berangkat: dikenakan biaya pembatalan minimal.' : 'Pesanan sudah dikonfirmasi mitra: pembatalan perlu persetujuan admin.' })
        .then(function (v) { if (v) T('pesan.batal', { id: o.id, alasan: v.alasan }).then(function (r) { UI.toast(r.menunggu_admin ? 'Permintaan pembatalan dikirim ke admin.' : 'Pesanan dibatalkan.', 'ok'); Sesi.muatBoot(true); ctx.muatUlang(); }, UI.galat); });
    });
    ctx.aksi('struk', function () { Struk.bukaPesanan(o.id, 'STRUK'); });
    ctx.aksi('sos', function () { var me = Sesi.me, kd = me.kontak_darurat || {}, wa = (Sesi.info || {}).wa_admin, lok = k0 && k0.lokasi ? k0.lokasi : o.jemput, teks = '🚨 DARURAT Gaspol Jalan ' + o.id + '\nPenumpang: ' + me.nama + '\nDriver: ' + (k0 ? k0.nama + ' ' + k0.plat : '-') + '\nLokasi: https://maps.google.com/?q=' + lok.lat + ',' + lok.lng;
      UI.sheet('<h2 class="koral">' + ic('sos') + ' Tombol darurat</h2><p class="kecil">Hubungi bantuan sekarang. Pesan berisi lokasi terakhir & data driver.</p><a class="btn btn-merah" href="tel:112">' + ic('telepon', 's') + ' Telepon 112</a>' + (kd.hp ? '<a class="btn btn-koral" target="_blank" href="' + waLink(kd.hp, teks) + '">WA kontak darurat (' + esc(kd.nama || kd.hp) + ')</a>' : '<a class="btn btn-garis" href="#/akun/profil">Isi kontak darurat</a>') + (wa ? '<a class="btn btn-koral" target="_blank" href="' + waLink(wa, teks) + '">WA Admin Gaspol</a>' : '') + '<button class="btn btn-garis" data-tutup>Tutup</button>');
      T('tiket.buat', { pesanan_id: o.id, kategori: 'Keselamatan', judul: 'SOS ' + o.id, isi: teks }, { diam: true }).catch(function () { }); });
    ctx.aksi('bagikan', function () { var lok = k0 && k0.lokasi ? k0.lokasi : o.jemput, teks = 'Saya sedang naik Gaspol Jalan ' + o.id + ' bersama ' + (k0 ? k0.nama + ' (' + k0.plat + ')' : '') + ' menuju ' + (o.tujuan.alamat || '') + '. Lokasi: https://maps.google.com/?q=' + lok.lat + ',' + lok.lng;
      if (navigator.share) navigator.share({ title: 'Perjalanan Gaspol', text: teks }).catch(function () { }); else window.open(waLink((Sesi.me.kontak_darurat || {}).hp || '', teks)); });
  });
} });

/* ---------- Ulasan & rating ---------- */
Router.daftar('/ulasan/:id', { judul: 'Ulasan', polos: true, peran: ['pelanggan'], tanpaSegar: true, render: function (ctx) {
  return Q('pesan.detail', { id: ctx.p.id }, { ttl: 0 }).then(function (o) {
    var target = o.usaha.map(function (u) { return { jenis: 'usaha', id: u.id, nama: u.nama, sub: u.tipe }; }).concat(o.kurir.map(function (k) { return { jenis: o.layanan === 'bantu' ? 'helper' : 'kurir', id: k.id, nama: k.nama, sub: k.sebutan }; }));
    var sudah = function (t) { return Object.keys(o.dinilai).some(function (k) { return k === Sesi.uid + '>' + t.id; }); }, isian = {};
    ctx.el.innerHTML = kepala('Beri ulasan', { balik: '/pesanan/' + o.id }) + '<div class="isi"><p class="kecil abu-2">Ulasan hanya dari pesanan selesai, satu per pesanan, paling lambat 7 hari. Nama kamu disamarkan.</p>' +
      target.map(function (t, i) { return '<div class="kartu" data-t="' + i + '"><div class="baris"><span class="avatar">' + ic(t.jenis === 'usaha' ? 'toko' : t.jenis === 'helper' ? 'tangan' : 'motor', 's') + '</span><div class="tumbuh"><b>' + esc(t.nama) + '</b><p class="mini abu">' + esc(t.sub) + '</p></div></div>' +
        (sudah(t) ? '<span class="lencana mint">' + ic('cek', 'xs') + ' Sudah dinilai</span>' : '<div class="baris" role="radiogroup" aria-label="Bintang">' + [1, 2, 3, 4, 5].map(function (n) { return '<button class="btn btn-ikon btn-hantu" data-aksi="bintang" data-n="' + n + '" aria-label="' + n + ' bintang" style="color:var(--abu);opacity:.35">' + ic('bintang', 'l isi') + '</button>'; }).join('') + '</div>' +
          '<div class="baris bungkus">' + LABEL_ULASAN[t.jenis].map(function (l) { return '<button class="chip" style="box-shadow:none;border-color:var(--garis)" data-aksi="label" data-l="' + esc(l) + '">' + esc(l) + '</button>'; }).join('') + '</div>' +
          '<textarea class="inp" style="min-height:80px;padding:10px" data-komentar placeholder="Ceritakan pengalamanmu (opsional)"></textarea><div class="baris"><button class="btn btn-garis btn-kecil" data-aksi="foto">' + ic('kamera', 's') + ' Foto</button><span class="tumbuh" data-fotoinfo></span><button class="btn btn-utama btn-kecil" data-aksi="kirim">Kirim ulasan</button></div>') + '</div>'; }).join('') + '</div>';
    var ambil = function (el) { var i = +el.closest('[data-t]').dataset.t; isian[i] = isian[i] || { label: [] }; return { i: i, d: isian[i], kartu: el.closest('[data-t]') }; };
    ctx.aksi('bintang', function (b) { var x = ambil(b); x.d.bintang = +b.dataset.n; x.kartu.querySelectorAll('[data-aksi=bintang]').forEach(function (s) { var on = +s.dataset.n <= x.d.bintang; s.style.color = on ? 'var(--kuning)' : 'var(--abu)'; s.style.opacity = on ? 1 : .35; s.setAttribute('aria-pressed', on); }); });
    ctx.aksi('label', function (b) { var x = ambil(b), l = b.dataset.l, i = x.d.label.indexOf(l); if (i > -1) x.d.label.splice(i, 1); else x.d.label.push(l); b.classList.toggle('aktif'); });
    ctx.aksi('foto', function (b) { var x = ambil(b); pilihFoto({ maks: 900 }).then(function (f) { if (f) { x.d.foto = f; x.kartu.querySelector('[data-fotoinfo]').innerHTML = '<span class="lencana mint">foto siap</span>'; } }); });
    ctx.aksi('kirim', function (b) { var x = ambil(b), t = target[x.i]; if (!x.d.bintang) { UI.toast('Pilih bintang dulu.', 'galat'); return; }
      UI.sibuk(b, function () { return T('ulasan.kirim', { pesanan_id: o.id, untuk: t.jenis, untuk_id: t.id, bintang: x.d.bintang, label: x.d.label, komentar: x.kartu.querySelector('[data-komentar]').value, foto: x.d.foto }).then(function () { UI.toast('Terima kasih atas ulasanmu!', 'ok'); ctx.muatUlang(); }, UI.galat); }); });
  });
} });

/* ---------- Metode bayar, refund & voucher ---------- */
Router.daftar('/akun/pembayaran', { judul: 'Pembayaran', polos: true, peran: ['pelanggan'], render: function (ctx) {
  return Promise.all([Q('refund.saya', {}, { ttl: 0 }), Q('voucher.saya', {})]).then(function (r) {
    ctx.el.innerHTML = kepala('Pembayaran & refund', { balik: '/akun' }) + '<div class="isi"><div class="kartu"><h3>Metode yang didukung</h3>' + METODE.map(function (m) { return '<div class="baris"><span class="avatar" style="background:var(--mint-soft);color:var(--mint-tua)">' + ic(m[3], 's') + '</span><div class="tumbuh"><b class="kecil">' + m[1] + '</b><p class="mini abu">' + m[2] + '</p></div></div>'; }).join('') + '<p class="mini abu">Gaspol tidak memakai dompet atau top-up. Bayar per pesanan lewat penyedia berlisensi.</p></div>' +
      '<div class="kartu"><h3>Status refund</h3>' + (r[0].length ? r[0].map(function (x) { return '<div class="kolom" style="gap:4px"><div class="baris antara"><b class="kecil">' + rp(x.jumlah) + ' · ' + esc(x.pesanan_id) + '</b><span class="lencana ' + (x.status === 'Selesai' ? 'mint' : 'kuning') + '">' + x.status + '</span></div><span class="mini abu">' + esc(x.alasan) + ' · ' + tgl(x.dibuat) + '</span>' + (x.perlu_tujuan ? '<button class="btn btn-garis btn-mini" style="justify-self:start" data-aksi="tujuan" data-id="' + x.id + '">Isi rekening tujuan refund</button>' : '') + '</div>'; }).join('<div class="pemisah"></div>') : '<p class="kecil abu">Belum ada refund.</p>') + '</div>' +
      '<div class="kartu"><h3>Voucher</h3>' + (r[1].length ? r[1].map(function (v) { return '<div class="baris antara"><div><b class="kecil">' + esc(v.kode) + '</b><p class="mini abu">' + esc(v.sumber) + ' · s.d. ' + tgl(v.kedaluwarsa) + '</p></div><b class="harga">' + rp(v.nilai) + '</b></div>'; }).join('') : '<p class="kecil abu">Belum ada voucher.</p>') + '</div></div>';
    ctx.aksi('tujuan', function (b) { UI.formulir('Rekening tujuan refund', [{ n: 'jenis', l: 'Jenis', t: 'select', o: ['Bank', 'E-wallet'] }, { n: 'bank', l: 'Nama bank / e-wallet' }, { n: 'no', l: 'Nomor', wajib: true }, { n: 'nama', l: 'Nama pemilik', wajib: true }], { ket: 'Metode bayar asal tidak bisa menerima refund (mis. QRIS lewat batas waktu), jadi dana dikirim lewat transfer.' })
      .then(function (v) { if (v) T('refund.tujuan', { id: b.dataset.id, jenis: v.jenis + ' ' + v.bank, no: v.no, nama: v.nama }).then(function () { UI.toast('Tersimpan.', 'ok'); ctx.muatUlang(); }, UI.galat); }); });
  });
} });

/* ---------- Gaspol Jalan ---------- */
Router.daftar('/jalan', { judul: 'Gaspol Jalan', polos: true, aksiBawah: true, peran: ['pelanggan'], tanpaSegar: true, alih: function () { if (!Sesi.bisaPesan('jalan')) return '/layanan/jalan'; }, render: function (ctx) {
  var me = Sesi.me, st = HST.jalan = HST.jalan || { jemput: me.lat ? { lat: me.lat, lng: me.lng, alamat: me.alamat || 'Lokasi saya' } : null, tujuan: null, armada: 'motor', metode: 'qris' };
  var siap = st.jemput && st.tujuan;
  return (siap ? T('pesan.estimasi', { layanan: 'jalan', jemput: st.jemput, tujuan: st.tujuan, armada: st.armada }, { diam: true }) : Promise.resolve(null)).then(function (h) {
    if (h && st.metode === 'cod' && !h.cod_boleh) st.metode = 'qris';
    ctx.el.innerHTML = '<div style="position:relative"><div id="petaJalan" class="peta besar"></div><button class="hdr-tombol" style="position:absolute;top:calc(12px + env(safe-area-inset-top));left:12px;z-index:500;background:var(--permukaan);box-shadow:var(--bayang)" onclick="Router.kembali(\'/\')" aria-label="Kembali">' + ic('kembali') + '</button></div>' +
      '<div class="isi" style="margin-top:-24px;position:relative;z-index:2"><div class="kartu"><button class="opsi" style="border:0" data-aksi="titik" data-t="jemput"><span class="avatar" style="width:28px;height:28px;background:var(--mint)"></span><span class="tumbuh"><span class="mini abu">Titik jemput</span><br><b>' + esc(st.jemput ? st.jemput.alamat : 'Pilih titik jemput') + '</b></span>' + ic('pensil', 's') + '</button><div class="pemisah"></div>' +
      '<button class="opsi" style="border:0" data-aksi="titik" data-t="tujuan"><span class="avatar" style="width:28px;height:28px;background:var(--ungu)"></span><span class="tumbuh"><span class="mini abu">Tujuan</span><br><b>' + esc(st.tujuan ? st.tujuan.alamat : 'Mau ke mana?') + '</b></span>' + (h ? '<span class="lencana">' + h.menit + ' mnt</span>' : ic('pensil', 's')) + '</button></div>' +
      (h ? '<div class="sek-judul"><h3>Pilih armada</h3><span class="kecil abu">Jarak ' + angka(h.jarak, 1) + ' km</span></div><div class="grid2">' + [['motor', 'Motor', 'Rider Gaspol', 'motor'], ['mobil', 'Mobil', 'Driver Gaspol', 'mobil']].map(function (a) { return '<button class="kartu klik' + (st.armada === a[0] ? ' mint' : '') + '" style="border:2px solid ' + (st.armada === a[0] ? 'var(--mint-tua)' : 'transparent') + ';text-align:left" data-aksi="armada" data-a="' + a[0] + '"><span class="avatar">' + ic(a[3]) + '</span><b>' + a[1] + '</b><span class="mini abu">' + a[2] + '</span><b class="harga">' + rp(h.pilihan[a[0]]) + '</b></button>'; }).join('') + '</div>' +
        '<div class="kartu"><h3>Metode pembayaran</h3>' + opsiMetode(st.metode, h) + '</div>' + rincianBiaya(h, 'jalan') : '<div class="peringatan info">' + ic('info', 's') + '<span>Tentukan titik jemput dan tujuan di peta untuk melihat estimasi tarif.</span></div>') +
      '<div class="peringatan ok">' + ic('perisai', 's') + '<span>Perjalanan aman: driver terverifikasi wajah harian, SIM/STNK/plat diverifikasi admin, tombol SOS & bagikan perjalanan tersedia. Tidak ada hadiah untuk kecepatan.</span></div></div>' +
      '<div class="aksi-bawah"><button class="btn btn-utama btn-penuh" data-aksi="pesan"' + (h ? '' : ' disabled') + '>Pesan sekarang ' + ic('panah', 's') + '</button></div>';
    ctx.nanti(function () { var t = []; if (st.jemput) t.push({ lat: st.jemput.lat, lng: st.jemput.lng, ikon: 'pin', warna: '#006B58', label: 'Jemput' }); if (st.tujuan) t.push({ lat: st.tujuan.lat, lng: st.tujuan.lng, ikon: 'bendera', warna: '#5C4FB5', label: 'Tujuan' }); var w = Sesi.wilayah(); Peta.tampil('petaJalan', { titik: t, garis: true, pusat: t[0] || { lat: w.lat, lng: w.lng } }); });
    ctx.aksi('titik', function (b) { var k = b.dataset.t; Peta.pilih({ judul: k === 'jemput' ? 'Titik jemput' : 'Tujuan', awal: st[k] || st.jemput, minta_alamat: true }).then(function (t) { if (t) { st[k] = t; ctx.muatUlang(); } }); });
    ctx.aksi('armada', function (b) { st.armada = b.dataset.a; ctx.muatUlang(); });
    ctx.aksi('metode', function (b) { st.metode = b.dataset.m; ctx.muatUlang(); });
    ctx.aksi('pesan', function (b) { UI.sibuk(b, function () { return T('pesan.buat', { layanan: 'jalan', jemput: st.jemput, tujuan: st.tujuan, armada: st.armada, metode: st.metode }).then(function (r) { delete HST.jalan; Sesi.muatBoot(true); Router.ke(r.bayar ? '/bayar/' + r.bayar.id + '?pesanan=' + r.id : '/pesanan/' + r.id, true); }, UI.galat); }); });
  });
} });

/* ---------- Gaspol Bantu ---------- */
Router.daftar('/bantu', { judul: 'Gaspol Bantu', polos: true, aksiBawah: true, peran: ['pelanggan'], tanpaSegar: true, alih: function () { if (!Sesi.bisaPesan('bantu')) return '/layanan/bantu'; }, render: function (ctx) {
  var me = Sesi.me, kat = (Sesi.info || {}).kategori_bantu || [], t = ((Sesi.info || {}).tarif || {}).bantu || {};
  var st = HST.bantu = HST.bantu || { kategori_id: (kat[0] || {}).id, deskripsi: '', lokasi: me.lat ? { lat: me.lat, lng: me.lng, alamat: me.alamat } : null, waktu: 'sekarang', jadwal: '', durasi: 60, helper_n: 1, mendesak: false, metode: 'qris', foto: '' };
  var payload = function () { return { layanan: 'bantu', kategori_id: st.kategori_id, deskripsi: st.deskripsi, lokasi: st.lokasi, waktu: st.waktu === 'jadwal' && st.jadwal ? new Date(st.jadwal).getTime() : 0, durasi_menit: st.durasi, helper_n: st.helper_n, mendesak: st.mendesak, metode: st.metode, foto: st.foto }; };
  return (st.lokasi ? T('pesan.estimasi', payload(), { diam: true }) : Promise.resolve(null)).then(function (h) {
    if (h && st.metode === 'cod' && !h.cod_boleh) st.metode = 'qris';
    ctx.el.innerHTML = kepala('Gaspol Bantu', { balik: '/', kanan: '<button class="hdr-tombol" data-aksi="larangan" aria-label="Bantuan yang dilarang">' + ic('info') + '</button>' }) + '<div class="isi">' +
      '<div class="sek-judul"><h3>Pilih kategori bantuan</h3><span class="lencana mint">Per jam / menit</span></div><div class="grid2">' + kat.map(function (k) { var on = st.kategori_id === k.id; return '<button class="kartu rapat klik" style="text-align:left;border:2px solid ' + (on ? 'var(--mint-tua)' : 'transparent') + (on ? ';background:var(--mint-soft)' : '') + '" data-aksi="kat" data-id="' + k.id + '"><span class="avatar" style="background:var(--biru-soft);color:var(--biru)">' + ic(k.ikon || 'tangan', 's') + '</span><b class="kecil">' + esc(k.nama) + '</b><span class="mini abu">' + rp(k.tarif_jam) + '/jam</span></button>'; }).join('') + '</div>' +
      '<div class="kartu"><div class="fld"><label>Detail kebutuhan</label><textarea data-desk placeholder="Jelaskan bantuan yang kamu butuhkan…">' + esc(st.deskripsi) + '</textarea></div><button class="btn btn-garis btn-kecil" data-aksi="foto">' + ic('kamera', 's') + (st.foto ? ' Foto terpilih ✓' : ' Unggah foto pendukung (opsional)') + '</button></div>' +
      '<div class="kartu"><div class="baris"><span class="avatar" style="background:var(--koral-soft);color:var(--koral-tua)">' + ic('pin', 's') + '</span><div class="tumbuh"><span class="mini abu">Lokasi bantuan</span><b class="kecil">' + esc(st.lokasi ? st.lokasi.alamat || 'Pin terpasang' : 'Tandai di peta') + '</b></div><button class="btn btn-garis btn-kecil" data-aksi="lokasi">Ubah</button></div>' +
      '<span class="kecil tebal abu-2">Waktu bantuan</span><div class="seg"><button class="' + (st.waktu === 'sekarang' ? 'aktif' : '') + '" data-aksi="waktu" data-w="sekarang">' + ic('petir', 'xs') + ' Sekarang</button><button class="' + (st.waktu === 'jadwal' ? 'aktif' : '') + '" data-aksi="waktu" data-w="jadwal">' + ic('jam', 'xs') + ' Terjadwal</button></div>' +
      (st.waktu === 'jadwal' ? '<input class="inp" type="datetime-local" data-jadwal value="' + esc(st.jadwal) + '">' : '') + '</div>' +
      '<div class="kartu"><span class="kecil tebal abu-2">Estimasi durasi</span><div class="baris bungkus">' + [[30, '30 menit'], [60, '1 jam'], [120, '2 jam'], [180, '3 jam']].map(function (d) { return '<button class="chip' + (st.durasi === d[0] ? ' aktif' : '') + '" data-aksi="durasi" data-d="' + d[0] + '">' + d[1] + '</button>'; }).join('') + '<button class="chip" data-aksi="kustom">Kustom</button></div>' +
      '<div class="baris antara"><div><b class="kecil">Jumlah helper</b><p class="mini abu">Sesuaikan dengan beban kerja</p></div><div class="stepper"><button data-aksi="n" data-d="-1" aria-label="Kurangi">' + ic('minus', 's') + '</button><b>' + st.helper_n + '</b><button class="plus" data-aksi="n" data-d="1" aria-label="Tambah">' + ic('plus', 's') + '</button></div></div>' +
      '<label class="cek" style="padding:0"><span class="tumbuh"><b class="kecil">Mendesak</b><br><span class="mini abu">+' + (t.mendesak_persen || 20) + '% tarif jasa</span></span><span class="saklar"><input type="checkbox" data-mendesak' + (st.mendesak ? ' checked' : '') + '><span></span></span></label></div>' +
      (h ? '<div class="kartu"><h3>Metode pembayaran</h3>' + opsiMetode(st.metode, h) + '</div>' + rincianBiaya(h, 'bantu') + '<div class="peringatan info">' + ic('info', 's') + '<span>Biaya akhir dihitung dari waktu nyata (minimal ' + (t.durasi_min || 30) + ' menit, lalu per ' + (t.blok_menit || 15) + ' menit). Selisih dikembalikan atau ditagih lewat tautan pembayaran.' + (h.malam ? ' Termasuk tarif malam.' : '') + '</span></div>' : '<div class="peringatan">' + ic('pin', 's') + '<span>Tandai lokasi untuk melihat estimasi biaya.</span></div>') +
      '</div><div class="aksi-bawah"><button class="btn btn-utama btn-penuh" data-aksi="pesan"' + (h ? '' : ' disabled') + '>Cari helper sekarang ' + ic('panah', 's') + '</button></div>';
    var simpanTeks = function () { var d = ctx.el.querySelector('[data-desk]'); if (d) st.deskripsi = d.value; var j = ctx.el.querySelector('[data-jadwal]'); if (j) st.jadwal = j.value; };
    ctx.on('change', '[data-mendesak]', function (el) { st.mendesak = el.checked; simpanTeks(); ctx.muatUlang(); });
    ctx.on('change', '[data-jadwal]', function () { simpanTeks(); ctx.muatUlang(); });
    ctx.aksi('kat', function (b) { simpanTeks(); st.kategori_id = b.dataset.id; ctx.muatUlang(); });
    ctx.aksi('waktu', function (b) { simpanTeks(); st.waktu = b.dataset.w; ctx.muatUlang(); });
    ctx.aksi('durasi', function (b) { simpanTeks(); st.durasi = +b.dataset.d; ctx.muatUlang(); });
    ctx.aksi('kustom', function () { simpanTeks(); UI.formulir('Durasi kustom', [{ n: 'menit', l: 'Menit', t: 'number', v: st.durasi, min: 30, step: 15, wajib: true }]).then(function (v) { if (v) { st.durasi = Math.max(30, Number(v.menit)); ctx.muatUlang(); } }); });
    ctx.aksi('n', function (b) { simpanTeks(); st.helper_n = Math.max(1, Math.min(t.helper_maks || 3, st.helper_n + Number(b.dataset.d))); ctx.muatUlang(); });
    ctx.aksi('metode', function (b) { simpanTeks(); st.metode = b.dataset.m; ctx.muatUlang(); });
    ctx.aksi('foto', function () { simpanTeks(); pilihFoto().then(function (f) { if (f) { st.foto = f; ctx.muatUlang(); } }); });
    ctx.aksi('lokasi', function () { simpanTeks(); Peta.pilih({ judul: 'Lokasi bantuan', awal: st.lokasi, minta_alamat: true }).then(function (x) { if (x) { st.lokasi = x; ctx.muatUlang(); } }); });
    ctx.aksi('larangan', function () { UI.sheet('<h2>Bantuan yang dilarang</h2><p class="kecil">Kegiatan ilegal atau berbahaya, kekerasan, penagihan utang, menguntit/memata-matai orang, membawa barang terlarang, perawatan medis, mengasuh anak, dan pekerjaan berisiko yang butuh keahlian berlisensi (listrik, ketinggian, konstruksi).</p><p class="kecil">Helper berhak menolak atau menghentikan pekerjaan yang tidak aman dengan melapor dan melampirkan foto.</p><button class="btn btn-utama" data-tutup>Mengerti</button>'); });
    ctx.aksi('pesan', function (b) { simpanTeks(); if (!st.deskripsi.trim()) { UI.toast('Tulis detail kebutuhan dulu.', 'galat'); return; }
      UI.sibuk(b, function () { return T('pesan.buat', payload()).then(function (r) { delete HST.bantu; Sesi.muatBoot(true); Router.ke(r.bayar ? '/bayar/' + r.bayar.id + '?pesanan=' + r.id : '/pesanan/' + r.id, true); }, UI.galat); }); });
  });
} });
