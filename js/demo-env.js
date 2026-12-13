/* =====================================================================
 * demo-env.js — adaptor GP.env untuk MODE DEMO (berjalan di browser,
 * juga dipakai uji Node). Database di memori + localStorage, transaksi
 * dengan undo-log (gagal = tidak ada yang tertulis, seperti di server).
 * ===================================================================== */
(function (root) {
  'use strict';
  /* SHA-256 sinkron (domain publik, varian ringkas) — cukup untuk mode demo. */
  function sha256(ascii) {
    function rr(v, a) { return (v >>> a) | (v << (32 - a)); }
    var mp = Math.pow, mw = mp(2, 32), i, j, res = '', words = [], bl = ascii.length * 8;
    var hash = sha256.h = sha256.h || [], k = sha256.k = sha256.k || [], pc = k.length, comp = {};
    for (var c = 2; pc < 64; c++) { if (!comp[c]) { for (i = 0; i < 313; i += c) comp[i] = c; hash[pc] = (mp(c, .5) * mw) | 0; k[pc++] = (mp(c, 1 / 3) * mw) | 0; } }
    ascii += '\x80'; while (ascii.length % 64 - 56) ascii += '\x00';
    for (i = 0; i < ascii.length; i++) { j = ascii.charCodeAt(i); if (j >> 8) return ''; words[i >> 2] |= j << ((3 - i) % 4) * 8; }
    words[words.length] = ((bl / mw) | 0); words[words.length] = bl;
    for (j = 0; j < words.length;) {
      var w = words.slice(j, j += 16), old = hash; hash = hash.slice(0, 8);
      for (i = 0; i < 64; i++) {
        var w15 = w[i - 15], w2 = w[i - 2], a = hash[0], e = hash[4];
        var t1 = hash[7] + (rr(e, 6) ^ rr(e, 11) ^ rr(e, 25)) + ((e & hash[5]) ^ ((~e) & hash[6])) + k[i] + (w[i] = (i < 16) ? w[i] : (w[i - 16] + (rr(w15, 7) ^ rr(w15, 18) ^ (w15 >>> 3)) + w[i - 7] + (rr(w2, 17) ^ rr(w2, 19) ^ (w2 >>> 10))) | 0);
        var t2 = (rr(a, 2) ^ rr(a, 13) ^ rr(a, 22)) + ((a & hash[1]) ^ (a & hash[2]) ^ (hash[1] & hash[2]));
        hash = [(t1 + t2) | 0].concat(hash); hash[4] = (hash[4] + t1) | 0;
      }
      for (i = 0; i < 8; i++) hash[i] = (hash[i] + old[i]) | 0;
    }
    for (i = 0; i < 8; i++) for (j = 3; j + 1; j--) { var b = (hash[i] >> (j * 8)) & 255; res += (b < 16 ? '0' : '') + b.toString(16); }
    return res;
  }
  function utf8(s) { return unescape(encodeURIComponent(String(s))); }
  function hexBin(h) { var s = ''; for (var i = 0; i < h.length; i += 2) s += String.fromCharCode(parseInt(h.substr(i, 2), 16)); return s; }
  function hmac(key, msg) {
    key = utf8(key); if (key.length > 64) key = hexBin(sha256(key)); while (key.length < 64) key += '\x00';
    var ip = '', op = ''; for (var i = 0; i < 64; i++) { var c = key.charCodeAt(i); ip += String.fromCharCode(c ^ 0x36); op += String.fromCharCode(c ^ 0x5c); }
    return sha256(op + hexBin(sha256(ip + utf8(msg))));
  }
  function b64(s) { s = utf8(s); var e = typeof btoa === 'function' ? btoa(s) : Buffer.from(s, 'binary').toString('base64'); return e.replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); }
  function unb64(s) { s = String(s).replace(/-/g, '+').replace(/_/g, '/'); while (s.length % 4) s += '='; var d = typeof atob === 'function' ? atob(s) : Buffer.from(s, 'base64').toString('binary'); return decodeURIComponent(escape(d)); }
  function acak(n) {
    var h = 'abcdefghijkmnpqrstuvwxyz23456789ABCDEFGHJKLMNPQRSTUVWXYZ', s = '', buf = new Uint8Array(n);
    if (typeof crypto !== 'undefined' && crypto.getRandomValues) crypto.getRandomValues(buf); else for (var i = 0; i < n; i++) buf[i] = Math.floor(Math.random() * 256);
    for (var j = 0; j < n; j++) s += h[buf[j] % h.length]; return s;
  }

  function buat(opsi) {
    opsi = opsi || {};
    var KUNCI = opsi.kunci || 'gaspol_demo_v1', simpanan = opsi.storage === undefined ? (typeof localStorage !== 'undefined' ? localStorage : null) : opsi.storage;
    var T = {}, IDX = {}, META = { seq: {}, rahasia: '' }, CACHE = {}, BERKAS = {}, jurnal = null, offset = 0, kotor = false;
    function tabel(t) { if (!T[t]) { T[t] = []; IDX[t] = {}; } return T[t]; }
    function kunciBaris(t, r) { return t === 'Pengaturan_AI' ? r.ID_AI : r.id; }
    function reindex(t) { IDX[t] = {}; tabel(t).forEach(function (r, i) { var k = kunciBaris(t, r); if (k) IDX[t][k] = i; }); }
    function tandai() { kotor = true; }
    var db = {
      all: function (t) { return tabel(t).slice(); },
      get: function (t, id) { tabel(t); var i = IDX[t][id]; return i === undefined ? null : T[t][i]; },
      insert: function (t, rows) { var a = tabel(t); rows.forEach(function (r) { a.push(r); var k = kunciBaris(t, r); if (k) IDX[t][k] = a.length - 1; if (jurnal) jurnal.push(['ins', t, k]); }); tandai(); },
      update: function (t, id, patch) {
        var r = db.get(t, id); if (!r) throw new Error('Baris ' + id + ' tidak ada di ' + t + '.');
        var lama = {}; Object.keys(patch).forEach(function (k) { lama[k] = r[k]; r[k] = patch[k]; });
        if (jurnal) jurnal.push(['upd', t, id, lama]); tandai();
      },
      /* Kompatibilitas modul AI (setup-ai-api) */
      find: function (t, kol, v) { return tabel(t).filter(function (r) { return String(r[kol]) === String(v); })[0] || null; },
      count: function (t) { return tabel(t).length; },
      appendBatch: function (t, rows) { db.insert(t, rows); },
      updateBatch: function (t, kol, rows) { rows.forEach(function (p) { var r = db.find(t, kol, p[kol]); if (r) Object.keys(p).forEach(function (k) { r[k] = p[k]; }); }); tandai(); },
      deleteWhere: function (t, fn) { T[t] = tabel(t).filter(function (r) { return !fn(r); }); reindex(t); tandai(); }
    };
    function batalkanJurnal(j) {
      for (var i = j.length - 1; i >= 0; i--) {
        var x = j[i];
        if (x[0] === 'ins') { T[x[1]] = T[x[1]].filter(function (r) { return kunciBaris(x[1], r) !== x[2]; }); reindex(x[1]); }
        else { var r = db.get(x[1], x[2]); if (r) Object.keys(x[3]).forEach(function (k) { r[k] = x[3][k]; }); }
      }
    }
    var env = {
      demo: true, db: db,
      now: function () { return Date.now() + offset; },
      maju: function (ms) { offset += ms; },                     // untuk uji: majukan jam
      uuid: function () { return acak(8) + '-' + acak(4) + '-' + acak(12); },
      acak: acak, b64: b64, unb64: unb64,
      hmac: function (s) { return hmac(META.rahasia || (META.rahasia = acak(40)), s).slice(0, 43); },
      hashSandi: function (p, salt) { var h = String(p); for (var i = 0; i < 40; i++) h = sha256(utf8(h + salt)); return h; },
      lock: function (fn) {
        if (jurnal) return fn();                                  // bersarang: ikut transaksi luar
        jurnal = [];
        try { var r = fn(); jurnal = null; env.simpan(); return r; }
        catch (e) { var j = jurnal; jurnal = null; batalkanJurnal(j); throw e; }
      },
      seq: function (nama) { META.seq[nama] = (META.seq[nama] || 0) + 1; return META.seq[nama]; },
      cacheGet: function (k) { var c = CACHE[k]; if (!c || c.x < env.now()) return null; return c.v; },
      cachePut: function (k, v, ttl) { CACHE[k] = { v: v, x: env.now() + (ttl || 600) * 1000 }; },
      berkas: function (dataUrl, o) { var id = 'BRK-' + acak(10); BERKAS[id] = dataUrl; tandai(); return { id: id, url: o && o.publik ? dataUrl : '' }; },
      berkasLihat: function (id) { return BERKAS[id] || ''; },
      kirim: function (kanal, tujuan, nama, subjek, pesan, event, ref) { db.insert('AntrianNotif', [{ id: 'ANT-' + acak(8), kanal: kanal, tujuan: tujuan, nama: nama, subjek: subjek, pesan: pesan, event: event, ref: ref, status: 'Simulasi', coba: 0, respon: 'Mode demo: tidak benar-benar dikirim', dibuat: env.now(), dikirim: 0 }]); },
      bayar: {
        buat: function (row) { return { url: '', token: '', simulasi: true }; },
        cek: function () { return { status: 'Menunggu' }; },
        refund: function (pb, jumlah) { return { ok: true, status: 'Selesai', ref: 'SIM-RFD-' + acak(5) }; },
        payout: function (x) { return { ok: true, ref: 'SIM-PYO-' + acak(5), biaya: 0 }; }
      },
      ai: function () { throw new Error('AI tidak tersedia di mode demo'); },
      simpan: function () {
        if (!simpanan || !kotor) return; kotor = false;
        try { simpanan.setItem(KUNCI, JSON.stringify({ T: T, META: META })); } catch (e) { }
        try { simpanan.setItem(KUNCI + '_berkas', JSON.stringify(BERKAS)); } catch (e) { BERKAS = {}; }
      },
      muat: function () {
        if (!simpanan) return false;
        try { var raw = simpanan.getItem(KUNCI); if (!raw) return false; var o = JSON.parse(raw); T = o.T || {}; META = o.META || META; Object.keys(T).forEach(reindex);
          try { BERKAS = JSON.parse(simpanan.getItem(KUNCI + '_berkas') || '{}'); } catch (e) { BERKAS = {}; } return true; } catch (e) { return false; }
      },
      reset: function () { T = {}; IDX = {}; META = { seq: {}, rahasia: '' }; CACHE = {}; BERKAS = {}; if (simpanan) { try { simpanan.removeItem(KUNCI); simpanan.removeItem(KUNCI + '_berkas'); } catch (e) { } } },
      _sha256: function (s) { return sha256(utf8(s)); }, _hmac: hmac
    };
    return env;
  }
  root.GPDemoEnv = { buat: buat };
})(typeof window !== 'undefined' ? window : globalThis);
