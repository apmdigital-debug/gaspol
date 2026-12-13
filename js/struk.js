/* =====================================================================
 * struk.js — Struk pelanggan, Nota mitra, Resi kurir (skill gas-struk-resi-printer)
 * Render di perangkat (0 kuota server). Satu hasil render dipakai untuk:
 * pratinjau HTML · ESC/POS (Web Bluetooth / RawBT) · cetak browser · teks WA · PNG.
 * Bahasa templat: [C][L][R][B][2][H][LR]kiri||kanan [-][=][BOX] [QR]isi [BAR]isi [FEED][CUT] // komentar
 * Variabel {{KUNCI|rp|angka|kapital|kecil|tgl|jam|kosong0}}, blok {{#ITEM}}…{{/ITEM}}, syarat {{?K}}…{{/K}}.
 * QR mengarah ke #/verif/<kode> (kode ber-HMAC dari server) untuk cek keaslian.
 * ===================================================================== */
var Struk = (function () {
  'use strict';
  var TEMPLAT = {
    STRUK: [
      '// Struk pelanggan Gaspol',
      '[C][B][2]{{APP}}',
      '[C]{{LAYANAN}}',
      '[=]',
      '[LR]No. pesanan||{{NOTA}}',
      '[LR]Tanggal||{{TANGGAL}} {{JAM}}',
      '[LR]Pelanggan||{{PELANGGAN}}',
      '{{?MITRA}}[LR]{{SEBUTAN}}||{{MITRA}}{{/MITRA}}',
      '{{?PLAT}}[LR]Plat||{{PLAT}}{{/PLAT}}',
      '[-]',
      '{{#ITEM}}',
      '[L]{{NAMA}}',
      '[LR]  {{KET}}||{{SUB|rp}}',
      '{{/ITEM}}',
      '[-]',
      '{{#RINCIAN}}',
      '[LR]{{LABEL}}||{{NILAI|rp}}',
      '{{/RINCIAN}}',
      '[=]',
      '[B][LR]TOTAL||{{TOTAL|rp}}',
      '[LR]Pembayaran||{{METODE}}',
      '[C][BOX] {{STATUS}} ',
      '{{?ALAMAT}}[L]Antar ke: {{ALAMAT}}{{/ALAMAT}}',
      '{{?CETAK_KE}}[C]{{CETAK_KE}}{{/CETAK_KE}}',
      '[FEED]',
      '[C][QR]',
      '[C]Pindai untuk cek keaslian',
      '[C]Terima kasih, Sobat Gaspol!',
      '[CUT]'
    ].join('\n'),
    NOTA: [
      '// Nota usaha (mitra) — boleh diubah sesuai kebutuhan warung',
      '[C][B][2]{{USAHA}}',
      '{{?USAHA_ALAMAT}}[C]{{USAHA_ALAMAT}}{{/USAHA_ALAMAT}}',
      '{{?USAHA_HP}}[C]WA {{USAHA_HP}}{{/USAHA_HP}}',
      '[=]',
      '[LR]Pesanan||{{NOTA}}',
      '[LR]Tanggal||{{TANGGAL}} {{JAM}}',
      '{{?MITRA}}[LR]Diambil oleh||{{MITRA}}{{/MITRA}}',
      '[-]',
      '{{#ITEM}}',
      '[L]{{NAMA}}',
      '[LR]  {{KET}}||{{SUB|rp}}',
      '{{/ITEM}}',
      '[-]',
      '[B][LR]JUMLAH||{{SUBTOTAL|rp}}',
      '[L]{{PEMBAYARAN}}',
      '{{?CATATAN}}[L]Catatan: {{CATATAN}}{{/CATATAN}}',
      '[FEED]',
      '[C][QR]',
      '[C]Lewat aplikasi {{APP}}',
      '[CUT]'
    ].join('\n'),
    RESI: [
      '// Resi pengantaran (Rider/Driver/Helper)',
      '[C][B][2]{{APP}}',
      '[C][B]RESI {{LAYANAN|kapital}}',
      '[=]',
      '[C][BAR]{{NOTA}}',
      '[LR]Tanggal||{{TANGGAL}} {{JAM}}',
      '[-]',
      '[B]PENERIMA',
      '[L]{{PENERIMA}}{{?HP}} ({{HP}}){{/HP}}',
      '[L]{{ALAMAT}}',
      '{{?CATATAN_ALAMAT}}[L]Patokan: {{CATATAN_ALAMAT}}{{/CATATAN_ALAMAT}}',
      '[-]',
      '[B]ASAL',
      '[L]{{ASAL}}',
      '[-]',
      '{{#ITEM}}',
      '[LR]{{NAMA}}||{{KET}}',
      '{{/ITEM}}',
      '[-]',
      '[LR]Pengantar||{{MITRA}}',
      '{{?PLAT}}[LR]Plat||{{PLAT}}{{/PLAT}}',
      '[LR]Pembayaran||{{METODE}}',
      '{{?TAGIH}}[C][BOX] TAGIH TUNAI {{TAGIH|rp}} {{/TAGIH}}',
      '{{^TAGIH}}[C][BOX] SUDAH DIBAYAR {{/TAGIH}}',
      '[FEED]',
      '[C][QR]',
      '[CUT]'
    ].join('\n')
  };
  var NAMA_LAY = { belanja: 'Gaspol Belanja', makan: 'Gaspol Makan', jalan: 'Gaspol Jalan', bantu: 'Gaspol Bantu' };

  /* ---------- Preferensi printer (per perangkat) ---------- */
  function pref() { var p = {}; try { p = JSON.parse(localStorage.getItem('gp_printer') || '{}'); } catch (e) { } return Object.assign({ lebar: 58, metode: 'browser', rangkap: 1, hemat: false, potong: true, nama: '' }, p); }
  function simpanPref(p) { try { localStorage.setItem('gp_printer', JSON.stringify(p)); } catch (e) { } }
  function kolom(lebar) { return Number(lebar) === 80 ? 48 : 32; }

  /* ---------- Mesin templat ---------- */
  function ubah(v, mod) {
    switch (mod) {
      case 'rp': return v === '' || v == null ? '' : rp(v);
      case 'angka': return v === '' || v == null ? '' : angka(v);
      case 'kapital': return String(v == null ? '' : v).toUpperCase();
      case 'kecil': return String(v == null ? '' : v).toLowerCase();
      case 'tgl': return v ? tgl(v) : '';
      case 'jam': return v ? jam(v) : '';
      case 'kosong0': return Number(v) === 0 ? '' : v;
      default: return v;
    }
  }
  function benar(v) { return Array.isArray(v) ? v.length > 0 : !(v === '' || v == null || v === false || v === 0 || v === '0'); }
  function isiTeks(tpl, data) {
    tpl = String(tpl || '').replace(/\r/g, '');
    tpl = tpl.replace(/\{\{#(\w+)\}\}\n?([\s\S]*?)\{\{\/\1\}\}\n?/g, function (_, k, isi) {
      return (Array.isArray(data[k]) ? data[k] : []).map(function (x) { return isiTeks(isi, Object.assign({}, data, x)); }).join('');
    });
    tpl = tpl.replace(/\{\{([?^])(\w+)\}\}([\s\S]*?)\{\{\/\2\}\}(\n?)/g, function (_, t, k, isi, nl) { var b = benar(data[k]); return (t === '?' ? b : !b) ? isi + nl : ''; });
    return tpl.replace(/\{\{(\w+)((?:\|[\w:]+)*)\}\}/g, function (_, k, mods) {
      var v = data[k] == null ? '' : data[k];
      (mods ? mods.slice(1).split('|') : []).forEach(function (m) { v = ubah(v, m); });
      return String(v);
    });
  }
  function bungkus(s, w) {
    s = String(s || ''); if (s.length <= w) return [s];
    var out = [], kini = '';
    s.split(/(\s+)/).forEach(function (kata) {
      if (/^\s+$/.test(kata)) { if (kini) kini += ' '; return; }
      while (kata.length > w) { if (kini) { out.push(kini.trimEnd()); kini = ''; } out.push(kata.slice(0, w)); kata = kata.slice(w); }
      if ((kini + kata).length > w) { out.push(kini.trimEnd()); kini = kata; } else kini += kata;
    });
    if (kini.trim()) out.push(kini.trimEnd());
    return out.length ? out : [''];
  }
  function ratakan(s, w, r) { s = s.slice(0, w); var sisa = w - s.length; return r === 'C' ? ' '.repeat(Math.floor(sisa / 2)) + s : r === 'R' ? ' '.repeat(sisa) + s : s; }
  /* Teks templat → baris siap cetak */
  function render(tpl, data, kol, opsi) {
    opsi = opsi || {}; var out = [];
    isiTeks(tpl, data).split('\n').forEach(function (line) {
      if (/^\s*\/\//.test(line)) return;
      var d = { r: 'L', b: false, z: '', box: false, lr: false }, jenis = 'teks', m;
      while ((m = line.match(/^\[(C|L|R|B|2|H|LR|BOX|-|=|QR|BAR|FEED|CUT|LOGO)\]/))) {
        var t = m[1]; line = line.slice(m[0].length);
        if (t === 'C' || t === 'L' || t === 'R') d.r = t; else if (t === 'B') d.b = true; else if (t === '2' || t === 'H') d.z = t; else if (t === 'LR') d.lr = true; else if (t === 'BOX') d.box = true;
        else jenis = t;
      }
      var w = d.z === '2' ? Math.floor(kol / 2) : kol;
      if (jenis === '-' || jenis === '=') { out.push({ j: 'teks', s: (opsi.hemat || jenis === '-' ? '-' : '=').repeat(kol), r: 'L', b: false, z: '' }); return; }
      if (jenis === 'FEED') { if (!opsi.hemat) out.push({ j: 'teks', s: '', r: 'L', b: false, z: '' }); return; }
      if (jenis === 'CUT') { out.push({ j: 'potong' }); return; }
      if (jenis === 'LOGO') return;
      if (jenis === 'QR') { out.push({ j: 'qr', isi: line.trim() || data.URL_VERIFIKASI || '', r: d.r }); return; }
      if (jenis === 'BAR') { var v = line.trim(); if (v) out.push({ j: 'bar', isi: v.replace(/[^\x20-\x7e]/g, ''), r: d.r }); return; }
      if (!line.trim() && opsi.hemat) return;
      if (d.box) { var tb = line.slice(0, w), sisa = w - tb.length, kiri = d.r === 'C' ? Math.floor(sisa / 2) : d.r === 'R' ? sisa : 0; out.push({ j: 'teks', s: ' '.repeat(kiri) + tb, kotak: [kiri, kiri + tb.length], r: 'L', b: true, z: d.z }); return; }
      if (d.lr) {
        var bag = line.split('||'), ka = (bag[0] || '').trimEnd(), kn = (bag.slice(1).join('||') || '').trim();
        if (ka.length + kn.length + 1 <= w) { out.push({ j: 'teks', s: ka + ' '.repeat(w - ka.length - kn.length) + kn, r: 'L', b: d.b, z: d.z }); return; }
        var bk = bungkus(ka, w), akhir = bk.pop();
        bk.forEach(function (x) { out.push({ j: 'teks', s: x, r: 'L', b: d.b, z: d.z }); });
        if (akhir.length + kn.length + 1 <= w) out.push({ j: 'teks', s: akhir + ' '.repeat(w - akhir.length - kn.length) + kn, r: 'L', b: d.b, z: d.z });
        else { out.push({ j: 'teks', s: akhir, r: 'L', b: d.b, z: d.z }); out.push({ j: 'teks', s: ratakan(kn, w, 'R'), r: 'L', b: d.b, z: d.z }); }
        return;
      }
      bungkus(line, w).forEach(function (x) { out.push({ j: 'teks', s: ratakan(x, w, d.r), r: 'L', b: d.b, z: d.z }); });
    });
    while (out.length && out[out.length - 1].j === 'teks' && !out[out.length - 1].s.trim()) out.pop();
    return out;
  }

  /* ---------- QR (vendor/qrcode.js, dimuat saat perlu) ---------- */
  function muatQr() { return window.qrcode ? Promise.resolve(window.qrcode) : muatSkrip('vendor/qrcode.js').then(function () { return window.qrcode; }); }
  function matriksQr(teks) { var q = window.qrcode(0, 'M'); q.addData(String(teks)); q.make(); return q; }
  function svgQr(q, ukuran) {
    var n = q.getModuleCount(), tepi = 4, s = n + tepi * 2, d = '';
    for (var r = 0; r < n; r++) for (var c = 0; c < n; c++) if (q.isDark(r, c)) d += 'M' + (c + tepi) + ' ' + (r + tepi) + 'h1v1h-1z';
    return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + s + ' ' + s + '" width="' + ukuran + '" height="' + ukuran + '" shape-rendering="crispEdges" role="img" aria-label="Kode QR"><rect width="' + s + '" height="' + s + '" fill="#fff"/><path d="' + d + '" fill="#000"/></svg>';
  }
  function qr(el, teks, ukuran) {
    if (!el) return Promise.resolve();
    return muatQr().then(function () { el.innerHTML = svgQr(matriksQr(teks), ukuran || 160); }, function () { el.innerHTML = '<div style="border:2px dashed #999;padding:12px;font-size:11px;word-break:break-all;max-width:' + (ukuran || 160) + 'px;margin:0 auto">' + esc(teks) + '</div>'; });
  }

  /* ---------- Barcode Code128-B (tanpa pustaka) ---------- */
  var C128 = ('212222 222122 222221 121223 121322 131222 122213 122312 132212 221213 221312 231212 112232 122132 122231 113222 123122 123221 223211 221132 221231 213212 223112 312131 311222 321122 321221 312212 322112 322211 212123 212321 232121 111323 131123 131321 112313 132113 132311 211313 231113 231311 112133 112331 132131 113123 113321 133121 313121 211331 231131 213113 213311 213131 311123 311321 331121 312113 312311 332111 314111 221411 431111 111224 111422 121124 121421 141122 141221 112214 112412 122114 122411 142112 142211 241211 221114 413111 241112 134111 111242 121142 121241 114212 124112 124211 411212 421112 421211 212141 214121 412121 111143 111341 131141 114113 114311 411113 411311 113141 114131 311141 411131 211412 211214 211232 2331112').split(' ');
  function lebarCode128(teks) {
    var kode = [104], cek = 104;
    String(teks).split('').forEach(function (ch, i) { var v = ch.charCodeAt(0) - 32; if (v < 0 || v > 94) v = 0; kode.push(v); cek += v * (i + 1); });
    kode.push(cek % 103); kode.push(106);
    var w = []; kode.forEach(function (k) { C128[k].split('').forEach(function (x) { w.push(+x); }); });
    return w;   // bergantian: garis, spasi, garis, …
  }
  function svgBar(teks, tinggi) {
    var w = lebarCode128(teks), total = w.reduce(function (a, b) { return a + b; }, 0) + 20, x = 10, d = '';
    w.forEach(function (lb, i) { if (i % 2 === 0) d += 'M' + x + ' 0h' + lb + 'v' + (tinggi || 40) + 'h-' + lb + 'z'; x += lb; });
    return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + total + ' ' + (tinggi || 40) + '" width="' + Math.min(total * 1.6, 260) + '" height="' + (tinggi || 40) + '" preserveAspectRatio="none" shape-rendering="crispEdges" role="img" aria-label="Barcode ' + esc(teks) + '"><rect width="' + total + '" height="' + (tinggi || 40) + '" fill="#fff"/><path d="' + d + '" fill="#000"/></svg>';
  }

  /* ---------- Keluaran: HTML, teks, ESC/POS, PNG ---------- */
  function html(baris, kol) {
    return baris.map(function (b) {
      if (b.j === 'potong') return '<div style="border-top:1px dashed #bbb;margin:6px -10px 4px;height:0" aria-hidden="true"></div>';
      if (b.j === 'qr') return '<div style="text-align:center" data-qr="' + esc(b.isi) + '"></div>';
      if (b.j === 'bar') return '<div style="text-align:center">' + svgBar(b.isi, 44) + '<div>' + esc(b.isi) + '</div></div>';
      var s = b.kotak ? esc(b.s.slice(0, b.kotak[0])) + '<span class="box">' + esc(b.s.slice(b.kotak[0], b.kotak[1])) + '</span>' + esc(b.s.slice(b.kotak[1])) : esc(b.s);
      var gaya = b.z === '2' ? ' style="font-size:200%;line-height:1.2"' : b.z === 'H' ? ' style="line-height:2.4"' : '';
      return '<div class="' + (b.b ? 'b' : '') + '"' + gaya + '>' + (b.z === 'H' ? '<span style="display:inline-block;transform:scaleY(2)">' + (s || '&nbsp;') + '</span>' : s || '&nbsp;') + '</div>';
    }).join('');
  }
  function teksPolos(baris) {
    return baris.map(function (b) { return b.j === 'qr' ? b.isi : b.j === 'bar' ? '#' + b.isi : b.j === 'potong' ? '' : b.s.trimEnd(); }).join('\n').replace(/\n{3,}/g, '\n\n').trim();
  }
  function ascii(s) {
    return String(s).normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[–—]/g, '-').replace(/[“”]/g, '"').replace(/[‘’]/g, "'").replace(/[•·]/g, '*').replace(/×/g, 'x').replace(/→/g, '>').replace(/[^\x0a\x20-\x7e]/g, '?');
  }
  function bytes(s) { var a = []; ascii(s).split('').forEach(function (c) { a.push(c.charCodeAt(0)); }); return a; }
  function escpos(baris, p) {
    var o = [0x1B, 0x40], kol = kolom(p.lebar), ada = false;
    baris.forEach(function (b) {
      if (b.j === 'teks') {
        o.push(0x1B, 0x61, 0, 0x1B, 0x45, b.b ? 1 : 0, 0x1D, 0x21, b.z === '2' ? 0x11 : b.z === 'H' ? 0x01 : 0x00);
        if (b.kotak) { o.push.apply(o, bytes(b.s.slice(0, b.kotak[0]))); o.push(0x1D, 0x42, 1); o.push.apply(o, bytes(b.s.slice(b.kotak[0], b.kotak[1]))); o.push(0x1D, 0x42, 0); o.push.apply(o, bytes(b.s.slice(b.kotak[1]))); }
        else o.push.apply(o, bytes(b.s));
        o.push(0x0A, 0x1D, 0x21, 0x00, 0x1B, 0x45, 0);
      } else if (b.j === 'qr') {
        var d = bytes(b.isi), n = d.length + 3;
        o.push(0x1B, 0x61, 1, 0x1D, 0x28, 0x6B, 4, 0, 0x31, 0x41, 0x32, 0, 0x1D, 0x28, 0x6B, 3, 0, 0x31, 0x43, kol > 40 ? 6 : 5, 0x1D, 0x28, 0x6B, 3, 0, 0x31, 0x45, 0x31,
          0x1D, 0x28, 0x6B, n & 0xff, n >> 8, 0x31, 0x50, 0x30);
        o.push.apply(o, d); o.push(0x1D, 0x28, 0x6B, 3, 0, 0x31, 0x51, 0x30, 0x0A, 0x1B, 0x61, 0);
      } else if (b.j === 'bar') {
        var v = bytes(b.isi).slice(0, 40);
        o.push(0x1B, 0x61, 1, 0x1D, 0x68, 64, 0x1D, 0x77, 2, 0x1D, 0x48, 2, 0x1D, 0x6B, 0x49, v.length + 2, 0x7B, 0x42); o.push.apply(o, v); o.push(0x0A, 0x1B, 0x61, 0);
      } else if (b.j === 'potong') { ada = true; o.push(0x1B, 0x64, p.hemat ? 2 : 4); if (p.potong) o.push(0x1D, 0x56, 0x42, 0x00); }
    });
    if (!ada) o.push(0x1B, 0x64, 3);
    var satu = o, semua = [];
    for (var i = 0; i < Math.min(3, Math.max(1, +p.rangkap || 1)); i++) semua = semua.concat(satu);
    return new Uint8Array(semua);
  }
  function png(baris, kol, nama) {
    return muatQr().catch(function () { }).then(function () {
      var cw = 10, lh = 19, pad = 16, W = kol * cw + pad * 2, tinggi = pad * 2;
      baris.forEach(function (b) { tinggi += b.j === 'qr' ? 190 : b.j === 'bar' ? 80 : b.j === 'potong' ? 10 : b.z === '2' ? lh * 2 : b.z === 'H' ? lh * 2 : lh; });
      var cv = document.createElement('canvas'); cv.width = W; cv.height = tinggi; var g = cv.getContext('2d');
      g.fillStyle = '#fff'; g.fillRect(0, 0, W, tinggi); g.fillStyle = '#000'; g.textBaseline = 'top'; var y = pad;
      baris.forEach(function (b) {
        if (b.j === 'potong') { g.fillStyle = '#bbb'; for (var x = 0; x < W; x += 8) g.fillRect(x, y + 4, 4, 1); g.fillStyle = '#000'; y += 10; return; }
        if (b.j === 'qr') { if (window.qrcode) { var q = matriksQr(b.isi), n = q.getModuleCount(), sel = Math.floor(170 / n), x0 = (W - n * sel) / 2; for (var r = 0; r < n; r++) for (var c = 0; c < n; c++) if (q.isDark(r, c)) g.fillRect(x0 + c * sel, y + 6 + r * sel, sel, sel); } y += 190; return; }
        if (b.j === 'bar') { var lw = lebarCode128(b.isi), tot = lw.reduce(function (a, z) { return a + z; }, 0), sk = Math.max(1, Math.floor((W - 2 * pad) / tot)), xb = (W - tot * sk) / 2; lw.forEach(function (z, i) { if (i % 2 === 0) g.fillRect(xb, y + 4, z * sk, 52); xb += z * sk; }); g.font = '14px monospace'; g.textAlign = 'center'; g.fillText(b.isi, W / 2, y + 60); g.textAlign = 'left'; y += 80; return; }
        var dobel = b.z === '2', fs = dobel ? 32 : 16;
        g.font = (b.b ? 'bold ' : '') + fs + 'px "Courier New", monospace';
        var lebarHuruf = dobel ? cw * 2 : cw;
        if (b.kotak) { g.fillRect(pad + b.kotak[0] * lebarHuruf - 2, y, (b.kotak[1] - b.kotak[0]) * lebarHuruf + 4, (dobel ? lh * 2 : lh)); }
        for (var i = 0; i < b.s.length; i++) { var dalam = b.kotak && i >= b.kotak[0] && i < b.kotak[1]; g.fillStyle = dalam ? '#fff' : '#000'; if (b.z === 'H') { g.save(); g.translate(pad + i * cw, y); g.scale(1, 2); g.fillText(b.s[i], 0, 0); g.restore(); } else g.fillText(b.s[i], pad + i * lebarHuruf, y + 1); }
        g.fillStyle = '#000'; y += dobel || b.z === 'H' ? lh * 2 : lh;
      });
      return new Promise(function (ok) { cv.toBlob(function (blob) { var a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = (nama || 'struk') + '.png'; document.body.appendChild(a); a.click(); setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 1500); ok(); }, 'image/png'); });
    });
  }

  /* ---------- Pengiriman ke printer ---------- */
  var SERVIS = ['000018f0-0000-1000-8000-00805f9b34fb', 'e7810a71-73ae-499d-8c15-faa9aef0c3f2', '49535343-fe7d-4ae5-8fa9-9fafd205e455', '0000ff00-0000-1000-8000-00805f9b34fb', '0000ffe0-0000-1000-8000-00805f9b34fb'];
  var BT = { dev: null, ch: null };
  function btSambung(paksaPilih) {
    if (!navigator.bluetooth) return Promise.reject(new Error('Browser ini belum mendukung Web Bluetooth. Pakai Chrome di Android/laptop, atau pilih RawBT.'));
    var pilih = !BT.dev || paksaPilih ? navigator.bluetooth.requestDevice({ acceptAllDevices: true, optionalServices: SERVIS }).then(function (d) { BT.dev = d; BT.ch = null; var p = pref(); p.nama = d.name || 'Printer'; simpanPref(p); return d; }) : Promise.resolve(BT.dev);
    return pilih.then(function (d) { return d.gatt.connected && BT.ch ? BT.ch : d.gatt.connect().then(function (srv) { return srv.getPrimaryServices(); }).then(function (svs) {
      return svs.reduce(function (pr, sv) { return pr.then(function (f) { return f || sv.getCharacteristics().then(function (cs) { return cs.filter(function (c) { return c.properties.write || c.properties.writeWithoutResponse; })[0] || null; }, function () { return null; }); }); }, Promise.resolve(null));
    }).then(function (c) { if (!c) throw new Error('Printer tersambung, tetapi jalur cetak tidak ditemukan. Coba RawBT.'); BT.ch = c; return c; }); });
  }
  function btKirim(data) {
    return btSambung(false).then(function (c) {
      var i = 0, ukuran = 180;
      function lanjut() { if (i >= data.length) return Promise.resolve(); var potong = data.slice(i, i + ukuran); i += ukuran;
        var tulis = c.properties.writeWithoutResponse && c.writeValueWithoutResponse ? c.writeValueWithoutResponse(potong) : c.writeValue(potong);
        return tulis.then(function () { return jeda(25); }).then(lanjut); }
      return lanjut();
    });
  }
  function rawbt(data) {
    var s = ''; for (var i = 0; i < data.length; i += 4096) s += String.fromCharCode.apply(null, Array.prototype.slice.call(data, i, i + 4096));
    location.href = 'intent:base64,' + btoa(s) + '#Intent;scheme=rawbt;package=ru.a402d.rawbtprinter;end;';
    return Promise.resolve();
  }
  function cetakBrowser(isiHtml, p) {
    var mm = Number(p.lebar) === 80 ? 80 : 58, lama = document.getElementById('cetak-area'); if (lama) lama.remove();
    var st = document.createElement('style'); st.id = 'gaya-cetak'; st.textContent = '@page{size:' + mm + 'mm auto;margin:0}@media print{#cetak-area{width:' + mm + 'mm;font-size:' + (mm === 80 ? 10.5 : 11) + 'px;padding:2mm;box-shadow:none}}';
    var a = document.createElement('div'); a.id = 'cetak-area'; a.className = 'struk-kertas'; a.style.cssText = 'position:fixed;left:-9999px;top:0'; a.innerHTML = isiHtml;
    document.head.appendChild(st); document.body.appendChild(a);
    return Promise.all(Array.prototype.map.call(a.querySelectorAll('[data-qr]'), function (q) { return qr(q, q.dataset.qr, mm === 80 ? 150 : 120); })).then(function () {
      var rangkap = Math.min(3, Math.max(1, +p.rangkap || 1)), satu = a.innerHTML; for (var i = 1; i < rangkap; i++) a.innerHTML += '<div style="page-break-before:always"></div>' + satu;
      a.style.cssText = ''; var bersih = function () { a.remove(); st.remove(); window.removeEventListener('afterprint', bersih); };
      window.addEventListener('afterprint', bersih); setTimeout(bersih, 60000); window.print();
    });
  }
  function cetak(baris, p) {
    if (p.metode === 'bluetooth') return btKirim(escpos(baris, p)).catch(function (e) { UI.toast(e.message + ' Beralih ke cetak browser.', 'galat'); return cetakBrowser(html(baris, kolom(p.lebar)), p); });
    if (p.metode === 'rawbt') return rawbt(escpos(baris, p));
    return cetakBrowser(html(baris, kolom(p.lebar)), p);
  }

  /* ---------- Kamus data dari pesanan ---------- */
  function urlVerif(kode) { var u = ((Sesi.info || {}).app_url || (location.origin + location.pathname)).replace(/#.*$/, ''); return u + '#/verif/' + kode; }
  function ket(i) { return i.mode === 'nominal' ? 'Nominal ' + rp(i.nominal) : i.mode === 'menu' ? i.qty + 'x' + ((i.opsi || []).length ? ' ' + i.opsi.map(function (x) { return x.nama || (x.pilihan || []).join('/'); }).join(', ') : '') : (i.aktual != null ? angka(i.aktual) : angka(i.takaran)) + ' ' + (i.satuan || '') + (i.qty > 1 ? ' x' + i.qty : ''); }
  function kamus(d, jenis) {
    var o = d.pesanan, me = Sesi.me || {}, k = o.kurir[0] || {}, items = o.items.filter(function (i) { return i.status !== 'habis'; });
    var ITEM = items.map(function (i) { return { NAMA: i.nama, KET: ket(i), QTY: i.qty, SUB: i.modal_aktual || i.modal }; });
    var RINCIAN = [];
    if (o.layanan === 'jalan') { ITEM = [{ NAMA: 'Perjalanan ' + (o.armada === 'mobil' ? 'mobil' : 'motor'), KET: angka(o.jarak, 1) + ' km', SUB: o.ongkir }]; }
    else if (o.layanan === 'bantu') { var bt = o.bantu || {}; ITEM = [{ NAMA: 'Jasa ' + (bt.kategori || 'bantuan'), KET: (bt.menit_tagih || bt.menit_estimasi || 0) + ' menit x ' + (bt.helper_n || 1) + ' helper', SUB: o.modal }]; RINCIAN.push({ LABEL: 'Biaya perjalanan', NILAI: o.ongkir }); }
    else RINCIAN.push({ LABEL: 'Ongkir', NILAI: o.ongkir });
    if (o.markup + o.biaya_layanan) RINCIAN.push({ LABEL: 'Biaya layanan', NILAI: o.markup + o.biaya_layanan });
    if (o.tambahan) RINCIAN.push({ LABEL: o.layanan === 'bantu' ? 'Biaya barang/tambahan' : 'Tambahan', NILAI: o.tambahan });
    if (o.diskon) RINCIAN.push({ LABEL: 'Diskon', NILAI: -o.diskon });
    var metode = { cod: 'Tunai (COD)', qris: 'QRIS', va: 'Virtual Account', ewallet: 'E-wallet' }[o.metode] || String(o.metode || '').toUpperCase();
    var base = { APP: d.app || 'Gaspol', LAYANAN: NAMA_LAY[o.layanan] || o.layanan, NOTA: o.id, TANGGAL: tgl(o.dibuat), JAM: jam(o.dibuat), ITEM: ITEM, RINCIAN: RINCIAN, TOTAL: o.total, METODE: metode,
      MITRA: k.nama || '', SEBUTAN: k.sebutan || 'Mitra', PLAT: k.plat || '', CATATAN: o.catatan || '', URL_VERIFIKASI: urlVerif(d.kode), CETAK_KE: d.cetak_ke ? 'Cetak ulang ke-' + (d.cetak_ke + 1) : '' };
    if (jenis === 'NOTA') {
      var us = d.usaha || {};
      return Object.assign(base, { USAHA: us.nama || base.APP, USAHA_ALAMAT: us.alamat || '', USAHA_HP: us.hp || '', SUBTOTAL: items.reduce(function (s, i) { return s + (i.modal_aktual || i.modal); }, 0),
        PEMBAYARAN: o.metode === 'cod' && o.layanan === 'belanja' ? 'Dibayar tunai oleh pengantar' : 'Masuk Buku Pendapatan Gaspol' });
    }
    if (jenis === 'RESI') {
      var pl = o.pelanggan || {}, asal = o.layanan === 'belanja' || o.layanan === 'makan' ? o.usaha.map(function (u) { return u.nama; }).join(', ') : o.jemput.alamat || '-';
      return Object.assign(base, { PENERIMA: pl.nama || '-', HP: pl.hp ? String(pl.hp).replace(/^(\d{4})\d+(\d{3})$/, '$1****$2') : '', ALAMAT: (o.layanan === 'bantu' ? o.jemput.alamat : o.tujuan.alamat) || '-', CATATAN_ALAMAT: o.tujuan.catatan || '', ASAL: asal,
        MITRA: me.nama || base.MITRA, PLAT: me.plat || base.PLAT, TAGIH: o.metode === 'cod' && o.status !== 'selesai' ? o.total : 0 });
    }
    return Object.assign(base, { PELANGGAN: (o.pelanggan || {}).nama || me.nama || '-', ALAMAT: o.layanan === 'belanja' || o.layanan === 'makan' ? o.tujuan.alamat || '' : '',
      STATUS: o.status === 'batal' ? 'DIBATALKAN' : o.status_bayar === 'Lunas' ? 'LUNAS' : o.status_bayar === 'Refund' ? 'DIKEMBALIKAN' : o.metode === 'cod' ? (o.status === 'selesai' ? 'LUNAS TUNAI' : 'BAYAR TUNAI') : 'BELUM LUNAS' });
  }

  /* ---------- Jendela pratinjau & cetak ---------- */
  var LABEL_METODE = { browser: 'Printer biasa / USB (dialog cetak)', bluetooth: 'Printer Bluetooth (langsung)', rawbt: 'Aplikasi RawBT (Android)' };
  function opsiMetode(m) { return Object.keys(LABEL_METODE).map(function (k) { return '<option value="' + k + '"' + (m === k ? ' selected' : '') + '>' + LABEL_METODE[k] + '</option>'; }).join(''); }
  function pratinjau(o) {
    var p = pref(), baris;
    var s = UI.sheet('<div class="baris antara"><h2>' + esc(o.judul || 'Pratinjau') + '</h2><div class="seg" style="width:auto"><button type="button" data-lb="58">58 mm</button><button type="button" data-lb="80">80 mm</button></div></div>' +
      '<div style="background:var(--permukaan-2);border-radius:var(--r);padding:14px;overflow:auto;max-height:50vh"><div class="struk-kertas" id="strukKertas"></div></div>' +
      '<div class="fld"><label for="strukMetode">Cara cetak</label><select id="strukMetode">' + opsiMetode(p.metode) + '</select></div>' +
      '<label class="cek" style="padding:0"><input type="checkbox" data-hemat' + (p.hemat ? ' checked' : '') + '> <span>Mode hemat kertas</span></label>' +
      '<div class="grid2"><button type="button" class="btn btn-utama" data-cetak>' + ic('printer', 's') + ' Cetak</button><a class="btn btn-garis" data-wa target="_blank" rel="noopener" href="#">' + ic('wa', 's') + ' Kirim WA</a><button type="button" class="btn btn-garis" data-salin>' + ic('salin', 's') + ' Salin teks</button><button type="button" class="btn btn-garis" data-png>' + ic('unduh', 's') + ' Simpan gambar</button></div>' +
      '<button type="button" class="btn btn-garis" data-tutup>Tutup</button>', { fokus: false });
    var kertas = s.el.querySelector('#strukKertas');
    function gambarUlang() {
      var kol = kolom(p.lebar); baris = render(o.tpl, o.data, kol, { hemat: p.hemat });
      kertas.style.width = 'calc(' + kol + 'ch + 22px)'; kertas.innerHTML = html(baris, kol);
      kertas.querySelectorAll('[data-qr]').forEach(function (q) { qr(q, q.dataset.qr, kol > 40 ? 150 : 124); });
      s.el.querySelectorAll('[data-lb]').forEach(function (b) { b.classList.toggle('aktif', Number(b.dataset.lb) === Number(p.lebar)); });
      var t = teksPolos(baris); s.el.querySelector('[data-wa]').href = o.wa ? waLink(o.wa, t) : 'https://wa.me/?text=' + encodeURIComponent(t);
    }
    gambarUlang();
    s.el.addEventListener('click', function (e) {
      var lb = e.target.closest('[data-lb]'); if (lb) { p.lebar = Number(lb.dataset.lb); simpanPref(p); gambarUlang(); return; }
      if (e.target.closest('[data-cetak]')) { var b = e.target.closest('[data-cetak]'); p.metode = s.el.querySelector('#strukMetode').value; simpanPref(p);
        UI.sibuk(b, function () { return cetak(baris, p).then(function () { if (o.id) T('struk.cetak', { id: o.id, jenis: o.jenis }, { diam: true }).catch(function () { }); if (p.metode !== 'browser') UI.toast('Dikirim ke printer.', 'ok'); }, UI.galat); }); }
      if (e.target.closest('[data-salin]')) salinTeks(teksPolos(baris));
      if (e.target.closest('[data-png]')) UI.sibuk(e.target.closest('[data-png]'), function () { return png(baris, kolom(p.lebar), (o.jenis || 'struk').toLowerCase() + '-' + (o.id || 'contoh')); });
    });
    s.el.querySelector('[data-hemat]').addEventListener('change', function () { p.hemat = this.checked; simpanPref(p); gambarUlang(); });
    return s;
  }
  function bukaPesanan(id, jenis) {
    jenis = jenis || 'STRUK';
    return T('struk.data', { id: id }).then(function (d) {
      var tpl = jenis === 'NOTA' ? (d.usaha && d.usaha.template) || TEMPLAT.NOTA : TEMPLAT[jenis];
      var data = kamus(d, jenis), wa = jenis === 'STRUK' ? '' : jenis === 'RESI' ? '' : '';
      return pratinjau({ judul: jenis === 'NOTA' ? 'Nota usaha' : jenis === 'RESI' ? 'Resi pengantaran' : 'Struk pesanan', tpl: tpl, data: data, id: id, jenis: jenis, wa: wa });
    }, UI.galat);
  }
  function contohData(usaha) {
    var now = Date.now();
    return { APP: (Sesi.info || {}).nama || 'Gaspol', LAYANAN: 'Gaspol Belanja', NOTA: 'GP-8123', TANGGAL: tgl(now), JAM: jam(now), USAHA: (usaha && usaha.nama) || 'Warung Contoh', USAHA_ALAMAT: (usaha && usaha.alamat) || 'Pasar Terong Blok B', USAHA_HP: (Sesi.me || {}).hp || '',
      ITEM: [{ NAMA: 'Cabai rawit', KET: '250 gram', SUB: 15000 }, { NAMA: 'Tomat', KET: '1 kg', SUB: 12000 }, { NAMA: 'Bawang merah', KET: 'Nominal Rp10.000', SUB: 10000 }],
      SUBTOTAL: 37000, MITRA: 'Budi Santoso', SEBUTAN: 'Rider Gaspol', PLAT: 'DD 4123 XY', PEMBAYARAN: 'Masuk Buku Pendapatan Gaspol', CATATAN: 'Pilih cabai yang merah', URL_VERIFIKASI: urlVerif('GP-8123.contoh'),
      RINCIAN: [{ LABEL: 'Ongkir', NILAI: 13000 }, { LABEL: 'Biaya layanan', NILAI: 4500 }], TOTAL: 54500, METODE: 'QRIS', STATUS: 'LUNAS', PELANGGAN: 'Alia', ALAMAT: 'Jl. Pettarani No. 12', PENERIMA: 'Alia', ASAL: 'Warung Sayur Berkah' };
  }

  /* ---------- Form setelan printer (halaman Usaha / Akun) ---------- */
  function formPrinter() {
    var p = pref();
    return '<div class="kolom" data-form-printer><div class="fld"><label>Lebar kertas</label><div class="seg"><button type="button" data-pr-lebar="58" class="' + (p.lebar == 58 ? 'aktif' : '') + '">58 mm (32 huruf)</button><button type="button" data-pr-lebar="80" class="' + (p.lebar == 80 ? 'aktif' : '') + '">80 mm (48 huruf)</button></div></div>' +
      '<div class="fld"><label for="prMetode">Cara cetak bawaan</label><select id="prMetode" data-pr="metode">' + opsiMetode(p.metode) + '</select><small>Bluetooth langsung: Chrome Android/laptop. RawBT: aplikasi gratis di Play Store untuk printer Bluetooth lama.</small></div>' +
      '<div class="fld"><label for="prRangkap">Jumlah rangkap</label><select id="prRangkap" data-pr="rangkap"><option value="1"' + (p.rangkap == 1 ? ' selected' : '') + '>1</option><option value="2"' + (p.rangkap == 2 ? ' selected' : '') + '>2</option><option value="3"' + (p.rangkap == 3 ? ' selected' : '') + '>3</option></select></div>' +
      '<label class="cek"><input type="checkbox" data-pr="hemat"' + (p.hemat ? ' checked' : '') + '> <span>Mode hemat kertas</span></label><label class="cek"><input type="checkbox" data-pr="potong"' + (p.potong ? ' checked' : '') + '> <span>Potong kertas otomatis (bila printer mendukung)</span></label>' +
      '<div class="grid2"><button type="button" class="btn btn-garis btn-kecil" data-pr-aksi="sambung">' + ic('printer', 's') + ' Pilih printer Bluetooth</button><button type="button" class="btn btn-garis btn-kecil" data-pr-aksi="uji">Cetak uji</button></div><span class="mini abu" data-pr-status>' + (p.nama ? 'Printer terakhir: ' + esc(p.nama) : 'Belum ada printer Bluetooth tersimpan.') + '</span></div>';
  }
  function pasangFormPrinter(root) {
    var f = root.querySelector('[data-form-printer]'); if (!f) return;
    f.addEventListener('change', function (e) { var x = e.target.closest('[data-pr]'); if (!x) return; var p = pref(); p[x.dataset.pr] = x.type === 'checkbox' ? x.checked : x.dataset.pr === 'rangkap' ? Number(x.value) : x.value; simpanPref(p); UI.toast('Setelan printer disimpan di perangkat ini.', 'ok'); });
    f.addEventListener('click', function (e) {
      var lb = e.target.closest('[data-pr-lebar]'); if (lb) { var p = pref(); p.lebar = Number(lb.dataset.prLebar); simpanPref(p); f.querySelectorAll('[data-pr-lebar]').forEach(function (b) { b.classList.toggle('aktif', b === lb); }); return; }
      var a = e.target.closest('[data-pr-aksi]'); if (!a) return;
      if (a.dataset.prAksi === 'sambung') UI.sibuk(a, function () { return btSambung(true).then(function () { f.querySelector('[data-pr-status]').textContent = 'Tersambung: ' + pref().nama; UI.toast('Printer tersambung.', 'ok'); }, function (er) { if (er && er.name !== 'NotFoundError') UI.galat(er); }); });
      if (a.dataset.prAksi === 'uji') pratinjau({ judul: 'Cetak uji', tpl: '[C][B][2]CETAK UJI\n[C]{{APP}}\n[=]\n[LR]Tanggal||{{TANGGAL}} {{JAM}}\n[LR]Lebar kertas||' + pref().lebar + ' mm\n[-]\n[L]Huruf biasa: abcdefghijklmnopqrstuvwxyz\n[B][L]Huruf tebal\n[C][BOX] KOTAK SOROT \n[C][QR]\n[CUT]', data: contohData() });
    });
  }

  return {
    TEMPLAT: TEMPLAT, render: render, html: html, teks: teksPolos, escpos: escpos, qr: qr, svgBar: svgBar, lebarCode128: lebarCode128, isiTeks: isiTeks,
    bukaPesanan: bukaPesanan, pratinjau: pratinjau, kamus: kamus,
    pratinjauContoh: function (tpl, usaha) { return pratinjau({ judul: 'Pratinjau nota', tpl: tpl || TEMPLAT.NOTA, data: contohData(usaha) }); },
    formPrinter: formPrinter, pasangFormPrinter: pasangFormPrinter, pref: pref
  };
})();
